import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import type { TikTokAdsApiResponse, TikTokAdsDateRangeKey } from '../../lib/tiktokAdsMetrics';
import './tiktokAds.css';

type Metric = 'spendIdr' | 'impressions' | 'clicks' | 'orders' | 'revenueIdr';
const metrics: [Metric, string][] = [
  ['spendIdr', 'Spend'],
  ['impressions', 'Impressions'],
  ['clicks', 'Clicks'],
  ['orders', 'Orders'],
  ['revenueIdr', 'Revenue'],
];

const TIKTOK_CONCEPTS = [
  {
    id: 'tt-demo',
    tabLabel: 'Demo Tekstur',
    angle: 'Edukasi tekstur 6M+ vs 8M+',
    purpose: 'Kenalkan perbedaan abon halus dan kremesan tabur',
    audience: 'Orang tua bayi 6–12 bulan',
    destination: '/shop',
    action: 'Lihat varian produk',
    hookText: 'Baru mulai MPASI? Cek beda tekstur abon vs kremesan.',
    ctaLabel: 'Lihat Katalog',
    image: KEYNOTE_ASSETS.bikinWaktuMakanSeru,
    beats: [
      { time: '0–3 dtk', role: 'Hook', visual: 'Close-up sendok bayi & bubur hangat.', copy: 'Baru mulai MPASI? Jangan salah pilih tekstur.' },
      { time: '3–12 dtk', role: 'Demo', visual: 'Tabur Abon 6M+ halus vs Kremesan 8M+ lembut.', copy: 'Abon lumer untuk 6M+, kremesan kriuk untuk 8M+.' },
      { time: '12–18 dtk', role: 'CTA', visual: 'Tampilan 2 varian di katalog SobatBunda.', copy: 'Cek ukuran 50g–125g di katalog /shop.' },
    ],
  },
  {
    id: 'tt-gtm',
    tabLabel: 'Solusi GTM',
    angle: 'Cerita praktis saat anak pilih-pilih',
    purpose: 'Bantu atasi kebingungan menu tanpa stres',
    audience: 'Orang tua fase GTM 8–24 bulan',
    destination: '/artikel/*',
    action: 'Baca panduan & kuis MPASI',
    hookText: 'Anak bosan bubur polos? Coba rotasi aroma protein.',
    ctaLabel: 'Baca Panduan',
    image: KEYNOTE_ASSETS.editorialKitchen,
    beats: [
      { time: '0–3 dtk', role: 'Hook', visual: 'Reaksi bayi menolak mangkuk polos.', copy: 'Anak tutup mulut? Mungkin bosan aroma yang sama.' },
      { time: '3–12 dtk', role: 'Story', visual: 'Rotasi 3 rasa protein hewani di dapur.', copy: 'Ganti topping hati ayam, kembung, atau daging sapi.' },
      { time: '12–18 dtk', role: 'CTA', visual: 'Cuplikan halaman panduan /artikel.', copy: 'Baca tips feeding rules & kuis MPASI gratis.' },
    ],
  },
  {
    id: 'tt-bundle',
    tabLabel: 'Paket Hemat',
    angle: 'Tiga rasa dalam satu keranjang',
    purpose: 'Dorong nilai keranjang lewat bundling hemat',
    audience: 'Pengunjung katalog tanpa checkout',
    destination: '/shop/paket',
    action: 'Pilih paket bundling',
    hookText: 'Bisa coba 3 varian sekaligus, hemat hingga ~15%.',
    ctaLabel: 'Pilih Paket',
    image: KEYNOTE_ASSETS.paketBundlingShowcase,
    beats: [
      { time: '0–3 dtk', role: 'Hook', visual: 'Tiga jar tersusun rapi di meja makan.', copy: 'Beli satuan bingung rasa? Ambil 3 sekaligus.' },
      { time: '3–12 dtk', role: 'Value', visual: 'Perbandingan harga satuan vs paket web.', copy: 'Paket 3 varian mulai Rp99rb (hemat ~15%).' },
      { time: '12–18 dtk', role: 'CTA', visual: 'Arahkan ke halaman /shop/paket.', copy: 'Pilih kombinasi favorit di /shop/paket.' },
    ],
  },
] as const;

const num = (v: number | null | undefined, decimals = 0) =>
  v == null
    ? '—'
    : new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: decimals,
        minimumFractionDigits: decimals,
      }).format(v);
