import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import {
  EDITORIAL_MODEL_CANDIDATES,
  FALLBACK_EDITORIAL_MODELS,
  PRIMARY_EDITORIAL_MODEL,
  prioritizeEditorialModels,
  resolveRuntimeExecutionConfig,
} from '../../server/editorial/articleGenerator.ts';
import { findMissedScheduleDates } from '../../server/editorial/dailyPublisher.ts';
import {
  CURATED_KEYWORD_QUEUE,
  getKeywordQueuePreview,
  KEYWORD_REPLENISH_THRESHOLD,
} from '../../server/editorial/keywordStrategy.ts';
import { auditExistingArticleInventory } from '../../server/editorial/seoAuditor.ts';
import {
  buildEditorialStatisticsSummary,
  buildHybridEditorialStatusSummary,
  getAutomationSettings,
  getDiscoveredKeywords,
  getExistingCatalogSummaries,
  getKeywordReplenishMeta,
  getLastSuccessfulPublication,
  getModelPerformanceStats,
  getRunLogs,
  getScheduleOccupancy,
  getUsedKeywords,
} from '../../server/editorial/persistenceStore.ts';
import { getTodayDateWIB } from '../../src/lib/articleSort.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const auth = verifyCronOrAdminAuth(req);
  if (!auth.authorized) {
    return res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
  }

  try {
    const [
      settings,
      logs,
      catalog,
      usedKeywords,
      modelStats,
      discoveredKeywords,
      keywordReplenishMeta,
    ] = await Promise.all([
      getAutomationSettings(),
      getRunLogs(50),
      getExistingCatalogSummaries(),
      getUsedKeywords(),
      getModelPerformanceStats(),
      getDiscoveredKeywords().catch(() => []),
      getKeywordReplenishMeta().catch(() => ({})),
    ]);

    const runtimeConfig = resolveRuntimeExecutionConfig();
    const prioritizedOrder = prioritizeEditorialModels(
      EDITORIAL_MODEL_CANDIDATES,
      modelStats
    ).map((c) => c.model);

    const occupancy = await getScheduleOccupancy({ catalog, logs });
    const keywordQueue = getKeywordQueuePreview(
      occupancy.enrichedCatalog,
      usedKeywords,
      discoveredKeywords
    );
    const remainingKeywordQueue = keywordQueue.filter((k) => k.available);
    const missedScheduleDates = findMissedScheduleDates({
      todayWIB: getTodayDateWIB(),
      completedSchedules: occupancy.completed,
      heldDrafts: occupancy.heldDrafts,
      logs,
      includeTodayIfAfter8WIB: true,
    });
    const lastSuccessfulPublication = await getLastSuccessfulPublication(
      occupancy.enrichedCatalog
    );

    const hybridEditorial = buildHybridEditorialStatusSummary(
      occupancy.enrichedCatalog,
      logs
    );

    const statsSummary = buildEditorialStatisticsSummary({
      occupancy,
      hybridEditorial,
      missedScheduleDates,
      availableKeywordsCount: remainingKeywordQueue.length,
      totalQueuedKeywords: keywordQueue.length,
    });

    const contentAudit = auditExistingArticleInventory(occupancy.enrichedCatalog);
    const decisionCounts = keywordQueue.reduce(
      (acc, k) => {
        const d = (k.contentDecision || 'NEW') as 'NEW' | 'UPDATE' | 'MERGE' | 'HOLD';
        acc[d] = (acc[d] || 0) + 1;
        return acc;
      },
      { NEW: 0, UPDATE: 0, MERGE: 0, HOLD: 0 }
    );

    return res.status(200).json({
      ok: true,
      settings,
      runtimeConfig,
      hybridEditorial,
      models: {
        primary: PRIMARY_EDITORIAL_MODEL,
        fallbacks: [...FALLBACK_EDITORIAL_MODELS],
        prioritizedOrder,
        freeTierOnly: true,
        candidates: EDITORIAL_MODEL_CANDIDATES.map((c) => ({
          model: c.model,
          role: c.role,
          family: c.family,
          freeTierCompatible: c.freeTierCompatible,
        })),
        performanceStats: modelStats,
      },
      lastSuccessfulPublication,
      missedScheduleDates,
      pendingEditorialReviewDates: statsSummary.pendingEditorialReviewDates,
      scheduleStatus: statsSummary.scheduleStatus,
      logs: logs.slice(0, 30),
      stats: statsSummary.stats,
      contentAudit: {
        auditedAtIso: contentAudit.auditedAtIso,
        totalPublishedArticles: contentAudit.totalPublishedArticles,
        categoryDistribution: contentAudit.categoryDistribution,
        protectedClustersCovered: contentAudit.protectedClustersCovered,
        articlesMissingFocusKeyword: contentAudit.articlesMissingFocusKeyword,
        cannibalizationPairsCount: contentAudit.cannibalizationPairs.length,
        topCannibalizationPairs: contentAudit.cannibalizationPairs.slice(0, 10),
      },
      keywordSupply: {
        threshold: KEYWORD_REPLENISH_THRESHOLD,
        curatedCount: CURATED_KEYWORD_QUEUE.length,
        discoveredCount: discoveredKeywords.length,
        availableCount: remainingKeywordQueue.length,
        lowSupply: remainingKeywordQueue.length <= KEYWORD_REPLENISH_THRESHOLD,
        decisionCounts,
        replenishMeta: keywordReplenishMeta,
      },
      remainingKeywordQueue,
      keywordQueue,
    });
  } catch (err: any) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Gagal memuat status otomasi blog.',
    });
  }
}
