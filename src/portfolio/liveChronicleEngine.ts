import {
  LIVE_METRIC_DEFINITIONS,
  LIVE_METRIC_KEYS,
  type LiveMetricKey,
  type LiveMetricPrecision,
  type LivePhaseClassification,
  type LivePresentationSession,
  type LivePresentationSnapshot,
} from '../lib/liveChronicleTypes';

/**
 * Pure presentation intelligence engine for SobatBunda Batch 02:
 * - Chronological sorting & same-date disambiguation
 * - Adaptive continuous serpentine road layouts (1 to 30+ sessions)
 * - Performance-reactive classification (regular / high_performer / record_holder)
 * - Automatic achievement calculation with tie & approximate-value safeguards
 * - Strictly honest aggregation integrity (no double counting, no non-additive sums)
 *
 * Zero DOM dependencies so every rule is deterministically unit-testable.
 */

export type LivePerformanceTier = 'regular' | 'high_performer' | 'record_holder';

export type LiveAchievementId =
  | 'most_loved'
  | 'most_watched'
  | 'conversation_starter'
  | 'shopping_magnet'
  | 'best_selling'
  | 'highest_gmv'
  | 'longest_live'
  | 'follower_magnet';

export interface LiveAchievementAward {
  id: LiveAchievementId;
  label: string;
  metricLabel: string;
  value: number;
  precision: LiveMetricPrecision;
  displayValue: string;
  isTied: boolean;
  tiedCount: number;
  uncertainDueToApproximate: boolean;
  comparableCount: number;
}

export interface LiveSessionClassification {
  tier: LivePerformanceTier;
  rankingMetric: LiveMetricKey;
  comparable: boolean;
  comparableCount: number;
  value: number | null;
  precision: LiveMetricPrecision;
  isTiedRecord: boolean;
  uncertainDueToApproximate: boolean;
  reason: string;
}

export interface LiveEnrichedSession {
  session: LivePresentationSession;
  orderIndex: number;
  monthBucket: string; // YYYY-MM or 'undated'
  monthLabel: string;
  dateLabel: string;
  shortDateLabel: string;
  sameDateIndex: number;
  sameDateCount: number;
  displayLabel: string;
  classification: LiveSessionClassification;
  achievements: LiveAchievementAward[];
  availableMetricsCount: number;
  totalMetricsCount: number;
  hasConflict: boolean;
  hasApproximate: boolean;
  primaryMetric: { label: string; display: string } | null;
  highlightBadge: 'most_viewed' | 'most_comments' | 'best_selling' | 'highest_gmv' | null;
}

export interface LivePhaseSummary {
  phase: Extract<LivePhaseClassification, 'before_uts' | 'uts_milestone' | 'after_uts'>;
  label: string;
  tone: 'blue' | 'wine' | 'pink';
  sessionCount: number;
  eligibleLikesSessions: number;
  likes: number | null;
  likesApproximate: boolean;
  views: number | null;
  orders: number | null;
  durationMinutes: number | null;
  durationSessions: number;
}

export interface LiveSafeMetricTotal {
  key: LiveMetricKey;
  label: string;
  total: number | null;
  includedSessions: number;
  totalSessions: number;
  approximateIncluded: boolean;
  nonAdditive: boolean;
  note?: string;
}

export interface LiveChronicleDerived {
  completedSessions: LiveEnrichedSession[];
  testSessions: LiveEnrichedSession[];
  excludedCount: number;
  utsSession: LiveEnrichedSession | null;
  rankingMetric: LiveMetricKey;
  comparableLikesCount: number;
  rankingActive: boolean;
  recordHolderIds: string[];
  recordUncertain: boolean;
  achievementsBySessionId: Record<string, LiveAchievementAward[]>;
  activeAchievementSummary: Array<{
    id: LiveAchievementId;
    label: string;
    sessionIds: string[];
    value: number;
    displayValue: string;
    isTied: boolean;
    uncertainDueToApproximate: boolean;
  }>;
  totals: {
    sessionCount: number;
    validatedSessionCount: number;
    totalDurationMinutes: number | null;
    durationSessions: number;
    likes: LiveSafeMetricTotal;
    views: LiveSafeMetricTotal;
    comments: LiveSafeMetricTotal;
    shares: LiveSafeMetricTotal;
    newFollowers: LiveSafeMetricTotal;
    diamonds: LiveSafeMetricTotal;
    liveImpressions: LiveSafeMetricTotal;
    productClicks: LiveSafeMetricTotal;
    orders: LiveSafeMetricTotal;
    unitsSold: LiveSafeMetricTotal;
    gmvIdr: LiveSafeMetricTotal;
    peakConcurrentViewers: LiveSafeMetricTotal;
    avgWatchSeconds: LiveSafeMetricTotal;
    uniqueViewers: LiveSafeMetricTotal;
    metricsByKey: Record<LiveMetricKey, LiveSafeMetricTotal>;
  };
  phases: LivePhaseSummary[];
  pendingUtsConfigCount: number;
  cumulativeDemographicsAllowed: boolean;
  singleSessionDemographics: LivePresentationSession['demographics'];
  hasAnyVerifiedLikes: boolean;
  periodLabel: string;
  monthBuckets: Array<{ bucket: string; label: string; count: number; startIndex: number; endIndex: number }>;
}

const MONTH_NAMES_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTH_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MIN_COMPARABLE_FOR_RANKING = 3;
export const ACADEMIC_UTS_REQUIREMENT_MINUTES = 60;
const APPROX_UNCERTAINTY_RATIO = 0.05; // 5% conservative band when approximate values compete near #1

const NON_ADDITIVE_KEYS = new Set<LiveMetricKey>(['peakConcurrentViewers', 'avgWatchSeconds']);

