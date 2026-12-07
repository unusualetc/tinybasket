import React from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Printer,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  ACADEMIC_METADATA,
  EVIDENCE_GALLERY_ITEMS,
} from '../portfolioData';
import {
  EvidenceStatusText,
  Slide18UnitEconomicsSimulator,
  Slide21BrandExhibition,
} from './SlideVisuals';
import type { SlideRenderProps } from './PortfolioSlidesPart1';

const FUNNEL_METRICS_LEDGER = [
  {
    layer: 'Web Storefront & Interactive Hub',
    readyInfra: '12 Varian / 24 SKU + 6 Bundling + 5 Hook Event GA4 (analytics.ts)',
    pendingEmpirical: 'Total Sessions, Engagement Rate, & GA4 Property ID (G-XXXX) belum dilampirkan',
  },
  {
    layer: 'Organic SEO & Blog Content',
    readyInfra: '22+ Artikel Terbit + Dynamic XML Sitemap + Prerender HTML + Schema JSON-LD',
    pendingEmpirical: 'Impressions, Organic Clicks, & Average Position dari ekspor Google Search Console',
  },
  {
    layer: 'Paid Media (Google & TikTok Ads)',
    readyInfra: 'Arsitektur 3 Ad Group + Taksonomi UTM terstandarisasi',
    pendingEmpirical: 'Realisasi Spend, CTR (%), CPC (Rp), & Paid Conversions menunggu unggahan ekspor Ads',
  },
  {
    layer: 'TikTok Shop & WhatsApp Checkout',
    readyInfra: 'Dual Checkout WhatsApp Care + @sobatbunda.ofc + Anti-Dumping MAP',
    pendingEmpirical: 'GMV Aktual (Rp), Total Orders, CVR (%), & Realized Blended ROAS menunggu Seller Center',
  },
];

export const Slide17MetricsIntegrity: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col justify-between gap-4 h-full min-h-0">
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#FCC4C4]/25 pb-3 shrink-0">
      <div>
        <EvidenceStatusText tier="pending" dark />
        <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Transparansi Empiris: Kesiapan Sistem vs. Hasil Kinerja Aktual
        </h2>
      </div>
      <p className="text-xs text-[#FCC4C4] max-w-md leading-relaxed">
        Presentasi ini memisahkan secara tegas komponen digital yang telah siap di produksi dari
        metrik pasar yang harus dibuktikan dengan ekspor dasbor resmi.
      </p>
    </div>

    <div className="overflow-y-auto pf-scroll-subtle pf-scroll-subtle-dark bg-[#4E151E] border border-[#FCC4C4]/25 rounded-2xl">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#FCC4C4]/25 text-[11px] uppercase tracking-wider text-[#FFD84D]">
            <th className="py-3 px-4 font-bold">Lapisan Kanal</th>
            <th className="py-3 px-4 font-bold">Kesiapan Infrastruktur (Terverifikasi)</th>
            <th className="py-3 px-4 font-bold">Data Empiris (Menunggu Unggahan Tim)</th>
          </tr>
        </thead>
        <tbody>
          {FUNNEL_METRICS_LEDGER.map((row) => (
            <tr key={row.layer} className="border-b last:border-b-0 border-[#FCC4C4]/15 align-top">
              <td className="py-3 px-4 font-bold text-white">{row.layer}</td>
              <td className="py-3 px-4 text-[#BCE4F4] text-xs sm:text-sm leading-relaxed">
                <span className="inline-flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{row.readyInfra}</span>
                </span>
              </td>
              <td className="py-3 px-4 text-[#FCC4C4] text-xs sm:text-sm leading-relaxed">
                <span className="inline-flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{row.pendingEmpirical}</span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div className="bg-[#4E151E]/80 border border-[#FFD84D]/35 rounded-xl px-4 py-3 text-xs text-[#FFFDF8]/90 flex flex-wrap items-center justify-between gap-2 shrink-0">
      <span>
        Prinsip Akademik: Seluruh angka konversi, GMV, dan ROAS aktual sengaja dikosongkan sampai
        ekspor CSV/screenshot tersedia — nol angka fiktif.
      </span>
      <span className="font-mono text-[#FFD84D]">Zero Fabricated Metrics Policy</span>
    </div>
  </div>
);

export const Slide18UnitEconomics: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <p className="text-xs sm:text-sm text-[#2B1B1B]/80 shrink-0">
      Gunakan simulator interaktif untuk menguji bagaimana kenaikan AOV melalui{' '}
      <strong>Paket Bundling 3 Varian (Rp113.000)</strong> menjaga profitabilitas saat menanggung
      biaya platform, promo, dan akuisisi iklan berbayar.
    </p>
    <div className="flex-1 min-h-0">
      <Slide18UnitEconomicsSimulator />
    </div>
  </div>
);

export const Slide19EvidenceGallery: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
      <p className="text-xs sm:text-sm text-[#2B1B1B]/80">
        Klik kartu bukti untuk membuka penampil detail (Lightbox Inspector) beserta status
        kelengkapan dokumentasi.
      </p>
      <div className="flex items-center gap-4 text-xs">
        <span className="font-semibold text-[#2D6E26]">4 Terverifikasi</span>
        <span className="font-semibold text-[#6B1F2B]">2 Menunggu Tim</span>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto pf-scroll-subtle pr-1">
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
          className="text-left bg-[#FFFDF8] hover:bg-white border border-[#6B1F2B]/15 hover:border-[#6B1F2B]/45 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors cursor-pointer group"
        >
          {item.image ? (
            <div className="h-32 w-full overflow-hidden bg-[#FFF7E8] border-b border-[#6B1F2B]/10">
              <img
                src={item.image}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
          ) : (
            <div className="h-32 w-full bg-[#FFF0F0] border-b border-dashed border-[#6B1F2B]/30 flex flex-col items-center justify-center p-4 text-center">
              <Clock className="w-6 h-6 text-[#6B1F2B]/70 mb-1.5" />
              <span className="text-xs font-bold text-[#6B1F2B]">Slot Lampiran Resmi Tim</span>
              <span className="text-[11px] text-[#4E151E]/70 mt-0.5">{item.category}</span>
            </div>
          )}

          <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <EvidenceStatusText tier={item.status} />
                <Eye className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 text-[#6B1F2B]" />
              </div>
              <h4 className="portfolio-display text-sm sm:text-base font-bold text-[#2B1B1B] mt-1.5 leading-snug">
                {item.title}
              </h4>
              <p className="text-xs text-[#2B1B1B]/75 mt-1 line-clamp-2">{item.summary}</p>
            </div>
          </div>
        </button>
      ))}
    </div>
  </div>
);

