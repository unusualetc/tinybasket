/**
 * Centralized SobatBunda TikTok LIVE Chronicle dataset & aggregation helpers.
 *
 * INTEGRITY POLICY:
 * - Never fabricate session dates, screenshots, views, peak viewers, watch time,
 *   comments, clicks, orders, or GMV.
 * - Unknown / unexported per-session fields remain `null` and render honestly as
 *   incomplete-data states until real TikTok LIVE Center exports are added.
 */

export type LivePhaseId = 'pre_uts' | 'uts' | 'post_uts';
export type LiveSessionStatus = 'completed' | 'upcoming';
export type LiveMonthBucket = '2026-11' | '2026-12' | '2027-01';

export interface LiveSessionMetrics {
  views: number | null;
  peakViewers: number | null;
  likes: number | null;
  comments: number | null;
  avgWatchSeconds: number | null;
  productClicks: number | null;
  orders: number | null;
}

export interface LiveSessionRecord {
  id: string;
  code: string;
  phase: LivePhaseId;
  status: LiveSessionStatus;
  title: string;
  shortLabel: string;
  dateIso: string | null;
  dateLabel: string;
  monthBucket: LiveMonthBucket;
  durationMinutes: number | null;
  account: string;
  thumbnailPath: string;
  liveCenterScreenshotPath: string;
  isUtsMilestone?: boolean;
  sessionCountInEntry: number;
  metrics: LiveSessionMetrics;
  summary: string;
  highlights: string[];
  evidenceNote: string;
}

export const LIVE_ACCOUNT_HANDLE = '@sobatbunda.ofc';

/**
 * Verified pre-existing aggregate team recap from portfolioData.ts (TIKTOK_LIVE_RECAP).
 * Kept strictly separated from per-session Live Center exports and Seller Center GMV.
 */
export const VERIFIED_LIVE_RECAP = {
  period: '27 Sep – 25 Nov 2026',
  totalLikes: 30828,
  sessions: 8,
  maleAccountPercent: 69,
  sourceLabel: 'Rekap tim (bukan ekspor Live Center / Seller Center)',
  disclaimer:
    'Data rekap tim periode 27 September–25 November 2026 merupakan metrik engagement (interaksi), bukan angka penjualan, GMV, atau konversi pembelian.',
} as const;

export const LIVE_PHASE_META: Record<
  LivePhaseId,
  { id: LivePhaseId; label: string; shortLabel: string; rangeLabel: string; tone: 'blue' | 'wine' | 'pink' }
> = {
  pre_uts: {
    id: 'pre_uts',
    label: 'Before UTS',
    shortLabel: 'Sebelum UTS',
    rangeLabel: 'Sep – Nov 2026',
    tone: 'blue',
  },
  uts: {
    id: 'uts',
    label: 'UTS Milestone',
    shortLabel: 'Sesi UTS',
    rangeLabel: 'Nov 2026',
    tone: 'wine',
  },
  post_uts: {
    id: 'post_uts',
    label: 'After UTS',
    shortLabel: 'Setelah UTS',
    rangeLabel: 'Des 2026 – Jan 2027',
    tone: 'pink',
  },
};

export const LIVE_MONTH_MARKS: Array<{ bucket: LiveMonthBucket; label: string; t: number }> = [
  { bucket: '2026-11', label: 'Nov 2026', t: 0.14 },
  { bucket: '2026-12', label: 'Des 2026', t: 0.56 },
  { bucket: '2027-01', label: 'Jan 2027', t: 0.88 },
];

/**
 * Single source of truth for Slide 13 (UTS), Slide 14 (Road-Trip Journey),
 * and Slide 15 (Cumulative Impact). Add or update entries with real exports here
 * and all three slides plus the LIVE Performance Passport update automatically.
 */
