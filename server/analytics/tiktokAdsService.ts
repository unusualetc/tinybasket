import crypto from 'node:crypto';
import {
  computeTikTokAdsView,
  normalizeTikTokAdsDataset,
  type CreativeAdsRowInput,
  type DailyAdsRowInput,
  type TikTokAdsApiResponse,
  type TikTokAdsDataset,
  type TikTokAdsDateRangeKey,
  type TikTokAdsSyncState,
} from '../../src/lib/tiktokAdsMetrics.ts';
import { getKVCredentials, kvCommand } from '../editorial/persistenceStore.ts';

export const DEFAULT_TIKTOK_ADS_SPREADSHEET_ID =
  '1kGnqaRYBLoSaYVBB-tvR_vi0CTEKWz1cfcwSiD4joLk';
export const TIKTOK_ADS_DAILY_TAB = 'Daily Ads';
export const TIKTOK_ADS_CREATIVE_TAB = 'Creative Ads';

export const TIKTOK_ADS_CACHE_TTL_SECONDS = 300; // 5-minute fresh TTL
const TIKTOK_ADS_STALE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7-day stale backup for transient outages
const TIKTOK_ADS_FRESH_KEY = 'sobatbunda:analytics:tiktok_ads:v1:snapshot';
const TIKTOK_ADS_STALE_KEY = 'sobatbunda:analytics:tiktok_ads:v1:stale';
const MANUAL_REFRESH_COOLDOWN_MS = 15_000;

export interface TikTokAdsRawSheetResult {
  provider: 'google-sheets' | 'tiktok-marketing-api';
  dailyRows: DailyAdsRowInput[];
  creativeRows: CreativeAdsRowInput[];
  fetchedAtIso: string;
}

export interface TikTokAdsDataProvider {
  readonly providerId: 'google-sheets' | 'tiktok-marketing-api';
  isConfigured(): boolean;
  fetchRawPerformanceData(): Promise<TikTokAdsRawSheetResult>;
}

interface CachedTikTokAdsSnapshot {
  provider: 'google-sheets' | 'tiktok-marketing-api';
  dataset: TikTokAdsDataset;
  syncedAtMs: number;
  syncedAtIso: string;
}

export interface GoogleServiceAccountConfig {
  clientEmail: string;
  privateKey: string;
  spreadsheetId: string;
  configured: boolean;
}

let cachedAccessToken: { token: string; expiresAtMs: number; cacheKey: string } | null = null;
let memoryFreshSnapshot: CachedTikTokAdsSnapshot | null = null;
let memoryStaleSnapshot: CachedTikTokAdsSnapshot | null = null;
let inflightFetchPromise: Promise<ResolvedSnapshotOutcome> | null = null;
let lastForcedRefreshAtMs = 0;

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function sanitizePrivateKey(rawKey: string): string {
  return rawKey
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n');
}

export function getGoogleSheetsConfig(): GoogleServiceAccountConfig {
  const rawSpreadsheetId = (
    process.env.TIKTOK_ADS_SPREADSHEET_ID ||
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID ||
    DEFAULT_TIKTOK_ADS_SPREADSHEET_ID
  ).trim();
  const spreadsheetId = /^[a-zA-Z0-9-_]{10,}$/.test(rawSpreadsheetId)
    ? rawSpreadsheetId
    : DEFAULT_TIKTOK_ADS_SPREADSHEET_ID;

  let clientEmail = (
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
    process.env.GOOGLE_SHEETS_CLIENT_EMAIL ||
    ''
  ).trim();
  let privateKey = sanitizePrivateKey(
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ||
      process.env.GOOGLE_SHEETS_PRIVATE_KEY ||
      ''
  );

  const rawJson = (
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON ||
    process.env.GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON ||
    ''
  ).trim();

  if (rawJson && (!clientEmail || !privateKey)) {
    try {
      const jsonText = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(jsonText) as {
        client_email?: string;
        private_key?: string;
      };
      if (!clientEmail && typeof parsed.client_email === 'string') {
        clientEmail = parsed.client_email.trim();
      }
      if (!privateKey && typeof parsed.private_key === 'string') {
        privateKey = sanitizePrivateKey(parsed.private_key);
      }
    } catch {
      // Ignore malformed JSON; configured stays false
    }
  }

  const configured = Boolean(
    spreadsheetId &&
      clientEmail &&
      privateKey &&
      privateKey.includes('BEGIN') &&
      privateKey.includes('PRIVATE KEY')
  );

  return {
    clientEmail,
    privateKey,
    spreadsheetId,
    configured,
  };
}

