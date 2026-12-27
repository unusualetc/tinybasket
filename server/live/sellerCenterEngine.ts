import crypto from 'node:crypto';
import {
  SELLER_CENTER_PRODUCT_CATALOG,
  SELLER_CENTER_REPORT_LABELS,
  computeSellerCenterComparison,
  createEmptySellerCenterSnapshot,
  formatSellerCenterPeriodRange,
  type SellerCenterApprovalStatus,
  type SellerCenterBestsellerItem,
  type SellerCenterEvidenceRecord,
  type SellerCenterPeriodMetrics,
  type SellerCenterPresentationSnapshot,
  type SellerCenterProductRow,
  type SellerCenterPublicEvidence,
  type SellerCenterReportType,
  type SellerCenterReviewFlag,
  type SellerCenterStoreHealth,
  type SellerCenterVisibility,
} from '../../src/lib/sellerCenterTypes.ts';
import {
  hammingDistanceFingerprint,
  validateUploadedImageBuffer,
} from './imageSecurity.ts';
import { extractSellerCenterScreenshot } from './sellerCenterExtractor.ts';
import {
  mutateSellerCenterStore,
  readSellerCenterStore,
} from './sellerCenterStorage.ts';
import {
  deleteEvidenceImageBytes,
  readEvidenceImageBytes,
  saveEvidenceImageBytes,
} from './storage.ts';

function generateSellerCenterEvidenceId(): string {
  return `sc-${crypto.randomBytes(6).toString('hex')}`;
}

function generateProductRowId(): string {
  return `sp-${crypto.randomBytes(4).toString('hex')}`;
}

function normalizeMatchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractPackageSize(
  rawSize: string | null | undefined,
  rawName: string
): '80g' | '125g' | '50g' | '100g' | null {
  const combined = `${rawSize || ''} ${rawName}`.toLowerCase();
  const matches = new Set<'80g' | '125g' | '50g' | '100g'>();
  if (/\b125\s*(g|gr|gram)\b/.test(combined)) matches.add('125g');
  if (/\b80\s*(g|gr|gram)\b/.test(combined)) matches.add('80g');
  if (/\b100\s*(g|gr|gram)\b/.test(combined)) matches.add('100g');
  if (/\b50\s*(g|gr|gram)\b/.test(combined)) matches.add('50g');
  if (matches.size === 1) {
    return Array.from(matches)[0];
  }
  return null;
}

/**
 * Deterministically matches extracted Seller Center product strings against the
 * verified 12-variant / 24-SKU MOMACY catalog. Marks ambiguous/unmatched entries
 * clearly rather than guessing.
 */
export function matchCatalogProduct(
  rawName: string,
  rawSize: string | null | undefined
): {
  matchedSlug: string | null;
  matchedName: string | null;
  matchedSize: '80g' | '125g' | '50g' | '100g' | null;
  matchConfidence: 'exact' | 'high' | 'ambiguous' | 'unmatched';
} {
  const norm = normalizeMatchText(rawName);
  const detectedSize = extractPackageSize(rawSize, rawName);

  const isAbonHint = norm.includes('abon');
  const isKremesanHint = norm.includes('kremesan') || norm.includes('kremes');

  const candidates = SELLER_CENTER_PRODUCT_CATALOG.map((item) => {
    let score = 0;
    if (norm.includes(item.slug.replace(/-/g, ' '))) score += 10;
    if (isAbonHint && item.category === 'abon') score += 4;
    if (isKremesanHint && item.category === 'kremesan') score += 4;
    if (isAbonHint && item.category !== 'abon') score -= 6;
    if (isKremesanHint && item.category !== 'kremesan') score -= 6;

    for (const alias of item.aliases) {
      if (norm === alias) score = Math.max(score, 12);
      else if (norm.includes(alias)) score += 6;
    }

    const variantTokens = normalizeMatchText(item.variantLabel).split(' ').filter(Boolean);
    const matchedTokens = variantTokens.filter((t) => norm.includes(t)).length;
    if (matchedTokens === variantTokens.length) score += 3;

    if (detectedSize && item.validSizes.includes(detectedSize)) score += 1;

    return { item, score };
  })
    .filter((c) => c.score >= 5)
    .sort((a, b) => b.score - a.score);

  if (candidates.length === 0) {
    return {
      matchedSlug: null,
      matchedName: null,
      matchedSize: detectedSize,
      matchConfidence: 'unmatched',
    };
  }

  const top = candidates[0];
  const second = candidates[1];

  if (second && top.score - second.score <= 1) {
    return {
      matchedSlug: null,
      matchedName: null,
      matchedSize: detectedSize,
      matchConfidence: 'ambiguous',
    };
  }

  const validSize =
    detectedSize && top.item.validSizes.includes(detectedSize) ? detectedSize : null;

  return {
    matchedSlug: top.item.slug,
    matchedName: top.item.name,
    matchedSize: validSize,
    matchConfidence: top.score >= 10 && validSize ? 'exact' : 'high',
  };
}

