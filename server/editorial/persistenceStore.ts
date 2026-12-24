import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  EDITORIAL_STATUS_VALUES,
  fallbackArticlesData,
  PRIVATE_EDITORIAL_STATUSES,
  type Article,
  type ArticleCategory,
  type ContentSource,
  type EditorialQCStatus,
  type EditorialStatus,
  type MedicalRiskLevel,
} from '../../src/lib/articlesData.ts';
import {
  getArticleEditionDate,
  getTodayDateWIB,
  parseDateJakartaMs,
  sortArticlesDescending,
  toDateOnlyWIB,
} from '../../src/lib/articleSort.ts';
import { computeArticleContentRevision } from '../../src/lib/articleFreshness.ts';
import { contentProvider, isExpiringNotionFileUrl } from '../../src/lib/notion.ts';
import { htmlToNotionBlocks } from '../../src/lib/notionBlocks.ts';
import { PRODUCTION_BASE_URL } from '../../src/lib/sitemapCore.ts';
import {
  redactSecrets,
  resolveRuntimeExecutionConfig,
  type ModelAttemptTelemetry,
  type ModelPerformanceStat,
} from './articleGenerator.ts';
import { clearNotionImageProxyCache } from './notionImageProxy.ts';

export type PersistenceMode = 'notion+kv' | 'notion' | 'local-dev' | 'unconfigured';

export const MIN_APPROVED_HUMAN_PUBLICATIONS_FOR_AUTO_PUBLISH = 0;

export function isHybridEditorialEnabled(): boolean {
  return (process.env.HYBRID_EDITORIAL_ENABLED || '').trim().toLowerCase() === 'true';
}

export function isHybridAutoPublishEnabled(): boolean {
  return (process.env.HYBRID_AUTO_PUBLISH_ENABLED || '').trim().toLowerCase() === 'true';
}

export function countPublishedHumanArticles(catalog: ExistingArticleSummary[]): number {
  return (catalog || []).filter((item) => {
    if (!isSummaryPubliclyPublished(item)) return false;
    const src = (item.contentSource || '').trim().toLowerCase();
    return src === 'human written' || src === 'human + ai edited';
  }).length;
}

export type EditorialFailureCategory =
  | 'technical_error'
  | 'concurrency_conflict'
  | 'qc_failed'
  | 'medical_hold'
  | 'pending_review'
  | 'lock_contention'
  | 'slug_conflict';

export type EditorialFailureStage =
  | 'manuscript_lock'
  | 'archive_preservation'
  | 'editing_lock_transition'
  | 'ai_editorial_processing'
  | 'concurrency_guard'
  | 'notion_staged_publish'
  | 'qc_hold'
  | 'medical_hold'
  | 'queue_budget_guard';

export interface EditorialQueueAttemptRecord {
  pageId: string;
  title: string;
  editorialAction: 'publish_ready_manuscript' | 'process_ready_for_ai_edit';
  outcome: string;
  failureCategory?: EditorialFailureCategory;
  failureStage?: EditorialFailureStage;
  recoverableError?: boolean;
  recoveredViaRetry?: boolean;
  infraRecoveryAttempt?: boolean;
  message?: string;
}

export interface AutomationRunLog {
  id: string;
  timestampIso: string;
  dateWIB: string;
  timeWIB: string;
  mode?: 'daily' | 'catch-up' | 'manual' | 'dry-run' | 'editorial' | 'editorial-dry-run';
  scheduledDate?: string;
  publishedDate?: string;
  status:
    | 'published'
    | 'saved_as_draft_qc_failed'
    | 'skipped_disabled'
    | 'skipped_already_published_today'
    | 'skipped_no_unique_keyword'
    | 'failed'
    | 'pending_editorial_review'
    | 'medical_hold'
    | 'qc_failed_revision_needed';
  contentSource?: ContentSource;
  editorialAction?: 'publish_ready_manuscript' | 'process_ready_for_ai_edit' | 'ai_fallback_generate';
  manuscriptPageId?: string;
  editorialStatus?: EditorialStatus | string;
  medicalRiskLevel?: MedicalRiskLevel;
  aiEditSummary?: string;
  selfCorrectionAttempts?: number;
  repairedIssues?: string[];
  cannibalizationResolved?: boolean;
  failureCategory?: EditorialFailureCategory;
  failureStage?: EditorialFailureStage;
  recoverableError?: boolean;
  recoveryAttempts?: number;
  infraRecoveryAttempt?: boolean;
  queueAttempts?: EditorialQueueAttemptRecord[];
  topic?: string;
  focusKeyword?: string;
  keywordSource?: string;
  slug?: string;
  wordCount?: number;
  attempts: number;
  retryCount?: number;
  primaryModel?: string;
  fallbackModels?: string[];
  prioritizedOrder?: string[];
  modelUsed?: string;
  lastAttemptedModel?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  httpStatus?: number;
  executionDurationMs?: number;
  runtimeBudgetMs?: number;
  perModelTimeoutMs?: number;
  modelAttempts?: ModelAttemptTelemetry[];
  recoveredCount?: number;
  qcPassed?: boolean;
  qcFailures?: string[];
  qcWarnings?: string[];
  notionPageId?: string;
  storageTarget?: 'notion' | 'local-dev';
  error?: string;
  message: string;
}

export interface LastSuccessfulPublication {
  title: string;
  slug: string;
  category?: string;
  publishedDate: string;
  scheduledDate?: string;
  publishedAtIso: string;
  modelUsed?: string;
  fallbackUsed?: boolean;
  contentSource?: ContentSource;
  notionPageId?: string;
  storageTarget?: 'notion' | 'local-dev';
}

export interface AutomationSettings {
  enabled: boolean;
  hybridEditorialEnabled: boolean;
  scheduleCronUtc: string;
  scheduleLabelWIB: string;
  updatedAtIso: string;
  persistenceMode: PersistenceMode;
  notionConfigured: boolean;
  kvConfigured: boolean;
}

export interface ExistingArticleSummary {
  id: string;
  title: string;
  slug: string;
  status: string;
  editorialStatus?: EditorialStatus | string;
  contentSource?: ContentSource | string;
  medicalRiskLevel?: MedicalRiskLevel | string;
  qcStatus?: EditorialQCStatus | string;
  targetPublishDate?: string;
  author?: string;
  reviewNotes?: string;
  aiEditSummary?: string;
  lastEditedTime?: string;
  publishedDate: string;
  scheduledDate?: string;
  category?: string;
  focusKeyword?: string;
  tags: string[];
  plainExcerpt: string;
  source: 'notion' | 'fallback' | 'local';
}

export interface CompletedScheduleRecord {
  scheduleDate: string;
  slug: string;
  publishedDate: string;
  title?: string;
  completedAtIso: string;
}

export interface HeldDraftScheduleRecord {
  scheduleDate: string;
  slug: string;
  publishedDate: string;
  title?: string;
  reason: string;
}

export interface ScheduleOccupancyState {
  completed: Map<string, CompletedScheduleRecord>;
  heldDrafts: Map<string, HeldDraftScheduleRecord>;
  slugToSchedule: Map<string, string>;
  enrichedCatalog: ExistingArticleSummary[];
}

export interface ManuscriptSnapshotRecord {
  pageId: string;
  manuscriptId: string;
  revisionId: string;
  originalChecksum: string;
  originalTitle: string;
  originalContentPlain: string;
  originalBlocks: Array<Record<string, any>>;
  author: string;
  preservedAtIso: string;
}

export interface PersistedDiscoveredKeyword {
  focusKeyword: string;
  secondaryKeywords: string[];
  category: ArticleCategory;
  searchIntent: 'informational' | 'how-to' | 'recipe' | 'commercial-investigation';
  targetAge: string;
  suggestedProducts: string[];
  priority: number;
  researchSource:
    | 'gemini_keyword_discovery'
    | 'google_trends_indonesia'
    | 'google_ads_keyword_planner';
  discoveredAtIso: string;
  trendMatchedQuery?: string | null;
}

export interface KeywordReplenishMeta {
  lastAttemptAtIso?: string;
  lastSuccessAtIso?: string;
  lastAddedCount?: number;
  lastError?: string;
  modelUsed?: string;
}

interface LocalEditorialStoreData {
  enabled?: boolean;
  updatedAtIso?: string;
  logs: AutomationRunLog[];
  usedKeywords: string[];
  discoveredKeywords?: PersistedDiscoveredKeyword[];
  keywordReplenishMeta?: KeywordReplenishMeta;
  localArticles: Array<
    Article & {
      editorialStatus?: EditorialStatus | string;
      contentSource?: ContentSource | string;
      medicalRiskLevel?: MedicalRiskLevel | string;
    }
  >;
  completedSchedules?: Record<string, CompletedScheduleRecord>;
  modelStats?: Record<string, ModelPerformanceStat>;
  lastSuccessfulPublication?: LastSuccessfulPublication;
  manuscriptSnapshots?: Record<string, ManuscriptSnapshotRecord>;
}

const SETTINGS_KEY = 'sobatbunda:autopublish:settings';
const LOGS_KEY = 'sobatbunda:autopublish:logs';
const USED_KEYWORDS_KEY = 'sobatbunda:autopublish:used_keywords';
const DISCOVERED_KEYWORDS_KEY = 'sobatbunda:autopublish:discovered_keywords';
const KEYWORD_REPLENISH_META_KEY = 'sobatbunda:autopublish:keyword_replenish_meta';
const KEYWORD_REPLENISH_LOCK_KEY = 'sobatbunda:autopublish:keyword_replenish_lock';
const LAST_SUCCESS_KEY = 'sobatbunda:autopublish:last_success';
const COMPLETED_SCHEDULES_KEY = 'sobatbunda:autopublish:completed_schedules';
const MODEL_STATS_KEY = 'sobatbunda:autopublish:model_stats';
const PUBLISHED_ARTICLES_CACHE_KEY = 'sobatbunda:public:published_articles:v1';
const DAILY_LOCK_PREFIX = 'sobatbunda:autopublish:lock:';
const DAILY_DONE_PREFIX = 'sobatbunda:autopublish:done:';

const PUBLISHED_ARTICLES_MEMORY_TTL_MS = 30_000;
const PUBLISHED_ARTICLES_REDIS_TTL_MS = 30_000;
const PUBLISHED_ARTICLES_REDIS_EX_SECONDS = 86_400; // Keep stale backup 24h for temporary Notion outages