function buildServiceAccountJwt(params: {
  clientEmail: string;
  privateKey: string;
  nowSec?: number;
}): string {
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: params.clientEmail,
      scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(params.privateKey);
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function fetchGoogleAccessToken(
  config: GoogleServiceAccountConfig,
  fetchFn: typeof fetch = fetch
): Promise<string> {
  const cacheKey = `${config.clientEmail}::${config.spreadsheetId}`;
  if (
    cachedAccessToken &&
    cachedAccessToken.cacheKey === cacheKey &&
    Date.now() < cachedAccessToken.expiresAtMs
  ) {
    return cachedAccessToken.token;
  }

  const assertion = buildServiceAccountJwt({
    clientEmail: config.clientEmail,
    privateKey: config.privateKey,
  });

  const tokenRes = await fetchFn('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status})`);
  }

  const tokenPayload = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!tokenPayload.access_token) {
    throw new Error('Google OAuth response missing access_token');
  }

  const ttlMs = Math.max(60, (tokenPayload.expires_in || 3600) - 90) * 1000;
  cachedAccessToken = {
    token: tokenPayload.access_token,
    expiresAtMs: Date.now() + ttlMs,
    cacheKey,
  };
  return tokenPayload.access_token;
}

function normalizeHeaderKey(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function mapSheetGridToObjects(values: unknown[][] | undefined): Array<Record<string, unknown>> {
  if (!Array.isArray(values) || values.length < 2) return [];
  const headerRow = values[0] || [];
  const headers = headerRow.map(normalizeHeaderKey);
  const objects: Array<Record<string, unknown>> = [];

  for (let i = 1; i < values.length; i += 1) {
    const row = values[i];
    if (!Array.isArray(row)) continue;
    const hasAnyNonEmpty = row.some(
      (cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''
    );
    if (!hasAnyNonEmpty) continue;

    const record: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c];
      if (!key) continue;
      record[key] = row[c];
    }
    objects.push(record);
  }
  return objects;
}

export function parseDailyAdsSheetValues(values: unknown[][] | undefined): DailyAdsRowInput[] {
  return mapSheetGridToObjects(values).map((row) => ({
    date: row.date ?? row.tanggal,
    campaign: row.campaign ?? row.kampanye ?? row.campaign_name,
    spendIdr: row.spend_idr ?? row.spend ?? row.biaya_idr,
    impressions: row.impressions ?? row.impresi,
    clicks: row.clicks ?? row.klik,
    addToCart: row.add_to_cart ?? row.atc,
    orders: row.orders ?? row.pesanan,
    revenueIdr: row.revenue_idr ?? row.revenue ?? row.pendapatan_idr ?? row.gmv_idr,
  }));
}

export function parseCreativeAdsSheetValues(values: unknown[][] | undefined): CreativeAdsRowInput[] {
  return mapSheetGridToObjects(values).map((row) => ({
    date: row.date ?? row.tanggal,
    campaign: row.campaign ?? row.kampanye ?? row.campaign_name,
    creative: row.creative ?? row.creative_name ?? row.kreatif,
    spendIdr: row.spend_idr ?? row.spend ?? row.biaya_idr,
    impressions: row.impressions ?? row.impresi,
    clicks: row.clicks ?? row.klik,
    orders: row.orders ?? row.pesanan,
    revenueIdr: row.revenue_idr ?? row.revenue ?? row.pendapatan_idr ?? row.gmv_idr,
    videoUrl: row.video_url ?? row.video ?? row.url_video,
  }));
}