/**
 * Checks whether two YYYY-MM-DD intervals overlap inclusively.
 */
export function dateRangesOverlap(
  aStart: string | null | undefined,
  aEnd: string | null | undefined,
  bStart: string | null | undefined,
  bEnd: string | null | undefined
): boolean {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  if (aStart > aEnd || bStart > bEnd) return false;
  return aStart <= bEnd && bStart <= aEnd;
}

export function buildReviewFlags(params: {
  record: {
    id: string;
    reportType: SellerCenterReportType;
    period: SellerCenterPeriodMetrics;
    products: SellerCenterProductRow[];
    hasPrivateInfo: boolean;
    redactedStorageKey?: string | null;
    duplicateOfEvidenceId?: string | null;
    nearDuplicateOfEvidenceId?: string | null;
    legibility?: 'clear' | 'partial' | 'unreadable';
    promptInjection?: boolean;
  };
  existingRecords: SellerCenterEvidenceRecord[];
}): SellerCenterReviewFlag[] {
  const flags: SellerCenterReviewFlag[] = [];
  const { record, existingRecords } = params;

  if (record.duplicateOfEvidenceId) {
    flags.push({
      code: 'duplicate_exact',
      severity: 'error',
      message: `Screenshot identik dengan bukti ${record.duplicateOfEvidenceId} (hash SHA-256 sama).`,
    });
  } else if (record.nearDuplicateOfEvidenceId) {
    flags.push({
      code: 'duplicate_near',
      severity: 'warning',
      message: `Tampilan sangat mirip dengan bukti ${record.nearDuplicateOfEvidenceId}; periksa agar tidak terhitung ganda.`,
    });
  }

  if (record.promptInjection) {
    flags.push({
      code: 'prompt_injection',
      severity: 'warning',
      message: 'Terdeteksi teks menyerupai instruksi di dalam gambar; otomatis diabaikan.',
    });
  }

  if (record.legibility === 'unreadable' || record.legibility === 'partial') {
    flags.push({
      code: 'low_legibility',
      severity: record.legibility === 'unreadable' ? 'error' : 'warning',
      message:
        record.legibility === 'unreadable'
          ? 'Gambar sulit dibaca; mohon unggah ulang tangkapan layar yang lebih tajam.'
          : 'Sebagian angka/label kurang jelas; mohon verifikasi sebelum menyetujui.',
    });
  }

  if (record.hasPrivateInfo && !record.redactedStorageKey) {
    flags.push({
      code: 'private_info_unredacted',
      severity: 'warning',
      message: 'Terdeteksi data sensitif/pribadi. Unggah salinan teredaksi sebelum ditampilkan ke publik.',
    });
  }

  const isPeriodReport =
    record.reportType === 'pra_uts' ||
    record.reportType === 'pasca_uts' ||
    record.reportType === 'full_semester';

  if (isPeriodReport && (!record.period.startDate || !record.period.endDate)) {
    flags.push({
      code: 'missing_dates',
      severity: 'warning',
      message: 'Rentang tanggal laporan belum lengkap; isi manual untuk validasi tumpang tindih periode.',
    });
  }

  if (isPeriodReport) {
    const overlaps = existingRecords.filter(
      (other) =>
        other.id !== record.id &&
        other.approvalStatus !== 'flagged' &&
        (other.reportType === 'pra_uts' ||
          other.reportType === 'pasca_uts' ||
          other.reportType === 'full_semester') &&
        // Comparing pra/pasca against full_semester is expected context, not a double-count error
        !(
          (record.reportType === 'full_semester' && other.reportType !== 'full_semester') ||
          (other.reportType === 'full_semester' && record.reportType !== 'full_semester')
        ) &&
        dateRangesOverlap(
          record.period.startDate,
          record.period.endDate,
          other.period.startDate,
          other.period.endDate
        )
    );
    if (overlaps.length > 0) {
      flags.push({
        code: 'overlap_period',
        severity: 'error',
        message: `Periode tanggal bertumpuk dengan ${overlaps.map((o) => o.id).join(', ')}. Risiko penghitungan ganda!`,
      });
    }
  }

  for (const prod of record.products) {
    if (prod.matchConfidence === 'ambiguous') {
      flags.push({
        code: 'ambiguous_product',
        severity: 'warning',
        message: `Produk "${prod.rawName}" cocok ke lebih dari satu varian; pilih SKU secara manual.`,
      });
    } else if (prod.matchConfidence === 'unmatched') {
      flags.push({
        code: 'unmatched_product',
        severity: 'warning',
        message: `Produk "${prod.rawName}" belum cocok dengan katalog 12 varian MOMACY.`,
      });
    }
  }

  if (
    record.period.visitors !== null &&
    record.period.ordersShipped !== null &&
    record.period.ordersShipped > record.period.visitors &&
    record.period.visitors > 0
  ) {
    flags.push({
      code: 'invalid_ratio',
      severity: 'warning',
      message: 'Jumlah pesanan terkirim melebihi jumlah pengunjung toko; periksa kembali angka.',
    });
  }

  return flags;
}