export function formatMonthBucketLabel(bucket: string, full = false): string {
  const m = bucket.match(/^(\d{4})-(\d{2})$/);
  if (!m) return 'Belum bertanggal';
  const year = m[1];
  const monthIdx = Number(m[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return bucket;
  return `${full ? MONTH_FULL_ID[monthIdx] : MONTH_NAMES_ID[monthIdx]} ${year}`;
}

export function formatDateId(dateIso: string | null | undefined, compact = false): string {
  if (!dateIso) return 'Tanggal belum tersedia';
  const m = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateIso;
  const year = m[1];
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (monthIdx < 0 || monthIdx > 11) return dateIso;
  return compact ? `${day} ${MONTH_NAMES_ID[monthIdx]}` : `${day} ${MONTH_FULL_ID[monthIdx]} ${year}`;
}

export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) return '—';
  const rounded = Math.round(minutes);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} mnt`;
}

export function formatMetricShort(
  key: LiveMetricKey | 'durationMinutes',
  value: number | null | undefined,
  precision: LiveMetricPrecision = 'exact',
  emptyLabel = '—'
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return emptyLabel;
  const prefix = precision === 'approximate' ? '≈ ' : '';
  if (key === 'durationMinutes') return `${prefix}${formatDurationMinutes(value)}`;
  if (key === 'gmvIdr') return `${prefix}Rp${Math.round(value).toLocaleString('id-ID')}`;
  if (key === 'avgWatchSeconds') {
    const totalSecs = Math.max(0, Math.round(value));
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    const parts: string[] = [];
    if (hours > 0) parts.push(`${hours} jam`);
    if (mins > 0) parts.push(`${mins} mnt`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs} dtk`);
    return `${prefix}${parts.join(' ')}`;
  }
  return `${prefix}${Math.round(value).toLocaleString('id-ID')}`;
}

export function getPresentationQualityLabel(status: LivePresentationSession['dataQualityStatus']): string {
  switch (status) {
    case 'automatically_processed':
      return 'Terproses otomatis';
    case 'incomplete_evidence':
      return 'Bukti belum lengkap';
    case 'conflicting_evidence':
      return 'Ada konflik data';
    case 'needs_attention':
      return 'Perlu ditinjau';
    case 'manually_confirmed':
      return 'Dikonfirmasi manual';
  }
}

export function getPresentationPhaseLabel(phase: LivePhaseClassification): string {
  switch (phase) {
    case 'before_uts':
      return 'Before UTS';
    case 'uts_milestone':
      return 'UTS Milestone';
    case 'after_uts':
      return 'After UTS';
    case 'pending_uts_config':
      return 'Menunggu penentuan UTS';
  }
}

function getComparableMetric(
  session: LivePresentationSession,
  key: LiveMetricKey | 'durationMinutes'
): { value: number; precision: LiveMetricPrecision } | null {
  if (key === 'durationMinutes') {
    if (
      typeof session.durationMinutes === 'number' &&
      Number.isFinite(session.durationMinutes) &&
      session.durationMinutes > 0 &&
      session.eligibleForTotals
    ) {
      return { value: session.durationMinutes, precision: 'exact' };
    }
    return null;
  }
  const m = session.metrics?.[key];
  if (
    !m ||
    m.conflict ||
    !session.eligibleForTotals ||
    !m.eligibleForTotals ||
    typeof m.value !== 'number' ||
    !Number.isFinite(m.value)
  ) {
    return null;
  }
  return { value: m.value, precision: m.precision === 'unknown' ? 'exact' : m.precision };
}

