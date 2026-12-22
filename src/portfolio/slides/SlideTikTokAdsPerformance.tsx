import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import type { SlideRenderProps } from './EditorialShared';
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

const AD_GROUPS = [
  {
    id: 'ag1',
    code: 'Konsep 01',
    title: 'Niat Beli Tinggi',
    platform: 'Google Search Ads',
    keywords: '“kremesan bayi mpasi”, “abon bayi tanpa msg”, “taburan mpasi 6 bulan”',
    destination: '/shop & halaman produk',
    goal: 'Menangkap orang tua dengan niat beli langsung lewat kejelasan batas usia & harga MAP.',
    trackingSummary: 'Tautan menandai asal pencarian Google dan nama varian yang dilihat orang tua.',
  },
  {
    id: 'ag2',
    code: 'Konsep 02',
    title: 'Solusi Anak GTM',
    platform: 'TikTok In-Feed Video',
    keywords: '“anak gtm susah makan”, “bb booster mpasi 8 bulan”',
    destination: '/artikel/* · Kalkulator Gizi · Kuis MPASI',
    goal: 'Mengedukasi orang tua soal solusi tekstur & nutrisi sebelum mengarahkan ke etalase.',
    trackingSummary: 'Tautan mencatat artikel atau kuis pertama yang dibuka dari video pendek TikTok.',
  },
  {
    id: 'ag3',
    code: 'Konsep 03',
    title: 'Paket Hemat 15%',
    platform: 'TikTok Shop & Web Retargeting',
    keywords: 'Pengunjung artikel & pengamat katalog tanpa checkout > 60 detik',
    destination: '/shop/paket (Rp99rb–Rp115rb · Gratis Ongkir ≥ Rp120rb)',
    goal: 'Meningkatkan ukuran keranjang melalui bundling hemat 14–15% tanpa merusak harga satuan.',
    trackingSummary: 'Tautan menandai ketertarikan pada paket tiga rasa dan batas gratis ongkir.',
  },
] as const;

const CONVERSION_MILESTONES = [
  { step: '01', label: 'Melihat rincian gizi & rentang usia bayi per varian' },
  { step: '02', label: 'Menambahkan produk atau paket ke keranjang web' },
  { step: '03', label: 'Memulai proses checkout di halaman katalog' },
  { step: '04', label: 'Berkonsultasi alergi atau pesan langsung via WhatsApp Care' },
  { step: '05', label: 'Berpindah dari bacaan blog menuju halaman produk terkait' },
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
  const [campaign, setCampaign] = useState('all');
  const [range, setRange] = useState<TikTokAdsDateRangeKey>('all');
  const [metric, setMetric] = useState<Metric>('spendIdr');
  const [error, setError] = useState(false);
  const [selectedCreative, setSelectedCreative] = useState<string | null>(null);
  const [activeGroupIdx, setActiveGroupIdx] = useState(0);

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
          'pre-launch': 'Pre-launch · Live Sync Siap',
          unconfigured: 'Pre-launch · Tracking Aktif',
          error: 'Live Sync Stand-by',
        } as const
      )[data.syncState];

  if (!hasLiveCampaignData) {
    const activeGroup = AD_GROUPS[activeGroupIdx] || AD_GROUPS[0];
    return (
      <div className="ads-slide ads-blueprint" data-interactive="true">
        <header className="ads-header">
          <div>
            <div className="ads-eyebrow">04 / PAID MEDIA &amp; TIKTOK ADS STRATEGY</div>
            <h2>
              Three Campaign Ideas <em>Before Launch</em>
            </h2>
            <p>
              Rencana tiga sudut pesan iklan beserta lima langkah konversi yang siap dipantau di web.
            </p>
          </div>
          <div className="ads-controls">
            <span className="ads-status-note">
              · {statusLabel}
            </span>
          </div>
        </header>

        <div className="ads-bp-grid">
          {/* Left: 3 Ad Groups Interactive Strategy */}
          <section className="ads-panel ads-bp-groups" aria-label="Tiga Konsep Kampanye Iklan">
            <span className="ads-index">01 / RENCANA SUDUT KAMPANYE</span>
            <h3>Tiga kelompok pesan sesuai niat orang tua</h3>

            <div className="ads-bp-tabs" role="tablist">
              {AD_GROUPS.map((grp, idx) => {
                const selected = idx === activeGroupIdx;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveGroupIdx(idx)}
                    className={`ads-bp-tab ${selected ? 'is-selected' : ''}`}
                  >
                    <small>{grp.code}</small>
                    <strong>{grp.title}</strong>
                    <span>{grp.platform}</span>
                  </button>
                );
              })}
            </div>

            <div className="ads-bp-detail">
              <div className="ads-bp-row">
                <span className="ads-bp-label">Pertanyaan &amp; Audiens Sasaran</span>
                <p className="ads-bp-focus">{activeGroup.keywords}</p>
              </div>
              <div className="ads-bp-row">
                <span className="ads-bp-label">Halaman Tujuan &amp; Peran Bisnis</span>
                <p>
                  <strong>{activeGroup.destination}</strong> — {activeGroup.goal}
                </p>
              </div>
              <div className="ads-bp-utm">
                <span>Cara Pelacakan Klik</span>
                <p className="ads-bp-utm-copy">{activeGroup.trackingSummary}</p>
              </div>
            </div>
          </section>

          {/* Right: Tracking Readiness + Honest Separation */}
          <aside className="ads-bp-side">
            <section className="ads-panel ads-bp-telemetry">
              <span className="ads-index">02 / JALUR KONVERSI TERPASANG</span>
              <h3>Lima langkah pembaca hingga belanja</h3>
              <ul className="ads-bp-events">
                {CONVERSION_MILESTONES.map((ev) => (
                  <li key={ev.step}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6E26] shrink-0 mt-0.5" />
                    <div className="ads-bp-event-row">
                      <strong className="ads-ev-step">{ev.step}</strong>
                      <span>{ev.label}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="ads-panel ads-bp-honesty">
              <div className="ads-bp-honesty-head">
                <Clock className="w-4 h-4 text-[#6B1F2B] shrink-0" />
                <span>Realisasi Spend, CTR, CPC &amp; ROAS</span>
              </div>
              <p>
                Belum menampilkan angka performa fiktif sebelum kampanye berbayar aktif berjalan. Saat laporan harian Google Sheets terisi, layar ini otomatis menampilkan tren performa asli.
              </p>
            </section>
          </aside>
        </div>

        <footer className="ads-footer">
          <span>Sumber Sinkronisasi: Google Sheets Tim</span>
          <span>Pelacakan konversi terpasang di web</span>
          <span>Tanpa angka spend atau ROAS rekayasa</span>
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
          <div className="ads-eyebrow">04 / PAID MEDIA &amp; TIKTOK ADS</div>
          <h2>
            Live Ads <em>Performance Sync</em>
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
