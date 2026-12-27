/**
 * Shared types, catalog definitions, period-comparison math, and formatters
 * for SobatBunda Final Seller Center Performance ("Our Store, In Numbers.").
 *
 * Strictly zero fabricated numbers: unavailable values are always `null`
 * and displayed as "—" on the public presentation slide.
 */

export type SellerCenterReportType =
  | 'pra_uts'
  | 'pasca_uts'
  | 'full_semester'
  | 'product_performance'
  | 'store_health'
  | 'unknown';

export type SellerCenterApprovalStatus =
  | 'pending_review'
  | 'approved'
  | 'flagged';

export type SellerCenterVisibility = 'private' | 'public_safe';

export type SellerCenterTrendDirection = 'up' | 'down' | 'flat' | 'na';

export interface SellerCenterPeriodMetrics {
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD
  visitors: number | null;
  productViews: number | null;
  /** Percentage in 0..100 scale (e.g. 2.4 means 2.4%). Never averaged across periods. */
  conversionRatePct: number | null;
  ordersShipped: number | null;
  gmvIdr: number | null;
  /** Optional explicit denominators if present on the screenshot */
  conversionDenominatorVisitors?: number | null;
  conversionNumeratorOrders?: number | null;
}

export interface SellerCenterProductRow {
  id: string;
  rawName: string;
  rawSize: string | null;
  /** Matched catalog slug from MOMACY 12-variant catalog, or null if ambiguous/unmatched */
  matchedSlug: string | null;
  matchedName: string | null;
  matchedSize: '80g' | '125g' | '50g' | '100g' | null;
  matchConfidence: 'exact' | 'high' | 'ambiguous' | 'unmatched';
  unitsSold: number | null;
  gmvIdr: number | null;
  sourceEvidenceId: string;
}

export interface SellerCenterStoreHealth {
  rating: number | null; // 0..5
  ratingScale: number; // default 5
  reviewCount: number | null;
  returnRatePct: number | null; // 0..100
  returnCount: number | null;
  totalOrdersForReturn: number | null;
}

export interface SellerCenterExtractionPayload {
  extractorVersion: string;
  modelUsed: string;
  extractedAtIso: string;
  secondaryPassUsed: boolean;
  detectedReportType: SellerCenterReportType;
  screenshotLegibility: 'clear' | 'partial' | 'unreadable';
  containsPrivateInfo: boolean;
  privateInfoNotes: string[];
  rawPromptInjectionDetected: boolean;
  period: SellerCenterPeriodMetrics;
  products: SellerCenterProductRow[];
  storeHealth: SellerCenterStoreHealth | null;
  warnings: string[];
  unparsedNotes: string[];
}

export interface SellerCenterReviewFlag {
  code:
    | 'duplicate_exact'
    | 'duplicate_near'
    | 'overlap_period'
    | 'ambiguous_product'
    | 'unmatched_product'
    | 'missing_dates'
    | 'missing_metrics'
    | 'private_info_unredacted'
    | 'prompt_injection'
    | 'low_legibility'
    | 'invalid_ratio';
  severity: 'info' | 'warning' | 'error';
  message: string;
}

export interface SellerCenterEvidenceRecord {
  id: string;
  originalFilename: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  widthPx: number;
  heightPx: number;
  contentHash: string;
  perceptualHash: string;
  storageProvider: 'local-dev' | 'vercel-blob';
  storageKey: string;
  redactedStorageKey?: string | null;
  redactedMimeType?: 'image/png' | 'image/jpeg' | 'image/webp' | null;
  reportType: SellerCenterReportType;
  approvalStatus: SellerCenterApprovalStatus;
  visibility: SellerCenterVisibility;
  hasPrivateInfo: boolean;
  period: SellerCenterPeriodMetrics;
  products: SellerCenterProductRow[];
  storeHealth: SellerCenterStoreHealth | null;
  extraction: SellerCenterExtractionPayload | null;
  reviewFlags: SellerCenterReviewFlag[];
  duplicateOfEvidenceId?: string | null;
  nearDuplicateOfEvidenceId?: string | null;
  notes?: string | null;
  uploadedAtIso: string;
  updatedAtIso: string;
  approvedAtIso?: string | null;
}

export interface SellerCenterStoreData {
  version: 1;
  evidence: SellerCenterEvidenceRecord[];
  updatedAtIso: string;
}

export interface SellerCenterComparisonDelta {
  direction: SellerCenterTrendDirection;
  absoluteDelta: number | null;
  percentDelta: number | null;
  label: string;
  /** Semantic tone: 'favorable' (green), 'unfavorable' (muted red), or 'neutral'. */
  polarity?: 'favorable' | 'unfavorable' | 'neutral';
}

