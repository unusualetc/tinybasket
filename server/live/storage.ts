import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  LIVE_METRIC_DEFINITIONS,
  LIVE_METRIC_KEYS,
  LIVE_UPLOAD_LIMITS,
  createDefaultConfiguration,
  createEmptyMetricValue,
  type LiveAllowedMimeType,
  type LiveBlobInboxImportRecord,
  type LiveChronicleStoreData,
  type LiveEvidenceRecord,
  type LiveSessionMetricsMap,
  type LiveSessionRecord,
} from '../../src/lib/liveChronicleTypes.ts';
import {
  getKVCredentials,
  isVercelRuntime,
  kvCommand,
} from '../editorial/persistenceStore.ts';
import { sanitizeDisplayFilename } from './imageSecurity.ts';

const KV_STORE_KEY = 'sobatbunda:live-chronicle:v1';
export const BLOB_PREFIX = 'live-chronicle/evidence';
export const BLOB_INBOX_PREFIX = 'live-chronicle/evidence/';
const ALLOWED_KEY_RE = /^[a-f0-9]{64}(?:-redacted)?\.(png|jpg|webp)$/;
const REDACTED_KEY_RE = /(?:^|\/)[a-f0-9]{64}-redacted\.(png|jpg|webp)$/i;
const ALLOWED_INBOX_EXT_RE = /\.(png|jpe?g|webp)$/i;
const MAX_INBOX_PATH_LEN = 240;

export interface RawBlobInboxObject {
  pathname: string;
  sizeBytes: number;
  uploadedAtIso: string | null;
  etag: string | null;
}

export interface BlobInboxProviderOverride {
  list: (params: { cursor?: string | null; limit: number }) => Promise<{
    objects: RawBlobInboxObject[];
    cursor: string | null;
    hasMore: boolean;
  }>;
  readBytes: (pathname: string) => Promise<{
    bytes: Buffer;
    contentType: string | null;
    sizeBytes: number;
    uploadedAtIso: string | null;
    etag: string | null;
  } | null>;
}

let customTestDataDir: string | null = null;
let customBlobInboxProvider: BlobInboxProviderOverride | null = null;
let storeLockPromise: Promise<void> = Promise.resolve();

export function setLiveStoreDirForTests(dirPath: string | null): void {
  customTestDataDir = dirPath;
}

export function setBlobInboxProviderForTests(provider: BlobInboxProviderOverride | null): void {
  customBlobInboxProvider = provider;
}

