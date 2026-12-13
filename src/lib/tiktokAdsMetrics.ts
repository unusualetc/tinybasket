export type TikTokAdsDateRangeKey = 'all' | '7d' | '14d' | '30d';

export type TikTokAdsCampaignStatus = 'pre-launch' | 'active';

export type TikTokAdsSyncState =
  | 'live'
  | 'cached'
  | 'stale-backup'
  | 'pre-launch'
  | 'unconfigured'
  | 'error';

export interface DailyAdsRowInput {
  date: unknown;
  campaign: unknown;
  spendIdr: unknown;
  impressions: unknown;
  clicks: unknown;
  addToCart: unknown;
  orders: unknown;
  revenueIdr: unknown;
}

export interface CreativeAdsRowInput {
  date: unknown;
  campaign: unknown;
  creative: unknown;
  spendIdr: unknown;
  impressions: unknown;
  clicks: unknown;
  orders: unknown;
  revenueIdr: unknown;
  videoUrl: unknown;
}

export interface NormalizedDailyAdRecord {
  date: string; // YYYY-MM-DD
  campaign: string;
  spendIdr: number | null;
  impressions: number | null;
  clicks: number | null;
  addToCart: number | null;
  orders: number | null;
  revenueIdr: number | null;
}

export interface NormalizedCreativeAdRecord {
  date: string; // YYYY-MM-DD
  campaign: string;
  creative: string;
  spendIdr: number | null;
  impressions: number | null;
  clicks: number | null;
  orders: number | null;
  revenueIdr: number | null;
  videoUrl: string | null;
}

export interface AggregatedDailyPoint {
  date: string;
  spendIdr: number | null;
  impressions: number | null;
  clicks: number | null;
  addToCart: number | null;
  orders: number | null;
  revenueIdr: number | null;
}

export interface TikTokAdsKpiSummary {
  spendIdr: number | null;
  impressions: number | null;
  clicks: number | null;
  addToCart: number | null;
  orders: number | null;
  revenueIdr: number | null;
  ctrPercent: number | null;
  cpcIdr: number | null;
  cpmIdr: number | null;
  cvrPercent: number | null;
  cpoIdr: number | null;
  roas: number | null;
}

export interface TikTokAdsFunnelStage {
  id: 'impressions' | 'clicks' | 'add_to_cart' | 'orders';
  label: string;
  count: number | null;
  rateFromPreviousPercent: number | null;
  rateLabel: string;
  relativeWidthPercent: number | null;
}

export interface AggregatedCreativePerformance {
  id: string;
  creative: string;
  campaign: string;
  videoUrl: string | null;
  videoKind: 'direct-video' | 'external-link' | 'none';
  spendIdr: number | null;
  impressions: number | null;
  clicks: number | null;
  orders: number | null;
  revenueIdr: number | null;
  ctrPercent: number | null;
  cpcIdr: number | null;
  cvrPercent: number | null;
  roas: number | null;
  activeDays: number;
}

export interface TikTokAdsDataset {
  dailyRecords: NormalizedDailyAdRecord[];
  creativeRecords: NormalizedCreativeAdRecord[];
  campaigns: string[];
  dataQuality: {
    dailyRowsRaw: number;
    dailyRowsValid: number;
    dailyDuplicatesCollapsed: number;
    dailyInvalidRowsSkipped: number;
    creativeRowsRaw: number;
    creativeRowsValid: number;
    creativeDuplicatesCollapsed: number;
    creativeInvalidRowsSkipped: number;
  };
}

export interface TikTokAdsComputedView {
  campaignStatus: TikTokAdsCampaignStatus;
  summary: TikTokAdsKpiSummary;
  dailySeries: AggregatedDailyPoint[];
  funnel: TikTokAdsFunnelStage[];
  creatives: AggregatedCreativePerformance[];
  insights: string[];
  dateBounds: {
    minDate: string | null;
    maxDate: string | null;
    dayCount: number;
  };
}

export interface TikTokAdsApiResponse {
  ok: boolean;
  provider: 'google-sheets' | 'tiktok-marketing-api';
  campaignStatus: TikTokAdsCampaignStatus;
  syncState: TikTokAdsSyncState;
  isLive: boolean;
  lastSyncedAtIso: string | null;
  cacheTtlSeconds: number;
  availableRanges: TikTokAdsDateRangeKey[];
  selectedRange: TikTokAdsDateRangeKey;
  campaigns: string[];
  summary: TikTokAdsKpiSummary;
  dailySeries: AggregatedDailyPoint[];
  funnel: TikTokAdsFunnelStage[];
  creatives: AggregatedCreativePerformance[];
  insights: string[];
  dateBounds: {
    minDate: string | null;
    maxDate: string | null;
    dayCount: number;
  };
  dataQuality: TikTokAdsDataset['dataQuality'];
  statusMessage: string;
}

