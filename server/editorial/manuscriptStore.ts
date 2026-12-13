import crypto from 'node:crypto';
import type {
  ContentSource,
  EditorialQCStatus,
  EditorialStatus,
  MedicalRiskLevel,
} from '../../src/lib/articlesData.ts';
import { toDateOnlyWIB } from '../../src/lib/articleSort.ts';
import {
  convertNotionBlocksToHtml,
  isExpiringNotionFileUrl,
  isPrivateNotionBlock,
} from '../../src/lib/notion.ts';
import { selectAuthoritativeCoverCandidate } from '../../src/data/articleStockImages.ts';
import { PRODUCTION_BASE_URL } from '../../src/lib/sitemapCore.ts';
import { redactSecrets, resolveRuntimeExecutionConfig } from './articleGenerator.ts';
import {
  getKVCredentials,
  getNotionCredentials,
  isVercelRuntime,
  kvCommand,
  readLocalStore,
  writeLocalStore,
  type AutomationRunLog,
  type ManuscriptSnapshotRecord,
} from './persistenceStore.ts';
import { isReferenceInfrastructureFailureText } from './referenceVerifier.ts';

export const DEFAULT_HUMAN_AUTHOR = 'Tim Editorial SobatBunda';
export const STALE_EDITING_LOCK_MINUTES = 15;
export const MAX_INFRA_RECOVERY_ATTEMPTS = 2;
export const INFRA_RECOVERY_COOLDOWN_MS = 5 * 60 * 1000;
export const PRIORITY_INFRA_RECOVERY_PAGE_IDS = [
  '42e34334-c650-8037-be94-c08c7109e517',
  '42834334-c650-80c6-bd6b-f8e2ab5ff3b2',
] as const;

const MANUSCRIPT_SNAPSHOT_PREFIX = 'sobatbunda:editorial:manuscript:';
const MANUSCRIPT_PAGE_LOCK_PREFIX = 'sobatbunda:editorial:page_lock:';
const localManuscriptLocks = new Map<string, { ownerToken: string; expiresAtMs: number }>();

export interface NotionManuscript {
  pageId: string;
  manuscriptId: string;
  title: string;
  slug: string;
  category: string;
  tags: string[];
  excerpt: string;
  status: string;
  editorialStatus: EditorialStatus | string;
  contentSource: ContentSource | string;
  medicalRiskLevel?: MedicalRiskLevel | string;
  qcStatus?: EditorialQCStatus | string;
  qcNotes?: string;
  reviewNotes?: string;
  aiEditSummary?: string;
  author: string;
  originalAuthorPresent: boolean;
  originalTitle?: string;
  originalContent?: string;
  focusKeyword?: string;
  seoTitle?: string;
  seoDescription?: string;
  coverImageRaw?: string;
  coverImageIsExpiringNotionUrl: boolean;
  coverImageAlt?: string;
  targetPublishDate?: string;
  scheduledDate?: string;
  publishedDate?: string;
  createdTime: string;
  lastEditedTime: string;
  rawBlocks: Array<Record<string, any>>;
  bodyPlain: string;
  bodyHtml: string;
  wordCount: number;
}

export interface ManuscriptStoreTestHooks {
  fetchNotionPagesFn?: () => Promise<Array<Record<string, any>>>;
  fetchNotionPageFn?: (pageId: string) => Promise<Record<string, any> | null>;
  fetchNotionBlocksFn?: (pageId: string) => Promise<Array<Record<string, any>>>;
  fetchSchemaFn?: () => Promise<Record<string, any>>;
  updateNotionPageFn?: (params: {
    pageId: string;
    properties: Record<string, any>;
    cover?: Record<string, any>;
  }) => Promise<{ ok: boolean; status: number; lastEditedTime?: string; error?: string }>;
  appendNotionBlocksFn?: (
    pageId: string,
    children: Array<Record<string, any>>
  ) => Promise<{ ok: boolean; status: number; error?: string }>;
  deleteNotionBlockFn?: (
    blockId: string
  ) => Promise<{ ok: boolean; status: number; error?: string }>;
  archiveCreateFn?: (record: ManuscriptSnapshotRecord) => Promise<{ ok: boolean; archivePageId?: string; error?: string }>;
  snapshotStore?: Map<string, ManuscriptSnapshotRecord>;
  lockStore?: Map<string, { ownerToken: string; expiresAtMs: number }>;
  requireNotionDurableVerification?: boolean;
}

export function computeManuscriptId(pageId: string): string {
  return crypto.createHash('sha256').update(`sobatbunda:manuscript:${pageId}`).digest('hex').slice(0, 16);
}

export function computeRevisionId(
  pageId: string,
  normalizedContent: string,
  versionMarker = ''
): string {
  return crypto
    .createHash('sha256')
    .update(`${pageId}|${normalizedContent}|${versionMarker}`)
    .digest('hex')
    .slice(0, 16);
}

export function computeContentChecksum(title: string, bodyPlain: string): string {
  return crypto
    .createHash('sha256')
    .update(`${title.trim()}\n---\n${bodyPlain.trim()}`)
    .digest('hex');
}

export function resolveHumanAuthorName(rawAuthor?: string | null): {
  author: string;
  originalAuthorPresent: boolean;
} {
  const clean = (rawAuthor || '').trim();
  if (!clean) {
    return { author: DEFAULT_HUMAN_AUTHOR, originalAuthorPresent: false };
  }
  return { author: clean, originalAuthorPresent: true };
}

function richTextToPlain(
  richText?: Array<{ plain_text?: string; text?: { content?: string } }>
): string {
  if (!Array.isArray(richText)) return '';
  return richText.map((t) => t.plain_text ?? t.text?.content ?? '').join('');
}

/**
 * Splits arbitrarily long text into Notion-API-compliant rich_text items (<= 1900 chars per segment,
 * max 100 segments per Notion property). Supports smaller chunk sizes so prefixes never truncate content.
 */
export function buildChunkedNotionRichText(
  rawText: string,
  maxItems = 95,
  segmentLength = 1900
): Array<{ type: 'text'; text: { content: string } }> {
  const text = (rawText || '').trim();
  if (!text) return [];
  const step = Math.max(200, Math.min(1900, segmentLength));
  const chunks: Array<{ type: 'text'; text: { content: string } }> = [];
  for (let i = 0; i < text.length && chunks.length < maxItems; i += step) {
    chunks.push({
      type: 'text',
      text: { content: text.slice(i, i + step) },
    });
  }
  return chunks;
}