function compareChronologically(a: LivePresentationSession, b: LivePresentationSession): number {
  const aDate = a.broadcastDateIso || '9999-99-99';
  const bDate = b.broadcastDateIso || '9999-99-99';
  if (aDate !== bDate) return aDate < bDate ? -1 : 1;

  const aTime = a.startTimeLocal || '99:99';
  const bTime = b.startTimeLocal || '99:99';
  if (aTime !== bTime) return aTime < bTime ? -1 : 1;

  if (a.updatedAtIso !== b.updatedAtIso) return a.updatedAtIso < b.updatedAtIso ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

const ACHIEVEMENT_SPECS: Array<{
  id: LiveAchievementId;
  label: string;
  key: LiveMetricKey | 'durationMinutes';
  metricLabel: string;
}> = [
  { id: 'most_loved', label: 'Most Loved', key: 'likes', metricLabel: 'Likes' },
  { id: 'most_watched', label: 'Most Viewed', key: 'views', metricLabel: 'Views' },
  { id: 'conversation_starter', label: 'Most Comments', key: 'comments', metricLabel: 'Komentar' },
  { id: 'best_selling', label: 'Best Selling', key: 'unitsSold', metricLabel: 'Unit Terjual' },
  { id: 'highest_gmv', label: 'Highest GMV', key: 'gmvIdr', metricLabel: 'GMV' },
  { id: 'shopping_magnet', label: 'Shopping Magnet', key: 'productClicks', metricLabel: 'Product Clicks' },
  { id: 'longest_live', label: 'Longest LIVE', key: 'durationMinutes', metricLabel: 'Duration' },
  { id: 'follower_magnet', label: 'Follower Magnet', key: 'newFollowers', metricLabel: 'New Followers' },
];

function evaluateWinnerUncertainty(
  entries: Array<{ id: string; value: number; precision: LiveMetricPrecision }>
): {
  topValue: number;
  winnerIds: string[];
  isTied: boolean;
  uncertainDueToApproximate: boolean;
} {
  const maxValue = Math.max(...entries.map((e) => e.value));
  const exactWinners = entries.filter((e) => e.value === maxValue);

  // If any winner itself is approximate, or a different approximate entry sits within the 5% uncertainty band of #1
  const uncertaintyBand = maxValue * APPROX_UNCERTAINTY_RATIO;
  const approxCompetitors = entries.filter(
    (e) => e.precision === 'approximate' && e.value >= maxValue - uncertaintyBand
  );

  const uncertainDueToApproximate =
    exactWinners.some((w) => w.precision === 'approximate') && entries.length > 1
      ? true
      : approxCompetitors.some((c) => !exactWinners.some((w) => w.id === c.id));

  return {
    topValue: maxValue,
    winnerIds: exactWinners.map((w) => w.id),
    isTied: exactWinners.length > 1,
    uncertainDueToApproximate,
  };
}

/**
 * Computes every derived structure consumed by Slides 13, 14, and 15 from a single
 * authoritative backend LivePresentationSnapshot.
 */
export function deriveLiveChronicle(
  snapshot: LivePresentationSnapshot,
  options?: { rankingMetric?: LiveMetricKey }
): LiveChronicleDerived {
  // Always rank by validated total likes by default per Batch 02 Section 7.
  const rankingMetric: LiveMetricKey = options?.rankingMetric ?? 'likes';

  // Deduplicate by session id and exclude planned/draft/canceled entries & confirmed test broadcasts from official totals.
  const seen = new Set<string>();
  let excludedCount = 0;
  const rawCompleted: LivePresentationSession[] = [];
  const rawTests: LivePresentationSession[] = [];
  for (const s of snapshot.sessions) {
    if (seen.has(s.id)) {
      excludedCount += 1;
      continue;
    }
    seen.add(s.id);
    if (s.sessionStatus === 'draft') {
      excludedCount += 1;
      continue;
    }
    if (s.sessionCategory === 'test') {
      rawTests.push(s);
      continue;
    }
    if (s.possibleDuplicateOfSessionId) {
      excludedCount += 1;
      continue;
    }
    rawCompleted.push(s);
  }
  rawTests.sort(compareChronologically);

  // Sort strictly chronologically (multiple sessions on the same date stay distinct).
  rawCompleted.sort(compareChronologically);

  // Ensure at most one official UTS session is flagged.
  const configuredUtsId = snapshot.config.officialUtsSessionId;
  let utsAssigned = false;
  const normalizedSessions = rawCompleted.map((s) => {
    const matchesUts =
      !utsAssigned &&
      (configuredUtsId ? s.id === configuredUtsId : s.isOfficialUtsSession);
    if (matchesUts) {
      utsAssigned = true;
      return { ...s, isOfficialUtsSession: true, phase: 'uts_milestone' as LivePhaseClassification };
    }
    if (s.isOfficialUtsSession && !matchesUts) {
      return {
        ...s,
        isOfficialUtsSession: false,
        phase: s.phase === 'uts_milestone' ? ('pending_uts_config' as LivePhaseClassification) : s.phase,
      };
    }
    return s;
  });

  // Count same-date occurrences so cards remain clearly distinguishable.
  const dateTotals = new Map<string, number>();
  for (const s of normalizedSessions) {
    if (s.broadcastDateIso) {
      dateTotals.set(s.broadcastDateIso, (dateTotals.get(s.broadcastDateIso) || 0) + 1);
    }
  }
  const dateSeen = new Map<string, number>();

  // Performance ranking (requires >= 3 comparable validated completed sessions).
  const comparableRankingEntries = normalizedSessions
    .map((s) => {
      const m = getComparableMetric(s, rankingMetric);
      return m ? { id: s.id, value: m.value, precision: m.precision } : null;
    })
    .filter((e): e is { id: string; value: number; precision: LiveMetricPrecision } => e !== null);

  const comparableLikesCount = comparableRankingEntries.length;
  const rankingActive = comparableLikesCount >= MIN_COMPARABLE_FOR_RANKING;

  let recordHolderIds: string[] = [];
  let recordUncertain = false;
  let highPerformerThreshold: number | null = null;

  if (rankingActive) {
    const sortedDesc = [...comparableRankingEntries].sort((a, b) => b.value - a.value);
    const topEval = evaluateWinnerUncertainty(comparableRankingEntries);
    recordUncertain = topEval.uncertainDueToApproximate;
    if (!recordUncertain) {
      recordHolderIds = topEval.winnerIds;
    }
    // Top 25% cutoff (minimum 1 slot; ties at cutoff share high_performer fairly).
    const topCount = Math.max(1, Math.ceil(sortedDesc.length * 0.25));
    highPerformerThreshold = sortedDesc[Math.min(topCount - 1, sortedDesc.length - 1)].value;
  }

  // Automatic Achievements (calculated only when >= 3 comparable completed sessions exist).
  const achievementsBySessionId: Record<string, LiveAchievementAward[]> = {};
  const activeAchievementSummary: LiveChronicleDerived['activeAchievementSummary'] = [];

  for (const spec of ACHIEVEMENT_SPECS) {
    const entries = normalizedSessions
      .map((s) => {
        const m = getComparableMetric(s, spec.key);
        return m ? { id: s.id, value: m.value, precision: m.precision } : null;
      })
      .filter((e): e is { id: string; value: number; precision: LiveMetricPrecision } => e !== null);

    if (entries.length < MIN_COMPARABLE_FOR_RANKING || entries.every((e) => e.value <= 0)) {
      continue;
    }

    const evalResult = evaluateWinnerUncertainty(entries);
    const displayValue = formatMetricShort(
      spec.key,
      evalResult.topValue,
      evalResult.uncertainDueToApproximate ? 'approximate' : entries.find((e) => e.id === evalResult.winnerIds[0])?.precision ?? 'exact'
    );

    activeAchievementSummary.push({
      id: spec.id,
      label: spec.label,
      sessionIds: evalResult.winnerIds,
      value: evalResult.topValue,
      displayValue,
      isTied: evalResult.isTied,
      uncertainDueToApproximate: evalResult.uncertainDueToApproximate,
    });

    for (const id of evalResult.winnerIds) {
      if (!achievementsBySessionId[id]) achievementsBySessionId[id] = [];
      const entry = entries.find((e) => e.id === id)!;
      achievementsBySessionId[id].push({
        id: spec.id,
        label: spec.label,
        metricLabel: spec.metricLabel,
        value: evalResult.topValue,
        precision: entry.precision,
        displayValue: formatMetricShort(spec.key, evalResult.topValue, entry.precision),
        isTied: evalResult.isTied,
        tiedCount: evalResult.winnerIds.length,
        uncertainDueToApproximate: evalResult.uncertainDueToApproximate,
        comparableCount: entries.length,
      });
    }
  }

  // Enrich every completed session with labels, tier, achievements & coverage.
  const completedSessions: LiveEnrichedSession[] = normalizedSessions.map((session, idx) => {
    const monthBucket = session.broadcastDateIso ? session.broadcastDateIso.slice(0, 7) : 'undated';
    const monthLabel = formatMonthBucketLabel(monthBucket, false);
    const dateLabel = formatDateId(session.broadcastDateIso, false);
    const shortDateLabel = session.broadcastDateIso
      ? formatDateId(session.broadcastDateIso, true)
      : `Sesi ${idx + 1}`;

    let sameDateIndex = 1;
    let sameDateCount = 1;
    if (session.broadcastDateIso) {
      sameDateCount = dateTotals.get(session.broadcastDateIso) || 1;
      sameDateIndex = (dateSeen.get(session.broadcastDateIso) || 0) + 1;
      dateSeen.set(session.broadcastDateIso, sameDateIndex);
    }

    const displayLabel =
      sameDateCount > 1
        ? session.startTimeLocal
          ? `${shortDateLabel} · ${session.startTimeLocal}`
          : `${shortDateLabel} · #${sameDateIndex}`
        : shortDateLabel;

    const comparableVal = getComparableMetric(session, rankingMetric);
    let tier: LivePerformanceTier = 'regular';
    let reason = 'Menunggu minimal 3 sesi tervalidasi untuk pemeringkatan komparatif.';

    if (!comparableVal) {
      reason = 'Nilai tervalidasi belum tersedia (tidak dianggap performa rendah).';
    } else if (!rankingActive) {
      reason = `Baru ${comparableLikesCount}/${MIN_COMPARABLE_FOR_RANKING} sesi sebanding tersedia.`;
    } else if (recordHolderIds.includes(session.id)) {
      tier = 'record_holder';
      reason =
        recordHolderIds.length > 1
          ? `Seri tertinggi (${formatMetricShort(rankingMetric, comparableVal.value, comparableVal.precision)}) dari ${comparableLikesCount} sesi.`
          : `Rekor tertinggi saat ini (${formatMetricShort(rankingMetric, comparableVal.value, comparableVal.precision)}) dari ${comparableLikesCount} sesi.`;
    } else if (highPerformerThreshold !== null && comparableVal.value >= highPerformerThreshold) {
      tier = 'high_performer';
      reason =
        recordUncertain && comparableVal.value === Math.max(...comparableRankingEntries.map((e) => e.value))
          ? 'Peringkat tertinggi melibatkan nilai perkiraan — belum dapat dipastikan sebagai pemenang tunggal.'
          : `Masuk 25% teratas (${formatMetricShort(rankingMetric, comparableVal.value, comparableVal.precision)}) dari ${comparableLikesCount} sesi.`;
    } else {
      reason = `Sesi reguler dalam ${comparableLikesCount} sesi sebanding.`;
    }

    let availableMetricsCount = 0;
    let hasConflict = false;
    let hasApproximate = false;
    for (const k of LIVE_METRIC_KEYS) {
      const m = session.metrics?.[k];
      if (!m) continue;
      if (m.conflict) hasConflict = true;
      if (m.value !== null && !m.conflict) {
        availableMetricsCount += 1;
        if (m.precision === 'approximate') hasApproximate = true;
      }
    }

    const pickPrimaryMetric = (s: LivePresentationSession): { label: string; display: string } | null => {
      const priority: Array<{ key: LiveMetricKey; label: string }> = [
        { key: 'views', label: 'Views' },
        { key: 'unitsSold', label: 'Terjual' },
        { key: 'comments', label: 'Komentar' },
        { key: 'likes', label: 'Likes' },
        { key: 'gmvIdr', label: 'GMV' },
      ];
      for (const p of priority) {
        const m = s.metrics?.[p.key];
        if (m && m.value !== null && !m.conflict) {
          return { label: p.label, display: formatMetricShort(p.key, m.value, m.precision) };
        }
      }
      return null;
    };

    const earned = achievementsBySessionId[session.id] || [];
    const highlightBadge: LiveEnrichedSession['highlightBadge'] =
      earned.some((a) => a.id === 'most_watched' && !a.uncertainDueToApproximate)
        ? 'most_viewed'
        : earned.some((a) => a.id === 'best_selling' && !a.uncertainDueToApproximate)
        ? 'best_selling'
        : earned.some((a) => a.id === 'conversation_starter' && !a.uncertainDueToApproximate)
        ? 'most_comments'
        : earned.some((a) => a.id === 'highest_gmv' && !a.uncertainDueToApproximate)
        ? 'highest_gmv'
        : null;

    return {
      session,
      orderIndex: idx,
      monthBucket,
      monthLabel,
      dateLabel,
      shortDateLabel,
      sameDateIndex,
      sameDateCount,
      displayLabel,
      classification: {
        tier,
        rankingMetric,
        comparable: Boolean(comparableVal),
        comparableCount: comparableLikesCount,
        value: comparableVal?.value ?? null,
        precision: comparableVal?.precision ?? 'unknown',
        isTiedRecord: tier === 'record_holder' && recordHolderIds.length > 1,
        uncertainDueToApproximate:
          recordUncertain &&
          Boolean(
            comparableVal &&
              comparableVal.value >=
                Math.max(...comparableRankingEntries.map((e) => e.value)) * (1 - APPROX_UNCERTAINTY_RATIO)
          ),
        reason,
      },
      achievements: earned,
      availableMetricsCount,
      totalMetricsCount: LIVE_METRIC_KEYS.length,
      hasConflict,
      hasApproximate,
      primaryMetric: pickPrimaryMetric(session),
      highlightBadge,
    };
  });

  const testSessions: LiveEnrichedSession[] = rawTests.map((session, idx) => {
    const monthBucket = session.broadcastDateIso ? session.broadcastDateIso.slice(0, 7) : 'undated';
    const monthLabel = formatMonthBucketLabel(monthBucket, false);
    const dateLabel = formatDateId(session.broadcastDateIso, false);
    const shortDateLabel = session.broadcastDateIso
      ? formatDateId(session.broadcastDateIso, true)
      : `Uji Coba ${idx + 1}`;
    const priority: Array<{ key: LiveMetricKey; label: string }> = [
      { key: 'views', label: 'Views' },
      { key: 'comments', label: 'Komentar' },
      { key: 'likes', label: 'Likes' },
    ];
    let primaryMetric: { label: string; display: string } | null = null;
    for (const p of priority) {
      const m = session.metrics?.[p.key];
      if (m && m.value !== null && !m.conflict) {
        primaryMetric = { label: p.label, display: formatMetricShort(p.key, m.value, m.precision) };
        break;
      }
    }
    return {
      session,
      orderIndex: completedSessions.length + idx,
      monthBucket,
      monthLabel,
      dateLabel,
      shortDateLabel,
      sameDateIndex: 1,
      sameDateCount: 1,
      displayLabel: shortDateLabel,
      classification: {
        tier: 'regular',
        rankingMetric,
        comparable: false,
        comparableCount: comparableLikesCount,
        value: null,
        precision: 'unknown',
        isTiedRecord: false,
        uncertainDueToApproximate: false,
        reason: 'Sesi uji coba — dipisahkan dari total performa dan peringkat resmi.',
      },
      achievements: [],
      availableMetricsCount: LIVE_METRIC_KEYS.filter((k) => {
        const m = session.metrics?.[k];
        return Boolean(m && m.value !== null && !m.conflict);
      }).length,
      totalMetricsCount: LIVE_METRIC_KEYS.length,
      hasConflict: false,
      hasApproximate: false,
      primaryMetric,
      highlightBadge: null,
    };
  });

  // Compute strictly safe additive totals from completed sessions.
  const totalSessions = normalizedSessions.length;
  const validatedSessionCount = normalizedSessions.filter((s) => s.eligibleForTotals).length;

  const metricsByKey = {} as Record<LiveMetricKey, LiveSafeMetricTotal>;
  for (const key of LIVE_METRIC_KEYS) {
    const def = LIVE_METRIC_DEFINITIONS[key];
    const eligibleEntries = normalizedSessions
      .map((s) => getComparableMetric(s, key))
      .filter((e): e is { value: number; precision: LiveMetricPrecision } => e !== null);

    if (NON_ADDITIVE_KEYS.has(key)) {
      metricsByKey[key] = {
        key,
        label: def.label,
        total: null,
        includedSessions: eligibleEntries.length,
        totalSessions,
        approximateIncluded: eligibleEntries.some((e) => e.precision === 'approximate'),
        nonAdditive: true,
        note:
          key === 'peakConcurrentViewers'
            ? 'Tidak dijumlahkan antar sesi (peak bersifat bersamaan per siaran).'
            : 'Tidak dirata-rata tanpa penyebut durasi/penonton yang setara.',
      };
    } else if (eligibleEntries.length === 0) {
      metricsByKey[key] = {
        key,
        label: def.label,
        total: null,
        includedSessions: 0,
        totalSessions,
        approximateIncluded: false,
        nonAdditive: false,
      };
    } else {
      const sum = eligibleEntries.reduce((acc, e) => acc + e.value, 0);
      metricsByKey[key] = {
        key,
        label: def.label,
        total: Math.round(sum * 100) / 100,
        includedSessions: eligibleEntries.length,
        totalSessions,
        approximateIncluded: eligibleEntries.some((e) => e.precision === 'approximate'),
        nonAdditive: false,
        note:
          key === 'views'
            ? 'Total tayangan kumulatif (bukan jumlah penonton unik).'
            : key === 'uniqueViewers'
            ? 'Jumlah akun per sesi — penonton yang kembali dapat terhitung lebih dari sekali.'
            : undefined,
      };
    }
  }

  const durationEntries = normalizedSessions
    .filter((s) => s.eligibleForTotals && typeof s.durationMinutes === 'number' && s.durationMinutes > 0)
    .map((s) => s.durationMinutes!);
  const totalDurationMinutes =
    durationEntries.length > 0 ? durationEntries.reduce((acc, d) => acc + d, 0) : null;

  // Phase summaries (always strictly 3 canonical phases; pending_uts_config tracked separately).
  const phaseSpecs: Array<{
    phase: LivePhaseSummary['phase'];
    label: string;
    tone: LivePhaseSummary['tone'];
  }> = [
    { phase: 'before_uts', label: 'Before UTS', tone: 'blue' },
    { phase: 'uts_milestone', label: 'UTS Milestone', tone: 'wine' },
    { phase: 'after_uts', label: 'After UTS', tone: 'pink' },
  ];

  const phases: LivePhaseSummary[] = phaseSpecs.map((spec) => {
    const bucket = normalizedSessions.filter((s) => s.phase === spec.phase);
    const likesVals = bucket
      .map((s) => getComparableMetric(s, 'likes'))
      .filter((e): e is { value: number; precision: LiveMetricPrecision } => e !== null);
    const viewsVals = bucket
      .map((s) => getComparableMetric(s, 'views'))
      .filter((e): e is { value: number; precision: LiveMetricPrecision } => e !== null);
    const ordersVals = bucket
      .map((s) => getComparableMetric(s, 'orders'))
      .filter((e): e is { value: number; precision: LiveMetricPrecision } => e !== null);
    const durVals = bucket
      .filter((s) => s.eligibleForTotals && typeof s.durationMinutes === 'number' && s.durationMinutes > 0)
      .map((s) => s.durationMinutes!);

    return {
      phase: spec.phase,
      label: spec.label,
      tone: spec.tone,
      sessionCount: bucket.length,
      eligibleLikesSessions: likesVals.length,
      likes: likesVals.length > 0 ? likesVals.reduce((acc, e) => acc + e.value, 0) : null,
      likesApproximate: likesVals.some((e) => e.precision === 'approximate'),
      views: viewsVals.length > 0 ? viewsVals.reduce((acc, e) => acc + e.value, 0) : null,
      orders: ordersVals.length > 0 ? ordersVals.reduce((acc, e) => acc + e.value, 0) : null,
      durationMinutes: durVals.length > 0 ? durVals.reduce((acc, d) => acc + d, 0) : null,
      durationSessions: durVals.length,
    };
  });

  const pendingUtsConfigCount = normalizedSessions.filter(
    (s) => s.phase === 'pending_uts_config'
  ).length;

  // Never sum or average audience demographics across multiple sessions.
  const demoSessions = normalizedSessions.filter(
    (s) =>
      s.demographics &&
      (s.demographics.malePercent !== null || s.demographics.femalePercent !== null)
  );
  const cumulativeDemographicsAllowed = normalizedSessions.length === 1 && demoSessions.length === 1;
  const singleSessionDemographics = cumulativeDemographicsAllowed ? demoSessions[0].demographics : null;

  // Build chronological month bucket ranges for adaptive navigation / signs.
  const monthBuckets: LiveChronicleDerived['monthBuckets'] = [];
  for (let i = 0; i < completedSessions.length; i++) {
    const cs = completedSessions[i];
    const last = monthBuckets[monthBuckets.length - 1];
    if (last && last.bucket === cs.monthBucket) {
      last.count += 1;
      last.endIndex = i;
    } else {
      monthBuckets.push({
        bucket: cs.monthBucket,
        label: cs.monthLabel,
        count: 1,
        startIndex: i,
        endIndex: i,
      });
    }
  }

  const datedBuckets = monthBuckets.filter((b) => b.bucket !== 'undated');
  const periodLabel =
    datedBuckets.length === 0
      ? 'Satu Semester Praktikum'
      : datedBuckets.length === 1
      ? formatMonthBucketLabel(datedBuckets[0].bucket, true)
      : `${formatMonthBucketLabel(datedBuckets[0].bucket, true)} — ${formatMonthBucketLabel(
          datedBuckets[datedBuckets.length - 1].bucket,
          true
        )}`;

  return {
    completedSessions,
    testSessions,
    excludedCount,
    utsSession: completedSessions.find((cs) => cs.session.isOfficialUtsSession) || null,
    rankingMetric,
    comparableLikesCount,
    rankingActive,
    recordHolderIds,
    recordUncertain,
    achievementsBySessionId,
    activeAchievementSummary,
    totals: {
      sessionCount: totalSessions,
      validatedSessionCount,
      totalDurationMinutes,
      durationSessions: durationEntries.length,
      likes: metricsByKey.likes,
      views: metricsByKey.views,
      comments: metricsByKey.comments,
      shares: metricsByKey.shares,
      newFollowers: metricsByKey.newFollowers,
      diamonds: metricsByKey.diamonds,
      liveImpressions: metricsByKey.liveImpressions,
      productClicks: metricsByKey.productClicks,
      orders: metricsByKey.orders,
      unitsSold: metricsByKey.unitsSold,
      gmvIdr: metricsByKey.gmvIdr,
      peakConcurrentViewers: metricsByKey.peakConcurrentViewers,
      avgWatchSeconds: metricsByKey.avgWatchSeconds,
      uniqueViewers: metricsByKey.uniqueViewers,
      metricsByKey,
    },
    phases,
    pendingUtsConfigCount,
    cumulativeDemographicsAllowed,
    singleSessionDemographics,
    hasAnyVerifiedLikes: metricsByKey.likes.total !== null && metricsByKey.likes.includedSessions > 0,
    periodLabel,
    monthBuckets,
  };
}

/* ============================================================================
 * Adaptive Continuous Serpentine Road Layout Engine (1 to 30+ Sessions)
 * ============================================================================ */

export type LiveJourneyLayoutTier = 'spacious' | 'serpentine-2' | 'serpentine-3' | 'month-sections';

export interface JourneyPoint {
  x: number;
  y: number;
}

export interface JourneyCheckpointPlacement {
  sessionId: string;
  orderIndex: number;
  leftPct: number;
  topPct: number;
  x: number;
  y: number;
  tiltDeg: number;
  rowIndex: number;
  labelPlacement: 'above' | 'below';
  compact: boolean;
}

export interface JourneyMonthMarker {
  bucket: string;
  label: string;
  leftPct: number;
  topPct: number;
}

export interface AdaptiveJourneyLayout {
  tier: LiveJourneyLayoutTier;
  viewBoxWidth: number;
  viewBoxHeight: number;
  pavedPathD: string;
  futurePathD: string;
  futureLabelPos: { leftPct: number; topPct: number };
  checkpoints: JourneyCheckpointPlacement[];
  monthMarkers: JourneyMonthMarker[];
  compactMode: boolean;
  rowCount: number;
}

const SCRAPBOOK_TILTS_DEG = [-3.2, 2.4, -1.8, 3.0, -2.6, 1.9, -2.1];

export function selectJourneyTier(sessionCount: number): LiveJourneyLayoutTier {
  if (sessionCount <= 7) return 'spacious';
  if (sessionCount <= 14) return 'serpentine-2';
  if (sessionCount <= 21) return 'serpentine-3';
  return 'month-sections';
}

function buildSmoothCurvePath(points: JourneyPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const d: string[] = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    );
  }
  return d.join(' ');
}

