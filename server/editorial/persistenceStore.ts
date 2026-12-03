import fs from 'node:fs/promises';
import path from 'node:path';
import { fallbackArticlesData, type Article, type ArticleCategory } from '../../src/lib/articlesData.ts';
import { getTodayDateWIB, parseDateJakartaMs, sortArticlesDescending, toDateOnlyWIB } from '../../src/lib/articleSort.ts';
import { htmlToNotionBlocks } from '../../src/lib/notionBlocks.ts';
import { PRODUCTION_BASE_URL } from '../../src/lib/sitemapCore.ts';
import {
  redactSecrets,
  type ModelAttemptTelemetry,
} from './articleGenerator.ts';

export type PersistenceMode = 'notion+kv' | 'notion' | 'local-dev' | 'unconfigured';

export interface AutomationRunLog {
  id: string;
  timestampIso: string;
  dateWIB: string;
  timeWIB: string;
  mode?: 'daily' | 'catch-up' | 'manual' | 'dry-run';
  scheduledDate?: string;
  publishedDate?: string;
  status:
    | 'published'
    | 'saved_as_draft_qc_failed'
    | 'skipped_disabled'
    | 'skipped_already_published_today'
    | 'skipped_no_unique_keyword'
    | 'failed';
  topic?: string;
  focusKeyword?: string;
  keywordSource?: string;
  slug?: string;
  wordCount?: number;
  attempts: number;
  retryCount?: number;
  primaryModel?: string;
  fallbackModels?: string[];
  modelUsed?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  httpStatus?: number;
  executionDurationMs?: number;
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
  notionPageId?: string;
  storageTarget?: 'notion' | 'local-dev';
}

export interface AutomationSettings {
  enabled: boolean;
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
  publishedDate: string;
  scheduledDate?: string;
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

interface LocalEditorialStoreData {
  enabled?: boolean;
  updatedAtIso?: string;
  logs: AutomationRunLog[];
  usedKeywords: string[];
  localArticles: Article[];
  completedSchedules?: Record<string, CompletedScheduleRecord>;
  lastSuccessfulPublication?: LastSuccessfulPublication;
}

const SETTINGS_KEY = 'sobatbunda:autopublish:settings';
const LOGS_KEY = 'sobatbunda:autopublish:logs';
const USED_KEYWORDS_KEY = 'sobatbunda:autopublish:used_keywords';
const LAST_SUCCESS_KEY = 'sobatbunda:autopublish:last_success';
const COMPLETED_SCHEDULES_KEY = 'sobatbunda:autopublish:completed_schedules';
const DAILY_LOCK_PREFIX = 'sobatbunda:autopublish:lock:';
const DAILY_DONE_PREFIX = 'sobatbunda:autopublish:done:';

const LOCAL_DATA_DIR = path.resolve(process.cwd(), '.data');
const LOCAL_STORE_PATH = path.resolve(LOCAL_DATA_DIR, 'editorial-store.json');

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

async function kvCommand(args: Array<string | number>): Promise<any> {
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

async function readLocalStore(): Promise<LocalEditorialStoreData> {
  if (isVercelRuntime()) {
    return { logs: [], usedKeywords: [], localArticles: [], completedSchedules: {} };
  }
  try {
    if (!LOCAL_STORE_PATH.startsWith(LOCAL_DATA_DIR + path.sep)) {
      throw new Error('Invalid local store path');
    }
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalEditorialStoreData>;
    return {
      enabled: parsed.enabled,
      updatedAtIso: parsed.updatedAtIso,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      usedKeywords: Array.isArray(parsed.usedKeywords) ? parsed.usedKeywords : [],
      localArticles: Array.isArray(parsed.localArticles) ? parsed.localArticles : [],
      completedSchedules:
        parsed.completedSchedules && typeof parsed.completedSchedules === 'object'
          ? parsed.completedSchedules
          : {},
      lastSuccessfulPublication: parsed.lastSuccessfulPublication,
    };
  } catch {
    return { logs: [], usedKeywords: [], localArticles: [], completedSchedules: {} };
  }
}

async function writeLocalStore(data: LocalEditorialStoreData): Promise<void> {
  if (isVercelRuntime()) return;
  if (!LOCAL_STORE_PATH.startsWith(LOCAL_DATA_DIR + path.sep)) {
    throw new Error('Invalid local store path');
  }
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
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

  // Derive or cross-check against published Notion/catalog entries so it stays accurate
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
    if (catalogMs > storedMs) {
      return {
        title: newestCatalog.title,
        slug: newestCatalog.slug,
        publishedDate: toDateOnlyWIB(newestCatalog.publishedDate) || newestCatalog.publishedDate,
        scheduledDate: newestCatalog.scheduledDate,
        publishedAtIso:
          toDateOnlyWIB(newestCatalog.publishedDate)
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
      const status =
        props['Status']?.select?.name ||
        props['Status']?.status?.name ||
        'Draft';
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
        publishedDate,
        scheduledDate,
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
          publishedDate: art.publishedDate,
          scheduledDate: art.scheduledDate,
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
        focusKeyword: art.focusKeyword,
        tags: art.tags,
        plainExcerpt: art.excerpt,
        source: 'fallback',
      });
    }
  }