export function htmlToPlainText(html: string): string {
  return (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countPlainWords(plainText: string): number {
  const trimmed = (plainText || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter((w) => /[a-zA-Z0-9\u00C0-\u024F]/.test(w)).length;
}

function isPrivateManuscriptBlock(block: Record<string, any>): boolean {
  if (isPrivateNotionBlock(block)) return true;
  const type = block?.type;
  const data = type ? block[type] : undefined;
  const plain = richTextToPlain(data?.rich_text).trim().toLowerCase();
  if (!plain) return false;
  return (
    plain.startsWith('[arsip naskah asli') ||
    plain.startsWith('[draft review') ||
    plain.startsWith('[editorial archive') ||
    plain.startsWith('[original manuscript archive')
  );
}

export function extractBlocksPlainText(blocks: Array<Record<string, any>>): string {
  const lines: string[] = [];
  for (const blk of blocks || []) {
    if (isPrivateManuscriptBlock(blk)) continue;
    const type = blk?.type;
    const data = type ? blk[type] : undefined;
    const text = richTextToPlain(data?.rich_text).trim();
    if (text) lines.push(text);
  }
  return lines.join('\n\n');
}

export function parseNotionPageToManuscript(
  page: Record<string, any>,
  blocks: Array<Record<string, any>>
): NotionManuscript {
  const props = page.properties || {};
  const title =
    richTextToPlain(props['Title']?.title) ||
    richTextToPlain(props['Name']?.title) ||
    '';
  const rawSlug = richTextToPlain(props['Slug']?.rich_text);
  const slug =
    rawSlug.trim() ||
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  const category = props['Category']?.select?.name || 'Tips Bunda';
  const tags = Array.isArray(props['Tags']?.multi_select)
    ? props['Tags'].multi_select.map((t: { name: string }) => t.name)
    : [];
  const excerpt =
    richTextToPlain(props['Excerpt']?.rich_text) ||
    richTextToPlain(props['Meta Description']?.rich_text) ||
    '';
  const status =
    props['Status']?.select?.name ||
    props['Status']?.status?.name ||
    richTextToPlain(props['Status']?.rich_text) ||
    '';
  const editorialStatus =
    props['Editorial Status']?.select?.name ||
    props['Editorial Status']?.status?.name ||
    richTextToPlain(props['Editorial Status']?.rich_text) ||
    '';
  const contentSource =
    props['Content Source']?.select?.name ||
    richTextToPlain(props['Content Source']?.rich_text) ||
    '';
  const medicalRiskLevel =
    props['Medical Risk Level']?.select?.name ||
    richTextToPlain(props['Medical Risk Level']?.rich_text) ||
    undefined;
  const qcStatus =
    props['QC Status']?.select?.name ||
    richTextToPlain(props['QC Status']?.rich_text) ||
    undefined;
  const qcNotes = richTextToPlain(props['QC Notes']?.rich_text) || undefined;
  const reviewNotes = richTextToPlain(props['Review Notes']?.rich_text) || undefined;
  const aiEditSummary = richTextToPlain(props['AI Edit Summary']?.rich_text) || undefined;

  const rawAuthorProp = richTextToPlain(props['Author']?.rich_text);
  const resolvedAuthor = resolveHumanAuthorName(rawAuthorProp);

  const originalTitle = richTextToPlain(props['Original Title']?.rich_text) || undefined;
  const originalContent = richTextToPlain(props['Original Content']?.rich_text) || undefined;
  const focusKeyword = richTextToPlain(props['Focus Keyword']?.rich_text) || undefined;
  const seoTitle = richTextToPlain(props['SEO Title']?.rich_text) || undefined;
  const seoDescription =
    richTextToPlain(props['SEO Description']?.rich_text) ||
    richTextToPlain(props['Meta Description']?.rich_text) ||
    undefined;

  const coverCandidateList = [
    props['Cover Image']?.url,
    props['Cover']?.url,
    props['Cover Image']?.files?.[0]?.external?.url,
    props['Cover Image']?.files?.[0]?.file?.url,
    props['Cover']?.files?.[0]?.external?.url,
    props['Cover']?.files?.[0]?.file?.url,
    richTextToPlain(props['Cover Image']?.rich_text),
    richTextToPlain(props['Cover']?.rich_text),
    page.cover?.external?.url,
    page.cover?.file?.url,
  ];
  const { selectedUrl: selectedCoverUrl, hadOnlyExpiring } =
    selectAuthoritativeCoverCandidate(coverCandidateList);
  const firstNonEmptyCover =
    coverCandidateList.find((u) => typeof u === 'string' && u.trim().length > 0)?.trim() || '';
  const rawCoverCandidate = selectedCoverUrl || (hadOnlyExpiring ? firstNonEmptyCover : '');
  const coverIsExpiringOnly = !selectedCoverUrl && hadOnlyExpiring;

  const coverImageAlt =
    richTextToPlain(props['Alt Text']?.rich_text) ||
    richTextToPlain(props['Cover Alt']?.rich_text) ||
    undefined;

  const targetPublishDateRaw =
    props['Target Publish Date']?.date?.start ||
    richTextToPlain(props['Target Publish Date']?.rich_text) ||
    '';
  const scheduledDateRaw =
    props['Scheduled Date']?.date?.start ||
    richTextToPlain(props['Scheduled Date']?.rich_text) ||
    '';
  const publishedDateRaw = props['Published Date']?.date?.start || '';

  const visibleBlocks = (blocks || []).filter((blk) => !isPrivateManuscriptBlock(blk));
  const bodyHtml = convertNotionBlocksToHtml(visibleBlocks);
  const bodyPlain = extractBlocksPlainText(visibleBlocks) || htmlToPlainText(bodyHtml);

  return {
    pageId: page.id,
    manuscriptId: computeManuscriptId(page.id),
    title,
    slug,
    category,
    tags,
    excerpt,
    status,
    editorialStatus,
    contentSource,
    medicalRiskLevel,
    qcStatus,
    qcNotes,
    reviewNotes,
    aiEditSummary,
    author: resolvedAuthor.author,
    originalAuthorPresent: resolvedAuthor.originalAuthorPresent,
    originalTitle,
    originalContent,
    focusKeyword,
    seoTitle,
    seoDescription,
    coverImageRaw: rawCoverCandidate || undefined,
    coverImageIsExpiringNotionUrl: coverIsExpiringOnly || isExpiringNotionFileUrl(rawCoverCandidate),
    coverImageAlt,
    targetPublishDate: targetPublishDateRaw ? toDateOnlyWIB(targetPublishDateRaw) || undefined : undefined,
    scheduledDate: scheduledDateRaw ? toDateOnlyWIB(scheduledDateRaw) || undefined : undefined,
    publishedDate: publishedDateRaw ? toDateOnlyWIB(publishedDateRaw) || undefined : undefined,
    createdTime: page.created_time || new Date().toISOString(),
    lastEditedTime: page.last_edited_time || page.created_time || new Date().toISOString(),
    rawBlocks: visibleBlocks,
    bodyPlain,
    bodyHtml,
    wordCount: countPlainWords(bodyPlain),
  };
}

export async function acquireManuscriptProcessingLock(
  pageId: string,
  options?: { ttlSeconds?: number; _testHooks?: ManuscriptStoreTestHooks }
): Promise<{ locked: boolean; ownerToken?: string; reason?: string }> {
  const ttlSeconds = Math.max(
    120,
    Math.round(options?.ttlSeconds ?? resolveRuntimeExecutionConfig().lockTtlSeconds)
  );
  const ownerToken = `mslock-${Date.now()}-${crypto.randomUUID()}`;
  const lockKey = `${MANUSCRIPT_PAGE_LOCK_PREFIX}${pageId}`;

  if (options?._testHooks?.lockStore) {
    const nowMs = Date.now();
    const existing = options._testHooks.lockStore.get(lockKey);
    if (existing && existing.expiresAtMs > nowMs) {
      return {
        locked: false,
        reason: `Naskah ${pageId} sedang dikunci oleh worker editorial lain.`,
      };
    }
    options._testHooks.lockStore.set(lockKey, {
      ownerToken,
      expiresAtMs: nowMs + ttlSeconds * 1000,
    });
    return { locked: true, ownerToken };
  }

  const kv = getKVCredentials();
  if (kv.configured) {
    const res = await kvCommand(['SET', lockKey, ownerToken, 'NX', 'EX', ttlSeconds]);
    if (res !== 'OK') {
      return {
        locked: false,
        reason: `Naskah ${pageId} sedang diproses oleh worker editorial lain.`,
      };
    }
    return { locked: true, ownerToken };
  }

  const nowMs = Date.now();
  const active = localManuscriptLocks.get(lockKey);
  if (active && active.expiresAtMs > nowMs) {
    return {
      locked: false,
      reason: `Naskah ${pageId} sedang diproses secara lokal hingga ${new Date(active.expiresAtMs).toISOString()}.`,
    };
  }
  localManuscriptLocks.set(lockKey, {
    ownerToken,
    expiresAtMs: nowMs + ttlSeconds * 1000,
  });
  return { locked: true, ownerToken };
}

export async function releaseManuscriptProcessingLock(
  pageId: string,
  ownerToken?: string,
  options?: { _testHooks?: ManuscriptStoreTestHooks }
): Promise<boolean> {
  if (!ownerToken) return false;
  const lockKey = `${MANUSCRIPT_PAGE_LOCK_PREFIX}${pageId}`;

  if (options?._testHooks?.lockStore) {
    const cur = options._testHooks.lockStore.get(lockKey);
    if (!cur || cur.ownerToken !== ownerToken) return false;
    options._testHooks.lockStore.delete(lockKey);
    return true;
  }

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const luaScript =
        "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end";
      const deleted = await kvCommand(['EVAL', luaScript, 1, lockKey, ownerToken]);
      return Number(deleted) === 1;
    } catch {
      const cur = await kvCommand(['GET', lockKey]).catch(() => null);
      if (cur === ownerToken) {
        const deleted = await kvCommand(['DEL', lockKey]).catch(() => 0);
        return Number(deleted) === 1;
      }
      return false;
    }
  }

  const cur = localManuscriptLocks.get(lockKey);
  if (!cur || cur.ownerToken !== ownerToken) return false;
  localManuscriptLocks.delete(lockKey);
  return true;
}

export function isManuscriptStaleEditing(
  manuscript: Pick<NotionManuscript, 'editorialStatus' | 'lastEditedTime'>,
  nowMs: number = Date.now(),
  staleMinutes: number = STALE_EDITING_LOCK_MINUTES
): boolean {
  if ((manuscript.editorialStatus || '').trim().toLowerCase() !== 'editing in progress') {
    return false;
  }
  const editedMs = Date.parse(manuscript.lastEditedTime || '');
  if (Number.isNaN(editedMs)) return false;
  return nowMs - editedMs >= staleMinutes * 60 * 1000;
}

export function normalizeNotionPageId(pageId?: string | null): string {
  return (pageId || '').trim().toLowerCase().replace(/-/g, '');
}

export function isPriorityIncidentRecoveryPage(pageId?: string | null): boolean {
  const norm = normalizeNotionPageId(pageId);
  if (!norm) return false;
  return PRIORITY_INFRA_RECOVERY_PAGE_IDS.some((id) => normalizeNotionPageId(id) === norm);
}

export interface ManuscriptInfraRecoveryEligibility {
  eligible: boolean;
  isPriorityIncidentPage: boolean;
  attemptCount: number;
  reason:
    | 'eligible_reference_verifier_infra_recovery'
    | 'not_recoverable_status'
    | 'not_human_ai_edited_source'
    | 'medical_hold_preserved'
    | 'manual_review_decision_preserved'
    | 'no_reference_infra_error_evidence'
    | 'newer_human_revision_detected'
    | 'max_recovery_attempts_reached'
    | 'recovery_cooldown_active';
}

/**
 * Evaluates whether a stalled `Human + AI Edited` manuscript (`QC Failed / Revision Needed`
 * or `Pending Editorial Review`) qualifies for autonomous recovery after the reference-verifier
 * infrastructure fix. Never releases `Medical Hold`, never overrides manual editor decisions,
 * and refuses to overwrite newer human Notion edits.
 */
export function assessManuscriptInfraRecoveryEligibility(
  manuscript: Pick<
    NotionManuscript,
    | 'pageId'
    | 'editorialStatus'
    | 'contentSource'
    | 'medicalRiskLevel'
    | 'reviewNotes'
    | 'qcNotes'
    | 'lastEditedTime'
  >,
  logs: AutomationRunLog[] = [],
  nowMs: number = Date.now()
): ManuscriptInfraRecoveryEligibility {
  const isPriorityIncidentPage = isPriorityIncidentRecoveryPage(manuscript.pageId);
  const edStatus = (manuscript.editorialStatus || '').trim();
  const src = (manuscript.contentSource || '').trim();
  const risk = (manuscript.medicalRiskLevel || '').trim().toLowerCase();

  if (edStatus === 'Medical Hold' || risk === 'high') {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: 0,
      reason: 'medical_hold_preserved',
    };
  }

  if (edStatus !== 'QC Failed / Revision Needed' && edStatus !== 'Pending Editorial Review') {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: 0,
      reason: 'not_recoverable_status',
    };
  }

  if (src === 'AI Generated' || (!isPriorityIncidentPage && src !== 'Human + AI Edited')) {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: 0,
      reason: 'not_human_ai_edited_source',
    };
  }

  const combinedNotes = [manuscript.reviewNotes || '', manuscript.qcNotes || '']
    .join(' | ')
    .trim();

  if (
    /\b(ditolak\s+manual|keputusan\s+editor|manual\s+hold|human\s+review\s+hold|jangan\s+terbitkan|tahan\s+manual|revisi\s+manual\s+editor|stage\s+2\s+penghapusan\s+blok\s+lama\s+tidak\s+lengkap)\b/i.test(
      combinedNotes
    )
  ) {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: 0,
      reason: 'manual_review_decision_preserved',
    };
  }

  const targetPageNorm = normalizeNotionPageId(manuscript.pageId);
  const logsForPage = (logs || [])
    .filter((l) => {
      const logPage = normalizeNotionPageId(l.manuscriptPageId || l.notionPageId);
      return Boolean(targetPageNorm && logPage && logPage === targetPageNorm);
    })
    .sort((a, b) => Date.parse(b.timestampIso || '') - Date.parse(a.timestampIso || ''));

  const latestNonPublishedLog = logsForPage.find((l) => l.status !== 'published');
  const editedMs = Date.parse(manuscript.lastEditedTime || '');
  const failedLogMs = latestNonPublishedLog ? Date.parse(latestNonPublishedLog.timestampIso || '') : NaN;
  if (!Number.isNaN(editedMs) && !Number.isNaN(failedLogMs) && editedMs - failedLogMs > 5_000) {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: 0,
      reason: 'newer_human_revision_detected',
    };
  }

  const logTexts = logsForPage
    .map((l) => [l.error, l.message, ...(l.qcFailures || []), ...(l.qcWarnings || [])].join(' | '))
    .join(' | ');

  const hasLegacyRefFailurePattern =
    /referensi\s+gagal\s+verifikasi|seluruh\s+url\s+referensi\s+kesehatan\s+gagal|referensi\s+untuk\s+klaim\s+klinis\/statistik\s+tidak\s+dapat\s+diverifikasi|verifikasi\s+referensi\s+eksternal\s+gagal/i.test(
      `${combinedNotes} | ${logTexts}`
    );

  const hasTransientExecutionFailurePattern =
    /gemini.*(?:timeout|timed out|429|500|502|503|504|resource_exhausted|deadline|gagal|autentikasi)|batas\s+waktu\s+(?:penyuntingan|generasi)|seluruh\s+model\s+gemini\s+gagal|penyuntingan\s+ai\s+tertunda|timeout\s+pada\s+model|runtime\s+budget|anggaran\s+waktu|rate\s+limit|http\s*(?:429|500|502|503|504)\b|transient_network_error|(?:econnreset|etimedout|socket\s+hang\s+up|fetch\s+failed)|cover\s+url.*(?:timeout|timed out|gagal)/i.test(
      `${combinedNotes} | ${logTexts}`
    );

  const hasPrioritySelfCorrectionFixableEvidence =
    isPriorityIncidentPage &&
    (edStatus === 'QC Failed / Revision Needed' ||
      /jumlah\s+kata|terlalu\s+pendek|488\s+kata|minimal\s+wajib|kurang\s+dari\s+500|keyword|cannibalization|referensi|invalid\s+ip|meta\s+(?:title|description)|seo|internal\s+link|external\s+link|tautan|heading|h2|paragraf|slug|cover|featured\s+image|sapaan|mama|kremesan|abon|excerpt|tertunda|gagal|timeout|qc/i.test(
        `${combinedNotes} | ${logTexts}`
      ));

  const hasInfraEvidence =
    isReferenceInfrastructureFailureText(combinedNotes) ||
    isReferenceInfrastructureFailureText(logTexts) ||
    hasLegacyRefFailurePattern ||
    hasTransientExecutionFailurePattern ||
    hasPrioritySelfCorrectionFixableEvidence;

  if (!hasInfraEvidence) {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: 0,
      reason: 'no_reference_infra_error_evidence',
    };
  }

  const recoveryLogs = logsForPage.filter((l) => l.infraRecoveryAttempt === true && l.status !== 'published');
  if (recoveryLogs.length >= MAX_INFRA_RECOVERY_ATTEMPTS) {
    return {
      eligible: false,
      isPriorityIncidentPage,
      attemptCount: recoveryLogs.length,
      reason: 'max_recovery_attempts_reached',
    };
  }

  if (recoveryLogs.length > 0) {
    const lastAttemptMs = Date.parse(recoveryLogs[0].timestampIso || '');
    if (!Number.isNaN(lastAttemptMs) && nowMs - lastAttemptMs < INFRA_RECOVERY_COOLDOWN_MS) {
      return {
        eligible: false,
        isPriorityIncidentPage,
        attemptCount: recoveryLogs.length,
        reason: 'recovery_cooldown_active',
      };
    }
  }

  return {
    eligible: true,
    isPriorityIncidentPage,
    attemptCount: recoveryLogs.length,
    reason: 'eligible_reference_verifier_infra_recovery',
  };
}

