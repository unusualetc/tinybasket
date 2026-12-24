import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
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
    title: 'GA4 Hooks & GSC Tag',
    tech: 'Pelacakan Konversi & Verifikasi',
    coords: { x: 420, y: 158 },
    equivalent: 'Lapisan telemetri konversi & verifikasi kepemilikan domain',
    proof:
      'Pengukuran event konversi sudah terpasang di web; tangkapan layar ekspor properti GA4 & GSC tetap berstatus Menunggu Bukti Tim.',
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
const FLOW_TRAVEL_MS = 4500;
const PUBLISH_HOLD_MS = 450;
const PLANE_FLIGHT_MS = 2550;
const TOTAL_MACHINE_MS = FLOW_TRAVEL_MS + PUBLISH_HOLD_MS + PLANE_FLIGHT_MS;

function evalCubicBezier(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number }
) {
  const u = 1 - t;
  const x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
  const y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
  const dx =
    3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const dy =
    3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  return { x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI };
}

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

const StageIconSvg: React.FC<{ kind: EditorialMachineStage['icon'] }> = ({ kind }) => {
  if (kind === 'brief') {
    return (
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 2h8l4 4v16H6z M14 2v5h5 M9 12h6 M9 16h4" />
      </svg>
    );
  }
  if (kind === 'draft') {
    // Editorial writing document & pen icon (replacing generic sparkle)
    return (
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
        <path d="M18.4 3.6a2.1 2.1 0 0 1 3 3L12.5 15.5l-4 1 1-4Z" />
        <path d="M8 9h3" />
      </svg>
    );
  }
  if (kind === 'qc') {
    return (
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z M8 12l3 3 5-6" />
      </svg>
    );
  }
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 12l18-9-7 18-3-8z M11 13L21 3" />
    </svg>
  );
};

interface FlightGeometry {
  w: number;
  h: number;
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  p3: { x: number; y: number };
  pathD: string;
}

