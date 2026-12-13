import React, { useEffect, useState } from 'react';
import type { SlideRenderProps } from './EditorialShared';
import type { TikTokAdsApiResponse, TikTokAdsDateRangeKey } from '../../lib/tiktokAdsMetrics';
import './tiktokAds.css';

type Metric = 'spendIdr' | 'impressions' | 'clicks' | 'orders' | 'revenueIdr';
const metrics: [Metric, string][] = [['spendIdr','Spend'], ['impressions','Impressions'], ['clicks','Clicks'], ['orders','Orders'], ['revenueIdr','Revenue']];
const num = (v: number | null | undefined, decimals = 0) => v == null ? '—' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(v);
const money = (v: number | null | undefined) => v == null ? '—' : `Rp ${num(v)}`;
const pct = (v: number | null | undefined) => v == null ? '—' : `${num(v, 2)}%`;
const date = (v: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${v}T00:00:00Z`));

function Counter({value, kind}: {value: number | null | undefined; kind?: 'money' | 'pct' | 'roas'}) {
  const [display, setDisplay] = useState<number | null>(null);
  useEffect(() => {
    if (value == null) { setDisplay(null); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDisplay(value); return; }
    let frame = 0; const start = performance.now();
    const tick = (now: number) => { const t = Math.min(1, (now - start) / 650); setDisplay(value * (1 - Math.pow(1 - t, 3))); if (t < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{kind === 'money' ? money(display) : kind === 'pct' ? pct(display) : kind === 'roas' ? display == null ? '—' : `${num(display, 2)}×` : num(display)}</>;
}

export const SlideTikTokAdsPerformance: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [data, setData] = useState<TikTokAdsApiResponse | null>(null);
  const [campaign, setCampaign] = useState('all');
  const [range, setRange] = useState<TikTokAdsDateRangeKey>('all');
  const [metric, setMetric] = useState<Metric>('spendIdr');
  const [error, setError] = useState(false);
  const [selectedCreative, setSelectedCreative] = useState<string | null>(null);
  useEffect(() => {
    if (!isActive) return;
    const controller = new AbortController();
    setError(false);
    setData(null);
    const query = new URLSearchParams({ range, campaign });
    fetch(`/api/analytics/tiktok-ads?${query}`, { signal: controller.signal }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(setData).catch(e => { if (e.name !== 'AbortError') setError(true); });
    return () => controller.abort();
  }, [isActive, campaign, range]);
  const summary = data?.summary;
  const kpis: [string, number | null | undefined, 'money' | 'pct' | 'roas' | undefined][] = [
    ['Total Ad Spend',summary?.spendIdr,'money'], ['Impressions',summary?.impressions,undefined], ['CTR',summary?.ctrPercent,'pct'], ['CPC',summary?.cpcIdr,'money'], ['Orders',summary?.orders,undefined], ['ROAS',summary?.roas,'roas']
  ];
  const points = data?.dailySeries ?? [];
  const values = points.map(p => p[metric]).filter((v): v is number => v !== null);
  const max = Math.max(1, ...values);
  const status = error ? 'Connection Error' : !data ? 'Connecting' : ({ live: 'Synced', cached: 'Cached', 'stale-backup': 'Last saved snapshot', 'pre-launch': 'Pre-launch', unconfigured: 'Not Connected', error: 'Connection Error' } as const)[data.syncState];
  const creative = data?.creatives.find(c => c.id === selectedCreative) ?? data?.creatives[0];
  const period = data?.dateBounds.minDate && data.dateBounds.maxDate ? `${date(data.dateBounds.minDate)} – ${date(data.dateBounds.maxDate)} ${data.dateBounds.maxDate.slice(0,4)}` : 'Awaiting campaign data';
  return <div className="ads-slide" data-interactive="true">
    <header className="ads-header"><div><div className="ads-eyebrow">SOBATBUNDA <span>/</span> PAID MEDIA EXPERIMENT</div><h2>From Attention <em>to Action.</em></h2><p>TikTok Ads — Campaign Performance</p></div><div className="ads-controls"><span className="ads-status"><i />{status}</span><div><label><span className="ads-sr">Campaign</span><select value={campaign} onChange={e => setCampaign(e.target.value)}><option value="all">All campaigns</option>{data?.campaigns.map(c => <option key={c} value={c}>{c}</option>)}</select></label><label><span className="ads-sr">Date range</span><select value={range} onChange={e => setRange(e.target.value as TikTokAdsDateRangeKey)}><option value="all">All time</option><option value="30d">Last 30 days</option><option value="14d">Last 14 days</option><option value="7d">Last 7 days</option></select></label></div></div></header>
    <section className="ads-kpis" aria-label="Campaign key metrics">{kpis.map(([label,value,kind],i) => <div key={label} className="ads-kpi"><span>{String(i+1).padStart(2,'0')} / {label}</span><strong><Counter value={value} kind={kind}/></strong></div>)}</section>
    <div className="ads-content"><section className="ads-chart ads-panel"><div className="ads-panel-head"><div><span className="ads-index">01 / PERFORMANCE OVER TIME</span><h3>Daily momentum</h3></div><div className="ads-switches" aria-label="Chart metric">{metrics.map(([id,label]) => <button type="button" key={id} aria-pressed={metric === id} onClick={() => setMetric(id)}>{label}</button>)}</div></div>
      {values.length ? <div className="ads-graph"><div className="ads-graph-max">{metric === 'spendIdr' || metric === 'revenueIdr' ? money(max) : num(max)}</div><div className="ads-bars">{points.map(p => {const value = p[metric]; return <div className="ads-bar-wrap" key={p.date} tabIndex={0} aria-label={`${date(p.date)}: ${value == null ? 'unavailable' : metric === 'spendIdr' || metric === 'revenueIdr' ? money(value) : num(value)}`}><div className="ads-tooltip">{date(p.date)} · {value == null ? '—' : metric === 'spendIdr' || metric === 'revenueIdr' ? money(value) : num(value)}</div><div className="ads-bar" style={{height: value == null ? '0%' : `${Math.max(value === 0 ? 1 : 2, value/max*100)}%`}} /></div>})}</div><div className="ads-axis"><span>{date(points[0].date)}</span><span>{date(points[points.length-1].date)}</span></div></div> : <div className="ads-empty"><span>↗</span><strong>Waiting for the first signal.</strong><p>Daily performance will appear when verified campaign data is available.</p></div>}
    </section><section className="ads-funnel ads-panel"><span className="ads-index">02 / THE CONVERSION PATH</span><h3>From reach to response</h3><div className="ads-funnel-list">{(data?.funnel ?? [{id:'impressions',label:'Impressions',count:null,relativeWidthPercent:null,rateFromPreviousPercent:null,rateLabel:''},{id:'clicks',label:'Clicks',count:null,relativeWidthPercent:null,rateFromPreviousPercent:null,rateLabel:'CTR'},{id:'add_to_cart',label:'Add to Cart',count:null,relativeWidthPercent:null,rateFromPreviousPercent:null,rateLabel:'Click → ATC'},{id:'orders',label:'Orders',count:null,relativeWidthPercent:null,rateFromPreviousPercent:null,rateLabel:'ATC → Order'}]).map((stage,i) => <div className="ads-funnel-row" key={stage.id}><div><span>{stage.label}</span><b>{num(stage.count)}</b></div><small>{i > 0 ? `${stage.rateLabel} ${pct(stage.rateFromPreviousPercent)}` : 'Exposure'}</small></div>)}</div></section>
    <section className="ads-creative ads-panel"><div className="ads-creative-head"><span className="ads-index">03 / CREATIVE PERFORMANCE</span><h3>The work behind the numbers</h3></div><div className="ads-creative-body"><div className="ads-phone" aria-label="Ad creative preview"><div className="ads-phone-screen">{creative?.videoKind === 'direct-video' && creative.videoUrl ? <video key={creative.videoUrl} controls preload="none" playsInline src={creative.videoUrl} aria-label={creative.creative}/> : creative?.videoUrl ? <a href={creative.videoUrl} target="_blank" rel="noopener noreferrer">Open creative &rarr;</a> : <div className="ads-phone-placeholder"><span>+</span><strong>Creative<br/>coming soon</strong><small>Real ad video will appear here</small></div>}</div></div><div className="ads-creative-details">{creative ? <><span className="ads-creative-label">FEATURED CREATIVE</span><h4>{creative.creative}</h4><p className="ads-campaign">{creative.campaign}</p><dl><div><dt>CTR</dt><dd>{pct(creative.ctrPercent)}</dd></div><div><dt>CPC</dt><dd>{money(creative.cpcIdr)}</dd></div><div><dt>Orders</dt><dd>{num(creative.orders)}</dd></div><div><dt>ROAS</dt><dd>{creative.roas == null ? '\u2014' : num(creative.roas,2) + '\u00d7'}</dd></div></dl>{(data?.creatives.length ?? 0) > 1 && <label className="ads-creative-select">Choose creative<select value={creative.id} onChange={e => setSelectedCreative(e.target.value)}>{data?.creatives.map(c => <option key={c.id} value={c.id}>{c.creative} / {c.campaign}</option>)}</select></label>}</> : <><span className="ads-creative-label">THE NEXT CHAPTER</span><h4>Made for real moments.</h4><p className="ads-creative-copy">No creatives recorded yet. Actual ad videos and their performance will appear here when available.</p></>}</div></div></section></div>
    <aside className="ads-insight"><span className="ads-index">04 / CAMPAIGN NOTES</span><p>{data?.insights[0] || (error ? 'Data connection is temporarily unavailable.' : 'Insights will follow verified campaign activity.')}</p></aside>
    <footer className="ads-footer"><span>Source: Google Sheets · Daily Ads & Creative Ads</span><span>Last sync: {data?.lastSyncedAtIso ? new Date(data.lastSyncedAtIso).toLocaleString('id-ID') : '—'} · {period}</span><span>Results reflect source attribution; not proof of causality.</span></footer>
  </div>;
};
