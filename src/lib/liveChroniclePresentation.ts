import {
  HISTORICAL_LIVE_BASELINE,
  type LiveDataQualityStatus,
  type LiveDateConfidence,
  type LiveDateSource,
  type LiveMetricKey,
  type LivePhaseClassification,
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

  return (await response.json()) as LivePresentationSnapshot;
}

export function getQualityStatusLabel(status: LiveDataQualityStatus): string {
  switch (status) {
    case 'automatically_processed':
      return 'Automatically processed';
    case 'incomplete_evidence':
      return 'Incomplete evidence';
    case 'conflicting_evidence':
      return 'Conflicting evidence';
    case 'needs_attention':
      return 'Needs attention';
    case 'manually_confirmed':
      return 'Manually confirmed';
  }
}

export function getPhaseClassificationLabel(phase: LivePhaseClassification): string {
  switch (phase) {
    case 'before_uts':
      return 'Before UTS';
    case 'uts_milestone':
      return 'UTS Milestone';
    case 'after_uts':
      return 'After UTS';
    case 'pending_uts_config':
      return 'Pending UTS config';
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
      return awaiting ? 'Filename — awaiting confirmation' : 'Filename (confirmed)';
    case 'exif_metadata':
      return awaiting ? 'EXIF metadata — awaiting confirmation' : 'EXIF metadata (confirmed)';
    case 'manual':
      return 'Manual (confirmed)';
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