export function getBlobToken(): string {
  return (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
}

/**
 * Extracts the Vercel Blob store ID from a standard read-write token
 * (format: vercel_blob_rw_<storeId>_<secret>) so reads can be locked strictly
 * to the configured store host.
 */
export function extractStoreIdFromBlobToken(token: string): string | null {
  const cleaned = String(token || '').trim();
  const match = cleaned.match(/^vercel_blob_rw_([a-z0-9]+)_/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Validates that a pathname is strictly confined inside `live-chronicle/evidence/`
 * with zero traversal segments, control chars, or arbitrary URL schemes.
 */
export function validateBlobInboxPathname(
  raw: unknown,
  options: { requireImageExtension?: boolean } = {}
): string {
  if (typeof raw !== 'string') {
    const err = new Error('Pathname Blob tidak valid.') as Error & { statusCode?: number; code?: string };
    err.statusCode = 400;
    err.code = 'INVALID_BLOB_PATH';
    throw err;
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_INBOX_PATH_LEN) {
    const err = new Error('Pathname Blob kosong atau terlalu panjang.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 400;
    err.code = 'INVALID_BLOB_PATH';
    throw err;
  }
  // Reject URLs, schemes, backslashes, control chars, query strings, fragments
  if (
    /^https?:/i.test(trimmed) ||
    trimmed.includes('://') ||
    trimmed.includes('\\') ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    const err = new Error('Sumber import harus berupa pathname di folder live-chronicle/evidence/, bukan URL eksternal.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 400;
    err.code = 'EXTERNAL_URL_REJECTED';
    throw err;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    const err = new Error('Pathname Blob mengandung encoding tidak valid.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 400;
    err.code = 'INVALID_BLOB_PATH';
    throw err;
  }

  if (
    decoded !== trimmed ||
    !trimmed.startsWith(BLOB_INBOX_PREFIX) ||
    trimmed.endsWith('/') ||
    trimmed.includes('//')
  ) {
    const err = new Error(`Pathname harus berada di dalam prefix "${BLOB_INBOX_PREFIX}".`) as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 400;
    err.code = 'INVALID_BLOB_PREFIX';
    throw err;
  }

  const relative = trimmed.slice(BLOB_INBOX_PREFIX.length);
  const segments = relative.split('/');
  if (!relative || segments.some((seg) => !seg || seg === '.' || seg === '..')) {
    const err = new Error('Pathname Blob mengandung segmen path tidak aman.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 400;
    err.code = 'INVALID_BLOB_PATH';
    throw err;
  }

  if (options.requireImageExtension !== false && !ALLOWED_INBOX_EXT_RE.test(relative)) {
    const err = new Error('Format file Blob harus berupa gambar PNG, JPG, JPEG, atau WEBP.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_FORMAT';
    throw err;
  }

  return trimmed;
}

/**
 * Checks whether a Blob pathname is a system-managed redacted copy inside
 * `live-chronicle/evidence/` that should be skipped from raw import listings.
 */
export function isRedactedBlobPathname(pathname: string): boolean {
  return REDACTED_KEY_RE.test(String(pathname || ''));
}

/**
 * Verifies a server-resolved Vercel Blob download URL belongs strictly to the
 * configured store and `live-chronicle/evidence/` prefix.
 */
export function isAllowedInboxBlobUrl(rawUrl: string, token: string): boolean {
  if (!rawUrl || !token) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== '443') return false;

  const host = parsed.hostname.toLowerCase();
  const storeId = extractStoreIdFromBlobToken(token);
  if (storeId) {
    const expectedPublic = `${storeId}.public.blob.vercel-storage.com`;
    const expectedPrivate = `${storeId}.private.blob.vercel-storage.com`;
    if (host !== expectedPublic && host !== expectedPrivate) {
      return false;
    }
  } else if (!/^[a-z0-9-]+\.(?:public|private)\.blob\.vercel-storage\.com$/.test(host)) {
    return false;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(parsed.pathname);
  } catch {
    return false;
  }
  if (!decodedPath.startsWith(`/${BLOB_INBOX_PREFIX}`)) return false;
  if (decodedPath.includes('..') || decodedPath.includes('\\') || /[\u0000-\u001f\u007f]/.test(decodedPath)) {
    return false;
  }
  return true;
}

export interface LiveStorageHealth {
  mode: 'local-dev' | 'vercel-kv+blob' | 'unconfigured';
  ready: boolean;
  dbConfigured: boolean;
  blobConfigured: boolean;
  isVercel: boolean;
  missingRequirements: string[];
  notes: string;
}

export function getLiveStorageHealth(): LiveStorageHealth {
  const isVercel = isVercelRuntime();
  const kv = getKVCredentials();
  const blobToken = getBlobToken();
  const dbConfigured = kv.configured;
  const blobConfigured = Boolean(blobToken);

  if (!isVercel) {
    return {
      mode: dbConfigured && blobConfigured ? 'vercel-kv+blob' : 'local-dev',
      ready: true,
      dbConfigured,
      blobConfigured,
      isVercel: false,
      missingRequirements: [],
      notes:
        dbConfigured && blobConfigured
          ? 'Terhubung ke Upstash Redis/Vercel KV dan Vercel Blob.'
          : 'Mode pratinjau lokal: data dan gambar disimpan persisten di luar repositori sumber (.data/live-chronicle/). Untuk produksi Vercel, tambahkan KV_REST_API_URL, KV_REST_API_TOKEN, dan BLOB_READ_WRITE_TOKEN.',
    };
  }

  const missing: string[] = [];
  if (!dbConfigured) missing.push('KV_REST_API_URL & KV_REST_API_TOKEN');
  if (!blobConfigured) missing.push('BLOB_READ_WRITE_TOKEN');

  if (missing.length > 0) {
    return {
      mode: 'unconfigured',
      ready: false,
      dbConfigured,
      blobConfigured,
      isVercel: true,
      missingRequirements: missing,
      notes: `Penyimpanan permanen Vercel belum lengkap (${missing.join(', ')}). Filesystem runtime Vercel tidak digunakan sebagai penyimpanan permanen.`,
    };
  }

  return {
    mode: 'vercel-kv+blob',
    ready: true,
    dbConfigured: true,
    blobConfigured: true,
    isVercel: true,
    missingRequirements: [],
    notes: 'Terhubung ke Upstash Redis/Vercel KV (database) dan Vercel Blob (gambar tahan lama).',
  };
}

function resolveLocalPaths(): { baseDir: string; storeFile: string; imagesDir: string; inboxDir: string } {
  const baseDir = customTestDataDir
    ? path.resolve(customTestDataDir)
    : path.resolve(process.cwd(), '.data', 'live-chronicle');
  const imagesDir = path.join(baseDir, 'images');
  return {
    baseDir,
    storeFile: path.join(baseDir, 'store.json'),
    imagesDir,
    inboxDir: imagesDir,
  };
}

function createEmptyStore(): LiveChronicleStoreData {
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    sessions: [],
    evidence: [],
    config: createDefaultConfiguration(nowIso),
    authCredential: null,
    reconciliationDismissedIds: [],
    blobInboxRecords: {},
    aiQuotaState: null,
    stats: { duplicateSkippedCount: 0 },
    updatedAtIso: nowIso,
  };
}

function normalizeMetricsMap(
  rawMetrics: Partial<LiveSessionMetricsMap> | null | undefined
): LiveSessionMetricsMap {
  const safe = {} as LiveSessionMetricsMap;
  for (const key of LIVE_METRIC_KEYS) {
    const existing = rawMetrics?.[key];
    if (existing && typeof existing === 'object') {
      safe[key] = {
        ...createEmptyMetricValue<number>(LIVE_METRIC_DEFINITIONS[key].unit),
        ...existing,
        value: typeof existing.value === 'number' && Number.isFinite(existing.value) ? existing.value : null,
      };
    } else {
      safe[key] = createEmptyMetricValue<number>(LIVE_METRIC_DEFINITIONS[key].unit);
    }
  }
  return safe;
}

function normalizeSessionRecord(session: LiveSessionRecord): LiveSessionRecord {
  return {
    ...session,
    sessionCategory: session.sessionCategory === 'test' ? 'test' : 'official',
    metrics: normalizeMetricsMap(session.metrics),
    evidenceIds: Array.isArray(session.evidenceIds) ? session.evidenceIds : [],
    validationIssues: Array.isArray(session.validationIssues) ? session.validationIssues : [],
    manualOverrides:
      session.manualOverrides && typeof session.manualOverrides === 'object'
        ? session.manualOverrides
        : {},
  };
}

function normalizeEvidenceRecord(ev: LiveEvidenceRecord): LiveEvidenceRecord {
  if (!ev.extraction || typeof ev.extraction !== 'object') {
    return ev;
  }
  return {
    ...ev,
    extraction: {
      ...ev.extraction,
      metrics: normalizeMetricsMap(ev.extraction.metrics),
    },
  };
}

function normalizeBlobInboxRecords(
  raw: unknown
): Record<string, LiveBlobInboxImportRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, LiveBlobInboxImportRecord> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    try {
      const safePath = validateBlobInboxPathname(key, { requireImageExtension: false });
      const rec = val as Partial<LiveBlobInboxImportRecord>;
      const status =
        rec.status === 'imported' || rec.status === 'duplicate' || rec.status === 'failed'
          ? rec.status
          : 'failed';
      out[safePath] = {
        pathname: safePath,
        filename: sanitizeDisplayFilename(rec.filename || safePath.split('/').pop()),
        sizeBytes: typeof rec.sizeBytes === 'number' && Number.isFinite(rec.sizeBytes) ? Math.max(0, rec.sizeBytes) : 0,
        etag: typeof rec.etag === 'string' ? rec.etag : null,
        status,
        contentHash: typeof rec.contentHash === 'string' ? rec.contentHash : null,
        evidenceId: typeof rec.evidenceId === 'string' ? rec.evidenceId : null,
        sessionId: typeof rec.sessionId === 'string' ? rec.sessionId : null,
        sessionIds: Array.isArray(rec.sessionIds)
          ? rec.sessionIds.filter((s): s is string => typeof s === 'string')
          : [],
        needsAttention: Boolean(rec.needsAttention),
        lastError: typeof rec.lastError === 'string' ? rec.lastError : null,
        attemptCount:
          typeof rec.attemptCount === 'number' && Number.isFinite(rec.attemptCount) && rec.attemptCount >= 1
            ? Math.floor(rec.attemptCount)
            : 1,
        lastAttemptAtIso:
          typeof rec.lastAttemptAtIso === 'string' ? rec.lastAttemptAtIso : new Date().toISOString(),
        importedAtIso: typeof rec.importedAtIso === 'string' ? rec.importedAtIso : null,
      };
    } catch {
      // Ignore invalid keys defensively
    }
  }
  return out;
}

function normalizeStoreData(raw: unknown): LiveChronicleStoreData {
  if (!raw || typeof raw !== 'object') return createEmptyStore();
  const parsed = raw as Partial<LiveChronicleStoreData>;
  const nowIso = new Date().toISOString();
  const dupCount = Number(parsed.stats?.duplicateSkippedCount);
  return {
    version: 1,
    sessions: Array.isArray(parsed.sessions)
      ? parsed.sessions.filter((s): s is LiveSessionRecord => Boolean(s && typeof s === 'object')).map(normalizeSessionRecord)
      : [],
    evidence: Array.isArray(parsed.evidence)
      ? parsed.evidence.filter((e): e is LiveEvidenceRecord => Boolean(e && typeof e === 'object')).map(normalizeEvidenceRecord)
      : [],
    config: parsed.config
      ? { ...createDefaultConfiguration(nowIso), ...parsed.config }
      : createDefaultConfiguration(nowIso),
    authCredential: parsed.authCredential || null,
    reconciliationDismissedIds: Array.isArray(parsed.reconciliationDismissedIds)
      ? parsed.reconciliationDismissedIds.filter((id): id is string => typeof id === 'string')
      : [],
    blobInboxRecords: normalizeBlobInboxRecords(parsed.blobInboxRecords),
    aiQuotaState:
      parsed.aiQuotaState &&
      typeof parsed.aiQuotaState === 'object' &&
      (parsed.aiQuotaState as any).exhausted === true
        ? {
            exhausted: true,
            code: 'GEMINI_QUOTA_EXHAUSTED',
            message:
              typeof (parsed.aiQuotaState as any).message === 'string'
                ? (parsed.aiQuotaState as any).message
                : 'Kuota Gemini sedang habis (HTTP 429). Ekstraksi AI dihentikan sementara.',
            retryAfterText:
              typeof (parsed.aiQuotaState as any).retryAfterText === 'string'
                ? (parsed.aiQuotaState as any).retryAfterText
                : null,
            detectedAtIso:
              typeof (parsed.aiQuotaState as any).detectedAtIso === 'string'
                ? (parsed.aiQuotaState as any).detectedAtIso
                : nowIso,
          }
        : null,
    stats: {
      duplicateSkippedCount: Number.isFinite(dupCount) && dupCount >= 0 ? Math.floor(dupCount) : 0,
    },
    updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : nowIso,
  };
}

function shouldUseKV(): boolean {
  if (customTestDataDir) return false;
  return getKVCredentials().configured;
}

function shouldUseBlob(): boolean {
  if (customTestDataDir) return false;
  return Boolean(getBlobToken());
}

/**
 * In-process async mutex preventing lost updates during concurrent uploads.
 */
export async function withLiveStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const previous = storeLockPromise;
  storeLockPromise = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

function ensureStorageConfiguredOrThrow(): void {
  const health = getLiveStorageHealth();
  if (!health.ready) {
    const err = new Error(health.notes) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'STORAGE_UNCONFIGURED';
    throw err;
  }
}

export async function readLiveStore(): Promise<LiveChronicleStoreData> {
  if (isVercelRuntime() && !customTestDataDir && !shouldUseKV()) {
    return createEmptyStore();
  }

  if (shouldUseKV()) {
    const raw = await kvCommand(['GET', KV_STORE_KEY]);
    if (!raw) return createEmptyStore();
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return normalizeStoreData(parsed);
    } catch {
      return createEmptyStore();
    }
  }

  const { baseDir, storeFile } = resolveLocalPaths();
  if (!storeFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid local store path');
  }
  try {
    const raw = await fs.readFile(storeFile, 'utf8');
    return normalizeStoreData(JSON.parse(raw));
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return createEmptyStore();
    }
    throw err;
  }
}

export async function writeLiveStore(store: LiveChronicleStoreData): Promise<void> {
  ensureStorageConfiguredOrThrow();
  store.updatedAtIso = new Date().toISOString();

  if (shouldUseKV()) {
    await kvCommand(['SET', KV_STORE_KEY, JSON.stringify(store)]);
    return;
  }

  const { baseDir, storeFile } = resolveLocalPaths();
  if (!storeFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid local store path');
  }
  await fs.mkdir(baseDir, { recursive: true });
  const tmpFile = path.join(baseDir, `store.${crypto.randomBytes(6).toString('hex')}.tmp`);
  await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmpFile, storeFile);
}

export async function mutateLiveStore<T>(
  updater: (store: LiveChronicleStoreData) => Promise<T> | T
): Promise<T> {
  ensureStorageConfiguredOrThrow();
  return withLiveStoreLock(async () => {
    const store = await readLiveStore();
    const result = await updater(store);
    await writeLiveStore(store);
    return result;
  });
}

function validateStorageKey(key: string): string {
  const safe = String(key || '').trim();
  if (!ALLOWED_KEY_RE.test(safe)) {
    throw new Error('Invalid storage key');
  }
  return safe;
}

/**
 * Reads an HTTP response body while enforcing a hard byte limit to avoid
 * exhausting memory on oversized objects.
 */
async function readResponseWithSizeCap(res: Response, maxBytes: number): Promise<Buffer> {
  const contentLengthHeader = res.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      const err = new Error(
        `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'FILE_TOO_LARGE';
      throw err;
    }
  }
  if (!res.body) {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) {
      const err = new Error(
        `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'FILE_TOO_LARGE';
      throw err;
    }
    return buf;
  }

  const reader = res.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        const err = new Error(
          `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`
        ) as Error & { statusCode?: number; code?: string };
        err.statusCode = 400;
        err.code = 'FILE_TOO_LARGE';
        throw err;
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

/**
 * Lists screenshot files strictly inside `live-chronicle/evidence/` with cursor pagination.
 * Skips system-managed `-redacted` derivatives and never returns raw Vercel Blob URLs or tokens.
 */
export async function listBlobInboxObjects(params: {
  cursor?: string | null;
  limit?: number;
}): Promise<{
  objects: RawBlobInboxObject[];
  cursor: string | null;
  hasMore: boolean;
  provider: 'vercel-blob' | 'local-dev';
}> {
  const limit = Math.max(1, Math.min(50, Math.floor(Number(params.limit) || 20)));
  const cursor = typeof params.cursor === 'string' && params.cursor.trim() ? params.cursor.trim() : null;

  if (customBlobInboxProvider) {
    const res = await customBlobInboxProvider.list({ cursor, limit });
    const safeObjects = res.objects.filter((obj) => {
      if (isRedactedBlobPathname(obj.pathname)) return false;
      try {
        validateBlobInboxPathname(obj.pathname, { requireImageExtension: true });
        return true;
      } catch {
        return false;
      }
    });
    return { ...res, objects: safeObjects, provider: 'vercel-blob' };
  }

  if (shouldUseBlob()) {
    const token = getBlobToken();
    const listUrl = new URL('https://blob.vercel-storage.com/');
    listUrl.searchParams.set('prefix', BLOB_INBOX_PREFIX);
    listUrl.searchParams.set('limit', String(limit));
    if (cursor) listUrl.searchParams.set('cursor', cursor);

    const listRes = await fetch(listUrl.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(12_000),
    });
    if (!listRes.ok) {
      const err = new Error(`Gagal membaca folder live-chronicle/evidence/ dari Vercel Blob (HTTP ${listRes.status}).`) as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = listRes.status === 401 || listRes.status === 403 ? 502 : 500;
      err.code = 'BLOB_LIST_FAILED';
      throw err;
    }

    const payload = (await listRes.json()) as {
      blobs?: Array<{
        pathname?: string;
        size?: number;
        uploadedAt?: string;
        etag?: string;
        url?: string;
      }>;
      cursor?: string;
      hasMore?: boolean;
    };

    const objects: RawBlobInboxObject[] = [];
    for (const blob of payload.blobs || []) {
      if (!blob?.pathname || !blob.url) continue;
      if (!isAllowedInboxBlobUrl(blob.url, token)) continue;
      if (isRedactedBlobPathname(blob.pathname)) continue;
      try {
        const safePath = validateBlobInboxPathname(blob.pathname, { requireImageExtension: true });
        objects.push({
          pathname: safePath,
          sizeBytes: typeof blob.size === 'number' && Number.isFinite(blob.size) ? blob.size : 0,
          uploadedAtIso: typeof blob.uploadedAt === 'string' ? blob.uploadedAt : null,
          etag: typeof blob.etag === 'string' ? blob.etag : null,
        });
      } catch {
        // Ignore directory placeholders (e.g. "live-chronicle/evidence/") and non-image objects
      }
    }

    return {
      objects,
      cursor: typeof payload.cursor === 'string' && payload.cursor ? payload.cursor : null,
      hasMore: Boolean(payload.hasMore && payload.cursor),
      provider: 'vercel-blob',
    };
  }

  // On Vercel without BLOB_READ_WRITE_TOKEN, fail clearly instead of silently returning empty local dir
  if (isVercelRuntime() && !customTestDataDir) {
    const err = new Error('BLOB_READ_WRITE_TOKEN belum dikonfigurasi di Vercel.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 503;
    err.code = 'STORAGE_UNCONFIGURED';
    throw err;
  }

  // Local dev fallback: inspect .data/live-chronicle/inbox/ recursively
  const { inboxDir } = resolveLocalPaths();
  let collected: RawBlobInboxObject[] = [];
  async function walk(dir: string) {
    let entries: Array<import('node:fs').Dirent>;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (err: any) {
      if (err?.code === 'ENOENT') return;
      throw err;
    }
    for (const entry of entries) {
      const full = path.resolve(dir, entry.name);
      if (!full.startsWith(inboxDir + path.sep)) continue;
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile() && ALLOWED_INBOX_EXT_RE.test(entry.name)) {
        const rel = path.relative(inboxDir, full).split(path.sep).join('/');
        const pathname = `${BLOB_INBOX_PREFIX}${rel}`;
        if (isRedactedBlobPathname(pathname)) continue;
        const stat = await fs.stat(full);
        collected.push({
          pathname,
          sizeBytes: stat.size,
          uploadedAtIso: stat.mtime.toISOString(),
          etag: `${stat.size}-${Math.floor(stat.mtimeMs)}`,
        });
      }
    }
  }
  await walk(inboxDir);
  collected.sort((a, b) => (b.uploadedAtIso || '').localeCompare(a.uploadedAtIso || ''));

  const offset = cursor && /^\d+$/.test(cursor) ? Number(cursor) : 0;
  const page = collected.slice(offset, offset + limit);
  const nextOffset = offset + page.length;
  const hasMore = nextOffset < collected.length;
  return {
    objects: page,
    cursor: hasMore ? String(nextOffset) : null,
    hasMore,
    provider: 'local-dev',
  };
}