export function extractSnapshotFromNotionBlocks(
  pageId: string,
  blocks: Array<Record<string, any>>,
  pageProps?: Record<string, any>
): ManuscriptSnapshotRecord | null {
  let headerMeta: { manuscriptId?: string; checksum?: string; author?: string; title?: string } | null = null;
  const parts: Array<{ index: number; text: string }> = [];
  let structureJson = '';

  for (const blk of blocks || []) {
    const type = blk?.type;
    const data = type ? blk[type] : undefined;
    const plain = richTextToPlain(data?.rich_text);
    if (!plain) continue;

    if (plain.startsWith('[Arsip Naskah Asli — JANGAN UBAH]')) {
      const idM = plain.match(/ID:\s*([^|]+)/);
      const chkM = plain.match(/Checksum:\s*([a-f0-9]{12,64})/i);
      const authM = plain.match(/Penulis:\s*([^|]+)/);
      const titleM = plain.match(/Judul Asli:\s*(.+)$/);
      headerMeta = {
        manuscriptId: idM?.[1]?.trim(),
        checksum: chkM?.[1]?.trim(),
        author: authM?.[1]?.trim(),
        title: titleM?.[1]?.trim(),
      };
    } else {
      const partMatch = plain.match(/^\[Arsip Naskah Asli — Bagian (\d+)\]\s([\s\S]*)$/);
      if (partMatch) {
        parts.push({ index: Number(partMatch[1]), text: partMatch[2] });
      } else {
        const structMatch = plain.match(/^\[Arsip Naskah Asli — Struktur Blok \d+\]\s([\s\S]*)$/);
        if (structMatch) {
          structureJson += structMatch[1];
        }
      }
    }
  }

  const propTitle = pageProps ? richTextToPlain(pageProps['Original Title']?.rich_text).trim() : '';
  const propContent = pageProps ? richTextToPlain(pageProps['Original Content']?.rich_text).trim() : '';
  const propAuthor = pageProps ? richTextToPlain(pageProps['Author']?.rich_text).trim() : '';

  const assembledContent =
    parts.length > 0
      ? parts
          .sort((a, b) => a.index - b.index)
          .map((p) => p.text)
          .join('')
          .trim()
      : propContent;

  const originalTitle = (headerMeta?.title || propTitle).trim();
  if (!originalTitle || !assembledContent) return null;

  const computedChecksum = computeContentChecksum(originalTitle, assembledContent);
  if (headerMeta?.checksum && headerMeta.checksum.length === 64 && headerMeta.checksum !== computedChecksum) {
    return null;
  }

  let parsedBlocks: Array<Record<string, any>> = [];
  if (structureJson) {
    try {
      const parsed = JSON.parse(structureJson);
      if (Array.isArray(parsed)) parsedBlocks = parsed;
    } catch {
      parsedBlocks = [];
    }
  }

  return {
    pageId,
    manuscriptId: headerMeta?.manuscriptId || computeManuscriptId(pageId),
    revisionId: computeRevisionId(pageId, assembledContent, 'original'),
    originalChecksum: computedChecksum,
    originalTitle,
    originalContentPlain: assembledContent,
    originalBlocks: parsedBlocks,
    author: headerMeta?.author || propAuthor || DEFAULT_HUMAN_AUTHOR,
    preservedAtIso: new Date().toISOString(),
  };
}

async function fetchSingleNotionPage(
  pageId: string,
  _testHooks?: ManuscriptStoreTestHooks
): Promise<Record<string, any> | null> {
  if (_testHooks?.fetchNotionPageFn) {
    return _testHooks.fetchNotionPageFn(pageId);
  }
  const notion = getNotionCredentials();
  if (!notion.configured) return null;
  const res = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
    headers: {
      Authorization: `Bearer ${notion.apiKey}`,
      'Notion-Version': '2022-06-28',
    },
  });
  if (!res.ok) return null;
  return (await res.json()) as Record<string, any>;
}

