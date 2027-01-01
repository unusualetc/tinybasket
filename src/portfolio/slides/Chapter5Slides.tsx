import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Eye, Printer, RotateCcw } from 'lucide-react';
import { Doodle } from '../../components/ui/Doodle';
import {
  ACADEMIC_METADATA,
  EVIDENCE_GALLERY_ITEMS,
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
  PORTFOLIO_SLIDES,
} from '../portfolioData';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

/**
 * SLIDE 19 — Creative Proof & Production Evidence Filmstrip (Midnight Navy)
 */
export const Slide19EvidenceGallery: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const verifiedItems = EVIDENCE_GALLERY_ITEMS.filter((i) => i.status === 'verified' && i.image);
  const pendingItems = EVIDENCE_GALLERY_ITEMS.filter((i) => i.status === 'pending');

  const scrollStrip = (dir: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="sb-stage sb-ev-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#BCE4F4]/25 pb-3.5">
        <div>
          <div className="kicker text-[#BCE4F4]">05 · Production Evidence</div>
          <h2 className="sb-stage-title text-[#FFF7E8]">Authenticated Project Archive</h2>
        </div>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="text-[#BCE4F4]">{verifiedItems.length} Dokumentasi Aktual</span>
          <div className="hidden sm:flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={() => scrollStrip(-1)}
              aria-label="Geser arsip ke kiri"
              className="w-8 h-8 rounded-full border border-[#BCE4F4]/40 text-[#FFF7E8] hover:bg-[#BCE4F4]/15 inline-flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(1)}
              aria-label="Geser arsip ke kanan"
              className="w-8 h-8 rounded-full border border-[#BCE4F4]/40 text-[#FFF7E8] hover:bg-[#BCE4F4]/15 inline-flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div ref={stripRef} className="sb-stage-body sb-pinboard sb-pinboard-large pf-scroll-subtle">
        {verifiedItems.map((item, idx) => {
          const tilts = ['-1.3deg', '1.1deg', '-0.8deg', '1.2deg', '-1deg'];
          const tapeColors = ['#FCC4C4', '#BCE4F4', '#FFD84D', '#FCC4C4', '#BCE4F4'];
          const tilt = tilts[idx % tilts.length];
          const tapeBg = tapeColors[idx % tapeColors.length];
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
              style={
                {
                  '--pin-tilt': tilt,
                  '--tape-bg': tapeBg,
                  '--pin-i': idx,
                } as React.CSSProperties
              }
              className="sb-pin-card sb-pin-card-lg group is-photo"
            >
              <span className="sb-pin-tape" aria-hidden="true" />
              <div className="sb-pin-photo-wrap sb-pin-photo-lg">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full ${
                    item.id.includes('tiktok') ? 'object-contain bg-[#F6F9FC]' : 'object-cover'
                  } group-hover:scale-105 transition-transform duration-500`}
                />
              </div>

              <div className="sb-pin-caption">
                <div className="flex items-center justify-between gap-2">
                  <span className="sb-pin-prov">
                    {item.id.includes('tiktok') ? 'Screenshot Aktual' : 'Aset Terverifikasi'}
                  </span>
                  <Eye className="w-3.5 h-3.5 text-[#052C65] opacity-65 group-hover:opacity-100" aria-hidden="true" />
                </div>
                <h3 className="portfolio-display text-base sm:text-lg font-bold text-[#052C65] leading-snug">
                  {item.title}
                </h3>
                <p className="sb-pin-proof-line">{item.summary}</p>
              </div>
            </button>
          );
        })}
      </div>

      {pendingItems.length > 0 && (
        <div className="sb-ev-pending-strip">
          <Clock className="w-3.5 h-3.5 text-[#FCC4C4] shrink-0" aria-hidden="true" />
          <span>
            Belum dilampirkan: {pendingItems.map((p) => p.category).join(' · ')} — klik foto di atas untuk memperbesar bukti aktual.
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * SLIDE 20 — Challenges, Bottlenecks & Strategic Mitigations (Warm Cream)
 */
const CHALLENGES_LIST = [
  {
    no: '01',
    problem: 'Fokus Produk Kering Suhu Ruang',
    risk: 'Produk kering dipilih agar aman dikirim reguler ke berbagai kota.',
    mitigation: 'Katalog difokuskan ke 24 SKU kering suhu ruang (Kremesan & Abon Momacy).',
  },
  {
    no: '02',
    problem: 'Pagar Anti-Dumping MAP vs Sensitivitas Harga',
    risk: 'Reseller dilarang menurunkan harga eceran di bawah daftar resmi produsen.',
    mitigation: 'Rekayasa 6 Paket Bundling 3 varian (hemat 14–15%) dan batas gratis ongkir Rp120.000.',
  },
  {
    no: '03',
    problem: 'Skeptisisme Orang Tua soal Keamanan Taburan',
    risk: 'Kekhawatiran atas MSG sintetis, natrium tinggi, & risiko tersedak usia 6 bulan.',
    mitigation: 'Transparansi tabel gizi 10g, pemisahan usia Abon 6M+ vs Kremesan 8M+, & rujukan IDAI/WHO.',
  },
  {
    no: '04',
    problem: 'Beban Produksi Konten Blog Harian',
    risk: 'Penulisan manual memakan waktu tinggi dan rentan broken internal links.',
    mitigation: 'Otomatisasi editorial Notion + Gemini QC serta internalLinkRegistry anti-404.',
  },
  {
    no: '05',
    problem: 'Fragmentasi Pengukuran Web, WA & TikTok Shop',
    risk: 'Atribusi konversi terputus apabila parameter kampanye tidak konsisten.',
    mitigation: 'Penyelarasan pencatatan kanal web, WhatsApp Bunda Care, dan TikTok Shop.',
  },
] as const;

export const Slide20ChallengesMitigations: React.FC<SlideRenderProps> = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = CHALLENGES_LIST[selectedIdx] || CHALLENGES_LIST[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">05B / Operational reflection</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Five hurdles. Solved cleanly.</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Evaluasi kendala nyata di lapangan beserta keputusan mitigasi yang diterapkan pada ekosistem SobatBunda.
          </p>
        </div>
        <EvidenceStatusText tier="verified" />
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left Interactive List */}
        <div className="lg:col-span-5 divide-y divide-[#6B1F2B]/15 border-t border-b border-[#6B1F2B]/15">
          {CHALLENGES_LIST.map((ch, i) => {
            const active = i === selectedIdx;
            return (
              <button
                key={ch.no}
                type="button"
                onClick={() => setSelectedIdx(i)}
                className={`w-full text-left py-3 px-3.5 flex items-baseline gap-4 transition-colors ${
                  active ? 'bg-[#6B1F2B] text-[#FFF7E8]' : 'hover:bg-[#FCC4C4]/35 text-[#6B1F2B]'
                }`}
              >
                <span className={`portfolio-display text-2xl font-bold ${active ? 'text-[#FCC4C4]' : 'text-[#052C65]'}`}>
                  {ch.no}
                </span>
                <span className="portfolio-display text-sm sm:text-base font-bold leading-snug">
                  {ch.problem}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Problem -> Mitigation Spotlight */}
        <div className="lg:col-span-7 space-y-6 border-l-0 lg:border-l lg:border-[#052C65]/25 lg:pl-8">
          <div>
            <span className="kicker text-[#6B1F2B]">Hambatan {current.no}</span>
            <h3 className="portfolio-display text-3xl sm:text-4xl font-bold text-[#052C65] mt-1 leading-tight">
              {current.problem}
            </h3>
            <p className="text-sm text-[#2B1B1B]/78 mt-2">{current.risk}</p>
          </div>

          <div className="border-t-2 border-[#2D6E26] pt-4">
            <span className="kicker text-[#2D6E26]">Mitigasi Terlaksana</span>
            <p className="portfolio-display text-xl sm:text-2xl text-[#2B1B1B] mt-1.5 leading-snug">
              {current.mitigation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 21 — Brand Extension & Conceptual Rebranding Pouch (Pink Salmon)
 */
const BRAND_SWATCHES = [
  { hex: '#BCE4F4', name: 'Baby Blue', role: 'Kejernihan' },
  { hex: '#FCC4C4', name: 'Soft Pink', role: 'Kehangatan' },
  { hex: '#FFF7E8', name: 'Warm Cream', role: 'Latar Alami' },
  { hex: '#6B1F2B', name: 'Burgundy', role: 'Identitas' },
  { hex: '#052C65', name: 'Midnight Navy', role: 'Kontras' },
] as const;

export const Slide21BrandExtension: React.FC<SlideRenderProps> = () => {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleCopyHex = (hex: string) => {
    setCopiedHex(hex);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    window.setTimeout(() => {
      setCopiedHex((curr) => (curr === hex ? null : curr));
    }, 1400);
  };

  const BRAND_APPLICATIONS = [
    {
      id: 'web',
      label: 'Website Storefront',
      caption: 'Halaman utama /',
      src: KEYNOTE_ASSETS.heroBaby,
      alt: 'Penerapan identitas visual pada halaman utama website SobatBunda',
    },
    {
      id: 'catalog',
      label: 'Katalog Aktual · Momacy',
      caption: 'Kemasan resmi',
      src: KEYNOTE_ASSETS.kremesanPack,
      alt: 'Kemasan aktual produk Momacy yang dipasarkan di storefront SobatBunda',
    },
    {
      id: 'edu',
      label: 'Konten Edukasi',
      caption: 'Jurnal /artikel',
      src: KEYNOTE_ASSETS.editorialKitchen,
      alt: 'Penerapan fotografi hangat untuk konten edukasi MPASI SobatBunda',
    },
    {
      id: 'social',
      label: 'Media Sosial & LIVE',
      caption: '@sobatbunda.ofc',
      src: KEYNOTE_ASSETS.bikinWaktuMakanSeru,
      alt: 'Penerapan identitas ceria ramah keluarga untuk konten media sosial TikTok',
    },
  ] as const;

  return (
    <div className="sb-stage sb-brand-sheet" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/20 pb-3.5">
        <div>
          <div className="kicker text-[#6B1F2B]">05 · Storefront Visual Identity</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Warm, Playful &amp; Family-First</h2>
        </div>
        <span className="text-xs font-bold text-[#6B1F2B]/80">
          Identitas storefront SobatBunda · produk resmi Momacy
        </span>
      </div>

      <div className="sb-brand-layout">
        {/* LEFT — Actual Identity System developed by Team UNUSUAL */}
        <section className="sb-brand-system" aria-label="Sistem identitas visual SobatBunda">
          <div className="sb-brand-mark-row">
            <img
              src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))"
              alt="Logo storefront SobatBunda"
              className="sb-brand-logo"
            />
            <div>
              <p className="sb-brand-wordmark">SobatBunda</p>
              <p className="sb-brand-traits">Hangat · Jujur · Ramah Bunda</p>
            </div>
            <Doodle name="baby-head" size={44} className="shrink-0 ml-auto opacity-85" />
          </div>

          <div className="sb-brand-type">
            <span className="sb-brand-micro">Tipografi</span>
            <p className="sb-brand-display-sample">Fredoka — Friendly Display</p>
            <p className="sb-brand-body-sample">Plus Jakarta Sans — Jelas untuk label gizi dan artikel edukasi.</p>
          </div>

          <div className="sb-brand-palette" aria-label="Palet warna utama SobatBunda">
            {BRAND_SWATCHES.map((sw, idx) => {
              const isCopied = copiedHex === sw.hex;
              return (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => handleCopyHex(sw.hex)}
                  style={{ '--sw-i': idx } as React.CSSProperties}
                  className={`sb-brand-swatch sb-brand-swatch-btn ${isCopied ? 'is-copied' : ''}`}
                  title={`Klik untuk salin ${sw.hex}`}
                >
                  <div className="sb-brand-chip" style={{ backgroundColor: sw.hex }} />
                  <strong>{sw.name}</strong>
                  <span>{isCopied ? 'Tersalin!' : `${sw.hex} · ${sw.role}`}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT — 4 Distinct Verified Applications */}
        <section className="sb-brand-apps sb-brand-apps-grid4" aria-label="Penerapan visual lintas kanal SobatBunda">
          {BRAND_APPLICATIONS.map((app, idx) => (
            <figure
              key={app.id}
              className="sb-brand-app sb-brand-app-tile"
              style={{ '--app-i': idx } as React.CSSProperties}
            >
              <img src={app.src} alt={app.alt} referrerPolicy="no-referrer" />
              <figcaption>
                <strong>{app.label}</strong>
                <span>{app.caption}</span>
              </figcaption>
            </figure>
          ))}
        </section>
      </div>

      <p className="sb-brand-footnote">
        SobatBunda merupakan storefront &amp; proyek pemasaran digital produk Momacy oleh Tim UNUSUAL — bukan produsen makanan mandiri.
      </p>
    </div>
  );
};

/**
 * SLIDE 22 — Growth Roadmap Q1–Q4 (Baby Blue)
 */
const ROADMAP_PHASES = [
  {
    id: 'q1',
    phase: 'Q1 · Bulan 1–2',
    title: 'Validasi Empiris',
    points: [
      'Evaluasi awal performa kanal organik & indeksasi pencarian pasca-peluncuran.',
      'Uji saldo iklan terukur guna mematok angka CPA aktual.',
      'Finalisasi unggahan bukti Seller Center & Live Center.',
    ],
  },
  {
    id: 'q2',
    phase: 'Q2 · Bulan 3–4',
    title: 'Optimasi Katalog',
    points: [
      'Penyelarasan informasi label usia pada seluruh kartu SKU.',
      'Peningkatan foto demo tekstur dan variasi paket hemat.',
      'Evaluasi respon pelanggan dari WhatsApp Bunda Care.',
    ],
  },
  {
    id: 'q3',
    phase: 'Q3 · Bulan 5–6',
    title: 'Skala Konten',
    points: [
      'Eksekusi konsisten mesin editorial 1 artikel/hari via Notion + Gemini.',
      'Kolaborasi edukatif dengan micro-creator ibu muda & kader posyandu.',
      'Video pendek demo tekstur MPASI menuju etalase TikTok Shop.',
    ],
  },
  {
    id: 'q4',
    phase: 'Q4 · Bulan 7–12',
    title: 'CRM & Lini Anak',
    points: [
      'Paket langganan rotasi protein bulanan melalui WhatsApp Care.',
      'Ekspansi produk ke kaldu MPASI alami & camilan batita 1–3 tahun.',
      'Evaluasi margin bersih per kanal sebelum ekspansi modal.',
    ],
  },
] as const;

export const Slide22GrowthRoadmap: React.FC<SlideRenderProps> = () => {
  const [focusIdx, setFocusIdx] = useState(0);
  const current = ROADMAP_PHASES[focusIdx] || ROADMAP_PHASES[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#052C65]/20 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">05D / 12-Month horizon</div>
          <h2 className="sb-stage-title text-[#052C65]">Measure first. Scale next.</h2>
          <p className="sb-stage-sub text-[#052C65]">
            Mendahulukan pembuktian data aktual dan legalitas sebelum masuk ke investasi private-label.
          </p>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {ROADMAP_PHASES.map((ph, i) => {
            const active = i === focusIdx;
            return (
              <button
                key={ph.id}
                type="button"
                onClick={() => setFocusIdx(i)}
                className={`text-left border-t-2 p-4 transition-colors ${
                  active
                    ? 'bg-[#052C65] text-[#FFF7E8] border-[#052C65]'
                    : 'bg-[#FFF7E8]/85 text-[#052C65] border-[#052C65]/35 hover:bg-white'
                }`}
              >
                <span className={`kicker ${active ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'}`}>
                  {ph.phase}
                </span>
                <p className="portfolio-display text-2xl font-bold mt-1">{ph.title}</p>
              </button>
            );
          })}
        </div>

        <div className="border-t border-[#052C65]/20 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline">
          <div className="lg:col-span-4">
            <span className="kicker text-[#6B1F2B]">{current.phase}</span>
            <h3 className="portfolio-display text-3xl sm:text-4xl font-bold text-[#052C65] mt-1">
              Fokus {current.title}
            </h3>
          </div>
          <ul className="lg:col-span-8 space-y-2.5 text-sm sm:text-base text-[#052C65] font-medium">
            {current.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <span className="text-[#6B1F2B] font-bold">•</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

/**
 * Print-Ready STIE Surakarta Academic Approval Document (Hosted in Slide 24 Closing Modal)
 */
export const Slide23ApprovalSheet: React.FC<
  Partial<SlideRenderProps> & { onCloseModal?: () => void }
> = ({ onGoToSlide, onCloseModal }) => {
  return (
    <div className={onCloseModal ? 'flex flex-col gap-4' : 'sb-stage'} data-interactive="true">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#6B1F2B]/20 pb-3 pf-no-print">
        <div>
          <div className="kicker text-[#6B1F2B]">Official endorsement · Tim UNUSUAL</div>
          <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#6B1F2B]">
            Lembar Pengesahan
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="sb-quiet-action filled-navy"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Pengesahan</span>
          </button>
          {onCloseModal ? (
            <button
              type="button"
              onClick={onCloseModal}
              className="sb-quiet-action filled-wine"
            >
              <span>Tutup ×</span>
            </button>
          ) : (
            onGoToSlide && (
              <button
                type="button"
                onClick={() => onGoToSlide(PORTFOLIO_SLIDES.length - 1)}
                className="sb-quiet-action filled-wine"
              >
                <span>Penutup Sinematik →</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Print-Safe Official Sheet */}
      <div className="bg-[#FFFDF8] border border-[#6B1F2B]/25 p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#6B1F2B]/20 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
              Lembar Pengesahan Portofolio Tugas Akhir Semester 5 · Tim {ACADEMIC_METADATA.teamName}
            </p>
            <h3 className="portfolio-display text-xl sm:text-2xl font-bold text-[#052C65] mt-0.5">
              {ACADEMIC_METADATA.institution}
            </h3>
            <p className="text-xs text-[#2B1B1B]/80">
              {ACADEMIC_METADATA.program} · {ACADEMIC_METADATA.academicYear} · &ldquo;{ACADEMIC_METADATA.tagline}&rdquo;
            </p>
          </div>
          <img
            src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))"
            alt="Logo SobatBunda"
            className="h-9 w-auto"
          />
        </div>

        {/* 5 Student Authors */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B] mb-1.5">
            Tim Penyusun Mahasiswa — {ACADEMIC_METADATA.teamName} (Konsentrasi Digital Marketing)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {MEET_THE_TEAM_MEMBERS.map((member) => (
              <div
                key={member.id}
                className="border border-[#2B1B1B]/18 bg-[#FFF7E8]/55 px-2.5 py-2 flex flex-col justify-between gap-1"
              >
                <div>
                  <p className="text-[11px] font-bold text-[#052C65] leading-snug">
                    {member.name}
                  </p>
                  <p className="text-[10px] font-bold text-[#6B1F2B] portfolio-tabular mt-0.5">
                    NIM {member.nim}
                  </p>
                </div>
                <p className="text-[9.5px] text-[#2B1B1B]/75 leading-tight border-t border-dashed border-[#2B1B1B]/20 pt-1">
                  {member.role}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3 Integrated Course Lecturers */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65] mb-2">
            Tim Dosen Pengampu Mata Kuliah Terintegrasi (9 SKS)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ACADEMIC_METADATA.courses.map((c) => (
              <div
                key={c.name}
                className="border border-[#2B1B1B]/18 bg-[#FFF7E8]/55 p-2.5 flex flex-col justify-between min-h-[84px]"
              >
                <p className="text-[11px] font-bold text-[#6B1F2B]">
                  Dosen {c.name} ({c.sks} SKS)
                </p>
                <div className="mt-5 border-t border-dashed border-[#2B1B1B]/35 pt-1.5">
                  <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">{c.lecturer}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Kaprodi & Ketua */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 border-t border-[#6B1F2B]/15">
          <div className="border border-[#2B1B1B]/18 bg-[#FFF7E8]/55 p-3 flex flex-col justify-between min-h-[96px]">
            <p className="text-[11px] font-bold text-[#052C65]">
              Mengetahui, {ACADEMIC_METADATA.approvers.kaprodiLabel}
            </p>
            <div className="mt-6 border-t border-dashed border-[#2B1B1B]/35 pt-1.5">
              <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
                {ACADEMIC_METADATA.approvers.kaprodiName}
              </p>
            </div>
          </div>
          <div className="border border-[#2B1B1B]/18 bg-[#FFF7E8]/55 p-3 flex flex-col justify-between min-h-[96px]">
            <p className="text-[11px] font-bold text-[#052C65]">
              Mengesahkan, {ACADEMIC_METADATA.approvers.ketuaLabel}
            </p>
            <div className="mt-6 border-t border-dashed border-[#2B1B1B]/35 pt-1.5">
              <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
                {ACADEMIC_METADATA.approvers.ketuaName}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B1B1B]/80 border-t border-[#6B1F2B]/15 pt-2">
          <span className="font-bold">{ACADEMIC_METADATA.approvers.locationDatePlaceholder}</span>
          <span>Proyek: {ACADEMIC_METADATA.caseSubject}</span>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 24 — Cinematic Closing Statement + Print-Ready Academic Endorsement Modal
 */
export const Slide24Closing: React.FC<SlideRenderProps> = ({ onGoToSlide }) => {
  const [approvalOpen, setApprovalOpen] = useSyncedState<boolean>('approvalOpen', false);

  return (
    <>
      <div className={approvalOpen ? 'closing-photo pf-no-print' : 'closing-photo'}>
        <img
          src={KEYNOTE_ASSETS.heroBanner}
          alt="Momen makan bayi bersama keluarga"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className={approvalOpen ? 'end pf-no-print' : 'end'}>
        <div className="sb-closing-callback" aria-label="SobatBunda · 9 SKS · STIE Surakarta">
          <img
            src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))"
            alt=""
            className="sb-closing-logo"
          />
          <span>UNUSUAL · SobatBunda · 9 SKS</span>
        </div>
        <h2>
          <span className="maskword">
            <span style={{ '--i': 0, '--x': '-36px' } as React.CSSProperties}>Thank You</span>
          </span>
          <span className="maskword">
            <span style={{ '--i': 1, '--x': '36px' } as React.CSSProperties}>from Our Kitchen Table</span>
          </span>
        </h2>
        <p>Terima kasih telah menyimak perjalanan tim UNUSUAL bersama SobatBunda.</p>
        <div className="thank-row" data-interactive="true">
          <span className="thank">Terima kasih.</span>
          <button
            type="button"
            onClick={() => setApprovalOpen(true)}
            className="sb-quiet-action text-[#FFF7E8]"
          >
            <span>Lembar Pengesahan ↗</span>
          </button>
          <button
            type="button"
            onClick={() => onGoToSlide(0)}
            className="sb-quiet-action filled-pink"
            aria-label="Ulang dari Slide 01"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Slide 01</span>
          </button>
        </div>
      </div>

      {approvalOpen && (
        <div
          className="sb-modal-backdrop sb-approval-print-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Lembar Pengesahan STIE Surakarta"
          data-interactive="true"
          onClick={() => setApprovalOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              setApprovalOpen(false);
            }
          }}
        >
          <div
            className="sb-modal-sheet sb-approval-print-sheet max-w-[1060px] p-5 sm:p-7 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <Slide23ApprovalSheet onCloseModal={() => setApprovalOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
};
