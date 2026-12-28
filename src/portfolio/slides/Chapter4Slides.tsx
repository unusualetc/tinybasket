import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, MessageCircle, RefreshCw, ShoppingBag, Video } from 'lucide-react';
import { TIKTOK_LIVE_RECAP, getVerifiedArticlePortfolio } from '../portfolioData';
import {
  PORTFOLIO_TIKTOK_SHOP_PRICING,
  PORTFOLIO_VERIFIED_BUNDLE_PRICING,
} from '../productPricing';
import { HISTORICAL_LIVE_BASELINE } from '../../lib/liveChronicleTypes';
import {
  formatDurationMinutes,
  formatMetricShort,
} from '../liveChronicleEngine';
import { useLiveChronicle } from '../useLiveChronicle';
import './liveChronicle.css';
import {
  EvidenceStatusText,
  KeynoteModal,
  SmoothCounter,
  formatIdr,
  useCountUp,
  type SlideRenderProps,
} from './EditorialShared';

/**
 * SLIDE 14 — Paid Media Blueprint & UTM Measurement Architecture (Midnight Navy)
 */
const AD_GROUPS = [
  {
    id: 'ag1',
    code: 'Ad Group 01',
    title: 'High-Intent Search',
    platform: 'Google Search Ads',
    keywords: '“kremesan bayi mpasi”, “abon bayi tanpa msg”, “taburan mpasi 6 bulan”',
    destination: '/shop & halaman detail SKU',
    goal: 'Menangkap niat beli langsung dengan kejelasan batas usia & MAP.',
  },
  {
    id: 'ag2',
    code: 'Ad Group 02',
    title: 'Problem-Led Discovery',
    platform: 'Google Search + TikTok Video',
    keywords: '“anak gtm susah makan”, “bb booster mpasi 8 bulan”',
    destination: '/artikel/* + Kalkulator Gizi + Kuis MPASI',
    goal: 'Membawa orang tua menuju edukasi IDAI/WHO sebelum penawaran paket.',
  },
  {
    id: 'ag3',
    code: 'Ad Group 03',
    title: 'Bundling Retargeting 15%',
    platform: 'Meta / TikTok / Display Retargeting',
    keywords: 'Pembaca artikel & peninjau produk > 60 detik tanpa checkout',
    destination: '/shop/paket (Rp99rb–Rp115rb · Free Ongkir ≥ Rp120rb)',
    goal: 'Mendorong AOV keranjang tanpa perang harga satuan.',
  },
] as const;

