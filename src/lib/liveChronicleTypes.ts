/**
 * Shared types, metric definitions, and constants for SobatBunda LIVE Chronicle
 * automated evidence processing, storage, admin management, and Batch 02
 * read-only presentation consumption.
 */

export const LIVE_ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export type LiveAllowedMimeType = (typeof LIVE_ALLOWED_MIME_TYPES)[number];

export const LIVE_UPLOAD_LIMITS = {
  maxFileBytes: 8 * 1024 * 1024, // 8 MB per screenshot
  maxFilesPerBatch: 12,
  maxWidthPx: 12000,
  maxHeightPx: 12000,
  minDimensionPx: 64,
  maxPixels: 60_000_000,
  rateLimitWindowMs: 60_000,
  rateLimitMaxUploads: 30,
} as const;

export type LiveProcessingStage =
  | 'uploading'
  | 'extracting'
  | 'identifying'
  | 'validating'
  | 'saving'
  | 'completed'
  | 'duplicate_skipped'
  | 'needs_attention'
  | 'failed';

export type LiveDataQualityStatus =
  | 'automatically_processed'
  | 'incomplete_evidence'
  | 'conflicting_evidence'
  | 'needs_attention'
  | 'manually_confirmed';

export type LivePhaseClassification =
  | 'before_uts'
  | 'uts_milestone'
  | 'after_uts'
  | 'pending_uts_config';

export type LiveEvidenceType =
  | 'live_streams_history'
  | 'live_analysis_overview'
  | 'key_metrics_viewership'
  | 'key_metrics_engagement'
  | 'key_metrics_diamonds'
  | 'live_center_screenshot'
  | 'live_analytics_commerce'
  | 'audience_demographics'
  | 'broadcast_photo'
  | 'redacted_copy'
  | 'unknown';

export type LiveSessionCategory = 'official' | 'test';

export type LiveEvidenceVisibility = 'private' | 'public_safe';

export type LiveMetricKey =
  | 'views'
  | 'uniqueViewers'
  | 'likes'
  | 'comments'
  | 'shares'
  | 'peakConcurrentViewers'
  | 'avgWatchSeconds'
  | 'newFollowers'
  | 'liveImpressions'
  | 'liveGifts'
  | 'diamonds'
  | 'productImpressions'
  | 'productClicks'
  | 'orders'
  | 'unitsSold'
  | 'gmvIdr';

export type LiveDateSource =
  | 'report_explicit'
  | 'filename'
  | 'exif_metadata'
  | 'manual'
  | 'missing';

export type LiveDateConfidence =
  | 'high'
  | 'provisional'
  | 'confirmed'
  | 'missing';

export type LiveRankingMetricKey =
  | 'views'
  | 'uniqueViewers'
  | 'likes'
  | 'comments'
  | 'peakConcurrentViewers'
  | 'avgWatchSeconds'
  | 'productClicks'
  | 'orders'
  | 'gmvIdr';

export type LiveMetricPrecision = 'exact' | 'approximate' | 'unknown';

export interface LiveMetricDefinition {
  key: LiveMetricKey;
  label: string;
  shortLabel: string;
  unit: 'count' | 'seconds' | 'idr';
  category: 'engagement' | 'audience' | 'commerce';
  definition: string;
}