export class GoogleSheetsTikTokAdsProvider implements TikTokAdsDataProvider {
  readonly providerId = 'google-sheets' as const;
  private readonly fetchFn: typeof fetch;
  private readonly configOverride?: GoogleServiceAccountConfig;

  constructor(options?: { fetchFn?: typeof fetch; config?: GoogleServiceAccountConfig }) {
    this.fetchFn = options?.fetchFn || fetch;
    this.configOverride = options?.config;
  }

  private resolveConfig(): GoogleServiceAccountConfig {
    return this.configOverride || getGoogleSheetsConfig();
  }

  isConfigured(): boolean {
    return this.resolveConfig().configured;
  }

  async fetchRawPerformanceData(): Promise<TikTokAdsRawSheetResult> {
    const config = this.resolveConfig();
    if (!config.configured) {
      throw new Error('Google Sheets service account belum dikonfigurasi.');
    }

    const accessToken = await fetchGoogleAccessToken(config, this.fetchFn);
    const dailyRange = encodeURIComponent(`'${TIKTOK_ADS_DAILY_TAB}'!A:Z`);
    const creativeRange = encodeURIComponent(`'${TIKTOK_ADS_CREATIVE_TAB}'!A:Z`);
    const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      config.spreadsheetId
    )}/values:batchGet?ranges=${dailyRange}&ranges=${creativeRange}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`;

    const res = await this.fetchFn(batchUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      throw new Error(`Google Sheets API error (${res.status})`);
    }

    const payload = (await res.json()) as {
      valueRanges?: Array<{ range?: string; values?: unknown[][] }>;
    };
    const ranges = Array.isArray(payload.valueRanges) ? payload.valueRanges : [];
    const dailyValues =
      ranges.find((r) => (r.range || '').toLowerCase().includes('daily ads'))?.values ??
      ranges[0]?.values;
    const creativeValues =
      ranges.find((r) => (r.range || '').toLowerCase().includes('creative ads'))?.values ??
      ranges[1]?.values;

    return {
      provider: 'google-sheets',
      dailyRows: parseDailyAdsSheetValues(dailyValues),
      creativeRows: parseCreativeAdsSheetValues(creativeValues),
      fetchedAtIso: new Date().toISOString(),
    };
  }
}

interface ResolvedSnapshotOutcome {
  snapshot: CachedTikTokAdsSnapshot | null;
  syncState: TikTokAdsSyncState;
  statusMessage: string;
}

async function readKvSnapshot(key: string): Promise<CachedTikTokAdsSnapshot | null> {
  const kv = getKVCredentials();
  if (!kv.configured) return null;
  try {
    const raw = await kvCommand(['GET', key]);
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const parsed = JSON.parse(raw) as Partial<CachedTikTokAdsSnapshot>;
    if (
      parsed &&
      parsed.dataset &&
      Array.isArray(parsed.dataset.dailyRecords) &&
      typeof parsed.syncedAtMs === 'number'
    ) {
      return parsed as CachedTikTokAdsSnapshot;
    }
  } catch {
    // Ignore transient Redis read failures
  }
  return null;
}

async function writeKvSnapshot(
  key: string,
  snapshot: CachedTikTokAdsSnapshot,
  ttlSeconds: number
): Promise<void> {
  const kv = getKVCredentials();
  if (!kv.configured) return;
  try {
    await kvCommand(['SET', key, JSON.stringify(snapshot), 'EX', ttlSeconds]);
  } catch {
    // Ignore transient Redis write failures
  }
}

export async function clearTikTokAdsCacheForTests(): Promise<void> {
  cachedAccessToken = null;
  memoryFreshSnapshot = null;
  memoryStaleSnapshot = null;
  inflightFetchPromise = null;
  lastForcedRefreshAtMs = 0;
  const kv = getKVCredentials();
  if (kv.configured) {
    await kvCommand(['DEL', TIKTOK_ADS_FRESH_KEY]).catch(() => undefined);
    await kvCommand(['DEL', TIKTOK_ADS_STALE_KEY]).catch(() => undefined);
  }
}

export async function getTikTokAdsPerformance(options?: {
  range?: TikTokAdsDateRangeKey;
  campaign?: string;
  forceRefresh?: boolean;
  provider?: TikTokAdsDataProvider;
}): Promise<TikTokAdsApiResponse> {
  const range: TikTokAdsDateRangeKey = options?.range || 'all';
  const campaign = options?.campaign;
  const provider = options?.provider || new GoogleSheetsTikTokAdsProvider();

  let forceRefresh = Boolean(options?.forceRefresh);
  if (forceRefresh) {
    const now = Date.now();
    if (
      lastForcedRefreshAtMs > 0 &&
      now - lastForcedRefreshAtMs < MANUAL_REFRESH_COOLDOWN_MS
    ) {
      forceRefresh = false;
    } else {
      lastForcedRefreshAtMs = now;
    }
  }

  const outcome = await resolveCanonicalSnapshot(provider, forceRefresh);
  const dataset = outcome.snapshot?.dataset || {
    dailyRecords: [],
    creativeRecords: [],
    campaigns: [],
    dataQuality: {
      dailyRowsRaw: 0,
      dailyRowsValid: 0,
      dailyDuplicatesCollapsed: 0,
      dailyInvalidRowsSkipped: 0,
      creativeRowsRaw: 0,
      creativeRowsValid: 0,
      creativeDuplicatesCollapsed: 0,
      creativeInvalidRowsSkipped: 0,
    },
  };

  const computed = computeTikTokAdsView({
    dailyRecords: dataset.dailyRecords,
    creativeRecords: dataset.creativeRecords,
    range,
    campaign,
  });

  const hasLiveData = computed.campaignStatus === 'active';
  const finalSyncState: TikTokAdsSyncState =
    !hasLiveData && (outcome.syncState === 'live' || outcome.syncState === 'cached')
      ? 'pre-launch'
      : outcome.syncState;
  const isLive =
    hasLiveData && (finalSyncState === 'live' || finalSyncState === 'cached');

  return {
    ok: finalSyncState !== 'error',
    provider: outcome.snapshot?.provider || provider.providerId,
    campaignStatus: computed.campaignStatus,
    syncState: finalSyncState,
    isLive,
    lastSyncedAtIso: outcome.snapshot?.syncedAtIso || null,
    cacheTtlSeconds: TIKTOK_ADS_CACHE_TTL_SECONDS,
    availableRanges: ['all', '30d', '14d', '7d'],
    selectedRange: range,
    campaigns: dataset.campaigns,
    summary: computed.summary,
    dailySeries: computed.dailySeries,
    funnel: computed.funnel,
    creatives: computed.creatives,
    insights: computed.insights,
    dateBounds: computed.dateBounds,
    dataQuality: dataset.dataQuality,
    statusMessage:
      !hasLiveData && (outcome.syncState === 'live' || outcome.syncState === 'cached')
        ? 'Terhubung ke Google Sheets (tab Daily Ads belum memiliki data kampanye — status Pre-launch).'
        : outcome.statusMessage,
  };
}

async function resolveCanonicalSnapshot(
  provider: TikTokAdsDataProvider,
  forceRefresh: boolean
): Promise<ResolvedSnapshotOutcome> {
  const nowMs = Date.now();
  const freshWindowMs = TIKTOK_ADS_CACHE_TTL_SECONDS * 1000;

  // 1. In-memory fresh snapshot (5-minute TTL)
  if (
    !forceRefresh &&
    memoryFreshSnapshot &&
    nowMs - memoryFreshSnapshot.syncedAtMs < freshWindowMs
  ) {
    return {
      snapshot: memoryFreshSnapshot,
      syncState: 'cached',
      statusMessage: 'Menampilkan snapshot terverifikasi dari cache (TTL 5 menit).',
    };
  }

  // 2. Deduplicate concurrent fetches
  if (!forceRefresh && inflightFetchPromise) {
    return inflightFetchPromise;
  }

  const task = (async (): Promise<ResolvedSnapshotOutcome> => {
    // 3. Check isolated Redis fresh cache before calling Google Sheets API
    if (!forceRefresh) {
      const kvFresh = await readKvSnapshot(TIKTOK_ADS_FRESH_KEY);
      if (kvFresh && Date.now() - kvFresh.syncedAtMs < freshWindowMs) {
        memoryFreshSnapshot = kvFresh;
        if (kvFresh.dataset.dailyRecords.length > 0) {
          memoryStaleSnapshot = kvFresh;
        }
        return {
          snapshot: kvFresh,
          syncState: 'cached',
          statusMessage: 'Menampilkan snapshot terverifikasi dari Redis cache (TTL 5 menit).',
        };
      }
    }

    // 4. Unconfigured provider -> honest Pre-launch state (never fake metrics)
    if (!provider.isConfigured()) {
      const staleFallback =
        memoryStaleSnapshot || (await readKvSnapshot(TIKTOK_ADS_STALE_KEY));
      if (staleFallback && staleFallback.dataset.dailyRecords.length > 0) {
        return {
          snapshot: staleFallback,
          syncState: 'stale-backup',
          statusMessage:
            'Kredensial Google Sheets tidak aktif; menampilkan snapshot valid terakhir.',
        };
      }
      return {
        snapshot: null,
        syncState: 'unconfigured',
        statusMessage:
          'Kampanye belum dimulai (Pre-launch). Kredensial Google Sheets API server-side menunggu konfigurasi.',
      };
    }

    // 5. Fetch live data from provider
    try {
      const raw = await provider.fetchRawPerformanceData();
      const dataset = normalizeTikTokAdsDataset({
        dailyRows: raw.dailyRows,
        creativeRows: raw.creativeRows,
      });
      const syncedAtMs = Date.now();
      const snapshot: CachedTikTokAdsSnapshot = {
        provider: raw.provider,
        dataset,
        syncedAtMs,
        syncedAtIso: raw.fetchedAtIso || new Date(syncedAtMs).toISOString(),
      };

      memoryFreshSnapshot = snapshot;
      await writeKvSnapshot(TIKTOK_ADS_FRESH_KEY, snapshot, TIKTOK_ADS_CACHE_TTL_SECONDS);

      if (dataset.dailyRecords.length > 0) {
        memoryStaleSnapshot = snapshot;
        await writeKvSnapshot(TIKTOK_ADS_STALE_KEY, snapshot, TIKTOK_ADS_STALE_TTL_SECONDS);
        return {
          snapshot,
          syncState: 'live',
          statusMessage: 'Tersinkronisasi langsung dari Google Sheets (read-only).',
        };
      }

      return {
        snapshot,
        syncState: 'pre-launch',
        statusMessage:
          'Terhubung ke Google Sheets (tab Daily Ads belum memiliki data kampanye — status Pre-launch).',
      };
    } catch {
      // 6. Temporary API failure -> preserve last valid snapshot cleanly
      const staleBackup =
        memoryStaleSnapshot ||
        memoryFreshSnapshot ||
        (await readKvSnapshot(TIKTOK_ADS_STALE_KEY));

      if (staleBackup && staleBackup.dataset.dailyRecords.length > 0) {
        memoryStaleSnapshot = staleBackup;
        return {
          snapshot: staleBackup,
          syncState: 'stale-backup',
          statusMessage:
            'Sinkronisasi Google Sheets sementara terkendala; mempertahankan snapshot valid terakhir.',
        };
      }

      return {
        snapshot: null,
        syncState: 'error',
        statusMessage:
          'Sinkronisasi Google Sheets sementara tidak tersedia. Data kampanye menunggu koneksi pulih.',
      };
    }
  })().finally(() => {
    if (inflightFetchPromise === task) {
      inflightFetchPromise = null;
    }
  });

  inflightFetchPromise = task;
  return task;
}