async function findNotionArchiveRecord(
  pageId: string,
  _testHooks?: ManuscriptStoreTestHooks
): Promise<ManuscriptSnapshotRecord | null> {
  const archiveDbId = (process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID || '').trim();
  const notion = getNotionCredentials();
  if (!archiveDbId || !notion.configured) return null;

  try {
    const queryRes = await fetch(`https://api.notion.com/v1/databases/${archiveDbId}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        page_size: 5,
        filter: {
          property: 'Source Page ID',
          rich_text: { equals: pageId },
        },
      }),
    });
    if (!queryRes.ok) return null;
    const payload = (await queryRes.json()) as { results?: Array<Record<string, any>> };
    const archivePage = payload.results?.[0];
    if (!archivePage?.id) return null;

    const props = archivePage.properties || {};
    let titleKey = 'Name';
    for (const [k, v] of Object.entries(props)) {
      if ((v as any)?.type === 'title') {
        titleKey = k;
        break;
      }
    }
    const rawArchiveTitle = richTextToPlain(props[titleKey]?.title).replace(/^\[Archive\]\s*/i, '').trim();
    const expectedChecksum = richTextToPlain(props['Checksum']?.rich_text).trim();
    const author = richTextToPlain(props['Author']?.rich_text).trim() || DEFAULT_HUMAN_AUTHOR;
    const archiveBlocks = await fetchPageBlocks(archivePage.id, _testHooks);
    const plainBody = archiveBlocks
      .map((blk) => richTextToPlain(blk?.[blk.type]?.rich_text))
      .filter(Boolean)
      .join('')
      .trim();

    if (!rawArchiveTitle || !plainBody) return null;
    const actualChecksum = computeContentChecksum(rawArchiveTitle, plainBody);
    if (expectedChecksum && expectedChecksum !== actualChecksum) {
      return null;
    }

    return {
      pageId,
      manuscriptId: computeManuscriptId(pageId),
      revisionId: computeRevisionId(pageId, plainBody, 'original'),
      originalChecksum: expectedChecksum || actualChecksum,
      originalTitle: rawArchiveTitle,
      originalContentPlain: plainBody,
      originalBlocks: [],
      author,
      preservedAtIso: archivePage.created_time || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function getManuscriptSnapshot(
  pageId: string,
  options?: { _testHooks?: ManuscriptStoreTestHooks }
): Promise<ManuscriptSnapshotRecord | null> {
  if (options?._testHooks?.snapshotStore) {
    return options._testHooks.snapshotStore.get(pageId) || null;
  }

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', `${MANUSCRIPT_SNAPSHOT_PREFIX}${pageId}`]);
      if (typeof raw === 'string' && raw.trim()) {
        return JSON.parse(raw) as ManuscriptSnapshotRecord;
      }
    } catch (err) {
      console.warn('[ManuscriptStore] Failed reading snapshot from KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    if (local.manuscriptSnapshots?.[pageId]) {
      return local.manuscriptSnapshots[pageId];
    }
  }

  // Durable authoritative fallback directly from Notion (Archive DB or inline private archive blocks)
  const fromArchiveDb = await findNotionArchiveRecord(pageId, options?._testHooks);
  if (fromArchiveDb) return fromArchiveDb;

  const [pageObj, blocks] = await Promise.all([
    fetchSingleNotionPage(pageId, options?._testHooks),
    fetchPageBlocks(pageId, options?._testHooks),
  ]);
  return extractSnapshotFromNotionBlocks(pageId, blocks, pageObj?.properties);
}

async function createNotionArchiveRecord(
  record: ManuscriptSnapshotRecord,
  options?: { _testHooks?: ManuscriptStoreTestHooks }
): Promise<{ ok: boolean; archivePageId?: string; error?: string }> {
  if (options?._testHooks?.archiveCreateFn) {
    return options._testHooks.archiveCreateFn(record);
  }

  const archiveDbId = (process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID || '').trim();
  const notion = getNotionCredentials();
  if (!archiveDbId || !notion.apiKey) {
    return { ok: false, error: 'NOTION_MANUSCRIPT_ARCHIVE_DB_ID not configured' };
  }

  try {
    const dbRes = await fetch(`https://api.notion.com/v1/databases/${archiveDbId}`, {
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
      },
    });
    if (!dbRes.ok) {
      return { ok: false, error: `Archive DB fetch failed (${dbRes.status})` };
    }
    const dbData = (await dbRes.json()) as { properties?: Record<string, any> };
    const schemaProps = dbData.properties || {};
    let titleKey = 'Name';
    for (const [key, prop] of Object.entries(schemaProps)) {
      if (prop?.type === 'title') {
        titleKey = key;
        break;
      }
    }

    const properties: Record<string, any> = {
      [titleKey]: {
        title: [{ type: 'text', text: { content: `[Archive] ${record.originalTitle}`.slice(0, 200) } }],
      },
    };
    if (schemaProps['Source Page ID']?.type === 'rich_text') {
      properties['Source Page ID'] = {
        rich_text: [{ type: 'text', text: { content: record.pageId } }],
      };
    }
    if (schemaProps['Checksum']?.type === 'rich_text') {
      properties['Checksum'] = {
        rich_text: [{ type: 'text', text: { content: record.originalChecksum } }],
      };
    }
    if (schemaProps['Author']?.type === 'rich_text') {
      properties['Author'] = {
        rich_text: [{ type: 'text', text: { content: record.author.slice(0, 200) } }],
      };
    }

    const bodyChunks = buildChunkedNotionRichText(record.originalContentPlain, 95, 1900);
    const paragraphChildren = bodyChunks.map((rt) => ({
      object: 'block',
      type: 'paragraph',
      paragraph: { rich_text: [rt] },
    }));

    const createRes = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        parent: { database_id: archiveDbId },
        properties,
        children: paragraphChildren.slice(0, 95),
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      return { ok: false, error: redactSecrets(`Archive create failed (${createRes.status}): ${errText}`) };
    }
    const created = (await createRes.json()) as { id?: string };

    // Append remaining blocks if original manuscript exceeds 95 chunks
    if (created.id && paragraphChildren.length > 95) {
      for (let i = 95; i < paragraphChildren.length; i += 95) {
        await fetch(`https://api.notion.com/v1/blocks/${created.id}/children`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${notion.apiKey}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ children: paragraphChildren.slice(i, i + 95) }),
        }).catch(() => undefined);
      }
    }

    return { ok: true, archivePageId: created.id };
  } catch (err: any) {
    return { ok: false, error: redactSecrets(err?.message || String(err)) };
  }
}

function archiveBlocksAlreadyMatchChecksum(
  blocks: Array<Record<string, any>>,
  checksum: string
): boolean {
  return (blocks || []).some((blk) => {
    const type = blk?.type;
    const plain = richTextToPlain(type ? blk[type]?.rich_text : undefined);
    return (
      plain.startsWith('[Arsip Naskah Asli — JANGAN UBAH]') &&
      plain.includes(`Checksum: ${checksum}`)
    );
  });
}

interface NonArchivePageFingerprint {
  title: string;
  bodyPlain: string;
  contentChecksum: string;
  author: string;
  slug: string;
  category: string;
  focusKeyword: string;
  targetPublishDate: string;
  editorialStatus: string;
  status: string;
}

export function buildNonArchivePageFingerprint(ms: {
  title: string;
  bodyPlain: string;
  author: string;
  slug: string;
  category: string;
  focusKeyword?: string;
  targetPublishDate?: string;
  editorialStatus?: string;
  status?: string;
}): NonArchivePageFingerprint {
  const title = (ms.title || '').trim();
  const bodyPlain = (ms.bodyPlain || '').trim();
  return {
    title,
    bodyPlain,
    contentChecksum: computeContentChecksum(title, bodyPlain),
    author: (ms.author || '').trim(),
    slug: (ms.slug || '').trim(),
    category: (ms.category || '').trim(),
    focusKeyword: (ms.focusKeyword || '').trim(),
    targetPublishDate: (ms.targetPublishDate || '').trim(),
    editorialStatus: (ms.editorialStatus || '').trim(),
    status: (ms.status || '').trim(),
  };
}

export function diffNonArchivePageFingerprint(
  before: NonArchivePageFingerprint,
  after: NonArchivePageFingerprint
): string[] {
  const diffs: string[] = [];
  if (before.title !== after.title) diffs.push('Title');
  if (before.contentChecksum !== after.contentChecksum || before.bodyPlain !== after.bodyPlain) {
    diffs.push('Konten blok');
  }
  if (before.author !== after.author) diffs.push('Author');
  if (before.slug !== after.slug) diffs.push('Slug');
  if (before.category !== after.category) diffs.push('Category');
  if (before.focusKeyword !== after.focusKeyword) diffs.push('Focus Keyword');
  if (before.targetPublishDate !== after.targetPublishDate) diffs.push('Target Publish Date');
  if (before.editorialStatus !== after.editorialStatus) diffs.push('Editorial Status');
  if (before.status !== after.status) diffs.push('Status');
  return diffs;
}

