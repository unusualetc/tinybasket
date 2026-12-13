import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTikTokAdsDataset, computeTikTokAdsView, parseOptionalMetricNumber, sanitizeCreativeVideoUrl } from '../src/lib/tiktokAdsMetrics.ts';
import { getTikTokAdsPerformance, type TikTokAdsDataProvider } from '../server/analytics/tiktokAdsService.ts';
import handler from '../api/analytics/tiktok-ads.ts';

// Keep these provider tests isolated from any configured shared Redis instance.
for (const key of ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', 'GOOGLE_SERVICE_ACCOUNT_JSON', 'GOOGLE_SHEETS_CLIENT_EMAIL', 'GOOGLE_SHEETS_PRIVATE_KEY', 'GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON']) delete process.env[key];

const daily = (date: string, spendIdr: unknown, impressions: unknown, clicks: unknown, orders: unknown) => ({date, campaign:'A', spendIdr, impressions, clicks, addToCart: 5, orders, revenueIdr: 200});
test('aggregates totals, collapses duplicates and never adds creative totals', () => {
 const ds = normalizeTikTokAdsDataset({dailyRows:[daily('2026-12-01',100,1000,10,1), daily('2026-12-01',100,1000,10,1), daily('2026-12-02',300,1000,90,3)],creativeRows:[{date:'2026-12-01',campaign:'A',creative:'One',spendIdr:999,impressions:100,clicks:10,orders:1,revenueIdr:999,videoUrl:''}]});
 const view=computeTikTokAdsView({dailyRecords:ds.dailyRecords,creativeRecords:ds.creativeRecords});
 assert.equal(ds.dataQuality.dailyDuplicatesCollapsed,1); assert.equal(view.summary.spendIdr,400); assert.equal(view.summary.ctrPercent,5); assert.equal(view.summary.cpcIdr,4); assert.equal(view.summary.roas,1); assert.equal(view.creatives[0].spendIdr,999);
});
test('missing inputs, zero denominators, malformed metrics and unsafe URLs remain unavailable', () => {
 const ds=normalizeTikTokAdsDataset({dailyRows:[daily('2026-12-01',0,0,0,0),daily('2026-12-02','bad',10,0,0)],creativeRows:[]});
 const s=computeTikTokAdsView({dailyRecords:ds.dailyRecords,creativeRecords:[]}).summary;
 assert.equal(s.spendIdr,null); assert.equal(s.cpcIdr,null); assert.equal(s.roas,null); assert.equal(parseOptionalMetricNumber('1.250.000,50'),1250000.5); assert.equal(parseOptionalMetricNumber('-1'),null); assert.equal(sanitizeCreativeVideoUrl('http://localhost/a.mp4').url,null); assert.equal(sanitizeCreativeVideoUrl('https://user:pass@example.com/a.mp4').url,null);
});
test('unconfigured provider returns an honest empty state and no raw records', async () => {
 const provider:TikTokAdsDataProvider={providerId:'google-sheets',isConfigured:()=>false,fetchRawPerformanceData:async()=>{throw new Error('must not fetch')}};
 const res=await getTikTokAdsPerformance({provider}); assert.equal(res.syncState,'unconfigured'); assert.equal(res.summary.spendIdr,null); assert.equal('dailyRecords' in res,false);
});

test('temporary provider errors are reported without fabricated metrics', async () => {
 const provider:TikTokAdsDataProvider={providerId:'google-sheets',isConfigured:()=>true,fetchRawPerformanceData:async()=>{throw new Error('offline')}};
 const res=await getTikTokAdsPerformance({provider}); assert.equal(res.syncState,'error'); assert.equal(res.summary.orders,null);
});

test('Vercel handler accepts GET and rejects other methods without exposing secrets', async () => {
 const headers: Record<string, string> = {};
 let status = 0;
 let body: unknown;
 const res = { setHeader: (key: string, value: string) => { headers[key] = value; }, status: (value: number) => { status = value; return res; }, json: (value: unknown) => { body = value; return res; } };
 await handler({ method: 'POST', query: {} }, res);
 assert.equal(status, 405);
 assert.deepEqual(body, { error: 'Method not allowed' });
 assert.equal(headers['Cache-Control'], 'no-store');
 await handler({ method: 'GET', query: { range: '7d' } }, res);
 assert.equal(status, 200);
 assert.equal((body as { syncState: string }).syncState, 'unconfigured');
 assert.equal((body as { selectedRange: string }).selectedRange, '7d');
 assert.doesNotMatch(JSON.stringify(body), /private.key|access.token/i);
});

test('empty, live, cached and stale-on-error snapshots are distinguishable', async () => {
 let mode: 'empty' | 'live' | 'error' = 'empty';
 const provider: TikTokAdsDataProvider = {
  providerId: 'google-sheets', isConfigured: () => true,
  fetchRawPerformanceData: async () => {
   if (mode === 'error') throw new Error('offline');
   return { provider: 'google-sheets', dailyRows: mode === 'empty' ? [] : [daily('2026-12-01', 100, 1000, 10, 1)], creativeRows: [], fetchedAtIso: '2026-12-01T00:00:00.000Z' };
  },
 };
 const empty = await getTikTokAdsPerformance({ provider });
 assert.equal(empty.syncState, 'pre-launch');
 assert.equal(empty.summary.orders, null);
 mode = 'live';
 const live = await getTikTokAdsPerformance({ provider, forceRefresh: true });
 assert.equal(live.syncState, 'live');
 assert.equal(live.summary.orders, 1);
 const cached = await getTikTokAdsPerformance({ provider });
 assert.equal(cached.syncState, 'cached');
 mode = 'error';
 const originalNow = Date.now;
 try {
  Date.now = () => originalNow() + 16_000;
  const stale = await getTikTokAdsPerformance({ provider, forceRefresh: true });
  assert.equal(stale.syncState, 'stale-backup');
  assert.equal(stale.summary.orders, 1);
 } finally { Date.now = originalNow; }
});