function resolvePeriodMetric(
  approved: SellerCenterEvidenceRecord[],
  type: 'pra_uts' | 'pasca_uts' | 'full_semester'
): SellerCenterPeriodMetrics | null {
  const matches = approved
    .filter((e) => e.reportType === type)
    .sort((a, b) => (b.approvedAtIso || b.updatedAtIso).localeCompare(a.approvedAtIso || a.updatedAtIso));
  if (matches.length === 0) return null;

  const latest = matches[0].period;
  // Never average conversion rates; if missing, derive strictly from underlying orders / visitors
  let conversionRatePct = latest.conversionRatePct;
  if (
    conversionRatePct === null &&
    latest.ordersShipped !== null &&
    latest.visitors !== null &&
    latest.visitors > 0
  ) {
    conversionRatePct = Math.round((latest.ordersShipped / latest.visitors) * 10000) / 100;
  }

  return {
    ...latest,
    conversionRatePct,
  };
}

/**
 * Pure presentation projection builder used both by the public API and unit tests.
 * Guarantees:
 * - Zero fabricated metrics when no approved records exist.
 * - Never sums unique visitors across periods.
 * - Never averages conversion rates across periods.
 * - Never exposes private or unredacted sensitive screenshots publicly.
 */
export function computeSellerCenterSnapshot(
  allRecords: SellerCenterEvidenceRecord[]
): SellerCenterPresentationSnapshot {
  const approved = allRecords.filter((r) => r.approvalStatus === 'approved');
  if (approved.length === 0) {
    return createEmptySellerCenterSnapshot();
  }

  const praUts = resolvePeriodMetric(approved, 'pra_uts');
  const pascaUts = resolvePeriodMetric(approved, 'pasca_uts');
  const fullSemester = resolvePeriodMetric(approved, 'full_semester');

  const notes: string[] = [];

  // Total GMV resolution (strict anti-double-counting)
  let totalGmvIdr: number | null = null;
  let totalGmvSource: SellerCenterPresentationSnapshot['totalGmvSource'] = 'none';
  let totalGmvLabel = 'Menunggu data Seller Center';

  if (fullSemester && fullSemester.gmvIdr !== null) {
    totalGmvIdr = fullSemester.gmvIdr;
    totalGmvSource = 'full_semester';
    const range = formatSellerCenterPeriodRange(fullSemester.startDate, fullSemester.endDate);
    totalGmvLabel = range ? `Periode ${range}` : 'Akumulasi satu semester';
  } else if (praUts?.gmvIdr !== null && praUts?.gmvIdr !== undefined && pascaUts?.gmvIdr !== null && pascaUts?.gmvIdr !== undefined) {
    const overlaps = dateRangesOverlap(
      praUts.startDate,
      praUts.endDate,
      pascaUts.startDate,
      pascaUts.endDate
    );
    if (overlaps) {
      notes.push(
        'Periode Pra-UTS dan Pasca-UTS terdeteksi bertumpuk sehingga Total GMV tidak dijumlahkan otomatis untuk mencegah penghitungan ganda.'
      );
      totalGmvIdr = null;
      totalGmvSource = 'none';
      totalGmvLabel = 'Perlu tinjauan tumpang tindih periode';
    } else {
      totalGmvIdr = Math.round(praUts.gmvIdr + pascaUts.gmvIdr);
      totalGmvSource = 'sum_non_overlapping';
      const range = formatSellerCenterPeriodRange(
        praUts.startDate || pascaUts.startDate,
        pascaUts.endDate || praUts.endDate
      );
      totalGmvLabel = range ? `Pra-UTS + Pasca-UTS (${range})` : 'Pra-UTS + Pasca-UTS';
    }
  } else if (praUts?.gmvIdr !== null && praUts?.gmvIdr !== undefined) {
    totalGmvIdr = praUts.gmvIdr;
    totalGmvSource = 'partial_single_period';
    totalGmvLabel = 'Parsial: hanya data Pra-UTS';
  } else if (pascaUts?.gmvIdr !== null && pascaUts?.gmvIdr !== undefined) {
    totalGmvIdr = pascaUts.gmvIdr;
    totalGmvSource = 'partial_single_period';
    totalGmvLabel = 'Parsial: hanya data Pasca-UTS';
  }

  // Comparisons (Pasca-UTS vs Pra-UTS)
  const comparisons = {
    visitors: computeSellerCenterComparison(praUts?.visitors, pascaUts?.visitors),
    productViews: computeSellerCenterComparison(praUts?.productViews, pascaUts?.productViews),
    conversionRatePct: computeSellerCenterComparison(
      praUts?.conversionRatePct,
      pascaUts?.conversionRatePct,
      { isPercentagePoint: true }
    ),
    ordersShipped: computeSellerCenterComparison(praUts?.ordersShipped, pascaUts?.ordersShipped),
    gmvIdr: computeSellerCenterComparison(praUts?.gmvIdr, pascaUts?.gmvIdr),
  };

  // Bestseller aggregation across approved product_performance screenshots (deduped by slug+size)
  const agg = new Map<
    string,
    {
      slug: string;
      productName: string;
      variantLabel: string;
      category: 'kremesan' | 'abon';
      packageSize: '80g' | '125g' | '50g' | '100g' | 'Gabungan';
      unitsSold: number;
      gmvIdr: number;
      hasGmv: boolean;
      evidenceIds: Set<string>;
    }
  >();

  for (const rec of approved) {
    for (const prod of rec.products) {
      if (!prod.matchedSlug || prod.unitsSold === null || prod.unitsSold <= 0) continue;
      if (prod.matchConfidence === 'ambiguous' || prod.matchConfidence === 'unmatched') continue;
      const catalog = SELLER_CENTER_PRODUCT_CATALOG.find((c) => c.slug === prod.matchedSlug);
      if (!catalog) continue;

      const sizeKey = prod.matchedSize || 'Gabungan';
      const key = `${catalog.slug}::${sizeKey}`;
      const existing = agg.get(key);
      if (existing) {
        existing.unitsSold += prod.unitsSold;
        if (prod.gmvIdr !== null) {
          existing.gmvIdr += prod.gmvIdr;
          existing.hasGmv = true;
        }
        existing.evidenceIds.add(rec.id);
      } else {
        agg.set(key, {
          slug: catalog.slug,
          productName: catalog.name,
          variantLabel: catalog.variantLabel,
          category: catalog.category,
          packageSize: sizeKey,
          unitsSold: prod.unitsSold,
          gmvIdr: prod.gmvIdr ?? 0,
          hasGmv: prod.gmvIdr !== null,
          evidenceIds: new Set([rec.id]),
        });
      }
    }
  }

  const ranked = Array.from(agg.values())
    .sort((a, b) => {
      if (b.unitsSold !== a.unitsSold) return b.unitsSold - a.unitsSold;
      return b.gmvIdr - a.gmvIdr;
    })
    .slice(0, 3);

  const bestsellers: SellerCenterBestsellerItem[] = ranked.map((item, idx) => {
    const gmvVal = item.hasGmv ? Math.round(item.gmvIdr) : null;
    const sharePct =
      gmvVal !== null && totalGmvIdr !== null && totalGmvIdr > 0
        ? Math.round((gmvVal / totalGmvIdr) * 1000) / 10
        : null;
    return {
      rank: (idx + 1) as 1 | 2 | 3,
      slug: item.slug,
      productName: item.productName,
      variantLabel: item.variantLabel,
      category: item.category,
      packageSize: item.packageSize,
      unitsSold: Math.round(item.unitsSold),
      gmvIdr: gmvVal,
      gmvSharePct: sharePct,
      evidenceIds: Array.from(item.evidenceIds),
    };
  });

  // Store health (most recent approved store_health or embedded rating/return)
  let storeHealth: SellerCenterStoreHealth | null = null;
  const healthRecords = approved
    .filter((r) => r.storeHealth && (r.storeHealth.rating !== null || r.storeHealth.returnRatePct !== null))
    .sort((a, b) => (b.approvedAtIso || b.updatedAtIso).localeCompare(a.approvedAtIso || a.updatedAtIso));
  if (healthRecords.length > 0 && healthRecords[0].storeHealth) {
    storeHealth = { ...healthRecords[0].storeHealth };
  }

  // Public evidence (STRICTLY approved + public_safe + redacted if private info detected)
  const publicEvidence: SellerCenterPublicEvidence[] = approved
    .filter((r) => r.visibility === 'public_safe' && (!r.hasPrivateInfo || Boolean(r.redactedStorageKey)))
    .map((r) => ({
      id: r.id,
      reportType: r.reportType,
      label: SELLER_CENTER_REPORT_LABELS[r.reportType] || 'Bukti Seller Center',
      periodLabel: formatSellerCenterPeriodRange(r.period.startDate, r.period.endDate),
      publicImageUrl: `/api/live/seller-center/public-image/${r.id}`,
      widthPx: r.widthPx,
      heightPx: r.heightPx,
      approvedAtIso: r.approvedAtIso || r.updatedAtIso,
      hasRedaction: Boolean(r.redactedStorageKey),
    }));

  const hasApprovedData = Boolean(
    totalGmvIdr !== null ||
      praUts !== null ||
      pascaUts !== null ||
      fullSemester !== null ||
      bestsellers.length > 0 ||
      storeHealth !== null ||
      publicEvidence.length > 0
  );

  return {
    ok: true,
    generatedAtIso: new Date().toISOString(),
    hasApprovedData,
    totalGmvIdr,
    totalGmvSource,
    totalGmvLabel,
    praUts,
    pascaUts,
    fullSemester,
    comparisons,
    bestsellers,
    storeHealth,
    publicEvidence,
    notes,
  };
}