export const LIVE_SESSIONS: LiveSessionRecord[] = [
  {
    id: 'pre-uts-series',
    code: 'PRE',
    phase: 'pre_uts',
    status: 'completed',
    title: 'Rangkaian Sesi Pra-UTS',
    shortLabel: 'Pra-UTS',
    dateIso: null,
    dateLabel: 'Sep – Nov 2026',
    monthBucket: '2026-11',
    durationMinutes: null,
    account: LIVE_ACCOUNT_HANDLE,
    thumbnailPath: '/images/live/pre-uts-thumb.webp',
    liveCenterScreenshotPath: '/images/live/pre-uts-live-center.webp',
    sessionCountInEntry: 7,
    metrics: {
      views: null,
      peakViewers: null,
      likes: null,
      comments: null,
      avgWatchSeconds: null,
      productClicks: null,
      orders: null,
    },
    summary:
      'Tujuh sesi pemanasan dan pembiasaan siaran sebelum praktikum resmi UTS untuk menguji alur demo tekstur, jam tayang, dan respons komentar Bunda.',
    highlights: [
      'Bagian dari total rekap tim 8 sesi (27 Sep – 25 Nov 2026).',
      'Rincian per sesi menunggu ekspor resmi TikTok LIVE Center.',
    ],
    evidenceNote: 'Unggah dokumentasi asli & screenshot Live Center untuk menampilkan angka per sesi.',
  },
  {
    id: 'uts-official',
    code: 'UTS',
    phase: 'uts',
    status: 'completed',
    title: 'Official UTS LIVE — Demo Tekstur 60 Menit',
    shortLabel: 'UTS LIVE',
    dateIso: null,
    dateLabel: 'Nov 2026',
    monthBucket: '2026-11',
    durationMinutes: 60,
    account: LIVE_ACCOUNT_HANDLE,
    thumbnailPath: '/images/live/uts-thumb.webp',
    liveCenterScreenshotPath: '/images/live/uts-live-center.webp',
    isUtsMilestone: true,
    sessionCountInEntry: 1,
    metrics: {
      views: null,
      peakViewers: null,
      likes: null,
      comments: null,
      avgWatchSeconds: null,
      productClicks: null,
      orders: null,
    },
    summary:
      'Sesi praktikum resmi UTS berdurasi 60 menit di @sobatbunda.ofc dengan demo tekstur Abon (6M+) dan Kremesan (8M+) secara langsung serta tanya jawab spontan tanpa skrip kaku.',
    highlights: [
      'Demo tekstur langsung menggunakan mangkuk & sendok bayi.',
      'Q&A spontan seputar usia bayi, GTM, alergi ikan, dan perbandingan rasa.',
      'Tercakup dalam rekap tim 8 sesi / 30.828 likes.',
    ],
    evidenceNote:
      'Screenshot TikTok LIVE Center resmi UTS belum diunggah. Metrik per sesi ditampilkan segera setelah file dilampirkan.',
  },
  {
    id: 'post-uts-01',
    code: 'P-01',
    phase: 'post_uts',
    status: 'upcoming',
    title: 'Sesi Pasca-UTS #1 — Jadwal Evaluasi',
    shortLabel: 'Des #1',
    dateIso: null,
    dateLabel: 'Des 2026 (TBD)',
    monthBucket: '2026-12',
    durationMinutes: null,
    account: LIVE_ACCOUNT_HANDLE,
    thumbnailPath: '/images/live/post-uts-01-thumb.webp',
    liveCenterScreenshotPath: '/images/live/post-uts-01-live-center.webp',
    sessionCountInEntry: 1,
    metrics: {
      views: null,
      peakViewers: null,
      likes: null,
      comments: null,
      avgWatchSeconds: null,
      productClicks: null,
      orders: null,
    },
    summary:
      'Checkpoint lanjutan setelah UTS untuk menguji alur penjelasan produk dan tautan keranjang yang lebih jelas berdasarkan refleksi sesi sebelumnya.',
    highlights: [
      'Sesi belum terlaksana / menunggu konfirmasi tanggal & ekspor bukti.',
      'Akan otomatis aktif saat status diubah ke completed.',
    ],
    evidenceNote: 'Sesi ini berada di jalur masa depan (dotted route) hingga dokumentasi resmi tersedia.',
  },
  {
    id: 'post-uts-02',
    code: 'P-02',
    phase: 'post_uts',
    status: 'upcoming',
    title: 'Sesi Pasca-UTS #2 — Fokus Bundling & Q&A',
    shortLabel: 'Des #2',
    dateIso: null,
    dateLabel: 'Des 2026 (TBD)',
    monthBucket: '2026-12',
    durationMinutes: null,
    account: LIVE_ACCOUNT_HANDLE,
    thumbnailPath: '/images/live/post-uts-02-thumb.webp',
    liveCenterScreenshotPath: '/images/live/post-uts-02-live-center.webp',
    sessionCountInEntry: 1,
    metrics: {
      views: null,
      peakViewers: null,
      likes: null,
      comments: null,
      avgWatchSeconds: null,
      productClicks: null,
      orders: null,
    },
    summary:
      'Rencana siaran lanjutan Desember 2026 untuk mengangkat pertanyaan alergi dan tekstur yang paling sering muncul ke dalam alur penjelasan paket.',
    highlights: [
      'Tanggal tayang pasti menunggu jadwal tim.',
      'Belum memiliki data tontonan maupun screenshot Live Center.',
    ],
    evidenceNote: 'Menunggu pelaksanaan & lampiran screenshot TikTok LIVE Center.',
  },
  {
    id: 'post-uts-03',
    code: 'P-03',
    phase: 'post_uts',
    status: 'upcoming',
    title: 'Sesi Pasca-UTS #3 — Penutup Semester',
    shortLabel: 'Jan #1',
    dateIso: null,
    dateLabel: 'Jan 2027 (TBD)',
    monthBucket: '2027-01',
    durationMinutes: null,
    account: LIVE_ACCOUNT_HANDLE,
    thumbnailPath: '/images/live/post-uts-03-thumb.webp',
    liveCenterScreenshotPath: '/images/live/post-uts-03-live-center.webp',
    sessionCountInEntry: 1,
    metrics: {
      views: null,
      peakViewers: null,
      likes: null,
      comments: null,
      avgWatchSeconds: null,
      productClicks: null,
      orders: null,
    },
    summary:
      'Rencana checkpoint Januari 2027 untuk menutup rangkaian pembelajaran siaran langsung SobatBunda sebelum evaluasi akhir semester.',
    highlights: [
      'Tanggal tayang pasti menunggu jadwal tim.',
      'Data performa diisi hanya setelah ekspor resmi diterima.',
    ],
    evidenceNote: 'Menunggu pelaksanaan & lampiran screenshot TikTok LIVE Center.',
  },
];

