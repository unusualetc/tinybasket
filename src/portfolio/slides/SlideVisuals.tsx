import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  getCatalogComparisonRows,
  getVerifiedArticlePortfolio,
  getVerifiedBundleRows,
  PORTFOLIO_KEYWORD_MATRIX,
  type EvidenceTier,
} from '../portfolioData';
import type { Article } from '../../lib/articlesData';

export interface LightboxPayload {
  title: string;
  subtitle: string;
  tier: EvidenceTier;
  image?: string;
  bodyParagraphs: string[];
  metaPairs?: Array<{ label: string; value: string }>;
}

/**
 * Clean unboxed typographic status label (follows zero-pill discipline:
 * never wraps status/tags in pill capsules or animated pulsing dots).
 */
export const EvidenceStatusText: React.FC<{
  tier: EvidenceTier;
  dark?: boolean;
  className?: string;
}> = ({ tier, dark = false, className = '' }) => {
  if (tier === 'verified') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide ${
          dark ? 'text-[#BCE4F4]' : 'text-[#2D6E26]'
        } ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Terverifikasi di Sistem</span>
      </span>
    );
  }
  if (tier === 'conceptual') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide ${
          dark ? 'text-[#FFD84D]' : 'text-[#8C4C00]'
        } ${className}`}
      >
        <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Konsep / Model Simulasi</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide ${
        dark ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
      } ${className}`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Menunggu Bukti Tim</span>
    </span>
  );
};

