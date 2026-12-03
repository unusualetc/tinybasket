import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import {
  runBacklogCatchUp,
  runDailyAutoPublish,
} from '../../server/editorial/dailyPublisher.ts';
import { contentProvider } from '../../src/lib/notion.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const auth = verifyCronOrAdminAuth(req);
  if (!auth.authorized) {
    return res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
  }

  const body = req.body || {};

  if (body.action === 'sync-notion') {
    const syncResult = await contentProvider.syncArticlesToNotion();
    return res.status(syncResult.success ? 200 : 500).json({
      ok: syncResult.success,
      ...syncResult,
    });
  }

  if (body.action === 'catch-up') {
    const catchUpResult = await runBacklogCatchUp({
      dates: Array.isArray(body.dates) ? body.dates : undefined,
      maxArticles: typeof body.maxArticles === 'number' ? body.maxArticles : undefined,
      dryRun: Boolean(body.dryRun),
      ignoreToggle: Boolean(body.ignoreToggle),
      ignoreDailyLock: Boolean(body.ignoreDailyLock),
      forceKeywords: Array.isArray(body.forceKeywords) ? body.forceKeywords : undefined,
    });
    return res.status(catchUpResult.ok ? 200 : 500).json(catchUpResult);
  }

  const result = await runDailyAutoPublish({
    dryRun: Boolean(body.dryRun),
    ignoreToggle: Boolean(body.ignoreToggle),
    ignoreDailyLock: Boolean(body.ignoreDailyLock),
    forceKeyword: typeof body.forceKeyword === 'string' ? body.forceKeyword : undefined,
    skipBacklogRecovery: Boolean(body.skipBacklogRecovery),
  });

  return res.status(result.ok ? 200 : 500).json(result);
}
