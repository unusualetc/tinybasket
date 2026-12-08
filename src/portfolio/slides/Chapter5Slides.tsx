import React, { useState } from 'react';
import {
  Clock,
  Eye,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { sectionImages } from '../../data/sectionImages';
import { Doodle } from '../../components/ui/Doodle';
import {
  ACADEMIC_METADATA,
  EVIDENCE_GALLERY_ITEMS,
} from '../portfolioData';
import {
  AnimatedSvgPath,
  ClipImageReveal,
  MaskedHeadline,
  NarrativeStage,
} from '../motion/MotionPrimitives';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 19 — Creative Proof & Production Evidence Gallery (Editorial Masonry)
 */
export const Slide19EvidenceGallery: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  const verifiedCount = EVIDENCE_GALLERY_ITEMS.filter((i) => i.status === 'verified').length;
  const pendingCount = EVIDENCE_GALLERY_ITEMS.filter((i) => i.status === 'pending').length;

  return (
    <div className="flex flex-col h-full min-h-0 gap-3.5" data-interactive="true">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#6B1F2B]/15 pb-2.5 shrink-0">
        <p className="text-xs sm:text-sm text-[#2B1B1B]/82">
          Kurasi bukti nyata produksi di repositori serta slot bukti resmi yang menanti unggahan
          ekspor tim. Klik item mana pun untuk pratinjau ukuran penuh.
        </p>
        <div className="flex items-center gap-4 text-xs font-bold shrink-0">
          <span className="text-[#2D6E26]">{verifiedCount} Terverifikasi</span>
          <span className="text-[#6B1F2B]">{pendingCount} Menunggu Tim</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 overflow-y-auto pf-scroll-subtle flex-1 min-h-0 pr-1">
        {EVIDENCE_GALLERY_ITEMS.map((item, idx) => {
          const colSpan =
            idx === 0 || idx === 1
              ? 'lg:col-span-6'
              : 'lg:col-span-3';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onOpenLightbox({
                  title: item.title,
                  subtitle: item.category,
                  tier: item.status,
                  image: item.image,
                  bodyParagraphs: [item.summary, item.detailText],
                })
              }
              className={`${colSpan} text-left bg-[#FFFDF8] hover:bg-white border border-[#6B1F2B]/18 hover:border-[#6B1F2B]/55 flex flex-col justify-between transition-colors cursor-pointer group overflow-hidden`}
            >
              {item.image ? (
                <ClipImageReveal
                  src={item.image}
                  alt={item.title}
                  delay={0.05 + idx * 0.04}
                  aspectClass={idx < 2 ? 'h-40 sm:h-44 w-full' : 'h-32 w-full'}
                  imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <div className="h-32 w-full bg-[#FFF0F0] border-b border-dashed border-[#6B1F2B]/35 flex flex-col items-center justify-center p-4 text-center">
                  <Clock className="w-6 h-6 text-[#6B1F2B]/75 mb-1.5" />
                  <span className="text-xs font-bold text-[#6B1F2B]">Slot Lampiran Resmi Tim</span>
                  <span className="text-[11px] text-[#4E151E]/75 mt-0.5">{item.category}</span>
                </div>
              )}

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-1.5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <EvidenceStatusText tier={item.status} />
                    <Eye className="w-3.5 h-3.5 opacity-45 group-hover:opacity-100 text-[#6B1F2B]" />
                  </div>
                  <h4 className="portfolio-display text-sm sm:text-base font-bold text-[#2B1B1B] mt-1 leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#2B1B1B]/75 mt-1 line-clamp-2">{item.summary}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * SLIDE 20 — Challenges, Bottlenecks & Strategic Mitigations
 */
const CHALLENGES_LIST = [
  {
    no: '01',
    problem: 'Penolakan Produk Frozen Food di TikTok Shop',
    risk: 'Risiko pembusukan saat pengiriman reguler menghambat ekspansi ke luar kota.',
    mitigation: 'Seleksi tegas hanya menjual 24 SKU kering tahan suhu ruang (Kremesan & Abon Momacy).',
  },
  {
    no: '02',
    problem: 'Batas Anti-Dumping MAP vs Sensitivitas Harga Bunda',
    risk: 'Dilarang memangkas harga satuan di bawah daftar resmi supplier Momacy.',
    mitigation: 'Rekayasa 6 Paket Bundling 3 Varian (hemat 14–15%) & pemicu gratis ongkir Rp120.000.',
  },
  {
    no: '03',
    problem: 'Skeptisisme Orang Tua pada Taburan MPASI Kemasan',
    risk: 'Kekhawatiran soal MSG, garam berlebih, serta keamanan tekstur tersedak bayi 6 bulan.',
    mitigation: 'Transparansi tabel gizi per 10g, pemisahan Abon 6M+ vs Kremesan 8M+, & rujukan IDAI/WHO.',
  },
  {
    no: '04',
    problem: 'Beban Konsistensi Produksi Artikel Blog Harian',
    risk: 'Penulisan manual memakan waktu tinggi dan rentan inkonsistensi tautan internal SKU.',
    mitigation: 'Otomatisasi editorial hibrida Notion + Gemini QC + validasi registry link anti-broken.',
  },
  {
    no: '05',
    problem: 'Fragmentasi Pengukuran Lintas Web, WA & TikTok Shop',
    risk: 'Atribusi konversi mudah terputus apabila parameter kampanye tidak seragam.',
    mitigation: 'Standarisasi taksonomi UTM + 5 event hook GA4 + pencatatan terstruktur WA Care.',
  },
] as const;

export const Slide20ChallengesMitigations: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const showSecondHalf = revealAll || narrativeStep >= 1;

  return (
    <div className="flex flex-col justify-between gap-3 h-full min-h-0">
      <p className="text-xs sm:text-sm text-[#2B1B1B]/80 border-b border-[#6B1F2B]/15 pb-2.5 shrink-0">
        Evaluasi objektif lima hambatan utama di lapangan beserta langkah mitigasi yang telah
        dieksekusi dalam ekosistem SobatBunda.
      </p>

      <div className="divide-y divide-[#6B1F2B]/14 border-b border-[#6B1F2B]/15 overflow-y-auto pf-scroll-subtle flex-1 min-h-0">
        {CHALLENGES_LIST.map((ch, idx) => {
          const isVisible = idx < 3 || showSecondHalf;
          return (
            <NarrativeStage
              key={ch.no}
              visible={isVisible}
              delay={idx >= 3 ? (idx - 3) * 0.06 : 0}
              className="py-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline"
            >
              <div className="md:col-span-1">
                <span className="portfolio-display text-2xl sm:text-3xl font-bold text-[#6B1F2B]">
                  {ch.no}
                </span>
              </div>
              <div className="md:col-span-5">
                <h3 className="portfolio-display text-base font-bold text-[#2B1B1B]">
                  {ch.problem}
                </h3>
                <p className="text-xs text-[#2B1B1B]/72 mt-0.5">{ch.risk}</p>
              </div>
              <div className="md:col-span-6 md:border-l md:border-[#052C65]/15 md:pl-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#052C65]">
                  Mitigasi Terlaksana
                </span>
                <p className="text-xs sm:text-sm text-[#2B1B1B]/90 mt-0.5 leading-relaxed">
                  {ch.mitigation}
                </p>
              </div>
            </NarrativeStage>
          );
        })}
      </div>
    </div>
  );
};

/**
 * SLIDE 21 — Brand Extension Exhibition: Supplier Original vs Conceptual Pouch
 */
const BRAND_SWATCHES = [
  { hex: '#BCE4F4', name: 'Baby Blue', ink: '#052C65', role: 'Kejernihan & Kepercayaan Gizi' },
  { hex: '#FCC4C4', name: 'Pink Salmon', ink: '#4E151E', role: 'Kehangatan Ibu & Anak' },
  { hex: '#FFF7E8', name: 'Warm Cream', ink: '#2B1B1B', role: 'Kanvas Dapur Rumah Alami' },
  { hex: '#6B1F2B', name: 'Burgundy', ink: '#FFFDF8', role: 'Otoritas Kualitas & Aksen' },
  { hex: '#052C65', name: 'Midnight Navy', ink: '#FFFDF8', role: 'Presisi Data & Tabel Gizi' },
] as const;

export const Slide21BrandExtension: React.FC<SlideRenderProps> = () => {
  const [packMode, setPackMode] = useState<'kremesan' | 'abon'>('kremesan');
  const [activeHex, setActiveHex] = useState<string>('#BCE4F4');
  const activeSwatch = BRAND_SWATCHES.find((s) => s.hex === activeHex) || BRAND_SWATCHES[0];

  const supplierImg =
    packMode === 'kremesan' ? sectionImages.kremesanPack : sectionImages.abonPack;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0 items-stretch" data-interactive="true">
      {/* Left: Authentic Visual System + Interactive Palette + Typography */}
      <div className="lg:col-span-6 flex flex-col justify-between gap-4 border-r-0 lg:border-r border-[#6B1F2B]/15 lg:pr-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <EvidenceStatusText tier="verified" />
            <img
              src="/images/brand/logo.svg"
              alt="Logo Resmi SobatBunda"
              className="h-7 w-auto object-contain"
            />
          </div>
          <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#4E151E] leading-tight">
            Sistem Identitas Visual SobatBunda
          </h2>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
            Agar tidak bersaing sebagai reseller komoditas, tim membangun merek{' '}
            <strong>SobatBunda</strong> (&ldquo;So-bat Bun-da&rdquo;) dengan sistem warna,
            ilustrasi doodle makanan, serta tipografi hangat yang konsisten di web dan konten.
          </p>
        </div>

        {/* Interactive Palette Swatches */}
        <div className="space-y-2 border-t border-[#6B1F2B]/15 pt-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
              Palet Warna Produksi (Klik Swatch)
            </p>
            <span className="text-xs font-semibold text-[#4E151E]">
              {activeSwatch.name} · {activeSwatch.role}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {BRAND_SWATCHES.map((sw) => {
              const selected = sw.hex === activeHex;
              return (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => setActiveHex(sw.hex)}
                  className={`text-left transition-transform cursor-pointer ${
                    selected ? '-translate-y-1' : 'hover:-translate-y-0.5'
                  }`}
                >
                  <div
                    className={`h-11 border ${
                      selected ? 'border-2 border-[#2B1B1B]' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                  <p className="text-[10px] font-bold text-[#2B1B1B] truncate mt-1">{sw.name}</p>
                  <p className="text-[10px] font-mono text-[#2B1B1B]/65">{sw.hex}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Typography & Doodle Specimen */}
        <div
          className="p-4 border border-[#6B1F2B]/18 flex items-center justify-between gap-4 transition-colors"
          style={{ backgroundColor: activeSwatch.hex, color: activeSwatch.ink }}
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">
              Spesimen Tipografi Aktif
            </p>
            <p className="portfolio-display text-2xl sm:text-3xl font-bold leading-none mt-1">
              Fredoka Display
            </p>
            <p className="text-xs mt-1.5 opacity-90">
              Dipadukan dengan <strong>Plus Jakarta Sans</strong> untuk tabel gizi &amp; edukasi MPASI.
            </p>
          </div>
          <Doodle name="baby-head" size={52} className="shrink-0" />
        </div>
      </div>

      {/* Right: Authentic Momacy Supplier vs Conceptual SobatBunda Rebranding Pouch */}
      <div className="lg:col-span-6 flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-[#FFFDF8] p-1 border border-[#6B1F2B]/18">
            <button
              type="button"
              onClick={() => setPackMode('kremesan')}
              className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                packMode === 'kremesan' ? 'bg-[#052C65] text-white' : 'text-[#2B1B1B]'
              }`}
            >
              Varian Kremesan (80g/125g)
            </button>
            <button
              type="button"
              onClick={() => setPackMode('abon')}
              className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                packMode === 'abon' ? 'bg-[#6B1F2B] text-white' : 'text-[#2B1B1B]'
              }`}
            >
              Varian Abon (50g/100g)
            </button>
          </div>
          <EvidenceStatusText tier="conceptual" />
        </div>

        {/* Comparison Stage: Real Supplier vs Conceptual Mockup */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 min-h-0">
          {/* Current Supplier Fulfillment */}
          <div className="bg-[#FFFDF8] border border-[#2B1B1B]/15 p-3.5 flex flex-col justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D6E26]">
                Saat Ini · Kemasan Resmi Supplier Momacy
              </span>
              <div className="mt-2 h-44 bg-[#FFF7E8] overflow-hidden flex items-center justify-center">
                <img
                  src={supplierImg}
                  alt={`Kemasan resmi supplier Momacy varian ${packMode}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-2"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#2B1B1B]/75 leading-relaxed">
              Digunakan langsung pada fase dropship / reseller aktif tanpa mengubah segel pabrik.
            </p>
          </div>

          {/* Post-UAS Conceptual Rebranding Pouch */}
          <div className="bg-[#FFF7E8] border border-[#6B1F2B]/25 p-3.5 flex flex-col justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C4C00]">
              Konsep Masa Depan · Pouch Pasca-UAS
            </span>
            <div className="flex-1 flex items-center justify-center py-1">
              <svg
                viewBox="0 0 260 220"
                className="w-full max-w-[235px] h-auto"
                role="img"
                aria-label={`Konsep desain kemasan pouch ${packMode} SobatBunda`}
              >
                {/* Standing Pouch Shadow & Silhouette */}
                <path
                  d="M42 18 L218 18 L224 196 Q224 208 210 208 L50 208 Q36 208 36 196 Z"
                  fill={packMode === 'kremesan' ? '#BCE4F4' : '#FCC4C4'}
                  stroke="#6B1F2B"
                  strokeWidth="2.8"
                />
                {/* Top Tear Notch + Ziplock */}
                <line x1="48" y1="36" x2="212" y2="36" stroke="#6B1F2B" strokeWidth="1.5" strokeDasharray="5 3" />
                <line x1="48" y1="42" x2="212" y2="42" stroke="#6B1F2B" strokeWidth="1" opacity="0.5" />
                {/* Editorial Arch Label */}
                <rect x="54" y="54" width="152" height="134" rx="16" fill="#FFFDF8" stroke="#6B1F2B" strokeWidth="2" />
                {/* Decorative Top Wave */}
                <path d="M54 88 Q92 78 130 88 Q168 98 206 88 L206 70 Q206 54 190 54 L70 54 Q54 54 54 70 Z" fill="#FFF7E8" />
                <text x="130" y="77" textAnchor="middle" fill="#6B1F2B" fontSize="16" fontWeight="700" fontFamily="Fredoka, sans-serif">
                  SobatBunda
                </text>
                <text x="130" y="106" textAnchor="middle" fill="#052C65" fontSize="9.5" fontWeight="700">
                  {packMode === 'kremesan' ? 'KREMESAN MPASI · IKAN KEMBUNG' : 'ABON BAYI · AYAM KAMPUNG'}
                </text>
                {/* Highlight Band */}
                <rect x="68" y="116" width="124" height="34" rx="8" fill={packMode === 'kremesan' ? '#FFD84D' : '#FFE8D6'} stroke="#6B1F2B" strokeWidth="1.5" />
                <text x="130" y="131" textAnchor="middle" fill="#4E151E" fontSize="9" fontWeight="700">
                  {packMode === 'kremesan' ? 'Tinggi DHA & Omega-3' : 'Serat Halus · 0% MSG'}
                </text>
                <text x="130" y="143" textAnchor="middle" fill="#6B1F2B" fontSize="8.5" fontWeight="700">
                  {packMode === 'kremesan' ? 'Usia 8M+ · Netto 80g' : 'Usia 6M+ · Netto 50g'}
                </text>
                {/* Footer Badge on Pouch */}
                <text x="130" y="170" textAnchor="middle" fill="#2B1B1B" fontSize="8">
                  Tabel Gizi 10g · P-IRT / Halal
                </text>
                <text x="130" y="181" textAnchor="middle" fill="#6B1F2B" fontSize="7.5" fontWeight="600">
                  KONSEP REBRANDING MAKLOON
                </text>
              </svg>
            </div>
            <p className="text-[11px] text-[#4E151E]/80 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Konsep visual untuk fase private-label setelah izin edar mandiri terbit.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 22 — Growth Roadmap: Q1–Q4 Post-UAS Animated Milestone Timeline
 */
const ROADMAP_PHASES = [
  {
    id: 'q1',
    phase: 'Fase 1 · Q1 (Bln 1–2)',
    title: 'Validasi Empiris & Uji Iklan',
    accent: '#052C65',
    items: [
      'Menghubungkan GA4 live & mengoleksi 30 hari data Google Search Console.',
      'Uji A/B saldo terukur Search Ads & TikTok Live untuk mematok CPA aktual.',
      'Menyelesaikan unggahan ekspor Seller Center & berkas PDKI pada repositori bukti.',
    ],
  },
  {
    id: 'q2',
    phase: 'Fase 2 · Q2 (Bln 3–4)',
    title: 'Legalitas & Persiapan Maklon',
    accent: '#6B1F2B',
    items: [
      'Pendaftaran merek resmi SobatBunda Kelas 29 & 30 pada DJKI/PDKI.',
      'Penjajakan mitra maklon tersertifikasi Halal & P-IRT/BPOM untuk margin grosir.',
      'Finalisasi cetak pouch ziplock 80g/125g serta sachet coba rasa 6M+.',
    ],
  },
  {
    id: 'q3',
    phase: 'Fase 3 · Q3 (Bln 5–6)',
    title: 'Skala Konten & Kreator Ibu',
    accent: '#8C4C00',
    items: [
      'Aktivasi terjadwal alur Hybrid Editorial Notion + Gemini QC (1 artikel/hari).',
      'Kolaborasi edukatif dengan micro-creator ibu muda & kader posyandu.',
      'Produksi serial video pendek demo tekstur MPASI menuju corong TikTok Shop.',
    ],
  },
  {
    id: 'q4',
    phase: 'Fase 4 · Q4 (Bln 7–12)',
    title: 'Sistem Retensi & Lini Anak',
    accent: '#2D6E26',
    items: [
      'Peluncuran paket langganan rotasi protein bulanan Bunda melalui CRM WhatsApp.',
      'Ekspansi lini kaldu MPASI alami serta camilan sehat usia batita 1–3 tahun.',
      'Evaluasi kontribusi laba bersih per kanal guna menentukan skala permodalan.',
    ],
  },
] as const;

export const Slide22GrowthRoadmap: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const [focusId, setFocusId] = useState<(typeof ROADMAP_PHASES)[number]['id']>('q1');
  const showSecondHalf = revealAll || narrativeStep >= 1;

  return (
    <div className="flex flex-col justify-between gap-4 h-full min-h-0" data-interactive="true">
      <div className="flex flex-wrap items-end justify-between gap-3 shrink-0">
        <div>
          <EvidenceStatusText tier="conceptual" />
          <h2 className="portfolio-display text-xl sm:text-2xl font-bold text-[#2B1B1B] mt-1">
            Peta Jalan Pertumbuhan 12 Bulan Pasca-UAS
          </h2>
        </div>
        <p className="text-xs text-[#2B1B1B]/72 max-w-md">
          Tahapan realistis yang mendahulukan pembuktian data empiris dan legalitas sebelum masuk ke
          produksi label mandiri.
        </p>
      </div>

      {/* Animated SVG Horizontal Milestone Track */}
      <div className="hidden sm:block shrink-0">
        <svg
          viewBox="0 0 920 52"
          fill="none"
          className="w-full h-auto"
          role="img"
          aria-label="Garis waktu empat kuartal pertumbuhan SobatBunda"
        >
          <AnimatedSvgPath
            d="M40 26 L880 26"
            stroke="#6B1F2B"
            strokeWidth={2.5}
            strokeDasharray="6 5"
            opacity={0.4}
            delay={0.05}
            duration={0.9}
          />
          {ROADMAP_PHASES.map((ph, idx) => {
            const cx = 115 + idx * 230;
            const selected = ph.id === focusId;
            return (
              <g key={ph.id} onClick={() => setFocusId(ph.id)} className="cursor-pointer">
                <circle
                  cx={cx}
                  cy="26"
                  r={selected ? 16 : 13}
                  fill={selected ? ph.accent : '#FFFDF8'}
                  stroke={ph.accent}
                  strokeWidth="2.5"
                />
                <text
                  x={cx}
                  y="30"
                  textAnchor="middle"
                  fill={selected ? '#FFFDF8' : ph.accent}
                  fontSize="11"
                  fontWeight="700"
                >
                  Q{idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 4 Open Columns with Ruled Top Accent */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 flex-1 min-h-0">
        {ROADMAP_PHASES.map((ph, idx) => {
          const isVisible = idx < 2 || showSecondHalf;
          const focused = ph.id === focusId;
          return (
            <NarrativeStage
              key={ph.id}
              visible={isVisible}
              delay={idx >= 2 ? (idx - 2) * 0.08 : 0}
              className={`border-t-2 pt-3 flex flex-col justify-between gap-3 transition-colors ${
                focused ? 'bg-[#FFFDF8]/75 p-3' : 'pt-3'
              }`}
            >
              <div
                onClick={() => setFocusId(ph.id)}
                className="cursor-pointer space-y-2"
                style={{ borderColor: ph.accent }}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: ph.accent }}>
                  {ph.phase}
                </p>
                <h3
                  className="portfolio-display text-lg font-bold leading-snug"
                  style={{ color: ph.accent }}
                >
                  {ph.title}
                </h3>
                <ul className="space-y-2 text-xs text-[#2B1B1B]/85 leading-relaxed pt-1">
                  {ph.items.map((it) => (
                    <li key={it} className="flex items-start gap-1.5">
                      <span style={{ color: ph.accent }}>•</span>
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-[10px] font-semibold text-[#2B1B1B]/55 border-t border-[#2B1B1B]/10 pt-2">
                Evaluasi Kuartal {idx + 1}
              </p>
            </NarrativeStage>
          );
        })}
      </div>
    </div>
  );
};

/**
 * SLIDE 23 — Closing Keynote Manifesto (Stage 0) & Print-Ready Academic Approval Sheet (Stage 1)
 */
export const Slide23ApprovalSheet: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  onSetNarrativeStep,
  onGoToSlide,
}) => {
  const showSheet = revealAll || narrativeStep >= 1;

  return (
    <div className="flex flex-col justify-between gap-4 h-full min-h-0" data-interactive="true">
      {/* Stage 0: Closing Editorial Manifesto (hidden in print so Approval Sheet gets full clean page) */}
      {!showSheet ? (
        <div className="flex-1 flex flex-col justify-between py-2 sm:py-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#6B1F2B]/18 pb-4">
            <img
              src="/images/brand/logo.svg"
              alt="Logo Resmi SobatBunda"
              className="h-9 w-auto object-contain"
            />
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6B1F2B]">
              Penutup Presentasi · {ACADEMIC_METADATA.shortInstitution}
            </span>
          </div>

          <div className="max-w-4xl space-y-4 my-auto py-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#052C65]">
              9 SKS Integrated Case Study Conclusion
            </p>
            <MaskedHeadline
              as="h2"
              className="portfolio-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#6B1F2B] leading-[1.06]"
            >
              From a little spoon to a bigger story.
            </MaskedHeadline>
            <p className="text-sm sm:text-lg text-[#2B1B1B]/82 max-w-2xl leading-relaxed">
              Dari satu sendok taburan MPASI Momacy yang sederhana, tim agensi mahasiswa membangun
              ekosistem digital <strong>SobatBunda</strong> yang memadukan kepatuhan etika e-commerce,
              edukasi gizi berbasis bukti, serta arsitektur pengukuran yang jujur dan siap diuji.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#6B1F2B]/18 pt-4">
            <p className="text-xs text-[#2B1B1B]/70">
              {ACADEMIC_METADATA.institution} · &ldquo;{ACADEMIC_METADATA.tagline}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => onSetNarrativeStep(1)}
              className="px-5 py-2.5 bg-[#052C65] text-white text-xs sm:text-sm font-bold hover:bg-[#031D44] transition-colors cursor-pointer"
            >
              Buka Lembar Pengesahan Akademik →
            </button>
          </div>
        </div>
      ) : null}

      {/* Stage 1: Formal Print-Ready Academic Approval Sheet */}
      {showSheet && (
        <div className="bg-[#FFF7E8] border-2 border-[#6B1F2B]/30 p-5 sm:p-7 flex flex-col justify-between gap-4 flex-1 pf-print-visible">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#6B1F2B]/22 pb-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1F2B]">
                Lembar Pengesahan Portofolio Tugas Akhir Semester 5
              </p>
              <h2 className="portfolio-display text-xl sm:text-2xl font-bold text-[#2B1B1B] mt-1">
                {ACADEMIC_METADATA.institution}
              </h2>
              <p className="text-xs sm:text-sm text-[#2B1B1B]/82">
                {ACADEMIC_METADATA.program} · {ACADEMIC_METADATA.academicYear} · &ldquo;
                {ACADEMIC_METADATA.tagline}&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pf-no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 text-xs font-bold bg-[#052C65] text-white hover:bg-[#031D44] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Pengesahan</span>
              </button>
              <button
                type="button"
                onClick={() => onGoToSlide(1)}
                className="px-3.5 py-2 text-xs font-semibold border border-[#6B1F2B]/30 text-[#6B1F2B] hover:bg-[#FFF0F0] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kembali ke Slide 01</span>
              </button>
            </div>
          </div>

          {/* 3 Integrated Course Lecturers */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65] mb-2.5">
              Tim Dosen Pengampu Mata Kuliah Terintegrasi (9 SKS)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {ACADEMIC_METADATA.courses.map((c) => (
                <div
                  key={c.name}
                  className="bg-[#FFFDF8] border border-[#2B1B1B]/18 p-3.5 flex flex-col justify-between min-h-[118px]"
                >
                  <p className="text-[11px] font-bold text-[#6B1F2B]">
                    Dosen {c.name} ({c.sks} SKS)
                  </p>
                  <div className="mt-9 border-t border-dashed border-[#2B1B1B]/35 pt-2">
                    <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">{c.lecturer}</p>
                    <p className="text-[10px] text-[#2B1B1B]/55">Menunggu Tanda Tangan Pengesahan</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Program Head & Chairman */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#6B1F2B]/15">
            <div className="bg-[#FFFDF8] border border-[#2B1B1B]/18 p-3.5 flex flex-col justify-between min-h-[108px]">
              <p className="text-[11px] font-bold text-[#052C65]">
                Mengetahui, {ACADEMIC_METADATA.approvers.kaprodiLabel}
              </p>
              <div className="mt-7 border-t border-dashed border-[#2B1B1B]/35 pt-2">
                <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
                  {ACADEMIC_METADATA.approvers.kaprodiName}
                </p>
              </div>
            </div>

            <div className="bg-[#FFFDF8] border border-[#2B1B1B]/18 p-3.5 flex flex-col justify-between min-h-[108px]">
              <p className="text-[11px] font-bold text-[#052C65]">
                Mengesahkan, {ACADEMIC_METADATA.approvers.ketuaLabel}
              </p>
              <div className="mt-7 border-t border-dashed border-[#2B1B1B]/35 pt-2">
                <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
                  {ACADEMIC_METADATA.approvers.ketuaName}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B1B1B]/78 pt-1 border-t border-[#6B1F2B]/12">
            <span className="font-semibold">{ACADEMIC_METADATA.approvers.locationDatePlaceholder}</span>
            <span>Proyek: {ACADEMIC_METADATA.caseSubject}</span>
          </div>
        </div>
      )}
    </div>
  );
};