  return summaries;
}

export async function getLocalPublishedArticles(): Promise<Article[]> {
  if (isVercelRuntime()) return [];
  const local = await readLocalStore();
  return sortArticlesDescending(
    local.localArticles.filter((a) => a.status === 'Published' || a.status === 'Done')
  );
}

/**
 * Returns a map of schedule dates (YYYY-MM-DD WIB) that already have a completed Published article.
 * Uses `scheduledDate` when present (so catch-up publishes on a later date never consume today's schedule!).
 */
export async function getCompletedScheduleDates(
  catalog?: ExistingArticleSummary[]
): Promise<Map<string, CompletedScheduleRecord>> {
  const completed = new Map<string, CompletedScheduleRecord>();
  const kv = getKVCredentials();

  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', COMPLETED_SCHEDULES_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as Record<string, CompletedScheduleRecord>;
        for (const [dateKey, rec] of Object.entries(parsed || {})) {
          if (dateKey && rec?.slug) {
            completed.set(dateKey, rec);
          }
        }
      }
    } catch {
      // ignore KV error
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    for (const [dateKey, rec] of Object.entries(local.completedSchedules || {})) {
      if (dateKey && rec?.slug) {
        completed.set(dateKey, rec);
      }
    }
  }

  const summaries = catalog || (await getExistingCatalogSummaries().catch(() => []));
  for (const item of summaries) {
    const statusLower = item.status.trim().toLowerCase();
    if (statusLower !== 'published' && statusLower !== 'done') continue;
    const effectiveSchedule = getEffectiveScheduleDate(item);
    if (effectiveSchedule && !completed.has(effectiveSchedule)) {
      completed.set(effectiveSchedule, {
        scheduleDate: effectiveSchedule,
        slug: item.slug,
        publishedDate: toDateOnlyWIB(item.publishedDate) || effectiveSchedule,
        title: item.title,
        completedAtIso: new Date().toISOString(),
      });
    }
  }

  return completed;
}

/**
 * Checks Notion, KV, and local store to ensure strictly <= 1 Published article per scheduled WIB day.
 * Catch-up publishes for previous missed schedule dates check & lock only their target `scheduleDateWIB`,
 * so they NEVER block today's or tomorrow's (e.g., Dec 4) regular daily schedule.
 */