export interface SellerCenterBestsellerItem {
  rank: 1 | 2 | 3;
  slug: string;
  productName: string;
  variantLabel: string;
  category: 'kremesan' | 'abon';
  packageSize: '80g' | '125g' | '50g' | '100g' | 'Gabungan';
  unitsSold: number;
  gmvIdr: number | null;
  gmvSharePct: number | null;
  evidenceIds: string[];
}

export interface SellerCenterPublicEvidence {
  id: string;
  reportType: SellerCenterReportType;
  label: string;
  periodLabel: string;
  publicImageUrl: string;
  widthPx: number;
  heightPx: number;
  approvedAtIso: string | null;
  hasRedaction: boolean;
}

export interface SellerCenterPresentationSnapshot {
  ok: true;
  generatedAtIso: string;
  hasApprovedData: boolean;
  totalGmvIdr: number | null;
  totalGmvSource: 'full_semester' | 'sum_non_overlapping' | 'partial_single_period' | 'none';
  totalGmvLabel: string;
  praUts: SellerCenterPeriodMetrics | null;
  pascaUts: SellerCenterPeriodMetrics | null;
  fullSemester: SellerCenterPeriodMetrics | null;
  comparisons: {
    visitors: SellerCenterComparisonDelta;
    productViews: SellerCenterComparisonDelta;
    conversionRatePct: SellerCenterComparisonDelta;
    ordersShipped: SellerCenterComparisonDelta;
    gmvIdr: SellerCenterComparisonDelta;
  };
  bestsellers: SellerCenterBestsellerItem[];
  storeHealth: SellerCenterStoreHealth | null;
  publicEvidence: SellerCenterPublicEvidence[];
  notes: string[];
}

export interface SellerCenterCatalogItem {
  slug: string;
  name: string;
  variantLabel: string;
  category: 'kremesan' | 'abon';
  validSizes: readonly ('80g' | '125g' | '50g' | '100g')[];
  aliases: readonly string[];
}

/**
 * Canonical MOMACY × SobatBunda catalog (12 variants / 24 SKUs) used for
 * deterministic server-side matching of extracted Seller Center product rows.
 * No client image imports are used here so server runtime stays clean.
 */
export const SELLER_CENTER_PRODUCT_CATALOG: readonly SellerCenterCatalogItem[] = [
  {
    slug: 'kremesan-ikan-kembung',
    name: 'Kremesan Ikan Kembung',
    variantLabel: 'Ikan Kembung',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan ikan kembung', 'kremesan kembung', 'ikan kembung'],
  },
  {
    slug: 'kremesan-hati-ayam',
    name: 'Kremesan Hati Ayam',
    variantLabel: 'Hati Ayam',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan hati ayam', 'hati ayam'],
  },
  {
    slug: 'kremesan-daging-sapi',
    name: 'Kremesan Daging Sapi',
    variantLabel: 'Daging Sapi',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan daging sapi', 'kremesan sapi', 'daging sapi'],
  },
  {
    slug: 'kremesan-otak-sapi',
    name: 'Kremesan Otak Sapi',
    variantLabel: 'Otak Sapi',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan otak sapi', 'otak sapi'],
  },
  {
    slug: 'kremesan-bebek',
    name: 'Kremesan Bebek',
    variantLabel: 'Bebek',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan bebek', 'kremesan daging bebek', 'daging bebek', 'bebek'],
  },
  {
    slug: 'kremesan-teri-nasi',
    name: 'Kremesan Teri Nasi',
    variantLabel: 'Teri Nasi',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan teri nasi', 'kremesan teri', 'teri nasi'],
  },
  {
    slug: 'kremesan-ikan-tenggiri',
    name: 'Kremesan Ikan Tenggiri',
    variantLabel: 'Ikan Tenggiri',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan ikan tenggiri', 'kremesan tenggiri', 'ikan tenggiri', 'tenggiri'],
  },
  {
    slug: 'kremesan-ayam-kampung',
    name: 'Kremesan Ayam Kampung',
    variantLabel: 'Ayam Kampung',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan ayam kampung', 'kremesan ayam'],
  },
  {
    slug: 'kremesan-ikan-gabus',
    name: 'Kremesan Ikan Gabus',
    variantLabel: 'Ikan Gabus',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan ikan gabus', 'kremesan gabus', 'ikan gabus', 'gabus'],
  },
  {
    slug: 'kremesan-ikan-lele',
    name: 'Kremesan Ikan Lele',
    variantLabel: 'Ikan Lele',
    category: 'kremesan',
    validSizes: ['80g', '125g'],
    aliases: ['kremesan ikan lele', 'kremesan lele'],
  },
  {
    slug: 'abon-ayam',
    name: 'Abon Ayam Kampung',
    variantLabel: 'Ayam Kampung',
    category: 'abon',
    validSizes: ['50g', '100g'],
    aliases: ['abon ayam kampung', 'abon bayi ayam kampung', 'abon ayam'],
  },
  {
    slug: 'abon-ikan-lele',
    name: 'Abon Ikan Lele',
    variantLabel: 'Ikan Lele',
    category: 'abon',
    validSizes: ['50g', '100g'],
    aliases: ['abon ikan lele', 'abon bayi ikan lele', 'abon lele'],
  },
];

