import {
  HISTORICAL_LIVE_BASELINE,
  LIVE_METRIC_KEYS,
  type LiveDataQualityStatus,
  type LiveDateConfidence,
  type LiveDateSource,
  type LiveEvidenceType,
  type LiveMetricKey,
  type LivePhaseClassification,
  type LivePresentationMetricSummary,
  type LivePresentationSession,
  type LivePresentationSnapshot,
} from './liveChronicleTypes';

/**
 * Shared read-only presentation data interface prepared for Batch 02:
 * - Slide 13: The Day We Went LIVE.
 * - Slide 14: Beyond the Exam.
 * - Slide 15: The Impact of Showing Up.
 *
 * Batch 01 intentionally does NOT reconnect or redesign Slides 13–15 yet.
 * No Gemini calls occur on this interface.
 */

const EMPTY_PRESENTATION_METRIC: LivePresentationMetricSummary = {
  value: null,
  rawText: null,
  precision: 'unknown',
  eligibleForTotals: false,
  conflict: false,
};

function normalizePresentationSession(
  rawSession: Partial<LivePresentationSession>
): LivePresentationSession {
  const safeMetrics = {} as LivePresentationSession['metrics'];
  const rawMetrics = rawSession.metrics as
    | Partial<Record<LiveMetricKey, Partial<LivePresentationMetricSummary>>>
    | undefined;
  for (const key of LIVE_METRIC_KEYS) {
    const m = rawMetrics?.[key];
    const hasNum = typeof m?.value === 'number' && Number.isFinite(m.value);
    safeMetrics[key] = m && typeof m === 'object'
      ? {
          value: hasNum ? (m.value as number) : null,
          rawText: typeof m.rawText === 'string' ? m.rawText : null,
          precision:
            m.precision === 'exact' || m.precision === 'approximate' || m.precision === 'unknown'
              ? m.precision
              : 'unknown',
          eligibleForTotals: Boolean(m.eligibleForTotals && hasNum),
          conflict: Boolean(m.conflict),
        }
      : { ...EMPTY_PRESENTATION_METRIC };
  }

  return {
    ...(rawSession as LivePresentationSession),
    id: String(rawSession.id || ''),
    sessionCategory: rawSession.sessionCategory === 'test' ? 'test' : 'official',
    metrics: safeMetrics,
    publicEvidence: Array.isArray(rawSession.publicEvidence) ? rawSession.publicEvidence : [],
    evidenceCount: typeof rawSession.evidenceCount === 'number' ? rawSession.evidenceCount : 0,
    updatedAtIso:
      typeof rawSession.updatedAtIso === 'string'
        ? rawSession.updatedAtIso
        : new Date().toISOString(),
  };
}

export function normalizePresentationSnapshot(raw: unknown): LivePresentationSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<LivePresentationSnapshot>;
  if (!Array.isArray(candidate.sessions)) return null;

  const fallback = createEmptyPresentationSnapshot(
    candidate.source === 'backend_live' ||
      candidate.source === 'unconfigured' ||
      candidate.source === 'empty'
      ? candidate.source
      : 'empty',
    candidate.storageMode === 'local-dev' ||
      candidate.storageMode === 'vercel-kv+blob' ||
      candidate.storageMode === 'unconfigured'
      ? candidate.storageMode
      : 'unconfigured'
  );

  const sessions = candidate.sessions
    .filter((s): s is LivePresentationSession => Boolean(s && typeof s === 'object' && s.id))
    .map(normalizePresentationSession);

  const utsSession =
    candidate.utsSession && typeof candidate.utsSession === 'object' && candidate.utsSession.id
      ? normalizePresentationSession(candidate.utsSession)
      : null;

  const rawTotalsMetrics = candidate.totals?.metrics as
    | Partial<LivePresentationSnapshot['totals']['metrics']>
    | undefined;
  const safeTotalsMetrics = { ...fallback.totals.metrics };
  for (const key of LIVE_METRIC_KEYS) {
    const t = rawTotalsMetrics?.[key];
    if (t && typeof t === 'object') {
      safeTotalsMetrics[key] = {
        total: typeof t.total === 'number' && Number.isFinite(t.total) ? t.total : null,
        includedSessions: typeof t.includedSessions === 'number' ? t.includedSessions : 0,
        approximateIncluded: Boolean(t.approximateIncluded),
        ...(t.nonAdditive ? { nonAdditive: true } : {}),
      };
    }
  }

  return {
    source: fallback.source,
    storageMode: fallback.storageMode,
    config: {
      ...fallback.config,
      ...(candidate.config && typeof candidate.config === 'object' ? candidate.config : {}),
    },
    sessions,
    utsSession,
    totals: {
      sessionCount:
        typeof candidate.totals?.sessionCount === 'number'
          ? candidate.totals.sessionCount
          : sessions.length,
      validatedSessionCount:
        typeof candidate.totals?.validatedSessionCount === 'number'
          ? candidate.totals.validatedSessionCount
          : 0,
      metrics: safeTotalsMetrics,
      phases: {
        ...fallback.totals.phases,
        ...(candidate.totals?.phases && typeof candidate.totals.phases === 'object'
          ? candidate.totals.phases
          : {}),
      },
    },
    historicalBaseline:
      candidate.historicalBaseline && typeof candidate.historicalBaseline === 'object'
        ? candidate.historicalBaseline
        : HISTORICAL_LIVE_BASELINE,
    generatedAtIso:
      typeof candidate.generatedAtIso === 'string'
        ? candidate.generatedAtIso
        : fallback.generatedAtIso,
  };
}