const CHALLENGES_LIST = [
  {
    problem: '01. Penolakan Produk Frozen Food di TikTok Shop',
    risk: 'Risiko pembusukan di pengiriman reguler menghambat ekspansi nasional.',
    mitigation: 'Fokus 100% pada 24 SKU kering tahan suhu ruang (Kremesan & Abon Momacy).',
  },
  {
    problem: '02. Batas Anti-Dumping MAP vs Sensitivitas Harga Bunda',
    risk: 'Dilarang memangkas harga satuan di bawah daftar resmi supplier.',
    mitigation: 'Rekayasa 6 Paket Bundling 3 Varian (hemat 14–15%) dan pemicu gratis ongkir Rp120rb.',
  },
  {
    problem: '03. Skeptisisme Orang Tua pada Taburan MPASI Kemasan',
    risk: 'Kekhawatiran soal MSG, garam berlebih, atau risiko tersedak bayi 6 bulan.',
    mitigation: 'Transparansi gizi per 10g, pemisahan usia 6M+ vs 8M+, & edukasi berbasis IDAI/WHO.',
  },
  {
    problem: '04. Beban Konsistensi Produksi Artikel Blog Harian',
    risk: 'Penulisan manual memakan waktu dan rentan inkonsistensi tautan internal.',
    mitigation: 'Penerapan Notion + Gemini Hybrid Editorial QC dengan penautan otomatis ke katalog.',
  },
  {
    problem: '05. Fragmentasi Pengukuran Lintas Web, WA & TikTok Shop',
    risk: 'Atribusi konversi mudah terputus jika parameter kampanye tidak seragam.',
    mitigation: 'Standarisasi taksonomi UTM + event layer GA4 + rekonsiliasi catatan WA Care.',
  },
];