export async function buildSellerCenterPresentationSnapshot(): Promise<SellerCenterPresentationSnapshot> {
  const store = await readSellerCenterStore();
  return computeSellerCenterSnapshot(store.evidence);
}

export async function processSellerCenterUpload(params: {
  buffer: Buffer;
  originalFilename: string;
  reportTypeHint?: SellerCenterReportType;
}): Promise<{
  evidence: SellerCenterEvidenceRecord;
  duplicate: boolean;
}> {
  const validated = validateUploadedImageBuffer(params.buffer);
  if (!validated.ok) {
    const err = new Error(validated.error) as Error & { statusCode?: number; code?: string };
    err.statusCode = 400;
    err.code = validated.code;
    throw err;
  }

  const { info } = validated;
  const existingStore = await readSellerCenterStore();

  const exactDup = existingStore.evidence.find((e) => e.contentHash === info.contentHash);
  if (exactDup) {
    return { evidence: exactDup, duplicate: true };
  }

  const nearDup = existingStore.evidence.find(
    (e) => hammingDistanceFingerprint(e.perceptualHash, info.perceptualHash) <= 6
  );

  const storageKey = `${info.contentHash}.${info.extension}`;
  const stored = await saveEvidenceImageBytes({
    storageKey,
    bytes: params.buffer,
    mimeType: info.mimeType,
  });

  const extractionResult = await extractSellerCenterScreenshot({
    imageBytes: params.buffer,
    mimeType: info.mimeType,
    reportTypeHint: params.reportTypeHint,
  });

  const evidenceId = generateSellerCenterEvidenceId();
  const matchedProducts: SellerCenterProductRow[] = extractionResult.rawProducts.map((p) => {
    const m = matchCatalogProduct(p.rawName, p.rawSize);
    return {
      id: generateProductRowId(),
      rawName: p.rawName,
      rawSize: p.rawSize,
      matchedSlug: m.matchedSlug,
      matchedName: m.matchedName,
      matchedSize: m.matchedSize,
      matchConfidence: m.matchConfidence,
      unitsSold: p.unitsSold,
      gmvIdr: p.gmvIdr,
      sourceEvidenceId: evidenceId,
    };
  });

  const finalReportType: SellerCenterReportType =
    params.reportTypeHint && params.reportTypeHint !== 'unknown'
      ? params.reportTypeHint
      : extractionResult.payload.detectedReportType;

  const nowIso = new Date().toISOString();
  const hasPrivateInfo = extractionResult.payload.containsPrivateInfo;

  const record: SellerCenterEvidenceRecord = {
    id: evidenceId,
    originalFilename: params.originalFilename,
    mimeType: info.mimeType,
    sizeBytes: info.sizeBytes,
    widthPx: info.widthPx,
    heightPx: info.heightPx,
    contentHash: info.contentHash,
    perceptualHash: info.perceptualHash,
    storageProvider: stored.provider,
    storageKey: stored.key,
    redactedStorageKey: null,
    redactedMimeType: null,
    reportType: finalReportType,
    approvalStatus: 'pending_review',
    visibility: 'private',
    hasPrivateInfo,
    period: extractionResult.payload.period,
    products: matchedProducts,
    storeHealth: extractionResult.payload.storeHealth,
    extraction: {
      ...extractionResult.payload,
      products: matchedProducts,
    },
    reviewFlags: [],
    duplicateOfEvidenceId: null,
    nearDuplicateOfEvidenceId: nearDup?.id ?? null,
    notes: null,
    uploadedAtIso: nowIso,
    updatedAtIso: nowIso,
    approvedAtIso: null,
  };

  record.reviewFlags = buildReviewFlags({
    record: {
      id: record.id,
      reportType: record.reportType,
      period: record.period,
      products: record.products,
      hasPrivateInfo: record.hasPrivateInfo,
      redactedStorageKey: record.redactedStorageKey,
      nearDuplicateOfEvidenceId: record.nearDuplicateOfEvidenceId,
      legibility: extractionResult.payload.screenshotLegibility,
      promptInjection: extractionResult.payload.rawPromptInjectionDetected,
    },
    existingRecords: existingStore.evidence,
  });

  if (record.reviewFlags.some((f) => f.severity === 'error')) {
    record.approvalStatus = 'flagged';
  }

  await mutateSellerCenterStore((store) => {
    store.evidence.unshift(record);
  });

  return { evidence: record, duplicate: false };
}

