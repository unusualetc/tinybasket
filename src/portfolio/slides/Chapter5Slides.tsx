import React, { useState } from 'react';
import { Clock, Eye, Printer, RotateCcw, Sparkles } from 'lucide-react';
import { Doodle } from '../../components/ui/Doodle';
import {
  ACADEMIC_METADATA,
  EVIDENCE_GALLERY_ITEMS,
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
  PORTFOLIO_SLIDES,
} from '../portfolioData';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 19 — Creative Proof & Production Evidence Filmstrip (Midnight Navy)
 */
export const Slide19EvidenceGallery: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  const verifiedCount = EVIDENCE_GALLERY_ITEMS.filter((i) => i.status === 'verified').length;
  const pendingCount = EVIDENCE_GALLERY_ITEMS.filter((i) => i.status === 'pending').length;

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#BCE4F4]/25 pb-4">
        <div>
          <div className="kicker text-[#BCE4F4]">05A / Creative archive</div>
          <h2 className="sb-stage-title text-[#FFF7E8]">Proof over promises.</h2>
          <p className="sb-stage-sub text-[#BCE4F4]">
            Klik pelat film untuk meninjau aset foto produksi terverifikasi dan slot unggahan ekspor resmi tim.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-bold">
          <span className="text-[#BCE4F4]">{verifiedCount} Terverifikasi</span>
          <span className="text-[#FCC4C4]">{pendingCount} Menunggu Upload</span>
        </div>
      </div>

      <div className="sb-stage-body sb-filmstrip pf-scroll-subtle">
        {EVIDENCE_GALLERY_ITEMS.map((item) => (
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
            className="sb-film-frame group"
          >
            {item.image ? (
              <div className="h-[52%] w-full overflow-hidden bg-[#052C65]">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            ) : (
              <div className="h-[52%] w-full border-b border-dashed border-[#FCC4C4]/45 flex flex-col items-center justify-center p-4 text-center bg-[#6B1F2B]/25">
                <Clock className="w-7 h-7 text-[#FCC4C4] mb-2" />
                <span className="kicker text-[#FCC4C4]">Slot Lampiran Sidang</span>
                <span className="text-[11px] text-[#FFF7E8]/75 mt-1">{item.category}</span>
              </div>
            )}

            <div className="p-4 flex-1 flex flex-col justify-between gap-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <EvidenceStatusText tier={item.status} dark />
                  <Eye className="w-3.5 h-3.5 text-[#BCE4F4] opacity-60 group-hover:opacity-100" />
                </div>
                <h3 className="portfolio-display text-lg font-bold text-[#FFF7E8] leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-[#BCE4F4]/82 line-clamp-2 leading-relaxed">
                  {item.summary}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

/**
 * SLIDE 20 — Challenges, Bottlenecks & Strategic Mitigations (Warm Cream)
 */
const CHALLENGES_LIST = [
  {
    no: '01',
    problem: 'Penolakan Frozen Food di TikTok Shop',
    risk: 'Risiko rusak rantai dingin membatasi jangkauan pengiriman luar kota.',
    mitigation: 'Seleksi tegas mengunci katalog ke 24 SKU kering suhu ruang (Kremesan & Abon Momacy).',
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
    mitigation: 'Standarisasi taksonomi UTM baku + 5 hook event GA4 + pencatatan WA Bunda Care.',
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
  { hex: '#BCE4F4', name: 'Baby Blue', ink: '#052C65', role: 'Kejernihan Gizi' },
  { hex: '#FCC4C4', name: 'Pink Salmon', ink: '#4E151E', role: 'Kehangatan Bunda' },
  { hex: '#FFF7E8', name: 'Warm Cream', ink: '#2B1B1B', role: 'Kanvas Alami' },
  { hex: '#6B1F2B', name: 'Burgundy', ink: '#FFFDF8', role: 'Otoritas Merek' },
  { hex: '#052C65', name: 'Midnight Navy', ink: '#FFFDF8', role: 'Presisi Data' },
] as const;

export const Slide21BrandExtension: React.FC<SlideRenderProps> = () => {
  const [packMode, setPackMode] = useState<'kremesan' | 'abon'>('kremesan');
  const [activeHex, setActiveHex] = useState<string>('#BCE4F4');
  const activeSwatch = BRAND_SWATCHES.find((s) => s.hex === activeHex) || BRAND_SWATCHES[0];
  const supplierImg =
    packMode === 'kremesan' ? KEYNOTE_ASSETS.kremesanPack : KEYNOTE_ASSETS.abonPack;

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/20 pb-3.5">
        <div>
          <div className="kicker text-[#6B1F2B]">05C / Brand identity &amp; packaging</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Ready for our own label.</h2>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-7 flex-1 min-h-0 items-center">
        {/* Left: Visual Identity Specimen */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-5 gap-2">
            {BRAND_SWATCHES.map((sw) => {
              const selected = sw.hex === activeHex;
              return (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => setActiveHex(sw.hex)}
                  className={`text-left transition-transform ${selected ? '-translate-y-1' : ''}`}
                >
                  <div
                    className={`h-11 border ${selected ? 'border-2 border-[#052C65]' : 'border-black/15'}`}
                    style={{ backgroundColor: sw.hex }}
                  />
                  <p className="text-[10px] font-bold text-[#6B1F2B] truncate mt-1">{sw.name}</p>
                  <p className="text-[10px] font-mono text-[#2B1B1B]/70">{sw.hex}</p>
                </button>
              );
            })}
          </div>

          <div
            className="p-5 border border-[#6B1F2B]/20 flex items-center justify-between gap-4 transition-colors"
            style={{ backgroundColor: activeSwatch.hex, color: activeSwatch.ink }}
          >
            <div>
              <span className="kicker opacity-75">Tipografi &amp; Warna Produksi</span>
              <p className="portfolio-display text-3xl font-bold mt-1">Fredoka Display</p>
              <p className="text-xs font-semibold mt-1 opacity-85">
                {activeSwatch.name} ({activeSwatch.role}) · Plus Jakarta Sans
              </p>
            </div>
            <Doodle name="baby-head" size={50} className="shrink-0" />
          </div>
        </div>

        {/* Right: Existing Supplier vs Conceptual Pouch */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPackMode('kremesan')}
              className={`sb-quiet-action ${packMode === 'kremesan' ? 'filled-navy' : ''}`}
            >
              Kremesan 80g/125g
            </button>
            <button
              type="button"
              onClick={() => setPackMode('abon')}
              className={`sb-quiet-action ${packMode === 'abon' ? 'filled-wine' : ''}`}
            >
              Abon 50g/100g
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#FFF7E8] p-3 border border-[#6B1F2B]/15 space-y-2">
              <span className="text-[10px] font-bold uppercase text-[#2D6E26] block">
                Saat Ini · Kemasan Momacy
              </span>
              <div className="h-36 bg-white flex items-center justify-center overflow-hidden">
                <img
                  src={supplierImg}
                  alt={`Kemasan supplier Momacy ${packMode}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1.5"
                />
              </div>
            </div>

            <div className="bg-[#FFF7E8] p-3 border border-[#052C65]/20 space-y-2">
              <span className="text-[10px] font-bold uppercase text-[#8C4C00] flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Konsep Pouch Maklon
              </span>
              <div className="h-36 flex items-center justify-center">
                <svg viewBox="0 0 260 220" className="h-full w-auto" role="img" aria-label={`Konsep pouch ${packMode}`}>
                  <path
                    d="M42 18 L218 18 L224 196 Q224 208 210 208 L50 208 Q36 208 36 196 Z"
                    fill={packMode === 'kremesan' ? '#BCE4F4' : '#FCC4C4'}
                    stroke="#6B1F2B"
                    strokeWidth="2.8"
                  />
                  <line x1="48" y1="38" x2="212" y2="38" stroke="#6B1F2B" strokeWidth="1.5" strokeDasharray="5 3" />
                  <rect x="54" y="54" width="152" height="134" rx="16" fill="#FFFDF8" stroke="#6B1F2B" strokeWidth="2" />
                  <text x="130" y="82" textAnchor="middle" fill="#6B1F2B" fontSize="16" fontWeight="700" fontFamily="Fredoka, sans-serif">
                    SobatBunda
                  </text>
                  <text x="130" y="106" textAnchor="middle" fill="#052C65" fontSize="9.5" fontWeight="700">
                    {packMode === 'kremesan' ? 'KREMESAN IKAN KEMBUNG' : 'ABON AYAM KAMPUNG'}
                  </text>
                  <rect x="68" y="118" width="124" height="32" rx="8" fill={packMode === 'kremesan' ? '#FFD84D' : '#FFE8D6'} stroke="#6B1F2B" strokeWidth="1.5" />
                  <text x="130" y="138" textAnchor="middle" fill="#4E151E" fontSize="9" fontWeight="700">
                    {packMode === 'kremesan' ? '8M+ · Netto 80g' : '6M+ · Netto 50g'}
                  </text>
                  <text x="130" y="176" textAnchor="middle" fill="#6B1F2B" fontSize="8" fontWeight="700">
                    KONSEP PASCA-UAS
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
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
      'Mengumpulkan 30 hari data Google Search Console & properti GA4 live.',
      'Uji saldo iklan terukur guna mematok angka CPA aktual.',
      'Finalisasi unggahan bukti Seller Center & tangkapan layar PDKI.',
    ],
  },
  {
    id: 'q2',
    phase: 'Q2 · Bulan 3–4',
    title: 'Legalitas & Maklon',
    points: [
      'Pendaftaran resmi merek SobatBunda Kelas 29 & 30 pada DJKI.',
      'Penjajakan pabrik maklon bersertifikat Halal & P-IRT/BPOM.',
      'Cetak pouch ziplock 80g/125g serta sachet percobaan 6M+.',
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
 * SLIDE 23 — Official Print-Ready STIE Surakarta Academic Approval Sheet (Warm Cream)
 */
export const Slide23ApprovalSheet: React.FC<SlideRenderProps> = ({ onGoToSlide }) => {
  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/20 pb-3 pf-no-print">
        <div>
          <div className="kicker text-[#6B1F2B]">05E / Official endorsement</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Lembar Pengesahan</h2>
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
          <button
            type="button"
            onClick={() => {
              const closingIdx = PORTFOLIO_SLIDES.findIndex(
                (s) => s.shortTitle === 'Closing statement'
              );
              onGoToSlide(closingIdx >= 0 ? closingIdx : PORTFOLIO_SLIDES.length - 1);
            }}
            className="sb-quiet-action filled-wine"
          >
            <span>Penutup Sinematik →</span>
          </button>
        </div>
      </div>

      {/* Print-Safe Official Sheet */}
      <div className="sb-stage-body bg-[#FFFDF8] border border-[#6B1F2B]/25 p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-y-auto pf-scroll-subtle flex-1 min-h-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#6B1F2B]/20 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
              Lembar Pengesahan Portofolio Tugas Akhir Semester 5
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
            Tim Penyusun Mahasiswa (Konsentrasi Digital Marketing)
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
 * SLIDE 24 — Cinematic Closing Statement (V2-Lite .s6 Exact Composition)
 */
export const Slide24Closing: React.FC<SlideRenderProps> = ({ onGoToSlide }) => {
  return (
    <>
      <div className="closing-photo">
        <img
          src={KEYNOTE_ASSETS.heroBanner}
          alt="Momen makan bayi bersama keluarga"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="end">
        <div className="kicker">SobatBunda</div>
        <h2>
          <span className="maskword">
            <span style={{ '--i': 0, '--x': '-80px' } as React.CSSProperties}>Every little</span>
          </span>
          <span className="maskword">
            <span style={{ '--i': 1, '--x': '80px' } as React.CSSProperties}>moment matters.</span>
          </span>
        </h2>
        <p>Lebih dari sekadar sebuah toko.</p>
        <div className="thank-row" data-interactive="true">
          <span className="thank">Thank you.</span>
          <button
            type="button"
            onClick={() => {
              const approvalIdx = PORTFOLIO_SLIDES.findIndex(
                (s) => s.shortTitle === 'Academic approval'
              );
              onGoToSlide(approvalIdx >= 0 ? approvalIdx : PORTFOLIO_SLIDES.length - 2);
            }}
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
    </>
  );
};
