import { verifyCronOrAdminAuth } from '../../server/editorial/auth.ts';
import { runDailyAutoPublish } from '../../server/editorial/dailyPublisher.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const auth = verifyCronOrAdminAuth(req);
  if (!auth.authorized) {
    return res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
  }

  const result = await runDailyAutoPublish();
  return res.status(result.ok ? 200 : 500).json(result);
}
