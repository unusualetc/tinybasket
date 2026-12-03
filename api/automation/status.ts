import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import {
  EDITORIAL_MODEL_CANDIDATES,
  FALLBACK_EDITORIAL_MODELS,
  PRIMARY_EDITORIAL_MODEL,
} from '../../server/editorial/articleGenerator.ts';
import { findMissedScheduleDates } from '../../server/editorial/dailyPublisher.ts';
import { getKeywordQueuePreview } from '../../server/editorial/keywordStrategy.ts';
import {
  getAutomationSettings,
  getCompletedScheduleDates,
  getExistingCatalogSummaries,
  getLastSuccessfulPublication,
  getRunLogs,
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
    const [settings, logs, catalog, usedKeywords] = await Promise.all([
      getAutomationSettings(),
      getRunLogs(30),
      getExistingCatalogSummaries(),
      getUsedKeywords(),
    ]);

    const keywordQueue = getKeywordQueuePreview(catalog, usedKeywords);
    const remainingKeywordQueue = keywordQueue.filter((k) => k.available);
    const completedSchedules = await getCompletedScheduleDates(catalog);
    const missedScheduleDates = findMissedScheduleDates({
      todayWIB: getTodayDateWIB(),
      completedSchedules,
      includeTodayIfAfter8WIB: true,
    });
    const lastSuccessfulPublication = await getLastSuccessfulPublication(catalog);

    return res.status(200).json({
      ok: true,
      settings,
      models: {
        primary: PRIMARY_EDITORIAL_MODEL,
        fallbacks: [...FALLBACK_EDITORIAL_MODELS],
        freeTierOnly: true,
        candidates: EDITORIAL_MODEL_CANDIDATES.map((c) => ({
          model: c.model,
          role: c.role,
          family: c.family,
          freeTierCompatible: c.freeTierCompatible,
        })),
      },
      lastSuccessfulPublication,
      missedScheduleDates,
      logs,
      stats: {
        totalCatalogArticles: catalog.length,
        availableKeywordsCount: remainingKeywordQueue.length,
        remainingKeywordsCount: remainingKeywordQueue.length,
        totalQueuedKeywords: keywordQueue.length,
        missedSchedulesCount: missedScheduleDates.length,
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