/**
 * Parses numeric metrics strictly. Missing/blank/placeholder values remain `null`
 * so unavailable metrics are never silently coerced to zero.
 */
export function parseOptionalMetricNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null;
    return raw;
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[-—–]+$/.test(trimmed) || /^(n\/?a|null|undefined)$/i.test(trimmed)) {
    return null;
  }

  // Strip currency prefixes/whitespace ("Rp", "IDR")
  let cleaned = trimmed.replace(/^(rp\.?|idr)\s*/i, '').replace(/\s+/g, '');

  // Reject negative numbers
  if (cleaned.startsWith('-')) return null;

  // Handle Indonesian thousand-separator formatting (e.g. "150.000" or "1.250.000,50")
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    // Handle US comma thousand separators (e.g. "150,000" or "150,000.50")
    cleaned = cleaned.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(cleaned)) {
    // Handle decimal comma without thousands (e.g. "12,5")
    cleaned = cleaned.replace(',', '.');
  }

  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

/**
 * Parses YYYY-MM-DD, DD/MM/YYYY, or Google Sheets serial numbers into YYYY-MM-DD.
 */
export function parseSheetDate(raw: unknown): string | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 100000) {
    // Google Sheets / Excel serial date (epoch 1899-12-30)
    const utcMs = Math.round((raw - 25569) * 86_400_000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // YYYY-MM-DD or YYYY/MM/DD (or ISO prefix)
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }

  // DD/MM/YYYY or DD-MM-YYYY (Indonesian date style)
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }

  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2020 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function sanitizeCreativeVideoUrl(raw: unknown): {
  url: string | null;
  kind: 'direct-video' | 'external-link' | 'none';
} {
  if (typeof raw !== 'string') return { url: null, kind: 'none' };
  const trimmed = raw.trim();
  if (!trimmed || /^[-—–]+$/.test(trimmed)) return { url: null, kind: 'none' };

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(parsed.hostname) || parsed.hostname.includes(':')) {
      return { url: null, kind: 'none' };
    }
    const cleanUrl = parsed.toString();
    const lowerPath = parsed.pathname.toLowerCase();
    const isDirectVideo =
      /\.(mp4|webm|mov|m4v)$/i.test(lowerPath) ||
      parsed.hostname.includes('tiktokcdn') ||
      parsed.hostname.includes('cloudinary.com');
    return {
      url: cleanUrl,
      kind: isDirectVideo ? 'direct-video' : 'external-link',
    };
  } catch {
    return { url: null, kind: 'none' };
  }
}

function normalizeCampaignName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ');
}

function hasAnyMetricValue(values: Array<number | null>): boolean {
  return values.some((v) => v !== null);
}

function sumNullableMetrics(values: Array<number | null>): number | null {
  if (values.length === 0 || values.some((value) => value === null)) return null;
  let hasAny = false;
  let total = 0;
  for (const val of values) {
    if (val !== null && Number.isFinite(val)) {
      hasAny = true;
      total += val;
    }
  }
  return hasAny ? total : null;
}

function mergePreferDefined<T>(prev: T | null, next: T | null): T | null {
  return next !== null ? next : prev;
}

export function safeRatio(
  numerator: number | null,
  denominator: number | null,
  multiplier = 1
): number | null {
  if (
    numerator === null ||
    denominator === null ||
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator <= 0
  ) {
    return null;
  }
  const result = (numerator / denominator) * multiplier;
  return Number.isFinite(result) ? result : null;
}

/**
 * Normalizes and deduplicates raw Daily Ads and Creative Ads rows.
 * Duplicate (Date, Campaign) or (Date, Campaign, Creative) entries collapse cleanly
 * rather than double-counting metrics.
 */