async function ensureInlineNotionArchiveBlocks(
  pageId: string,
  snapshot: ManuscriptSnapshotRecord,
  options?: { _testHooks?: ManuscriptStoreTestHooks; existingBlocks?: Array<Record<string, any>> }
): Promise<{ ok: boolean; appended: boolean; error?: string }> {
  const existingBlocks = options?.existingBlocks || (await fetchPageBlocks(pageId, options?._testHooks));
  if (archiveBlocksAlreadyMatchChecksum(existingBlocks, snapshot.originalChecksum)) {
    return { ok: true, appended: false };
  }
  const archiveBlocks = buildPrivateNotionArchiveBlocks(snapshot);
  if (options?._testHooks?.appendNotionBlocksFn) {
    for (let i = 0; i < archiveBlocks.length; i += 95) {
      const res = await options._testHooks.appendNotionBlocksFn(
        pageId,
        archiveBlocks.slice(i, i + 95)
      );
      if (!res.ok) {
        return {
          ok: false,
          appended: false,
          error: res.error || `Append archive failed (${res.status})`,
        };
      }
    }
    return { ok: true, appended: true };
  }

  const notion = getNotionCredentials();
  if (!notion.configured) {
    return { ok: false, appended: false, error: 'Notion credentials not configured' };
  }

  for (let i = 0; i < archiveBlocks.length; i += 95) {
    const res = await fetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ children: archiveBlocks.slice(i, i + 95) }),
    });
    if (!res.ok) {
      const txt = await res.text();
      return {
        ok: false,
        appended: false,
        error: redactSecrets(`Append inline archive failed (${res.status}): ${txt}`),
      };
    }
  }
  return { ok: true, appended: true };
}

/**
 * Preserves the human author's original manuscript immutably BEFORE AI editing replaces blocks.
 * - Verifies durable Notion archive presence EVEN when KV/local cache already holds a snapshot.
 * - Tracks system-owned `last_edited_time` updates after inline Notion archive appends ONLY after
 *   verifying non-archive title, content blocks, metadata, and Editorial Status remained unchanged.
 * - Detects genuine concurrent human edits cleanly before/during archival.
 */
export async function preserveOriginalManuscript(
  manuscript: NotionManuscript,
  options?: { dryRun?: boolean; _testHooks?: ManuscriptStoreTestHooks }
): Promise<{
  preserved: boolean;
  checksumVerified: boolean;
  alreadyPreserved: boolean;
  snapshot: ManuscriptSnapshotRecord;
  archivePageId?: string;
  verifiedLastEditedTime?: string;
  inlineArchiveAppended?: boolean;
  conflictDetected?: boolean;
  conflictError?: string;
  error?: string;
}> {
  const _testHooks = options?._testHooks;
  const notionActive = getNotionCredentials().configured;
  const archiveDbConfigured = Boolean((process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID || '').trim());
  const canReadBackPage =
    Boolean(_testHooks?.fetchNotionPageFn) || (notionActive && !_testHooks?.updateNotionPageFn);
  const notionPersistenceActive =
    (!_testHooks?.snapshotStore && notionActive) ||
    Boolean(_testHooks?.appendNotionBlocksFn) ||
    Boolean(_testHooks?.archiveCreateFn) ||
    (notionActive && !_testHooks?.updateNotionPageFn);
  const requireStrictNotionDurable = Boolean(
    _testHooks?.requireNotionDurableVerification || (notionActive && !_testHooks?.snapshotStore)
  );

  const preFingerprint = buildNonArchivePageFingerprint(manuscript);

  const checkPreAppendConcurrency = async (): Promise<{
    conflict: boolean;
    error?: string;
  }> => {
    if (!canReadBackPage) return { conflict: false };
    const latestPage = await fetchSingleNotionPage(manuscript.pageId, _testHooks);
    if (!latestPage) return { conflict: false };
    const latestProps = latestPage.properties || {};
    const latestEd = (
      latestProps['Editorial Status']?.select?.name ||
      latestProps['Editorial Status']?.status?.name ||
      richTextToPlain(latestProps['Editorial Status']?.rich_text) ||
      ''
    ).trim();
    if (
      latestEd === 'Archived / Rejected' ||
      latestEd === 'Draft - Manual Input' ||
      (latestEd && preFingerprint.editorialStatus && latestEd !== preFingerprint.editorialStatus) ||
      (manuscript.lastEditedTime &&
        latestPage.last_edited_time &&
        latestPage.last_edited_time !== manuscript.lastEditedTime)
    ) {
      return {
        conflict: true,
        error: `Konflik penyuntingan manual terdeteksi di Notion (${latestEd || 'modified'}) sebelum pengarsipan. Pembaruan dibatalkan agar revisi manusia tidak tertimpa.`,
      };
    }
    return { conflict: false };
  };

  const verifyPostAppendAndRefreshTimestamp = async (): Promise<{
    ok: boolean;
    verifiedLastEditedTime?: string;
    conflictDetected?: boolean;
    error?: string;
  }> => {
    if (!canReadBackPage) {
      return {
        ok: true,
        verifiedLastEditedTime: manuscript.lastEditedTime,
      };
    }
    const [postPage, postBlocks] = await Promise.all([
      fetchSingleNotionPage(manuscript.pageId, _testHooks),
      fetchPageBlocks(manuscript.pageId, _testHooks),
    ]);
    if (!postPage) {
      return {
        ok: false,
        error: 'Gagal memverifikasi halaman Notion setelah append arsip inline.',
      };
    }
    const postManuscript = parseNotionPageToManuscript(postPage, postBlocks);
    const postFingerprint = buildNonArchivePageFingerprint(postManuscript);
    const diffs = diffNonArchivePageFingerprint(preFingerprint, postFingerprint);
    if (diffs.length > 0) {
      return {
        ok: false,
        conflictDetected: true,
        error: `Konflik penyuntingan manual terdeteksi di Notion (${postFingerprint.editorialStatus || 'modified'}: ${diffs.join(', ')} berubah saat pengarsipan). Pembaruan dibatalkan agar revisi manusia tidak tertimpa.`,
      };
    }
    return {
      ok: true,
      verifiedLastEditedTime: postPage.last_edited_time || manuscript.lastEditedTime,
    };
  };

  const existingSnapshot = await getManuscriptSnapshot(manuscript.pageId, options);
  if (existingSnapshot) {
    const valid =
      computeContentChecksum(existingSnapshot.originalTitle, existingSnapshot.originalContentPlain) ===
      existingSnapshot.originalChecksum;
    if (valid) {
      let verifiedLastEditedTime = manuscript.lastEditedTime;
      let inlineArchiveAppended = false;
      let notionDurableVerified = !requireStrictNotionDurable;
      let archivePageId: string | undefined;

      if (!options?.dryRun && notionPersistenceActive) {
        if (archiveDbConfigured || _testHooks?.archiveCreateFn) {
          const existingArchiveDb = await findNotionArchiveRecord(manuscript.pageId, _testHooks);
          if (existingArchiveDb) {
            notionDurableVerified =
              computeContentChecksum(
                existingArchiveDb.originalTitle,
                existingArchiveDb.originalContentPlain
              ) === existingSnapshot.originalChecksum;
          } else {
            const created = await createNotionArchiveRecord(existingSnapshot, options).catch((e: any) => ({
              ok: false,
              archivePageId: undefined,
              error: e?.message || String(e),
            }));
            notionDurableVerified = Boolean(created.ok);
            archivePageId = created.archivePageId;
          }
        } else {
          const existingBlocks = await fetchPageBlocks(manuscript.pageId, _testHooks);
          if (archiveBlocksAlreadyMatchChecksum(existingBlocks, existingSnapshot.originalChecksum)) {
            notionDurableVerified = true;
          } else {
            // Cached snapshot existed in KV/local store, but Notion durable inline archive was missing!
            const preCheck = await checkPreAppendConcurrency();
            if (preCheck.conflict) {
              return {
                preserved: false,
                checksumVerified: false,
                alreadyPreserved: true,
                snapshot: existingSnapshot,
                conflictDetected: true,
                conflictError: preCheck.error,
                error: preCheck.error,
              };
            }

            const inlineRes = await ensureInlineNotionArchiveBlocks(
              manuscript.pageId,
              existingSnapshot,
              { _testHooks, existingBlocks }
            );
            if (!inlineRes.ok) {
              return {
                preserved: false,
                checksumVerified: false,
                alreadyPreserved: true,
                snapshot: existingSnapshot,
                error: inlineRes.error || 'Gagal melengkapi arsip inline Notion yang hilang.',
              };
            }
            inlineArchiveAppended = inlineRes.appended;

            const readBackBlocks = await fetchPageBlocks(manuscript.pageId, _testHooks);
            const parsedFromNotion = extractSnapshotFromNotionBlocks(manuscript.pageId, readBackBlocks);
            notionDurableVerified = Boolean(
              parsedFromNotion &&
                parsedFromNotion.originalChecksum === existingSnapshot.originalChecksum &&
                computeContentChecksum(
                  parsedFromNotion.originalTitle,
                  parsedFromNotion.originalContentPlain
                ) === existingSnapshot.originalChecksum
            );

            if (inlineArchiveAppended) {
              const postVerify = await verifyPostAppendAndRefreshTimestamp();
              if (!postVerify.ok) {
                return {
                  preserved: false,
                  checksumVerified: false,
                  alreadyPreserved: true,
                  snapshot: existingSnapshot,
                  inlineArchiveAppended: true,
                  conflictDetected: postVerify.conflictDetected,
                  conflictError: postVerify.conflictDetected ? postVerify.error : undefined,
                  error: postVerify.error,
                };
              }
              if (postVerify.verifiedLastEditedTime) {
                verifiedLastEditedTime = postVerify.verifiedLastEditedTime;
              }
            }
          }
        }
      }

      const finalChecksumVerified = requireStrictNotionDurable
        ? notionDurableVerified
        : Boolean(notionDurableVerified || true);

      return {
        preserved: finalChecksumVerified,
        checksumVerified: finalChecksumVerified,
        alreadyPreserved: true,
        snapshot: existingSnapshot,
        ...(archivePageId ? { archivePageId } : {}),
        verifiedLastEditedTime,
        inlineArchiveAppended,
      };
    }
  }

  const originalTitle = (manuscript.originalTitle || manuscript.title).trim();
  const originalContentPlain = (manuscript.originalContent || manuscript.bodyPlain).trim();
  const checksum = computeContentChecksum(originalTitle, originalContentPlain);

  const snapshot: ManuscriptSnapshotRecord = {
    pageId: manuscript.pageId,
    manuscriptId: manuscript.manuscriptId || computeManuscriptId(manuscript.pageId),
    revisionId: computeRevisionId(manuscript.pageId, originalContentPlain, 'original'),
    originalChecksum: checksum,
    originalTitle,
    originalContentPlain,
    originalBlocks: manuscript.rawBlocks,
    author: manuscript.author,
    preservedAtIso: new Date().toISOString(),
  };

  if (options?.dryRun) {
    return {
      preserved: true,
      checksumVerified:
        computeContentChecksum(snapshot.originalTitle, snapshot.originalContentPlain) ===
        snapshot.originalChecksum,
      alreadyPreserved: false,
      snapshot,
      verifiedLastEditedTime: manuscript.lastEditedTime,
      inlineArchiveAppended: false,
    };
  }

  // 1. Pre-append concurrency guard BEFORE writing Notion archive
  if (notionPersistenceActive && !archiveDbConfigured && !_testHooks?.archiveCreateFn) {
    const preCheck = await checkPreAppendConcurrency();
    if (preCheck.conflict) {
      return {
        preserved: false,
        checksumVerified: false,
        alreadyPreserved: false,
        snapshot,
        conflictDetected: true,
        conflictError: preCheck.error,
        error: preCheck.error,
      };
    }
  }

  // 2. Durable authoritative persistence in Notion BEFORE any AI edit / block deletion
  const archiveRes = await createNotionArchiveRecord(snapshot, options).catch(() => ({
    ok: false,
    archivePageId: undefined,
  }));

  let notionDurableVerified = Boolean(archiveRes.ok);
  let inlineArchiveAppended = false;
  let verifiedLastEditedTime = manuscript.lastEditedTime;

  const shouldPersistInlineToNotion =
    !archiveRes.ok &&
    (!archiveDbConfigured || notionActive) &&
    (Boolean(_testHooks?.appendNotionBlocksFn) || (notionActive && !_testHooks?.snapshotStore));

  if (shouldPersistInlineToNotion) {
    const inlineRes = await ensureInlineNotionArchiveBlocks(manuscript.pageId, snapshot, {
      _testHooks,
    });
    if (!inlineRes.ok) {
      return {
        preserved: false,
        checksumVerified: false,
        alreadyPreserved: false,
        snapshot,
        error: inlineRes.error || 'Gagal menulis blok arsip inline ke Notion.',
      };
    }
    inlineArchiveAppended = inlineRes.appended;

    const readBackBlocks = await fetchPageBlocks(manuscript.pageId, _testHooks);
    const parsedFromNotion = extractSnapshotFromNotionBlocks(manuscript.pageId, readBackBlocks);
    notionDurableVerified = Boolean(
      parsedFromNotion &&
        parsedFromNotion.originalChecksum === checksum &&
        computeContentChecksum(parsedFromNotion.originalTitle, parsedFromNotion.originalContentPlain) ===
          checksum
    );

    if (inlineArchiveAppended) {
      const postVerify = await verifyPostAppendAndRefreshTimestamp();
      if (!postVerify.ok) {
        return {
          preserved: false,
          checksumVerified: false,
          alreadyPreserved: false,
          snapshot,
          inlineArchiveAppended: true,
          conflictDetected: postVerify.conflictDetected,
          conflictError: postVerify.conflictDetected ? postVerify.error : undefined,
          error: postVerify.error,
        };
      }
      if (postVerify.verifiedLastEditedTime) {
        verifiedLastEditedTime = postVerify.verifiedLastEditedTime;
      }
    }
  }

  // 3. Best-effort cache in test snapshotStore, KV, or Local Dev JSON store AFTER pre-append conflict checks pass
  if (_testHooks?.snapshotStore) {
    _testHooks.snapshotStore.set(manuscript.pageId, snapshot);
  } else {
    const kv = getKVCredentials();
    if (kv.configured) {
      await kvCommand([
        'SET',
        `${MANUSCRIPT_SNAPSHOT_PREFIX}${manuscript.pageId}`,
        JSON.stringify(snapshot),
      ]).catch(() => undefined);
    } else if (!isVercelRuntime()) {
      const local = await readLocalStore();
      local.manuscriptSnapshots = local.manuscriptSnapshots || {};
      local.manuscriptSnapshots[manuscript.pageId] = snapshot;
      await writeLocalStore(local);
    }
  }

  // 4. Verify cache read-back integrity
  let cacheVerified = false;
  if (_testHooks?.snapshotStore || getKVCredentials().configured || !isVercelRuntime()) {
    const readBack = await getManuscriptSnapshot(manuscript.pageId, options);
    cacheVerified = Boolean(
      readBack &&
        readBack.originalChecksum === checksum &&
        computeContentChecksum(readBack.originalTitle, readBack.originalContentPlain) === checksum
    );
  }

  // When running with real Notion (without test snapshotStore mock), require durable Notion verification
  const checksumVerified = requireStrictNotionDurable
    ? notionDurableVerified
    : Boolean(notionDurableVerified || cacheVerified);

  return {
    preserved: checksumVerified,
    checksumVerified,
    alreadyPreserved: false,
    snapshot,
    archivePageId: archiveRes.archivePageId,
    verifiedLastEditedTime,
    inlineArchiveAppended,
  };
}

