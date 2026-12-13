import { getTikTokAdsPerformance } from '../../server/analytics/tiktokAdsService.ts';
import type { TikTokAdsDateRangeKey } from '../../src/lib/tiktokAdsMetrics.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const range = typeof req.query?.range === 'string' && ['all', '7d', '14d', '30d'].includes(req.query.range)
    ? req.query.range as TikTokAdsDateRangeKey : 'all';
  const campaign = typeof req.query?.campaign === 'string' ? req.query.campaign.slice(0, 200) : undefined;
  try {
    return res.status(200).json(await getTikTokAdsPerformance({ range, campaign }));
  } catch {
    return res.status(503).json({ error: 'Performance data temporarily unavailable' });
  }
}