export const Slide14PaidMediaBlueprint: React.FC<SlideRenderProps> = () => {
  const [groupIdx, setGroupIdx] = useState(0);
  const [auditOpen, setAuditOpen] = useState(false);
  const active = AD_GROUPS[groupIdx] || AD_GROUPS[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#BCE4F4]/25 pb-4">
        <div>
          <div className="kicker text-[#BCE4F4]">04A / Paid acquisition blueprint</div>
          <h2 className="sb-stage-title text-[#FFF7E8]">Three Campaign Angles Before Launch</h2>
          <p className="sb-stage-sub text-[#BCE4F4]">
            Tiga kelompok sudut kampanye TikTok Ads sebagai rencana pra-tayang, dipisahkan ketat dari realisasi spend &amp; ROAS.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EvidenceStatusText tier="conceptual" dark />
          <button
            type="button"
            onClick={() => setAuditOpen(true)}
            className="sb-quiet-action text-[#FCC4C4]"
          >
            Status Realisasi Ads ↗
          </button>
        </div>
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AD_GROUPS.map((grp, i) => {
            const selected = i === groupIdx;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => setGroupIdx(i)}
                className={`text-left border-t-2 p-4 transition-colors ${
                  selected
                    ? 'bg-[#FCC4C4] text-[#052C65] border-[#FCC4C4]'
                    : 'bg-[#031D44] text-[#FFF7E8] border-[#BCE4F4]/40 hover:border-[#FCC4C4]'
                }`}
              >
                <span className={`kicker ${selected ? 'text-[#6B1F2B]' : 'text-[#BCE4F4]'}`}>
                  {grp.code}
                </span>
                <p className="portfolio-display text-2xl font-bold mt-1">{grp.title}</p>
                <p className={`text-xs font-semibold mt-1 ${selected ? 'text-[#052C65]/80' : 'text-[#BCE4F4]/75'}`}>
                  {grp.platform}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-t border-[#BCE4F4]/20 pt-4">
          <div className="lg:col-span-6 space-y-2">
            <span className="kicker text-[#FCC4C4]">Target Kata Kunci &amp; Halaman Tujuan</span>
            <p className="portfolio-display text-xl sm:text-2xl text-[#FFF7E8]">{active.keywords}</p>
            <p className="text-xs sm:text-sm text-[#BCE4F4]">
              Tujuan: <strong>{active.destination}</strong> — {active.goal}
            </p>
          </div>
          <div className="lg:col-span-6 bg-[#031D44] p-4 border border-[#BCE4F4]/25 space-y-2">
            <span className="kicker text-[#BCE4F4]">Catatan Pelaksanaan Iklan</span>
            <p className="text-xs text-[#FCC4C4] leading-relaxed">
              Tim tidak menjalankan kampanye Google Ads. TikTok Ads adalah satu-satunya kanal iklan berbayar yang direncanakan.
            </p>
            <p className="text-[11px] text-[#FFF7E8]/75">
              Seluruh angka spend, CTR, CPC, dan ROAS menunggu ekspor laporan kampanye resmi saat iklan mulai berjalan.
            </p>
          </div>
        </div>
      </div>

      <KeynoteModal
        open={auditOpen}
        onClose={() => setAuditOpen(false)}
        kicker="Kejujuran Data Iklan Berbayar"
        title="Pemisahan Rencana Kampanye vs Realisasi Iklan"
      >
        <div className="divide-y divide-[#6B1F2B]/15 border-t border-b border-[#6B1F2B]/20 text-xs sm:text-sm">
          {[
            ['Kampanye Google Ads', 'Tidak Dijalankan', 'pending'],
            ['Struktur 3 Sudut Kreatif TikTok Ads', 'Blueprint Siap Uji', 'conceptual'],
            ['Realisasi Spend Iklan (Rp)', 'Menunggu Laporan Resmi', 'pending'],
            ['Impressions, Clicks, CTR, CPC', 'Menunggu Ekspor TikTok Ads', 'pending'],
            ['Konversi & ROAS Teratribusi', 'Menunggu Ekspor Kampanye', 'pending'],
          ].map(([label, state, tier]) => (
            <div key={label} className="py-3 flex items-center justify-between gap-4">
              <span className="font-bold text-[#052C65]">{label}</span>
              <span
                className={`font-bold ${
                  tier === 'verified'
                    ? 'text-[#2D6E26]'
                    : tier === 'conceptual'
                    ? 'text-[#8C4C00]'
                    : 'text-[#6B1F2B]'
                }`}
              >
                {state}
              </span>
            </div>
          ))}
        </div>
      </KeynoteModal>
    </div>
  );
};

/**
 * SLIDE 15 — TikTok Live Playbook & Broadcast Timeline (Warm Cream)
 */
const LIVE_SEGMENTS = [
  {
    id: 'seg1',
    time: '00–10 mnt',
    durationMin: 10,
    title: 'Hook GTM & Usia Bayi',
    detail: 'Memancing kolom komentar menyebut usia bayi (6M+ vs 8M+) serta mengenalkan @sobatbunda.ofc.',
    cta: 'Pin komentar tanya usia bayi & kenalkan profil akun.',
  },
  {
    id: 'seg2',
    time: '10–35 mnt',
    durationMin: 25,
    title: 'Demo Tekstur Live',
    detail: 'Perlihatkan langsung serat Abon 6M+ yang lumer di bubur vs kriuk lembut Kremesan 8M+ tiris oil-spinner.',
    cta: 'Tampilkan tabel gizi 10g & sematkan keranjang sesuai usia.',
  },
  {
    id: 'seg3',
    time: '35–50 mnt',
    durationMin: 15,
    title: 'Closing Bundling',
    detail: 'Arahkan pembelian ke Paket 3 Varian (Rp99rb–115rb) mengejar batas gratis ongkir Rp120.000 tanpa potong MAP.',
    cta: 'Sorot Paket Hemat 15% untuk rotasi 3 rasa mingguan.',
  },
  {
    id: 'seg4',
    time: '50–60 mnt',
    durationMin: 10,
    title: 'Q&A Alergi → WA Care',
    detail: 'Menjawab keraguan alergi ikan laut vs ayam kampung serta mengarahkan konsultasi lanjutan ke WhatsApp Care.',
    cta: 'Tutup sesi dengan jadwal siaran berikutnya.',
  },
] as const;

const LIVE_OBJECTIONS = [
  {
    q: '“Kok lebih mahal dari abon kiloan pasar?”',
    a: '100% daging & ikan asli dengan penirisan oil-spinner, 0% MSG sintetis, serta natrium aman ginjal bayi.',
  },
  {
    q: '“Bayi 6 bulan belum ada gigi, aman?”',
    a: 'Untuk 6M+, pilih Abon Ayam Kampung / Lele berserat kapas lumer di bubur; Kremesan dimulai usia 8M+.',
  },
  {
    q: '“Aman kirim luar Pulau Jawa?”',
    a: 'Aman, 24 SKU kering tahan suhu ruang dalam ziplock tanpa rantai dingin produk beku.',
  },
  {
    q: '“Mana nomor P-IRT & Halal?”',
    a: 'Bersumber dari produsen resmi Momacy; unggahan foto nomor registrasi fisik disiapkan di antrean bukti sidang.',
  },
] as const;

export const Slide15TikTokLive: React.FC<SlideRenderProps> = () => {
  const [segIdx, setSegIdx] = useState(0);
  const [objIdx, setObjIdx] = useState(0);
  const activeSeg = LIVE_SEGMENTS[segIdx] || LIVE_SEGMENTS[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">04B / Live commerce playbook</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Sixty minutes. Four acts.</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Rundown siaran 60 menit @sobatbunda.ofc &amp; skrip jawaban keberatan orang tua.
          </p>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-5">
        {/* Proportional Scrubber */}
        <div className="space-y-2.5">
          <div className="flex items-stretch gap-1.5">
            {LIVE_SEGMENTS.map((seg, i) => {
              const selected = i === segIdx;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSegIdx(i)}
                  style={{ flexGrow: seg.durationMin }}
                  className={`text-left px-3 py-2.5 border transition-colors min-w-0 ${
                    selected
                      ? 'bg-[#6B1F2B] text-[#FFF7E8] border-[#6B1F2B]'
                      : 'bg-[#FCC4C4]/35 text-[#6B1F2B] border-[#6B1F2B]/25 hover:bg-[#FCC4C4]/65'
                  }`}
                >
                  <span className={`block text-[10px] font-bold portfolio-tabular ${selected ? 'text-[#FCC4C4]' : 'text-[#052C65]'}`}>
                    {seg.time}
                  </span>
                  <span className="portfolio-display text-sm font-bold truncate block mt-0.5">
                    {seg.title}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs sm:text-sm text-[#2B1B1B] font-semibold border-l-2 border-[#6B1F2B] pl-3">
            {activeSeg.detail} <span className="text-[#052C65]">({activeSeg.cta})</span>
          </p>
        </div>

        {/* Objection Handling Playbook */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-t border-[#6B1F2B]/18 pt-4">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {LIVE_OBJECTIONS.map((obj, i) => (
              <button
                key={obj.q}
                type="button"
                onClick={() => setObjIdx(i)}
                className={`text-left p-2.5 text-xs font-bold border transition-colors ${
                  objIdx === i
                    ? 'bg-[#052C65] text-[#FFF7E8] border-[#052C65]'
                    : 'bg-white text-[#2B1B1B] border-[#6B1F2B]/20 hover:bg-[#FCC4C4]/30'
                }`}
              >
                {obj.q}
              </button>
            ))}
          </div>
          <div className="lg:col-span-6 border-l-0 lg:border-l lg:border-[#052C65]/25 lg:pl-6 space-y-1.5">
            <span className="kicker text-[#052C65]">Skrip Jawaban Host &amp; CS</span>
            <p className="portfolio-display text-lg sm:text-xl text-[#6B1F2B] leading-snug">
              {LIVE_OBJECTIONS[objIdx].a}
            </p>
            <p className="text-[11px] font-bold text-[#6B1F2B]/75 pt-1">
              Status Live Center: Peak Viewers, GMV Live &amp; Watch Duration menunggu ekspor tim.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 16 — E-Commerce Channel Execution: Triad Storefront (Baby Blue)
 */
const STOREFRONTS = [
  {
    no: '01',
    icon: ShoppingBag,
    title: 'Web Catalog',
    handle: 'sobatbunda.vercel.app/shop',
    tier: 'verified' as const,
    summary: 'Etalase resmi berbasis edukasi gizi 10g, Kuis MPASI, Kalkulator Gizi & 6 Bundling.',
  },
  {
    no: '02',
    icon: Video,
    title: 'TikTok Shop & LIVE',
    handle: '@sobatbunda.ofc',
    tier: 'pending' as const,
    summary: 'Corong demo tekstur 24 SKU kering bebas rantai dingin; data Seller Center menunggu ekspor.',
  },
  {
    no: '03',
    icon: MessageCircle,
    title: 'WhatsApp Bunda Care',
    handle: '+62 878-6809-9797',
    tier: 'verified' as const,
    summary: 'Dual Checkout keranjang web + pendampingan alergi (Senin–Sabtu 08.00–16.00 WIB).',
  },
] as const;

export const Slide16EcommerceExecution: React.FC<SlideRenderProps> = () => {
  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#052C65]/20 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">04C / Triad storefront execution</div>
          <h2 className="sb-stage-title text-[#052C65]">Three channels. One price.</h2>
          <p className="sb-stage-sub text-[#052C65]">
            Sinergi Web, TikTok Shop, dan WhatsApp Bunda Care dengan kepatuhan mutlak Anti-Dumping MAP.
          </p>
        </div>
        <span className="kicker text-[#6B1F2B]">Free Ongkir ≥ Rp120.000</span>
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 min-h-0 items-center">
        {STOREFRONTS.map((sf, i) => {
          const Icon = sf.icon;
          return (
            <article
              key={sf.no}
              className={`border-t-2 border-[#052C65] pt-4 flex flex-col justify-between gap-4 ${
                i < 2 ? 'lg:pr-4' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="portfolio-display text-4xl font-bold text-[#6B1F2B]">{sf.no}</span>
                  <EvidenceStatusText tier={sf.tier} />
                </div>
                <div className="flex items-center gap-2 text-[#052C65]">
                  <Icon className="w-5 h-5 shrink-0" />
                  <h3 className="portfolio-display text-2xl sm:text-3xl font-bold">{sf.title}</h3>
                </div>
                <p className="mono text-[#6B1F2B]">{sf.handle}</p>
                <p className="text-sm text-[#052C65]/88 leading-relaxed">{sf.summary}</p>
              </div>
              <p className="text-[11px] font-bold text-[#052C65]/70 border-t border-[#052C65]/15 pt-2">
                100% Patuh Harga Dasar Momacy
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/**
 * SLIDE 17 — Campaign Metrics & TikTok LIVE Recap (V2-Lite .s5 Signature Composition + GMV Integrity Modal)
 */
export const Slide17MetricsIntegrity: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
}) => {
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const { status, derived, isStale, errorMessage, refresh } = useLiveChronicle();

  const likesTotal = derived.totals.likes.total;
  const likesVal = useCountUp(likesTotal ?? 0, isActive && likesTotal !== null, visitEpoch, 1250);
  const sessionsVal = useCountUp(derived.totals.sessionCount, isActive && derived.totals.sessionCount > 0, visitEpoch, 900);
  const singleDemoMale = derived.singleSessionDemographics?.malePercent ?? null;
  const audienceVal = useCountUp(singleDemoMale ?? 0, isActive && singleDemoMale !== null, visitEpoch, 1100);

  const publishedCount = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles).length,
    [liveArticles]
  );

  const phaseCards = derived.phases.map((p, idx) => {
    const hasLikes = p.likes !== null;
    return {
      phaseId: p.phase,
      idx,
      tone: p.tone,
      label: p.label,
      valueText: hasLikes
        ? `${formatMetricShort('likes', p.likes, p.likesApproximate ? 'approximate' : 'exact')} likes`
        : p.sessionCount > 0
        ? `${p.sessionCount} sesi`
        : '—',
      subText: hasLikes
        ? `${p.eligibleLikesSessions}/${p.sessionCount} sesi tervalidasi`
        : p.sessionCount > 0
        ? 'Metrik likes belum lengkap'
        : 'Belum ada sesi selesai',
      isEmpty: p.sessionCount === 0,
    };
  });

  const supportingMetrics = useMemo(() => {
    const t = derived.totals;
    const candidates: Array<{
      label: string;
      value: string;
      coverage: string | null;
      note?: string;
    }> = [
      {
        label: 'Durasi Total',
        value: t.totalDurationMinutes !== null ? formatDurationMinutes(t.totalDurationMinutes) : '—',
        coverage: t.sessionCount > 0 ? `${t.durationSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'Total Views',
        value: formatMetricShort('views', t.views.total, t.views.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.views.includedSessions}/${t.sessionCount} sesi` : null,
        note: 'Tayangan kumulatif (bukan penonton unik)',
      },
      {
        label: 'Komentar',
        value: formatMetricShort('comments', t.comments.total, t.comments.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.comments.includedSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'Product Clicks',
        value: formatMetricShort('productClicks', t.productClicks.total, t.productClicks.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.productClicks.includedSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'New Followers',
        value: formatMetricShort('newFollowers', t.newFollowers.total, t.newFollowers.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.newFollowers.includedSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'Unit Terjual',
        value: formatMetricShort('unitsSold', t.unitsSold.total, t.unitsSold.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.unitsSold.includedSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'Orders',
        value: formatMetricShort('orders', t.orders.total, t.orders.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.orders.includedSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'Diamonds',
        value: formatMetricShort('diamonds', t.diamonds.total, t.diamonds.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.diamonds.includedSessions}/${t.sessionCount} sesi` : null,
      },
      {
        label: 'GMV (Bruto)',
        value: formatMetricShort('gmvIdr', t.gmvIdr.total, t.gmvIdr.approximateIncluded ? 'approximate' : 'exact'),
        coverage: t.sessionCount > 0 ? `${t.gmvIdr.includedSessions}/${t.sessionCount} sesi` : null,
      },
    ];
    const present = candidates.filter((c) => c.value !== '—');
    return (present.length >= 4 ? present : candidates).slice(0, 6);
  }, [derived.totals]);

  const ledger = [
    {
      layer: 'LIVE Chronicle (Otomatis dari Bukti)',
      ready:
        derived.totals.sessionCount > 0
          ? `${derived.totals.sessionCount} sesi selesai · ${derived.totals.likes.total !== null ? `${formatMetricShort('likes', derived.totals.likes.total, derived.totals.likes.approximateIncluded ? 'approximate' : 'exact')} likes` : 'Likes belum tersedia'} · ${derived.totals.validatedSessionCount} tervalidasi`
          : 'Belum ada sesi terproses dari penyimpanan bukti',
      pending: 'Peak viewers, avg watch time & demografi tidak dijumlahkan/dirata-rata lintas sesi',
    },
    {
      layer: 'Rekap Tim Historis (Terpisah)',
      ready: `${HISTORICAL_LIVE_BASELINE.sessions} sesi · ${HISTORICAL_LIVE_BASELINE.totalLikes.toLocaleString('id-ID')} likes (${HISTORICAL_LIVE_BASELINE.period})`,
      pending: 'Disimpan terpisah dari hitungan otomatis per sesi untuk mencegah penghitungan ganda',
    },
    {
      layer: 'Organic SEO & Blog Content',
      ready: `${publishedCount} Artikel Terbit + Dynamic XML Sitemap + Prerender`,
      pending: 'Impressions, Organic Clicks & posisi pencarian dievaluasi pasca-rilis',
    },
    {
      layer: 'Paid Media (TikTok Ads Only)',
      ready: 'Rencana 3 sudut kreatif TikTok Ads (tanpa Google Ads)',
      pending: 'Spend, CTR, CPC & ROAS menunggu ekspor resmi TikTok Ads',
    },
  ];

  const heroApproxPrefix = derived.totals.likes.approximateIncluded ? '≈ ' : '';
  const kickerStatus =
    status === 'loading' && derived.totals.sessionCount === 0
      ? 'Memuat agregasi sesi LIVE...'
      : isStale
      ? 'Snapshot terakhir tersimpan (gagal memperbarui)'
      : status === 'error'
      ? 'Koneksi server terganggu'
      : derived.totals.sessionCount > 0
      ? `Agregasi otomatis ${derived.totals.likes.includedSessions}/${derived.totals.sessionCount} sesi selesai`
      : 'Menunggu sesi LIVE tervalidasi';

  return (
    <>
      {/* Subtle ambient floating hearts backdrop representing engagement likes */}
      <div className="sb-s17-ambient-hearts" aria-hidden="true">
        {[
          { left: '8%', delay: '0s', dur: '11s', size: 18 },
          { left: '19%', delay: '2.8s', dur: '13s', size: 14 },
          { left: '34%', delay: '5.1s', dur: '12s', size: 16 },
          { left: '54%', delay: '1.6s', dur: '14s', size: 13 },
          { left: '72%', delay: '4.2s', dur: '11.5s', size: 17 },
          { left: '86%', delay: '6.8s', dur: '13.5s', size: 15 },
        ].map((h, i) => (
          <svg
            key={i}
            viewBox="0 0 24 24"
            className="sb-s17-amb-heart"
            style={
              {
                left: h.left,
                width: `${h.size}px`,
                height: `${h.size}px`,
                '--amb-delay': h.delay,
                '--amb-dur': h.dur,
              } as React.CSSProperties
            }
          >
            <path
              fill="currentColor"
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
          </svg>
        ))}
      </div>

      <div className="data-kicker">
        <div className="kicker">The LIVE Chronicle · Cumulative Impact · {derived.periodLabel}</div>
        <span className="sb-s17-kicker-right">
          <span>{kickerStatus}</span>
          {(isStale || status === 'error') && (
            <button
              type="button"
              onClick={refresh}
              className="sb-live-sync-note"
              title={errorMessage || 'Muat ulang data LIVE Chronicle'}
            >
              <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Muat ulang</span>
            </button>
          )}
        </span>
      </div>

      <div className="large-num">
        <div className={`num ${likesTotal === null ? 'is-empty' : ''}`}>
          {likesTotal !== null ? `${heroApproxPrefix}${Math.round(likesVal).toLocaleString('id-ID')}` : '—'}
        </div>
        <div className="main-label">The Impact of Showing Up.</div>
        <p className="sb-s17-hero-caption">
          {likesTotal !== null
            ? `Total Likes kumulatif${derived.totals.likes.approximateIncluded ? ' (memuat nilai perkiraan ≈)' : ''} · metrik interaksi, bukan penjualan.`
            : status === 'error'
            ? 'Data agregasi belum dapat dimuat dari server.'
            : 'Menunggu bukti TikTok LIVE Center dengan metrik likes tervalidasi.'}
        </p>

        {/* Three converging phase contributions feeding into the cumulative total */}
        <div className="sb-s17-phases" aria-label="Kontribusi tiga fase TikTok LIVE">
          {phaseCards.map((p) => (
            <div
              key={p.phaseId}
              className={`sb-s17-phase-card is-${p.tone} ${p.isEmpty ? 'is-upcoming' : ''}`}
              style={{ '--p-idx': p.idx } as React.CSSProperties}
            >
              <span className="sb-s17-phase-kicker">{p.label}</span>
              <strong className="sb-s17-phase-val portfolio-tabular">{p.valueText}</strong>
              <span className="sb-s17-phase-sub">{p.subText}</span>
            </div>
          ))}
        </div>
        {derived.pendingUtsConfigCount > 0 && (
          <p className="sb-s17-pending-phase-note">
            {derived.pendingUtsConfigCount} sesi selesai belum diklasifikasikan ke fase karena sesi resmi UTS belum ditentukan.
          </p>
        )}
      </div>

      <div className="data-side">
        <div className="sessions">
          <strong>{Math.round(sessionsVal)}</strong>
          <span>Sesi selesai tercatat</span>
        </div>

        {/* Supporting additive metrics grid (only compatible sums; no non-additive metrics summed) */}
        <dl className="sb-s17-support-grid" aria-label="Metrik pendukung kumulatif sesi LIVE">
          {supportingMetrics.map((m) => (
            <div key={m.label} className={`sb-s17-support-item ${m.value === '—' ? 'is-empty' : ''}`} title={m.note}>
              <dt>{m.label}</dt>
              <dd className="portfolio-tabular">{m.value}</dd>
              {m.coverage && <span className="sb-s17-support-cov">{m.coverage}</span>}
            </div>
          ))}
        </dl>

        {/* Only show demographic ring if exactly 1 verified session holds demographics */}
        {derived.cumulativeDemographicsAllowed && singleDemoMale !== null ? (
          <div className="audience">
            <svg className="ring" viewBox="0 0 100 100" role="img" aria-label={`${Math.round(singleDemoMale)} persen akun audiens terdata laki-laki pada satu sesi`}>
              <circle className="base" cx="50" cy="50" r="40" />
              <circle
                className="data"
                cx="50"
                cy="50"
                r="40"
                pathLength={100}
                style={{ strokeDasharray: `${singleDemoMale} 100` }}
              />
            </svg>
            <div>
              <b>{Math.round(audienceVal)}%</b>
              <span>Akun laki-laki (1 sesi)</span>
            </div>
          </div>
        ) : (
          <div className="sb-s17-insight" aria-label="Catatan integritas agregasi">
            <p>
              <strong>Integritas Agregasi:</strong> Peak concurrent viewers, rata-rata watch time, dan persentase demografi tidak dijumlahkan maupun dirata-rata tanpa penyebut setara.
            </p>
          </div>
        )}
      </div>

      <div className="tickline" aria-label="Indikator sesi LIVE selesai" data-interactive="true">
        <div className="tickline-dots">
          <div className="sb-s17-session-track">
            {derived.completedSessions.length > 0 ? (
              derived.completedSessions.slice(0, 14).map((cs, idx) => (
                <span
                  key={cs.session.id}
                  className={`sb-s17-session-node ${cs.session.isOfficialUtsSession ? 'is-uts' : ''}`}
                  style={{ '--i': idx } as React.CSSProperties}
                  title={`${cs.displayLabel} · ${cs.session.liveTitle || 'TikTok LIVE'}`}
                >
                  {cs.session.isOfficialUtsSession ? 'UTS' : `S${idx + 1}`}
                </span>
              ))
            ) : (
              <span className="sb-s17-empty-track">Belum ada sesi selesai tercatat</span>
            )}
            {derived.completedSessions.length > 14 && (
              <span className="sb-s17-session-more portfolio-tabular">
                +{derived.completedSessions.length - 14}
              </span>
            )}
          </div>
          <span>
            {derived.totals.sessionCount > 0
              ? `Setiap sesi selesai dihitung tepat satu kali · Total Views adalah tayangan, bukan penonton unik.`
              : `Rekap tim historis (${HISTORICAL_LIVE_BASELINE.sessions} sesi · ${HISTORICAL_LIVE_BASELINE.totalLikes.toLocaleString('id-ID')} likes) disimpan terpisah di Audit Sumber Data.`}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setLedgerOpen(true)}
          className="sb-quiet-action"
        >
          Audit Sumber Data ↗
        </button>
      </div>

      <KeynoteModal
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        kicker="Data Source Integrity"
        title="Pemisahan Bukti Per Sesi, Rekap Historis & Penjualan"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-[#2B1B1B]/85 leading-relaxed">
            {TIKTOK_LIVE_RECAP.disclaimer} Slide utama hanya menampilkan akumulasi dari sesi selesai yang unik dan tervalidasi. Angka rekap tim historis ({HISTORICAL_LIVE_BASELINE.period}) disimpan terpisah dan tidak pernah dijumlahkan ulang ke dalam total per sesi.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#6B1F2B]/20 text-[11px] uppercase text-[#6B1F2B]">
                  <th className="py-2 px-2.5">Lapisan Kanal</th>
                  <th className="py-2 px-2.5">Data Tercatat</th>
                  <th className="py-2 px-2.5">Batas &amp; Catatan Integritas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6B1F2B]/12">
                {ledger.map((row) => (
                  <tr key={row.layer} className="align-top">
                    <td className="py-2.5 px-2.5 font-bold text-[#052C65]">{row.layer}</td>
                    <td className="py-2.5 px-2.5 text-xs text-[#2D6E26] font-semibold">
                      <span className="inline-flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{row.ready}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-xs text-[#6B1F2B] font-semibold">
                      <span className="inline-flex items-start gap-1.5">
                        <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{row.pending}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </KeynoteModal>
    </>
  );
};

/**
 * SLIDE 18 — Unit Economics Waterfall & AOV/ROAS Simulator (Pink Salmon)
 */
type EconomicsScenarioKey = 'bundleTiktok' | 'singleKremesan80' | 'singleKremesan125';

const ECONOMICS_SCENARIOS: Record<
  EconomicsScenarioKey,
  {
    shortLabel: string;
    label: string;
    sellingPrice: number;
    cogsMomacy: number;
    packagingAndHandling: number;
    defaultAdCost: number;
  }
> = {
  bundleTiktok: {
    shortLabel: 'Bundling 3×80g',
    label: 'Paket Tulang Kuat TikTok Shop (3×80g)',
    sellingPrice: PORTFOLIO_VERIFIED_BUNDLE_PRICING.tiktokShopTulangKuat.listingStartPrice,
    cogsMomacy: PORTFOLIO_VERIFIED_BUNDLE_PRICING.tiktokShopTulangKuat.momacySupplierSum80g,
    packagingAndHandling: 3500,
    defaultAdCost: 18000,
  },
  singleKremesan80: {
    shortLabel: 'Kremesan 1×80g',
    label: 'Satuan Kremesan 80g Ikan (TikTok Shop)',
    sellingPrice: PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice,
    cogsMomacy: 27000,
    packagingAndHandling: 2000,
    defaultAdCost: 9000,
  },
  singleKremesan125: {
    shortLabel: 'Kremesan 1×125g',
    label: 'Satuan Kremesan 125g (TikTok Shop)',
    sellingPrice: PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.largePrice,
    cogsMomacy: 38500,
    packagingAndHandling: 2500,
    defaultAdCost: 10000,
  },
};

export const Slide18UnitEconomics: React.FC<SlideRenderProps> = () => {
  const [scenario, setScenario] = useState<EconomicsScenarioKey>('bundleTiktok');
  const [feePercent, setFeePercent] = useState<number>(8);
  const [promoPercent, setPromoPercent] = useState<number>(5);
  const [adCostPerOrder, setAdCostPerOrder] = useState<number>(18000);

  const base = ECONOMICS_SCENARIOS[scenario];
  const opsCostRp = Math.round((base.sellingPrice * (feePercent + promoPercent)) / 100);
  const grossBeforeAds =
    base.sellingPrice - base.cogsMomacy - base.packagingAndHandling - opsCostRp;
  const netContribution = grossBeforeAds - adCostPerOrder;
  const preAdMarginPct = (grossBeforeAds / base.sellingPrice) * 100;
  const breakEvenRoas = grossBeforeAds > 0 ? base.sellingPrice / grossBeforeAds : null;

  const waterfallBars = useMemo(() => {
    const plotTop = 20;
    const plotHeight = 155;
    const maxScale = Math.max(base.sellingPrice, base.sellingPrice - Math.min(0, netContribution));
    const toY = (val: number) => plotTop + plotHeight - (Math.max(0, val) / maxScale) * plotHeight;

    const afterCogs = base.sellingPrice - base.cogsMomacy;
    const afterPack = afterCogs - base.packagingAndHandling;
    const afterOps = afterPack - opsCostRp;

    return [
      { label: 'MAP', yTop: toY(base.sellingPrice), yBottom: toY(0), amount: base.sellingPrice, color: '#052C65' },
      { label: '−HPP', yTop: toY(base.sellingPrice), yBottom: toY(afterCogs), amount: -base.cogsMomacy, color: '#6B1F2B' },
      { label: '−Pack', yTop: toY(afterCogs), yBottom: toY(afterPack), amount: -base.packagingAndHandling, color: '#8C4C00' },
      { label: '−Fee', yTop: toY(afterPack), yBottom: toY(Math.max(0, afterOps)), amount: -opsCostRp, color: '#B84A62' },
      { label: 'Pre-Ads', yTop: toY(Math.max(0, grossBeforeAds)), yBottom: toY(0), amount: grossBeforeAds, color: '#052C65' },
      { label: '−CPA', yTop: toY(Math.max(0, grossBeforeAds)), yBottom: toY(Math.max(0, netContribution)), amount: -adCostPerOrder, color: '#6B1F2B' },
      { label: 'Net', yTop: toY(Math.max(0, netContribution)), yBottom: toY(0), amount: netContribution, color: netContribution >= 0 ? '#2D6E26' : '#C22B2B' },
    ];
  }, [base, opsCostRp, grossBeforeAds, netContribution, adCostPerOrder]);

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/20 pb-3.5">
        <div>
          <div className="kicker text-[#6B1F2B]">04D / Financial sensitivity model</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Bundles fund growth.</h2>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-7 flex-1 min-h-0 items-center">
        {/* Left Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(ECONOMICS_SCENARIOS) as EconomicsScenarioKey[]).map((key) => {
              const item = ECONOMICS_SCENARIOS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setScenario(key);
                    setAdCostPerOrder(item.defaultAdCost);
                  }}
                  className={`sb-quiet-action ${scenario === key ? 'filled-wine' : ''}`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="space-y-3 text-xs font-bold text-[#6B1F2B]">
            <label className="block">
              <div className="flex justify-between mb-1">
                <span>Admin Platform</span>
                <span className="portfolio-tabular text-[#052C65]">{feePercent}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                step={1}
                value={feePercent}
                onChange={(e) => setFeePercent(Number(e.target.value))}
                className="w-full pf-range bg-[#6B1F2B]/20 text-[#6B1F2B]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between mb-1">
                <span>Subsidi Voucher / Ongkir</span>
                <span className="portfolio-tabular text-[#052C65]">{promoPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={promoPercent}
                onChange={(e) => setPromoPercent(Number(e.target.value))}
                className="w-full pf-range bg-[#6B1F2B]/20 text-[#6B1F2B]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between mb-1">
                <span>Simulasi CPA Iklan</span>
                <span className="portfolio-tabular text-[#052C65]">{formatIdr(adCostPerOrder)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={35000}
                step={1000}
                value={adCostPerOrder}
                onChange={(e) => setAdCostPerOrder(Number(e.target.value))}
                className="w-full pf-range bg-[#052C65]/20 text-[#052C65]"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[#6B1F2B]/20 pt-3 portfolio-tabular">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#6B1F2B] block">Pre-Ads</span>
              <strong className="portfolio-display text-2xl font-bold text-[#052C65]">
                <SmoothCounter value={preAdMarginPct} formatter={(v) => `${v.toFixed(1)}%`} />
              </strong>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#6B1F2B] block">BEP ROAS</span>
              <strong className="portfolio-display text-2xl font-bold text-[#6B1F2B]">
                {breakEvenRoas !== null ? (
                  <SmoothCounter value={breakEvenRoas} formatter={(v) => `${v.toFixed(2)}×`} />
                ) : (
                  'N/A'
                )}
              </strong>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#6B1F2B] block">Net / Order</span>
              <strong
                className={`portfolio-display text-2xl font-bold ${
                  netContribution >= 0 ? 'text-[#2D6E26]' : 'text-[#C22B2B]'
                }`}
              >
                <SmoothCounter value={netContribution} formatter={(v) => formatIdr(v)} />
              </strong>
            </div>
          </div>
        </div>

        {/* Right Reactive Waterfall SVG */}
        <div className="lg:col-span-7 bg-[#FFF7E8] p-5 border-t-2 border-[#052C65] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#052C65]">
            <span>{base.label}</span>
            <span className="portfolio-tabular">Bruto {formatIdr(base.sellingPrice)}</span>
          </div>
          <svg viewBox="0 0 560 206" className="w-full h-auto" role="img" aria-label={`Waterfall unit economics ${base.label}`}>
            <line x1="20" y1="176" x2="540" y2="176" stroke="#052C65" strokeOpacity="0.22" />
            {waterfallBars.map((bar, idx) => {
              const x = 28 + idx * 74;
              const h = Math.max(4, Math.abs(bar.yBottom - bar.yTop));
              const y = Math.min(bar.yTop, bar.yBottom);
              return (
                <g key={bar.label}>
                  <rect
                    x={x}
                    y={y}
                    width="52"
                    height={h}
                    rx="3"
                    fill={bar.color}
                    style={{ transition: 'all 0.25s ease' }}
                  />
                  <text x={x + 26} y={Math.max(12, y - 5)} textAnchor="middle" fill="#052C65" fontSize="9.5" fontWeight="800">
                    {bar.amount < 0 ? `−${Math.round(Math.abs(bar.amount) / 1000)}rb` : `${Math.round(bar.amount / 1000)}rb`}
                  </text>
                  <text x={x + 26} y="196" textAnchor="middle" fill="#6B1F2B" fontSize="10" fontWeight="700">
                    {bar.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
};