export const Slide20ChallengesMitigations: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <div className="flex items-center justify-between shrink-0">
      <p className="text-xs sm:text-sm text-[#2B1B1B]/80">
        Evaluasi jujur lima hambatan operasional utama selama pengembangan proyek beserta langkah
        mitigasi terstruktur.
      </p>
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B1F2B]">
        <ShieldAlert className="w-4 h-4" /> Post-Mortem Agensi
      </span>
    </div>

    <div className="grid grid-cols-1 gap-2.5 overflow-y-auto pf-scroll-subtle pr-1">
      {CHALLENGES_LIST.map((ch) => (
        <div
          key={ch.problem}
          className="bg-[#FFF7E8] border border-[#6B1F2B]/15 rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
        >
          <div className="md:col-span-5">
            <p className="portfolio-display text-sm sm:text-base font-bold text-[#6B1F2B]">
              {ch.problem}
            </p>
            <p className="text-xs text-[#2B1B1B]/75 mt-0.5">{ch.risk}</p>
          </div>
          <div className="md:col-span-7 bg-[#FFFDF8] border border-[#052C65]/12 rounded-lg p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
              Strategi Mitigasi
            </p>
            <p className="text-xs sm:text-sm text-[#2B1B1B]/90 mt-0.5">{ch.mitigation}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const Slide21BrandExtension: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-2.5">
    <p className="text-xs sm:text-sm text-[#4E151E]/85 shrink-0">
      Pameran sistem visual <strong>SobatBunda</strong> yang sudah aktif di website disertai konsep
      kemasan untuk rencana ekspansi merek tahap lanjut.
    </p>
    <div className="flex-1 min-h-0">
      <Slide21BrandExhibition />
    </div>
  </div>
);

const ROADMAP_PHASES = [
  {
    phase: 'Fase 1 · Bulan 1–2',
    title: 'Validasi Empiris & Pengujian Iklan Terukur',
    themeBg: '#EAF7FC',
    themeInk: '#052C65',
    items: [
      'Menghubungkan properti GA4 live & mengumpulkan data 30 hari di Search Console.',
      'Uji A/B anggaran kecil Search Ads & TikTok Live untuk menentukan CPA aktual.',
      'Melengkapi unggahan tangkapan layar Seller Center & PDKI ke repositori bukti.',
    ],
  },
  {
    phase: 'Fase 2 · Bulan 3–4',
    title: 'Penguatan Legalitas & Persiapan Private Label',
    themeBg: '#FFF0F0',
    themeInk: '#6B1F2B',
    items: [
      'Pengajuan pendaftaran resmi merek SobatBunda Kelas 29 & 30 di DJKI/PDKI.',
      'Penjajakan skema maklon resmi (P-IRT/BPOM & Halal) guna membuka margin grosir.',
      'Finalisasi desain cetak pouch 80g/125g dan kemasan sachet coba rasa.',
    ],
  },
  {
    phase: 'Fase 3 · Bulan 5–6',
    title: 'Skala Konten Otomatis & Komunitas Bunda',
    themeBg: '#FFFDF8',
    themeInk: '#2B1B1B',
    items: [
      'Aktivasi terjadwal alur Hybrid Editorial Notion + Gemini QC (1 artikel/hari 08.00 WIB).',
      'Kolaborasi konten edukatif bersama micro-creator ibu muda & komunitas posyandu.',
      'Pengembangan video pendek tutorial tekstur MPASI untuk corong TikTok Shop.',
    ],
  },
  {
    phase: 'Fase 4 · Bulan 7–12',
    title: 'Sistem Retensi & Ekspansi Lini Nutrisi Anak',
    themeBg: '#E2F7E1',
    themeInk: '#1F5119',
    items: [
      'Peluncuran paket langganan rotasi protein bulanan Bunda melalui CRM WhatsApp.',
      'Penambahan varian kaldu MPASI maupun camilan sehat usia batita 1–3 tahun.',
      'Evaluasi kontribusi margin bersih per kanal untuk skala permodalan berikutnya.',
    ],
  },
];

export const Slide22GrowthRoadmap: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col justify-between gap-4 h-full min-h-0">
    <div className="flex flex-wrap items-end justify-between gap-2 shrink-0">
      <div>
        <EvidenceStatusText tier="conceptual" />
        <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#2B1B1B] mt-1">
          Peta Jalan Pertumbuhan 12 Bulan Pasca-UAS
        </h2>
      </div>
      <p className="text-xs text-[#2B1B1B]/70 max-w-md">
        Langkah realistis bertahap yang memprioritaskan pembuktian data dan legalitas sebelum
        ekspansi produksi mandiri.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 flex-1">
      {ROADMAP_PHASES.map((ph) => (
        <div
          key={ph.phase}
          className="rounded-2xl border border-[#2B1B1B]/14 p-4 flex flex-col justify-between gap-3"
          style={{ backgroundColor: ph.themeBg }}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: ph.themeInk }}>
              {ph.phase}
            </p>
            <h3
              className="portfolio-display text-base sm:text-lg font-bold mt-1 leading-snug"
              style={{ color: ph.themeInk }}
            >
              {ph.title}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#2B1B1B]/85 leading-relaxed">
              {ph.items.map((it) => (
                <li key={it}>• {it}</li>
              ))}
            </ul>
          </div>
          <div className="pt-2 border-t border-black/10 text-[10px] font-semibold opacity-65">
            Tonggak Evaluasi Kuartalan
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const Slide23ApprovalSheet: React.FC<SlideRenderProps> = ({ onGoToSlide }) => (
  <div className="flex flex-col justify-between gap-4 h-full min-h-0">
    {/* Institutional Header */}
    <div className="bg-[#FFF7E8] border-2 border-[#6B1F2B]/25 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 flex-1">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#6B1F2B]/20 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6B1F2B]">
            Lembar Pengesahan Portofolio Tugas Akhir Semester 5
          </p>
          <h2 className="portfolio-display text-xl sm:text-2xl font-bold text-[#2B1B1B] mt-1">
            {ACADEMIC_METADATA.institution}
          </h2>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/80">
            {ACADEMIC_METADATA.program} · {ACADEMIC_METADATA.academicYear} · &ldquo;
            {ACADEMIC_METADATA.tagline}&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2 pf-no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-bold bg-[#052C65] text-white rounded-lg hover:bg-[#031D44] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Pengesahan</span>
          </button>
          <button
            type="button"
            onClick={() => onGoToSlide(1)}
            className="px-3.5 py-2 text-xs font-semibold border border-[#6B1F2B]/25 text-[#6B1F2B] rounded-lg hover:bg-[#FFF0F0] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Slide 01</span>
          </button>
        </div>
      </div>

      {/* 3 Course Lecturers Sign-off */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65] mb-3">
          Tim Dosen Pengampu Mata Kuliah Terintegrasi (9 SKS)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {ACADEMIC_METADATA.courses.map((c) => (
            <div
              key={c.name}
              className="bg-[#FFFDF8] border border-[#2B1B1B]/15 rounded-xl p-3.5 flex flex-col justify-between min-h-[126px]"
            >
              <div>
                <p className="text-[11px] font-bold text-[#6B1F2B]">
                  Dosen {c.name} ({c.sks} SKS)
                </p>
              </div>
              <div className="mt-10 border-t border-dashed border-[#2B1B1B]/35 pt-2">
                <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">{c.lecturer}</p>
                <p className="text-[10px] text-[#2B1B1B]/55">Menunggu Tanda Tangan Pengesahan</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Program Head & Chairman Sign-off */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#6B1F2B]/15">
        <div className="bg-[#FFFDF8] border border-[#2B1B1B]/15 rounded-xl p-3.5 flex flex-col justify-between min-h-[116px]">
          <p className="text-[11px] font-bold text-[#052C65]">
            Mengetahui, {ACADEMIC_METADATA.approvers.kaprodiLabel}
          </p>
          <div className="mt-8 border-t border-dashed border-[#2B1B1B]/35 pt-2">
            <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
              {ACADEMIC_METADATA.approvers.kaprodiName}
            </p>
          </div>
        </div>

        <div className="bg-[#FFFDF8] border border-[#2B1B1B]/15 rounded-xl p-3.5 flex flex-col justify-between min-h-[116px]">
          <p className="text-[11px] font-bold text-[#052C65]">
            Mengesahkan, {ACADEMIC_METADATA.approvers.ketuaLabel}
          </p>
          <div className="mt-8 border-t border-dashed border-[#2B1B1B]/35 pt-2">
            <p className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
              {ACADEMIC_METADATA.approvers.ketuaName}
            </p>
          </div>
        </div>
      </div>

      {/* Location & Date Placeholders */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B1B1B]/75 pt-1">
        <span className="font-semibold">{ACADEMIC_METADATA.approvers.locationDatePlaceholder}</span>
        <span>Proyek: Momacy MPASI → Ekosistem Digital SobatBunda</span>
      </div>
    </div>
  </div>
);