export const LIVE_METRIC_DEFINITIONS: Record<LiveMetricKey, LiveMetricDefinition> = {
  views: {
    key: 'views',
    label: 'Total Views',
    shortLabel: 'Views',
    unit: 'count',
    category: 'engagement',
    definition: 'Jumlah total tayangan siaran (satu penonton dapat dihitung lebih dari sekali).',
  },
  uniqueViewers: {
    key: 'uniqueViewers',
    label: 'Unique Viewers',
    shortLabel: 'Unique',
    unit: 'count',
    category: 'audience',
    definition: 'Jumlah akun unik yang menonton siaran (tidak boleh melebihi Total Views).',
  },
  likes: {
    key: 'likes',
    label: 'Likes',
    shortLabel: 'Likes',
    unit: 'count',
    category: 'engagement',
    definition: 'Total ketukan suka/heart yang diterima selama siaran LIVE.',
  },
  comments: {
    key: 'comments',
    label: 'Comments',
    shortLabel: 'Komentar',
    unit: 'count',
    category: 'engagement',
    definition: 'Jumlah total pesan komentar yang dikirim penonton saat siaran.',
  },
  shares: {
    key: 'shares',
    label: 'Shares',
    shortLabel: 'Share',
    unit: 'count',
    category: 'engagement',
    definition: 'Jumlah berapa kali tautan siaran LIVE dibagikan penonton.',
  },
  peakConcurrentViewers: {
    key: 'peakConcurrentViewers',
    label: 'Peak Concurrent Viewers',
    shortLabel: 'Peak',
    unit: 'count',
    category: 'audience',
    definition: 'Jumlah tertinggi penonton yang hadir bersamaan dalam satu waktu.',
  },
  avgWatchSeconds: {
    key: 'avgWatchSeconds',
    label: 'Average Watch Time',
    shortLabel: 'Avg Watch',
    unit: 'seconds',
    category: 'engagement',
    definition: 'Rata-rata durasi menonton per penonton dalam detik.',
  },
  newFollowers: {
    key: 'newFollowers',
    label: 'New Followers',
    shortLabel: 'Follower+',
    unit: 'count',
    category: 'audience',
    definition: 'Pengikut baru akun yang diperoleh dari sesi siaran LIVE ini.',
  },
  liveImpressions: {
    key: 'liveImpressions',
    label: 'LIVE Impressions',
    shortLabel: 'Impresi LIVE',
    unit: 'count',
    category: 'audience',
    definition: 'Jumlah tayangan pratinjau siaran LIVE (Impresi LIVE) — berbeda dari Views (Tayangan) dan Product Impressions.',
  },
  liveGifts: {
    key: 'liveGifts',
    label: 'LIVE Gifts',
    shortLabel: 'LIVE Gifts',
    unit: 'count',
    category: 'engagement',
    definition: 'Jumlah hadiah virtual yang diterima dari Sistem Pemberian Hadiah LIVE (terpisah dari Diamonds).',
  },
  diamonds: {
    key: 'diamonds',
    label: 'Diamonds',
    shortLabel: 'Diamonds',
    unit: 'count',
    category: 'engagement',
    definition: 'Jumlah Diamonds yang tercatat pada laporan TikTok LIVE Analytics / Key metrics — Diamonds (terpisah dari jumlah Gifts).',
  },
  productImpressions: {
    key: 'productImpressions',
    label: 'Product Impressions',
    shortLabel: 'Prod. Imp',
    unit: 'count',
    category: 'commerce',
    definition: 'Jumlah kartu produk yang ditampilkan kepada penonton (bukan klik).',
  },
  productClicks: {
    key: 'productClicks',
    label: 'Product Clicks',
    shortLabel: 'Prod. Click',
    unit: 'count',
    category: 'commerce',
    definition: 'Jumlah klik kartu produk di keranjang (bukan pesanan selesai).',
  },
  orders: {
    key: 'orders',
    label: 'Orders',
    shortLabel: 'Pesanan',
    unit: 'count',
    category: 'commerce',
    definition: 'Jumlah transaksi pesanan yang dibuat selama atau teratribusi ke sesi LIVE.',
  },
  unitsSold: {
    key: 'unitsSold',
    label: 'Units Sold',
    shortLabel: 'Unit Terjual',
    unit: 'count',
    category: 'commerce',
    definition: 'Jumlah total unit produk terjual (satu pesanan dapat berisi >1 unit).',
  },
  gmvIdr: {
    key: 'gmvIdr',
    label: 'GMV (Bruto)',
    shortLabel: 'GMV',
    unit: 'idr',
    category: 'commerce',
    definition: 'Gross Merchandise Value — nilai kotor pesanan sebelum potongan biaya/retur, bukan pendapatan bersih.',
  },
};

export const LIVE_METRIC_KEYS = Object.keys(LIVE_METRIC_DEFINITIONS) as LiveMetricKey[];