export async function checkAndAcquireDailyPublishLock(
  scheduleDateWIB: string
): Promise<{ locked: boolean; reason?: string; existingSlug?: string }> {
  const kv = getKVCredentials();

  // 1. Check KV "done" marker & completed schedule map
  if (kv.configured) {
    const doneVal = await kvCommand(['GET', `${DAILY_DONE_PREFIX}${scheduleDateWIB}`]).catch(() => null);
    if (doneVal) {
      return {
        locked: false,
        reason: `Sudah ada artikel yang dipublikasikan untuk jadwal ${scheduleDateWIB} WIB.`,
        existingSlug: String(doneVal),
      };
    }

    try {
      const rawMap = await kvCommand(['GET', COMPLETED_SCHEDULES_KEY]);
      if (typeof rawMap === 'string' && rawMap.trim()) {
        const map = JSON.parse(rawMap) as Record<string, CompletedScheduleRecord>;
        if (map[scheduleDateWIB]?.slug) {
          return {
            locked: false,
            reason: `Jadwal ${scheduleDateWIB} WIB sudah terpenuhi ("${map[scheduleDateWIB].slug}").`,
            existingSlug: map[scheduleDateWIB].slug,
          };
        }
      }
    } catch {
      // ignore
    }
  }

  // 2. Query Notion / local store for Published/Done article assigned to `scheduleDateWIB`
  const notion = getNotionCredentials();
  if (notion.configured) {
    const notionArticles = await getAllNotionArticleSummaries();
    const publishedForSchedule = notionArticles.find((a) => {
      const statusLower = a.status.trim().toLowerCase();
      const isPub = statusLower === 'published' || statusLower === 'done';
      return isPub && getEffectiveScheduleDate(a) === scheduleDateWIB;
    });
    if (publishedForSchedule) {
      return {
        locked: false,
        reason: `Sudah ada artikel terbit di Notion untuk jadwal ${scheduleDateWIB} WIB ("${publishedForSchedule.title}").`,
        existingSlug: publishedForSchedule.slug,
      };
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    if (local.completedSchedules?.[scheduleDateWIB]?.slug) {
      return {
        locked: false,
        reason: `Jadwal lokal ${scheduleDateWIB} WIB sudah terpenuhi ("${local.completedSchedules[scheduleDateWIB].slug}").`,
        existingSlug: local.completedSchedules[scheduleDateWIB].slug,
      };
    }
    const publishedForSchedule = local.localArticles.find(
      (a) =>
        (a.status === 'Published' || a.status === 'Done') &&
        getEffectiveScheduleDate(a) === scheduleDateWIB
    );
    if (publishedForSchedule) {
      return {
        locked: false,
        reason: `Sudah ada artikel terbit secara lokal untuk jadwal ${scheduleDateWIB} WIB ("${publishedForSchedule.title}").`,
        existingSlug: publishedForSchedule.slug,
      };
    }
  }

  // 3. Acquire atomic short-lived execution lock in KV (180s TTL) to avoid concurrent Cron collision
  //    while never leaving a schedule permanently locked if an execution crashes.
  if (kv.configured) {
    const lockAcquired = await kvCommand([
      'SET',
      `${DAILY_LOCK_PREFIX}${scheduleDateWIB}`,
      new Date().toISOString(),
      'NX',
      'EX',
      180,
    ]);
    if (lockAcquired !== 'OK') {
      return {
        locked: false,
        reason: `Proses publikasi untuk jadwal ${scheduleDateWIB} sedang berjalan.`,
      };
    }
  }

  return { locked: true };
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
}

export async function releaseDailyPublishLock(scheduleDateWIB: string): Promise<void> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['DEL', `${DAILY_LOCK_PREFIX}${scheduleDateWIB}`]);
    } catch {
      // ignore
    }
  }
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
  options?: { existingCatalog?: ExistingArticleSummary[] }
): Promise<PersistArticleResult> {
  const notion = getNotionCredentials();
  const effectiveScheduledDate = article.scheduledDate || toDateOnlyWIB(article.publishedDate);

  // Duplicate guard across existing catalog before writing
  const catalogCheckList =
    options?.existingCatalog || (await getExistingCatalogSummaries().catch(() => []));
  const dupSlug = catalogCheckList.find(
    (item) => item.slug.toLowerCase() === article.slug.toLowerCase()
  );
  if (dupSlug) {
    return {
      success: false,
      storageTarget: notion.configured ? 'notion' : 'local-dev',
      duplicateBlocked: true,
      error: `Duplikasi dicegah: slug "/artikel/${article.slug}" sudah ada ("${dupSlug.title}").`,
    };
  }

  if (targetStatus === 'Published' && effectiveScheduledDate) {
    const dupSchedule = catalogCheckList.find((item) => {
      const s = item.status.trim().toLowerCase();
      return (
        (s === 'published' || s === 'done') &&
        getEffectiveScheduleDate(item) === effectiveScheduledDate
      );
    });
    if (dupSchedule) {
      return {
        success: false,
        storageTarget: notion.configured ? 'notion' : 'local-dev',
        duplicateBlocked: true,
        error: `Duplikasi jadwal dicegah: jadwal ${effectiveScheduledDate} sudah memiliki artikel terbit ("${dupSchedule.title}").`,
      };
    }
  }

  if (notion.configured) {
    try {
      // Double-check live Notion right before page creation so race conditions cannot duplicate
      const liveNotionSummaries = await getAllNotionArticleSummaries();
      const liveDupSlug = liveNotionSummaries.find(
        (n) => n.slug.toLowerCase() === article.slug.toLowerCase()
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
        ...(effectiveScheduledDate ? [`[Scheduled Date: ${effectiveScheduledDate}]`] : []),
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
      if (coverPropName && schemaProps[coverPropName]?.type === 'url') {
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
                  content: `[Draft Review — Alasan Quality Control]: ${qcNotes.join('; ')}`.slice(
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

  const persistedArticle: Article = {
    ...article,
    scheduledDate: effectiveScheduledDate,
    status: targetStatus,
    qcNotes,
    source: 'local',
  };
  local.localArticles = [persistedArticle, ...local.localArticles];
  await writeLocalStore(local);

  return {
    success: true,
    storageTarget: 'local-dev',
    notionPageId: persistedArticle.id,
  };
}
