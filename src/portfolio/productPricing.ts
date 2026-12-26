/**
 * CENTRALIZED PORTFOLIO PRICING DATA (Momacy × SobatBunda)
 * -----------------------------------------------------------------------------
 * Single source of truth for /portfolio slides ONLY.
 * Does NOT alter production storefront data (src/data/products.ts / bundles.ts).
 *
 * Clearly separates:
 *  1) TikTok Shop Selling Prices (verified update across all 12 variants / 24 SKU)
 *  2) MOMACY Supplier Prices (updated for 10 Kremesan variants; Abon supplier
 *     pricing has NOT been updated and MUST remain null rather than invented)
 *  3) Verified TikTok Shop Bundle Listing Price (from actual screenshot; never
 *     derived by summing single-SKU selling prices)
 */

export interface PortfolioSkuPriceRecord {
  slug: string;
  category: 'kremesan' | 'abon';
  smallWeight: '80g' | '50g';
  largeWeight: '125g' | '100g';
  /** Verified TikTok Shop selling price (IDR). */
  tiktokSmallPrice: number;
  tiktokLargePrice: number;
  /**
   * Updated MOMACY supplier price (IDR).
   * `null` indicates updated supplier pricing has not been provided yet.
   */
  momacySmallPrice: number | null;
  momacyLargePrice: number | null;
  supplierPriceStatus: 'verified' | 'pending_update';
}

export interface PortfolioGrossMarginResult {
  spreadIdr: number;
  /** Gross margin percentage = (selling - supplier) / selling * 100. NOT net profit. */
  marginPct: number;
}

export const PORTFOLIO_TIKTOK_SHOP_PRICING = {
  kremesan: {
    smallWeight: '80g' as const,
    largeWeight: '125g' as const,
    smallPrice: 56000,
    largePrice: 72000,
  },
  abon: {
    smallWeight: '50g' as const,
    largeWeight: '100g' as const,
    smallPrice: 62000,
    largePrice: 110000,
  },
} as const;

export const PORTFOLIO_VERIFIED_BUNDLE_PRICING = {
  tiktokShopTulangKuat: {
    name: 'Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi',
    slugs: ['kremesan-teri-nasi', 'kremesan-ikan-kembung', 'kremesan-ikan-lele'] as const,
    /** Observed directly on verified TikTok Shop listing screenshot — NOT summed from single SKUs. */
    listingStartPrice: 138000,
    /** Exact sum of MOMACY supplier prices for 3 × 80g fish Kremesan variants (3 × Rp27.000). */
    momacySupplierSum80g: 81000,
  },
} as const;

const KREMESAN_80G_GROUP_A = new Set([
  'kremesan-bebek',
  'kremesan-otak-sapi',
  'kremesan-hati-ayam',
  'kremesan-ayam-kampung',
  'kremesan-daging-sapi',
]);

const KREMESAN_125G_GROUP_A = new Set([
  'kremesan-otak-sapi',
  'kremesan-daging-sapi',
]);

const KREMESAN_SLUGS = [
  'kremesan-ikan-kembung',
  'kremesan-hati-ayam',
  'kremesan-daging-sapi',
  'kremesan-otak-sapi',
  'kremesan-bebek',
  'kremesan-teri-nasi',
  'kremesan-ikan-tenggiri',
  'kremesan-ayam-kampung',
  'kremesan-ikan-gabus',
  'kremesan-ikan-lele',
] as const;

const ABON_SLUGS = ['abon-ayam', 'abon-ikan-lele'] as const;