/**
 * Restores the original unedited manuscript snapshot with full checksum verification.
 * Reads from Notion Archive DB / Notion inline private archive blocks automatically if KV/local cache is missing.
 */
export async function restoreOriginalManuscript(
  pageId: string,
  options?: { _testHooks?: ManuscriptStoreTestHooks }
): Promise<{
  restored: boolean;
  snapshot?: ManuscriptSnapshotRecord;
  error?: string;
}> {
  const snapshot = await getManuscriptSnapshot(pageId, options);
  if (!snapshot) {
    return {
      restored: false,
      error: `Snapshot naskah asli untuk page "${pageId}" tidak ditemukan.`,
    };
  }
  const actualChecksum = computeContentChecksum(
    snapshot.originalTitle,
    snapshot.originalContentPlain
  );
  if (actualChecksum !== snapshot.originalChecksum) {
    return {
      restored: false,
      error: `Verifikasi checksum snapshot gagal untuk page "${pageId}".`,
    };
  }

  return {
    restored: true,
    snapshot,
  };
}

/**
 * Builds private Notion toggle archive blocks (which `notion.ts` ALWAYS strips from public reads)
 * with full SHA-256 checksum, lossless chunking (zero character clipping), and compact block structure.
 */
export function buildPrivateNotionArchiveBlocks(
  snapshot: ManuscriptSnapshotRecord
): Array<Record<string, any>> {
  const headerBlock = {
    object: 'block',
    type: 'callout',
    callout: {
      rich_text: [
        {
          type: 'text',
          text: {
            content: `[Arsip Naskah Asli — JANGAN UBAH] ID: ${snapshot.manuscriptId} | Checksum: ${snapshot.originalChecksum} | Penulis: ${snapshot.author} | Judul Asli: ${snapshot.originalTitle}`.slice(
              0,
              1900
            ),
          },
        },
      ],
    },
  };

  // Segment length 1750 leaves >140 chars headroom for the prefix so ZERO characters are ever clipped
  const bodyChunks = buildChunkedNotionRichText(snapshot.originalContentPlain, 85, 1750);
  const contentBlocks = bodyChunks.map((chunk, idx) => ({
    object: 'block',
    type: 'toggle',
    toggle: {
      rich_text: [
        {
          type: 'text',
          text: {
            content: `[Arsip Naskah Asli — Bagian ${idx + 1}] ${chunk.text.content}`,
          },
        },
      ],
    },
  }));

  const compactStructure = (snapshot.originalBlocks || []).slice(0, 40).map((blk) => ({
    t: blk?.type || 'paragraph',
    txt: richTextToPlain(blk?.[blk?.type]?.rich_text).slice(0, 120),
  }));
  const structChunks = compactStructure.length
    ? buildChunkedNotionRichText(JSON.stringify(compactStructure), 5, 1750)
    : [];
  const structBlocks = structChunks.map((chunk, idx) => ({
    object: 'block',
    type: 'toggle',
    toggle: {
      rich_text: [
        {
          type: 'text',
          text: {
            content: `[Arsip Naskah Asli — Struktur Blok ${idx + 1}] ${chunk.text.content}`,
          },
        },
      ],
    },
  }));

  return [headerBlock, ...contentBlocks, ...structBlocks];
}