export interface ExtractedFieldValue<T> {
  value: T | null;
  rawText: string | null;
  precision: LiveMetricPrecision;
  unit?: string | null;
  sourceEvidenceId?: string | null;
  extractionQuality: 'high' | 'medium' | 'low' | 'missing';
  manuallyEdited?: boolean;
  conflict?: boolean;
  conflictValues?: Array<{ evidenceId: string; rawText: string | null; value: T | null; precision: LiveMetricPrecision }>;
}

export interface LiveAudienceDemographics {
  malePercent: number | null;
  femalePercent: number | null;
  unknownGenderPercent: number | null;
  ageGroups: Array<{ label: string; percent: number | null; rawText: string | null }>;
  topLocations: Array<{ label: string; percent: number | null; rawText: string | null }>;
  rawSummary: string | null;
  sourceEvidenceId: string | null;
}

export interface LiveSessionIdentitySignals {
  broadcastDateIso: ExtractedFieldValue<string>; // YYYY-MM-DD (WIB)
  startTimeLocal: ExtractedFieldValue<string>; // HH:mm
  endTimeLocal: ExtractedFieldValue<string>; // HH:mm
  durationMinutes: ExtractedFieldValue<number>;
  liveTitle: ExtractedFieldValue<string>;
  accountHandle: ExtractedFieldValue<string>;
  platformSessionId: ExtractedFieldValue<string>;
}

export type LiveSessionMetricsMap = Record<LiveMetricKey, ExtractedFieldValue<number>>;

export interface LiveMetricProvenanceEntry {
  evidenceId: string;
  evidenceType: LiveEvidenceType;
  value: number | null;
  rawText: string | null;
  precision: LiveMetricPrecision;
  recordedAtIso: string;
  sourceRank: number;
  selected?: boolean;
}

export interface LiveHistorySessionRow {
  rowIndex: number;
  broadcastDateRaw: string | null;
  broadcastDateIso: string | null;
  partialDateMonthDay: string | null; // e.g. "Oct 29" when year is absent
  startTimeLocal: string | null;
  endTimeLocal: string | null;
  durationRaw: string | null;
  durationMinutes: number | null;
  liveTitle: string | null;
  platformSessionId: string | null;
  views: ExtractedFieldValue<number>;
  diamonds: ExtractedFieldValue<number>;
  liveGifts: ExtractedFieldValue<number>;
  likes: ExtractedFieldValue<number>;
  comments: ExtractedFieldValue<number>;
  newFollowers: ExtractedFieldValue<number>;
  orders: ExtractedFieldValue<number>;
  unitsSold: ExtractedFieldValue<number>;
  gmvIdr: ExtractedFieldValue<number>;
  isCompleteRow: boolean;
  incompleteReason?: string | null;
}

export interface LiveExtractionResult {
  extractorVersion: string;
  modelUsed: string;
  extractedAtIso: string;
  secondaryPassUsed: boolean;
  evidenceType: LiveEvidenceType;
  languageDetected: 'id' | 'en' | 'mixed' | 'unknown';
  screenshotLegibility: 'clear' | 'partial' | 'unreadable';
  containsPrivateAccountInfo: boolean;
  privateInfoNotes: string[];
  identity: LiveSessionIdentitySignals;
  metrics: LiveSessionMetricsMap;
  demographics: LiveAudienceDemographics | null;
  historyRows?: LiveHistorySessionRow[];
  partialDateRaw?: string | null;
  unparsedNotes: string[];
  warnings: string[];
  rawPromptInjectionDetected: boolean;
  overallQualityScore: number; // 0..100 heuristic quality indicator (not a fake certainty claim)
  dateSource?: LiveDateSource;
  dateConfidence?: LiveDateConfidence;
  dateRawEvidence?: string | null;
  ignoredFutureScheduleText?: string | null;
}

export interface LiveValidationIssue {
  code: string;
  severity: 'info' | 'warning' | 'error';
  field?: string;
  message: string;
  evidenceIds?: string[];
}