export async function fetchLivePresentationSnapshot(options?: {
  signal?: AbortSignal;
}): Promise<LivePresentationSnapshot> {
  const response = await fetch('/api/live/presentation', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: options?.signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} memuat data LIVE Chronicle`);
  }

  const normalized = normalizePresentationSnapshot(await response.json());
  if (!normalized) {
    throw new Error('Format data LIVE Chronicle tidak valid');
  }
  return normalized;
}

export function getQualityStatusLabel(status: LiveDataQualityStatus): string {
  switch (status) {
    case 'automatically_processed':
      return 'Terproses otomatis';
    case 'incomplete_evidence':
      return 'Bukti belum lengkap';
    case 'conflicting_evidence':
      return 'Perlu cek perbedaan angka';
    case 'needs_attention':
      return 'Menunggu tinjauan';
    case 'manually_confirmed':
      return 'Terkonfirmasi admin';
  }
}

export function getEvidenceTypeLabel(type: LiveEvidenceType): string {
  switch (type) {
    case 'live_streams_history':
      return 'Riwayat LIVE Analytics';
    case 'live_analysis_overview':
      return 'Ringkasan LIVE analysis';
    case 'key_metrics_viewership':
      return 'Metrik Penonton';
    case 'key_metrics_engagement':
      return 'Metrik Interaksi';
    case 'key_metrics_diamonds':
      return 'Metrik Diamonds';
    case 'live_center_screenshot':
      return 'Ringkasan pasca-LIVE';
    case 'live_analytics_commerce':
      return 'Analitik Produk & GMV';
    case 'audience_demographics':
      return 'Demografi Audiens';
    case 'broadcast_photo':
      return 'Foto Dokumentasi Siaran';
    case 'redacted_copy':
      return 'Salinan Aman (Disamarkan)';
    default:
      return 'Screenshot Lainnya';
  }
}

export function getPhaseClassificationLabel(phase: LivePhaseClassification): string {
  switch (phase) {
    case 'before_uts':
      return 'Sebelum UTS';
    case 'uts_milestone':
      return 'Sesi UTS';
    case 'after_uts':
      return 'Sesudah UTS';
    case 'pending_uts_config':
      return 'Menunggu penetapan UTS';
  }
}

export function getDateSourceLabel(
  source?: LiveDateSource,
  confidence?: LiveDateConfidence
): string {
  const awaiting = confidence === 'provisional' || confidence === 'missing';
  switch (source) {
    case 'report_explicit':
      return 'Laporan TikTok';
    case 'filename':
      return awaiting ? 'Nama file — menunggu konfirmasi' : 'Nama file (dikonfirmasi)';
    case 'exif_metadata':
      return awaiting ? 'Info foto — menunggu konfirmasi' : 'Info foto (dikonfirmasi)';
    case 'manual':
      return 'Input manual (dikonfirmasi)';
    case 'missing':
      return 'Tanggal belum tersedia';
    default:
      return awaiting ? 'Menunggu konfirmasi' : 'Laporan TikTok';
  }
}

export function formatLiveMetricValue(
  key: LiveMetricKey,
  value: number | null | undefined,
  precision: 'exact' | 'approximate' | 'unknown' = 'exact',
  emptyLabel = '—'
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return emptyLabel;
  const prefix = precision === 'approximate' ? '≈ ' : '';
  if (key === 'gmvIdr') {
    return `${prefix}Rp${Math.round(value).toLocaleString('id-ID')}`;
  }
  if (key === 'avgWatchSeconds') {
    const mins = Math.floor(value / 60);
    const secs = Math.round(value % 60);
    return mins > 0 ? `${prefix}${mins}m ${String(secs).padStart(2, '0')}d` : `${prefix}${secs} dtk`;
  }
  return `${prefix}${Math.round(value).toLocaleString('id-ID')}`;
}

export function createEmptyPresentationSnapshot(
  source: LivePresentationSnapshot['source'] = 'empty',
  storageMode: LivePresentationSnapshot['storageMode'] = 'unconfigured'
): LivePresentationSnapshot {
  const emptyTotal = { total: null, includedSessions: 0, approximateIncluded: false };
  return {
    source,
    storageMode,
    config: {
      journeyStartMonth: '2026-11',
      journeyEndMonth: '2027-01',
      officialUtsSessionId: null,
      defaultRankingMetric: 'views',
    },
    sessions: [],
    utsSession: null,
    totals: {
      sessionCount: 0,
      validatedSessionCount: 0,
      metrics: {
        views: { ...emptyTotal },
        uniqueViewers: { ...emptyTotal },
        likes: { ...emptyTotal },
        comments: { ...emptyTotal },
        shares: { ...emptyTotal },
        peakConcurrentViewers: { ...emptyTotal },
        avgWatchSeconds: { ...emptyTotal },
        newFollowers: { ...emptyTotal },
        liveImpressions: { ...emptyTotal },
        liveGifts: { ...emptyTotal },
        diamonds: { ...emptyTotal },
        productImpressions: { ...emptyTotal },
        productClicks: { ...emptyTotal },
        orders: { ...emptyTotal },
        unitsSold: { ...emptyTotal },
        gmvIdr: { ...emptyTotal },
      },
      phases: {
        before_uts: { sessionCount: 0, views: null, likes: null, orders: null },
        uts_milestone: { sessionCount: 0, views: null, likes: null, orders: null },
        after_uts: { sessionCount: 0, views: null, likes: null, orders: null },
        pending_uts_config: { sessionCount: 0, views: null, likes: null, orders: null },
      },
    },
    historicalBaseline: HISTORICAL_LIVE_BASELINE,
    generatedAtIso: new Date().toISOString(),
  };
}