async function fetchNotionDatabaseSchema(
  _testHooks?: ManuscriptStoreTestHooks
): Promise<Record<string, any>> {
  if (_testHooks?.fetchSchemaFn) {
    return _testHooks.fetchSchemaFn();
  }
  const notion = getNotionCredentials();
  if (!notion.configured) return {};
  const res = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}`, {
    headers: {
      Authorization: `Bearer ${notion.apiKey}`,
      'Notion-Version': '2022-06-28',
    },
  });
  if (!res.ok) {
    throw new Error(`Notion schema fetch gagal (${res.status})`);
  }
  const data = (await res.json()) as { properties?: Record<string, any> };
  return data.properties || {};
}

async function fetchPageBlocks(
  pageId: string,
  _testHooks?: ManuscriptStoreTestHooks
): Promise<Array<Record<string, any>>> {
  if (_testHooks?.fetchNotionBlocksFn) {
    return _testHooks.fetchNotionBlocksFn(pageId);
  }
  const notion = getNotionCredentials();
  if (!notion.configured) return [];

  const blocks: Array<Record<string, any>> = [];
  let cursor: string | undefined;
  do {
    const cursorParam = cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : '';
    const res = await fetch(
      `https://api.notion.com/v1/blocks/${pageId}/children?page_size=100${cursorParam}`,
      {
        headers: {
          Authorization: `Bearer ${notion.apiKey}`,
          'Notion-Version': '2022-06-28',
        },
      }
    );
    if (!res.ok) break;
    const data = (await res.json()) as {
      results?: Array<Record<string, any>>;
      has_more?: boolean;
      next_cursor?: string | null;
    };
    if (Array.isArray(data.results)) blocks.push(...data.results);
    cursor = data.has_more && data.next_cursor ? data.next_cursor : undefined;
  } while (cursor);

  return blocks;
}

/**
 * Fetches human-submitted manuscripts from Notion CMS sorted deterministically
 * (Target Publish Date ascending when present, then oldest createdTime first).
 */
export async function fetchHumanManuscripts(options?: {
  includeStatuses?: EditorialStatus[];
  _testHooks?: ManuscriptStoreTestHooks;
}): Promise<NotionManuscript[]> {
  let rawPages: Array<Record<string, any>> = [];
  if (options?._testHooks?.fetchNotionPagesFn) {
    rawPages = await options._testHooks.fetchNotionPagesFn();
  } else {
    const notion = getNotionCredentials();
    if (!notion.configured) return [];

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
        }),
      });
      if (!res.ok) {
        throw new Error(`Notion query manuscripts gagal (${res.status})`);
      }
      const payload = (await res.json()) as {
        results?: Array<Record<string, any>>;
        has_more?: boolean;
        next_cursor?: string | null;
      };
      if (Array.isArray(payload.results)) rawPages.push(...payload.results);
      nextCursor = payload.has_more && payload.next_cursor ? payload.next_cursor : undefined;
    } while (nextCursor);
  }

  const targetFilter = options?.includeStatuses
    ? new Set(options.includeStatuses.map((s) => s.toLowerCase()))
    : null;

  const candidatePages = rawPages.filter((page) => {
    const props = page.properties || {};
    const title =
      richTextToPlain(props['Title']?.title) ||
      richTextToPlain(props['Name']?.title) ||
      '';
    if (!title.trim()) return false;

    const ed = (
      props['Editorial Status']?.select?.name ||
      props['Editorial Status']?.status?.name ||
      richTextToPlain(props['Editorial Status']?.rich_text) ||
      ''
    )
      .trim()
      .toLowerCase();

    if (targetFilter) {
      return targetFilter.has(ed);
    }

    if (!ed) {
      const src = (props['Content Source']?.select?.name || '').trim().toLowerCase();
      return src === 'human written' || src === 'human + ai edited';
    }
    return true;
  });

  const manuscripts: NotionManuscript[] = await Promise.all(
    candidatePages.map(async (page) => {
      const blocks = await fetchPageBlocks(page.id, options?._testHooks);
      return parseNotionPageToManuscript(page, blocks);
    })
  );

  manuscripts.sort((a, b) => {
    const tA = a.targetPublishDate || '9999-12-31';
    const tB = b.targetPublishDate || '9999-12-31';
    if (tA !== tB) return tA.localeCompare(tB);
    return a.createdTime.localeCompare(b.createdTime);
  });

  return manuscripts;
}

export interface UpdateManuscriptParams {
  manuscript: NotionManuscript;
  editorialStatus: EditorialStatus;
  legacyStatus?: 'Published' | 'Draft';
  contentSource?: ContentSource;
  title?: string;
  slug?: string;
  category?: string;
  tags?: string[];
  excerpt?: string;
  seoTitle?: string;
  seoDescription?: string;
  focusKeyword?: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  author?: string;
  publishedDate?: string;
  scheduledDate?: string;
  qcStatus?: EditorialQCStatus;
  qcNotes?: string[];
  medicalRiskLevel?: MedicalRiskLevel;
  reviewNotes?: string[];
  aiEditSummary?: string;
  expectedLastEditedTime?: string;
  expectedCurrentEditorialStatuses?: string[];
  preserveSnapshot?: ManuscriptSnapshotRecord;
  replacementBlocks?: Array<Record<string, any>>;
  _testHooks?: ManuscriptStoreTestHooks;
}

/**
 * Safely updates a human manuscript page in Notion in-place:
 * - Preserves `Original Title` / `Original Content` without overwriting if already populated.
 * - Guards against concurrent human edits via `expectedLastEditedTime` and `expectedCurrentEditorialStatuses`.
 * - Never writes expiring Notion signed `file.url` URLs into permanent `Cover Image` property.
 * - Performs staged non-destructive block replacement: verifies snapshot checksum & appends new blocks BEFORE deleting non-archive old blocks, and aborts `Published` if any Stage 2 delete fails.
 */
