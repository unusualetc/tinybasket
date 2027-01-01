import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, FileText, Send, ShieldCheck, SquarePen } from 'lucide-react';
import {
  PORTFOLIO_KEYWORD_MATRIX,
  getVerifiedArticlePortfolio,
} from '../portfolioData';
import type { Article } from '../../lib/articlesData';
import { resolveArticleCoverImage } from '../../data/articleStockImages';
import { resolveSectionImage } from '../../data/sectionImages';
import { ResilientArticleImage } from '../../components/ui/ResilientArticleImage';
import {
  EvidenceStatusText,
  KeynoteModal,
  useCountUp,
  type SlideRenderProps,
} from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

/**
 * SLIDE 09 — Keyword Research (Interactive Intent Constellation on Midnight Navy)
 */
const INTENT_GROUPS = [
  {
    key: 'informational' as const,
    code: '01',
    title: 'Informational',
    share: '30%',
    sample: 'Zat besi cegah anemia, albumin ikan gabus, manfaat otak sapi',
    skuBridge: 'Kremesan Hati Ayam, Ikan Gabus, Teri Nasi, Otak Sapi',
  },
  {
    key: 'how-to' as const,
    code: '02',
    title: 'How-To Guidance',
    share: '30%',
    sample: 'Jadwal feeding rules, naik tekstur 8 bulan, atasi anak GTM',
    skuBridge: 'Abon Ayam Kampung, Kremesan Daging Sapi, Ayam Kampung',
  },
  {
    key: 'recipe' as const,
    code: '03',
    title: 'Recipe Search',
    share: '20%',
    sample: 'Menu BB booster 6 bulan, bubur santan ikan kembung',
    skuBridge: 'Abon Ayam/Lele (6M+) & Kremesan Ikan Kembung',
  },
  {
    key: 'commercial-investigation' as const,
    code: '04',
    title: 'Commercial Intent',
    share: '20%',
    sample: 'Beda tekstur abon 6M+ vs kremesan 8M+, panduan pilih abon',
    skuBridge: 'Paket Bundling Duo & Trio Hemat 15%',
  },
];

