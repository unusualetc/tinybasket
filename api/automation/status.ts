import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import {
  EDITORIAL_MODEL_CANDIDATES,
  FALLBACK_EDITORIAL_MODELS,
  PRIMARY_EDITORIAL_MODEL,
  prioritizeEditorialModels,
  resolveRuntimeExecutionConfig,
} from '../../server/editorial/articleGenerator.ts';
import { findMissedScheduleDates } from '../../server/editorial/dailyPublisher.ts';
import { getKeywordQueuePreview } from '../../server/editorial/keywordStrategy.ts';
import {
  buildHybridEditorialStatusSummary,
  getAutomationSettings,
  getExistingCatalogSummaries,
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
    const [settings, logs, catalog, usedKeywords, modelStats] = await Promise.all([
      getAutomationSettings(),
      getRunLogs(50),
      getExistingCatalogSummaries(),
      getUsedKeywords(),
      getModelPerformanceStats(),
    ]);

    const runtimeConfig = resolveRuntimeExecutionConfig();
    const prioritizedOrder = prioritizeEditorialModels(
      EDITORIAL_MODEL_CANDIDATES,
      modelStats
    ).map((c) => c.model);

    const occupancy = await getScheduleOccupancy({ catalog, logs });
    const keywordQueue = getKeywordQueuePreview(occupancy.enrichedCatalog, usedKeywords);
    const remainingKeywordQueue = keywordQueue.filter((k) => k.available);
    const missedScheduleDates = findMissedScheduleDates({
      todayWIB: getTodayDateWIB(),
      completedSchedules: occupancy.completed,
      heldDrafts: occupancy.heldDrafts,
      logs,
      includeTodayIfAfter8WIB: true,
    });
    const pendingEditorialReviewDates = Array.from(occupancy.heldDrafts.values());
    const lastSuccessfulPublication = await getLastSuccessfulPublication(
      occupancy.enrichedCatalog
    );

    const hybridEditorial = buildHybridEditorialStatusSummary(
      occupancy.enrichedCatalog,
      logs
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
      pendingEditorialReviewDates,
      logs: logs.slice(0, 30),
      stats: {
        totalCatalogArticles: occupancy.enrichedCatalog.length,
        availableKeywordsCount: remainingKeywordQueue.length,
        remainingKeywordsCount: remainingKeywordQueue.length,
        totalQueuedKeywords: keywordQueue.length,
        missedSchedulesCount: missedScheduleDates.length,
        pendingEditorialReviewCount: pendingEditorialReviewDates.length,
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
