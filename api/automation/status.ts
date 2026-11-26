import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import { getKeywordQueuePreview } from '../../server/editorial/keywordStrategy.ts';
import {
  getAutomationSettings,
  getExistingCatalogSummaries,
  getRunLogs,
  getUsedKeywords,
} from '../../server/editorial/persistenceStore.ts';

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
    return res.status(200).json({
      ok: true,
      settings,
      logs,
      stats: {
        totalCatalogArticles: catalog.length,
        availableKeywordsCount: keywordQueue.filter((k) => k.available).length,
        totalQueuedKeywords: keywordQueue.length,
      },
      keywordQueue,
    });
  } catch (err: any) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Gagal memuat status otomasi blog.',
    });
  }
}