export interface PublishedArticlesSnapshot {
  articles: Article[];
  generatedAtMs: number;
  generatedAtIso: string;
  latestEditionDate: string;
  etag: string;
  cacheSource:
    | 'memory'
    | 'redis'
    | 'notion'
    | 'local-dev'
    | 'stale-memory'
    | 'stale-redis'
    | 'fallback';
  isFallbackOnly: boolean;
}

let publishedArticlesMemoryCache: PublishedArticlesSnapshot | null = null;
let inflightPublishedSnapshotPromise: Promise<PublishedArticlesSnapshot> | null = null;

const localExecutionLocks = new Map<string, { ownerToken: string; expiresAtMs: number }>();

const DEFAULT_LOCAL_DATA_DIR = path.resolve(process.cwd(), '.data');
const DEFAULT_LOCAL_STORE_PATH = path.resolve(DEFAULT_LOCAL_DATA_DIR, 'editorial-store.json');

function resolveLocalStorePaths(): { dir: string; file: string } {
  const override = (process.env.EDITORIAL_LOCAL_STORE_PATH || '').trim();
  if (override) {
    const resolvedFile = path.resolve(override);
    return { dir: path.dirname(resolvedFile), file: resolvedFile };
  }
  return { dir: DEFAULT_LOCAL_DATA_DIR, file: DEFAULT_LOCAL_STORE_PATH };
}

export function isVercelRuntime(): boolean {
  return process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
}

export function getNotionCredentials(): { apiKey: string; databaseId: string; configured: boolean } {
  const apiKey = (process.env.NOTION_API_KEY || '').trim();
  const databaseId = (process.env.NOTION_DATABASE_ID || '').trim();
  return {
    apiKey,
    databaseId,
    configured: Boolean(apiKey && databaseId),
  };
}

export function getKVCredentials(): { url: string; token: string; configured: boolean } {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  return {
    url,
    token,
    configured: Boolean(url && token),
  };
}

export function getPersistenceMode(): PersistenceMode {
  const notion = getNotionCredentials();
  const kv = getKVCredentials();
  if (notion.configured && kv.configured) return 'notion+kv';
  if (notion.configured) return 'notion';
  if (!isVercelRuntime()) return 'local-dev';
  return 'unconfigured';
}

function formatTimeWIB(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function extractScheduledDateTag(text?: string): string | undefined {
  if (!text) return undefined;
  const match = text.match(/\[Scheduled Date:\s*(\d{4}-\d{2}-\d{2})\]/i);
  return match ? match[1] : undefined;
}

/**
 * Returns the schedule identity (YYYY-MM-DD) for an article summary.
 * Prioritizes explicit/resolved `scheduledDate` over `publishedDate` so catch-up
 * articles published on a later calendar date never claim today's schedule slot.
 */
export function getEffectiveScheduleDate(summary: {
  scheduledDate?: string;
  publishedDate?: string;
}): string {
  if (summary.scheduledDate) {
    const d = toDateOnlyWIB(summary.scheduledDate);
    if (d) return d;
  }
  return toDateOnlyWIB(summary.publishedDate);
}

export async function kvCommand(args: Array<string | number>): Promise<any> {
  const kv = getKVCredentials();
  if (!kv.configured) return null;
  const response = await fetch(kv.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!response.ok) {
    throw new Error(`KV REST error ${response.status}`);
  }
  const data = (await response.json()) as { result?: any; error?: string };
  if (data.error) {
    throw new Error(`KV error: ${data.error}`);
  }
  return data.result;
}

export async function readLocalStore(): Promise<LocalEditorialStoreData> {
  if (isVercelRuntime()) {
    return { logs: [], usedKeywords: [], localArticles: [], completedSchedules: {}, manuscriptSnapshots: {} };
  }
  const { dir: localDataDir, file: localStorePath } = resolveLocalStorePaths();
  try {
    if (!localStorePath.startsWith(localDataDir + path.sep)) {
      throw new Error('Invalid local store path');
    }
    const raw = await fs.readFile(localStorePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalEditorialStoreData>;
    return {
      enabled: parsed.enabled,
      updatedAtIso: parsed.updatedAtIso,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      usedKeywords: Array.isArray(parsed.usedKeywords) ? parsed.usedKeywords : [],
      discoveredKeywords: Array.isArray(parsed.discoveredKeywords) ? parsed.discoveredKeywords : [],
      keywordReplenishMeta:
        parsed.keywordReplenishMeta && typeof parsed.keywordReplenishMeta === 'object'
          ? parsed.keywordReplenishMeta
          : {},
      localArticles: Array.isArray(parsed.localArticles) ? parsed.localArticles : [],
      completedSchedules:
        parsed.completedSchedules && typeof parsed.completedSchedules === 'object'
          ? parsed.completedSchedules
          : {},
      modelStats:
        parsed.modelStats && typeof parsed.modelStats === 'object'
          ? parsed.modelStats
          : {},
      lastSuccessfulPublication: parsed.lastSuccessfulPublication,
      manuscriptSnapshots:
        parsed.manuscriptSnapshots && typeof parsed.manuscriptSnapshots === 'object'
          ? parsed.manuscriptSnapshots
          : {},
    };
  } catch {
    return {
      logs: [],
      usedKeywords: [],
      discoveredKeywords: [],
      keywordReplenishMeta: {},
      localArticles: [],
      completedSchedules: {},
      modelStats: {},
      manuscriptSnapshots: {},
    };
  }
}

export async function writeLocalStore(data: LocalEditorialStoreData): Promise<void> {
  if (isVercelRuntime()) return;
  const { dir: localDataDir, file: localStorePath } = resolveLocalStorePaths();
  if (!localStorePath.startsWith(localDataDir + path.sep)) {
    throw new Error('Invalid local store path');
  }
  publishedArticlesMemoryCache = null;
  await fs.mkdir(localDataDir, { recursive: true });
  await fs.writeFile(localStorePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getAutomationSettings(): Promise<AutomationSettings> {
  const notion = getNotionCredentials();
  const kv = getKVCredentials();
  const mode = getPersistenceMode();

  const envFlag = (process.env.AUTO_PUBLISH_ENABLED || '').trim().toLowerCase();
  const envDefault = envFlag === 'false' || envFlag === '0' ? false : true;

  let enabled = envDefault;
  let updatedAtIso = new Date().toISOString();

  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', SETTINGS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as { enabled?: boolean; updatedAtIso?: string };
        if (typeof parsed.enabled === 'boolean') enabled = parsed.enabled;
        if (parsed.updatedAtIso) updatedAtIso = parsed.updatedAtIso;
      }
    } catch (err) {
      console.warn('[EditorialStore] Failed reading settings from KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    if (typeof local.enabled === 'boolean') enabled = local.enabled;
    if (local.updatedAtIso) updatedAtIso = local.updatedAtIso;
  }

  return {
    enabled,
    hybridEditorialEnabled: isHybridEditorialEnabled(),
    scheduleCronUtc: '0 1 * * *',
    scheduleLabelWIB: 'Setiap hari pukul 08.00 WIB (01:00 UTC)',
    updatedAtIso,
    persistenceMode: mode,
    notionConfigured: notion.configured,
    kvConfigured: kv.configured,
  };
}

export async function setAutomationEnabled(enabled: boolean): Promise<AutomationSettings> {
  const kv = getKVCredentials();
  const updatedAtIso = new Date().toISOString();

  if (kv.configured) {
    await kvCommand(['SET', SETTINGS_KEY, JSON.stringify({ enabled, updatedAtIso })]);
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.enabled = enabled;
    local.updatedAtIso = updatedAtIso;
    await writeLocalStore(local);
  } else {
    throw new Error(
      'KV_REST_API_URL & KV_REST_API_TOKEN belum dikonfigurasi untuk menyimpan toggle runtime di Vercel. Gunakan environment variable AUTO_PUBLISH_ENABLED atau hubungkan Upstash Redis/Vercel KV.'
    );
  }

  return getAutomationSettings();
}

function sanitizeRunLogEntry(entry: AutomationRunLog): AutomationRunLog {
  return {
    ...entry,
    error: entry.error ? redactSecrets(entry.error) : undefined,
    message: redactSecrets(entry.message),
    fallbackReason: entry.fallbackReason ? redactSecrets(entry.fallbackReason) : undefined,
    modelAttempts: Array.isArray(entry.modelAttempts)
      ? entry.modelAttempts.map((a) => ({
          ...a,
          error: a.error ? redactSecrets(a.error) : undefined,
        }))
      : undefined,
    queueAttempts: Array.isArray(entry.queueAttempts)
      ? entry.queueAttempts.map((q) => ({
          ...q,
          message: q.message ? redactSecrets(q.message) : undefined,
        }))
      : undefined,
  };
}

export async function getRunLogs(limit = 30): Promise<AutomationRunLog[]> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', LOGS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as AutomationRunLog[];
        return Array.isArray(parsed)
          ? parsed.slice(0, limit).map(sanitizeRunLogEntry)
          : [];
      }
      return [];
    } catch (err) {
      console.warn('[EditorialStore] Failed reading logs from KV:', err);
      return [];
    }
  }
  const local = await readLocalStore();
  return local.logs.slice(0, limit).map(sanitizeRunLogEntry);
}