export function formatIdr(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`;
}

/**
 * Hand-crafted custom SVG spoon-to-story motif honoring "From a little spoon to a bigger story"
 */
export const LittleSpoonMotifSvg: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 360 120"
    fill="none"
    className={className}
    aria-label="Diagram alur: Dari sendok MPASI menuju ekosistem digital terintegrasi"
    role="img"
  >
    {/* Connecting organic arc */}
    <path
      d="M44 74 C108 26, 200 22, 296 58"
      stroke="#6B1F2B"
      strokeWidth="2"
      strokeDasharray="6 6"
      opacity="0.45"
    />
    {/* Node 1: Little Spoon */}
    <circle cx="44" cy="74" r="24" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2.2" />
    <path
      d="M36 66 C40 60, 48 60, 50 67 C51 71, 47 75, 44 77 L35 86"
      stroke="#6B1F2B"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <text x="44" y="110" textAnchor="middle" fill="#4E151E" fontSize="11" fontWeight="700">
      1 Sendok MPASI
    </text>

    {/* Node 2: 24 Dry SKUs + Story */}
    <circle cx="174" cy="40" r="26" fill="#BCE4F4" stroke="#052C65" strokeWidth="2.2" />
    <rect x="163" y="30" width="22" height="20" rx="3" fill="#FFFDF8" stroke="#052C65" strokeWidth="2" />
    <line x1="168" y1="36" x2="180" y2="36" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
    <line x1="168" y1="42" x2="177" y2="42" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
    <text x="174" y="80" textAnchor="middle" fill="#052C65" fontSize="11" fontWeight="700">
      22+ Artikel &amp; 24 SKU
    </text>

    {/* Node 3: Bigger Ecosystem */}
    <circle cx="304" cy="62" r="28" fill="#FFD84D" stroke="#6B1F2B" strokeWidth="2.2" />
    <path
      d="M304 48 L308 57 L318 58 L310 65 L312 75 L304 70 L296 75 L298 65 L290 58 L300 57 Z"
      fill="#FFFDF8"
      stroke="#6B1F2B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <text x="304" y="106" textAnchor="middle" fill="#4E151E" fontSize="11" fontWeight="700">
      Ekosistem SobatBunda
    </text>
  </svg>
);

/**
 * Slide 05 Interactive Explorer: 10 Kremesan + 2 Abon + 6 Bundles + Price Layer Switch
 */
export const Slide05CatalogExplorer: React.FC<{
  onOpenLightbox: (payload: LightboxPayload) => void;
}> = ({ onOpenLightbox }) => {
  const [filter, setFilter] = useState<'all' | 'kremesan' | 'abon' | 'bundle'>('all');
  const [priceView, setPriceView] = useState<'comparison' | 'sobatbunda'>('comparison');

  const rows = useMemo(() => getCatalogComparisonRows(), []);
  const bundles = useMemo(() => getVerifiedBundleRows(), []);

  const visibleRows = useMemo(() => {
    if (filter === 'kremesan') return rows.filter((r) => r.category === 'kremesan');
    if (filter === 'abon') return rows.filter((r) => r.category === 'abon');
    return rows;
  }, [rows, filter]);

  return (
    <div className="flex flex-col h-full min-h-0 gap-3">
      {/* Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#052C65]/15 shrink-0">
        <div className="flex flex-wrap items-center gap-1 bg-[#FFFDF8] p-1 rounded-lg border border-[#052C65]/15">
          {(
            [
              ['all', 'Semua (12 Varian · 24 SKU)'],
              ['kremesan', 'Kremesan 8M+ (10)'],
              ['abon', 'Abon 6M+ (2)'],
              ['bundle', '6 Paket Bundling (15%)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === key
                  ? 'bg-[#052C65] text-white'
                  : 'text-[#052C65]/80 hover:bg-[#EAF7FC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filter !== 'bundle' && (
          <div className="flex items-center gap-1 bg-[#FFFDF8] p-1 rounded-lg border border-[#052C65]/15">
            <button
              type="button"
              onClick={() => setPriceView('comparison')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                priceView === 'comparison'
                  ? 'bg-[#6B1F2B] text-white'
                  : 'text-[#052C65]/75 hover:bg-[#FFF0F0]'
              }`}
            >
              Momacy Base vs SobatBunda MAP
            </button>
            <button
              type="button"
              onClick={() => setPriceView('sobatbunda')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                priceView === 'sobatbunda'
                  ? 'bg-[#6B1F2B] text-white'
                  : 'text-[#052C65]/75 hover:bg-[#FFF0F0]'
              }`}
            >
              Fokus Ritel &amp; Gizi
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {filter === 'bundle' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto pf-scroll-subtle pr-1">
          {bundles.map((b) => (
            <div
              key={b.id}
              className="bg-[#FFFDF8] border border-[#052C65]/15 rounded-xl p-3.5 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B1F2B]">
                  <span>{b.needCategory}</span>
                  <span className="portfolio-tabular">Hemat {b.pricing['80g'].savingsPercent}%</span>
                </div>
                <h4 className="portfolio-display text-base font-bold text-[#052C65] mt-1">
                  {b.name}
                </h4>
                <p className="text-xs text-[#2B1B1B]/75 mt-1 leading-relaxed">
                  {b.synergySummary}
                </p>
              </div>
              <div className="pt-2 border-t border-[#052C65]/10 flex items-baseline justify-between text-xs portfolio-tabular">
                <span className="text-[#2B1B1B]/65">
                  3×80g:{' '}
                  <strong className="text-[#052C65]">
                    {formatIdr(b.pricing['80g'].bundlePrice)}
                  </strong>
                </span>
                <span className="text-[#2B1B1B]/65">
                  3×125g:{' '}
                  <strong className="text-[#6B1F2B]">
                    {formatIdr(b.pricing['125g'].bundlePrice)}
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 overflow-y-auto pf-scroll-subtle pr-1">
          {visibleRows.map((item) => {
            const spreadSmall = item.sobatSmallPrice - item.momacySmallPrice;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    title: `${
                      item.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi'
                    } — ${item.variantLabel}`,
                    subtitle: `Tahap Usia ${item.ageRange} · 2 SKU (${item.smallWeight} & ${item.largeWeight}) · MAP Compliant`,
                    tier: 'verified',
                    image: item.image,
                    bodyParagraphs: [
                      item.keyBenefit,
                      `Kebijakan Anti-Dumping MAP: Harga dasar supplier Momacy untuk ${item.smallWeight} adalah ${formatIdr(
                        item.momacySmallPrice
                      )} dan ${item.largeWeight} adalah ${formatIdr(
                        item.momacyLargePrice
                      )}. Di katalog SobatBunda, harga ritel ditetapkan pada ${formatIdr(
                        item.sobatSmallPrice
                      )} (${item.smallWeight}) dan ${formatIdr(
                        item.sobatLargePrice
                      )} (${item.largeWeight}), menjaga kepatuhan MAP 100% sekaligus memberi ruang margin kotor ${formatIdr(
                        spreadSmall
                      )} per kemasan kecil.`,
                    ],
                    metaPairs: [
                      { label: 'Fokus Nutrisi', value: item.proteinHighlight },
                      {
                        label: `Momacy (${item.smallWeight} / ${item.largeWeight})`,
                        value: `${formatIdr(item.momacySmallPrice)} / ${formatIdr(
                          item.momacyLargePrice
                        )}`,
                      },
                      {
                        label: `SobatBunda (${item.smallWeight} / ${item.largeWeight})`,
                        value: `${formatIdr(item.sobatSmallPrice)} / ${formatIdr(
                          item.sobatLargePrice
                        )}`,
                      },
                    ],
                  })
                }
                className="text-left bg-[#FFFDF8] hover:bg-white border border-[#052C65]/15 hover:border-[#052C65]/40 rounded-xl p-2.5 transition-colors flex items-start gap-2.5 cursor-pointer group"
              >
                <img
                  src={item.image}
                  alt={item.variantLabel}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#052C65]/10 bg-[#FFF7E8]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-[#6B1F2B]">
                    <span>
                      {item.category === 'kremesan' ? 'Kremesan' : 'Abon'} · {item.ageRange}
                    </span>
                    <Eye className="w-3 h-3 opacity-40 group-hover:opacity-100 shrink-0" />
                  </div>
                  <p className="portfolio-display text-sm font-bold text-[#052C65] truncate">
                    {item.variantLabel}
                  </p>
                  {priceView === 'comparison' ? (
                    <div className="mt-1 text-[11px] leading-tight portfolio-tabular space-y-0.5">
                      <p className="text-[#2B1B1B]/65">
                        Momacy {item.smallWeight}: {formatIdr(item.momacySmallPrice)}
                      </p>
                      <p className="font-semibold text-[#052C65]">
                        Ritel: {formatIdr(item.sobatSmallPrice)} · +{formatIdr(spreadSmall)}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-1 text-[11px] leading-tight portfolio-tabular space-y-0.5">
                      <p className="text-[#2B1B1B]/75 truncate">{item.proteinHighlight}</p>
                      <p className="font-semibold text-[#052C65]">
                        {item.smallWeight} {formatIdr(item.sobatSmallPrice)} · {item.largeWeight}{' '}
                        {formatIdr(item.sobatLargePrice)}
                      </p>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/**
 * Slide 07 Interactive Funnel Explorer (TOFU -> MOFU -> BOFU -> Retention)
 */
const FUNNEL_STAGES = [
  {
    id: 'tofu',
    code: '01 · TOFU',
    name: 'Awareness & Problem Discovery',
    accent: '#BCE4F4',
    channels: ['Google Organic Search (Blog MPASI)', 'TikTok Short Video (@sobatbunda.ofc)', 'Google Search Ads (Top-Funnel Problem)'],
    trigger: 'Bunda bingung anak 6 bulan mulai MPASI, atau cemas menghadapi anak 8–12 bulan yang GTM & berat badan seret.',
    assetDelivered: '22+ Artikel edukatif berbasis IDAI/WHO + video pendek meja makan tanpa drama.',
    kpiTarget: 'Organic Impressions, Clicks, Video Hook Retention, UTM Source Capture',
  },
  {
    id: 'mofu',
    code: '02 · MOFU',
    name: 'Consideration & Trust Building',
    accent: '#FCC4C4',
    channels: ['Blog Internal Product Linking', 'Interactive Kuis MPASI & Kalkulator Gizi', 'Halaman Bandingkan (/bandingkan)'],
    trigger: 'Bunda ragu apakah produk aman tanpa MSG, rendah natrium, dan sesuai kemampuan mengunyah anak.',
    assetDelivered: 'Transparansi nutrisi per 10g, perbandingan 12 varian, serta pemisahan tegas Abon 6M+ vs Kremesan 8M+.',
    kpiTarget: 'select_item, product_matchmaker_click, nutrition_calculator_click, Scroll Depth',
  },
  {
    id: 'bofu',
    code: '03 · BOFU',
    name: 'Conversion & Bundle Engineering',
    accent: '#FFD84D',
    channels: ['TikTok Live Selling + Keranjang Kuning', 'SobatBunda Web Shop (/shop/paket)', 'WhatsApp Bunda Care'],
    trigger: 'Menghindari perang harga satuan (Anti-Dumping MAP) dengan menawarkan solusi terkurasi hemat 15%.',
    assetDelivered: '6 Paket Bundling 3 Varian (Rp99rb–162rb) untuk melampaui batas gratis ongkir Rp120.000.',
    kpiTarget: 'Add-to-Cart, Checkout Click, TikTok Live Conversion Rate, AOV > Rp100.000',
  },
  {
    id: 'retention',
    code: '04 · Retention',
    name: 'Habit Loop & Advocacy',
    accent: '#E2F7E1',
    channels: ['WhatsApp Bunda Care Follow-Up', 'Panduan Penyimpanan 30 Hari', 'Rotasi Protein Hewani Harian'],
    trigger: 'Bayi bosan satu rasa dalam 2 minggu; Bunda butuh variasi cepat agar tetap konsisten memberi protein.',
    assetDelivered: 'Rotasi lintas 10 rasa Kremesan + 2 Abon serta resep bola nasi & bubur saring dari blog.',
    kpiTarget: 'Repeat Purchase Rate 30 Hari, Referral Bunda, LTV Multi-Bulan',
  },
] as const;

export const Slide07FunnelInteractive: React.FC = () => {
  const [activeId, setActiveId] = useState<(typeof FUNNEL_STAGES)[number]['id']>('tofu');
  const active = FUNNEL_STAGES.find((s) => s.id === activeId) || FUNNEL_STAGES[0];

  return (
    <div className="flex flex-col gap-4 h-full justify-between">
      {/* Stage Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {FUNNEL_STAGES.map((stage) => {
          const isSelected = stage.id === active.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveId(stage.id)}
              className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#052C65] text-white border-[#052C65]'
                  : 'bg-[#FFFDF8] text-[#2B1B1B] border-[#2B1B1B]/15 hover:bg-[#FFF7E8]'
              }`}
            >
              <p
                className={`text-[11px] font-semibold tracking-wider ${
                  isSelected ? 'text-[#BCE4F4]' : 'text-[#6B1F2B]'
                }`}
              >
                {stage.code}
              </p>
              <p className="portfolio-display text-sm sm:text-base font-bold mt-0.5 leading-snug">
                {stage.name}
              </p>
            </button>
          );
        })}
      </div>

      {/* Stage Detail Spread */}
      <div className="flex-1 bg-[#FFF7E8] border border-[#2B1B1B]/15 rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-3">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: active.accent, border: '1px solid #2B1B1B' }}
            />
            <span className="text-xs font-bold tracking-wider text-[#6B1F2B]">
              {active.code} · {active.name}
            </span>
          </div>
          <h3 className="portfolio-display text-xl sm:text-2xl font-bold text-[#052C65]">
            {active.trigger}
          </h3>
          <p className="text-sm text-[#2B1B1B]/85 leading-relaxed">
            <strong>Aset &amp; Mekanisme Penjawab:</strong> {active.assetDelivered}
          </p>
        </div>

        <div className="lg:col-span-5 bg-[#FFFDF8] border border-[#2B1B1B]/12 rounded-xl p-4 space-y-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
              Kanal Aktif Tahap Ini
            </p>
            <ul className="mt-1.5 space-y-1 text-xs sm:text-sm text-[#2B1B1B]">
              {active.channels.map((ch) => (
                <li key={ch} className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-[#052C65] mt-0.5 shrink-0" />
                  <span>{ch}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-2.5 border-t border-[#2B1B1B]/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
              Metrik Evaluasi Kunci
            </p>
            <p className="text-xs text-[#2B1B1B]/80 mt-1 leading-relaxed">{active.kpiTarget}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 09 Interactive Keyword Intent Filter
 */
export const Slide09KeywordExplorer: React.FC = () => {
  const [intent, setIntent] = useState<'all' | 'informational' | 'how-to' | 'recipe' | 'commercial-investigation'>('all');

  const rows = useMemo(() => {
    if (intent === 'all') return PORTFOLIO_KEYWORD_MATRIX;
    return PORTFOLIO_KEYWORD_MATRIX.filter((k) => k.intent === intent);
  }, [intent]);

  return (
    <div className="flex flex-col h-full min-h-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#6B1F2B]/15 shrink-0">
        <div className="flex flex-wrap items-center gap-1 bg-[#FFFDF8] p-1 rounded-lg border border-[#6B1F2B]/15">
          {(
            [
              ['all', 'Semua Intent (10 Klaster)'],
              ['informational', 'Informational'],
              ['how-to', 'How-To'],
              ['recipe', 'Recipe'],
              ['commercial-investigation', 'Commercial'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setIntent(val)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                intent === val
                  ? 'bg-[#6B1F2B] text-white'
                  : 'text-[#2B1B1B]/75 hover:bg-[#FFF0F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <EvidenceStatusText tier="verified" />
      </div>

      <div className="overflow-y-auto pf-scroll-subtle bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-xl">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#6B1F2B]/15 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
              <th className="py-2.5 px-3 font-bold">Focus Keyword (Kode Strategi)</th>
              <th className="py-2.5 px-3 font-bold hidden sm:table-cell">Intent · Usia</th>
              <th className="py-2.5 px-3 font-bold">Target SKU Tautan</th>
              <th className="py-2.5 px-3 font-bold hidden md:table-cell">Status &amp; Metrik Planner</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.focusKeyword}
                className="border-b last:border-b-0 border-[#6B1F2B]/10 hover:bg-[#FFF7E8]/60"
              >
                <td className="py-2 px-3 font-semibold text-[#2B1B1B]">
                  {row.focusKeyword}
                  <span className="block text-[11px] font-normal text-[#2B1B1B]/60">
                    Kategori: {row.category}
                  </span>
                </td>
                <td className="py-2 px-3 hidden sm:table-cell text-xs text-[#052C65] font-medium">
                  {row.intent} · {row.targetAge}
                </td>
                <td className="py-2 px-3 text-xs text-[#2B1B1B]/85">{row.suggestedProduct}</td>
                <td className="py-2 px-3 hidden md:table-cell text-[11px]">
                  <span className="font-semibold text-[#2D6E26] block">{row.linkedStatus}</span>
                  <span className="text-[#6B1F2B]/80">{row.keywordPlannerMetrics}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/**
 * Slide 10 Interactive Tech Stack Layer Inspector (Honest Custom Stack Adaptation)
 */
const STACK_NODES = [
  {
    id: 'frontend',
    label: '01. Storefront & SSR Prerender',
    tech: 'React 19 · TypeScript · Vite · scripts/prerender.ts',
    academicEquivalent: 'Menggantikan WordPress Theme + Cache Plugin secara native',
    proof: [
      'Setiap rute publik (/shop, /product/*, /artikel/*, /filosofi) dirender menjadi HTML statis saat build sehingga perayap Google langsung membaca konten penuh.',
      'Katalog 12 varian / 24 SKU + Kalkulator Gizi + Kuis MPASI berjalan interaktif tanpa ketergantungan plugin pihak ketiga.',
    ],
  },
  {
    id: 'cms',
    label: '02. Headless Editorial & AI QC',
    tech: 'Notion API + Vercel Cron + Gemini Autonomous QC',
    academicEquivalent: 'Menggantikan RankMath / Yoast Content Scoring secara terprogram',
    proof: [
      'Artikel dikelola di Notion CMS dan diperiksa otomatis lewat qualityControl.ts (minimal kata, struktur H2, verifikasi referensi IDAI/WHO/AAP, keamanan medis bayi).',
      'internalLinkRegistry.ts memastikan tautan internal hanya mengarah ke URL produk & artikel terverifikasi tanpa broken link.',
    ],
  },
  {
    id: 'seo',
    label: '03. Technical SEO & Structured Data',
    tech: 'src/lib/seo.ts · src/lib/sitemapCore.ts · /api/sitemap',
    academicEquivalent: 'Memenuhi seluruh persyaratan teknis Sitemap, Schema, Canonical & Robots',
    proof: [
      'Sitemap XML dinamis menghimpun halaman statis, 12 halaman produk, dan seluruh artikel terbit — sementara halaman akademik /portfolio dikecualikan dengan noindex, nofollow.',
      'Meta Google Site Verification aktif di index.html dan JSON-LD (Organization, WebSite, Product/AggregateOffer, BlogPosting, BreadcrumbList) disuntik otomatis per rute.',
    ],
  },
  {
    id: 'analytics',
    label: '04. GA4 Event Layer & UTM Taxonomy',
    tech: 'src/lib/analytics.ts · window.gtag Hooks',
    academicEquivalent: 'Lapisan pengukuran Google Analytics 4 & konversi lintas kanal',
    proof: [
      'Event non-PII sudah terpasang untuk view_item_list, select_item, featured_explore_all_click, product_matchmaker_click, dan nutrition_calculator_click (mengikuti device_category).',
      'Catatan Kejujuran: skrip kode GA4 aktif menunggu window.gtag terpasang; lampiran tangkapan layar properti GA4 & GSC tetap berstatus Menunggu Bukti Tim.',
    ],
  },
] as const;

export const Slide10StackArchitecture: React.FC = () => {
  const [selectedId, setSelectedId] = useState<(typeof STACK_NODES)[number]['id']>('frontend');
  const active = STACK_NODES.find((n) => n.id === selectedId) || STACK_NODES[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0">
      <div className="lg:col-span-5 flex flex-col gap-2">
        {STACK_NODES.map((node) => {
          const isSelected = node.id === active.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedId(node.id)}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#BCE4F4] text-[#052C65] border-[#BCE4F4]'
                  : 'bg-[#031D44] text-[#FFFDF8] border-[#BCE4F4]/25 hover:border-[#BCE4F4]/60'
              }`}
            >
              <p className="portfolio-display text-sm sm:text-base font-bold">{node.label}</p>
              <p
                className={`text-xs mt-0.5 ${
                  isSelected ? 'text-[#052C65]/80 font-medium' : 'text-[#BCE4F4]/80'
                }`}
              >
                {node.tech}
              </p>
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-7 bg-[#031D44] border border-[#BCE4F4]/25 rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <EvidenceStatusText tier="verified" dark />
          <h3 className="portfolio-display text-xl sm:text-2xl font-bold text-white">
            {active.label}
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-[#FFD84D]">
            Ekuivalensi Akademik: {active.academicEquivalent}
          </p>
          <ul className="space-y-2.5 text-sm text-[#FFFDF8]/90 leading-relaxed pt-1">
            {active.proof.map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <ArrowRight className="w-4 h-4 text-[#BCE4F4] mt-1 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-3 border-t border-[#BCE4F4]/20 text-xs text-[#BCE4F4]/85 flex flex-wrap items-center justify-between gap-2">
          <span>Adaptasi Jujur: Tidak memakai WordPress/RankMath tiruan</span>
          <span className="font-mono text-[#FFD84D]">vercel.json + server.ts + seo.ts</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 12 Interactive Published Articles Anthology (Backed by real 22 articles)
 */
export const Slide12ArticleAnthology: React.FC<{
  onOpenLightbox: (payload: LightboxPayload) => void;
}> = ({ onOpenLightbox }) => {
  const articles = useMemo(() => getVerifiedArticlePortfolio(), []);
  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );
  const [catFilter, setCatFilter] = useState<string>('Semua');

  const filtered = useMemo(() => {
    if (catFilter === 'Semua') return articles;
    return articles.filter((a) => a.category === catFilter);
  }, [articles, catFilter]);

  return (
    <div className="flex flex-col h-full min-h-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#6B1F2B]/15 shrink-0">
        <div className="flex flex-wrap items-center gap-1 bg-[#FFFDF8] p-1 rounded-lg border border-[#6B1F2B]/15">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                catFilter === cat
                  ? 'bg-[#6B1F2B] text-white'
                  : 'text-[#4E151E]/80 hover:bg-[#FFF0F0]'
              }`}
            >
              {cat === 'Produk Teman Mama' ? 'Produk' : cat}
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-[#6B1F2B] portfolio-tabular">
          Menampilkan {filtered.length} dari {articles.length} artikel terbit
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto pf-scroll-subtle pr-1">
        {filtered.map((art: Article, idx: number) => (
          <button
            key={art.slug}
            type="button"
            onClick={() =>
              onOpenLightbox({
                title: art.title,
                subtitle: `${art.category} · Terbit ${art.publishedDate} · /artikel/${art.slug}`,
                tier: 'verified',
                bodyParagraphs: [
                  art.excerpt,
                  art.highlightedTip ? `Tips Inti Artikel: "${art.highlightedTip}"` : '',
                  `Tautan Internal SKU Terpasang: ${
                    art.relatedProductSlugs?.length
                      ? art.relatedProductSlugs.join(', ')
                      : 'Terhubung melalui sidebar katalog & rekomendasi kontekstual'
                  }.`,
                ].filter(Boolean),
                metaPairs: [
                  { label: 'SEO Title', value: art.seoTitle || art.title },
                  { label: 'Slug Kanonikal', value: `/artikel/${art.slug}` },
                  { label: 'Status Editorial', value: `${art.status} (${art.source})` },
                ],
              })
            }
            className="text-left bg-[#FFFDF8] hover:bg-white border border-[#6B1F2B]/15 hover:border-[#6B1F2B]/45 rounded-xl p-3 transition-colors flex flex-col justify-between gap-2 cursor-pointer group"
          >
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B1F2B]">
                <span className="truncate">
                  {String(idx + 1).padStart(2, '0')} · {art.category}
                </span>
                <span className="portfolio-tabular shrink-0 text-[#4E151E]/60">
                  {art.publishedDate}
                </span>
              </div>
              <h4 className="portfolio-display text-sm font-bold text-[#2B1B1B] mt-1 line-clamp-2 group-hover:text-[#6B1F2B]">
                {art.title}
              </h4>
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#052C65] pt-1.5 border-t border-[#6B1F2B]/10">
              <span className="truncate">
                SKU Link: {art.relatedProductSlugs?.slice(0, 2).join(', ') || 'Umum'}
              </span>
              <span className="font-semibold shrink-0 ml-2">Pratinjau →</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

/**
 * Slide 15 TikTok Live Playbook & Interactive Objection Switcher
 */
const LIVE_SEGMENTS = [
  { time: '00–10 mnt', title: 'Hook Masalah GTM & BB Seret', detail: 'Menyapa Bunda baru bergabung, memancing interaksi usia bayi di kolom komentar, dan menampilkan perbedaan porsi makan harian.' },
  { time: '10–35 mnt', title: 'Demo Tekstur Live (6M+ vs 8M+)', detail: 'Menunjukkan serat Abon sehalus kapas larut di bubur hangat vs kriuk lumer Kremesan (tanpa micin sintetis & minyak berlebih).' },
  { time: '35–50 mnt', title: 'Bundling Closing kejar Free Ongkir', detail: 'Mengarahkan pembelian Paket 3 Varian (Rp99rb–115rb) atau 2 kemasan agar lolos minimal gratis ongkir Rp120rb tanpa melanggar MAP.' },
  { time: '50–60 mnt', title: 'Q&A Alergi & Arahkan WA Care', detail: 'Menjawab keraguan alergi ikan/ayam dan mengajak Bunda berkonsultasi lanjutan via @sobatbunda.ofc / WhatsApp.' },
];

const LIVE_OBJECTIONS = [
  {
    q: '“Kok lebih mahal dari abon kiloan di pasar?”',
    a: 'Fokus kami 100% daging & ikan asli dengan proses penirisan minyak optimal, 0% MSG sintetis, dan rendah natrium khusus ginjal bayi — jauh berbeda dari abon dewasa tinggi gula garam.',
  },
  {
    q: '“Anak saya baru 6 bulan belum punya gigi, aman?”',
    a: 'Untuk 6 bulan penuh, gunakan Abon Ayam Kampung / Ikan Lele yang berserat kapas langsung lumer terkena air liur. Kremesan direkomendasikan mulai 8 bulan atau diremukkan ke bubur hangat.',
  },
  {
    q: '“Apa tidak rusak atau tengik dikirim keluar Pulau Jawa?”',
    a: 'Kami sengaja menyeleksi 24 SKU kering tahan suhu ruang tanpa rantai dingin agar aman dikirim reguler ke seluruh Indonesia dengan ziplock rapat.',
  },
  {
    q: '“Ada nomor P-IRT atau sertifikat Halalnya?”',
    a: 'Produk bersumber dari produsen Momacy yang mencantumkan P-IRT & Halal pada informasi mitra; bukti foto sertifikat kemasan resmi sedang dalam antrean verifikasi tim untuk lampiran sidang.',
  },
];

export const Slide15LivePlaybook: React.FC = () => {
  const [selectedObj, setSelectedObj] = useState(0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0">
      <div className="lg:col-span-6 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="portfolio-display text-base sm:text-lg font-bold text-[#6B1F2B]">
            Struktur Siaran Live 60 Menit (@sobatbunda.ofc)
          </h3>
          <EvidenceStatusText tier="conceptual" />
        </div>
        <div className="space-y-2">
          {LIVE_SEGMENTS.map((seg) => (
            <div
              key={seg.time}
              className="bg-[#FFF7E8] border border-[#6B1F2B]/15 rounded-xl p-3 flex items-start gap-3"
            >
              <span className="portfolio-tabular text-xs font-bold text-[#6B1F2B] whitespace-nowrap pt-0.5">
                {seg.time}
              </span>
              <div className="min-w-0">
                <p className="portfolio-display text-sm font-bold text-[#2B1B1B]">{seg.title}</p>
                <p className="text-xs text-[#2B1B1B]/75 mt-0.5 leading-relaxed">{seg.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-6 bg-[#FFF0F0] border border-[#6B1F2B]/15 rounded-2xl p-4 flex flex-col justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
            Objection Handling Playbook (Klik Pertanyaan)
          </p>
          <div className="grid grid-cols-1 gap-1.5 mt-2.5">
            {LIVE_OBJECTIONS.map((obj, idx) => (
              <button
                key={obj.q}
                type="button"
                onClick={() => setSelectedObj(idx)}
                className={`text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  selectedObj === idx
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFFDF8] text-[#2B1B1B] hover:bg-white'
                }`}
              >
                {obj.q}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-xl p-3.5">
          <p className="text-[11px] font-bold text-[#052C65]">Skrip Jawaban Host &amp; CS:</p>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/90 mt-1 leading-relaxed">
            {LIVE_OBJECTIONS[selectedObj].a}
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 18 Interactive Unit Economics Waterfall & ROAS Sensitivity Simulator
 */
export const Slide18UnitEconomicsSimulator: React.FC = () => {
  const [scenario, setScenario] = useState<'single' | 'bundle'>('bundle');
  const [feePercent, setFeePercent] = useState<number>(8);
  const [promoPercent, setPromoPercent] = useState<number>(5);
  const [adCostPerOrder, setAdCostPerOrder] = useState<number>(18000);

  // Grounded strictly on verified Momacy base price vs SobatBunda catalog pricing
  const baseStats =
    scenario === 'single'
      ? {
          label: '1× Kremesan 80g (Rata-rata)',
          sellingPrice: 39000,
          cogsMomacy: 26000,
          packagingAndHandling: 2000,
        }
      : {
          label: 'Paket Bundling 3×80g (Hemat 15%)',
          sellingPrice: 113000,
          cogsMomacy: 78000, // ~3x Momacy 25k-27k
          packagingAndHandling: 3500,
        };

  const platformFeeRp = Math.round((baseStats.sellingPrice * feePercent) / 100);
  const promoRp = Math.round((baseStats.sellingPrice * promoPercent) / 100);
  const grossBeforeAds =
    baseStats.sellingPrice -
    baseStats.cogsMomacy -
    baseStats.packagingAndHandling -
    platformFeeRp -
    promoRp;
  const netContribution = grossBeforeAds - adCostPerOrder;
  const grossMarginPct = ((grossBeforeAds / baseStats.sellingPrice) * 100).toFixed(1);
  const breakEvenRoas =
    grossBeforeAds > 0 ? (baseStats.sellingPrice / grossBeforeAds).toFixed(2) : 'N/A';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0">
      {/* Controls & Baseline */}
      <div className="lg:col-span-6 bg-[#FFF7E8] border border-[#6B1F2B]/15 rounded-2xl p-4 flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-[#FFFDF8] p-1 rounded-lg border border-[#6B1F2B]/15">
            <button
              type="button"
              onClick={() => {
                setScenario('single');
                setAdCostPerOrder(9000);
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                scenario === 'single' ? 'bg-[#6B1F2B] text-white' : 'text-[#2B1B1B]'
              }`}
            >
              Satuan (1×80g)
            </button>
            <button
              type="button"
              onClick={() => {
                setScenario('bundle');
                setAdCostPerOrder(18000);
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                scenario === 'bundle' ? 'bg-[#6B1F2B] text-white' : 'text-[#2B1B1B]'
              }`}
            >
              Bundling (3×80g)
            </button>
          </div>
          <EvidenceStatusText tier="conceptual" />
        </div>

        <div className="space-y-3 text-xs">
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
              className="w-full accent-[#6B1F2B]"
            />
          </label>

          <label className="block">
            <div className="flex justify-between font-semibold mb-1">
              <span>Alokasi Voucher / Subsidi Ongkir Tim</span>
              <span className="portfolio-tabular text-[#6B1F2B]">{promoPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={promoPercent}
              onChange={(e) => setPromoPercent(Number(e.target.value))}
              className="w-full accent-[#6B1F2B]"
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
              className="w-full accent-[#052C65]"
            />
          </label>
        </div>

        <p className="text-[11px] text-[#2B1B1B]/70 border-t border-[#6B1F2B]/12 pt-2 leading-relaxed">
          Acuan COGS diambil dari daftar harga resmi Momacy (Rp25rb–27rb/80g), dibandingkan dengan
          harga ritel SobatBunda (kepatuhan Anti-Dumping MAP). Realisasi faktual menunggu ekspor Seller Center &amp; Ads.
        </p>
      </div>

      {/* Waterfall Output */}
      <div className="lg:col-span-6 bg-[#FFFDF8] border border-[#2B1B1B]/15 rounded-2xl p-4 flex flex-col justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
            Struktur Waterfall — {baseStats.label}
          </p>
          <div className="mt-2.5 space-y-2 text-xs sm:text-sm portfolio-tabular">
            <div className="flex justify-between py-1 border-b border-[#2B1B1B]/10">
              <span>Harga Jual Bruto (Patuh MAP)</span>
              <span className="font-bold text-[#052C65]">{formatIdr(baseStats.sellingPrice)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2B1B1B]/10 text-[#2B1B1B]/80">
              <span>− HPP Supplier Momacy (Dropship)</span>
              <span>−{formatIdr(baseStats.cogsMomacy)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2B1B1B]/10 text-[#2B1B1B]/80">
              <span>− Kemasan Tambahan &amp; Handling</span>
              <span>−{formatIdr(baseStats.packagingAndHandling)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2B1B1B]/10 text-[#2B1B1B]/80">
              <span>− Admin Platform ({feePercent}%) &amp; Promo ({promoPercent}%)</span>
              <span>−{formatIdr(platformFeeRp + promoRp)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#2B1B1B]/15 font-semibold text-[#052C65]">
              <span>Margin Kontribusi Sebelum Iklan ({grossMarginPct}%)</span>
              <span>{formatIdr(grossBeforeAds)}</span>
            </div>
            <div className="flex justify-between py-1 text-[#2B1B1B]/80">
              <span>− Simulasi Biaya Iklan (CPA)</span>
              <span>−{formatIdr(adCostPerOrder)}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t-2 border-[#6B1F2B]/20 grid grid-cols-2 gap-3 portfolio-tabular">
          <div className="bg-[#EAF7FC] rounded-xl p-3">
            <p className="text-[11px] font-semibold text-[#052C65]">Laba Bersih / Order (Simulasi)</p>
            <p
              className={`portfolio-display text-lg sm:text-xl font-bold mt-0.5 ${
                netContribution >= 0 ? 'text-[#2D6E26]' : 'text-[#C22B2B]'
              }`}
            >
              {formatIdr(netContribution)}
            </p>
          </div>
          <div className="bg-[#FFF0F0] rounded-xl p-3">
            <p className="text-[11px] font-semibold text-[#6B1F2B]">Break-Even ROAS</p>
            <p className="portfolio-display text-lg sm:text-xl font-bold text-[#6B1F2B] mt-0.5">
              {breakEvenRoas}×
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 21 Interactive SobatBunda Brand Identity & Conceptual Packaging Exhibition
 */
export const Slide21BrandExhibition: React.FC = () => {
  const [packMode, setPackMode] = useState<'kremesan' | 'abon'>('kremesan');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full min-h-0 items-stretch">
      {/* Left: Brand Tokens & Rationale */}
      <div className="lg:col-span-6 flex flex-col justify-between gap-3 bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl p-5">
        <div className="space-y-2.5">
          <EvidenceStatusText tier="verified" />
          <h3 className="portfolio-display text-xl sm:text-2xl font-bold text-[#4E151E]">
            Evolusi Merek: Dari Reseller ke Ekosistem SobatBunda
          </h3>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/80 leading-relaxed">
            Agar tidak terjebak kompetisi sesama dropshipper Momacy, tim membangun identitas merek{' '}
            <strong>SobatBunda</strong> (&ldquo;So-bat Bun-da&rdquo;) dengan karakter hangat,
            edukatif, dan mudah dikenali di rak digital maupun meja makan keluarga.
          </p>
        </div>

        {/* Brand Color Swatches */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B] mb-2">
            Palet Warna Resmi &amp; Tipografi Produksi
          </p>
          <div className="grid grid-cols-5 gap-2 text-[10px] font-mono">
            {[
              ['#BCE4F4', 'Baby Blue'],
              ['#FCC4C4', 'Pink Salmon'],
              ['#FFF7E8', 'Warm Cream'],
              ['#6B1F2B', 'Burgundy'],
              ['#052C65', 'Midnight Navy'],
            ].map(([hex, label]) => (
              <div key={hex} className="space-y-1">
                <div
                  className="h-9 rounded-lg border border-black/15"
                  style={{ backgroundColor: hex }}
                />
                <p className="font-bold text-[#2B1B1B] truncate">{label}</p>
                <p className="text-[#2B1B1B]/65">{hex}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#2B1B1B]/75 mt-3">
            <strong>Typography:</strong> <span className="portfolio-display font-bold">Fredoka</span>{' '}
            (Display Ramah Ibu &amp; Anak) + Plus Jakarta Sans (Body Edukatif &amp; Tabel Gizi).
          </p>
        </div>
      </div>

      {/* Right: Conceptual Packaging Mockup Switcher */}
      <div className="lg:col-span-6 bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl p-5 flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-[#FFF7E8] p-1 rounded-lg border border-[#6B1F2B]/15">
            <button
              type="button"
              onClick={() => setPackMode('kremesan')}
              className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                packMode === 'kremesan' ? 'bg-[#052C65] text-white' : 'text-[#2B1B1B]'
              }`}
            >
              Konsep Pouch Kremesan 80g/125g
            </button>
            <button
              type="button"
              onClick={() => setPackMode('abon')}
              className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                packMode === 'abon' ? 'bg-[#6B1F2B] text-white' : 'text-[#2B1B1B]'
              }`}
            >
              Konsep Pouch Abon 50g/100g
            </button>
          </div>
          <EvidenceStatusText tier="conceptual" />
        </div>

        {/* Crisp Architectural SVG Pouch Concept Mockup */}
        <div className="flex-1 flex items-center justify-center bg-[#FFF7E8] rounded-xl p-4 border border-[#6B1F2B]/10">
          <svg
            viewBox="0 0 320 230"
            className="w-full max-w-[300px] h-auto"
            role="img"
            aria-label={`Konsep desain kemasan pouch ${packMode} SobatBunda`}
          >
            {/* Pouch body */}
            <rect
              x="58"
              y="18"
              width="204"
              height="196"
              rx="18"
              fill={packMode === 'kremesan' ? '#BCE4F4' : '#FCC4C4'}
              stroke="#6B1F2B"
              strokeWidth="3"
            />
            {/* Ziplock seal groove */}
            <line
              x1="68"
              y1="42"
              x2="252"
              y2="42"
              stroke="#6B1F2B"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Inner Label Window */}
            <rect
              x="76"
              y="56"
              width="168"
              height="138"
              rx="12"
              fill="#FFFDF8"
              stroke="#6B1F2B"
              strokeWidth="2"
            />
            <text
              x="160"
              y="84"
              textAnchor="middle"
              fill="#6B1F2B"
              fontSize="16"
              fontWeight="700"
              fontFamily="Fredoka, sans-serif"
            >
              SobatBunda
            </text>
            <text
              x="160"
              y="102"
              textAnchor="middle"
              fill="#052C65"
              fontSize="10"
              fontWeight="600"
            >
              {packMode === 'kremesan'
                ? 'KREMESAN MPASI · IKAN KEMBUNG'
                : 'ABON BAYI HALUS · AYAM KAMPUNG'}
            </text>
            {/* Accent Flavor Band */}
            <rect
              x="92"
              y="114"
              width="136"
              height="38"
              rx="8"
              fill={packMode === 'kremesan' ? '#FFD84D' : '#FFE8D6'}
              stroke="#6B1F2B"
              strokeWidth="1.5"
            />
            <text
              x="160"
              y="131"
              textAnchor="middle"
              fill="#4E151E"
              fontSize="10"
              fontWeight="700"
            >
              {packMode === 'kremesan' ? 'Tinggi Omega-3 & DHA Alami' : 'Serat Halus Lumer · 0% MSG'}
            </text>
            <text
              x="160"
              y="144"
              textAnchor="middle"
              fill="#6B1F2B"
              fontSize="9"
              fontWeight="600"
            >
              {packMode === 'kremesan' ? 'Mulai Usia 8M+ · Netto 80g' : 'Mulai Usia 6M+ · Netto 50g'}
            </text>
            <text
              x="160"
              y="178"
              textAnchor="middle"
              fill="#4E151E"
              fontSize="8.5"
              opacity="0.78"
            >
              Konsep Ekspansi Private Label Pasca-UAS
            </text>
          </svg>
        </div>

        <p className="text-[11px] text-[#2B1B1B]/75 leading-relaxed flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#6B1F2B] shrink-0" />
          <span>
            Catatan Akademik: Kemasan di atas adalah <strong>konsep visual rebranding</strong> untuk
            tahap maklon/brand extension; pemenuhan saat ini masih menggunakan kemasan resmi Momacy.
          </span>
        </p>
      </div>
    </div>
  );
};
