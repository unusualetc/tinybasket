import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  ShoppingBag,
  Video,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AnimatedCounter,
  AnimatedSvgPath,
  KEYNOTE_EASE,
  MaskedHeadline,
  NarrativeStage,
} from '../motion/MotionPrimitives';
import { EvidenceStatusText, formatIdr, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 14 — Paid Media Blueprint & Measurement Architecture
 */
const AD_GROUPS = [
  {
    id: 'ag1',
    code: 'Ad Group 01',
    title: 'High-Intent Product Search',
    platform: 'Google Search Ads',
    keywords: '“kremesan bayi mpasi”, “abon bayi tanpa msg”, “taburan mpasi 6 bulan”',
    destination: '/shop atau detail SKU relevan (Abon 6M+ / Kremesan 8M+)',
    goal: 'Menangkap niat beli langsung dengan kesesuaian usia & kepatuhan MAP.',
    accent: '#052C65',
  },
  {
    id: 'ag2',
    code: 'Ad Group 02',
    title: 'Problem-Led Discovery',
    platform: 'Google Search + TikTok Video Ads',
    keywords: '“anak gtm susah makan”, “bb booster mpasi 8 bulan”',
    destination: '/artikel/* + Kalkulator Gizi + Kuis MPASI',
    goal: 'Membawa orang tua ke edukasi IDAI/WHO sebelum pengenalan produk.',
    accent: '#6B1F2B',
  },
  {
    id: 'ag3',
    code: 'Ad Group 03',
    title: 'Retargeting Bundling Hemat 15%',
    platform: 'Meta / TikTok / Display Retargeting',
    keywords: 'Pengunjung produk & pembaca artikel > 60 detik tanpa checkout',
    destination: '/shop/paket (Paket 3 Varian Rp99rb–Rp115rb · Free Ongkir ≥ Rp120rb)',
    goal: 'Mengangkat AOV menuju keranjang gratis ongkir tanpa perang harga satuan.',
    accent: '#8C4C00',
  },
] as const;

export const Slide14PaidMediaBlueprint: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const [activeGroupId, setActiveGroupId] = useState<(typeof AD_GROUPS)[number]['id']>('ag1');
  const activeGroup = AD_GROUPS.find((g) => g.id === activeGroupId) || AD_GROUPS[0];
  const showPending = revealAll || narrativeStep >= 1;

  return (
    <div className="flex flex-col justify-between gap-4 h-full min-h-0" data-interactive="true">
      {/* Top Blueprint + Interactive SVG Measurement Topology */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch flex-1 min-h-0">
        {/* Left: Interactive Campaign Blueprint Diagram */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3 border-r-0 lg:border-r border-[#052C65]/15 lg:pr-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <EvidenceStatusText tier="conceptual" />
              <h2 className="portfolio-display text-lg sm:text-xl font-bold text-[#052C65] mt-1">
                Blueprint 3 Ad Group &amp; Atribusi UTM (Rencana Terstruktur)
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-[#052C65]/75">
              Klik grup iklan untuk inspeksi alur
            </span>
          </div>

          {/* 3-Node Horizontal Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {AD_GROUPS.map((grp) => {
              const selected = grp.id === activeGroup.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setActiveGroupId(grp.id)}
                  className={`text-left p-3 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#052C65] text-white border-[#052C65]'
                      : 'bg-[#FFFDF8] text-[#052C65] border-[#052C65]/18 hover:bg-white'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      selected ? 'text-[#BCE4F4]' : 'text-[#6B1F2B]'
                    }`}
                  >
                    {grp.code}
                  </span>
                  <p className="portfolio-display text-sm font-bold mt-0.5 leading-snug">
                    {grp.title}
                  </p>
                  <p
                    className={`text-[11px] mt-1 ${
                      selected ? 'text-white/75' : 'text-[#052C65]/70'
                    }`}
                  >
                    {grp.platform}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Animated SVG Flow Line from Ad Group -> UTM -> GA4 */}
          <div className="bg-[#FFFDF8] border border-[#052C65]/15 p-4 space-y-3">
            <svg
              viewBox="0 0 640 76"
              fill="none"
              className="w-full h-auto"
              role="img"
              aria-label="Diagram alur atribusi iklan berbayar ke parameter UTM dan GA4"
            >
              <AnimatedSvgPath
                d="M110 38 L250 38"
                stroke="#052C65"
                strokeWidth={2.2}
                delay={0.05}
                duration={0.55}
              />
              <AnimatedSvgPath
                d="M390 38 L525 38"
                stroke="#6B1F2B"
                strokeWidth={2.2}
                strokeDasharray="5 5"
                delay={0.22}
                duration={0.55}
              />
              <rect x="8" y="14" width="132" height="48" rx="4" fill="#EAF7FC" stroke="#052C65" strokeWidth="1.8" />
              <text x="74" y="34" textAnchor="middle" fill="#052C65" fontSize="11" fontWeight="700">
                {activeGroup.code}
              </text>
              <text x="74" y="49" textAnchor="middle" fill="#052C65" fontSize="9.5">
                {activeGroup.platform.split(' ')[0]}
              </text>

              <rect x="236" y="14" width="168" height="48" rx="4" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.8" />
              <text x="320" y="34" textAnchor="middle" fill="#6B1F2B" fontSize="11" fontWeight="700">
                Taksonomi UTM Wajib
              </text>
              <text x="320" y="49" textAnchor="middle" fill="#4E151E" fontSize="9">
                source · medium · campaign
              </text>

              <rect x="506" y="14" width="126" height="48" rx="4" fill="#052C65" />
              <text x="569" y="34" textAnchor="middle" fill="#BCE4F4" fontSize="11" fontWeight="700">
                GA4 Hooks Aktif
              </text>
              <text x="569" y="49" textAnchor="middle" fill="#FFFDF8" fontSize="9">
                select_item · CTA
              </text>
            </svg>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-[#052C65]/12">
              <div>
                <p className="font-bold text-[#6B1F2B]">Target Kata Kunci &amp; Audiens</p>
                <p className="text-[#2B1B1B]/85 mt-0.5 leading-relaxed">{activeGroup.keywords}</p>
              </div>
              <div>
                <p className="font-bold text-[#052C65]">Halaman Tujuan &amp; Sasaran</p>
                <p className="text-[#2B1B1B]/85 mt-0.5 leading-relaxed">
                  <strong>{activeGroup.destination}</strong> — {activeGroup.goal}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-[#052C65]/15 pt-2 text-xs">
            <span className="font-bold text-[#052C65]">Standar UTM Terdokumentasi: </span>
            <span className="font-mono text-[11px] text-[#2B1B1B]/80 break-all">
              ?utm_source=google|tiktok&amp;utm_medium=cpc|paid_social&amp;utm_campaign=mpasi_q1&amp;utm_content=bundling_8m
            </span>
          </div>
        </div>

        {/* Right: Stage 1 — Strict Separation of Readiness vs Pending Realization */}
        <NarrativeStage
          visible={showPending}
          direction="left"
          className="lg:col-span-5 flex flex-col justify-between gap-3 bg-[#FFFDF8] border-t-2 border-[#6B1F2B] p-4 sm:p-5"
        >
          <div className="space-y-3">
            <EvidenceStatusText tier="pending" />
            <h3 className="portfolio-display text-lg sm:text-xl font-bold text-[#6B1F2B]">
              Status Realisasi &amp; Data Iklan (Nol Angka Estimasi Fiktif)
            </h3>
            <p className="text-xs text-[#2B1B1B]/78 leading-relaxed">
              Layer tracking kode sudah <strong>terpasang</strong> di{' '}
              <span className="font-mono">analytics.ts</span>, sedangkan hasil kampanye tetap
              ditandai menunggu ekspor resmi Google Ads &amp; TikTok Ads Manager:
            </p>

            <div className="divide-y divide-[#6B1F2B]/12 border-t border-b border-[#6B1F2B]/15 text-xs">
              {[
                ['Layer Event GA4 (analytics.ts)', 'Terpasang (5 Hook)', 'verified'],
                ['Struktur 3 Ad Group & UTM', 'Blueprint Siap Uji', 'conceptual'],
                ['Realisasi Spend Iklan (Rp)', 'Menunggu Invoice / CSV', 'pending'],
                ['Impressions, Clicks, CTR, CPC', 'Menunggu Ekspor Ads', 'pending'],
                ['Konversi & ROAS Teratribusi', 'Menunggu GA4 + Ads Match', 'pending'],
              ].map(([metric, state, kind]) => (
                <div key={metric} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#2B1B1B]/85">{metric}</span>
                  <span
                    className={`font-semibold text-right ${
                      kind === 'verified'
                        ? 'text-[#2D6E26]'
                        : kind === 'conceptual'
                        ? 'text-[#8C4C00]'
                        : 'text-[#6B1F2B]'
                    }`}
                  >
                    {state}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#052C65] border-t border-[#052C65]/15 pt-2.5 leading-relaxed">
            <strong>Prosedur Sidang:</strong> Setelah uji saldo iklan (mis. Rp50rb–100rb/hari)
            berjalan, ekspor CSV Ads &amp; GA4 langsung melengkapi Slide 19 tanpa mengubah metrik kode.
          </p>
        </NarrativeStage>
      </div>
    </div>
  );
};

/**
 * SLIDE 15 — TikTok Live Playbook & Broadcast Timeline Scrubber
 */
const LIVE_SEGMENTS = [
  {
    id: 'seg1',
    time: '00–10 mnt',
    durationMin: 10,
    title: 'Hook Masalah GTM & BB Seret',
    detail:
      'Menyapa Bunda yang baru masuk ruang live, memancing kolom komentar menyebut usia si kecil (6M+ atau 8M+), dan membuka perbedaan porsi makan harian.',
    cta: 'Pin komentar tanya usia bayi & kenalkan profil akun @sobatbunda.ofc.',
  },
  {
    id: 'seg2',
    time: '10–35 mnt',
    durationMin: 25,
    title: 'Demo Tekstur Live (6M+ vs 8M+)',
    detail:
      'Memperlihatkan langsung perbedaan serat Abon 6M+ yang lumer di bubur hangat vs kriuk lembut Kremesan 8M+ (0% MSG sintetis, oil-spinner tiris).',
    cta: 'Tampilkan tabel gizi per 10g di kamera & sematkan keranjang sesuai usia.',
  },
  {
    id: 'seg3',
    time: '35–50 mnt',
    durationMin: 15,
    title: 'Bundling Closing Kejar Free Ongkir',
    detail:
      'Mengarahkan checkout ke Paket 3 Varian (Rp99rb–115rb) atau kombinasi 2 produk agar melampaui ambang gratis ongkir Rp120.000 tanpa memotong MAP satuan.',
    cta: 'Sorot Paket Hemat 15% untuk rotasi 3 rasa dalam satu minggu.',
  },
  {
    id: 'seg4',
    time: '50–60 mnt',
    durationMin: 10,
    title: 'Q&A Alergi & Arahkan WA Care',
    detail:
      'Menjawab pertanyaan sensitivitas ikan laut vs daging ayam kampung serta mengarahkan konsultasi detail pasca-siaran ke WhatsApp Bunda Care.',
    cta: 'Tutup sesi dengan jadwal siaran berikutnya & ringkasan keranjang kuning.',
  },
] as const;

const LIVE_TOPICS = [
  { topic: 'Abon 6M+ (Serat Halus)', share: 'Fase Awal', detail: 'Ayam Kampung & Ikan Lele larut bubur' },
  { topic: 'Kremesan 8M+ (Tekstur)', share: 'Naik Tekstur', detail: '10 varian protein hewani rendah natrium' },
  { topic: 'Strategi GTM & BB', share: 'Edukasi Inti', detail: 'Rotasi rasa + feeding rules IDAI' },
  { topic: 'Logistik Dry-SKU', share: 'Nasional', detail: 'Ziplock tahan suhu ruang tanpa frozen' },
] as const;

const LIVE_OBJECTIONS = [
  {
    q: '“Kok lebih mahal dari abon kiloan biasa di pasar?”',
    a: 'Fokus kami 100% daging & ikan asli dengan penirisan oil-spinner, 0% MSG sintetis, dan natrium terkontrol untuk ginjal bayi — berbeda dari abon dewasa yang tinggi gula-garam.',
  },
  {
    q: '“Anak baru 6 bulan belum tumbuh gigi, aman?”',
    a: 'Untuk 6 bulan penuh, gunakan Abon Ayam Kampung / Ikan Lele yang berserat kapas langsung lumer terkena bubur hangat. Kremesan disarankan mulai 8M+ atau diremukkan.',
  },
  {
    q: '“Apakah aman dikirim ke luar Pulau Jawa?”',
    a: 'Ya, tim menyeleksi khusus 24 SKU kering tahan suhu ruang tanpa rantai dingin agar aman dikirim ekspedisi reguler nasional.',
  },
  {
    q: '“Ada nomor P-IRT atau sertifikat Halalnya?”',
    a: 'Produk bersumber resmi dari produsen Momacy; verifikasi foto fisik nomor P-IRT & sertifikat Halal tertera pada antrean bukti tim sebelum sidang.',
  },
] as const;

export const Slide15TikTokLive: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const [segmentIdx, setSegmentIdx] = useState(0);
  const [objIdx, setObjIdx] = useState(0);
  const activeSeg = LIVE_SEGMENTS[segmentIdx] || LIVE_SEGMENTS[0];
  const showObjections = revealAll || narrativeStep >= 1;
  const showStatusSplit = revealAll || narrativeStep >= 2;

  return (
    <div className="flex flex-col justify-between gap-3.5 h-full min-h-0" data-interactive="true">
      {/* Top Broadcast Scrubber & Structure Counters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start border-b border-[#6B1F2B]/15 pb-3.5 shrink-0">
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Video className="w-4 h-4 text-[#6B1F2B]" />
              <span className="text-xs font-bold text-[#6B1F2B]">
                Rundown Terstruktur 60 Menit · @sobatbunda.ofc
              </span>
            </div>
            <EvidenceStatusText tier="conceptual" />
          </div>

          {/* Interactive Timeline Bar (Proportional 10 / 25 / 15 / 10 min) */}
          <div className="flex items-stretch gap-1">
            {LIVE_SEGMENTS.map((seg, idx) => {
              const selected = idx === segmentIdx;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSegmentIdx(idx)}
                  style={{ flexGrow: seg.durationMin }}
                  className={`text-left px-3 py-2 border transition-colors cursor-pointer min-w-0 ${
                    selected
                      ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                      : 'bg-[#FFF7E8] text-[#2B1B1B] border-[#6B1F2B]/15 hover:bg-[#FFF0F0]'
                  }`}
                >
                  <span
                    className={`block text-[10px] font-bold portfolio-tabular ${
                      selected ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
                    }`}
                  >
                    {seg.time}
                  </span>
                  <span className="portfolio-display text-xs font-bold truncate block mt-0.5">
                    {seg.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Segment Detail */}
          <div className="flex flex-wrap items-baseline justify-between gap-3 bg-[#FFFDF8] border-l-2 border-[#6B1F2B] pl-3.5 py-1.5">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[#2B1B1B]">
                {activeSeg.detail}
              </p>
              <p className="text-[11px] text-[#052C65] mt-0.5 font-medium">
                Aksi Host: {activeSeg.cta}
              </p>
            </div>
          </div>
        </div>

        {/* Verified Setup Counters */}
        <div className="lg:col-span-4 grid grid-cols-3 gap-3 border-t lg:border-t-0 lg:border-l border-[#6B1F2B]/15 pt-3 lg:pt-0 lg:pl-4">
          <div>
            <p className="portfolio-display text-2xl sm:text-3xl font-bold text-[#6B1F2B]">
              <AnimatedCounter value={60} />
            </p>
            <p className="text-[11px] text-[#2B1B1B]/72 leading-tight">Menit alur siaran baku</p>
          </div>
          <div>
            <p className="portfolio-display text-2xl sm:text-3xl font-bold text-[#052C65]">
              <AnimatedCounter value={4} />
            </p>
            <p className="text-[11px] text-[#2B1B1B]/72 leading-tight">Babak skrip &amp; respon</p>
          </div>
          <div>
            <p className="portfolio-display text-2xl sm:text-3xl font-bold text-[#2D6E26]">
              <AnimatedCounter value={24} />
            </p>
            <p className="text-[11px] text-[#2B1B1B]/72 leading-tight">SKU kering bebas beku</p>
          </div>
        </div>
      </div>

      {/* Stage 1: Topics Breakdown + Objection Handling Playbook */}
      <NarrativeStage
        visible={showObjections}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0"
      >
        {/* Audience Topic Matrix */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
            Cakupan Topik Audiens Selama Siaran
          </p>
          <div className="divide-y divide-[#052C65]/12 border-t border-b border-[#052C65]/15">
            {LIVE_TOPICS.map((t) => (
              <div key={t.topic} className="py-2 flex items-baseline justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-[#2B1B1B] block">{t.topic}</span>
                  <span className="text-[11px] text-[#2B1B1B]/70">{t.detail}</span>
                </div>
                <span className="text-[11px] font-semibold text-[#6B1F2B] shrink-0">
                  {t.share}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Objection Playbook */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-2.5 bg-[#FFF0F0]/75 p-4 border-t-2 border-[#6B1F2B]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
            Objection Handling Playbook (Klik Pertanyaan Umum Bunda)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {LIVE_OBJECTIONS.map((obj, idx) => (
              <button
                key={obj.q}
                type="button"
                onClick={() => setObjIdx(idx)}
                className={`text-left px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  objIdx === idx
                    ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                    : 'bg-[#FFFDF8] text-[#2B1B1B] border-[#6B1F2B]/15 hover:bg-white'
                }`}
              >
                {obj.q}
              </button>
            ))}
          </div>
          <div className="bg-[#FFFDF8] border border-[#6B1F2B]/15 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#052C65]">
              Skrip Jawaban Terpandu Host &amp; CS:
            </span>
            <p className="text-xs sm:text-sm text-[#2B1B1B]/90 mt-1 leading-relaxed">
              {LIVE_OBJECTIONS[objIdx].a}
            </p>
          </div>
        </div>
      </NarrativeStage>

      {/* Stage 2: Explicit Live Telemetry Honesty Strip */}
      <NarrativeStage
        visible={showStatusSplit}
        className="border-t border-[#6B1F2B]/20 pt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0"
      >
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#2D6E26]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Siap: Akun @sobatbunda.ofc, Katalog 24 SKU kering, &amp; Skrip Live 4 Babak
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B1F2B]">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          Belum Tersedia (Menunggu Ekspor Live Center): Peak Viewers, GMV Live, Orders, Watch Duration
        </span>
      </NarrativeStage>
    </div>
  );
};

/**
 * SLIDE 16 — E-Commerce Channel Execution: Triad Storefront
 */
const STOREFRONTS = [
  {
    no: '01',
    icon: ShoppingBag,
    title: 'SobatBunda Web Catalog',
    handle: 'sobatbunda.vercel.app/shop',
    tier: 'verified' as const,
    accent: '#052C65',
    summary: 'Etalase resmi berbasis edukasi gizi dengan perbandingan detail 12 varian.',
    points: [
      'Katalog 12 varian (24 SKU) lengkap dengan tabel nutrisi per 10g & filter kategori.',
      'Interactive hub: Bandingkan Gizi (/bandingkan), Kuis MPASI, & Kalkulator Gizi.',
      '6 Paket Bundling Hemat 15% dengan pemicu gratis ongkir ≥ Rp120.000.',
    ],
  },
  {
    no: '02',
    icon: Video,
    title: 'TikTok Shop & Live Commerce',
    handle: '@sobatbunda.ofc',
    tier: 'pending' as const,
    accent: '#6B1F2B',
    summary: 'Corong demo tekstur real-time & keranjang kuning bebas risiko produk beku.',
    points: [
      'Menjual khusus 24 SKU kering tahan suhu ruang (sesuai hasil audit Mas Angga).',
      'Kepatuhan penuh terhadap Anti-Dumping MAP pada seluruh SKU satuan.',
      'Data pesanan, GMV, & durasi siaran menunggu lampiran ekspor Seller Center.',
    ],
  },
  {
    no: '03',
    icon: MessageCircle,
    title: 'WhatsApp Bunda Care',
    handle: '+62 878-6809-9797',
    tier: 'verified' as const,
    accent: '#4E151E',
    summary: 'Layanan konsultasi personal alergi/usia & jalur repeat order cepat.',
    points: [
      'Dual Checkout langsung dari keranjang website ke template pesan WhatsApp.',
      'Pendampingan pemilihan varian aman alergi serta pemesanan paket bundling.',
      'Jam layanan resmi di siteConfig: Senin–Sabtu, 08.00–16.00 WIB.',
    ],
  },
] as const;

export const Slide16EcommerceExecution: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const showOperations = revealAll || narrativeStep >= 1;

  return (
    <div className="flex flex-col justify-between gap-5 h-full min-h-0">
      {/* Shared Governance Banner */}
      <div className="border-b border-[#6B1F2B]/18 pb-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
            Arsitektur Triad Storefront Terintegrasi
          </span>
          <h2 className="portfolio-display text-xl sm:text-2xl font-bold text-[#2B1B1B]">
            Satu Aturan MAP &amp; Ambang Free Ongkir Rp120.000 di Tiga Etalase
          </h2>
        </div>
        <span className="text-xs font-semibold text-[#052C65]">
          Zero Price-War Policy Across All Channels
        </span>
      </div>

      {/* Open 3-Column Hairline Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        {STOREFRONTS.map((sf, idx) => {
          const Icon = sf.icon;
          return (
            <div
              key={sf.no}
              className={`flex flex-col justify-between gap-4 ${
                idx < 2 ? 'lg:border-r lg:border-[#2B1B1B]/14 lg:pr-6' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="portfolio-display text-3xl font-bold opacity-85"
                    style={{ color: sf.accent }}
                  >
                    {sf.no}
                  </span>
                  <EvidenceStatusText tier={sf.tier} />
                </div>

                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" style={{ color: sf.accent }} />
                  <h3
                    className="portfolio-display text-xl font-bold leading-snug"
                    style={{ color: sf.accent }}
                  >
                    {sf.title}
                  </h3>
                </div>

                <p className="font-mono text-xs text-[#2B1B1B]/72">{sf.handle}</p>
                <p className="text-xs sm:text-sm font-medium text-[#2B1B1B]/85 leading-relaxed">
                  {sf.summary}
                </p>

                <NarrativeStage
                  visible={showOperations}
                  delay={idx * 0.06}
                  className="pt-3 border-t border-[#2B1B1B]/12"
                >
                  <ul className="space-y-2 text-xs text-[#2B1B1B]/85 leading-relaxed">
                    {sf.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <ArrowRight
                          className="w-3.5 h-3.5 mt-0.5 shrink-0"
                          style={{ color: sf.accent }}
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </NarrativeStage>
              </div>

              <p className="text-[11px] font-semibold text-[#2B1B1B]/65 border-t border-[#2B1B1B]/10 pt-2">
                100% Patuh Harga Dasar Supplier Momacy
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * SLIDE 17 — Conversion Funnel & Campaign Metrics Integrity (Burgundy Statement)
 */
export const Slide17MetricsIntegrity: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  liveArticles,
}) => {
  const showLedger = revealAll || narrativeStep >= 1;
  const publishedCount = liveArticles.length || 22;

  const ledger = [
    {
      layer: 'Web Storefront & Interactive Hub',
      readyInfra: '12 Varian / 24 SKU + 6 Bundling + 5 Hook Event GA4 (analytics.ts)',
      pendingEmpirical: 'Total Sessions, Engagement Rate, & GA4 Property ID belum dilampirkan',
    },
    {
      layer: 'Organic SEO & Blog Content',
      readyInfra: `${publishedCount} Artikel Terbit + Dynamic XML Sitemap + Prerender + JSON-LD`,
      pendingEmpirical: 'Impressions, Organic Clicks, & Avg. Position dari ekspor Search Console',
    },
    {
      layer: 'Paid Media (Google & TikTok Ads)',
      readyInfra: 'Arsitektur 3 Ad Group + Taksonomi UTM terstandarisasi',
      pendingEmpirical: 'Realisasi Spend, CTR (%), CPC (Rp), & Paid Conversions menunggu ekspor Ads',
    },
    {
      layer: 'TikTok Shop & WhatsApp Checkout',
      readyInfra: 'Dual Checkout WhatsApp Care + @sobatbunda.ofc + Anti-Dumping MAP',
      pendingEmpirical: 'GMV Aktual (Rp), Total Orders, CVR (%), & Realized Blended ROAS menunggu Seller Center',
    },
  ];

  return (
    <div className="flex flex-col justify-between gap-5 h-full min-h-0">
      {/* Editorial Statement on Burgundy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end border-b border-[#FCC4C4]/25 pb-4 shrink-0">
        <div className="lg:col-span-7 space-y-2">
          <EvidenceStatusText tier="pending" dark />
          <MaskedHeadline className="portfolio-display text-3xl sm:text-5xl font-bold text-[#FFFDF8] leading-tight">
            Nol Angka Fiktif.
          </MaskedHeadline>
        </div>
        <p className="lg:col-span-5 text-xs sm:text-sm text-[#FCC4C4] leading-relaxed">
          Demi integritas ilmiah STIE Surakarta, seluruh metrik konversi, GMV, dan ROAS aktual
          sengaja dipertahankan kosong sampai bukti ekspor resmi diunggah tim pada Lampiran Sidang.
        </p>
      </div>

      {/* Stage 1: Ruled Ledger */}
      <NarrativeStage visible={showLedger} className="flex-1 min-h-0 overflow-y-auto pf-scroll-subtle pf-scroll-subtle-dark">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#FCC4C4]/30 text-[11px] uppercase tracking-wider text-[#FFD84D]">
              <th className="py-2.5 pr-4 font-bold">Lapisan Kanal</th>
              <th className="py-2.5 px-4 font-bold">Kesiapan Infrastruktur (Terverifikasi)</th>
              <th className="py-2.5 pl-4 font-bold">Data Empiris (Menunggu Bukti Resmi)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#FCC4C4]/15">
            {ledger.map((row) => (
              <tr key={row.layer} className="align-top">
                <td className="py-3 pr-4 font-bold text-white">{row.layer}</td>
                <td className="py-3 px-4 text-[#BCE4F4] leading-relaxed">
                  <span className="inline-flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{row.readyInfra}</span>
                  </span>
                </td>
                <td className="py-3 pl-4 text-[#FCC4C4] leading-relaxed">
                  <span className="inline-flex items-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{row.pendingEmpirical}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </NarrativeStage>

      <div className="border-t border-[#FCC4C4]/25 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FFFDF8]/80 shrink-0">
        <span>Kesiapan sistem telah diverifikasi langsung pada source code produksi SobatBunda.</span>
        <span className="font-mono text-[#FFD84D]">Zero Fabricated Metrics Policy</span>
      </div>
    </div>
  );
};

/**
 * SLIDE 18 — Interactive Unit Economics Waterfall & ROAS Simulator
 */
type EconomicsScenarioKey = 'bundle80' | 'singleKremesan' | 'singleAbon';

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
  bundle80: {
    shortLabel: 'Bundling 3×80g',
    label: 'Paket Bundling 3×80g (Hemat 15%)',
    sellingPrice: 113000,
    cogsMomacy: 78000,
    packagingAndHandling: 3500,
    defaultAdCost: 18000,
  },
  singleKremesan: {
    shortLabel: 'Kremesan 1×80g',
    label: 'Satuan Kremesan 80g (Rata-rata MAP)',
    sellingPrice: 39000,
    cogsMomacy: 26000,
    packagingAndHandling: 2000,
    defaultAdCost: 9000,
  },
  singleAbon: {
    shortLabel: 'Abon 1×50g',
    label: 'Satuan Abon Ayam Kampung 50g (MAP)',
    sellingPrice: 38000,
    cogsMomacy: 32000,
    packagingAndHandling: 2000,
    defaultAdCost: 4000,
  },
};

export const Slide18UnitEconomics: React.FC<SlideRenderProps> = () => {
  const reduced = useReducedMotion();
  const [scenario, setScenario] = useState<EconomicsScenarioKey>('bundle80');
  const [feePercent, setFeePercent] = useState<number>(8);
  const [promoPercent, setPromoPercent] = useState<number>(5);
  const [adCostPerOrder, setAdCostPerOrder] = useState<number>(18000);

  const base = ECONOMICS_SCENARIOS[scenario];
  const platformFeeRp = Math.round((base.sellingPrice * feePercent) / 100);
  const promoRp = Math.round((base.sellingPrice * promoPercent) / 100);
  const opsCostRp = platformFeeRp + promoRp;
  const grossBeforeAds =
    base.sellingPrice - base.cogsMomacy - base.packagingAndHandling - opsCostRp;
  const netContribution = grossBeforeAds - adCostPerOrder;
  const preAdMarginPct = (grossBeforeAds / base.sellingPrice) * 100;
  const breakEvenRoas = grossBeforeAds > 0 ? base.sellingPrice / grossBeforeAds : null;

  // Compute SVG waterfall bar coordinates (plot area y: 20..185, height=165)
  const waterfallBars = useMemo(() => {
    const plotTop = 20;
    const plotHeight = 160;
    const maxScale = Math.max(base.sellingPrice, base.sellingPrice - Math.min(0, netContribution));
    const toY = (val: number) => plotTop + plotHeight - (Math.max(0, val) / maxScale) * plotHeight;

    const afterCogs = base.sellingPrice - base.cogsMomacy;
    const afterPack = afterCogs - base.packagingAndHandling;
    const afterOps = afterPack - opsCostRp;

    return [
      {
        label: 'MAP Bruto',
        yTop: toY(base.sellingPrice),
        yBottom: toY(0),
        amount: base.sellingPrice,
        color: '#052C65',
      },
      {
        label: '−HPP',
        yTop: toY(base.sellingPrice),
        yBottom: toY(afterCogs),
        amount: -base.cogsMomacy,
        color: '#C96F6F',
      },
      {
        label: '−Packing',
        yTop: toY(afterCogs),
        yBottom: toY(afterPack),
        amount: -base.packagingAndHandling,
        color: '#D9936A',
      },
      {
        label: '−Fee/Promo',
        yTop: toY(afterPack),
        yBottom: toY(Math.max(0, afterOps)),
        amount: -opsCostRp,
        color: '#E07A5F',
      },
      {
        label: 'Pre-Ads',
        yTop: toY(Math.max(0, grossBeforeAds)),
        yBottom: toY(0),
        amount: grossBeforeAds,
        color: '#4E79A7',
      },
      {
        label: '−CPA Iklan',
        yTop: toY(Math.max(0, grossBeforeAds)),
        yBottom: toY(Math.max(0, netContribution)),
        amount: -adCostPerOrder,
        color: '#B84A62',
      },
      {
        label: 'Net Laba',
        yTop: toY(Math.max(0, netContribution)),
        yBottom: toY(0),
        amount: netContribution,
        color: netContribution >= 0 ? '#2D6E26' : '#C22B2B',
      },
    ];
  }, [base, opsCostRp, grossBeforeAds, netContribution, adCostPerOrder]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0" data-interactive="true">
      {/* Left: Controls & Sliders */}
      <div className="lg:col-span-5 flex flex-col justify-between gap-3 border-r-0 lg:border-r border-[#6B1F2B]/15 lg:pr-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <EvidenceStatusText tier="conceptual" />
            <span className="text-[11px] font-semibold text-[#6B1F2B]">
              Model Simulasi Sensitivitas AOV
            </span>
          </div>

          {/* Scenario Switcher */}
          <div className="grid grid-cols-3 gap-1 bg-[#FFF7E8] p-1 border border-[#6B1F2B]/15">
            {(Object.keys(ECONOMICS_SCENARIOS) as EconomicsScenarioKey[]).map((key) => {
              const item = ECONOMICS_SCENARIOS[key];
              const active = scenario === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setScenario(key);
                    setAdCostPerOrder(item.defaultAdCost);
                  }}
                  className={`px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'bg-[#6B1F2B] text-white' : 'text-[#2B1B1B] hover:bg-white'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Interactive Range Sliders */}
          <div className="space-y-3 text-xs pt-1">
            <label className="block">
              <div className="flex justify-between font-semibold mb-1">
                <span>Biaya Admin Platform / Payment</span>
                <span className="portfolio-tabular text-[#6B1F2B]">{feePercent}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                step={1}
                value={feePercent}
                onChange={(e) => setFeePercent(Number(e.target.value))}
                className="w-full pf-range bg-[#6B1F2B]/15 text-[#6B1F2B]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold mb-1">
                <span>Subsidi Voucher / Ongkir Tim</span>
                <span className="portfolio-tabular text-[#6B1F2B]">{promoPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={promoPercent}
                onChange={(e) => setPromoPercent(Number(e.target.value))}
                className="w-full pf-range bg-[#6B1F2B]/15 text-[#6B1F2B]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold mb-1">
                <span>Simulasi CPA / Biaya Iklan per Order</span>
                <span className="portfolio-tabular text-[#052C65]">{formatIdr(adCostPerOrder)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={35000}
                step={1000}
                value={adCostPerOrder}
                onChange={(e) => setAdCostPerOrder(Number(e.target.value))}
                className="w-full pf-range bg-[#052C65]/15 text-[#052C65]"
              />
            </label>
          </div>
        </div>

        {/* Live Animated KPI Summary Strip */}
        <div className="grid grid-cols-3 gap-3 border-t border-[#6B1F2B]/18 pt-3 portfolio-tabular">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#2B1B1B]/65">
              Margin Pre-Ads
            </p>
            <p className="portfolio-display text-xl sm:text-2xl font-bold text-[#052C65]">
              <AnimatedCounter value={preAdMarginPct} formatter={(v) => `${v.toFixed(1)}%`} />
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#2B1B1B]/65">
              BEP ROAS
            </p>
            <p className="portfolio-display text-xl sm:text-2xl font-bold text-[#6B1F2B]">
              {breakEvenRoas !== null ? (
                <AnimatedCounter value={breakEvenRoas} formatter={(v) => `${v.toFixed(2)}×`} />
              ) : (
                'N/A'
              )}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#2B1B1B]/65">
              Net / Order
            </p>
            <p
              className={`portfolio-display text-xl sm:text-2xl font-bold ${
                netContribution >= 0 ? 'text-[#2D6E26]' : 'text-[#C22B2B]'
              }`}
            >
              <AnimatedCounter value={netContribution} formatter={(v) => formatIdr(v)} />
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#2B1B1B]/72 leading-relaxed border-t border-[#6B1F2B]/12 pt-2">
          Acuan HPP bersumber dari harga resmi Momacy vs harga ritel MAP SobatBunda. Menaikkan AOV ke
          <strong> Paket Bundling 3×80g</strong> menaikkan ruang CPA iklan hampir 2× lipat dibanding
          eceran 1 kemasan.
        </p>
      </div>

      {/* Right: Live SVG Waterfall Chart + Ruled Breakdown */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
            Visualisasi Waterfall Dinamis — {base.label}
          </p>
          <div className="bg-[#FFF7E8]/70 border border-[#6B1F2B]/15 p-3 mt-1.5">
            <svg
              viewBox="0 0 560 210"
              className="w-full h-auto"
              role="img"
              aria-label={`Diagram waterfall unit economics untuk ${base.label}`}
            >
              <line x1="20" y1="180" x2="540" y2="180" stroke="#2B1B1B" strokeOpacity="0.22" />
              {waterfallBars.map((bar, idx) => {
                const x = 28 + idx * 74;
                const height = Math.max(4, Math.abs(bar.yBottom - bar.yTop));
                const y = Math.min(bar.yTop, bar.yBottom);
                return (
                  <g key={bar.label}>
                    {reduced ? (
                      <rect x={x} y={y} width="52" height={height} rx="3" fill={bar.color} />
                    ) : (
                      <motion.rect
                        x={x}
                        width="52"
                        rx="3"
                        fill={bar.color}
                        initial={false}
                        animate={{ y, height }}
                        transition={{ duration: 0.32, ease: KEYNOTE_EASE }}
                      />
                    )}
                    <text
                      x={x + 26}
                      y={Math.max(12, y - 5)}
                      textAnchor="middle"
                      fill="#2B1B1B"
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {bar.amount < 0 ? `−${Math.round(Math.abs(bar.amount) / 1000)}rb` : `${Math.round(bar.amount / 1000)}rb`}
                    </text>
                    <text
                      x={x + 26}
                      y="198"
                      textAnchor="middle"
                      fill="#2B1B1B"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {bar.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Exact Tabular Breakdown */}
        <div className="divide-y divide-[#2B1B1B]/10 border-t border-b border-[#2B1B1B]/15 text-xs portfolio-tabular">
          <div className="py-1.5 flex justify-between font-bold text-[#052C65]">
            <span>Harga Jual Bruto (Patuh MAP)</span>
            <span>{formatIdr(base.sellingPrice)}</span>
          </div>
          <div className="py-1.5 flex justify-between text-[#2B1B1B]/80">
            <span>− HPP Supplier Momacy (Dropship)</span>
            <span>−{formatIdr(base.cogsMomacy)}</span>
          </div>
          <div className="py-1.5 flex justify-between text-[#2B1B1B]/80">
            <span>− Kemasan Tambahan &amp; Handling</span>
            <span>−{formatIdr(base.packagingAndHandling)}</span>
          </div>
          <div className="py-1.5 flex justify-between text-[#2B1B1B]/80">
            <span>− Admin ({feePercent}%) &amp; Subsidi Promo ({promoPercent}%)</span>
            <span>−{formatIdr(opsCostRp)}</span>
          </div>
          <div className="py-1.5 flex justify-between font-semibold text-[#052C65]">
            <span>Margin Kontribusi Sebelum Iklan</span>
            <span>{formatIdr(grossBeforeAds)}</span>
          </div>
          <div className="py-1.5 flex justify-between text-[#6B1F2B]">
            <span>− Simulasi Biaya Iklan (CPA)</span>
            <span>−{formatIdr(adCostPerOrder)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