export interface PhaseAggregateSummary {
  phase: LivePhaseId;
  completedEntries: number;
  upcomingEntries: number;
  completedSessionCount: number;
  verifiedLikes: number | null;
  verifiedViews: number | null;
  verifiedComments: number | null;
  hasIndividualLikes: boolean;
}

export interface LiveChronicleAggregate {
  completedEntries: LiveSessionRecord[];
  upcomingEntries: LiveSessionRecord[];
  utsSession: LiveSessionRecord;
  completedSessionCount: number;
  upcomingSessionCount: number;
  phases: Record<LivePhaseId, PhaseAggregateSummary>;
  cumulativeLikes: number;
  cumulativeLikesSource: 'session_sum' | 'recap_total';
  hasCompletePerSessionLikes: boolean;
  recapFallback: typeof VERIFIED_LIVE_RECAP;
}

function sumNullable(values: Array<number | null>): number | null {
  const present = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (present.length === 0) return null;
  return present.reduce((acc, n) => acc + n, 0);
}

/**
 * Pure aggregation helper shared by Slides 13, 14, and 15.
 * Never fabricates missing per-session numbers: when individual session likes
 * are all missing, cumulativeLikes gracefully falls back to the verified
 * team recap total (30,828) explicitly flagged as `recap_total`.
 */
export function aggregateLiveChronicle(
  sessions: LiveSessionRecord[] = LIVE_SESSIONS
): LiveChronicleAggregate {
  const completedEntries = sessions.filter((s) => s.status === 'completed');
  const upcomingEntries = sessions.filter((s) => s.status === 'upcoming');
  const utsSession =
    sessions.find((s) => s.isUtsMilestone || s.phase === 'uts') || sessions[0];

  const buildPhase = (phase: LivePhaseId): PhaseAggregateSummary => {
    const bucket = sessions.filter((s) => s.phase === phase);
    const done = bucket.filter((s) => s.status === 'completed');
    const upcoming = bucket.filter((s) => s.status === 'upcoming');
    const likesSum = sumNullable(done.map((s) => s.metrics.likes));
    return {
      phase,
      completedEntries: done.length,
      upcomingEntries: upcoming.length,
      completedSessionCount: done.reduce((acc, s) => acc + s.sessionCountInEntry, 0),
      verifiedLikes: likesSum,
      verifiedViews: sumNullable(done.map((s) => s.metrics.views)),
      verifiedComments: sumNullable(done.map((s) => s.metrics.comments)),
      hasIndividualLikes: likesSum !== null,
    };
  };

  const phases: Record<LivePhaseId, PhaseAggregateSummary> = {
    pre_uts: buildPhase('pre_uts'),
    uts: buildPhase('uts'),
    post_uts: buildPhase('post_uts'),
  };

  const completedSessionCount = completedEntries.reduce(
    (acc, s) => acc + s.sessionCountInEntry,
    0
  );
  const upcomingSessionCount = upcomingEntries.reduce(
    (acc, s) => acc + s.sessionCountInEntry,
    0
  );

  const sessionLikesSum = sumNullable(completedEntries.map((s) => s.metrics.likes));
  const hasCompletePerSessionLikes =
    completedEntries.length > 0 &&
    completedEntries.every((s) => typeof s.metrics.likes === 'number');

  return {
    completedEntries,
    upcomingEntries,
    utsSession,
    completedSessionCount:
      completedSessionCount > 0 ? completedSessionCount : VERIFIED_LIVE_RECAP.sessions,
    upcomingSessionCount,
    phases,
    cumulativeLikes:
      hasCompletePerSessionLikes && sessionLikesSum !== null
        ? sessionLikesSum
        : Math.max(VERIFIED_LIVE_RECAP.totalLikes, sessionLikesSum ?? 0),
    cumulativeLikesSource:
      hasCompletePerSessionLikes && sessionLikesSum !== null ? 'session_sum' : 'recap_total',
    hasCompletePerSessionLikes,
    recapFallback: VERIFIED_LIVE_RECAP,
  };
}

export function formatLiveMetric(value: number | null | undefined, emptyLabel = 'Menunggu ekspor'): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return emptyLabel;
  return Math.round(value).toLocaleString('id-ID');
}

export function formatWatchDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return 'Menunggu ekspor';
  }
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}d` : `${s} dtk`;
}