export function normalizeTikTokAdsDataset(params: {
  dailyRows: DailyAdsRowInput[];
  creativeRows: CreativeAdsRowInput[];
}): TikTokAdsDataset {
  const dailyMap = new Map<string, NormalizedDailyAdRecord>();
  let dailyRowsValid = 0;
  let dailyDuplicatesCollapsed = 0;
  let dailyInvalidRowsSkipped = 0;

  for (const raw of params.dailyRows) {
    const date = parseSheetDate(raw.date);
    const campaign = normalizeCampaignName(raw.campaign);
    const spendIdr = parseOptionalMetricNumber(raw.spendIdr);
    const impressions = parseOptionalMetricNumber(raw.impressions);
    const clicks = parseOptionalMetricNumber(raw.clicks);
    const addToCart = parseOptionalMetricNumber(raw.addToCart);
    const orders = parseOptionalMetricNumber(raw.orders);
    const revenueIdr = parseOptionalMetricNumber(raw.revenueIdr);

    const hasMetrics = hasAnyMetricValue([
      spendIdr,
      impressions,
      clicks,
      addToCart,
      orders,
      revenueIdr,
    ]);

    if (!date || !hasMetrics) {
      dailyInvalidRowsSkipped += 1;
      continue;
    }

    dailyRowsValid += 1;
    const resolvedCampaign = campaign || 'Kampanye TikTok Ads';
    const dedupKey = `${date}::${resolvedCampaign.toLowerCase()}`;
    const existing = dailyMap.get(dedupKey);
    if (existing) {
      dailyDuplicatesCollapsed += 1;
      dailyMap.set(dedupKey, {
        date,
        campaign: resolvedCampaign,
        spendIdr: mergePreferDefined(existing.spendIdr, spendIdr),
        impressions: mergePreferDefined(existing.impressions, impressions),
        clicks: mergePreferDefined(existing.clicks, clicks),
        addToCart: mergePreferDefined(existing.addToCart, addToCart),
        orders: mergePreferDefined(existing.orders, orders),
        revenueIdr: mergePreferDefined(existing.revenueIdr, revenueIdr),
      });
    } else {
      dailyMap.set(dedupKey, {
        date,
        campaign: resolvedCampaign,
        spendIdr,
        impressions,
        clicks,
        addToCart,
        orders,
        revenueIdr,
      });
    }
  }

  const creativeMap = new Map<string, NormalizedCreativeAdRecord>();
  let creativeRowsValid = 0;
  let creativeDuplicatesCollapsed = 0;
  let creativeInvalidRowsSkipped = 0;

  for (const raw of params.creativeRows) {
    const date = parseSheetDate(raw.date);
    const campaign = normalizeCampaignName(raw.campaign);
    const creative = normalizeCampaignName(raw.creative);
    const spendIdr = parseOptionalMetricNumber(raw.spendIdr);
    const impressions = parseOptionalMetricNumber(raw.impressions);
    const clicks = parseOptionalMetricNumber(raw.clicks);
    const orders = parseOptionalMetricNumber(raw.orders);
    const revenueIdr = parseOptionalMetricNumber(raw.revenueIdr);
    const { url: videoUrl } = sanitizeCreativeVideoUrl(raw.videoUrl);

    const hasMetrics = hasAnyMetricValue([
      spendIdr,
      impressions,
      clicks,
      orders,
      revenueIdr,
    ]);

    if (!date || !creative || !hasMetrics) {
      creativeInvalidRowsSkipped += 1;
      continue;
    }

    creativeRowsValid += 1;
    const resolvedCampaign = campaign || 'Kampanye TikTok Ads';
    const resolvedCreative = creative || 'Materi Iklan';
    const dedupKey = `${date}::${resolvedCampaign.toLowerCase()}::${resolvedCreative.toLowerCase()}`;
    const existing = creativeMap.get(dedupKey);

    if (existing) {
      creativeDuplicatesCollapsed += 1;
      creativeMap.set(dedupKey, {
        date,
        campaign: resolvedCampaign,
        creative: resolvedCreative,
        spendIdr: mergePreferDefined(existing.spendIdr, spendIdr),
        impressions: mergePreferDefined(existing.impressions, impressions),
        clicks: mergePreferDefined(existing.clicks, clicks),
        orders: mergePreferDefined(existing.orders, orders),
        revenueIdr: mergePreferDefined(existing.revenueIdr, revenueIdr),
        videoUrl: videoUrl || existing.videoUrl,
      });
    } else {
      creativeMap.set(dedupKey, {
        date,
        campaign: resolvedCampaign,
        creative: resolvedCreative,
        spendIdr,
        impressions,
        clicks,
        orders,
        revenueIdr,
        videoUrl,
      });
    }
  }

  const dailyRecords = Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date) || a.campaign.localeCompare(b.campaign)
  );
  const creativeRecords = Array.from(creativeMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date) ||
    a.campaign.localeCompare(b.campaign) ||
    a.creative.localeCompare(b.creative)
  );

  const campaignSet = new Set<string>();
  for (const r of dailyRecords) campaignSet.add(r.campaign);
  for (const r of creativeRecords) campaignSet.add(r.campaign);

  return {
    dailyRecords,
    creativeRecords,
    campaigns: Array.from(campaignSet).sort((a, b) => a.localeCompare(b)),
    dataQuality: {
      dailyRowsRaw: params.dailyRows.length,
      dailyRowsValid,
      dailyDuplicatesCollapsed,
      dailyInvalidRowsSkipped,
      creativeRowsRaw: params.creativeRows.length,
      creativeRowsValid,
      creativeDuplicatesCollapsed,
      creativeInvalidRowsSkipped,
    },
  };
}