export const Slide11BlogStrategy: React.FC<SlideRenderProps> = ({
  isActive = false,
  visitEpoch = 0,
}) => {
  const [selectedStageIdx, setSelectedStageIdx] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [phase, setPhase] = useState<'idle' | 'travel' | 'hold' | 'flight' | 'done'>('idle');
  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(-1);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [flightGeo, setFlightGeo] = useState<FlightGeometry | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const publishCircleRef = useRef<HTMLDivElement | null>(null);
  const beaconRef = useRef<HTMLSpanElement | null>(null);
  const routePathRef = useRef<SVGPathElement | null>(null);
  const docTokenRef = useRef<SVGGElement | null>(null);
  const flightTrailRef = useRef<SVGPathElement | null>(null);
  const flightPlaneRef = useRef<SVGGElement | null>(null);

  const elapsedRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const runKeyRef = useRef<number>(0);
  const flightGeoRef = useRef<FlightGeometry | null>(null);
  const [runKey, setRunKey] = useState<number>(0);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const measureFlightGeometry = useCallback((): FlightGeometry | null => {
    const root = rootRef.current;
    const pub = publishCircleRef.current;
    const beacon = beaconRef.current;
    if (!root || !pub || !beacon) return null;

    const rr = root.getBoundingClientRect();
    const pr = pub.getBoundingClientRect();
    const br = beacon.getBoundingClientRect();
    if (rr.width < 100 || rr.height < 100) return null;

    const p0 = {
      x: pr.left - rr.left + pr.width / 2,
      y: pr.top - rr.top + pr.height / 2,
    };
    const p3 = {
      x: br.left - rr.left + br.width / 2,
      y: br.top - rr.top + br.height / 2,
    };

    // Launch gracefully upward-right through open negative space, curving smoothly down to the 08.00 WIB beacon
    const safeTop = Math.max(rr.height * 0.14, 72);
    const safeRight = rr.width - Math.max(rr.width * 0.04, 32);
    const peakY = Math.max(safeTop, Math.min(p0.y - rr.height * 0.34, rr.height * 0.24));
    const p1 = {
      x: Math.min(safeRight - 24, p0.x + rr.width * 0.085),
      y: peakY,
    };
    const p2 = {
      x: Math.min(safeRight, Math.max(p0.x + rr.width * 0.07, p3.x + rr.width * 0.09)),
      y: Math.min(p3.y - rr.height * 0.12, p0.y - rr.height * 0.16),
    };

    const geo: FlightGeometry = {
      w: rr.width,
      h: rr.height,
      p0,
      p1,
      p2,
      p3,
      pathD: sampleCubicPathD(p0, p1, p2, p3),
    };
    flightGeoRef.current = geo;
    setFlightGeo(geo);
    return geo;
  }, []);

  const renderMachineAt = useCallback((elapsedMs: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_MACHINE_MS, elapsedMs));
    const routeEl = routePathRef.current;
    const docEl = docTokenRef.current;
    const trailEl = flightTrailRef.current;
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
            ? Math.max(0, 1 - (clamped - FLOW_TRAVEL_MS) / 260)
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

    // Phase state + paper plane flight
    if (clamped < FLOW_TRAVEL_MS) {
      setPhase((prev) => (prev === 'travel' ? prev : 'travel'));
      if (trailEl) trailEl.style.strokeDashoffset = '100';
      if (planeEl) planeEl.style.opacity = '0';
    } else if (clamped < FLOW_TRAVEL_MS + PUBLISH_HOLD_MS) {
      setPhase((prev) => (prev === 'hold' ? prev : 'hold'));
      if (trailEl) trailEl.style.strokeDashoffset = '100';
      if (planeEl) planeEl.style.opacity = '0';
    } else {
      const flightElapsed = clamped - (FLOW_TRAVEL_MS + PUBLISH_HOLD_MS);
      const flightRatio = Math.min(1, flightElapsed / PLANE_FLIGHT_MS);
      const flightEased = easeInOutQuad(flightRatio);
      setPhase((prev) =>
        flightRatio >= 1 ? (prev === 'done' ? prev : 'done') : prev === 'flight' ? prev : 'flight'
      );

      const geo = flightGeoRef.current ?? measureFlightGeometry();
      if (geo && planeEl && trailEl) {
        const pt = evalCubicBezier(flightEased, geo.p0, geo.p1, geo.p2, geo.p3);
        const settleAngle = flightRatio >= 1 ? -14 : pt.angleDeg;
        const scale = flightRatio < 0.12 ? 0.78 + (flightRatio / 0.12) * 0.28 : 1.06 - flightRatio * 0.08;
        trailEl.style.strokeDashoffset = String((100 * (1 - flightEased)).toFixed(2));
        planeEl.setAttribute(
          'transform',
          `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${settleAngle.toFixed(1)}) scale(${scale.toFixed(2)})`
        );
        planeEl.style.opacity = '1';
      }
    }
  }, [measureFlightGeometry]);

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
      if (flightTrailRef.current) flightTrailRef.current.style.strokeDashoffset = '100';
      if (flightPlaneRef.current) flightPlaneRef.current.style.opacity = '0';
      return;
    }

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    // Wait one frame for slide layout to settle before measuring Publish circle & 08.00 WIB beacon
    const measureId = requestAnimationFrame(() => {
      measureFlightGeometry();
      if (mq?.matches) {
        elapsedRef.current = TOTAL_MACHINE_MS;
        renderMachineAt(TOTAL_MACHINE_MS);
      }
    });

    if (mq?.matches) {
      return () => cancelAnimationFrame(measureId);
    }

    const currentRun = ++runKeyRef.current;
    elapsedRef.current = 0;
    setIsPaused(false);
    setPhase('travel');

    let rafId: number | null = null;
    let lastNow: number | null = null;
    let startDelayMs = 360;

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
      const geo = measureFlightGeometry();
      if (geo && elapsedRef.current >= FLOW_TRAVEL_MS + PUBLISH_HOLD_MS) {
        renderMachineAt(elapsedRef.current);
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(measureId);
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [isActive, visitEpoch, runKey, measureFlightGeometry, renderMachineAt]);

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    elapsedRef.current = 0;
    setIsPaused(false);
    setPhase('travel');
    setActiveNodeIdx(-1);
    setCompletedCount(0);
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
  const scheduleLit = phase === 'done';
  const activeStageDetail =
    selectedStageIdx !== null ? EDITORIAL_MACHINE_STAGES[selectedStageIdx] : null;

  return (
    <div
      ref={rootRef}
      className={`sb-s11-machine is-phase-${phase} ${planeDetached ? 'is-plane-launched' : ''} ${
        scheduleLit ? 'is-schedule-lit' : ''
      }`}
    >
      <div className="section-head">
        <div>
          <h2>
            A Fresh Article
            <br />
            Every Morning
          </h2>
          <div className="subline">Dari rencana topik hingga tayang tiap pagi pukul 08.00 WIB.</div>
        </div>
      </div>

      {/* Measured Full-Slide Paper Plane Flight Overlay (100% contained inside slide bounds) */}
      <svg
        className="sb-s11-flight-svg"
        viewBox={flightGeo ? `0 0 ${flightGeo.w} ${flightGeo.h}` : '0 0 1280 720'}
        aria-hidden="true"
      >
        {flightGeo && (
          <>
            <defs>
              <mask id="sb-s11-trail-mask" maskUnits="userSpaceOnUse">
                <path
                  ref={flightTrailRef}
                  d={flightGeo.pathD}
                  pathLength={100}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="100"
                  strokeDashoffset="100"
                />
              </mask>
            </defs>
            <path
              d={flightGeo.pathD}
              className="sb-s11-flight-trail"
              mask="url(#sb-s11-trail-mask)"
            />
          </>
        )}
        <g
          ref={flightPlaneRef}
          className="sb-s11-flying-plane"
          style={{ opacity: 0 }}
        >
          {/* Paper plane centered facing +X so atan2 tangent rotation aligns nose perfectly */}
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

      <div className="flowpath">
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
                    className={`roundnode ${isPublish && planeDetached ? 'is-plane-away' : ''}`}
                  >
                    <StageIconSvg kind={stage.icon} />
                    {isCompleted && !isPublish && (
                      <span className="sb-s11-check" aria-hidden="true">
                        <svg viewBox="0 0 12 12" fill="none">
                          <path
                            d="M2.5 6.2L5 8.7L9.5 3.6"
                            stroke="#052C65"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    )}
                    {isPublish && isCompleted && (
                      <span className="sb-s11-check" aria-hidden="true">
                        <svg viewBox="0 0 12 12" fill="none">
                          <path
                            d="M2.5 6.2L5 8.7L9.5 3.6"
                            stroke="#052C65"
                            strokeWidth="2"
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

      <div className="schedule">
        <span
          ref={beaconRef}
          className={`sb-s11-confirm-beacon ${scheduleLit ? 'is-confirmed' : ''}`}
          aria-hidden="true"
        />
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
    { item: 'Meta Tag Google Search Console', impl: 'Verifikasi kepemilikan domain terpasang di situs utama', ok: true },
    { item: 'Bukti Indeksasi & Impresi GSC Live', impl: 'Ekspor tab Pages & Performance Search Console tim', ok: false },
  ];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#052C65]/20 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">03D / Search readiness audit</div>
          <h2 className="sb-stage-title text-[#052C65]">Six built. One awaiting proof.</h2>
          <p className="sb-stage-sub text-[#052C65]">
            Enam pilar teknis telah berjalan di produksi, sedangkan satu ekspor indeksasi Search Console menunggu unggahan tim.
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
                title: 'Checklist Bukti Google Search Console',
                subtitle: 'Dokumen Ekspor Resmi yang Dilampirkan Sebelum Sidang',
                tier: 'pending',
                bodyParagraphs: [
                  '1. Tab Sitemaps: menunjukkan sitemap.xml terbaca sukses.',
                  '2. Tab Pages / Indexing: menunjukkan jumlah URL terindeks aktual.',
                  '3. Tab Performance: menunjukkan klik & impresi query organik aktual.',
                ],
              })
            }
            className="sb-quiet-action filled-navy"
          >
            Checklist Bukti GSC ↗
          </button>
        </div>
      </div>
    </div>
  );
};