export const SELLER_CENTER_REPORT_LABELS: Record<SellerCenterReportType, string> = {
  pra_uts: 'Pra-UTS',
  pasca_uts: 'Pasca-UTS',
  full_semester: 'Satu Semester',
  product_performance: 'Performa Produk',
  store_health: 'Rating & Retur',
  unknown: 'Belum Diklasifikasi',
};

export function createEmptySellerCenterPeriod(): SellerCenterPeriodMetrics {
  return {
    startDate: null,
    endDate: null,
    visitors: null,
    productViews: null,
    conversionRatePct: null,
    ordersShipped: null,
    gmvIdr: null,
    conversionDenominatorVisitors: null,
    conversionNumeratorOrders: null,
  };
}

export function createEmptySellerCenterSnapshot(): SellerCenterPresentationSnapshot {
  const na: SellerCenterComparisonDelta = {
    direction: 'na',
    absoluteDelta: null,
    percentDelta: null,
    label: 'N/A',
  };
  return {
    ok: true,
    generatedAtIso: new Date().toISOString(),
    hasApprovedData: false,
    totalGmvIdr: null,
    totalGmvSource: 'none',
    totalGmvLabel: 'Menunggu data Seller Center',
    praUts: null,
    pascaUts: null,
    fullSemester: null,
    comparisons: {
      visitors: na,
      productViews: na,
      conversionRatePct: na,
      ordersShipped: na,
      gmvIdr: na,
    },
    bestsellers: [],
    storeHealth: null,
    publicEvidence: [],
    notes: [],
  };
}

export function computeSellerCenterComparison(
  before: number | null | undefined,
  after: number | null | undefined,
  options?: { isPercentagePoint?: boolean; lowerIsBetter?: boolean }
): SellerCenterComparisonDelta {
  if (
    before === null ||
    before === undefined ||
    after === null ||
    after === undefined ||
    !Number.isFinite(before) ||
    !Number.isFinite(after)
  ) {
    return { direction: 'na', absoluteDelta: null, percentDelta: null, label: 'N/A', polarity: 'neutral' };
  }

  const abs = Math.round((after - before) * 100) / 100;
  const lowerIsBetter = Boolean(options?.lowerIsBetter);

  if (options?.isPercentagePoint) {
    if (Math.abs(abs) < 0.01) {
      return { direction: 'flat', absoluteDelta: 0, percentDelta: 0, label: '0,0 pp', polarity: 'neutral' };
    }
    const direction: SellerCenterTrendDirection = abs > 0 ? 'up' : 'down';
    const polarity = lowerIsBetter
      ? abs < 0
        ? 'favorable'
        : 'unfavorable'
      : abs > 0
      ? 'favorable'
      : 'unfavorable';
    const formatted = `${abs > 0 ? '+' : ''}${abs.toFixed(1).replace('.', ',')} pp`;
    return {
      direction,
      absoluteDelta: abs,
      percentDelta: null,
      label: formatted,
      polarity,
    };
  }

  if (before <= 0) {
    return { direction: 'na', absoluteDelta: abs, percentDelta: null, label: 'N/A', polarity: 'neutral' };
  }

  const pct = Math.round(((after - before) / before) * 1000) / 10;
  if (Math.abs(pct) < 0.05) {
    return { direction: 'flat', absoluteDelta: abs, percentDelta: 0, label: '0%', polarity: 'neutral' };
  }
  const direction: SellerCenterTrendDirection = pct > 0 ? 'up' : 'down';
  const polarity = lowerIsBetter
    ? pct < 0
      ? 'favorable'
      : 'unfavorable'
    : pct > 0
    ? 'favorable'
    : 'unfavorable';
  return {
    direction,
    absoluteDelta: abs,
    percentDelta: pct,
    label: `${pct > 0 ? '+' : ''}${pct.toFixed(1).replace('.', ',')}%`,
    polarity,
  };
}

export function formatSellerCenterIdr(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function formatSellerCenterIdrCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

export function formatSellerCenterCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return Math.round(value).toLocaleString('id-ID');
}

export function formatSellerCenterPercent(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(digits).replace('.', ',')}%`;
}

export function formatSellerCenterRating(value: number | null | undefined, scale = 5): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1).replace('.', ',')}/${scale}`;
}

export function formatSellerCenterPeriodRange(
  startDate: string | null | undefined,
  endDate: string | null | undefined
): string {
  const fmt = (iso: string) => {
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return iso;
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  };
  if (startDate && endDate) {
    return `${fmt(startDate)} – ${fmt(endDate)}`;
  }
  if (startDate) return `Mulai ${fmt(startDate)}`;
  if (endDate) return `Hingga ${fmt(endDate)}`;
  return '';
}