export async function appendRunLog(
  entry: Omit<AutomationRunLog, 'id' | 'timestampIso' | 'dateWIB' | 'timeWIB'>
): Promise<AutomationRunLog> {
  const now = new Date();
  const fullEntry = sanitizeRunLogEntry({
    ...entry,
    id: `run-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: now.toISOString(),
    dateWIB: getTodayDateWIB(now),
    timeWIB: formatTimeWIB(now),
  });

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const existing = await getRunLogs(49);
      const next = [fullEntry, ...existing].slice(0, 50);
      await kvCommand(['SET', LOGS_KEY, JSON.stringify(next)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed persisting run log to KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.logs = [fullEntry, ...local.logs].slice(0, 50);
    await writeLocalStore(local);
  }

  const logPayload = JSON.stringify({
    service: 'sobatbunda-daily-publisher',
    ...fullEntry,
  });
  if (fullEntry.status === 'failed' || fullEntry.status === 'saved_as_draft_qc_failed') {
    console.warn(logPayload);
  } else {
    console.info(logPayload);
  }

  return fullEntry;
}

export async function saveLastSuccessfulPublication(
  info: LastSuccessfulPublication
): Promise<void> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['SET', LAST_SUCCESS_KEY, JSON.stringify(info)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed saving last_success to KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.lastSuccessfulPublication = info;
    await writeLocalStore(local);
  }
  await invalidatePublishedArticlesCache({ skipProviderClear: true });
}

export async function getLastSuccessfulPublication(
  catalog?: ExistingArticleSummary[]
): Promise<LastSuccessfulPublication | null> {
  let stored: LastSuccessfulPublication | null = null;
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', LAST_SUCCESS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        stored = JSON.parse(raw) as LastSuccessfulPublication;
      }
    } catch {
      // ignore
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    stored = local.lastSuccessfulPublication || null;
  }

  const summaries = catalog || (await getExistingCatalogSummaries().catch(() => []));
  const published = summaries
    .filter((a) => {
      const s = a.status.trim().toLowerCase();
      return s === 'published' || s === 'done';
    })
    .sort((a, b) => parseDateJakartaMs(b.publishedDate) - parseDateJakartaMs(a.publishedDate));

  const newestCatalog = published[0];
  if (!stored && newestCatalog) {
    return {
      title: newestCatalog.title,
      slug: newestCatalog.slug,
      publishedDate: toDateOnlyWIB(newestCatalog.publishedDate) || newestCatalog.publishedDate,
      scheduledDate: newestCatalog.scheduledDate,
      publishedAtIso:
        toDateOnlyWIB(newestCatalog.publishedDate)
          ? `${toDateOnlyWIB(newestCatalog.publishedDate)}T01:00:00.000Z`
          : new Date().toISOString(),
      notionPageId: newestCatalog.id,
      storageTarget: newestCatalog.source === 'local' ? 'local-dev' : 'notion',
    };
  }

  if (stored && newestCatalog) {
    const storedMs = parseDateJakartaMs(stored.publishedDate);
    const catalogMs = parseDateJakartaMs(newestCatalog.publishedDate);
    if (catalogMs > storedMs || (catalogMs === storedMs && newestCatalog.slug !== stored.slug)) {
      return {
        title: newestCatalog.title,
        slug: newestCatalog.slug,
        publishedDate: toDateOnlyWIB(newestCatalog.publishedDate) || newestCatalog.publishedDate,
        scheduledDate: newestCatalog.scheduledDate,
        publishedAtIso:
          newestCatalog.slug === stored.slug
            ? stored.publishedAtIso
            : toDateOnlyWIB(newestCatalog.publishedDate)
            ? `${toDateOnlyWIB(newestCatalog.publishedDate)}T01:00:00.000Z`
            : stored.publishedAtIso,
        notionPageId: newestCatalog.id,
        storageTarget: newestCatalog.source === 'local' ? 'local-dev' : 'notion',
      };
    }
  }

  return stored;
}

export async function getUsedKeywords(): Promise<string[]> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', USED_KEYWORDS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  }
  const local = await readLocalStore();
  return local.usedKeywords;
}

export async function markKeywordUsed(keyword: string): Promise<void> {
  const clean = keyword.trim().toLowerCase();
  if (!clean) return;
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const existing = await getUsedKeywords();
      if (!existing.includes(clean)) {
        await kvCommand(['SET', USED_KEYWORDS_KEY, JSON.stringify([...existing, clean])]);
      }
    } catch (err) {
      console.warn('[EditorialStore] Failed updating used keywords in KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    if (!local.usedKeywords.includes(clean)) {
      local.usedKeywords.push(clean);
      await writeLocalStore(local);
    }
  }
}

export async function getDiscoveredKeywords(): Promise<PersistedDiscoveredKeyword[]> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', DISCOVERED_KEYWORDS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  }
  if (!isVercelRuntime()) {
    const local = await readLocalStore();
    return Array.isArray(local.discoveredKeywords) ? local.discoveredKeywords : [];
  }
  return [];
}

export async function saveDiscoveredKeywords(
  items: PersistedDiscoveredKeyword[]
): Promise<void> {
  const deduped: PersistedDiscoveredKeyword[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const key = (item.focusKeyword || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push({ ...item, focusKeyword: key });
    if (deduped.length >= 120) break;
  }

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['SET', DISCOVERED_KEYWORDS_KEY, JSON.stringify(deduped)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed saving discovered keywords to KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.discoveredKeywords = deduped;
    await writeLocalStore(local);
  }
}

export async function appendDiscoveredKeywords(
  newItems: PersistedDiscoveredKeyword[]
): Promise<PersistedDiscoveredKeyword[]> {
  if (!Array.isArray(newItems) || newItems.length === 0) {
    return getDiscoveredKeywords();
  }
  const existing = await getDiscoveredKeywords();
  const seen = new Set(existing.map((e) => (e.focusKeyword || '').trim().toLowerCase()));
  const merged = [...existing];
  for (const item of newItems) {
    const key = (item.focusKeyword || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push({ ...item, focusKeyword: key });
  }
  const bounded = merged.slice(-120);
  await saveDiscoveredKeywords(bounded);
  return bounded;
}

export async function getKeywordReplenishMeta(): Promise<KeywordReplenishMeta> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', KEYWORD_REPLENISH_META_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as KeywordReplenishMeta;
        return parsed && typeof parsed === 'object' ? parsed : {};
      }
      return {};
    } catch {
      return {};
    }
  }
  if (!isVercelRuntime()) {
    const local = await readLocalStore();
    return local.keywordReplenishMeta && typeof local.keywordReplenishMeta === 'object'
      ? local.keywordReplenishMeta
      : {};
  }
  return {};
}

export async function saveKeywordReplenishMeta(meta: KeywordReplenishMeta): Promise<void> {
  const sanitized: KeywordReplenishMeta = {
    ...meta,
    lastError: meta.lastError ? redactSecrets(meta.lastError) : undefined,
  };
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['SET', KEYWORD_REPLENISH_META_KEY, JSON.stringify(sanitized)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed saving keyword replenish meta to KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.keywordReplenishMeta = sanitized;
    await writeLocalStore(local);
  }
}

export async function acquireKeywordReplenishLock(
  ttlSeconds = 90
): Promise<{ locked: boolean; ownerToken?: string }> {
  const ttl = Math.max(15, Math.min(300, Math.round(ttlSeconds)));
  const ownerToken = `kw-lock-${Date.now()}-${crypto.randomUUID()}`;
  const nowMs = Date.now();

  const localActive = localExecutionLocks.get(KEYWORD_REPLENISH_LOCK_KEY);
  if (localActive && localActive.expiresAtMs > nowMs) {
    return { locked: false };
  }

  localExecutionLocks.set(KEYWORD_REPLENISH_LOCK_KEY, {
    ownerToken,
    expiresAtMs: nowMs + ttl * 1000,
  });

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const acquired = await kvCommand([
        'SET',
        KEYWORD_REPLENISH_LOCK_KEY,
        ownerToken,
        'NX',
        'EX',
        ttl,
      ]);
      if (acquired !== 'OK') {
        localExecutionLocks.delete(KEYWORD_REPLENISH_LOCK_KEY);
        return { locked: false };
      }
    } catch (err) {
      console.warn('[EditorialStore] KV lock check unavailable during keyword replenishment:', err);
    }
  }

  return { locked: true, ownerToken };
}

export async function releaseKeywordReplenishLock(ownerToken?: string): Promise<void> {
  if (!ownerToken) return;
  const localCurrent = localExecutionLocks.get(KEYWORD_REPLENISH_LOCK_KEY);
  if (localCurrent && localCurrent.ownerToken === ownerToken) {
    localExecutionLocks.delete(KEYWORD_REPLENISH_LOCK_KEY);
  }
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const luaScript =
        "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end";
      await kvCommand(['EVAL', luaScript, 1, KEYWORD_REPLENISH_LOCK_KEY, ownerToken]);
    } catch {
      // Lock auto-expires via TTL
    }
  }
}

export async function getModelPerformanceStats(): Promise<Record<string, ModelPerformanceStat>> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', MODEL_STATS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as Record<string, ModelPerformanceStat>;
        return parsed && typeof parsed === 'object' ? parsed : {};
      }
      return {};
    } catch {
      return {};
    }
  }
  if (!isVercelRuntime()) {
    const local = await readLocalStore();
    return local.modelStats && typeof local.modelStats === 'object' ? local.modelStats : {};
  }
  return {};
}

export async function recordModelAttemptStats(
  attempts?: ModelAttemptTelemetry[]
): Promise<Record<string, ModelPerformanceStat>> {
  const validAttempts = (attempts || []).filter((a) => a.outcome !== 'skipped' && a.model);
  if (validAttempts.length === 0) {
    return getModelPerformanceStats();
  }

  const currentStats = await getModelPerformanceStats();
  const nextStats: Record<string, ModelPerformanceStat> = { ...currentStats };
  const nowIso = new Date().toISOString();

  for (const attempt of validAttempts) {
    const prev: ModelPerformanceStat = nextStats[attempt.model] || {
      model: attempt.model,
      successCount: 0,
      failureCount: 0,
      consecutiveFailures: 0,
      avgLatencyMs: 0,
    };

    const duration = Math.max(0, Math.round(attempt.durationMs || 0));
    if (attempt.outcome === 'success') {
      const updatedAvg =
        prev.avgLatencyMs > 0 && duration > 0
          ? Math.round(prev.avgLatencyMs * 0.7 + duration * 0.3)
          : duration || prev.avgLatencyMs;
      nextStats[attempt.model] = {
        ...prev,
        model: attempt.model,
        successCount: prev.successCount + 1,
        consecutiveFailures: 0,
        avgLatencyMs: updatedAvg,
        lastLatencyMs: duration,
        lastHttpStatus: 200,
        lastSuccessAtIso: nowIso,
      };
    } else {
      nextStats[attempt.model] = {
        ...prev,
        model: attempt.model,
        failureCount: prev.failureCount + 1,
        consecutiveFailures: prev.consecutiveFailures + 1,
        lastLatencyMs: duration,
        lastHttpStatus: attempt.httpStatus ?? prev.lastHttpStatus,
        lastFailureAtIso: nowIso,
      };
    }
  }

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['SET', MODEL_STATS_KEY, JSON.stringify(nextStats)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed persisting model_stats to KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.modelStats = nextStats;
    await writeLocalStore(local);
  }

  return nextStats;
}

function richTextToPlain(richText?: Array<{ plain_text?: string }>): string {
  if (!Array.isArray(richText)) return '';
  return richText.map((t) => t.plain_text || '').join('');
}

export async function getAllNotionArticleSummaries(): Promise<ExistingArticleSummary[]> {
  const notion = getNotionCredentials();
  if (!notion.configured) return [];

  const summaries: ExistingArticleSummary[] = [];
  let nextCursor: string | undefined;

  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        page_size: 100,
        ...(nextCursor ? { start_cursor: nextCursor } : {}),
        sorts: [{ property: 'Published Date', direction: 'descending' }],
      }),
    });

    if (!res.ok) {
      throw new Error(`Notion query gagal (${res.status})`);
    }

    const data = (await res.json()) as {
      results?: Array<Record<string, any>>;
      has_more?: boolean;
      next_cursor?: string | null;
    };

    for (const page of data.results || []) {
      const props = page.properties || {};
      const title =
        richTextToPlain(props['Title']?.title) ||
        richTextToPlain(props['Name']?.title) ||
        '';
      if (!title.trim()) continue;
      const slug =
        richTextToPlain(props['Slug']?.rich_text) ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const category =
        props['Category']?.select?.name ||
        richTextToPlain(props['Category']?.rich_text) ||
        undefined;
      const status =
        props['Status']?.select?.name ||
        props['Status']?.status?.name ||
        richTextToPlain(props['Status']?.rich_text) ||
        '';
      const editorialStatus =
        props['Editorial Status']?.select?.name ||
        props['Editorial Status']?.status?.name ||
        richTextToPlain(props['Editorial Status']?.rich_text) ||
        undefined;
      const contentSource =
        props['Content Source']?.select?.name ||
        richTextToPlain(props['Content Source']?.rich_text) ||
        undefined;
      const medicalRiskLevel =
        props['Medical Risk Level']?.select?.name ||
        richTextToPlain(props['Medical Risk Level']?.rich_text) ||
        undefined;
      const qcStatus =
        props['QC Status']?.select?.name ||
        richTextToPlain(props['QC Status']?.rich_text) ||
        undefined;
      const targetPublishDate =
        props['Target Publish Date']?.date?.start ||
        richTextToPlain(props['Target Publish Date']?.rich_text) ||
        undefined;
      const author = richTextToPlain(props['Author']?.rich_text) || undefined;
      const reviewNotes = richTextToPlain(props['Review Notes']?.rich_text) || undefined;
      const aiEditSummary = richTextToPlain(props['AI Edit Summary']?.rich_text) || undefined;
      const publishedDate =
        props['Published Date']?.date?.start ||
        page.created_time?.slice(0, 10) ||
        '';
      const qcNotesText = richTextToPlain(props['QC Notes']?.rich_text);
      const scheduledDate =
        props['Scheduled Date']?.date?.start ||
        richTextToPlain(props['Scheduled Date']?.rich_text) ||
        extractScheduledDateTag(qcNotesText) ||
        undefined;
      const focusKeyword = richTextToPlain(props['Focus Keyword']?.rich_text) || undefined;
      const tags = Array.isArray(props['Tags']?.multi_select)
        ? props['Tags'].multi_select.map((t: { name: string }) => t.name)
        : [];
      const plainExcerpt =
        richTextToPlain(props['Excerpt']?.rich_text) ||
        richTextToPlain(props['Meta Description']?.rich_text) ||
        '';

      summaries.push({
        id: page.id,
        title,
        slug,
        status,
        ...(editorialStatus ? { editorialStatus } : {}),
        ...(contentSource ? { contentSource } : {}),
        ...(medicalRiskLevel ? { medicalRiskLevel } : {}),
        ...(qcStatus ? { qcStatus } : {}),
        ...(targetPublishDate ? { targetPublishDate: toDateOnlyWIB(targetPublishDate) || targetPublishDate } : {}),
        ...(author ? { author } : {}),
        ...(reviewNotes ? { reviewNotes } : {}),
        ...(aiEditSummary ? { aiEditSummary } : {}),
        ...(page.last_edited_time ? { lastEditedTime: page.last_edited_time } : {}),
        publishedDate,
        scheduledDate,
        ...(category ? { category } : {}),
        focusKeyword,
        tags,
        plainExcerpt,
        source: 'notion',
      });
    }

    nextCursor = data.has_more && data.next_cursor ? data.next_cursor : undefined;
  } while (nextCursor);

  return summaries;
}

async function readCompletedSchedulesMapRaw(): Promise<Record<string, CompletedScheduleRecord>> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', COMPLETED_SCHEDULES_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as Record<string, CompletedScheduleRecord>;
        return parsed && typeof parsed === 'object' ? parsed : {};
      }
    } catch {
      return {};
    }
    return {};
  }
  if (!isVercelRuntime()) {
    const local = await readLocalStore();
    return local.completedSchedules && typeof local.completedSchedules === 'object'
      ? local.completedSchedules
      : {};
  }
  return {};
}

/**
 * Resolves slug -> scheduledDate from KV `completed_schedules`, run logs
 * (including legacy logs without `scheduledDate` via `log.dateWIB`), and Notion metadata.
 */
function buildSlugToScheduleMap(params: {
  logs: AutomationRunLog[];
  completedMap: Record<string, CompletedScheduleRecord>;
  summaries?: Array<{ slug?: string; scheduledDate?: string }>;
}): Map<string, string> {
  const slugToSchedule = new Map<string, string>();

  // 1. Logs oldest -> newest (falls back to log.dateWIB for legacy logs without scheduledDate)
  const chronologicalLogs = [...params.logs].reverse();
  for (const log of chronologicalLogs) {
    if (!log.slug) continue;
    if (log.status !== 'published') continue;
    const resolvedSched = toDateOnlyWIB(log.scheduledDate || log.dateWIB);
    if (resolvedSched) {
      slugToSchedule.set(log.slug.trim().toLowerCase(), resolvedSched);
    }
  }

  // 2. Stored completedSchedules map (authoritative schedule slot -> slug)
  for (const [dateKey, rec] of Object.entries(params.completedMap || {})) {
    const sched = toDateOnlyWIB(rec?.scheduleDate || dateKey);
    if (sched && rec?.slug) {
      slugToSchedule.set(rec.slug.trim().toLowerCase(), sched);
    }
  }

  // 3. Explicit Notion/local summary `scheduledDate` (if column/metadata exists)
  for (const item of params.summaries || []) {
    if (item.scheduledDate && item.slug) {
      const sched = toDateOnlyWIB(item.scheduledDate);
      if (sched) {
        slugToSchedule.set(item.slug.trim().toLowerCase(), sched);
      }
    }
  }

  return slugToSchedule;
}

function applyScheduleResolutionToSummaries(
  summaries: ExistingArticleSummary[],
  slugToSchedule: Map<string, string>
): ExistingArticleSummary[] {
  return summaries.map((item) => {
    const mapped = item.slug ? slugToSchedule.get(item.slug.trim().toLowerCase()) : undefined;
    const explicit = item.scheduledDate ? toDateOnlyWIB(item.scheduledDate) : undefined;
    const resolvedSchedule = explicit || mapped;
    return resolvedSchedule && resolvedSchedule !== item.scheduledDate
      ? { ...item, scheduledDate: resolvedSchedule }
      : item;
  });
}

/**
 * Enriches published Article objects with `scheduledDate` from KV `completed_schedules`
 * and execution run logs (`logs.scheduledDate || logs.dateWIB`) matched by slug
 * (with fallback to completed schedule title if slug was manually altered in Notion),
 * whenever Notion lacks a `Scheduled Date` property. Preserves actual `publishedDate`.
 */
export async function enrichArticlesWithScheduleDates(
  articles: readonly Article[],
  overrides?: {
    logs?: AutomationRunLog[];
    completedMap?: Record<string, CompletedScheduleRecord>;
  }
): Promise<Article[]> {
  if (!Array.isArray(articles) || articles.length === 0) return [];

  const [logs, completedMap] = await Promise.all([
    overrides?.logs ? Promise.resolve(overrides.logs) : getRunLogs(50).catch((): AutomationRunLog[] => []),
    overrides?.completedMap
      ? Promise.resolve(overrides.completedMap)
      : readCompletedSchedulesMapRaw().catch((): Record<string, CompletedScheduleRecord> => ({})),
  ]);

  const slugToSchedule = buildSlugToScheduleMap({
    logs,
    completedMap,
    summaries: articles,
  });

  const titleToSchedule = new Map<string, string>();
  for (const [dateKey, rec] of Object.entries(completedMap || {})) {
    const sched = toDateOnlyWIB(rec?.scheduleDate || dateKey);
    if (sched && rec?.title) {
      titleToSchedule.set(rec.title.trim().toLowerCase(), sched);
    }
  }

  const enriched = articles.map((article) => {
    const explicitSched = article.scheduledDate ? toDateOnlyWIB(article.scheduledDate) : '';
    const slugKey = article.slug ? article.slug.trim().toLowerCase() : '';
    const slugSched = slugKey ? slugToSchedule.get(slugKey) || '' : '';
    const titleSched =
      !explicitSched && !slugSched && article.title
        ? titleToSchedule.get(article.title.trim().toLowerCase()) || ''
        : '';
    const resolvedSched = explicitSched || slugSched || titleSched;

    if (resolvedSched && resolvedSched !== article.scheduledDate) {
      return { ...article, scheduledDate: resolvedSched };
    }
    return article;
  });

  return sortArticlesDescending(enriched);
}

export async function getExistingCatalogSummaries(): Promise<ExistingArticleSummary[]> {
  const summaries: ExistingArticleSummary[] = [];
  const seenSlugs = new Set<string>();

  try {
    const notionList = await getAllNotionArticleSummaries();
    for (const item of notionList) {
      seenSlugs.add(item.slug.toLowerCase());
      summaries.push(item);
    }
  } catch (err) {
    console.warn('[EditorialStore] Failed querying Notion summaries:', err);
  }

  if (!isVercelRuntime()) {
    const local = await readLocalStore();
    for (const art of local.localArticles) {
      if (!seenSlugs.has(art.slug.toLowerCase())) {
        seenSlugs.add(art.slug.toLowerCase());
        summaries.push({
          id: art.id,
          title: art.title,
          slug: art.slug,
          status: art.status,
          ...(art.editorialStatus ? { editorialStatus: art.editorialStatus } : {}),
          ...(art.contentSource ? { contentSource: art.contentSource } : {}),
          ...(art.medicalRiskLevel ? { medicalRiskLevel: art.medicalRiskLevel } : {}),
          ...(art.qcNotes?.length ? { reviewNotes: art.qcNotes.join(' | ') } : {}),
          publishedDate: art.publishedDate,
          scheduledDate: art.scheduledDate,
          ...(art.category ? { category: art.category } : {}),
          focusKeyword: art.focusKeyword,
          tags: art.tags,
          plainExcerpt: art.excerpt,
          source: 'local',
        });
      }
    }
  }

  for (const art of fallbackArticlesData) {
    if (!seenSlugs.has(art.slug.toLowerCase())) {
      seenSlugs.add(art.slug.toLowerCase());
      summaries.push({
        id: art.id,
        title: art.title,
        slug: art.slug,
        status: art.status,
        publishedDate: art.publishedDate,
        scheduledDate: art.scheduledDate,
        ...(art.category ? { category: art.category } : {}),
        focusKeyword: art.focusKeyword,
        tags: art.tags,
        plainExcerpt: art.excerpt,
        source: 'fallback',
      });
    }
  }

  // Enrich summaries using KV completedSchedules + run logs (preserving catch-up scheduledDate)
  const [logs, completedMap] = await Promise.all([
    getRunLogs(50).catch(() => []),
    readCompletedSchedulesMapRaw().catch(() => ({})),
  ]);
  const slugToSchedule = buildSlugToScheduleMap({ logs, completedMap, summaries });
  return applyScheduleResolutionToSummaries(summaries, slugToSchedule);
}

export async function getLocalPublishedArticles(): Promise<Article[]> {
  if (isVercelRuntime()) return [];
  const local = await readLocalStore();
  return sortArticlesDescending(
    local.localArticles.filter((a) => {
      const s = (a.status || '').trim().toLowerCase();
      if (s !== 'published' && s !== 'done') return false;
      const ed = (a.editorialStatus || '').trim().toLowerCase();
      if (ed && PRIVATE_EDITORIAL_STATUSES.has(ed)) return false;
      return true;
    })
  );
}

function hasExpiringNotionUrlInHtml(html?: string | null): boolean {
  if (!html) return false;
  return /prod-files-secure\.s3|secure\.notion-static\.com|X-Amz-Signature=/i.test(html);
}

function isCachedArticleSnapshotStaleFormat(articles: readonly Article[]): boolean {
  return articles.some(
    (a) =>
      !a.contentRevision ||
      isExpiringNotionFileUrl(a.coverImage) ||
      hasExpiringNotionUrlInHtml(a.contentHtml)
  );
}

export function computeArticlesEtag(articles: readonly Article[]): string {
  const sig = articles
    .map((a) => {
      const revision = a.contentRevision || computeArticleContentRevision(a);
      const tags = Array.isArray(a.tags) ? a.tags.join(',') : '';
      const relatedProducts = Array.isArray(a.relatedProductSlugs)
        ? a.relatedProductSlugs.join(',')
        : '';
      return [
        a.id || '',
        a.slug,
        getArticleEditionDate(a),
        a.publishedDate || '',
        a.updatedDate || '',
        a.lastEditedTime || '',
        revision,
        a.title,
        a.excerpt || '',
        a.category || '',
        a.author || '',
        a.status || '',
        a.featured ? '1' : '0',
        a.source,
        a.coverImage || '',
        a.coverImageAlt || '',
        a.highlightedTip || '',
        a.seoTitle || '',
        a.seoDescription || '',
        a.focusKeyword || '',
        tags,
        relatedProducts,
        a.contentHtml || '',
      ].join('|');
    })
    .join('\n');
  const hash = crypto.createHash('sha1').update(sig).digest('hex').slice(0, 16);
  return `W/"articles-${articles.length}-${hash}"`;
}

export async function invalidatePublishedArticlesCache(options?: {
  skipProviderClear?: boolean;
}): Promise<void> {
  publishedArticlesMemoryCache = null;
  inflightPublishedSnapshotPromise = null;
  clearNotionImageProxyCache();
  if (!options?.skipProviderClear) {
    contentProvider.clearCache();
  }
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['DEL', PUBLISHED_ARTICLES_CACHE_KEY]);
    } catch {
      // ignore transient KV error during invalidation
    }
  }
}

contentProvider.registerCacheClearHook?.(() => {
  publishedArticlesMemoryCache = null;
  inflightPublishedSnapshotPromise = null;
  clearNotionImageProxyCache();
  const kv = getKVCredentials();
  if (kv.configured) {
    void kvCommand(['DEL', PUBLISHED_ARTICLES_CACHE_KEY]).catch(() => undefined);
  }
});

export async function getPublishedArticlesSnapshot(options?: {
  forceRefresh?: boolean;
}): Promise<PublishedArticlesSnapshot> {
  const forceRefresh = Boolean(options?.forceRefresh);
  const nowMs = Date.now();
  const canUseMemoryCache = isVercelRuntime() || getKVCredentials().configured;

  if (
    !forceRefresh &&
    canUseMemoryCache &&
    publishedArticlesMemoryCache &&
    !publishedArticlesMemoryCache.isFallbackOnly &&
    nowMs - publishedArticlesMemoryCache.generatedAtMs <= PUBLISHED_ARTICLES_MEMORY_TTL_MS
  ) {
    return {
      ...publishedArticlesMemoryCache,
      cacheSource: 'memory',
    };
  }

  if (!forceRefresh && inflightPublishedSnapshotPromise) {
    return inflightPublishedSnapshotPromise;
  }

  const runner = (async (): Promise<PublishedArticlesSnapshot> => {
    let staleKvBackup: PublishedArticlesSnapshot | null = null;
    const kv = getKVCredentials();

    if (forceRefresh) {
      await invalidatePublishedArticlesCache({ skipProviderClear: true });
    } else if (kv.configured) {
      try {
        const raw = await kvCommand(['GET', PUBLISHED_ARTICLES_CACHE_KEY]);
        if (typeof raw === 'string' && raw.trim()) {
          const parsed = JSON.parse(raw) as Partial<PublishedArticlesSnapshot>;
          if (
            parsed &&
            Array.isArray(parsed.articles) &&
            parsed.articles.length > 0 &&
            !parsed.isFallbackOnly &&
            typeof parsed.generatedAtMs === 'number'
          ) {
            const sortedCached = sortArticlesDescending(parsed.articles);
            const staleFormat = isCachedArticleSnapshotStaleFormat(sortedCached);
            const normalizedCached: PublishedArticlesSnapshot = {
              articles: sortedCached,
              generatedAtMs: parsed.generatedAtMs,
              generatedAtIso: parsed.generatedAtIso || new Date(parsed.generatedAtMs).toISOString(),
              latestEditionDate:
                parsed.latestEditionDate || (sortedCached[0] ? getArticleEditionDate(sortedCached[0]) : ''),
              etag: staleFormat ? computeArticlesEtag(sortedCached) : parsed.etag || computeArticlesEtag(sortedCached),
              cacheSource: 'redis',
              isFallbackOnly: false,
            };

            if (!staleFormat && Date.now() - parsed.generatedAtMs <= PUBLISHED_ARTICLES_REDIS_TTL_MS) {
              publishedArticlesMemoryCache = normalizedCached;
              return normalizedCached;
            }
            staleKvBackup = normalizedCached;
          }
        }
      } catch (err) {
        console.warn('[ArticleCache] Failed reading published articles cache from KV:', err);
      }
    }

    const notionCreds = getNotionCredentials();
    const [cmsArticles, localArticles] = await Promise.all([
      contentProvider.getArticles(),
      getLocalPublishedArticles(),
    ]);

    const hasLiveNotion = cmsArticles.some((a) => a.source === 'notion');
    const hasLocal = localArticles.length > 0;

    // Preserve last validated snapshot if Notion is configured but temporarily unavailable/errored
    if (notionCreds.configured && !hasLiveNotion && !hasLocal) {
      if (
        publishedArticlesMemoryCache &&
        !publishedArticlesMemoryCache.isFallbackOnly &&
        publishedArticlesMemoryCache.articles.length > 0
      ) {
        return {
          ...publishedArticlesMemoryCache,
          cacheSource: 'stale-memory',
        };
      }
      if (staleKvBackup && staleKvBackup.articles.length > 0) {
        publishedArticlesMemoryCache = staleKvBackup;
        return {
          ...staleKvBackup,
          cacheSource: 'stale-redis',
        };
      }
    }

    const mergedMap = new Map<string, Article>();
    for (const art of [...localArticles, ...cmsArticles]) {
      if (art.slug && !mergedMap.has(art.slug)) {
        mergedMap.set(art.slug, art);
      }
    }

    const enriched = await enrichArticlesWithScheduleDates(Array.from(mergedMap.values()));
    const withRevisions = enriched.map((art) =>
      art.contentRevision ? art : { ...art, contentRevision: computeArticleContentRevision(art) }
    );
    const sorted = sortArticlesDescending(withRevisions);
    const isFallbackOnly = sorted.length === 0 || !sorted.some((a) => a.source !== 'fallback');
    const generatedAtMs = Date.now();
    const snapshot: PublishedArticlesSnapshot = {
      articles: sorted,
      generatedAtMs,
      generatedAtIso: new Date(generatedAtMs).toISOString(),
      latestEditionDate: sorted[0] ? getArticleEditionDate(sorted[0]) : '',
      etag: computeArticlesEtag(sorted),
      cacheSource: hasLiveNotion ? 'notion' : hasLocal ? 'local-dev' : 'fallback',
      isFallbackOnly,
    };

    if (!isFallbackOnly) {
      if (canUseMemoryCache) {
        publishedArticlesMemoryCache = snapshot;
      }
      if (kv.configured) {
        try {
          await kvCommand([
            'SET',
            PUBLISHED_ARTICLES_CACHE_KEY,
            JSON.stringify(snapshot),
            'EX',
            PUBLISHED_ARTICLES_REDIS_EX_SECONDS,
          ]);
        } catch (err) {
          console.warn('[ArticleCache] Failed writing published articles cache to KV:', err);
        }
      }
    }

    return snapshot;
  })().finally(() => {
    if (inflightPublishedSnapshotPromise === runner) {
      inflightPublishedSnapshotPromise = null;
    }
  });

  inflightPublishedSnapshotPromise = runner;
  return runner;
}

export function isSummaryPubliclyPublished(item: ExistingArticleSummary): boolean {
  const statusLower = (item.status || '').trim().toLowerCase();
  if (statusLower !== 'published' && statusLower !== 'done') return false;
  const edLower = (item.editorialStatus || '').trim().toLowerCase();
  if (edLower && PRIVATE_EDITORIAL_STATUSES.has(edLower)) return false;
  return true;
}

/**
 * Determines whether a non-published item should hold a scheduled daily edition slot.
 * Hardened for Hybrid Editorial + Alternative-Topic Fallback:
 * - Unfinished manual drafts ("Draft - Manual Input"), queued human edits, human "Medical Hold",
 *   "Pending Editorial Review", "QC Failed / Revision Needed", and AI fallback drafts held for
 *   clinical/editorial review ("saved_as_draft_qc_failed") NEVER block daily edition slots or
 *   missed-schedule catch-up runs. Held drafts remain stored separately as Draft + Editorial Status.
 */
export function isHeldDraftBlockingSchedule(_item: ExistingArticleSummary): boolean {
  return false;
}

/**
 * Authoritative resolution of:
 * - `completed`: schedules that have a Published/Done article assigned to that `scheduledDate`
 * - `heldDrafts`: empty unless an explicit slot-blocking draft exists (AI/clinical held drafts are
 *   preserved separately in Notion/editorial status without blocking daily publication slots)
 *
 * CRITICAL: Uses `scheduledDate` (resolved via Notion property, KV `completed_schedules`,
 * and `logs.scheduledDate || logs.dateWIB`) before falling back to `publishedDate`.
 */
export async function getScheduleOccupancy(params?: {
  catalog?: ExistingArticleSummary[];
  logs?: AutomationRunLog[];
}): Promise<ScheduleOccupancyState> {
  const [completedMap, logs, rawCatalog] = await Promise.all([
    readCompletedSchedulesMapRaw(),
    params?.logs ? Promise.resolve(params.logs) : getRunLogs(50).catch(() => []),
    params?.catalog ? Promise.resolve(params.catalog) : getExistingCatalogSummaries().catch(() => []),
  ]);

  const slugToSchedule = buildSlugToScheduleMap({
    logs,
    completedMap,
    summaries: rawCatalog,
  });
  const enrichedCatalog = applyScheduleResolutionToSummaries(rawCatalog, slugToSchedule);

  const completed = new Map<string, CompletedScheduleRecord>();
  const heldDrafts = new Map<string, HeldDraftScheduleRecord>();

  // 1. Index stored KV/local completed records (verified by scheduleDate, cross-checked if Notion has the slug)
  const summaryBySlug = new Map<string, ExistingArticleSummary>();
  for (const item of enrichedCatalog) {
    if (item.slug) {
      summaryBySlug.set(item.slug.trim().toLowerCase(), item);
    }
  }

  for (const [dateKey, rec] of Object.entries(completedMap || {})) {
    const schedDate = toDateOnlyWIB(rec?.scheduleDate || dateKey);
    if (!schedDate || !rec?.slug) continue;
    const matchedSummary = summaryBySlug.get(rec.slug.trim().toLowerCase());
    // If catalog has it marked non-Published (e.g. reverted to Draft / Medical Hold manually), respect current status
    if (matchedSummary && !isSummaryPubliclyPublished(matchedSummary)) {
      continue;
    }
    completed.set(schedDate, {
      ...rec,
      scheduleDate: schedDate,
      publishedDate: toDateOnlyWIB(rec.publishedDate) || schedDate,
    });
  }

  // 2. Scan enriched catalog using resolved `scheduledDate` (never double-counting catch-up articles!)
  for (const item of enrichedCatalog) {
    const effectiveSchedule = getEffectiveScheduleDate(item);
    if (!effectiveSchedule) continue;

    if (isSummaryPubliclyPublished(item)) {
      if (!completed.has(effectiveSchedule)) {
        completed.set(effectiveSchedule, {
          scheduleDate: effectiveSchedule,
          slug: item.slug,
          publishedDate: toDateOnlyWIB(item.publishedDate) || effectiveSchedule,
          title: item.title,
          completedAtIso: new Date().toISOString(),
        });
      }
    }
  }

  // 3. Also honor published run logs (when Notion entry exists or offline dev)
  for (const log of logs) {
    const logSched = toDateOnlyWIB(log.scheduledDate || log.dateWIB);
    if (!logSched) continue;

    if (log.status === 'published' && log.slug && !completed.has(logSched)) {
      const existingItem = summaryBySlug.get(log.slug.trim().toLowerCase());
      if (!existingItem && getNotionCredentials().configured) {
        continue;
      }
      if (existingItem && !isSummaryPubliclyPublished(existingItem)) {
        continue;
      }
      completed.set(logSched, {
        scheduleDate: logSched,
        slug: log.slug,
        publishedDate: toDateOnlyWIB(log.publishedDate || log.dateWIB) || logSched,
        completedAtIso: log.timestampIso,
      });
    }
  }

  return {
    completed,
    heldDrafts,
    slugToSchedule,
    enrichedCatalog,
  };
}

/**
 * Convenience wrapper returning completed schedule map keyed strictly by `scheduledDate`.
 */
export async function getCompletedScheduleDates(
  catalog?: ExistingArticleSummary[]
): Promise<Map<string, CompletedScheduleRecord>> {
  const occupancy = await getScheduleOccupancy({ catalog });
  return occupancy.completed;
}

/**
 * Checks Notion, KV, logs, and local store using resolved `scheduledDate` identity
 * to enforce strictly <= 1 article per scheduled WIB day, preventing duplicates while
 * allowing catch-up articles published on a later date to never block today's schedule.
 *
 * Acquires an ownership-verified execution lock whose TTL matches the runtime maxDuration
 * (minimum 360s when Fluid Compute 300s is active) so long generations never lose lock mid-flight.
 */
export async function checkAndAcquireDailyPublishLock(
  scheduleDateWIB: string,
  options?: { ttlSeconds?: number }
): Promise<{
  locked: boolean;
  ownerToken?: string;
  lockTtlSeconds?: number;
  reason?: string;
  existingSlug?: string;
  pendingEditorialReview?: boolean;
}> {
  const kv = getKVCredentials();
  const occupancy = await getScheduleOccupancy();

  // 1. Check authoritative resolved completed schedules (`scheduledDate` identity)
  const completedForSchedule = occupancy.completed.get(scheduleDateWIB);
  if (completedForSchedule) {
    return {
      locked: false,
      reason: `Sudah ada artikel terbit untuk jadwal ${scheduleDateWIB} WIB ("${completedForSchedule.title || completedForSchedule.slug}").`,
      existingSlug: completedForSchedule.slug,
    };
  }

  // 2. Check held Draft awaiting editorial/medical review for this schedule date
  const draftForSchedule = occupancy.heldDrafts.get(scheduleDateWIB);
  if (draftForSchedule) {
    return {
      locked: false,
      pendingEditorialReview: true,
      reason: draftForSchedule.reason,
      existingSlug: draftForSchedule.slug,
    };
  }

  // 3. Check KV "done" marker, verifying its slug is NOT actually assigned to a different scheduledDate
  if (kv.configured) {
    const doneVal = await kvCommand(['GET', `${DAILY_DONE_PREFIX}${scheduleDateWIB}`]).catch(() => null);
    if (doneVal) {
      const doneSlug = String(doneVal).trim();
      const mappedSched = occupancy.slugToSchedule.get(doneSlug.toLowerCase());
      if (!mappedSched || mappedSched === scheduleDateWIB) {
        return {
          locked: false,
          reason: `Sudah ada artikel yang dipublikasikan untuk jadwal ${scheduleDateWIB} WIB.`,
          existingSlug: doneSlug,
        };
      }
    }
  }

  // 4. Acquire atomic execution lock with ownership token and runtime-aligned TTL
  const defaultTtlSeconds = resolveRuntimeExecutionConfig().lockTtlSeconds;
  const ttlSeconds = Math.max(60, Math.round(options?.ttlSeconds ?? defaultTtlSeconds));
  const ownerToken = `lock-${Date.now()}-${crypto.randomUUID()}`;
  const lockKey = `${DAILY_LOCK_PREFIX}${scheduleDateWIB}`;

  if (kv.configured) {
    const lockAcquired = await kvCommand([
      'SET',
      lockKey,
      ownerToken,
      'NX',
      'EX',
      ttlSeconds,
    ]);
    if (lockAcquired !== 'OK') {
      return {
        locked: false,
        lockTtlSeconds: ttlSeconds,
        reason: `Proses publikasi untuk jadwal ${scheduleDateWIB} sedang berjalan oleh worker lain.`,
      };
    }
    return { locked: true, ownerToken, lockTtlSeconds: ttlSeconds };
  }

  // Non-KV local/dev execution lock with full TTL & ownership enforcement
  const nowMs = Date.now();
  const activeLock = localExecutionLocks.get(lockKey);
  if (activeLock) {
    if (activeLock.expiresAtMs > nowMs) {
      return {
        locked: false,
        lockTtlSeconds: ttlSeconds,
        reason: `Proses publikasi untuk jadwal ${scheduleDateWIB} sedang berjalan (lock aktif hingga ${new Date(
          activeLock.expiresAtMs
        ).toISOString()}).`,
      };
    }
    localExecutionLocks.delete(lockKey);
  }

  localExecutionLocks.set(lockKey, {
    ownerToken,
    expiresAtMs: nowMs + ttlSeconds * 1000,
  });

  return { locked: true, ownerToken, lockTtlSeconds: ttlSeconds };
}

export async function markDailyPublishCompleted(
  scheduleDateWIB: string,
  slug: string,
  meta?: { publishedDate?: string; title?: string }
): Promise<void> {
  const record: CompletedScheduleRecord = {
    scheduleDate: scheduleDateWIB,
    slug,
    publishedDate: meta?.publishedDate || getTodayDateWIB(),
    title: meta?.title,
    completedAtIso: new Date().toISOString(),
  };

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['SET', `${DAILY_DONE_PREFIX}${scheduleDateWIB}`, slug, 'EX', 60 * 60 * 48]);
      const rawMap = await kvCommand(['GET', COMPLETED_SCHEDULES_KEY]).catch(() => null);
      const currentMap: Record<string, CompletedScheduleRecord> =
        typeof rawMap === 'string' && rawMap.trim() ? JSON.parse(rawMap) : {};
      currentMap[scheduleDateWIB] = record;
      await kvCommand(['SET', COMPLETED_SCHEDULES_KEY, JSON.stringify(currentMap)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed marking daily completion in KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.completedSchedules = local.completedSchedules || {};
    local.completedSchedules[scheduleDateWIB] = record;
    await writeLocalStore(local);
  }
  await invalidatePublishedArticlesCache({ skipProviderClear: true });
}

export async function releaseDailyPublishLock(
  scheduleDateWIB: string,
  ownerToken?: string
): Promise<boolean> {
  if (!ownerToken) {
    return false;
  }

  const lockKey = `${DAILY_LOCK_PREFIX}${scheduleDateWIB}`;
  const kv = getKVCredentials();

  if (kv.configured) {
    try {
      const luaScript =
        "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end";
      const deleted = await kvCommand(['EVAL', luaScript, 1, lockKey, ownerToken]);
      return Number(deleted) === 1;
    } catch {
      try {
        const currentHolder = await kvCommand(['GET', lockKey]);
        if (currentHolder === ownerToken) {
          const deleted = await kvCommand(['DEL', lockKey]);
          return Number(deleted) === 1;
        }
        return false;
      } catch {
        return false;
      }
    }
  }

  const current = localExecutionLocks.get(lockKey);
  if (!current) return false;
  if (current.ownerToken !== ownerToken) {
    return false;
  }
  localExecutionLocks.delete(lockKey);
  return true;
}

export interface PersistArticleResult {
  success: boolean;
  storageTarget: 'notion' | 'local-dev';
  notionPageId?: string;
  duplicateBlocked?: boolean;
  error?: string;
}

export async function persistArticleToCMS(
  article: Article,
  targetStatus: 'Published' | 'Draft',
  qcNotes: string[] = [],
  options?: {
    existingCatalog?: ExistingArticleSummary[];
    excludePageId?: string;
    contentSource?: ContentSource;
    editorialStatus?: EditorialStatus;
    medicalRiskLevel?: MedicalRiskLevel;
    qcStatus?: EditorialQCStatus;
    skipScheduleAssignment?: boolean;
    heldIntendedScheduleDate?: string;
  }
): Promise<PersistArticleResult> {
  const notion = getNotionCredentials();
  const effectiveScheduledDate = options?.skipScheduleAssignment
    ? undefined
    : article.scheduledDate || toDateOnlyWIB(article.publishedDate);

  // Use schedule-enriched catalog + logs/completedSchedules so publishedDate never collides with scheduledDate
  const [rawLogs, completedMap, baseCatalog] = await Promise.all([
    getRunLogs(50).catch(() => []),
    readCompletedSchedulesMapRaw().catch(() => ({})),
    options?.existingCatalog
      ? Promise.resolve(options.existingCatalog)
      : getExistingCatalogSummaries().catch(() => []),
  ]);

  const slugToSchedule = buildSlugToScheduleMap({
    logs: rawLogs,
    completedMap,
    summaries: baseCatalog,
  });
  const catalogCheckList = applyScheduleResolutionToSummaries(baseCatalog, slugToSchedule);

  const dupSlug = catalogCheckList.find(
    (item) =>
      item.id !== options?.excludePageId &&
      item.slug.toLowerCase() === article.slug.toLowerCase()
  );
  if (dupSlug) {
    return {
      success: false,
      storageTarget: notion.configured ? 'notion' : 'local-dev',
      duplicateBlocked: true,
      error: `Duplikasi dicegah: slug "/artikel/${article.slug}" sudah ada ("${dupSlug.title}").`,
    };
  }

  if (effectiveScheduledDate) {
    const dupSchedule = catalogCheckList.find((item) => {
      if (item.id === options?.excludePageId) return false;
      const isActive = isSummaryPubliclyPublished(item) || isHeldDraftBlockingSchedule(item);
      return isActive && getEffectiveScheduleDate(item) === effectiveScheduledDate;
    });
    if (dupSchedule) {
      return {
        success: false,
        storageTarget: notion.configured ? 'notion' : 'local-dev',
        duplicateBlocked: true,
        error: `Duplikasi jadwal dicegah: jadwal ${effectiveScheduledDate} sudah memiliki artikel (${dupSchedule.status}: "${dupSchedule.title}").`,
      };
    }
  }

  if (notion.configured) {
    try {
      // Double-check live Notion right before page creation so concurrent requests cannot duplicate slugs
      const liveNotionSummaries = await getAllNotionArticleSummaries();
      const liveDupSlug = liveNotionSummaries.find(
        (n) =>
          n.id !== options?.excludePageId &&
          n.slug.toLowerCase() === article.slug.toLowerCase()
      );
      if (liveDupSlug) {
        return {
          success: false,
          storageTarget: 'notion',
          duplicateBlocked: true,
          error: `Duplikasi Notion dicegah: slug "${article.slug}" sudah terdaftar.`,
        };
      }

      const dbRes = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}`, {
        headers: {
          Authorization: `Bearer ${notion.apiKey}`,
          'Notion-Version': '2022-06-28',
        },
      });
      if (!dbRes.ok) {
        const errText = await dbRes.text();
        return {
          success: false,
          storageTarget: 'notion',
          error: redactSecrets(`Gagal membaca skema database Notion (${dbRes.status}): ${errText}`),
        };
      }

      const dbData = (await dbRes.json()) as { properties: Record<string, any> };
      const schemaProps = dbData.properties || {};

      let titleKey = 'Title';
      for (const [key, prop] of Object.entries(schemaProps)) {
        if (prop.type === 'title') {
          titleKey = key;
          break;
        }
      }

      const properties: Record<string, any> = {
        [titleKey]: {
          title: [{ type: 'text', text: { content: article.title.slice(0, 200) } }],
        },
      };

      const setRichTextIfExists = (propName: string, value?: string) => {
        if (!value || !schemaProps[propName] || schemaProps[propName].type !== 'rich_text') return;
        properties[propName] = {
          rich_text: [{ type: 'text', text: { content: value.slice(0, 1900) } }],
        };
      };

      const enrichedQcNotes = [
        ...(effectiveScheduledDate
          ? [`[Scheduled Date: ${effectiveScheduledDate}]`]
          : options?.heldIntendedScheduleDate
          ? [`[Held for Review — Intended Edition: ${options.heldIntendedScheduleDate}]`]
          : []),
        ...qcNotes,
      ];

      setRichTextIfExists('Slug', article.slug);
      setRichTextIfExists('Excerpt', article.excerpt);
      setRichTextIfExists('Meta Description', article.seoDescription || article.excerpt);
      setRichTextIfExists('SEO Title', article.seoTitle);
      setRichTextIfExists('SEO Description', article.seoDescription);
      setRichTextIfExists('Focus Keyword', article.focusKeyword);
      setRichTextIfExists('Alt Text', article.coverImageAlt);
      setRichTextIfExists('Cover Alt', article.coverImageAlt);
      setRichTextIfExists('Author', article.author);
      setRichTextIfExists('QC Notes', enrichedQcNotes.join(' | '));

      if (effectiveScheduledDate && schemaProps['Scheduled Date']) {
        if (schemaProps['Scheduled Date'].type === 'date') {
          properties['Scheduled Date'] = {
            date: { start: effectiveScheduledDate },
          };
        } else if (schemaProps['Scheduled Date'].type === 'rich_text') {
          setRichTextIfExists('Scheduled Date', effectiveScheduledDate);
        }
      }

      if (schemaProps['Category']?.type === 'select') {
        const validOptions: string[] =
          schemaProps['Category']?.select?.options?.map((o: any) => o.name) || [];
        let selectedCat: ArticleCategory = article.category;
        if (validOptions.length > 0 && !validOptions.includes(selectedCat)) {
          const matched = validOptions.find(
            (v) => v.toLowerCase() === selectedCat.toLowerCase()
          );
          if (matched) selectedCat = matched;
        }
        properties['Category'] = { select: { name: selectedCat } };
      }

      const fullCover = article.coverImage.startsWith('http')
        ? article.coverImage
        : `${PRODUCTION_BASE_URL}${article.coverImage}`;
      const coverPropName = schemaProps['Cover Image']
        ? 'Cover Image'
        : schemaProps['Cover']
        ? 'Cover'
        : null;
      if (coverPropName && schemaProps[coverPropName]?.type === 'url' && !isExpiringNotionFileUrl(fullCover)) {
        properties[coverPropName] = { url: fullCover };
      }

      if (schemaProps['Tags']?.type === 'multi_select') {
        properties['Tags'] = {
          multi_select: article.tags.slice(0, 8).map((t) => ({
            name: t.replace(/,/g, '').slice(0, 90),
          })),
        };
      }

      if (schemaProps['Published Date']?.type === 'date') {
        properties['Published Date'] = {
          date: { start: article.publishedDate },
        };
      }

      if (schemaProps['Updated Date']?.type === 'date') {
        properties['Updated Date'] = {
          date: { start: article.updatedDate || article.publishedDate },
        };
      }

      if (schemaProps['Content Source']) {
        const srcVal = options?.contentSource || 'AI Generated';
        if (schemaProps['Content Source'].type === 'select') {
          properties['Content Source'] = { select: { name: srcVal } };
        } else if (schemaProps['Content Source'].type === 'rich_text') {
          setRichTextIfExists('Content Source', srcVal);
        }
      }

      if (schemaProps['Editorial Status']) {
        const edVal =
          options?.editorialStatus ||
          (targetStatus === 'Published' ? 'Published' : 'Pending Editorial Review');
        if (schemaProps['Editorial Status'].type === 'select') {
          properties['Editorial Status'] = { select: { name: edVal } };
        } else if (schemaProps['Editorial Status'].type === 'status') {
          properties['Editorial Status'] = { status: { name: edVal } };
        } else if (schemaProps['Editorial Status'].type === 'rich_text') {
          setRichTextIfExists('Editorial Status', edVal);
        }
      }

      if (options?.medicalRiskLevel && schemaProps['Medical Risk Level']) {
        if (schemaProps['Medical Risk Level'].type === 'select') {
          properties['Medical Risk Level'] = { select: { name: options.medicalRiskLevel } };
        } else if (schemaProps['Medical Risk Level'].type === 'rich_text') {
          setRichTextIfExists('Medical Risk Level', options.medicalRiskLevel);
        }
      }

      if (options?.qcStatus && schemaProps['QC Status']) {
        if (schemaProps['QC Status'].type === 'select') {
          properties['QC Status'] = { select: { name: options.qcStatus } };
        } else if (schemaProps['QC Status'].type === 'rich_text') {
          setRichTextIfExists('QC Status', options.qcStatus);
        }
      }

      if (schemaProps['Status']) {
        if (schemaProps['Status'].type === 'select') {
          const opts: string[] =
            schemaProps['Status'].select?.options?.map((o: any) => o.name) || [];
          const desired = targetStatus;
          const fallbackOpt =
            opts.find((o) => o.toLowerCase() === desired.toLowerCase()) ||
            (desired === 'Published'
              ? opts.find((o) => o.toLowerCase() === 'done') || 'Published'
              : opts.find((o) => o.toLowerCase() === 'draft') ||
                opts.find((o) => o.toLowerCase() === 'not started') ||
                'Draft');
          properties['Status'] = { select: { name: fallbackOpt } };
        } else if (schemaProps['Status'].type === 'status') {
          const opts: string[] =
            schemaProps['Status'].status?.options?.map((o: any) => o.name) || [];
          const desiredName =
            targetStatus === 'Published'
              ? opts.find((o) => ['published', 'done'].includes(o.toLowerCase())) || 'Done'
              : opts.find((o) => ['draft', 'not started', 'in progress'].includes(o.toLowerCase())) ||
                'Not started';
          properties['Status'] = { status: { name: desiredName } };
        }
      }

      if (schemaProps['Featured']?.type === 'checkbox') {
        properties['Featured'] = { checkbox: targetStatus === 'Published' };
      }

      const allBlocks = htmlToNotionBlocks(article.contentHtml, article.highlightedTip);
      if (targetStatus === 'Draft' && qcNotes.length > 0) {
        allBlocks.unshift({
          object: 'block',
          type: 'callout',
          callout: {
            rich_text: [
              {
                type: 'text',
                text: {
                  content: `[Draft Review — Jadwal ${effectiveScheduledDate} — Alasan QC]: ${qcNotes.join('; ')}`.slice(
                    0,
                    1900
                  ),
                },
              },
            ],
          },
        });
      }

      const initialChildren = allBlocks.slice(0, 95);
      const remainingChildren = allBlocks.slice(95);

      const createPayload: Record<string, any> = {
        parent: { database_id: notion.databaseId },
        properties,
        children: initialChildren,
      };
      if (fullCover.startsWith('https://')) {
        createPayload.cover = {
          type: 'external',
          external: { url: fullCover },
        };
      }

      const createRes = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${notion.apiKey}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createPayload),
      });

      if (!createRes.ok) {
        const errBody = await createRes.text();
        return {
          success: false,
          storageTarget: 'notion',
          error: redactSecrets(`Notion API create page gagal (${createRes.status}): ${errBody}`),
        };
      }

      const createdPage = (await createRes.json()) as { id: string };

      for (let i = 0; i < remainingChildren.length; i += 95) {
        const chunk = remainingChildren.slice(i, i + 95);
        await fetch(`https://api.notion.com/v1/blocks/${createdPage.id}/children`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${notion.apiKey}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ children: chunk }),
        });
      }

      if (targetStatus === 'Published') {
        await invalidatePublishedArticlesCache();
      }

      return {
        success: true,
        storageTarget: 'notion',
        notionPageId: createdPage.id,
      };
    } catch (err: any) {
      return {
        success: false,
        storageTarget: 'notion',
        error: redactSecrets(err?.message || String(err)),
      };
    }
  }

  if (isVercelRuntime()) {
    return {
      success: false,
      storageTarget: 'notion',
      error:
        'NOTION_API_KEY dan NOTION_DATABASE_ID wajib dikonfigurasi di Vercel Environment Variables agar artikel tersimpan secara persisten.',
    };
  }

  // Non-Vercel local dev store fallback
  const local = await readLocalStore();
  if (local.localArticles.some((a) => a.slug.toLowerCase() === article.slug.toLowerCase())) {
    return {
      success: false,
      storageTarget: 'local-dev',
      duplicateBlocked: true,
      error: `Duplikasi lokal dicegah: slug "${article.slug}" sudah ada.`,
    };
  }

  const persistedArticle = {
    ...article,
    scheduledDate: effectiveScheduledDate,
    status: targetStatus,
    qcNotes,
    editorialStatus:
      options?.editorialStatus ||
      (targetStatus === 'Published' ? ('Published' as EditorialStatus) : ('Pending Editorial Review' as EditorialStatus)),
    contentSource: options?.contentSource || ('AI Generated' as ContentSource),
    ...(options?.medicalRiskLevel ? { medicalRiskLevel: options.medicalRiskLevel } : {}),
    source: 'local' as const,
  };
  local.localArticles = [persistedArticle, ...local.localArticles];
  await writeLocalStore(local);
  if (targetStatus === 'Published') {
    await invalidatePublishedArticlesCache();
  }

  return {
    success: true,
    storageTarget: 'local-dev',
    notionPageId: persistedArticle.id,
  };
}