export async function updateNotionManuscriptPage(
  params: UpdateManuscriptParams
): Promise<{
  ok: boolean;
  updatedLastEditedTime?: string;
  partialDeleteFailure?: boolean;
  conflictDetected?: boolean;
  httpStatus?: number;
  stage1And2Completed?: boolean;
  postBlockMutationLastEditedTime?: string;
  error?: string;
}> {
  const { manuscript, _testHooks } = params;
  const notion = getNotionCredentials();
  if (!_testHooks?.updateNotionPageFn && !notion.configured) {
    return { ok: false, error: 'NOTION_API_KEY / NOTION_DATABASE_ID belum dikonfigurasi.' };
  }
  const canReadBackPage =
    Boolean(_testHooks?.fetchNotionPageFn) || (notion.configured && !_testHooks?.updateNotionPageFn);
  let stage1And2Completed = false;
  let postBlockMutationLastEditedTime: string | undefined;

  try {
    if (
      (params.expectedLastEditedTime || params.expectedCurrentEditorialStatuses?.length) &&
      (Boolean(_testHooks?.fetchNotionPageFn) || (notion.configured && !_testHooks?.updateNotionPageFn))
    ) {
      const latestPage = await fetchSingleNotionPage(manuscript.pageId, _testHooks);
      if (latestPage) {
        const latestProps = latestPage.properties || {};
        const latestEd = (
          latestProps['Editorial Status']?.select?.name ||
          latestProps['Editorial Status']?.status?.name ||
          richTextToPlain(latestProps['Editorial Status']?.rich_text) ||
          ''
        ).trim();
        const statusChangedUnexpectedly = Boolean(
          params.expectedCurrentEditorialStatuses?.length &&
            latestEd &&
            !params.expectedCurrentEditorialStatuses.some(
              (allowed) => allowed.trim().toLowerCase() === latestEd.toLowerCase()
            )
        );
        if (
          latestEd === 'Archived / Rejected' ||
          latestEd === 'Draft - Manual Input' ||
          statusChangedUnexpectedly ||
          (params.expectedLastEditedTime &&
            latestPage.last_edited_time &&
            latestPage.last_edited_time !== params.expectedLastEditedTime)
        ) {
          return {
            ok: false,
            conflictDetected: true,
            error: `Konflik penyuntingan manual terdeteksi di Notion (${latestEd || 'modified'}). Pembaruan dibatalkan agar revisi manusia tidak tertimpa.`,
          };
        }
      }
    }

    const schemaProps = await fetchNotionDatabaseSchema(_testHooks);
    let titleKey = 'Title';
    for (const [key, prop] of Object.entries(schemaProps)) {
      if (prop?.type === 'title') {
        titleKey = key;
        break;
      }
    }

    const properties: Record<string, any> = {};

    const setRichText = (propName: string, value?: string) => {
      if (value === undefined) return;
      if (Object.keys(schemaProps).length > 0 && schemaProps[propName]?.type !== 'rich_text') return;
      properties[propName] = {
        rich_text: buildChunkedNotionRichText(value),
      };
    };

    const setSelectOrStatus = (propName: string, value?: string) => {
      if (!value) return;
      const schemaType = schemaProps[propName]?.type;
      if (Object.keys(schemaProps).length > 0 && !schemaType) return;
      if (schemaType === 'status') {
        properties[propName] = { status: { name: value } };
      } else if (schemaType === 'rich_text') {
        properties[propName] = { rich_text: buildChunkedNotionRichText(value) };
      } else {
        properties[propName] = { select: { name: value } };
      }
    };

    if (params.title) {
      properties[titleKey] = {
        title: [{ type: 'text', text: { content: params.title.slice(0, 200) } }],
      };
    }

    // Immutable Original preservation — NEVER overwrite existing Original Title / Original Content
    if (params.preserveSnapshot) {
      if (!manuscript.originalTitle) {
        setRichText('Original Title', params.preserveSnapshot.originalTitle);
      }
      if (!manuscript.originalContent) {
        setRichText('Original Content', params.preserveSnapshot.originalContentPlain);
      }
    }

    setSelectOrStatus('Editorial Status', params.editorialStatus);
    if (params.legacyStatus) {
      if (schemaProps['Status']?.type === 'status') {
        const opts: string[] = schemaProps['Status'].status?.options?.map((o: any) => o.name) || [];
        const desiredName =
          params.legacyStatus === 'Published'
            ? opts.find((o) => ['published', 'done'].includes(o.toLowerCase())) || 'Done'
            : opts.find((o) => ['draft', 'not started', 'in progress'].includes(o.toLowerCase())) || 'Draft';
        properties['Status'] = { status: { name: desiredName } };
      } else {
        setSelectOrStatus('Status', params.legacyStatus);
      }
    }

    if (params.contentSource) setSelectOrStatus('Content Source', params.contentSource);
    if (params.qcStatus) setSelectOrStatus('QC Status', params.qcStatus);
    if (params.medicalRiskLevel) setSelectOrStatus('Medical Risk Level', params.medicalRiskLevel);

    setRichText('Slug', params.slug);
    setRichText('Excerpt', params.excerpt);
    setRichText('SEO Title', params.seoTitle);
    setRichText('SEO Description', params.seoDescription);
    setRichText('Meta Description', params.seoDescription || params.excerpt);
    setRichText('Focus Keyword', params.focusKeyword);
    setRichText('Alt Text', params.coverImageAlt);
    setRichText('Cover Alt', params.coverImageAlt);

    if (params.author) {
      setRichText('Author', params.author);
    }

    if (params.qcNotes) {
      const notesWithSched = [
        ...(params.scheduledDate ? [`[Scheduled Date: ${params.scheduledDate}]`] : []),
        ...params.qcNotes,
      ];
      setRichText('QC Notes', notesWithSched.join(' | '));
    }
    if (params.reviewNotes) {
      setRichText('Review Notes', params.reviewNotes.join(' | '));
    }
    if (params.aiEditSummary) {
      setRichText('AI Edit Summary', params.aiEditSummary);
    }

    if (params.category && (Object.keys(schemaProps).length === 0 || schemaProps['Category']?.type === 'select')) {
      properties['Category'] = { select: { name: params.category } };
    }

    if (
      Array.isArray(params.tags) &&
      (Object.keys(schemaProps).length === 0 || schemaProps['Tags']?.type === 'multi_select')
    ) {
      properties['Tags'] = {
        multi_select: params.tags.slice(0, 8).map((t) => ({ name: t.replace(/,/g, '').slice(0, 90) })),
      };
    }

    if (params.publishedDate && (Object.keys(schemaProps).length === 0 || schemaProps['Published Date']?.type === 'date')) {
      properties['Published Date'] = { date: { start: params.publishedDate } };
    }
    if (
      (params.publishedDate || params.legacyStatus === 'Published') &&
      (Object.keys(schemaProps).length === 0 || schemaProps['Updated Date']?.type === 'date')
    ) {
      properties['Updated Date'] = { date: { start: params.publishedDate || manuscript.publishedDate } };
    }
    if (params.scheduledDate) {
      if (Object.keys(schemaProps).length === 0 || schemaProps['Scheduled Date']?.type === 'date') {
        properties['Scheduled Date'] = { date: { start: params.scheduledDate } };
      } else if (schemaProps['Scheduled Date']?.type === 'rich_text') {
        setRichText('Scheduled Date', params.scheduledDate);
      }
    }

    let pageCoverPayload: Record<string, any> | undefined;
    if (params.coverImageUrl && !isExpiringNotionFileUrl(params.coverImageUrl)) {
      const fullCover = params.coverImageUrl.startsWith('http')
        ? params.coverImageUrl
        : `${PRODUCTION_BASE_URL}${params.coverImageUrl}`;
      const coverPropName = schemaProps['Cover Image']
        ? 'Cover Image'
        : schemaProps['Cover']
        ? 'Cover'
        : Object.keys(schemaProps).length === 0
        ? 'Cover Image'
        : null;
      if (coverPropName && (Object.keys(schemaProps).length === 0 || schemaProps[coverPropName]?.type === 'url')) {
        properties[coverPropName] = { url: fullCover };
      }
      if (fullCover.startsWith('https://')) {
        pageCoverPayload = { type: 'external', external: { url: fullCover } };
      }
    }

    // Perform staged block replacement ONLY if snapshot backup is checksum-verified
    if (Array.isArray(params.replacementBlocks) && params.replacementBlocks.length > 0) {
      if (!params.preserveSnapshot) {
        return {
          ok: false,
          error: 'Dibatalkan: snapshot naskah asli belum diverifikasi sebelum mengganti blok Notion.',
        };
      }
      const existingBlocks = await fetchPageBlocks(manuscript.pageId, _testHooks);
      // NEVER delete private [Arsip Naskah Asli ...] / [Editorial Archive] blocks during Stage 2 cleanup
      const oldBlockIds = existingBlocks
        .filter((blk) => !isPrivateManuscriptBlock(blk))
        .map((blk) => blk.id)
        .filter((id): id is string => Boolean(id));

      const includeInlineArchive =
        !(process.env.NOTION_MANUSCRIPT_ARCHIVE_DB_ID || '').trim() &&
        !archiveBlocksAlreadyMatchChecksum(existingBlocks, params.preserveSnapshot.originalChecksum);
      const blocksToAppend = includeInlineArchive
        ? [...params.replacementBlocks, ...buildPrivateNotionArchiveBlocks(params.preserveSnapshot)]
        : params.replacementBlocks;

      // Stage 1: Append new blocks FIRST (non-destructive if append fails!)
      for (let i = 0; i < blocksToAppend.length; i += 95) {
        const chunk = blocksToAppend.slice(i, i + 95);
        if (_testHooks?.appendNotionBlocksFn) {
          const appendRes = await _testHooks.appendNotionBlocksFn(manuscript.pageId, chunk);
          if (!appendRes.ok) {
            return {
              ok: false,
              httpStatus: appendRes.status,
              error: appendRes.error || `Append blocks gagal (${appendRes.status})`,
            };
          }
        } else {
          const appendRes = await fetch(
            `https://api.notion.com/v1/blocks/${manuscript.pageId}/children`,
            {
              method: 'PATCH',
              headers: {
                Authorization: `Bearer ${notion.apiKey}`,
                'Notion-Version': '2022-06-28',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ children: chunk }),
            }
          );
          if (!appendRes.ok) {
            const errTxt = await appendRes.text();
            return {
              ok: false,
              httpStatus: appendRes.status,
              error: redactSecrets(`Append blocks Notion gagal (${appendRes.status}): ${errTxt}`),
            };
          }
        }
      }

      // Stage 2: Delete superseded non-archive blocks ONLY AFTER new blocks succeeded
      const failedDeletes: string[] = [];
      for (let i = 0; i < oldBlockIds.length; i += 3) {
        const batch = oldBlockIds.slice(i, i + 3);
        const batchResults = await Promise.all(
          batch.map(async (oldId) => {
            try {
              if (_testHooks?.deleteNotionBlockFn) {
                const delRes = await _testHooks.deleteNotionBlockFn(oldId);
                return { oldId, ok: Boolean(delRes?.ok) };
              }
              const delRes = await fetch(`https://api.notion.com/v1/blocks/${oldId}`, {
                method: 'DELETE',
                headers: {
                  Authorization: `Bearer ${notion.apiKey}`,
                  'Notion-Version': '2022-06-28',
                },
              });
              return { oldId, ok: delRes.ok };
            } catch {
              return { oldId, ok: false };
            }
          })
        );
        for (const r of batchResults) {
          if (!r.ok) failedDeletes.push(r.oldId);
        }
      }
      if (failedDeletes.length > 0) {
        return {
          ok: false,
          partialDeleteFailure: true,
          error: `Penghapusan ${failedDeletes.length} blok lama gagal pada Stage 2 (${failedDeletes.slice(0, 3).join(', ')}). Publikasi ditahan untuk mencegah konten duplikat.`,
        };
      }
      stage1And2Completed = true;
      if (canReadBackPage) {
        const postBlockPage = await fetchSingleNotionPage(manuscript.pageId, _testHooks).catch(
          () => null
        );
        postBlockMutationLastEditedTime = postBlockPage?.last_edited_time;
      }
    }

    // Finally update page properties & status
    if (_testHooks?.updateNotionPageFn) {
      const updRes = await _testHooks.updateNotionPageFn({
        pageId: manuscript.pageId,
        properties,
        cover: pageCoverPayload,
      });
      if (!updRes.ok) {
        return {
          ok: false,
          httpStatus: updRes.status,
          stage1And2Completed,
          postBlockMutationLastEditedTime,
          error: updRes.error || `Update page gagal (${updRes.status})`,
        };
      }
      return { ok: true, updatedLastEditedTime: updRes.lastEditedTime };
    }

    const patchRes = await fetch(`https://api.notion.com/v1/pages/${manuscript.pageId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties,
        ...(pageCoverPayload ? { cover: pageCoverPayload } : {}),
      }),
    });

    if (!patchRes.ok) {
      const errTxt = await patchRes.text();
      return {
        ok: false,
        httpStatus: patchRes.status,
        stage1And2Completed,
        postBlockMutationLastEditedTime,
        error: redactSecrets(`Update halaman Notion gagal (${patchRes.status}): ${errTxt}`),
      };
    }

    const patchedJson = (await patchRes.json().catch(() => null)) as { last_edited_time?: string } | null;
    return { ok: true, updatedLastEditedTime: patchedJson?.last_edited_time };
  } catch (err: any) {
    return {
      ok: false,
      stage1And2Completed,
      postBlockMutationLastEditedTime,
      error: redactSecrets(err?.message || String(err)),
    };
  }
}