function buildPricingMap(): Record<string, PortfolioSkuPriceRecord> {
  const map: Record<string, PortfolioSkuPriceRecord> = {};

  for (const slug of KREMESAN_SLUGS) {
    map[slug] = {
      slug,
      category: 'kremesan',
      smallWeight: PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallWeight,
      largeWeight: PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.largeWeight,
      tiktokSmallPrice: PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice,
      tiktokLargePrice: PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.largePrice,
      momacySmallPrice: KREMESAN_80G_GROUP_A.has(slug) ? 28500 : 27000,
      momacyLargePrice: KREMESAN_125G_GROUP_A.has(slug) ? 39500 : 38500,
      supplierPriceStatus: 'verified',
    };
  }

  for (const slug of ABON_SLUGS) {
    map[slug] = {
      slug,
      category: 'abon',
      smallWeight: PORTFOLIO_TIKTOK_SHOP_PRICING.abon.smallWeight,
      largeWeight: PORTFOLIO_TIKTOK_SHOP_PRICING.abon.largeWeight,
      tiktokSmallPrice: PORTFOLIO_TIKTOK_SHOP_PRICING.abon.smallPrice,
      tiktokLargePrice: PORTFOLIO_TIKTOK_SHOP_PRICING.abon.largePrice,
      // Do NOT invent new supplier prices for Abon; updated supplier pricing has not been provided.
      momacySmallPrice: null,
      momacyLargePrice: null,
      supplierPriceStatus: 'pending_update',
    };
  }

  return map;
}

export const PORTFOLIO_SKU_PRICING: Record<string, PortfolioSkuPriceRecord> = buildPricingMap();

export function getPortfolioSkuPricing(slug: string): PortfolioSkuPriceRecord | null {
  return PORTFOLIO_SKU_PRICING[slug] ?? null;
}

export function getPortfolioTikTokPrice(slug: string, sizeLabel: string): number | null {
  const rec = PORTFOLIO_SKU_PRICING[slug];
  if (!rec) return null;
  if (sizeLabel === rec.smallWeight) return rec.tiktokSmallPrice;
  if (sizeLabel === rec.largeWeight) return rec.tiktokLargePrice;
  return null;
}

export function getPortfolioSupplierPrice(slug: string, sizeLabel: string): number | null {
  const rec = PORTFOLIO_SKU_PRICING[slug];
  if (!rec) return null;
  if (sizeLabel === rec.smallWeight) return rec.momacySmallPrice;
  if (sizeLabel === rec.largeWeight) return rec.momacyLargePrice;
  return null;
}

export function computePortfolioGrossMargin(
  sellingPrice: number | null,
  supplierPrice: number | null
): PortfolioGrossMarginResult | null {
  if (
    sellingPrice === null ||
    supplierPrice === null ||
    !Number.isFinite(sellingPrice) ||
    !Number.isFinite(supplierPrice) ||
    sellingPrice <= 0
  ) {
    return null;
  }
  const spreadIdr = sellingPrice - supplierPrice;
  const marginPct = (spreadIdr / sellingPrice) * 100;
  return { spreadIdr, marginPct };
}

export function formatGrossMarginPct(marginPct: number): string {
  return `${marginPct.toFixed(1).replace('.', ',')}%`;
}

export function formatPortfolioIdr(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

export function getPortfolioPricingSummary() {
  const records = Object.values(PORTFOLIO_SKU_PRICING);
  const allSellingPrices = records.flatMap((r) => [r.tiktokSmallPrice, r.tiktokLargePrice]);
  const verifiedSupplierPrices = records.flatMap((r) => [
    ...(r.momacySmallPrice !== null ? [r.momacySmallPrice] : []),
    ...(r.momacyLargePrice !== null ? [r.momacyLargePrice] : []),
  ]);
  const verifiedMargins = records.flatMap((r) => {
    const small = computePortfolioGrossMargin(r.tiktokSmallPrice, r.momacySmallPrice);
    const large = computePortfolioGrossMargin(r.tiktokLargePrice, r.momacyLargePrice);
    return [...(small ? [small] : []), ...(large ? [large] : [])];
  });

  return {
    sellingMin: Math.min(...allSellingPrices),
    sellingMax: Math.max(...allSellingPrices),
    supplierMin: Math.min(...verifiedSupplierPrices),
    supplierMax: Math.max(...verifiedSupplierPrices),
    grossSpreadMin: Math.min(...verifiedMargins.map((m) => m.spreadIdr)),
    grossSpreadMax: Math.max(...verifiedMargins.map((m) => m.spreadIdr)),
    grossMarginPctMin: Math.min(...verifiedMargins.map((m) => m.marginPct)),
    grossMarginPctMax: Math.max(...verifiedMargins.map((m) => m.marginPct)),
    pendingSupplierCount: records.filter((r) => r.supplierPriceStatus === 'pending_update').length,
  };
}