export function buildHybridEditorialStatusSummary(
  catalog: ExistingArticleSummary[],
  logs: AutomationRunLog[]
) {
  const queueCounts: Record<string, number> = {};
  for (const statusName of EDITORIAL_STATUS_VALUES) {
    queueCounts[statusName] = 0;
  }

  for (const item of catalog) {
    const ed = (item.editorialStatus || '').trim();
    if (ed) {
      queueCounts[ed] = (queueCounts[ed] || 0) + 1;
    } else if (isSummaryPubliclyPublished(item)) {
      queueCounts['Published'] = (queueCounts['Published'] || 0) + 1;
    }
  }

  const pendingHumanActions = catalog
    .filter((item) => {
      const ed = (item.editorialStatus || '').trim();
      return (
        ed === 'Medical Hold' ||
        ed === 'Pending Editorial Review' ||
        ed === 'QC Failed / Revision Needed' ||
        ed === 'Ready to Publish' ||
        ed === 'Ready for AI Edit' ||
        ed === 'Editing in Progress'
      );
    })
    .slice(0, 20)
    .map((item) => ({
      pageId: item.id,
      title: item.title,
      slug: item.slug,
      editorialStatus: item.editorialStatus,
      contentSource: item.contentSource,
      medicalRiskLevel: item.medicalRiskLevel,
      targetPublishDate: item.targetPublishDate,
      author: item.author,
      reviewNotes: item.reviewNotes,
    }));

  const recentlyProcessedManuscripts = logs
    .filter(
      (l) =>
        Boolean(l.manuscriptPageId) ||
        l.editorialAction === 'process_ready_for_ai_edit' ||
        l.editorialAction === 'publish_ready_manuscript'
    )
    .slice(0, 15)
    .map((l) => ({
      timestampIso: l.timestampIso,
      mode: l.mode,
      status: l.status,
      editorialAction: l.editorialAction,
      editorialStatus: l.editorialStatus,
      contentSource: l.contentSource,
      medicalRiskLevel: l.medicalRiskLevel,
      manuscriptPageId: l.manuscriptPageId,
      slug: l.slug,
      modelUsed: l.modelUsed,
      aiEditSummary: l.aiEditSummary,
      reviewNotes: l.qcFailures || l.qcWarnings,
      message: l.message,
    }));

  const publishedHumanCount = countPublishedHumanArticles(catalog);
  const hybridEnabled = isHybridEditorialEnabled();
  const autoPublishEnvEnabled = isHybridAutoPublishEnabled();
  const zeroTouchEnabled = hybridEnabled && autoPublishEnvEnabled;
  const supervisedGateActive = !autoPublishEnvEnabled;

  return {
    enabled: hybridEnabled,
    autoPublishEnabled: zeroTouchEnabled,
    zeroTouchEnabled,
    autoPublishEnvEnabled,
    supervisedGateActive,
    publishedHumanCount,
    supervisedApprovalThreshold: MIN_APPROVED_HUMAN_PUBLICATIONS_FOR_AUTO_PUBLISH,
    supervisedApprovalRemaining: 0,
    archiveConfigured: Boolean((process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID || '').trim()),
    queueCounts,
    pendingHumanActions,
    recentlyProcessedManuscripts,
    latestEditorialResult: recentlyProcessedManuscripts[0] || null,
  };
}