function samplePolylineEvenly(points: JourneyPoint[], count: number): JourneyPoint[] {
  if (count <= 0) return [];
  if (points.length === 0) return [];
  if (count === 1) {
    const mid = points[Math.floor(points.length / 2)];
    return [mid];
  }
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    cumLen.push(total);
  }
  if (total === 0) return Array.from({ length: count }, () => points[0]);

  const result: JourneyPoint[] = [];
  for (let idx = 0; idx < count; idx++) {
    const target = (idx / (count - 1)) * total;
    let seg = 1;
    while (seg < cumLen.length - 1 && cumLen[seg] < target) seg++;
    const prevLen = cumLen[seg - 1];
    const segLen = Math.max(0.0001, cumLen[seg] - prevLen);
    const ratio = (target - prevLen) / segLen;
    result.push({
      x: points[seg - 1].x + (points[seg].x - points[seg - 1].x) * ratio,
      y: points[seg - 1].y + (points[seg].y - points[seg - 1].y) * ratio,
    });
  }
  return result;
}

/**
 * Generates a continuous multi-row serpentine road inside a 1200×520 (or taller for 3+ rows)
 * coordinate space so 1 through 30+ sessions remain cleanly spaced and collision-free.
 */
export function computeAdaptiveJourneyLayout(
  sessions: LiveEnrichedSession[],
  options?: { forcedTier?: LiveJourneyLayoutTier }
): AdaptiveJourneyLayout {
  const count = sessions.length;
  const tier = options?.forcedTier ?? selectJourneyTier(count);
  const viewBoxWidth = 1200;
  const viewBoxHeight = tier === 'month-sections' ? 560 : tier === 'serpentine-3' ? 540 : 500;

  // Determine serpentine row count dynamically
  const rowCount =
    tier === 'spacious'
      ? 1
      : tier === 'serpentine-2'
      ? 2
      : tier === 'serpentine-3'
      ? 3
      : Math.max(3, Math.min(5, Math.ceil(count / 8)));

  const compactMode = count >= 15 || tier === 'serpentine-3' || tier === 'month-sections';

  // Empty state: show scenic winding dotted road leading into January horizon
  if (count === 0) {
    const futurePts: JourneyPoint[] = [
      { x: 110, y: 345 },
      { x: 360, y: 265 },
      { x: 640, y: 325 },
      { x: 920, y: 225 },
      { x: 1110, y: 200 },
    ];
    return {
      tier: 'spacious',
      viewBoxWidth,
      viewBoxHeight,
      pavedPathD: '',
      futurePathD: buildSmoothCurvePath(futurePts),
      futureLabelPos: { leftPct: 86, topPct: 33 },
      checkpoints: [],
      monthMarkers: [
        { bucket: '2026-11', label: 'Nov 2026', leftPct: 16, topPct: 92 },
        { bucket: '2026-12', label: 'Des 2026', leftPct: 50, topPct: 92 },
        { bucket: '2027-01', label: 'Jan 2027', leftPct: 84, topPct: 92 },
      ],
      compactMode: false,
      rowCount: 1,
    };
  }

  // Build continuous serpentine skeleton points
  const marginX = rowCount === 1 ? 100 : compactMode ? 90 : 112;
  const usableW = viewBoxWidth - marginX * 2;
  const topY = rowCount === 1 ? 285 : rowCount === 2 ? 185 : compactMode ? 128 : 138;
  const bottomY = rowCount === 1 ? 285 : rowCount === 2 ? 360 : viewBoxHeight - 102;
  const rowStep = rowCount > 1 ? (bottomY - topY) / (rowCount - 1) : 0;

  const skeleton: JourneyPoint[] = [];
  if (rowCount === 1) {
    // Graceful scenic wave across the pastel valley
    const waveSamples = 18;
    for (let i = 0; i <= waveSamples; i++) {
      const t = i / waveSamples;
      const x = marginX + t * (usableW * 0.78);
      const y = 300 - Math.sin(t * Math.PI * 2.15) * 44 - t * 28;
      skeleton.push({ x, y });
    }
  } else {
    for (let r = 0; r < rowCount; r++) {
      const baseY = topY + r * rowStep;
      const leftToRight = r % 2 === 0;
      const segs = 10;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const x = leftToRight ? marginX + t * usableW : marginX + (1 - t) * usableW;
        const waveAmp = rowCount >= 4 ? 10 : 16;
        const y = baseY + Math.sin(t * Math.PI * 2) * waveAmp;
        skeleton.push({ x, y });
      }
      // Smooth rounded hairpin turn connecting row r -> row r+1
      if (r < rowCount - 1) {
        const nextY = topY + (r + 1) * rowStep;
        const midY = (baseY + nextY) / 2;
        const turnX = leftToRight ? marginX + usableW + 38 : marginX - 38;
        skeleton.push({ x: turnX, y: baseY + (midY - baseY) * 0.45 });
        skeleton.push({ x: turnX, y: nextY - (nextY - midY) * 0.45 });
      }
    }
  }

  // Reserve a short future tail at the end of the route
  const activeSkeletonEnd =
    rowCount === 1 ? skeleton.length : Math.max(2, skeleton.length - 1);
  const pavedSkeleton = skeleton.slice(0, activeSkeletonEnd);

  // Place checkpoints strictly chronologically and evenly along the paved serpentine skeleton
  let sampledPts: JourneyPoint[];
  if (count === 1) {
    sampledPts = [{ x: marginX + usableW * 0.24, y: 292 }];
  } else {
    sampledPts = samplePolylineEvenly(pavedSkeleton, count);
  }

  // Determine which row each checkpoint belongs to for alternating label placement
  const checkpoints: JourneyCheckpointPlacement[] = sampledPts.map((pt, idx) => {
    const rowIndex =
      rowCount === 1 ? 0 : Math.min(rowCount - 1, Math.max(0, Math.round((pt.y - topY) / (rowStep || 1))));
    const labelPlacement: 'above' | 'below' =
      rowCount === 1 ? (idx % 2 === 0 ? 'above' : 'below') : idx % 2 === 0 ? 'above' : 'below';
    return {
      sessionId: sessions[idx].session.id,
      orderIndex: sessions[idx].orderIndex,
      x: pt.x,
      y: pt.y,
      leftPct: (pt.x / viewBoxWidth) * 100,
      topPct: (pt.y / viewBoxHeight) * 100,
      tiltDeg: compactMode ? 0 : SCRAPBOOK_TILTS_DEG[idx % SCRAPBOOK_TILTS_DEG.length],
      rowIndex,
      labelPlacement,
      compact: compactMode,
    };
  });

  // Paved solid road connects checkpoint 0 -> last completed checkpoint
  const pavedPts = count === 1 ? [{ x: marginX - 18, y: sampledPts[0].y + 12 }, sampledPts[0]] : sampledPts;
  const pavedPathD = buildSmoothCurvePath(pavedPts);

  // Future dotted road extends gracefully from the last completed checkpoint toward the next horizon
  const lastPt = sampledPts[sampledPts.length - 1];
  const lastRowIsLtr = (rowCount - 1) % 2 === 0;
  let futurePts: JourneyPoint[];
  if (rowCount === 1) {
    futurePts = [
      lastPt,
      { x: Math.min(1040, lastPt.x + 115), y: lastPt.y - 16 },
      { x: Math.min(1135, lastPt.x + 225), y: Math.max(150, lastPt.y - 46) },
    ];
  } else if (lastRowIsLtr) {
    const targetX = Math.min(1145, lastPt.x + 110);
    futurePts = [
      lastPt,
      { x: (lastPt.x + targetX) / 2, y: lastPt.y - 8 },
      { x: targetX, y: Math.max(66, lastPt.y - 22) },
    ];
  } else {
    const targetX = Math.max(60, lastPt.x - 110);
    futurePts = [
      lastPt,
      { x: (lastPt.x + targetX) / 2, y: lastPt.y - 8 },
      { x: targetX, y: Math.max(66, lastPt.y - 22) },
    ];
  }
  const endFuture = futurePts[futurePts.length - 1];

  // Position month markers dynamically from actual verified session months (never hardcoded Nov–Jan when Oct exists!)
  const seenMonths = new Set<string>();
  const monthMarkers: JourneyMonthMarker[] = [];
  if (rowCount === 1) {
    const distinctMonths = Array.from(
      new Set(sessions.map((s) => s.monthBucket).filter((b) => b !== 'undated'))
    ).sort();
    if (distinctMonths.length > 0) {
      distinctMonths.forEach((b, idx) => {
        const leftPct =
          distinctMonths.length === 1
            ? 50
            : 16 + (idx / (distinctMonths.length - 1)) * 68;
        monthMarkers.push({
          bucket: b,
          label: formatMonthBucketLabel(b, false),
          leftPct,
          topPct: 92,
        });
      });
    } else {
      monthMarkers.push({ bucket: 'pending', label: 'Menunggu sesi terverifikasi', leftPct: 50, topPct: 92 });
    }
  } else {
    for (let i = 0; i < sessions.length; i++) {
      const b = sessions[i].monthBucket;
      if (b === 'undated' || seenMonths.has(b)) continue;
      seenMonths.add(b);
      monthMarkers.push({
        bucket: b,
        label: sessions[i].monthLabel,
        leftPct: Math.min(92, Math.max(8, checkpoints[i].leftPct)),
        topPct: Math.max(6, Math.min(94, checkpoints[i].topPct - (compactMode ? 12 : 20))),
      });
    }
  }

  return {
    tier,
    viewBoxWidth,
    viewBoxHeight,
    pavedPathD,
    futurePathD: buildSmoothCurvePath(futurePts),
    futureLabelPos: {
      leftPct: Math.max(10, Math.min(90, (endFuture.x / viewBoxWidth) * 100)),
      topPct: Math.max(8, Math.min(92, (endFuture.y / viewBoxHeight) * 100 + 6)),
    },
    checkpoints,
    monthMarkers,
    compactMode,
    rowCount,
  };
}