export async function updateSellerCenterEvidence(
  id: string,
  patch: {
    reportType?: SellerCenterReportType;
    approvalStatus?: SellerCenterApprovalStatus;
    visibility?: SellerCenterVisibility;
    period?: Partial<SellerCenterPeriodMetrics>;
    products?: SellerCenterProductRow[];
    storeHealth?: SellerCenterStoreHealth | null;
    notes?: string | null;
    redactedImageBuffer?: Buffer;
  }
): Promise<SellerCenterEvidenceRecord> {
  let savedRedacted: { key: string; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' } | null =
    null;

  if (patch.redactedImageBuffer) {
    const val = validateUploadedImageBuffer(patch.redactedImageBuffer);
    if (!val.ok) {
      const err = new Error(val.error) as Error & { statusCode?: number };
      err.statusCode = 400;
      throw err;
    }
    const redactedKey = `${val.info.contentHash}-redacted.${val.info.extension}`;
    await saveEvidenceImageBytes({
      storageKey: redactedKey,
      bytes: patch.redactedImageBuffer,
      mimeType: val.info.mimeType,
    });
    savedRedacted = { key: redactedKey, mimeType: val.info.mimeType };
  }

  return mutateSellerCenterStore((store) => {
    const idx = store.evidence.findIndex((e) => e.id === id);
    if (idx === -1) {
      const err = new Error('Bukti Seller Center tidak ditemukan.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 404;
      throw err;
    }

    const current = store.evidence[idx];
    const nextReportType = patch.reportType ?? current.reportType;
    const nextPeriod: SellerCenterPeriodMetrics = patch.period
      ? {
          ...current.period,
          ...patch.period,
        }
      : current.period;

    const nextProducts = Array.isArray(patch.products)
      ? patch.products.map((p) => {
          const catalog = p.matchedSlug
            ? SELLER_CENTER_PRODUCT_CATALOG.find((c) => c.slug === p.matchedSlug)
            : null;
          return {
            ...p,
            matchedSlug: catalog ? catalog.slug : null,
            matchedName: catalog ? catalog.name : null,
            matchConfidence: (catalog
              ? p.matchedSize
                ? 'exact'
                : 'high'
              : 'unmatched') as SellerCenterProductRow['matchConfidence'],
          };
        })
      : current.products;

    const nextRedactedKey = savedRedacted?.key ?? current.redactedStorageKey ?? null;
    const nextRedactedMime = savedRedacted?.mimeType ?? current.redactedMimeType ?? null;
    const nextHealth = patch.storeHealth !== undefined ? patch.storeHealth : current.storeHealth;

    // Strictly block making unredacted sensitive screenshots public_safe
    let nextVisibility = patch.visibility ?? current.visibility;
    if (nextVisibility === 'public_safe' && current.hasPrivateInfo && !nextRedactedKey) {
      const err = new Error(
        'Screenshot mengandung informasi pribadi. Unggah salinan teredaksi terlebih dahulu sebelum menampilkan ke publik.'
      ) as Error & { statusCode?: number };
      err.statusCode = 400;
      throw err;
    }

    const nextStatus = patch.approvalStatus ?? current.approvalStatus;
    const nowIso = new Date().toISOString();

    const updated: SellerCenterEvidenceRecord = {
      ...current,
      reportType: nextReportType,
      period: nextPeriod,
      products: nextProducts,
      storeHealth: nextHealth,
      visibility: nextVisibility,
      approvalStatus: nextStatus,
      redactedStorageKey: nextRedactedKey,
      redactedMimeType: nextRedactedMime,
      notes: patch.notes !== undefined ? patch.notes : current.notes,
      updatedAtIso: nowIso,
      approvedAtIso:
        nextStatus === 'approved' ? current.approvedAtIso || nowIso : null,
    };

    updated.reviewFlags = buildReviewFlags({
      record: {
        id: updated.id,
        reportType: updated.reportType,
        period: updated.period,
        products: updated.products,
        hasPrivateInfo: updated.hasPrivateInfo,
        redactedStorageKey: updated.redactedStorageKey,
        nearDuplicateOfEvidenceId: updated.nearDuplicateOfEvidenceId,
        legibility: updated.extraction?.screenshotLegibility,
        promptInjection: updated.extraction?.rawPromptInjectionDetected,
      },
      existingRecords: store.evidence,
    });

    store.evidence[idx] = updated;
    return updated;
  });
}

export async function retrySellerCenterExtraction(id: string): Promise<SellerCenterEvidenceRecord> {
  const store = await readSellerCenterStore();
  const current = store.evidence.find((e) => e.id === id);
  if (!current) {
    const err = new Error('Bukti Seller Center tidak ditemukan.') as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  const bytes = await readEvidenceImageBytes({
    storageKey: current.storageKey,
    storageProvider: current.storageProvider,
  });
  if (!bytes) {
    const err = new Error('File gambar sumber tidak ditemukan.') as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  const extractionResult = await extractSellerCenterScreenshot({
    imageBytes: bytes,
    mimeType: current.mimeType,
    reportTypeHint: current.reportType !== 'unknown' ? current.reportType : undefined,
  });

  const matchedProducts: SellerCenterProductRow[] = extractionResult.rawProducts.map((p) => {
    const m = matchCatalogProduct(p.rawName, p.rawSize);
    return {
      id: generateProductRowId(),
      rawName: p.rawName,
      rawSize: p.rawSize,
      matchedSlug: m.matchedSlug,
      matchedName: m.matchedName,
      matchedSize: m.matchedSize,
      matchConfidence: m.matchConfidence,
      unitsSold: p.unitsSold,
      gmvIdr: p.gmvIdr,
      sourceEvidenceId: current.id,
    };
  });

  return mutateSellerCenterStore((draft) => {
    const idx = draft.evidence.findIndex((e) => e.id === id);
    if (idx === -1) {
      throw new Error('Bukti Seller Center tidak ditemukan.');
    }
    const target = draft.evidence[idx];
    target.period = extractionResult.payload.period;
    target.products = matchedProducts;
    target.storeHealth = extractionResult.payload.storeHealth;
    target.hasPrivateInfo = extractionResult.payload.containsPrivateInfo;
    target.extraction = {
      ...extractionResult.payload,
      products: matchedProducts,
    };
    target.reviewFlags = buildReviewFlags({
      record: {
        id: target.id,
        reportType: target.reportType,
        period: target.period,
        products: target.products,
        hasPrivateInfo: target.hasPrivateInfo,
        redactedStorageKey: target.redactedStorageKey,
        nearDuplicateOfEvidenceId: target.nearDuplicateOfEvidenceId,
        legibility: extractionResult.payload.screenshotLegibility,
        promptInjection: extractionResult.payload.rawPromptInjectionDetected,
      },
      existingRecords: draft.evidence,
    });
    target.updatedAtIso = new Date().toISOString();
    return target;
  });
}

export async function deleteSellerCenterEvidence(id: string): Promise<void> {
  const removed = await mutateSellerCenterStore((store) => {
    const idx = store.evidence.findIndex((e) => e.id === id);
    if (idx === -1) {
      const err = new Error('Bukti Seller Center tidak ditemukan.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 404;
      throw err;
    }
    const [item] = store.evidence.splice(idx, 1);
    return item;
  });

  await deleteEvidenceImageBytes({
    storageKey: removed.storageKey,
    storageProvider: removed.storageProvider,
  });
  if (removed.redactedStorageKey) {
    await deleteEvidenceImageBytes({
      storageKey: removed.redactedStorageKey,
      storageProvider: removed.storageProvider,
    });
  }
}