export interface PendingEditorialReviewEntry {
  pageId: string;
  title: string;
  slug: string;
  contentSource: string;
  medicalRiskLevel?: string;
  intendedScheduleDate: string | null;
  publishedDate: string | null;
  scheduleDate: string | null;
  reason: string;
  blocksDailySchedule: false;
}

export function buildEditorialStatisticsSummary(params: {
  occupancy: ScheduleOccupancyState;
  hybridEditorial: ReturnType<typeof buildHybridEditorialStatusSummary>;
  missedScheduleDates: string[];
  availableKeywordsCount: number;
  totalQueuedKeywords: number;
}) {
  const { occupancy, hybridEditorial, missedScheduleDates, availableKeywordsCount, totalQueuedKeywords } = params;

  const pendingEditorialReviewItems: PendingEditorialReviewEntry[] = occupancy.enrichedCatalog
    .filter((item) => (item.editorialStatus || '').trim() === 'Pending Editorial Review')
    .map((item) => ({
      pageId: item.id,
      title: item.title,
      slug: item.slug,
      contentSource: item.contentSource || 'Unknown',
      medicalRiskLevel: item.medicalRiskLevel,
      intendedScheduleDate: toDateOnlyWIB(item.scheduledDate || item.targetPublishDate || '') || null,
      publishedDate: toDateOnlyWIB(item.publishedDate || '') || null,
      scheduleDate: toDateOnlyWIB(item.scheduledDate || item.targetPublishDate || '') || null,
      reason:
        item.reviewNotes ||
        `Artikel "${item.title}" tertahan di antrean Pending Editorial Review dan tidak menghalangi slot publikasi harian.`,
      blocksDailySchedule: false as const,
    }));

  const pendingCount = pendingEditorialReviewItems.length;
  // Guarantee exact alignment between queueCounts and stats
  hybridEditorial.queueCounts['Pending Editorial Review'] = pendingCount;

  const completedScheduleDates = Array.from(occupancy.completed.keys()).sort();
  const publishedCatalogArticlesCount = occupancy.enrichedCatalog.filter((item) =>
    isSummaryPubliclyPublished(item)
  ).length;

  return {
    pendingEditorialReviewDates: pendingEditorialReviewItems,
    scheduleStatus: {
      completedCount: completedScheduleDates.length,
      completedDates: completedScheduleDates,
      missedCount: missedScheduleDates.length,
      missedDates: missedScheduleDates,
      pendingEditorialReviewCount: pendingCount,
      medicalHoldCount: hybridEditorial.queueCounts['Medical Hold'] || 0,
      qcFailedCount: hybridEditorial.queueCounts['QC Failed / Revision Needed'] || 0,
      heldDraftsBlockSchedules: false,
    },
    stats: {
      totalCatalogArticles: occupancy.enrichedCatalog.length,
      publishedCatalogArticlesCount,
      completedSchedulesCount: completedScheduleDates.length,
      availableKeywordsCount,
      remainingKeywordsCount: availableKeywordsCount,
      totalQueuedKeywords,
      missedSchedulesCount: missedScheduleDates.length,
      pendingEditorialReviewCount: pendingCount,
      medicalHoldCount: hybridEditorial.queueCounts['Medical Hold'] || 0,
      qcFailedRevisionCount: hybridEditorial.queueCounts['QC Failed / Revision Needed'] || 0,
    },
  };
}