export interface LiveEvidenceRecord {
  id: string;
  originalFilename: string; // sanitized display label only, never used for paths
  mimeType: LiveAllowedMimeType;
  sizeBytes: number;
  widthPx: number;
  heightPx: number;
  contentHash: string; // SHA-256 hex
  perceptualHash: string; // structural hash for near-duplicate detection
  storageProvider: 'local-dev' | 'vercel-blob';
  storageKey: string; // server-managed key using contentHash + safe extension
  sourceBlobPathname?: string | null; // optional validated live-chronicle/evidence/ reference (avoids duplicating Blob bytes)
  redactedStorageKey?: string | null;
  redactedMimeType?: LiveAllowedMimeType | null;
  visibility: LiveEvidenceVisibility;
  hasPrivateInfo: boolean;
  sessionId: string | null;
  sessionIds?: string[]; // Allows ONE history screenshot to link to multiple sessions without duplicating image bytes
  evidenceType: LiveEvidenceType;
  processingStatus: LiveProcessingStage;
  validationStatus: LiveDataQualityStatus;
  extraction: LiveExtractionResult | null;
  validationIssues: LiveValidationIssue[];
  duplicateOfEvidenceId?: string | null;
  nearDuplicateOfEvidenceId?: string | null;
  lastError?: string | null;
  attemptCount: number;
  dateSource?: LiveDateSource;
  dateConfidence?: LiveDateConfidence;
  dateRawEvidence?: string | null;
  dateNeedsConfirmation?: boolean;
  ignoredFutureScheduleText?: string | null;
  uploadedAtIso: string;
  updatedAtIso: string;
}