function shiftIsoDateDays(isoDate: string, deltaDays: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(ms)) return isoDate;
  return new Date(ms + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

export function computeKpiSummaryFromTotals(totals: {
  spendIdr: number | null;
  impressions: number | null;
  clicks: number | null;
  addToCart: number | null;
  orders: number | null;
  revenueIdr: number | null;
}): TikTokAdsKpiSummary {
  return {
    spendIdr: totals.spendIdr,
    impressions: totals.impressions,
    clicks: totals.clicks,
    addToCart: totals.addToCart,
    orders: totals.orders,
    revenueIdr: totals.revenueIdr,
    ctrPercent: safeRatio(totals.clicks, totals.impressions, 100),
    cpcIdr: safeRatio(totals.spendIdr, totals.clicks, 1),
    cpmIdr: safeRatio(totals.spendIdr, totals.impressions, 1000),
    cvrPercent: safeRatio(totals.orders, totals.clicks, 100),
    cpoIdr: safeRatio(totals.spendIdr, totals.orders, 1),
    roas: safeRatio(totals.revenueIdr, totals.spendIdr, 1),
  };
}

/**
 * Computes all TikTok Ads metrics strictly from Daily Ads totals,
 * with Creative Ads aggregated separately (never added into Daily totals).
 */
export function computeTikTokAdsView(params: {
  dailyRecords: NormalizedDailyAdRecord[];
  creativeRecords: NormalizedCreativeAdRecord[];
  range?: TikTokAdsDateRangeKey;
  campaign?: string;
}): TikTokAdsComputedView {
  const range: TikTokAdsDateRangeKey = params.range || 'all';
  const campaignFilter =
    params.campaign && params.campaign !== 'all' ? params.campaign.trim().toLowerCase() : null;

  const campaignDaily = campaignFilter
    ? params.dailyRecords.filter((r) => r.campaign.toLowerCase() === campaignFilter)
    : params.dailyRecords;
  const campaignCreative = campaignFilter
    ? params.creativeRecords.filter((r) => r.campaign.toLowerCase() === campaignFilter)
    : params.creativeRecords;

  const allDates = Array.from(new Set(campaignDaily.map((r) => r.date))).sort();
  const maxDate = allDates.length > 0 ? allDates[allDates.length - 1] : null;
  const minDateAll = allDates.length > 0 ? allDates[0] : null;

  let cutoffDate: string | null = null;
  if (maxDate && range !== 'all') {
    const windowDays = range === '7d' ? 6 : range === '14d' ? 13 : 29;
    cutoffDate = shiftIsoDateDays(maxDate, -windowDays);
  }

  const filteredDaily = cutoffDate
    ? campaignDaily.filter((r) => r.date >= cutoffDate && (!maxDate || r.date <= maxDate))
    : campaignDaily;

  const filteredCreatives = cutoffDate
    ? campaignCreative.filter((r) => r.date >= cutoffDate && (!maxDate || r.date <= maxDate))
    : campaignCreative;

  // Group Daily Ads by calendar date (Daily Ads is primary aggregation source)
  const byDate = new Map<string, NormalizedDailyAdRecord[]>();
  for (const row of filteredDaily) {
    const list = byDate.get(row.date) || [];
    list.push(row);
    byDate.set(row.date, list);
  }

  const dailySeries: AggregatedDailyPoint[] = Array.from(byDate.keys())
    .sort()
    .map((date) => {
      const rows = byDate.get(date) || [];
      return {
        date,
        spendIdr: sumNullableMetrics(rows.map((r) => r.spendIdr)),
        impressions: sumNullableMetrics(rows.map((r) => r.impressions)),
        clicks: sumNullableMetrics(rows.map((r) => r.clicks)),
        addToCart: sumNullableMetrics(rows.map((r) => r.addToCart)),
        orders: sumNullableMetrics(rows.map((r) => r.orders)),
        revenueIdr: sumNullableMetrics(rows.map((r) => r.revenueIdr)),
      };
    });

  const summary = computeKpiSummaryFromTotals({
    spendIdr: sumNullableMetrics(filteredDaily.map((r) => r.spendIdr)),
    impressions: sumNullableMetrics(filteredDaily.map((r) => r.impressions)),
    clicks: sumNullableMetrics(filteredDaily.map((r) => r.clicks)),
    addToCart: sumNullableMetrics(filteredDaily.map((r) => r.addToCart)),
    orders: sumNullableMetrics(filteredDaily.map((r) => r.orders)),
    revenueIdr: sumNullableMetrics(filteredDaily.map((r) => r.revenueIdr)),
  });

  const hasCampaignData = filteredDaily.length > 0;
  const campaignStatus: TikTokAdsCampaignStatus = hasCampaignData ? 'active' : 'pre-launch';

  // Build 4-stage Conversion Funnel from Daily Ads totals
  const maxFunnelCount =
    summary.impressions && summary.impressions > 0
      ? summary.impressions
      : Math.max(
          summary.clicks || 0,
          summary.addToCart || 0,
          summary.orders || 0
        ) || null;

  const calcRelWidth = (val: number | null): number | null => {
    if (val === null || maxFunnelCount === null || maxFunnelCount <= 0) return null;
    if (val === 0) return 0;
    return Math.max(6, Math.min(100, Math.round((val / maxFunnelCount) * 100)));
  };

  const funnel: TikTokAdsFunnelStage[] = [
    {
      id: 'impressions',
      label: 'Impressions',
      count: summary.impressions,
      rateFromPreviousPercent: null,
      rateLabel: 'Reach base',
      relativeWidthPercent: calcRelWidth(summary.impressions),
    },
    {
      id: 'clicks',
      label: 'Clicks',
      count: summary.clicks,
      rateFromPreviousPercent: safeRatio(summary.clicks, summary.impressions, 100),
      rateLabel: 'CTR',
      relativeWidthPercent: calcRelWidth(summary.clicks),
    },
    {
      id: 'add_to_cart',
      label: 'Add to Cart',
      count: summary.addToCart,
      rateFromPreviousPercent: safeRatio(summary.addToCart, summary.clicks, 100),
      rateLabel: 'Click → ATC',
      relativeWidthPercent: calcRelWidth(summary.addToCart),
    },
    {
      id: 'orders',
      label: 'Orders',
      count: summary.orders,
      rateFromPreviousPercent:
        summary.addToCart !== null && summary.addToCart > 0
          ? safeRatio(summary.orders, summary.addToCart, 100)
          : safeRatio(summary.orders, summary.clicks, 100),
      rateLabel:
        summary.addToCart !== null && summary.addToCart > 0 ? 'ATC → Order' : 'CVR',
      relativeWidthPercent: calcRelWidth(summary.orders),
    },
  ];

  // Aggregate Creative Ads separately (never merged into Daily Ads totals)
  const creativeGroups = new Map<string, NormalizedCreativeAdRecord[]>();
  for (const row of filteredCreatives) {
    const key = `${row.campaign.toLowerCase()}::${row.creative.toLowerCase()}`;
    const list = creativeGroups.get(key) || [];
    list.push(row);
    creativeGroups.set(key, list);
  }

  const creatives: AggregatedCreativePerformance[] = Array.from(creativeGroups.entries())
    .map(([key, rows]) => {
      const spendIdr = sumNullableMetrics(rows.map((r) => r.spendIdr));
      const impressions = sumNullableMetrics(rows.map((r) => r.impressions));
      const clicks = sumNullableMetrics(rows.map((r) => r.clicks));
      const orders = sumNullableMetrics(rows.map((r) => r.orders));
      const revenueIdr = sumNullableMetrics(rows.map((r) => r.revenueIdr));
      const rawUrl = rows.find((r) => r.videoUrl)?.videoUrl || null;
      const sanitized = sanitizeCreativeVideoUrl(rawUrl);
      const uniqueDays = new Set(rows.map((r) => r.date)).size;

      return {
        id: key,
        creative: rows[0].creative,
        campaign: rows[0].campaign,
        videoUrl: sanitized.url,
        videoKind: sanitized.kind,
        spendIdr,
        impressions,
        clicks,
        orders,
        revenueIdr,
        ctrPercent: safeRatio(clicks, impressions, 100),
        cpcIdr: safeRatio(spendIdr, clicks, 1),
        cvrPercent: safeRatio(orders, clicks, 100),
        roas: safeRatio(revenueIdr, spendIdr, 1),
        activeDays: uniqueDays,
      };
    })
    .sort((a, b) => (b.spendIdr ?? -1) - (a.spendIdr ?? -1) || (b.clicks ?? -1) - (a.clicks ?? -1));

  const insights = buildDataDrivenInsights({
    campaignStatus,
    summary,
    dailySeries,
    creatives,
  });

  const filteredDates = dailySeries.map((d) => d.date);
  return {
    campaignStatus,
    summary,
    dailySeries,
    funnel,
    creatives,
    insights,
    dateBounds: {
      minDate: filteredDates[0] || minDateAll,
      maxDate: filteredDates[filteredDates.length - 1] || maxDate,
      dayCount: dailySeries.length,
    },
  };
}

function buildDataDrivenInsights(params: {
  campaignStatus: TikTokAdsCampaignStatus;
  summary: TikTokAdsKpiSummary;
  dailySeries: AggregatedDailyPoint[];
  creatives: AggregatedCreativePerformance[];
}): string[] {
  const { campaignStatus, summary, dailySeries, creatives } = params;
  if (campaignStatus === 'pre-launch') {
    return [
      'Kampanye TikTok Ads berstatus Pre-launch: belum ada baris realisasi harian di tab Daily Ads.',
      'Semua rasio (CTR, CPC, CVR, ROAS) akan dihitung otomatis dari total agregasi begitu data masuk.',
      'Kreatif video iklan di tab Creative Ads akan tampil otomatis setelah materi ditayangkan.',
    ];
  }

  const notes: string[] = [];
  if ((summary.impressions !== null && summary.clicks !== null && summary.clicks > summary.impressions) || (summary.clicks !== null && summary.addToCart !== null && summary.addToCart > summary.clicks) || (summary.addToCart !== null && summary.orders !== null && summary.orders > summary.addToCart)) {
    notes.push('Tahapan funnel tidak berurutan; periksa perbedaan atribusi atau cakupan data sumber.');
  }

  if (summary.roas !== null) {
    notes.push(
      `ROAS agregat ${summary.roas.toFixed(2)}× dari ${dailySeries.length} hari tayang (${
        summary.orders !== null ? `${summary.orders.toLocaleString('id-ID')} order` : 'order belum tercatat'
      }).`
    );
  } else if (summary.spendIdr !== null && summary.clicks !== null) {
    notes.push(
      `Spend ${Math.round(summary.spendIdr).toLocaleString('id-ID')} IDR menghasilkan ${summary.clicks.toLocaleString('id-ID')} klik; atribusi revenue menunggu pembaruan sheet.`
    );
  }

  if (summary.ctrPercent !== null && summary.cpcIdr !== null) {
    notes.push(
      `Efisiensi atensi: CTR agregat ${summary.ctrPercent.toFixed(2)}% dengan rata-rata tertimbang CPC Rp${Math.round(summary.cpcIdr).toLocaleString('id-ID')}.`
    );
  } else if (summary.impressions !== null) {
    notes.push(
      `Total ${summary.impressions.toLocaleString('id-ID')} impresi tercatat pada rentang terpilih.`
    );
  }

  if (creatives.length > 0) {
    const withCtr = creatives.filter((c) => c.ctrPercent !== null);
    const best =
      withCtr.sort((a, b) => (b.ctrPercent ?? 0) - (a.ctrPercent ?? 0))[0] || creatives[0];
    if (best) {
      const perfLabel =
        best.roas !== null
          ? `ROAS ${best.roas.toFixed(2)}×`
          : best.ctrPercent !== null
          ? `CTR ${best.ctrPercent.toFixed(2)}%`
          : `${best.activeDays} hari aktif`;
      notes.push(`Kreatif teratas: "${best.creative}" (${perfLabel}).`);
    }
  } else {
    notes.push('Tab Creative Ads belum memiliki baris per kreatif pada rentang tanggal ini.');
  }

  return notes.slice(0, 3);
}