const money = (v: number | null | undefined) => (v == null ? '—' : `Rp ${num(v)}`);
const pct = (v: number | null | undefined) => (v == null ? '—' : `${num(v, 2)}%`);
const formatShortDate = (v: string) =>
  new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${v}T00:00:00Z`));

function Counter({
  value,
  kind,
}: {
  value: number | null | undefined;
  kind?: 'money' | 'pct' | 'roas';
}) {
  const [display, setDisplay] = useState<number | null>(null);
  useEffect(() => {
    if (value == null) {
      setDisplay(null);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 650);
      setDisplay(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      {kind === 'money'
        ? money(display)
        : kind === 'pct'
        ? pct(display)
        : kind === 'roas'
        ? display == null
          ? '—'
          : `${num(display, 2)}×`
        : num(display)}
    </>
  );
}

export const SlideTikTokAdsPerformance: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [data, setData] = useState<TikTokAdsApiResponse | null>(null);
  const [campaign, setCampaign] = useSyncedState('campaign', 'all');
  const [range, setRange] = useSyncedState<TikTokAdsDateRangeKey>('range', 'all');
  const [metric, setMetric] = useSyncedState<Metric>('metric', 'spendIdr');
  const [error, setError] = useState(false);
  const [selectedCreative, setSelectedCreative] = useSyncedState<string | null>('selectedCreative', null);
  const [activeConceptIdx, setActiveConceptIdx] = useSyncedState<number>('activeConceptIdx', 0);
  const [activeBeatIdx, setActiveBeatIdx] = useSyncedState<number>('activeBeatIdx', 0);
  const [isPlayingStory, setIsPlayingStory] = useSyncedState<boolean>('isPlayingStory', true);

  useEffect(() => {
    setActiveBeatIdx(0);
  }, [activeConceptIdx]);

  useEffect(() => {
    if (!isActive || !isPlayingStory) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveBeatIdx((prev) => (prev + 1) % 3);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isActive, isPlayingStory, activeConceptIdx]);

  useEffect(() => {
    if (!isActive) return;
    const controller = new AbortController();
    setError(false);
    setData(null);
    const query = new URLSearchParams({ range, campaign });
    fetch(`/api/analytics/tiktok-ads?${query}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setData)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(true);
      });
    return () => controller.abort();
  }, [isActive, campaign, range]);

  const points = data?.dailySeries ?? [];
  const summary = data?.summary;
  const hasLiveCampaignData =
    points.length > 0 ||
    summary?.spendIdr != null ||
    summary?.impressions != null ||
    (data?.creatives?.length ?? 0) > 0;

  const statusLabel = error
    ? 'Live Sync Stand-by'
    : !data
    ? 'Menghubungkan…'
    : (
        {
          live: 'Live Synced',
          cached: 'Cached',
          'stale-backup': 'Snapshot Terakhir',
          'pre-launch': 'Kampanye Aktif · Menunggu Sinkronisasi Data',
          unconfigured: 'Kampanye Aktif · Menunggu Sinkronisasi Data',
          error: 'Live Sync Stand-by',
        } as const
      )[data.syncState];

  if (!hasLiveCampaignData) {
    const activeConcept = TIKTOK_CONCEPTS[activeConceptIdx] || TIKTOK_CONCEPTS[0];
    const activeBeat = activeConcept.beats[activeBeatIdx] || activeConcept.beats[0];
    return (
      <div className="ads-slide ads-plan" data-interactive="true">
        <header className="ads-header">
          <div>
            <div className="ads-eyebrow">04 · Paid Media · TikTok Ads Only</div>
            <h2>
              TikTok Ads <em>Performance</em>
            </h2>
          </div>
          <div className="ads-controls">
            <span className="ads-status-note">{statusLabel}</span>
          </div>
        </header>

        <div className="ads-plan-stage">
          {/* LEFT — Visual 9:16 TikTok In-Feed Creative Storyboard Mockup */}
          <figure className="ads-plan-phone-wrap">
            <div className="ads-plan-phone" aria-label="Pratinjau storyboard video TikTok Ads">
              <div className="ads-plan-screen">
                <img
                  key={`${activeConcept.id}-${activeBeatIdx}`}
                  src={activeConcept.image}
                  alt={`Ilustrasi konsep iklan TikTok: ${activeConcept.tabLabel}`}
                  referrerPolicy="no-referrer"
                  className={`ads-plan-beat-img is-beat-${activeBeatIdx}`}
                />
                <div className="ads-plan-scrim" aria-hidden="true" />

                {/* 3-Beat Story Progress Bars */}
                <div className="ads-plan-storybars" aria-hidden="true">
                  {activeConcept.beats.map((b, i) => (
                    <span
                      key={b.time}
                      className={`ads-plan-storybar ${i < activeBeatIdx ? 'is-done' : ''} ${i === activeBeatIdx ? 'is-active' : ''}`}
                    >
                      <i className={isPlayingStory && i === activeBeatIdx ? 'is-running' : ''} />
                    </span>
                  ))}
                </div>

                <div className="ads-plan-adtag">
                  Kreatif · {activeBeat.time}
                </div>
                <div key={activeBeat.role} className="ads-plan-overlay ads-plan-overlay-anim">
                  <div className="ads-plan-account">@sobatbunda.ofc · {activeBeat.role}</div>
                  <p className="ads-plan-hook">{activeBeat.copy}</p>
                  <div className={`ads-plan-cta ${activeBeatIdx === 2 ? 'is-pulse' : ''}`}>
                    {activeConcept.ctaLabel} →
                  </div>
                </div>
              </div>
            </div>
            <figcaption className="ads-plan-caption">
              Materi kreatif kampanye TikTok Ads · menunggu sinkronisasi data performa
            </figcaption>
          </figure>

          {/* RIGHT — Angle Selector, Interactive 3-Beat Storyboard & Concise Brief */}
          <section className="ads-plan-brief" aria-label="Rencana sudut kreatif TikTok Ads">
            <div className="ads-plan-tabs-row">
              <div className="ads-plan-tabs" role="tablist" aria-label="Pilih konsep TikTok Ads">
                {TIKTOK_CONCEPTS.map((item, idx) => {
                  const selected = idx === activeConceptIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveConceptIdx(idx)}
                      className={`ads-plan-tab ${selected ? 'is-selected' : ''}`}
                    >
                      {item.tabLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="ads-plan-play-btn"
                onClick={() => setIsPlayingStory((p) => !p)}
                aria-pressed={!isPlayingStory}
                aria-label={isPlayingStory ? 'Jeda urutan beat' : 'Putar urutan beat'}
              >
                {isPlayingStory ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isPlayingStory ? 'Jeda' : 'Putar'}</span>
              </button>
            </div>

            {/* Interactive 3-Beat Storyboard Strip */}
            <div className="ads-storyboard-strip" role="tablist" aria-label="Urutan beat video iklan">
              {activeConcept.beats.map((b, idx) => {
                const selected = idx === activeBeatIdx;
                return (
                  <button
                    key={b.time}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setActiveBeatIdx(idx);
                      setIsPlayingStory(false);
                    }}
                    className={`ads-beat-card ${selected ? 'is-selected' : ''}`}
                  >
                    <span className="ads-beat-time">{b.time}</span>
                    <strong>{b.role}</strong>
                    <small>{b.visual}</small>
                  </button>
                );
              })}
            </div>

            <dl className="ads-plan-facts">
              <div>
                <dt>Audiens</dt>
                <dd>{activeConcept.audience}</dd>
              </div>
              <div>
                <dt>Pendekatan</dt>
                <dd>{activeConcept.angle}</dd>
              </div>
              <div>
                <dt>Halaman Tujuan</dt>
                <dd>{activeConcept.destination} — {activeConcept.action}</dd>
              </div>
            </dl>

            <div className="ads-plan-pipeline" aria-label="Status tahap kampanye TikTok Ads">
              <span className="is-done">Plan: Siap</span>
              <span aria-hidden="true">·</span>
              <span className="is-done">Tracking: Siap</span>
              <span aria-hidden="true">·</span>
              <span className="is-done">Execution: Kampanye telah berjalan</span>
              <span aria-hidden="true">·</span>
              <span>Hasil: Menunggu ekspor metrik</span>
            </div>
          </section>
        </div>

        <footer className="ads-footer">
          <span>Sinkronisasi otomatis Google Sheets saat rekaman harian tersedia</span>
          <span>Tanpa angka spend, klik, atau ROAS fiktif</span>
        </footer>
      </div>
    );
  }

  const kpis: [string, number | null | undefined, 'money' | 'pct' | 'roas' | undefined][] = [
    ['Total Ad Spend', summary?.spendIdr, 'money'],
    ['Impressions', summary?.impressions, undefined],
    ['CTR', summary?.ctrPercent, 'pct'],
    ['CPC', summary?.cpcIdr, 'money'],
    ['Orders', summary?.orders, undefined],
    ['ROAS', summary?.roas, 'roas'],
  ];
  const values = points.map((p) => p[metric]).filter((v): v is number => v !== null);
  const max = Math.max(1, ...values);
  const creative = data?.creatives.find((c) => c.id === selectedCreative) ?? data?.creatives[0];
  const period =
    data?.dateBounds.minDate && data.dateBounds.maxDate
      ? `${formatShortDate(data.dateBounds.minDate)} – ${formatShortDate(data.dateBounds.maxDate)} ${data.dateBounds.maxDate.slice(0, 4)}`
      : 'Menunggu data kampanye';

  return (
    <div className="ads-slide" data-interactive="true">
      <header className="ads-header">
        <div>
          <div className="ads-eyebrow">04 · Paid Media · TikTok Ads</div>
          <h2>
            TikTok Ads <em>Performance</em>
          </h2>
          <p>TikTok Ads — Performa Kampanye Aktual</p>
        </div>
        <div className="ads-controls">
          <span className="ads-status-note">
            · {statusLabel}
          </span>
          <div>
            <label>
              <span className="ads-sr">Campaign</span>
              <select value={campaign} onChange={(e) => setCampaign(e.target.value)}>
                <option value="all">Semua kampanye</option>
                {data?.campaigns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="ads-sr">Date range</span>
              <select
                value={range}
                onChange={(e) => setRange(e.target.value as TikTokAdsDateRangeKey)}
              >
                <option value="all">Semua periode</option>
                <option value="30d">30 hari terakhir</option>
                <option value="14d">14 hari terakhir</option>
                <option value="7d">7 hari terakhir</option>
              </select>
            </label>
          </div>
        </div>
      </header>
      <section className="ads-kpis" aria-label="Campaign key metrics">
        {kpis.map(([label, value, kind], i) => (
          <div key={label} className="ads-kpi">
            <span>
              {String(i + 1).padStart(2, '0')} / {label}
            </span>
            <strong>
              <Counter value={value} kind={kind} />
            </strong>
          </div>
        ))}
      </section>
      <div className="ads-content">
        <section className="ads-chart ads-panel">
          <div className="ads-panel-head">
            <div>
              <span className="ads-index">01 / PERFORMANCE OVER TIME</span>
              <h3>Momentum harian</h3>
            </div>
            <div className="ads-switches" aria-label="Chart metric">
              {metrics.map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={metric === id}
                  onClick={() => setMetric(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {values.length ? (
            <div className="ads-graph">
              <div className="ads-graph-max">
                {metric === 'spendIdr' || metric === 'revenueIdr' ? money(max) : num(max)}
              </div>
              <div className="ads-bars">
                {points.map((p) => {
                  const value = p[metric];
                  return (
                    <div
                      className="ads-bar-wrap"
                      key={p.date}
                      tabIndex={0}
                      aria-label={`${formatShortDate(p.date)}: ${
                        value == null
                          ? 'unavailable'
                          : metric === 'spendIdr' || metric === 'revenueIdr'
                          ? money(value)
                          : num(value)
                      }`}
                    >
                      <div className="ads-tooltip">
                        {formatShortDate(p.date)} ·{' '}
                        {value == null
                          ? '—'
                          : metric === 'spendIdr' || metric === 'revenueIdr'
                          ? money(value)
                          : num(value)}
                      </div>
                      <div
                        className="ads-bar"
                        style={{
                          height: value == null ? '0%' : `${Math.max(value === 0 ? 1 : 2, (value / max) * 100)}%`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="ads-axis">
                <span>{formatShortDate(points[0].date)}</span>
                <span>{formatShortDate(points[points.length - 1].date)}</span>
              </div>
            </div>
          ) : (
            <div className="ads-empty">
              <span>↗</span>
              <strong>Menunggu sinyal pertama.</strong>
              <p>Grafik harian muncul otomatis saat data kampanye terverifikasi tersedia.</p>
            </div>
          )}
        </section>
        <section className="ads-funnel ads-panel">
          <span className="ads-index">02 / THE CONVERSION PATH</span>
          <h3>Dari jangkauan ke aksi</h3>
          <div className="ads-funnel-list">
            {(
              data?.funnel ?? [
                { id: 'impressions', label: 'Impressions', count: null, relativeWidthPercent: null, rateFromPreviousPercent: null, rateLabel: '' },
                { id: 'clicks', label: 'Clicks', count: null, relativeWidthPercent: null, rateFromPreviousPercent: null, rateLabel: 'CTR' },
                { id: 'add_to_cart', label: 'Add to Cart', count: null, relativeWidthPercent: null, rateFromPreviousPercent: null, rateLabel: 'Click → ATC' },
                { id: 'orders', label: 'Orders', count: null, relativeWidthPercent: null, rateFromPreviousPercent: null, rateLabel: 'ATC → Order' },
              ]
            ).map((stage, i) => (
              <div className="ads-funnel-row" key={stage.id}>
                <div>
                  <span>{stage.label}</span>
                  <b>{num(stage.count)}</b>
                </div>
                <small>{i > 0 ? `${stage.rateLabel} ${pct(stage.rateFromPreviousPercent)}` : 'Exposure'}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="ads-creative ads-panel">
          <div className="ads-creative-head">
            <span className="ads-index">03 / CREATIVE PERFORMANCE</span>
            <h3>Karya di balik angka</h3>
          </div>
          <div className="ads-creative-body">
            <div className="ads-phone" aria-label="Ad creative preview">
              <div className="ads-phone-screen">
                {creative?.videoKind === 'direct-video' && creative.videoUrl ? (
                  <video
                    key={creative.videoUrl}
                    controls
                    preload="none"
                    playsInline
                    src={creative.videoUrl}
                    aria-label={creative.creative}
                  />
                ) : creative?.videoUrl ? (
                  <a href={creative.videoUrl} target="_blank" rel="noopener noreferrer">
                    Open creative &rarr;
                  </a>
                ) : (
                  <div className="ads-phone-placeholder">
                    <span>+</span>
                    <strong>
                      Creative
                      <br />
                      coming soon
                    </strong>
                    <small>Video iklan aktual tampil di sini</small>
                  </div>
                )}
              </div>
            </div>
            <div className="ads-creative-details">
              {creative ? (
                <>
                  <span className="ads-creative-label">FEATURED CREATIVE</span>
                  <h4>{creative.creative}</h4>
                  <p className="ads-campaign">{creative.campaign}</p>
                  <dl>
                    <div>
                      <dt>CTR</dt>
                      <dd>{pct(creative.ctrPercent)}</dd>
                    </div>
                    <div>
                      <dt>CPC</dt>
                      <dd>{money(creative.cpcIdr)}</dd>
                    </div>
                    <div>
                      <dt>Orders</dt>
                      <dd>{num(creative.orders)}</dd>
                    </div>
                    <div>
                      <dt>ROAS</dt>
                      <dd>{creative.roas == null ? '—' : `${num(creative.roas, 2)}×`}</dd>
                    </div>
                  </dl>
                  {(data?.creatives.length ?? 0) > 1 && (
                    <label className="ads-creative-select">
                      Pilih materi
                      <select
                        value={creative.id}
                        onChange={(e) => setSelectedCreative(e.target.value)}
                      >
                        {data?.creatives.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.creative} / {c.campaign}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              ) : (
                <>
                  <span className="ads-creative-label">THE NEXT CHAPTER</span>
                  <h4>Creative Showcase Slot</h4>
                  <p className="ads-creative-copy">
                    Video iklan aktual dan performanya akan tampil otomatis saat data tersedia.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
      <aside className="ads-insight">
        <span className="ads-index">04 / CAMPAIGN NOTES</span>
        <p>{data?.insights[0] || 'Insight mengikuti aktivitas kampanye terverifikasi.'}</p>
      </aside>
      <footer className="ads-footer">
        <span>Sumber: Google Sheets · Daily Ads &amp; Creative Ads</span>
        <span>
          Sync terakhir: {data?.lastSyncedAtIso ? new Date(data.lastSyncedAtIso).toLocaleString('id-ID') : '—'} · {period}
        </span>
        <span>Atribusi sumber kampanye; tanpa manipulasi metrik</span>
      </footer>
    </div>
  );
};