export interface LiveSessionRecord {
  id: string; // stable ID, never changes when metrics update
  broadcastDateIso: string | null; // YYYY-MM-DD (WIB)
  startTimeLocal: string | null; // HH:mm
  endTimeLocal: string | null; // HH:mm
  durationMinutes: number | null;
  liveTitle: string | null;
  accountHandle: string | null;
  platformSessionId: string | null;
  sessionStatus: 'completed' | 'needs_review' | 'draft';
  sessionCategory?: LiveSessionCategory; // 'official' (default) vs confirmed 'test' broadcast
  possibleDuplicateOfSessionId?: string | null;
  phase: LivePhaseClassification;
  isOfficialUtsSession: boolean;
  metrics: LiveSessionMetricsMap;
  metricProvenance?: Partial<Record<LiveMetricKey, LiveMetricProvenanceEntry[]>>;
  demographics: LiveAudienceDemographics | null;
  evidenceIds: string[];
  thumbnailEvidenceId: string | null;
  dataQualityStatus: LiveDataQualityStatus;
  validationIssues: LiveValidationIssue[];
  eligibleForTotals: boolean;
  summaryNote: string | null;
  dateSource?: LiveDateSource;
  dateConfidence?: LiveDateConfidence;
  dateRawEvidence?: string | null;
  dateNeedsConfirmation?: boolean;
  ignoredFutureScheduleText?: string | null;
  manualOverrides: Partial<Record<LiveMetricKey | 'broadcastDateIso' | 'startTimeLocal' | 'endTimeLocal' | 'durationMinutes' | 'liveTitle' | 'accountHandle', boolean>>;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface LiveChronicleConfiguration {
  journeyStartMonth: string; // e.g. '2026-11'
  journeyEndMonth: string; // e.g. '2027-01'
  officialUtsSessionId: string | null;
  officialUtsDateIso: string | null; // optional tie-breaker when explicitly configured
  defaultRankingMetric: LiveRankingMetricKey;
  showUnverifiedMetricsOnPublic: boolean;
  showPendingSessionsOnPublic: boolean;
  updatedAtIso: string;
}

export interface LiveAdminCredential {
  algorithm: 'scrypt';
  saltHex: string;
  hashHex: string;
  claimedAtIso: string;
}

export interface LiveHistoricalBaseline {
  period: string;
  totalLikes: number;
  sessions: number;
  maleAccountPercent: number;
  sourceLabel: string;
  disclaimer: string;
}

export type LiveReconciliationActionType =
  | 'new_session'
  | 'match_existing'
  | 'correct_date'
  | 'potential_duplicate'
  | 'ambiguous_evidence';

export interface LiveReconciliationProposal {
  id: string;
  type: LiveReconciliationActionType;
  sourceSessionId?: string | null;
  targetSessionId?: string | null;
  evidenceId?: string | null;
  proposedDateIso?: string | null;
  proposedStartTimeLocal?: string | null;
  proposedDurationMinutes?: number | null;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  metricConflicts?: Array<{
    metric: LiveMetricKey;
    existingValue: number | null;
    incomingValue: number | null;
    existingSource: string;
    incomingSource: string;
  }>;
  status: 'pending' | 'applied' | 'dismissed';
  createdAtIso: string;
}

export interface LiveReconciliationPreview {
  newSessionsDetected: LiveReconciliationProposal[];
  matchedExisting: LiveReconciliationProposal[];
  suggestedDateCorrections: LiveReconciliationProposal[];
  potentialDuplicates: LiveReconciliationProposal[];
  ambiguousEvidence: LiveReconciliationProposal[];
  totalPending: number;
  generatedAtIso: string;
}

export interface LiveChronicleStoreStats {
  duplicateSkippedCount: number;
}

export type LiveBlobInboxStatus = 'new' | 'imported' | 'duplicate' | 'failed';

export interface LiveBlobInboxImportRecord {
  pathname: string; // strictly inside live-chronicle/evidence/
  filename: string; // sanitized display basename
  sizeBytes: number;
  etag?: string | null;
  status: Exclude<LiveBlobInboxStatus, 'new'>;
  contentHash?: string | null;
  evidenceId?: string | null;
  sessionId?: string | null;
  sessionIds?: string[];
  needsAttention?: boolean;
  lastError?: string | null;
  attemptCount: number;
  lastAttemptAtIso: string;
  importedAtIso?: string | null;
}

export interface LiveBlobInboxItem {
  pathname: string;
  filename: string;
  sizeBytes: number;
  uploadedAtIso: string | null; // Blob upload metadata only — NEVER used as LIVE broadcast date
  status: LiveBlobInboxStatus;
  evidenceId: string | null;
  sessionId: string | null;
  sessionIds: string[];
  needsAttention: boolean;
  lastError: string | null;
  attemptCount: number;
  lastAttemptAtIso: string | null;
  importedAtIso: string | null;
  thumbnailUrl: string; // Authenticated server proxy URL (never leaks BLOB_READ_WRITE_TOKEN)
}

export interface LiveAiQuotaState {
  exhausted: boolean;
  code: 'GEMINI_QUOTA_EXHAUSTED';
  message: string;
  retryAfterText?: string | null;
  detectedAtIso: string;
}

export interface LiveChronicleStoreData {
  version: 1;
  sessions: LiveSessionRecord[];
  evidence: LiveEvidenceRecord[];
  config: LiveChronicleConfiguration;
  authCredential: LiveAdminCredential | null;
  reconciliationDismissedIds?: string[];
  blobInboxRecords?: Record<string, LiveBlobInboxImportRecord>;
  aiQuotaState?: LiveAiQuotaState | null;
  stats?: LiveChronicleStoreStats;
  updatedAtIso: string;
}

/**
 * Presentation-safe DTOs returned by GET /api/live/presentation (for Batch 02).
 * Contains zero private originals, zero internal storage keys, and zero secrets.
 */
export interface LivePresentationMetricSummary {
  value: number | null;
  rawText: string | null;
  precision: LiveMetricPrecision;
  eligibleForTotals: boolean;
  conflict: boolean;
}

export interface LivePresentationEvidenceRef {
  id: string;
  evidenceType: LiveEvidenceType;
  publicImageUrl: string; // points strictly to /api/live/public-image/:id (public_safe or redacted only)
  isRedacted: boolean;
}

export interface LivePresentationSession {
  id: string;
  broadcastDateIso: string | null;
  startTimeLocal: string | null;
  endTimeLocal: string | null;
  durationMinutes: number | null;
  liveTitle: string | null;
  accountHandle: string | null;
  sessionStatus?: 'completed' | 'needs_review' | 'draft';
  sessionCategory?: LiveSessionCategory;
  possibleDuplicateOfSessionId?: string | null;
  phase: LivePhaseClassification;
  isOfficialUtsSession: boolean;
  dataQualityStatus: LiveDataQualityStatus;
  eligibleForTotals: boolean;
  metrics: Record<LiveMetricKey, LivePresentationMetricSummary>;
  demographics: LiveAudienceDemographics | null;
  publicThumbnailUrl: string | null;
  publicEvidence: LivePresentationEvidenceRef[];
  evidenceCount: number;
  dateSource?: LiveDateSource;
  dateConfidence?: LiveDateConfidence;
  updatedAtIso: string;
}

export interface LivePresentationAggregate {
  sessionCount: number;
  validatedSessionCount: number;
  metrics: Record<
    LiveMetricKey,
    {
      total: number | null;
      includedSessions: number;
      approximateIncluded: boolean;
      nonAdditive?: boolean;
    }
  >;
  phases: Record<LivePhaseClassification, { sessionCount: number; views: number | null; likes: number | null; orders: number | null }>;
}

export interface LivePresentationSnapshot {
  source: 'backend_live' | 'unconfigured' | 'empty';
  storageMode: 'local-dev' | 'vercel-kv+blob' | 'unconfigured';
  config: Pick<
    LiveChronicleConfiguration,
    'journeyStartMonth' | 'journeyEndMonth' | 'officialUtsSessionId' | 'defaultRankingMetric'
  >;
  sessions: LivePresentationSession[];
  utsSession: LivePresentationSession | null;
  totals: LivePresentationAggregate;
  historicalBaseline: LiveHistoricalBaseline;
  generatedAtIso: string;
}

export function createEmptyMetricValue<T = number>(unit?: string | null): ExtractedFieldValue<T> {
  return {
    value: null,
    rawText: null,
    precision: 'unknown',
    unit: unit ?? null,
    sourceEvidenceId: null,
    extractionQuality: 'missing',
  };
}

export function createEmptyMetricsMap(): LiveSessionMetricsMap {
  return {
    views: createEmptyMetricValue('count'),
    uniqueViewers: createEmptyMetricValue('count'),
    likes: createEmptyMetricValue('count'),
    comments: createEmptyMetricValue('count'),
    shares: createEmptyMetricValue('count'),
    peakConcurrentViewers: createEmptyMetricValue('count'),
    avgWatchSeconds: createEmptyMetricValue('seconds'),
    newFollowers: createEmptyMetricValue('count'),
    liveImpressions: createEmptyMetricValue('count'),
    liveGifts: createEmptyMetricValue('count'),
    diamonds: createEmptyMetricValue('count'),
    productImpressions: createEmptyMetricValue('count'),
    productClicks: createEmptyMetricValue('count'),
    orders: createEmptyMetricValue('count'),
    unitsSold: createEmptyMetricValue('count'),
    gmvIdr: createEmptyMetricValue('idr'),
  };
}

export function createDefaultConfiguration(nowIso = new Date().toISOString()): LiveChronicleConfiguration {
  return {
    journeyStartMonth: '2026-11',
    journeyEndMonth: '2027-01',
    officialUtsSessionId: null,
    officialUtsDateIso: null,
    defaultRankingMetric: 'views',
    showUnverifiedMetricsOnPublic: false,
    showPendingSessionsOnPublic: false,
    updatedAtIso: nowIso,
  };
}

export const HISTORICAL_LIVE_BASELINE: LiveHistoricalBaseline = {
  period: '27 Sep – 25 Nov 2026',
  totalLikes: 30828,
  sessions: 8,
  maleAccountPercent: 69,
  sourceLabel: 'Rekap tim historis (terpisah dari unggahan Live Center)',
  disclaimer:
    'Rekap tim historis (27 Sep – 25 Nov 2026) adalah metrik engagement dan disimpan terpisah agar tidak terjadi penghitungan ganda dengan unggahan screenshot TikTok LIVE Center.',
};