export const Slide09KeywordResearch: React.FC<SlideRenderProps> = () => {
  const [selectedIntent, setSelectedIntent] = useState<(typeof INTENT_GROUPS)[number]['key']>('informational');
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [modalFilter, setModalFilter] = useState<'all' | (typeof INTENT_GROUPS)[number]['key']>('all');

  const activeGroup = INTENT_GROUPS.find((g) => g.key === selectedIntent) || INTENT_GROUPS[0];
  const filteredMatrix = useMemo(() => {
    if (modalFilter === 'all') return PORTFOLIO_KEYWORD_MATRIX;
    return PORTFOLIO_KEYWORD_MATRIX.filter((k) => k.intent === modalFilter);
  }, [modalFilter]);

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#BCE4F4]/25 pb-4">
        <div>
          <div className="kicker text-[#BCE4F4]">03A / Search demand mapping</div>
          <h2 className="sb-stage-title text-[#FFF7E8]">Map intent to nutrition.</h2>
          <p className="sb-stage-sub text-[#BCE4F4]">
            10 klaster kata kunci terkurasi di codebase dengan pemisahan jujur atas volume Keyword Planner.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EvidenceStatusText tier="verified" dark />
          <button
            type="button"
            onClick={() => setMatrixOpen(true)}
            className="sb-quiet-action text-[#FFF7E8]"
          >
            Matriks 10 Klaster ↗
          </button>
        </div>
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-6">
        {/* 4 Intent Nodes */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {INTENT_GROUPS.map((grp) => {
            const active = grp.key === selectedIntent;
            return (
              <button
                key={grp.key}
                type="button"
                onClick={() => setSelectedIntent(grp.key)}
                className={`text-left border-t-2 pt-3 pb-3 px-3.5 transition-colors ${
                  active
                    ? 'bg-[#FCC4C4] text-[#052C65] border-[#FCC4C4]'
                    : 'bg-[#031D44] text-[#FFF7E8] border-[#BCE4F4]/40 hover:border-[#FCC4C4]'
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <span className={`kicker ${active ? 'text-[#6B1F2B]' : 'text-[#BCE4F4]'}`}>
                    Klaster {grp.code}
                  </span>
                  <strong className="portfolio-display text-2xl font-bold">{grp.share}</strong>
                </div>
                <p className="portfolio-display text-xl font-bold mt-2">{grp.title}</p>
              </button>
            );
          })}
        </div>

        {/* Spectrum Proportional Bar + Spotlight */}
        <div className="space-y-4 border-t border-[#BCE4F4]/20 pt-5">
          <div className="flex items-center gap-3 text-xs portfolio-tabular">
            <span className="font-bold text-[#FCC4C4] shrink-0">Spektrum Intent:</span>
            <div className="flex-1 h-2.5 bg-[#031D44] overflow-hidden flex rounded-full">
              <div style={{ width: '30%' }} className="bg-[#BCE4F4]" title="Informational 30%" />
              <div style={{ width: '30%' }} className="bg-[#FCC4C4]" title="How-To 30%" />
              <div style={{ width: '20%' }} className="bg-[#FFF7E8]" title="Recipe 20%" />
              <div style={{ width: '20%' }} className="bg-[#6B1F2B]" title="Commercial 20%" />
            </div>
            <span className="text-[#BCE4F4]/80 hidden sm:inline">
              8 Ready · 2 Antrean Produksi
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline">
            <div className="lg:col-span-7">
              <p className="kicker text-[#FCC4C4]">Contoh Kueri Bunda ({activeGroup.title})</p>
              <h3 className="portfolio-display text-2xl sm:text-3xl text-[#FFF7E8] mt-1.5 leading-snug">
                &ldquo;{activeGroup.sample}&rdquo;
              </h3>
            </div>
            <div className="lg:col-span-5 lg:border-l lg:border-[#BCE4F4]/25 lg:pl-6">
              <p className="kicker text-[#BCE4F4]">Jembatan Tautan Produk</p>
              <p className="text-sm font-bold text-[#FFF7E8] mt-1.5">{activeGroup.skuBridge}</p>
              <p className="text-[11px] text-[#FCC4C4] mt-1">
                Volume/CPC Google Keyword Planner: Menunggu Ekspor Tim
              </p>
            </div>
          </div>
        </div>
      </div>

      <KeynoteModal
        open={matrixOpen}
        onClose={() => setMatrixOpen(false)}
        kicker="Riset Kata Kunci MPASI (Codebase Curated)"
        title="10 Klaster Kata Kunci & Tautan SKU"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'Semua (10)'],
                ['informational', 'Informational (3)'],
                ['how-to', 'How-To (3)'],
                ['recipe', 'Recipe (2)'],
                ['commercial-investigation', 'Commercial (2)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setModalFilter(k)}
                className={`sb-quiet-action ${modalFilter === k ? 'filled-wine' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#6B1F2B]/20 text-[11px] uppercase text-[#6B1F2B]">
                  <th className="py-2 px-2.5">Focus Keyword</th>
                  <th className="py-2 px-2.5">Intent · Usia</th>
                  <th className="py-2 px-2.5">Target SKU</th>
                  <th className="py-2 px-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6B1F2B]/12">
                {filteredMatrix.map((row) => (
                  <tr key={row.focusKeyword}>
                    <td className="py-2 px-2.5 font-bold text-[#052C65]">{row.focusKeyword}</td>
                    <td className="py-2 px-2.5 text-xs">
                      {row.intent} · {row.targetAge}
                    </td>
                    <td className="py-2 px-2.5 text-xs">{row.suggestedProduct}</td>
                    <td className="py-2 px-2.5 text-[11px]">
                      <span className="font-bold text-[#2D6E26] block">{row.linkedStatus}</span>
                      <span className="text-[#6B1F2B]">{row.keywordPlannerMetrics}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </KeynoteModal>
    </div>
  );
};

/**
 * SLIDE 10 — Technical Foundation: Native Custom Stack (Warm Cream)
 */
const ARCH_NODES = [
  {
    id: 'frontend',
    code: '01',
    title: 'React 19 & Static Prerender',
    tech: 'Halaman Statis Cepat Muat',
    coords: { x: 100, y: 58 },
    equivalent: 'Menggantikan WordPress Theme + Cache Plugin secara native',
    proof:
      'Setiap halaman (/shop, /product/*, /artikel/*, /filosofi) disiapkan menjadi HTML utuh agar mesin pencari langsung membaca isinya.',
  },
  {
    id: 'vercel',
    code: '02',
    title: 'Vercel Edge & Scheduled Cron',
    tech: 'Jadwal Harian Terotomasi',
    coords: { x: 260, y: 58 },
    equivalent: 'Menggantikan WP-Cron & hosting terpisah',
    proof:
      'Menjalankan siklus terbit harian 08.00 WIB dengan penganggaran eksekusi dinamis serta clean URL routing.',
  },
  {
    id: 'notion',
    code: '03',
    title: 'Notion CMS & Antrean Terkunci',
    tech: 'Headless CMS · Pengaman Antrean',
    coords: { x: 420, y: 58 },
    equivalent: 'Menggantikan database MySQL & kunci antrean editorial',
    proof:
      'Menyimpan antrean naskah & artikel di Notion sambil menjaga proses harian tidak menerbitkan artikel ganda.',
  },
  {
    id: 'seo',
    code: '04',
    title: 'Technical SEO & Dynamic Sitemap',
    tech: 'Metadata Terstruktur · Sitemap',
    coords: { x: 100, y: 158 },
    equivalent: 'Memenuhi XML Sitemap, Schema JSON-LD, & Robots.txt',
    proof:
      'Menyuntikkan Schema Product & BlogPosting, serta mengisolasi /portfolio agar tidak ikut terindeks publik.',
  },
  {
    id: 'gemini',
    code: '05',
    title: 'Hybrid Editorial & Safety Gate',
    tech: 'Kurasi Manusia · Saringan Medis',
    coords: { x: 260, y: 158 },
    equivalent: 'Menggantikan audit konten manual',
    proof:
      'Menjalankan penyuntingan EYD, suara Bunda, & verifikasi referensi WHO/IDAI secara ketat sebelum tayang.',
  },
  {
    id: 'analytics',
    code: '06',
    title: 'Evaluasi Pasca-Rilis',
    tech: 'Audit Kanal & Pelaporan Jujur',
    coords: { x: 420, y: 158 },
    equivalent: 'Pemisahan jelas antara kesiapan teknis dan hasil aktual',
    proof:
      'Metrik penjualan, trafik organik, dan iklan berbayar baru dicantumkan setelah laporan resmi tersedia.',
  },
] as const;

export const Slide10TechFoundation: React.FC<SlideRenderProps> = () => {
  const [selectedId, setSelectedId] = useState<(typeof ARCH_NODES)[number]['id']>('frontend');
  const active = ARCH_NODES.find((n) => n.id === selectedId) || ARCH_NODES[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">03B / Technical foundation</div>
          <h2 className="sb-stage-title text-[#052C65]">Custom Storefront Foundation</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Pondasi web yang ringan, cepat dibuka Bunda, dan siap dirayapi mesin pencari.
          </p>
        </div>
        <EvidenceStatusText tier="verified" />
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Interactive Topology Diagram */}
        <div className="lg:col-span-6 bg-[#052C65] p-5 rounded-md border border-[#052C65]">
          <svg viewBox="0 0 520 220" className="w-full h-auto" role="img" aria-label="Diagram arsitektur sistem SobatBunda">
            <line x1="100" y1="58" x2="260" y2="58" stroke="#BCE4F4" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="260" y1="58" x2="420" y2="58" stroke="#BCE4F4" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="100" y1="58" x2="100" y2="158" stroke="#FCC4C4" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="260" y1="58" x2="260" y2="158" stroke="#FCC4C4" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="420" y1="58" x2="260" y2="158" stroke="#BCE4F4" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="100" y1="158" x2="420" y2="158" stroke="#BCE4F4" strokeWidth="1.5" strokeDasharray="4 4" />

            {ARCH_NODES.map((node) => {
              const selected = node.id === active.id;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                >
                  <rect
                    x={node.coords.x - 70}
                    y={node.coords.y - 26}
                    width="140"
                    height="52"
                    rx="6"
                    fill={selected ? '#FCC4C4' : '#031D44'}
                    stroke={selected ? '#FFF7E8' : '#BCE4F4'}
                    strokeWidth={selected ? 2.4 : 1.3}
                  />
                  <text
                    x={node.coords.x}
                    y={node.coords.y - 3}
                    textAnchor="middle"
                    fill={selected ? '#052C65' : '#BCE4F4'}
                    fontSize="10"
                    fontWeight="800"
                  >
                    {node.code} · {node.title.split(' ')[0]} {node.title.split(' ')[1]}
                  </text>
                  <text
                    x={node.coords.x}
                    y={node.coords.y + 13}
                    textAnchor="middle"
                    fill={selected ? '#6B1F2B' : '#FFF7E8'}
                    fontSize="8.5"
                    opacity={0.9}
                  >
                    {node.tech.split(' · ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Layer Inspector */}
        <div className="lg:col-span-6 border-t-2 border-[#6B1F2B] pt-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="portfolio-display text-5xl font-bold text-[#6B1F2B]">{active.code}</span>
            <span className="mono text-[#052C65]">{active.tech}</span>
          </div>
          <h3 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#052C65]">
            {active.title}
          </h3>
          <p className="text-xs sm:text-sm font-bold text-[#6B1F2B]">
            Ekuivalensi Akademik: {active.equivalent}
          </p>
          <p className="text-sm text-[#2B1B1B]/85 leading-relaxed border-t border-[#6B1F2B]/15 pt-3">
            {active.proof}
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 12 — The Editorial Machine (Traveling Document + Sequential Stages + Contained Paper Plane Takeoff)
 */
interface EditorialMachineStage {
  step: string;
  label: string;
  detail: string;
  threshold: number;
  icon: 'brief' | 'draft' | 'qc' | 'publish';
}

const EDITORIAL_MACHINE_STAGES: EditorialMachineStage[] = [
  {
    step: '01',
    label: 'Plan & Brief',
    detail: 'Perencanaan topik, kebutuhan pembaca, riset kata kunci, dan brief editorial.',
    threshold: 0,
    icon: 'brief',
  },
  {
    step: '02',
    label: 'Editorial Draft',
    detail: 'Penyusunan draf artikel dan pengembangan konten oleh alur kerja editorial tim.',
    threshold: 0.333,
    icon: 'draft',
  },
  {
    step: '03',
    label: 'Optimize & QC',
    detail: 'Kurasi isi, cek rujukan, keterbacaan, SEO, tautan internal, metadata, dan review editorial.',
    threshold: 0.667,
    icon: 'qc',
  },
  {
    step: '04',
    label: 'Publish',
    detail: 'Integrasi CMS, penjadwalan tayang, dan sinkronisasi website setiap pagi.',
    threshold: 1,
    icon: 'publish',
  },
];

const EDITORIAL_ROUTE_D = 'M125 72 C200 72 290 128 375 128 S540 72 625 72 S790 128 875 128';
const FLOW_TRAVEL_MS = 4200;
const PUBLISH_HOLD_MS = 380;

// Skywriting timeline (in ms after publish hold completes)
// Total writing sequence (takeoff -> letters -> exit fade) ≈ 7.3s
// Core letter-writing + pen-lift hops (sobat -> tbar -> bunda) ≈ 5.6s
const SKY_TAKEOFF_END = 820;
const SKY_SOBAT_END = 3120;
const SKY_HOP1_END = 3360;
const SKY_TBAR_END = 3580;
const SKY_HOP2_END = 3820;
const SKY_BUNDA_END = 6460;
const SKY_EXIT_END = 7320;
const PLANE_FLIGHT_MS = SKY_EXIT_END;
const TOTAL_MACHINE_MS = FLOW_TRAVEL_MS + PUBLISH_HOLD_MS + PLANE_FLIGHT_MS;

// Custom monoline cursive centerline paths for handwritten "SobatBunda"
// Local coordinate system: baseline y=100, x-height y=62, ascenders y=20..29
// Span: x=[14.6, 651.0], y=[19.3, 101.7] (exit arc reaches x=692, y=32)
const SKY_STROKE_SOBAT_D =
  'M 64 29 ' +
  'C 56 17, 36 16, 26 28 ' +
  'C 16 40, 24 53, 42 58 ' +
  'C 62 64, 68 79, 56 93 ' +
  'C 44 106, 19 104, 15 90 ' +
  'C 12 79, 25 76, 35 84 ' +
  'C 46 93, 66 98, 84 82 ' +
  'C 91 75, 98 63, 110 63 ' +
  'C 121 63, 126 73, 121 86 ' +
  'C 116 98, 102 103, 93 96 ' +
  'C 84 89, 85 73, 97 65 ' +
  'C 107 59, 119 67, 128 73 ' +
  'C 135 77, 143 72, 152 60 ' +
  'C 162 46, 173 25, 165 20 ' +
  'C 158 16, 149 29, 145 52 ' +
  'C 141 75, 140 94, 151 99 ' +
  'C 163 104, 177 92, 177 76 ' +
  'C 177 65, 169 63, 165 71 ' +
  'C 162 79, 174 86, 189 79 ' +
  'C 198 75, 207 62, 220 63 ' +
  'C 227 64, 229 69, 228 72 ' +
  'C 223 62, 205 62, 198 74 ' +
  'C 191 86, 194 99, 206 100 ' +
  'C 217 101, 227 86, 231 67 ' +
  'C 229 82, 227 96, 237 99 ' +
  'C 246 102, 258 88, 265 69 ' +
  'C 271 53, 276 36, 279 29 ' +
  'C 276 47, 270 78, 271 92 ' +
  'C 272 102, 283 103, 296 92 ' +
  'C 302 87, 307 81, 311 77';

const SKY_STROKE_TBAR_D = 'M 255 51 C 267 48, 286 46, 300 45';

const SKY_STROKE_BUNDA_D =
  'M 343 26 ' +
  'C 336 52, 329 79, 323 99 ' +
  'C 319 99, 314 96, 315 88 ' +
  'C 317 70, 326 42, 336 28 ' +
  'C 347 16, 375 18, 377 35 ' +
  'C 379 49, 365 56, 345 58 ' +
  'C 368 58, 386 67, 383 83 ' +
  'C 380 99, 355 104, 335 98 ' +
  'C 328 96, 330 89, 340 92 ' +
  'C 356 97, 378 102, 396 86 ' +
  'C 402 79, 408 69, 411 63 ' +
  'C 406 78, 401 94, 410 99 ' +
  'C 419 103, 431 90, 438 64 ' +
  'C 433 80, 429 94, 438 99 ' +
  'C 446 103, 456 90, 463 72 ' +
  'C 467 62, 474 60, 472 72 ' +
  'C 470 84, 465 96, 464 99 ' +
  'C 470 82, 480 61, 492 62 ' +
  'C 501 63, 499 78, 495 90 ' +
  'C 492 98, 500 102, 513 92 ' +
  'C 521 85, 528 64, 542 63 ' +
  'C 549 62, 552 68, 551 72 ' +
  'C 546 62, 528 62, 521 74 ' +
  'C 514 86, 517 99, 529 100 ' +
  'C 540 101, 550 86, 557 62 ' +
  'C 564 40, 574 23, 567 20 ' +
  'C 560 17, 553 38, 550 64 ' +
  'C 548 84, 549 98, 558 100 ' +
  'C 564 101, 570 97, 576 90 ' +
  'C 583 83, 590 64, 603 63 ' +
  'C 610 62, 613 68, 612 72 ' +
  'C 607 62, 589 62, 582 74 ' +
  'C 575 86, 578 99, 590 100 ' +
  'C 601 101, 611 86, 615 67 ' +
  'C 613 82, 611 96, 621 99 ' +
  'C 631 102, 643 92, 651 78';

// Temporary non-drawing pen-lift hops and graceful sky exit
const SKY_HOP1_D = 'M 311 77 C 304 59, 268 59, 255 51';
const SKY_HOP2_D = 'M 300 45 C 314 33, 330 22, 343 26';
const SKY_EXIT_D = 'M 651 78 C 660 62, 672 44, 692 32';

// Local wordmark bounds used to place signature cleanly in upper-right negative space
const SKY_WORD_LOCAL_MIN_X = 14;
const SKY_WORD_LOCAL_MAX_X = 652;
const SKY_WORD_LOCAL_CENTER_X = (SKY_WORD_LOCAL_MIN_X + SKY_WORD_LOCAL_MAX_X) / 2;
const SKY_WORD_LOCAL_CENTER_Y = 60.5;
const SKY_WORD_LOCAL_WIDTH = SKY_WORD_LOCAL_MAX_X - SKY_WORD_LOCAL_MIN_X;
const SKY_START_S_LOCAL = { x: 64, y: 29 };
const SKY_START_S_TANGENT_LOCAL = { x: -8, y: -12 };

function sampleCubicPathD(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number }
): string {
  return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeWritingRhythm(t: number): number {
  return 0.84 * t + 0.16 * easeInOutQuad(t);
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function localToWorld(
  pt: { x: number; y: number },
  tx: number,
  ty: number,
  scale: number,
  tiltRad: number
): { x: number; y: number } {
  const cos = Math.cos(tiltRad);
  const sin = Math.sin(tiltRad);
  const sx = pt.x * scale;
  const sy = pt.y * scale;
  return {
    x: tx + sx * cos - sy * sin,
    y: ty + sx * sin + sy * cos,
  };
}

function setStrokeReveal(el: SVGPathElement | null, progress: number): number {
  if (!el) return 0;
  let len = 0;
  try {
    len = el.getTotalLength();
  } catch {
    return 0;
  }
  if (len <= 0) return 0;
  const p = clamp01(progress);
  el.style.strokeDasharray = `${len.toFixed(2)}`;
  el.style.strokeDashoffset = `${(len * (1 - p)).toFixed(2)}`;
  return len;
}

function samplePathPose(
  el: SVGPathElement | null,
  progress: number
): { x: number; y: number; angleDeg: number } | null {
  if (!el) return null;
  let len = 0;
  try {
    len = el.getTotalLength();
  } catch {
    return null;
  }
  if (len <= 0) return null;
  const s = clamp01(progress) * len;
  const eps = Math.min(2.5, Math.max(0.8, len * 0.004));
  const p = el.getPointAtLength(s);
  const pPrev = el.getPointAtLength(Math.max(0, s - eps));
  const pNext = el.getPointAtLength(Math.min(len, s + eps));
  return {
    x: p.x,
    y: p.y,
    angleDeg: (Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x) * 180) / Math.PI,
  };
}

const StageIconSvg: React.FC<{ kind: EditorialMachineStage['icon'] }> = ({ kind }) => {
  if (kind === 'brief') {
    return <FileText className="icon" strokeWidth={2.15} aria-hidden="true" />;
  }
  if (kind === 'draft') {
    return <SquarePen className="icon" strokeWidth={2.15} aria-hidden="true" />;
  }
  if (kind === 'qc') {
    return <ShieldCheck className="icon" strokeWidth={2.15} aria-hidden="true" />;
  }
  return <Send className="icon" strokeWidth={2.15} aria-hidden="true" />;
};

interface SkyGeometry {
  w: number;
  h: number;
  takeoffPathD: string;
  tx: number;
  ty: number;
  scale: number;
  tiltDeg: number;
  tiltRad: number;
  strokeWidthLocal: number;
  glowWidthLocal: number;
  coreWidthLocal: number;
  hopWidthLocal: number;
}

interface S11AmbientStar {
  x: number;
  y: number;
  size: number;
  color: '#FFF7E8' | '#B8DFEE' | '#FCC4C4';
  kind: 'dot' | 'sparkle';
  minOp: number;
  maxOp: number;
  dur: number;
  delay: number;
  glow?: boolean;
  pulseScale?: boolean;
}

// 32 asymmetric stars (26 dots + 6 four-point sparkles), strictly avoiding title, labels, and 08.00 WIB
const S11_AMBIENT_STARS: S11AmbientStar[] = [
  // Upper sky & top-left corner (subtle framing above headline)
  { x: 3.2, y: 8.5, size: 2, color: '#B8DFEE', kind: 'dot', minOp: 0.16, maxOp: 0.42, dur: 5.4, delay: 0.4 },
  { x: 9.8, y: 4.8, size: 1.5, color: '#FFF7E8', kind: 'dot', minOp: 0.15, maxOp: 0.36, dur: 6.1, delay: 2.1 },
  { x: 18.4, y: 7.2, size: 4, color: '#B8DFEE', kind: 'sparkle', minOp: 0.18, maxOp: 0.46, dur: 5.8, delay: 1.3, pulseScale: true },
  { x: 26.5, y: 5.4, size: 2, color: '#FFF7E8', kind: 'dot', minOp: 0.15, maxOp: 0.34, dur: 4.9, delay: 3.6 },
  { x: 34.2, y: 8.6, size: 1.5, color: '#B8DFEE', kind: 'dot', minOp: 0.15, maxOp: 0.32, dur: 6.6, delay: 0.9 },
  { x: 43.7, y: 6.1, size: 2.5, color: '#FFF7E8', kind: 'dot', minOp: 0.18, maxOp: 0.48, dur: 4.7, delay: 2.8, glow: true },
  { x: 49.6, y: 10.4, size: 1.5, color: '#B8DFEE', kind: 'dot', minOp: 0.15, maxOp: 0.35, dur: 5.2, delay: 4.4 },

  // Upper-right & around handwritten neon SobatBunda (primary focal sky)
  { x: 55.4, y: 14.8, size: 2, color: '#FFF7E8', kind: 'dot', minOp: 0.2, maxOp: 0.52, dur: 4.4, delay: 0.7 },
  { x: 58.2, y: 24.6, size: 4.5, color: '#FCC4C4', kind: 'sparkle', minOp: 0.22, maxOp: 0.58, dur: 5.1, delay: 1.9, glow: true, pulseScale: true },
  { x: 61.9, y: 12.1, size: 2, color: '#B8DFEE', kind: 'dot', minOp: 0.18, maxOp: 0.45, dur: 6.2, delay: 3.2 },
  { x: 66.8, y: 17.5, size: 1.5, color: '#FFF7E8', kind: 'dot', minOp: 0.16, maxOp: 0.4, dur: 4.8, delay: 5.0 },
  { x: 70.4, y: 9.8, size: 3, color: '#FFF7E8', kind: 'dot', minOp: 0.22, maxOp: 0.56, dur: 5.6, delay: 1.1, glow: true },
  { x: 75.8, y: 14.2, size: 2, color: '#FCC4C4', kind: 'dot', minOp: 0.18, maxOp: 0.48, dur: 3.9, delay: 2.6 },
  { x: 80.6, y: 10.9, size: 5, color: '#FFF7E8', kind: 'sparkle', minOp: 0.24, maxOp: 0.62, dur: 5.3, delay: 0.2, glow: true, pulseScale: true },
  { x: 85.4, y: 16.4, size: 2, color: '#B8DFEE', kind: 'dot', minOp: 0.17, maxOp: 0.44, dur: 6.4, delay: 4.1 },
  { x: 90.2, y: 12.6, size: 2.5, color: '#FCC4C4', kind: 'dot', minOp: 0.2, maxOp: 0.5, dur: 4.5, delay: 1.7, glow: true },
  { x: 94.6, y: 19.2, size: 1.5, color: '#FFF7E8', kind: 'dot', minOp: 0.15, maxOp: 0.38, dur: 5.9, delay: 3.8 },
  { x: 91.4, y: 27.8, size: 4.5, color: '#B8DFEE', kind: 'sparkle', minOp: 0.2, maxOp: 0.54, dur: 4.6, delay: 2.3, pulseScale: true },
  { x: 87.9, y: 36.2, size: 2, color: '#FFF7E8', kind: 'dot', minOp: 0.16, maxOp: 0.42, dur: 6.5, delay: 5.3 },
  { x: 64.5, y: 38.4, size: 2, color: '#FCC4C4', kind: 'dot', minOp: 0.16, maxOp: 0.44, dur: 4.2, delay: 0.8 },
  { x: 54.8, y: 34.9, size: 2.5, color: '#B8DFEE', kind: 'dot', minOp: 0.18, maxOp: 0.48, dur: 5.7, delay: 3.4, glow: true },
  { x: 96.3, y: 31.4, size: 2, color: '#B8DFEE', kind: 'dot', minOp: 0.15, maxOp: 0.36, dur: 6.8, delay: 1.5 },

  // Outer left & right vertical margins (away from title & circles)
  { x: 2.4, y: 26.8, size: 2, color: '#FFF7E8', kind: 'dot', minOp: 0.15, maxOp: 0.36, dur: 5.5, delay: 4.7 },
  { x: 3.8, y: 46.2, size: 4, color: '#FFF7E8', kind: 'sparkle', minOp: 0.18, maxOp: 0.48, dur: 6.0, delay: 2.0, pulseScale: true },
  { x: 2.1, y: 63.4, size: 1.5, color: '#B8DFEE', kind: 'dot', minOp: 0.15, maxOp: 0.34, dur: 4.8, delay: 0.5 },
  { x: 96.8, y: 48.6, size: 2, color: '#FCC4C4', kind: 'dot', minOp: 0.17, maxOp: 0.42, dur: 5.2, delay: 3.9 },
  { x: 95.4, y: 62.5, size: 2.5, color: '#B8DFEE', kind: 'dot', minOp: 0.16, maxOp: 0.44, dur: 6.3, delay: 1.2, glow: true },

  // Sparse lower edge corners (clear of Ulangi alur & 08.00 WIB)
  { x: 4.6, y: 89.2, size: 2, color: '#B8DFEE', kind: 'dot', minOp: 0.15, maxOp: 0.38, dur: 5.9, delay: 2.9 },
  { x: 29.8, y: 87.4, size: 1.5, color: '#FFF7E8', kind: 'dot', minOp: 0.15, maxOp: 0.32, dur: 6.7, delay: 4.5 },
  { x: 46.2, y: 82.8, size: 4, color: '#FCC4C4', kind: 'sparkle', minOp: 0.16, maxOp: 0.44, dur: 5.4, delay: 1.6, pulseScale: true },
  { x: 52.6, y: 88.6, size: 2, color: '#FFF7E8', kind: 'dot', minOp: 0.15, maxOp: 0.36, dur: 4.9, delay: 3.3 },
  { x: 94.8, y: 88.4, size: 2.5, color: '#FFF7E8', kind: 'dot', minOp: 0.18, maxOp: 0.46, dur: 5.8, delay: 0.3, glow: true },
];

export const Slide11BlogStrategy: React.FC<SlideRenderProps> = ({
  isActive = false,
  visitEpoch = 0,
}) => {
  const [selectedStageIdx, setSelectedStageIdx] = useSyncedState<number | null>('selectedStageIdx', null);
  const [isPaused, setIsPaused] = useSyncedState<boolean>('isPaused', false);
  const [phase, setPhase] = useState<'idle' | 'travel' | 'hold' | 'flight' | 'done'>('idle');
  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(-1);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [skyGeo, setSkyGeo] = useState<SkyGeometry | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const headlineBlockRef = useRef<HTMLDivElement | null>(null);
  const flowRef = useRef<HTMLDivElement | null>(null);
  const publishCircleRef = useRef<HTMLDivElement | null>(null);
  const routePathRef = useRef<SVGPathElement | null>(null);
  const docTokenRef = useRef<SVGGElement | null>(null);

  // Skywriting SVG path refs (single source of truth for plane + trail sync)
  const takeoffTrailRef = useRef<SVGPathElement | null>(null);
  const hop1TrailRef = useRef<SVGPathElement | null>(null);
  const hop2TrailRef = useRef<SVGPathElement | null>(null);
  const exitTrailRef = useRef<SVGPathElement | null>(null);
  const tempTrailsGroupRef = useRef<SVGGElement | null>(null);

  const sobatPathRef = useRef<SVGPathElement | null>(null);
  const sobatGlowRef = useRef<SVGPathElement | null>(null);
  const sobatCoreRef = useRef<SVGPathElement | null>(null);

  const tbarPathRef = useRef<SVGPathElement | null>(null);
  const tbarGlowRef = useRef<SVGPathElement | null>(null);
  const tbarCoreRef = useRef<SVGPathElement | null>(null);

  const bundaPathRef = useRef<SVGPathElement | null>(null);
  const bundaGlowRef = useRef<SVGPathElement | null>(null);
  const bundaCoreRef = useRef<SVGPathElement | null>(null);

  const skyGlowGroupRef = useRef<SVGGElement | null>(null);
  const flightPlaneRef = useRef<SVGGElement | null>(null);

  const elapsedRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const runKeyRef = useRef<number>(0);
  const skyGeoRef = useRef<SkyGeometry | null>(null);
  const [runKey, setRunKey] = useSyncedState<number>('runKey', 0);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const measureSkyGeometry = useCallback((): SkyGeometry | null => {
    const root = rootRef.current;
    const pub = publishCircleRef.current;
    const headBlock = headlineBlockRef.current;
    const flowEl = flowRef.current;
    if (!root || !pub) return null;

    const rr = root.getBoundingClientRect();
    const pr = pub.getBoundingClientRect();
    if (rr.width < 100 || rr.height < 100) return null;

    const hr = headBlock?.getBoundingClientRect();
    const fr = flowEl?.getBoundingClientRect();

    // Available upper-right negative space strictly beside the headline and above the workflow
    const headRight = hr ? hr.right - rr.left : rr.width * 0.5;
    const availLeft = Math.max(rr.width * 0.54, headRight + rr.width * 0.032);
    const availRight = rr.width - Math.max(rr.width * 0.055, 30);
    const availWidth = Math.max(160, availRight - availLeft);

    const skyWidth = Math.min(440, Math.max(185, availWidth * 0.8));
    const scale = skyWidth / SKY_WORD_LOCAL_WIDTH;
    const tiltDeg = -4;
    const tiltRad = (tiltDeg * Math.PI) / 180;

    const topBound = Math.max(rr.height * 0.145, 76);
    const flowTop = fr ? fr.top - rr.top : rr.height * 0.43;
    const bottomBound = Math.max(topBound + 88, flowTop - rr.height * 0.04);

    // Slight right bias within negative space for airy handwritten signature balance
    const centerX = Math.min(availRight - skyWidth * 0.53, availLeft + availWidth * 0.5);
    const centerY = topBound + (bottomBound - topBound) * 0.48;

    const cos = Math.cos(tiltRad);
    const sin = Math.sin(tiltRad);
    const lcX = SKY_WORD_LOCAL_CENTER_X * scale;
    const lcY = SKY_WORD_LOCAL_CENTER_Y * scale;
    const tx = centerX - (lcX * cos - lcY * sin);
    const ty = centerY - (lcX * sin + lcY * cos);

    // Compute exact slide-space takeoff destination & end tangent matching start of 'S'
    const p0 = {
      x: pr.left - rr.left + pr.width / 2,
      y: pr.top - rr.top + pr.height / 2,
    };
    const p3 = localToWorld(SKY_START_S_LOCAL, tx, ty, scale, tiltRad);
    const tMag = Math.hypot(SKY_START_S_TANGENT_LOCAL.x, SKY_START_S_TANGENT_LOCAL.y) || 1;
    const tWorld = {
      x:
        (SKY_START_S_TANGENT_LOCAL.x * cos - SKY_START_S_TANGENT_LOCAL.y * sin) / tMag,
      y:
        (SKY_START_S_TANGENT_LOCAL.x * sin + SKY_START_S_TANGENT_LOCAL.y * cos) / tMag,
    };

    const p1 = {
      x: Math.min(rr.width - 28, p0.x - rr.width * 0.04),
      y: Math.max(p3.y + rr.height * 0.08, p0.y - rr.height * 0.24),
    };
    const handleLen = Math.min(125, Math.max(58, Math.hypot(p3.x - p0.x, p3.y - p0.y) * 0.32));
    // Place p2 behind p3 along -tWorld so takeoff enters 'S' smoothly with C1 tangent continuity
    const p2 = {
      x: p3.x - tWorld.x * handleLen,
      y: p3.y - tWorld.y * handleLen,
    };

    // Express stroke widths in local SVG units so rendered screen strokes stay delicate at all viewports
    const targetStrokePx = Math.max(2.0, Math.min(2.75, skyWidth * 0.0064));
    const geo: SkyGeometry = {
      w: rr.width,
      h: rr.height,
      takeoffPathD: sampleCubicPathD(p0, p1, p2, p3),
      tx,
      ty,
      scale,
      tiltDeg,
      tiltRad,
      strokeWidthLocal: targetStrokePx / scale,
      glowWidthLocal: (targetStrokePx * 2.55) / scale,
      coreWidthLocal: (targetStrokePx * 0.36) / scale,
      hopWidthLocal: Math.max(1.25, targetStrokePx * 0.56) / scale,
    };

    skyGeoRef.current = geo;
    setSkyGeo(geo);
    return geo;
  }, []);

  const resetSkyTrails = useCallback(() => {
    setStrokeReveal(takeoffTrailRef.current, 0);
    setStrokeReveal(hop1TrailRef.current, 0);
    setStrokeReveal(hop2TrailRef.current, 0);
    setStrokeReveal(exitTrailRef.current, 0);
    setStrokeReveal(sobatPathRef.current, 0);
    setStrokeReveal(sobatGlowRef.current, 0);
    setStrokeReveal(sobatCoreRef.current, 0);
    setStrokeReveal(tbarPathRef.current, 0);
    setStrokeReveal(tbarGlowRef.current, 0);
    setStrokeReveal(tbarCoreRef.current, 0);
    setStrokeReveal(bundaPathRef.current, 0);
    setStrokeReveal(bundaGlowRef.current, 0);
    setStrokeReveal(bundaCoreRef.current, 0);
    if (takeoffTrailRef.current) takeoffTrailRef.current.style.opacity = '1';
    if (hop1TrailRef.current) hop1TrailRef.current.style.opacity = '1';
    if (hop2TrailRef.current) hop2TrailRef.current.style.opacity = '1';
    if (exitTrailRef.current) exitTrailRef.current.style.opacity = '1';
    if (tempTrailsGroupRef.current) tempTrailsGroupRef.current.style.opacity = '1';
    if (skyGlowGroupRef.current) skyGlowGroupRef.current.style.opacity = '0.6';
    if (flightPlaneRef.current) flightPlaneRef.current.style.opacity = '0';
  }, []);

  const renderMachineAt = useCallback(
    (elapsedMs: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_MACHINE_MS, elapsedMs));
      const routeEl = routePathRef.current;
      const docEl = docTokenRef.current;
      const planeEl = flightPlaneRef.current;

      const travelRatio = Math.min(1, clamped / FLOW_TRAVEL_MS);
      const travelEased = easeInOutQuad(travelRatio);

      if (routeEl) {
        routeEl.style.strokeDashoffset = String((100 * (1 - travelEased)).toFixed(2));
      }

      if (docEl && routeEl) {
        const len = routeEl.getTotalLength();
        if (len > 0) {
          const pt = routeEl.getPointAtLength(len * travelEased);
          const docOpacity =
            clamped >= FLOW_TRAVEL_MS
              ? Math.max(0, 1 - (clamped - FLOW_TRAVEL_MS) / 240)
              : clamped < 120
                ? clamped / 120
                : 1;
          docEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
          docEl.style.opacity = docOpacity.toFixed(2);
        }
      }

      // Sequential node activation & completion
      let nextCompleted = 0;
      let nextActive = -1;
      if (clamped >= 0) {
        if (travelEased >= 0.01) nextActive = 0;
        if (travelEased >= 0.18) nextCompleted = 1;
        if (travelEased >= 0.31) nextActive = 1;
        if (travelEased >= 0.5) nextCompleted = 2;
        if (travelEased >= 0.64) nextActive = 2;
        if (travelEased >= 0.84) nextCompleted = 3;
        if (travelEased >= 0.985) {
          nextActive = 3;
          nextCompleted = 4;
        }
      }
      setActiveNodeIdx((prev) => (prev === nextActive ? prev : nextActive));
      setCompletedCount((prev) => (prev === nextCompleted ? prev : nextCompleted));

      // Before takeoff
      if (clamped < FLOW_TRAVEL_MS) {
        setPhase((prev) => (prev === 'travel' ? prev : 'travel'));
        resetSkyTrails();
        return;
      }
      if (clamped < FLOW_TRAVEL_MS + PUBLISH_HOLD_MS) {
        setPhase((prev) => (prev === 'hold' ? prev : 'hold'));
        resetSkyTrails();
        return;
      }

      const skyElapsed = clamped - (FLOW_TRAVEL_MS + PUBLISH_HOLD_MS);
      const isDone = skyElapsed >= PLANE_FLIGHT_MS;
      setPhase((prev) =>
        isDone ? (prev === 'done' ? prev : 'done') : prev === 'flight' ? prev : 'flight'
      );

      const geo = skyGeoRef.current ?? measureSkyGeometry();
      if (!geo) return;

      // Compute exact synchronized progress [0..1] for each segment
      const takeoffP = easeInOutQuad(clamp01(skyElapsed / SKY_TAKEOFF_END));
      const sobatP = easeWritingRhythm(
        clamp01((skyElapsed - SKY_TAKEOFF_END) / (SKY_SOBAT_END - SKY_TAKEOFF_END))
      );
      const hop1P = easeInOutQuad(
        clamp01((skyElapsed - SKY_SOBAT_END) / (SKY_HOP1_END - SKY_SOBAT_END))
      );
      const tbarP =
        0.75 * clamp01((skyElapsed - SKY_HOP1_END) / (SKY_TBAR_END - SKY_HOP1_END)) +
        0.25 *
          easeInOutQuad(clamp01((skyElapsed - SKY_HOP1_END) / (SKY_TBAR_END - SKY_HOP1_END)));
      const hop2P = easeInOutQuad(
        clamp01((skyElapsed - SKY_TBAR_END) / (SKY_HOP2_END - SKY_TBAR_END))
      );
      const bundaP = easeWritingRhythm(
        clamp01((skyElapsed - SKY_HOP2_END) / (SKY_BUNDA_END - SKY_HOP2_END))
      );
      const exitRaw = clamp01((skyElapsed - SKY_BUNDA_END) / (SKY_EXIT_END - SKY_BUNDA_END));
      const exitP = 1 - Math.pow(1 - exitRaw, 1.55);

      // Reveal permanent handwritten trails (stroke + subtle glow + warm cream core) in exact lockstep
      setStrokeReveal(sobatPathRef.current, sobatP);
      setStrokeReveal(sobatGlowRef.current, sobatP);
      setStrokeReveal(sobatCoreRef.current, sobatP);

      setStrokeReveal(tbarPathRef.current, tbarP);
      setStrokeReveal(tbarGlowRef.current, tbarP);
      setStrokeReveal(tbarCoreRef.current, tbarP);

      setStrokeReveal(bundaPathRef.current, bundaP);
      setStrokeReveal(bundaGlowRef.current, bundaP);
      setStrokeReveal(bundaCoreRef.current, bundaP);

      // Reveal temporary non-drawing flight paths
      setStrokeReveal(takeoffTrailRef.current, takeoffP);
      setStrokeReveal(hop1TrailRef.current, hop1P);
      setStrokeReveal(hop2TrailRef.current, hop2P);
      setStrokeReveal(exitTrailRef.current, exitP);

      // Fade each temporary non-lettering trail politely after its movement finishes
      if (takeoffTrailRef.current) {
        const takeoffFade =
          skyElapsed <= SKY_TAKEOFF_END
            ? 1
            : Math.max(0, 1 - (skyElapsed - SKY_TAKEOFF_END) / 1100);
        takeoffTrailRef.current.style.opacity = takeoffFade.toFixed(3);
      }
      if (hop1TrailRef.current) {
        const hop1Fade =
          skyElapsed <= SKY_HOP1_END
            ? 1
            : Math.max(0, 1 - (skyElapsed - SKY_HOP1_END) / 420);
        hop1TrailRef.current.style.opacity = hop1Fade.toFixed(3);
      }
      if (hop2TrailRef.current) {
        const hop2Fade =
          skyElapsed <= SKY_HOP2_END
            ? 1
            : Math.max(0, 1 - (skyElapsed - SKY_HOP2_END) / 420);
        hop2TrailRef.current.style.opacity = hop2Fade.toFixed(3);
      }
      if (exitTrailRef.current) {
        const exitFade = skyElapsed <= SKY_BUNDA_END ? 1 : Math.max(0, 1 - exitRaw / 0.88);
        exitTrailRef.current.style.opacity = exitFade.toFixed(3);
      }
      if (tempTrailsGroupRef.current) {
        tempTrailsGroupRef.current.style.opacity = isDone ? '0' : '1';
      }

      // Gently bloom the handwritten signature glow once the final letter finishes
      if (skyGlowGroupRef.current) {
        const glowOpacity = skyElapsed <= SKY_BUNDA_END ? 0.58 : 0.58 + exitRaw * 0.34;
        skyGlowGroupRef.current.style.opacity = glowOpacity.toFixed(3);
      }

      // Position & rotate paper plane strictly along the active path segment
      if (!planeEl) return;
      if (isDone) {
        planeEl.style.opacity = '0';
        return;
      }

      let worldPos: { x: number; y: number } | null = null;
      let worldAngleDeg = 0;
      let planeScale = 0.6;
      let planeOpacity = 1;

      const penScale = Math.max(0.48, Math.min(0.68, geo.scale * 0.92));

      if (skyElapsed < SKY_TAKEOFF_END) {
        const pose = samplePathPose(takeoffTrailRef.current, takeoffP);
        if (pose) {
          worldPos = { x: pose.x, y: pose.y };
          worldAngleDeg = pose.angleDeg;
          planeScale = 0.9 - (0.9 - penScale) * takeoffP;
          planeOpacity = takeoffP < 0.08 ? takeoffP / 0.08 : 1;
        }
      } else if (skyElapsed < SKY_SOBAT_END) {
        const pose = samplePathPose(sobatPathRef.current, sobatP);
        if (pose) {
          worldPos = localToWorld(pose, geo.tx, geo.ty, geo.scale, geo.tiltRad);
          worldAngleDeg = pose.angleDeg + geo.tiltDeg;
          planeScale = penScale;
        }
      } else if (skyElapsed < SKY_HOP1_END) {
        const pose = samplePathPose(hop1TrailRef.current, hop1P);
        if (pose) {
          worldPos = localToWorld(pose, geo.tx, geo.ty, geo.scale, geo.tiltRad);
          worldAngleDeg = pose.angleDeg + geo.tiltDeg;
          // Subtle hop lift feel (tiny scale bump & softer opacity while pen is lifted)
          planeScale = penScale * (1 + Math.sin(hop1P * Math.PI) * 0.14);
          planeOpacity = 0.8 + (1 - Math.sin(hop1P * Math.PI)) * 0.2;
        }
      } else if (skyElapsed < SKY_TBAR_END) {
        const pose = samplePathPose(tbarPathRef.current, tbarP);
        if (pose) {
          worldPos = localToWorld(pose, geo.tx, geo.ty, geo.scale, geo.tiltRad);
          worldAngleDeg = pose.angleDeg + geo.tiltDeg;
          planeScale = penScale;
        }
      } else if (skyElapsed < SKY_HOP2_END) {
        const pose = samplePathPose(hop2TrailRef.current, hop2P);
        if (pose) {
          worldPos = localToWorld(pose, geo.tx, geo.ty, geo.scale, geo.tiltRad);
          worldAngleDeg = pose.angleDeg + geo.tiltDeg;
          planeScale = penScale * (1 + Math.sin(hop2P * Math.PI) * 0.14);
          planeOpacity = 0.8 + (1 - Math.sin(hop2P * Math.PI)) * 0.2;
        }
      } else if (skyElapsed < SKY_BUNDA_END) {
        const pose = samplePathPose(bundaPathRef.current, bundaP);
        if (pose) {
          worldPos = localToWorld(pose, geo.tx, geo.ty, geo.scale, geo.tiltRad);
          worldAngleDeg = pose.angleDeg + geo.tiltDeg;
          planeScale = penScale;
        }
      } else {
        const pose = samplePathPose(exitTrailRef.current, exitP);
        if (pose) {
          worldPos = localToWorld(pose, geo.tx, geo.ty, geo.scale, geo.tiltRad);
          worldAngleDeg = pose.angleDeg + geo.tiltDeg;
          planeScale = penScale * (1 + exitRaw * 0.2);
          planeOpacity = exitRaw < 0.25 ? 1 : Math.max(0, 1 - (exitRaw - 0.25) / 0.72);
        }
      }

      if (worldPos) {
        planeEl.setAttribute(
          'transform',
          `translate(${worldPos.x.toFixed(2)}, ${worldPos.y.toFixed(2)}) rotate(${worldAngleDeg.toFixed(1)}) scale(${planeScale.toFixed(3)})`
        );
        planeEl.style.opacity = planeOpacity.toFixed(3);
      }
    },
    [measureSkyGeometry, resetSkyTrails]
  );

  // Trigger clean run when entering the slide or clicking Replay
  useEffect(() => {
    if (!isActive) {
      elapsedRef.current = 0;
      setIsPaused(false);
      setSelectedStageIdx(null);
      setPhase('idle');
      setActiveNodeIdx(-1);
      setCompletedCount(0);
      if (routePathRef.current) routePathRef.current.style.strokeDashoffset = '100';
      if (docTokenRef.current) docTokenRef.current.style.opacity = '0';
      resetSkyTrails();
      return;
    }

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    // Wait one frame for slide layout to settle before measuring headline, workflow, & Publish circle
    const measureId = requestAnimationFrame(() => {
      measureSkyGeometry();
      if (mq?.matches) {
        elapsedRef.current = TOTAL_MACHINE_MS;
        requestAnimationFrame(() => renderMachineAt(TOTAL_MACHINE_MS));
      }
    });

    if (mq?.matches) {
      return () => cancelAnimationFrame(measureId);
    }

    const currentRun = ++runKeyRef.current;
    elapsedRef.current = 0;
    setIsPaused(false);
    setPhase('travel');
    resetSkyTrails();

    let rafId: number | null = null;
    let lastNow: number | null = null;
    let startDelayMs = 340;

    const tick = (now: number) => {
      if (runKeyRef.current !== currentRun) return;
      if (lastNow === null) lastNow = now;
      const dt = Math.min(64, Math.max(0, now - lastNow));
      lastNow = now;

      if (!pausedRef.current) {
        if (startDelayMs > 0) {
          startDelayMs = Math.max(0, startDelayMs - dt);
        } else {
          elapsedRef.current = Math.min(TOTAL_MACHINE_MS, elapsedRef.current + dt);
          renderMachineAt(elapsedRef.current);
        }
      }

      if (elapsedRef.current < TOTAL_MACHINE_MS) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    const onResize = () => {
      const geo = measureSkyGeometry();
      if (geo) {
        requestAnimationFrame(() => renderMachineAt(elapsedRef.current));
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(measureId);
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [isActive, visitEpoch, runKey, measureSkyGeometry, renderMachineAt, resetSkyTrails]);

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    elapsedRef.current = 0;
    setIsPaused(false);
    setPhase('travel');
    setActiveNodeIdx(-1);
    setCompletedCount(0);
    if (routePathRef.current) routePathRef.current.style.strokeDashoffset = '100';
    if (docTokenRef.current) docTokenRef.current.style.opacity = '0';
    resetSkyTrails();
    setRunKey((k) => k + 1);
  };

  const handleTogglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (phase === 'done') {
      handleReplay(e);
      return;
    }
    setIsPaused((prev) => !prev);
  };

  const planeDetached = phase === 'flight' || phase === 'done';
  const activeStageDetail =
    selectedStageIdx !== null ? EDITORIAL_MACHINE_STAGES[selectedStageIdx] : null;
  const wordGroupTransform = skyGeo
    ? `translate(${skyGeo.tx.toFixed(2)}, ${skyGeo.ty.toFixed(2)}) rotate(${skyGeo.tiltDeg}) scale(${skyGeo.scale.toFixed(4)})`
    : undefined;

  const neonGlowCenter = useMemo(() => {
    if (!skyGeo || skyGeo.w <= 0 || skyGeo.h <= 0) {
      return { xPct: '74%', yPct: '29%' };
    }
    const center = localToWorld(
      { x: SKY_WORD_LOCAL_CENTER_X, y: SKY_WORD_LOCAL_CENTER_Y },
      skyGeo.tx,
      skyGeo.ty,
      skyGeo.scale,
      skyGeo.tiltRad
    );
    return {
      xPct: `${Math.max(40, Math.min(92, (center.x / skyGeo.w) * 100)).toFixed(1)}%`,
      yPct: `${Math.max(14, Math.min(48, (center.y / skyGeo.h) * 100)).toFixed(1)}%`,
    };
  }, [skyGeo]);

  return (
    <div
      ref={rootRef}
      className={`sb-s11-machine is-phase-${phase} ${planeDetached ? 'is-plane-launched' : ''}`}
      style={
        {
          '--s11-neon-x': neonGlowCenter.xPct,
          '--s11-neon-y': neonGlowCenter.yPct,
        } as React.CSSProperties
      }
    >
      {/* Pure CSS Midnight Blue atmospheric glow layers (no images, no particles) */}
      <div className="sb-s11-bg-base" aria-hidden="true" />
      <div className="sb-s11-bg-neon-glow" aria-hidden="true" />
      <div className="sb-s11-bg-publish-glow" aria-hidden="true" />

      {/* Subtle asymmetric ambient starfield strictly behind slide content (32 stars + 2 neon completion sparkles) */}
      <div className="sb-s11-starfield" aria-hidden="true">
        {S11_AMBIENT_STARS.map((star, idx) => {
          const style = {
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            color: star.color,
            '--s-min': star.minOp,
            '--s-max': star.maxOp,
            '--s-dur': `${star.dur}s`,
            '--s-delay': `${star.delay}s`,
          } as React.CSSProperties;

          if (star.kind === 'sparkle') {
            return (
              <svg
                key={idx}
                viewBox="0 0 12 12"
                className={`sb-s11-star is-sparkle ${star.glow ? 'is-glow' : ''} ${star.pulseScale ? 'is-scale' : ''}`}
                style={style}
              >
                <path
                  fill="currentColor"
                  d="M6 0.4C6.35 3.65 8.35 5.65 11.6 6C8.35 6.35 6.35 8.35 6 11.6C5.65 8.35 3.65 6.35 0.4 6C3.65 5.65 5.65 3.65 6 0.4Z"
                />
              </svg>
            );
          }

          return (
            <span
              key={idx}
              className={`sb-s11-star is-dot ${star.glow ? 'is-glow' : ''} ${star.pulseScale ? 'is-scale' : ''}`}
              style={style}
            />
          );
        })}

        {/* 2 soft signature sparkles revealed gently once neon handwriting finishes */}
        <svg
          viewBox="0 0 12 12"
          className="sb-s11-neon-sparkle is-a"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M6 0.4C6.35 3.65 8.35 5.65 11.6 6C8.35 6.35 6.35 8.35 6 11.6C5.65 8.35 3.65 6.35 0.4 6C3.65 5.65 5.65 3.65 6 0.4Z"
          />
        </svg>
        <svg
          viewBox="0 0 12 12"
          className="sb-s11-neon-sparkle is-b"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M6 0.4C6.35 3.65 8.35 5.65 11.6 6C8.35 6.35 6.35 8.35 6 11.6C5.65 8.35 3.65 6.35 0.4 6C3.65 5.65 5.65 3.65 6 0.4Z"
          />
        </svg>
      </div>

      <div className="section-head">
        <div ref={headlineBlockRef}>
          <h2>
            A Fresh Article
            <br />
            Every Morning
          </h2>
          <div className="subline">Dari rencana topik hingga tayang tiap pagi pukul 08.00 WIB.</div>
        </div>
      </div>

      {/* Measured Full-Slide Skywriting SVG Overlay (100% contained inside slide bounds) */}
      <svg
        className="sb-s11-flight-svg"
        viewBox={skyGeo ? `0 0 ${skyGeo.w} ${skyGeo.h}` : '0 0 1280 720'}
        aria-hidden="true"
      >
        {skyGeo && (
          <>
            <defs>
              <filter
                id="sb-s11-sky-glow"
                x="-25%"
                y="-80%"
                width="150%"
                height="260%"
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur stdDeviation="2.35" />
              </filter>
            </defs>

            {/* Temporary non-lettering flight trails (fade out gracefully after writing completes) */}
            <g ref={tempTrailsGroupRef} className="sb-s11-temp-trails">
              <path
                ref={takeoffTrailRef}
                d={skyGeo.takeoffPathD}
                className="sb-s11-flight-trail"
              />
              <g transform={wordGroupTransform}>
                <path
                  ref={hop1TrailRef}
                  d={SKY_HOP1_D}
                  className="sb-s11-hop-trail"
                  strokeWidth={skyGeo.hopWidthLocal}
                />
                <path
                  ref={hop2TrailRef}
                  d={SKY_HOP2_D}
                  className="sb-s11-hop-trail"
                  strokeWidth={skyGeo.hopWidthLocal}
                />
                <path
                  ref={exitTrailRef}
                  d={SKY_EXIT_D}
                  className="sb-s11-hop-trail"
                  strokeWidth={skyGeo.hopWidthLocal}
                />
              </g>
            </g>

            {/* Handwritten "SobatBunda" centerline signature revealed in sync with plane */}
            <g transform={wordGroupTransform} className="sb-s11-skywriting">
              {/* Subtle pastel pink sky glow */}
              <g
                ref={skyGlowGroupRef}
                className="sb-s11-sky-glow-layer"
                filter="url(#sb-s11-sky-glow)"
                style={{ opacity: 0.6 }}
              >
                <path
                  ref={sobatGlowRef}
                  d={SKY_STROKE_SOBAT_D}
                  className="sb-s11-sky-glow-stroke"
                  strokeWidth={skyGeo.glowWidthLocal}
                />
                <path
                  ref={tbarGlowRef}
                  d={SKY_STROKE_TBAR_D}
                  className="sb-s11-sky-glow-stroke"
                  strokeWidth={skyGeo.glowWidthLocal}
                />
                <path
                  ref={bundaGlowRef}
                  d={SKY_STROKE_BUNDA_D}
                  className="sb-s11-sky-glow-stroke"
                  strokeWidth={skyGeo.glowWidthLocal}
                />
              </g>

              {/* Main soft pastel pink cursive flight trail */}
              <path
                ref={sobatPathRef}
                d={SKY_STROKE_SOBAT_D}
                className="sb-s11-sky-stroke"
                strokeWidth={skyGeo.strokeWidthLocal}
              />
              <path
                ref={tbarPathRef}
                d={SKY_STROKE_TBAR_D}
                className="sb-s11-sky-stroke"
                strokeWidth={skyGeo.strokeWidthLocal}
              />
              <path
                ref={bundaPathRef}
                d={SKY_STROKE_BUNDA_D}
                className="sb-s11-sky-stroke"
                strokeWidth={skyGeo.strokeWidthLocal}
              />

              {/* Delicate warm cream inner ink sheen */}
              <path
                ref={sobatCoreRef}
                d={SKY_STROKE_SOBAT_D}
                className="sb-s11-sky-core"
                strokeWidth={skyGeo.coreWidthLocal}
              />
              <path
                ref={tbarCoreRef}
                d={SKY_STROKE_TBAR_D}
                className="sb-s11-sky-core"
                strokeWidth={skyGeo.coreWidthLocal}
              />
              <path
                ref={bundaCoreRef}
                d={SKY_STROKE_BUNDA_D}
                className="sb-s11-sky-core"
                strokeWidth={skyGeo.coreWidthLocal}
              />
            </g>
          </>
        )}

        <g
          ref={flightPlaneRef}
          className="sb-s11-flying-plane"
          style={{ opacity: 0 }}
        >
          {/* Paper plane centered facing +X so atan2 tangent rotation aligns nose along every letter stroke */}
          <path
            d="M -16 -9 L 18 0 L -16 9 L -9 0 Z"
            fill="#FCC4C4"
            stroke="#052C65"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M -9 0 L 18 0 L -12 4.5 Z"
            fill="#FFF7E8"
            opacity="0.92"
          />
        </g>
      </svg>

      <div className="flowpath" ref={flowRef}>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <path className="route-line" d={EDITORIAL_ROUTE_D} />
          <path
            ref={routePathRef}
            className="route-active"
            pathLength={100}
            d={EDITORIAL_ROUTE_D}
          />
          {/* Traveling Article Document Token */}
          <g ref={docTokenRef} className="sb-s11-doc-token" style={{ opacity: 0 }}>
            <rect
              x="-13"
              y="-17"
              width="26"
              height="34"
              rx="4"
              fill="#FFF7E8"
              stroke="#052C65"
              strokeWidth="2"
            />
            <rect x="-8" y="-11" width="16" height="4" rx="2" fill="#FCC4C4" />
            <line x1="-8" y1="-2" x2="8" y2="-2" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
            <line x1="-8" y1="4" x2="6" y2="4" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
            <line x1="-8" y1="10" x2="3" y2="10" stroke="#052C65" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>

        <div className="flow-nodes" role="list" aria-label="Tahapan alur editorial harian">
          {EDITORIAL_MACHINE_STAGES.map((stage, idx) => {
            const isCompleted = idx < completedCount;
            const isCurrent = idx === activeNodeIdx;
            const isPublish = stage.icon === 'publish';
            const isSelected = selectedStageIdx === idx;

            return (
              <div
                key={stage.step}
                role="listitem"
                className={`node ${isCurrent ? 'is-stage-active' : ''} ${
                  isCompleted ? 'is-stage-done' : ''
                } ${isPublish && (phase === 'hold' || planeDetached) ? 'is-publish-lit' : ''} ${
                  isSelected ? 'is-detail-open' : ''
                }`}
                style={{ '--i': idx } as React.CSSProperties}
              >
                <button
                  type="button"
                  data-interactive="true"
                  className="roundnode-btn"
                  aria-pressed={isSelected}
                  aria-label={`${stage.step} ${stage.label}: ${stage.detail}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStageIdx((prev) => (prev === idx ? null : idx));
                  }}
                >
                  <div
                    ref={isPublish ? publishCircleRef : undefined}
                    className={`roundnode ${isPublish ? 'is-publish-node' : 'is-editorial-node'}`}
                  >
                    <StageIconSvg kind={stage.icon} />
                    {isCompleted && (
                      <span className="sb-s11-check" aria-hidden="true">
                        <svg viewBox="0 0 12 12" fill="none">
                          <path
                            d="M2.5 6.2L5 8.7L9.5 3.6"
                            stroke="#082B59"
                            strokeWidth="2.35"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    )}
                  </div>
                </button>
                <span className="sb-s11-step">{stage.step}</span>
                <span className="sb-s11-label">{stage.label}</span>
              </div>
            );
          })}
        </div>

        {activeStageDetail && (
          <div className="sb-s11-detail-strip" data-interactive="true" onClick={(e) => e.stopPropagation()}>
            <strong>{activeStageDetail.step} — {activeStageDetail.label}:</strong>{' '}
            <span>{activeStageDetail.detail}</span>
          </div>
        )}
      </div>

      <div className="run-controls" data-interactive="true">
        <button type="button" className="run" onClick={handleReplay}>
          Ulangi alur ↻
        </button>
        {phase !== 'done' && (
          <button
            type="button"
            className="sb-s11-pause-btn"
            aria-pressed={isPaused}
            onClick={handleTogglePause}
          >
            {isPaused ? 'Lanjutkan' : 'Jeda'}
          </button>
        )}
        <span className="sb-s11-note">
          Demonstrasi alur kerja · Kurasi tim &amp; asistensi editorial
        </span>
      </div>

      <div className="schedule" aria-label="Jadwal terbit harian 08.00 WIB">
        <strong>08.00 WIB</strong>
        <span>Daily publishing schedule</span>
      </div>
    </div>
  );
};

/**
 * SLIDE 12 — Blog Content Showcase (Live Published Articles on Pink Salmon)
 */
export const Slide12BlogShowcase: React.FC<SlideRenderProps> = ({
  onOpenLightbox,
  liveArticles,
  isActive,
  visitEpoch,
}) => {
  const articles = useMemo(() => getVerifiedArticlePortfolio(liveArticles), [liveArticles]);
  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );
  const [catFilter, setCatFilter] = useState<string>('Semua');

  const filtered = useMemo(() => {
    if (catFilter === 'Semua') return articles;
    return articles.filter((a) => a.category === catFilter);
  }, [articles, catFilter]);

  const [selectedSlug, setSelectedSlug] = useState<string>(articles[0]?.slug || '');
  const spotlight: Article =
    filtered.find((a) => a.slug === selectedSlug) || filtered[0] || articles[0];
  const animatedCount = useCountUp(articles.length, isActive, visitEpoch, 900);

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/20 pb-3.5">
        <div>
          <div className="kicker text-[#6B1F2B]">03C / Published editorial archive</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Published Stories to Read</h2>
        </div>
        <div className="text-right">
          <strong className="portfolio-display text-3xl sm:text-5xl font-bold text-[#052C65] portfolio-tabular">
            {Math.round(animatedCount)}
          </strong>
          <span className="block text-[11px] font-bold text-[#6B1F2B]">
            Artikel Terbit Aktif di Sistem
          </span>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`sb-quiet-action ${catFilter === cat ? 'filled-wine' : ''}`}
          >
            {cat === 'Produk Teman Mama' ? 'Produk' : cat}
          </button>
        ))}
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Headline List */}
        <div className="lg:col-span-6 divide-y divide-[#6B1F2B]/15 border-t border-b border-[#6B1F2B]/20 overflow-y-auto pf-scroll-subtle pr-1">
          {filtered.map((art, i) => {
            const active = art.slug === spotlight?.slug;
            return (
              <button
                key={art.slug}
                type="button"
                onClick={() => setSelectedSlug(art.slug)}
                className={`w-full text-left py-2.5 px-3 flex items-baseline gap-3 transition-colors ${
                  active ? 'bg-[#052C65] text-[#FFF7E8]' : 'hover:bg-[#FFF7E8]/60 text-[#6B1F2B]'
                }`}
              >
                <span
                  className={`portfolio-tabular text-xs font-bold shrink-0 ${
                    active ? 'text-[#FCC4C4]' : 'text-[#052C65]'
                  }`}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="portfolio-display text-sm sm:text-base font-bold truncate">
                    {art.title}
                  </p>
                  <p className={`text-[11px] truncate ${active ? 'text-white/75' : 'text-[#2B1B1B]/65'}`}>
                    {art.category} · {art.publishedDate}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Spotlight Featured Article */}
        {spotlight && (
          <div className="lg:col-span-6 bg-[#FFF7E8] p-5 border-t-2 border-[#052C65] flex flex-col justify-between gap-3 overflow-y-auto pf-scroll-subtle">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#6B1F2B]">
                <span>
                  {spotlight.category} · {spotlight.publishedDate}
                </span>
                <EvidenceStatusText tier="verified" />
              </div>

              <div className="aspect-[16/9] max-h-[175px] overflow-hidden bg-[#BCE4F4]/30">
                <ResilientArticleImage
                  coverImage={spotlight.coverImage}
                  category={spotlight.category}
                  slug={spotlight.slug}
                  alt={spotlight.coverImageAlt || spotlight.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <h3 className="portfolio-display text-xl font-bold text-[#052C65] leading-snug">
                {spotlight.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#2B1B1B]/82 line-clamp-3 leading-relaxed">
                {spotlight.excerpt}
              </p>
            </div>

            <div className="border-t border-[#6B1F2B]/15 pt-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[#052C65] truncate">/artikel/{spotlight.slug}</span>
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    title: spotlight.title,
                    subtitle: `${spotlight.category} · ${spotlight.publishedDate} · /artikel/${spotlight.slug}`,
                    tier: 'verified',
                    image: resolveArticleCoverImage(spotlight.coverImage, spotlight.category, spotlight.slug),
                    bodyParagraphs: [
                      spotlight.excerpt,
                      spotlight.highlightedTip ? `Tips Inti Artikel: "${spotlight.highlightedTip}"` : '',
                      `Tautan Internal SKU: ${
                        spotlight.relatedProductSlugs?.join(', ') ||
                        'Terhubung lewat rekomendasi kontekstual katalog'
                      }`,
                    ].filter(Boolean),
                    metaPairs: [
                      { label: 'SEO Title', value: spotlight.seoTitle || spotlight.title },
                      { label: 'Slug Kanonikal', value: `/artikel/${spotlight.slug}` },
                      { label: 'Status', value: `${spotlight.status} (${spotlight.source})` },
                    ],
                  })
                }
                className="sb-quiet-action filled-wine"
              >
                Pratinjau Artikel ↗
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * SLIDE 13 — Technical SEO Audit (Baby Blue)
 */
export const Slide13TechnicalSeoAudit: React.FC<SlideRenderProps> = ({
  onOpenLightbox,
  liveArticles,
}) => {
  const articleCount = getVerifiedArticlePortfolio(liveArticles).length;
  const auditRows = [
    { item: 'Struktur URL Kanonikal Bersih', impl: '/artikel/[slug], /product/[slug], URL katalog rapi', ok: true },
    { item: 'Halaman Siap Dirayapi Mesin Pencari', impl: 'HTML utuh dan metadata OpenGraph di setiap artikel & produk', ok: true },
    {
      item: 'Dynamic XML Sitemap & Isolasi Portofolio',
      impl: `Peta situs menghimpun 14 halaman + 12 produk + ${articleCount} artikel (kecuali /portfolio)`,
      ok: true,
    },
    { item: 'Schema.org JSON-LD Terstruktur', impl: 'Organization, WebSite, Product, dan BlogPosting aktif', ok: true },
    { item: 'Internal Link Registry Terverifikasi', impl: 'Katalog SKU & artikel terhubung tanpa broken link', ok: true },
    { item: 'Kesiapan Metadata & Canonical SEO', impl: 'Title, meta description, dan canonical URL konsisten per halaman', ok: true },
    { item: 'Evaluasi Indeksasi & Trafik Organik', impl: 'Agenda pemantauan pasca-peluncuran (belum ada laporan ekspor)', ok: false },
  ];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#052C65]/20 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">03D / Search readiness audit</div>
          <h2 className="sb-stage-title text-[#052C65]">Six built. One awaiting proof.</h2>
          <p className="sb-stage-sub text-[#052C65]">
            Enam pilar teknis telah berjalan di produksi, sedangkan evaluasi performa pencarian organik dilakukan pasca-peluncuran.
          </p>
        </div>
        <div className="text-right">
          <strong className="portfolio-display text-4xl sm:text-6xl font-bold text-[#6B1F2B] portfolio-tabular">
            85.7%
          </strong>
          <span className="block text-[11px] font-bold text-[#052C65]">6 dari 7 Pilar Aktif</span>
        </div>
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-4">
        <div className="overflow-y-auto pf-scroll-subtle border-t border-b border-[#052C65]/20 flex-1 min-h-0">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#052C65]/20 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
                <th className="py-2.5 px-3">Kriteria Technical SEO</th>
                <th className="py-2.5 px-3">Implementasi Nyata di SobatBunda</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#052C65]/12">
              {auditRows.map((row) => (
                <tr key={row.item}>
                  <td className="py-2.5 px-3 font-bold text-[#052C65]">{row.item}</td>
                  <td className="py-2.5 px-3 text-xs text-[#2B1B1B]/85">{row.impl}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-bold text-xs">
                    {row.ok ? (
                      <span className="inline-flex items-center gap-1 text-[#2D6E26]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#6B1F2B]">
                        <Clock className="w-3.5 h-3.5" /> Menunggu Upload
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#052C65] flex items-center gap-1.5">
            <ArrowRight className="w-4 h-4 text-[#6B1F2B]" />
            /portfolio terisolasi dengan noindex, nofollow serta dikecualikan dari sitemap publik.
          </span>
          <button
            type="button"
            onClick={() =>
              onOpenLightbox({
                title: 'Checklist Evaluasi SEO Pasca-Rilis',
                subtitle: 'Parameter Organik yang Dipantau Setelah Peluncuran',
                tier: 'pending',
                bodyParagraphs: [
                  '1. Pembacaan sitemap.xml oleh mesin pencari.',
                  '2. Jumlah URL katalog dan artikel yang terindeks.',
                  '3. Klik dan impresi organik aktual pada kata kunci target.',
                ],
              })
            }
            className="sb-quiet-action filled-navy"
          >
            Checklist Evaluasi SEO ↗
          </button>
        </div>
      </div>
    </div>
  );
};
