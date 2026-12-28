import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  LIVE_METRIC_DEFINITIONS,
  LIVE_METRIC_KEYS,
  createDefaultConfiguration,
  createEmptyMetricValue,
  type LiveAllowedMimeType,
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

const KV_STORE_KEY = 'sobatbunda:live-chronicle:v1';
const BLOB_PREFIX = 'live-chronicle/evidence';
const ALLOWED_KEY_RE = /^[a-f0-9]{64}(?:-redacted)?\.(png|jpg|webp)$/;

let customTestDataDir: string | null = null;
let storeLockPromise: Promise<void> = Promise.resolve();

export function setLiveStoreDirForTests(dirPath: string | null): void {
  customTestDataDir = dirPath;
}

export function getBlobToken(): string {
  return (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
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

function resolveLocalPaths(): { baseDir: string; storeFile: string; imagesDir: string } {
  const baseDir = customTestDataDir
    ? path.resolve(customTestDataDir)
    : path.resolve(process.cwd(), '.data', 'live-chronicle');
  return {
    baseDir,
    storeFile: path.join(baseDir, 'store.json'),
    imagesDir: path.join(baseDir, 'images'),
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
}): Promise<Buffer | null> {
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
    });
    if (!listRes.ok) return null;
    const listed = (await listRes.json()) as { blobs?: Array<{ url?: string; pathname?: string }> };
    const found = (listed.blobs || []).find((b) => b.pathname === `${BLOB_PREFIX}/${safeKey}`);
    if (!found?.url) return null;
    const imgRes = await fetch(found.url, {
      headers: { Authorization: `Bearer ${token}` },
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
}): Promise<void> {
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