/**
 * Safely fetches raw image bytes from a validated `live-chronicle/evidence/` pathname.
 * Always resolves the exact Blob URL server-side and verifies store ownership.
 */
export async function readBlobInboxObjectBytes(pathname: string): Promise<{
  bytes: Buffer;
  contentType: string | null;
  sizeBytes: number;
  uploadedAtIso: string | null;
  etag: string | null;
  provider: 'vercel-blob' | 'local-dev';
} | null> {
  const safePath = validateBlobInboxPathname(pathname, { requireImageExtension: true });

  if (customBlobInboxProvider) {
    const res = await customBlobInboxProvider.readBytes(safePath);
    if (!res) return null;
    if (res.bytes.length > LIVE_UPLOAD_LIMITS.maxFileBytes) {
      const err = new Error(
        `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'FILE_TOO_LARGE';
      throw err;
    }
    return { ...res, provider: 'vercel-blob' };
  }

  if (shouldUseBlob()) {
    const token = getBlobToken();
    const listUrl = new URL('https://blob.vercel-storage.com/');
    listUrl.searchParams.set('prefix', safePath);
    listUrl.searchParams.set('limit', '10');
    const listRes = await fetch(listUrl.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(12_000),
    });
    if (!listRes.ok) {
      const err = new Error(`Gagal mencari file di Vercel Blob (HTTP ${listRes.status}).`) as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 502;
      err.code = 'BLOB_READ_FAILED';
      throw err;
    }
    const listed = (await listRes.json()) as {
      blobs?: Array<{
        url?: string;
        pathname?: string;
        size?: number;
        uploadedAt?: string;
        etag?: string;
      }>;
    };
    const found = (listed.blobs || []).find((b) => b.pathname === safePath);
    if (!found?.url) return null;
    if (!isAllowedInboxBlobUrl(found.url, token)) {
      const err = new Error('URL Blob ditolak karena di luar store atau prefix yang diizinkan.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 403;
      err.code = 'BLOB_ORIGIN_REJECTED';
      throw err;
    }
    if (typeof found.size === 'number' && found.size > LIVE_UPLOAD_LIMITS.maxFileBytes) {
      const err = new Error(
        `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'FILE_TOO_LARGE';
      throw err;
    }

    const imgRes = await fetch(found.url, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'manual',
      signal: AbortSignal.timeout(12_000),
    });
    if (imgRes.status >= 300 && imgRes.status < 400) {
      const err = new Error('Redirect eksternal dari Vercel Blob ditolak.') as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 502;
      err.code = 'BLOB_REDIRECT_REJECTED';
      throw err;
    }
    if (imgRes.status === 404) return null;
    if (!imgRes.ok) {
      const err = new Error(`Gagal mengunduh file dari Vercel Blob (HTTP ${imgRes.status}).`) as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 502;
      err.code = 'BLOB_READ_FAILED';
      throw err;
    }

    const bytes = await readResponseWithSizeCap(imgRes, LIVE_UPLOAD_LIMITS.maxFileBytes);
    return {
      bytes,
      contentType: imgRes.headers.get('content-type'),
      sizeBytes: bytes.length,
      uploadedAtIso: typeof found.uploadedAt === 'string' ? found.uploadedAt : null,
      etag: typeof found.etag === 'string' ? found.etag : null,
      provider: 'vercel-blob',
    };
  }

  if (isVercelRuntime() && !customTestDataDir) {
    const err = new Error('BLOB_READ_WRITE_TOKEN belum dikonfigurasi di Vercel.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 503;
    err.code = 'STORAGE_UNCONFIGURED';
    throw err;
  }

  const { inboxDir } = resolveLocalPaths();
  const rel = safePath.slice(BLOB_INBOX_PREFIX.length);
  const targetPath = path.resolve(inboxDir, rel);
  if (!targetPath.startsWith(inboxDir + path.sep)) {
    const err = new Error('Path traversal rejected') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }
  try {
    const stat = await fs.stat(targetPath);
    if (stat.size > LIVE_UPLOAD_LIMITS.maxFileBytes) {
      const err = new Error(
        `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`
      ) as Error & { statusCode?: number; code?: string };
      err.statusCode = 400;
      err.code = 'FILE_TOO_LARGE';
      throw err;
    }
    const bytes = await fs.readFile(targetPath);
    return {
      bytes,
      contentType: null,
      sizeBytes: bytes.length,
      uploadedAtIso: stat.mtime.toISOString(),
      etag: `${stat.size}-${Math.floor(stat.mtimeMs)}`,
      provider: 'local-dev',
    };
  } catch (err: any) {
    if (err?.code === 'ENOENT') return null;
    throw err;
  }
}

export async function saveEvidenceImageBytes(params: {
  storageKey: string;
  bytes: Buffer;
  mimeType: LiveAllowedMimeType;
}): Promise<{ provider: 'local-dev' | 'vercel-blob'; key: string; remoteUrl?: string }> {
  ensureStorageConfiguredOrThrow();
  const safeKey = validateStorageKey(params.storageKey);

  if (shouldUseBlob()) {
    const token = getBlobToken();
    const blobPath = `${BLOB_PREFIX}/${safeKey}`;
    const res = await fetch(`https://blob.vercel-storage.com/${encodeURI(blobPath)}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'x-content-type': params.mimeType,
        'x-add-random-suffix': '0',
        'x-cache-control-max-age': '31536000',
      },
      body: new Uint8Array(params.bytes),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gagal menyimpan gambar ke Vercel Blob (HTTP ${res.status}): ${errText.slice(0, 160)}`);
    }
    const payload = (await res.json()) as { url?: string };
    return {
      provider: 'vercel-blob',
      key: safeKey,
      remoteUrl: payload.url,
    };
  }

  const { imagesDir } = resolveLocalPaths();
  await fs.mkdir(imagesDir, { recursive: true });
  const targetPath = path.resolve(imagesDir, safeKey);
  if (!targetPath.startsWith(imagesDir + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  const tmpPath = path.resolve(imagesDir, `${safeKey}.${crypto.randomBytes(4).toString('hex')}.tmp`);
  if (!tmpPath.startsWith(imagesDir + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  await fs.writeFile(tmpPath, params.bytes);
  await fs.rename(tmpPath, targetPath);
  return { provider: 'local-dev', key: safeKey };
}

export async function readEvidenceImageBytes(params: {
  storageKey: string;
  storageProvider: 'local-dev' | 'vercel-blob';
  sourceBlobPathname?: string | null;
}): Promise<Buffer | null> {
  // If this evidence was imported directly from live-chronicle/inbox/ without copying bytes,
  // read strictly from the validated inbox source pathname.
  if (params.sourceBlobPathname) {
    try {
      const inboxObj = await readBlobInboxObjectBytes(params.sourceBlobPathname);
      if (inboxObj?.bytes) return inboxObj.bytes;
    } catch {
      // Fall through to legacy evidence storageKey lookup if inbox file is unavailable
    }
  }

  const safeKey = validateStorageKey(params.storageKey);

  if (params.storageProvider === 'vercel-blob' || shouldUseBlob()) {
    const token = getBlobToken();
    if (!token) return null;
    // Resolve exact blob metadata via list prefix so server-side proxy always fetches safely
    const listUrl = new URL('https://blob.vercel-storage.com/');
    listUrl.searchParams.set('prefix', `${BLOB_PREFIX}/${safeKey}`);
    listUrl.searchParams.set('limit', '1');
    const listRes = await fetch(listUrl.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
      },
      redirect: 'manual',
    });
    if (!listRes.ok) return null;
    const listed = (await listRes.json()) as { blobs?: Array<{ url?: string; pathname?: string }> };
    const found = (listed.blobs || []).find((b) => b.pathname === `${BLOB_PREFIX}/${safeKey}`);
    if (!found?.url) return null;
    const imgRes = await fetch(found.url, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'manual',
    });
    if (!imgRes.ok) return null;
    return Buffer.from(await imgRes.arrayBuffer());
  }

  const { imagesDir } = resolveLocalPaths();
  const targetPath = path.resolve(imagesDir, safeKey);
  if (!targetPath.startsWith(imagesDir + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  try {
    return await fs.readFile(targetPath);
  } catch (err: any) {
    if (err?.code === 'ENOENT') return null;
    throw err;
  }
}

export async function deleteEvidenceImageBytes(params: {
  storageKey: string;
  storageProvider: 'local-dev' | 'vercel-blob';
  sourceBlobPathname?: string | null;
}): Promise<void> {
  // Never delete files imported directly from Vercel Blob via sourceBlobPathname.
  if (params.sourceBlobPathname) {
    return;
  }

  const safeKey = validateStorageKey(params.storageKey);

  if (params.storageProvider === 'vercel-blob' && shouldUseBlob()) {
    const token = getBlobToken();
    const listUrl = new URL('https://blob.vercel-storage.com/');
    listUrl.searchParams.set('prefix', `${BLOB_PREFIX}/${safeKey}`);
    listUrl.searchParams.set('limit', '1');
    const listRes = await fetch(listUrl.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
      },
      redirect: 'manual',
    });
    if (!listRes.ok) return;
    const listed = (await listRes.json()) as { blobs?: Array<{ url?: string; pathname?: string }> };
    const found = (listed.blobs || []).find((b) => b.pathname === `${BLOB_PREFIX}/${safeKey}`);
    if (!found?.url) return;
    await fetch('https://blob.vercel-storage.com/delete', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ urls: [found.url] }),
    }).catch(() => undefined);
    return;
  }

  const { imagesDir } = resolveLocalPaths();
  const targetPath = path.resolve(imagesDir, safeKey);
  if (!targetPath.startsWith(imagesDir + path.sep)) return;
  await fs.unlink(targetPath).catch(() => undefined);
}
