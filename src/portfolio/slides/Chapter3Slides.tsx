import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import {
  getVerifiedArticlePortfolio,
  PORTFOLIO_KEYWORD_MATRIX,
} from '../portfolioData';
import type { Article } from '../../lib/articlesData';
import { resolveSectionImage } from '../../data/sectionImages';
import {
  AnimatedCounter,
  AnimatedSvgPath,
  MaskedHeadline,
  NarrativeStage,
} from '../motion/MotionPrimitives';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 09 — SEO Keyword Research & Data Journalism Intent Distribution
 */
export const Slide09KeywordResearch: React.FC<SlideRenderProps> = () => {
  const [intent, setIntent] = useState<
    'all' | 'informational' | 'how-to' | 'recipe' | 'commercial-investigation'
  >('all');

  const counts = useMemo(() => {
    const map = { informational: 0, 'how-to': 0, recipe: 0, 'commercial-investigation': 0 };
    for (const k of PORTFOLIO_KEYWORD_MATRIX) map[k.intent]++;
    return map;
  }, []);

  const rows = useMemo(() => {
    if (intent === 'all') return PORTFOLIO_KEYWORD_MATRIX;
    return PORTFOLIO_KEYWORD_MATRIX.filter((k) => k.intent === intent);
  }, [intent]);

  const total = PORTFOLIO_KEYWORD_MATRIX.length;

  return (
    <div className="flex flex-col h-full min-h-0 gap-3.5" data-interactive="true">
      {/* Intent Distribution Visual Strip + Controls */}
      <div className="space-y-2.5 shrink-0 border-b border-[#6B1F2B]/15 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 bg-[#FFFDF8] p-1 border border-[#6B1F2B]/18">
            {(
              [
                ['all', `Semua (${total} Klaster)`],
                ['informational', `Informational (${counts.informational})`],
                ['how-to', `How-To (${counts['how-to']})`],
                ['recipe', `Recipe (${counts.recipe})`],
                ['commercial-investigation', `Commercial (${counts['commercial-investigation']})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setIntent(val)}
                className={`px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  intent === val ? 'bg-[#6B1F2B] text-white' : 'text-[#2B1B1B]/80 hover:bg-[#FFF0F0]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <EvidenceStatusText tier="verified" />
        </div>

        {/* Proportional Search Intent Bar */}
        <div className="flex items-center gap-3 text-[11px] portfolio-tabular">
          <span className="font-semibold text-[#6B1F2B] shrink-0">Proporsi Intent:</span>
          <div className="flex-1 h-2.5 bg-[#FFFDF8] overflow-hidden flex">
            <div
              style={{ width: `${(counts.informational / total) * 100}%` }}
              className="bg-[#052C65] transition-all duration-300"
              title="Informational"
            />
            <div
              style={{ width: `${(counts['how-to'] / total) * 100}%` }}
              className="bg-[#6B1F2B] transition-all duration-300"
              title="How-To"
            />
            <div
              style={{ width: `${(counts.recipe / total) * 100}%` }}
              className="bg-[#2D6E26] transition-all duration-300"
              title="Recipe"
            />
            <div
              style={{ width: `${(counts['commercial-investigation'] / total) * 100}%` }}
              className="bg-[#D97706] transition-all duration-300"
              title="Commercial Investigation"
            />
          </div>
          <span className="text-[#2B1B1B]/70 hidden sm:inline">
            Volume Planner: Menunggu Ekspor Tim
          </span>
        </div>
      </div>

      {/* Ruled Editorial Table */}
      <div className="overflow-y-auto pf-scroll-subtle border-b border-[#6B1F2B]/15 flex-1 min-h-0">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#6B1F2B]/20 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
              <th className="py-2 px-3 font-bold">Focus Keyword (Kode Strategi)</th>
              <th className="py-2 px-3 font-bold hidden sm:table-cell">Intent · Usia</th>
              <th className="py-2 px-3 font-bold">Target SKU Tautan</th>
              <th className="py-2 px-3 font-bold hidden md:table-cell">Status &amp; Metrik Planner</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.focusKeyword}
                className="border-b last:border-b-0 border-[#6B1F2B]/10 hover:bg-[#FFFDF8]/70"
              >
                <td className="py-2.5 px-3 font-semibold text-[#2B1B1B]">
                  {row.focusKeyword}
                  <span className="block text-[11px] font-normal text-[#2B1B1B]/62">
                    Kategori: {row.category}
                  </span>
                </td>
                <td className="py-2.5 px-3 hidden sm:table-cell text-xs text-[#052C65] font-medium">
                  {row.intent} · {row.targetAge}
                </td>
                <td className="py-2.5 px-3 text-xs text-[#2B1B1B]/85">{row.suggestedProduct}</td>
                <td className="py-2.5 px-3 hidden md:table-cell text-[11px]">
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

const ARCH_NODES = [
  {
    id: 'frontend',
    code: '01',
    short: 'React + Prerender',
    label: 'Storefront React 19 & Static HTML Prerender',
    tech: 'React 19 · Vite · scripts/prerender.ts',
    coords: { x: 100, y: 58 },
    equivalent: 'Menggantikan WordPress Theme & Cache Plugin secara native',
    proof: [
      'Setiap rute publik (/shop, /product/*, /artikel/*, /filosofi) dirender menjadi HTML statis saat build sehingga perayap Google langsung membaca konten penuh.',
      'Katalog 12 varian / 24 SKU + Kalkulator Gizi + Kuis MPASI berjalan interaktif tanpa plugin eksternal.',
    ],
  },
  {
    id: 'vercel',
    code: '02',
    short: 'Vercel + Cron',
    label: 'Vercel Edge Runtime & Scheduled Cron',
    tech: 'vercel.json · /api/cron-publish · 08:00 WIB',
    coords: { x: 260, y: 58 },
    equivalent: 'Menggantikan WP-Cron dan server hosting terpisah',
    proof: [
      'Menjalankan siklus harian otomatis pada jadwal 08.00 WIB dengan penganggaran eksekusi dinamis.',
      'Mengelola routing bersih (cleanUrls) dan header caching publik tanpa mengekspos kunci server.',
    ],
  },
  {
    id: 'notion',
    code: '03',
    short: 'Notion + Redis',
    label: 'Notion Headless CMS & Upstash Redis Locks',
    tech: 'Notion Database · Upstash Redis KV',
    coords: { x: 420, y: 58 },
    equivalent: 'Menggantikan database MySQL artikel & locking publikasi editorial',
    proof: [
      'Artikel tim dan antrean AI tersimpan rapi di Notion CMS, sementara Upstash Redis menjaga kunci antrean harian dan snapshot naskah asli.',
      'Melindungi revisi manusia melalui validasi stempel waktu sebelum penulisan ulang.',
    ],
  },
  {
    id: 'gemini',
    code: '04',
    short: 'Gemini Engine',
    label: 'Hybrid Editorial & Safety QC Engine',
    tech: 'server/editorial/* · IDAI/WHO Safety Gate',
    coords: { x: 260, y: 158 },
    equivalent: 'Menggantikan skor konten RankMath/Yoast + skrining konsistensi gaya',
    proof: [
      'Menjalankan koreksi EYD, suara Bunda, verifikasi tautan internal, dan safety gate bahan berisiko bayi (<12 bulan) secara otonom.',
      'Akses model diproksi ketat dari server; presentasi tidak pernah menampilkan secret key.',
    ],
  },
  {
    id: 'seo',
    code: '05',
    short: 'SEO & Sitemap',
    label: 'Technical SEO & Dynamic XML Sitemap',
    tech: 'src/lib/seo.ts · sitemapCore.ts · /api/sitemap',
    coords: { x: 100, y: 158 },
    equivalent: 'Memenuhi Sitemap XML, Schema JSON-LD, Canonical & Robots.txt',
    proof: [
      'Menyuntikkan Schema.org Organization, WebSite, Product/AggregateOffer, BlogPosting, & BreadcrumbList.',
      'Mengecualikan rute akademik /portfolio lewat noindex, nofollow dan tidak memasukkannya ke sitemap.',
    ],
  },
  {
    id: 'analytics',
    code: '06',
    short: 'GA4 / GSC Hooks',
    label: 'Measurement Hooks (GA4 & Search Console)',
    tech: 'src/lib/analytics.ts · index.html Verification',
    coords: { x: 420, y: 158 },
    equivalent: 'Lapisan telemetri event e-commerce & verifikasi pemilik domain',
    proof: [
      'Hook event GA4 aktif untuk view_item_list, select_item, matchmaker, & nutrition calculator.',
      'Catatan Kejujuran: kode tracking terpasang, sedangkan tangkapan layar properti GA4 & GSC tetap berstatus Menunggu Bukti Tim.',
    ],
  },
] as const;

/**
 * SLIDE 10 — Interactive Custom Technical Architecture Diagram
 * Deep Navy keynote blueprint exploring real system connections without exposing secrets.
 */
export const Slide10TechFoundation: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const [selectedId, setSelectedId] = useState<(typeof ARCH_NODES)[number]['id']>('frontend');
  const active = ARCH_NODES.find((n) => n.id === selectedId) || ARCH_NODES[0];
  const showInspector = revealAll || narrativeStep >= 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0 items-center" data-interactive="true">
      {/* Left Interactive SVG Topology Diagram */}
      <div className="lg:col-span-6 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-[#BCE4F4]/90">
          <span>Klik node sistem untuk memeriksa koneksi nyata</span>
          <span className="font-mono text-[#FFD84D]">https://sobatbunda.vercel.app</span>
        </div>

        <div className="bg-[#031D44] border border-[#BCE4F4]/25 p-4">
          <svg viewBox="0 0 520 220" className="w-full h-auto" role="img" aria-label="Diagram arsitektur sistem SobatBunda">
            {/* Animated System Connections */}
            <AnimatedSvgPath d="M100 58 L260 58" stroke="#BCE4F4" strokeWidth={2} strokeDasharray="5 4" />
            <AnimatedSvgPath d="M260 58 L420 58" stroke="#BCE4F4" strokeWidth={2} strokeDasharray="5 4" delay={0.1} />
            <AnimatedSvgPath d="M100 58 L100 158" stroke="#FCC4C4" strokeWidth={2} strokeDasharray="5 4" delay={0.15} />
            <AnimatedSvgPath d="M260 58 L260 158" stroke="#FFD84D" strokeWidth={2} strokeDasharray="5 4" delay={0.2} />
            <AnimatedSvgPath d="M420 58 L260 158" stroke="#FFD84D" strokeWidth={2} strokeDasharray="5 4" delay={0.25} />
            <AnimatedSvgPath d="M100 158 L420 158" stroke="#BCE4F4" strokeWidth={1.6} strokeDasharray="4 4" delay={0.3} />

            {ARCH_NODES.map((node) => {
              const isSelected = node.id === active.id;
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
                  aria-label={`Pilih node arsitektur ${node.label}`}
                >
                  <rect
                    x={node.coords.x - 68}
                    y={node.coords.y - 26}
                    width="136"
                    height="52"
                    rx="6"
                    fill={isSelected ? '#BCE4F4' : '#052C65'}
                    stroke={isSelected ? '#FFD84D' : '#BCE4F4'}
                    strokeWidth={isSelected ? 2.5 : 1.3}
                  />
                  <text
                    x={node.coords.x}
                    y={node.coords.y - 4}
                    textAnchor="middle"
                    fill={isSelected ? '#052C65' : '#FFD84D'}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {node.code} · {node.short}
                  </text>
                  <text
                    x={node.coords.x}
                    y={node.coords.y + 12}
                    textAnchor="middle"
                    fill={isSelected ? '#031D44' : '#FFFDF8'}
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

        <p className="text-[11px] text-[#BCE4F4]/75">
          Keamanan Konfigurasi: API key Gemini, Notion token, dan kredensial Redis terisolasi di environment server.
        </p>
      </div>

      {/* Right Technical Proof Inspector (Stage 1) */}
      <NarrativeStage
        visible={showInspector}
        direction="left"
        className="lg:col-span-6 bg-[#031D44] border-t-2 border-[#FFD84D] p-5 sm:p-6 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <EvidenceStatusText tier="verified" dark />
          <h2 className="portfolio-display text-2xl font-bold text-white">
            {active.code}. {active.label}
          </h2>
          <p className="text-xs font-mono text-[#BCE4F4]">{active.tech}</p>
          <p className="text-xs sm:text-sm font-semibold text-[#FFD84D]">
            Ekuivalensi Akademik: {active.equivalent}
          </p>
          <ul className="space-y-2.5 text-sm text-[#FFFDF8]/90 leading-relaxed pt-2 border-t border-[#BCE4F4]/20">
            {active.proof.map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <ArrowRight className="w-4 h-4 text-[#BCE4F4] mt-1 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-3 border-t border-[#BCE4F4]/20 text-[11px] text-[#BCE4F4]/80 flex flex-wrap justify-between gap-2">
          <span>Adaptasi Jujur: Non-WordPress Native Engineering</span>
          <span className="font-mono text-[#FFD84D]">vercel.json + server.ts + seo.ts</span>
        </div>
      </NarrativeStage>
    </div>
  );
};

const EDITORIAL_PILLARS = [
  {
    code: '01 · Gizi & Pencegahan',
    title: 'Nutrisi Bayi (Zat Besi, DHA, Albumin, Kalsium)',
    detail:
      'Menjelaskan peran protein hewani berbasis IDAI/WHO dan menautkannya ke varian relevan (Hati Ayam, Kembung, Gabus, Teri Nasi).',
  },
  {
    code: '02 · Dapur Praktis',
    title: 'Resep MPASI & Padu Padan (6M–12M+)',
    detail:
      'Panduan bubur saring, nasi tim, hingga finger food bola nasi untuk praktik takaran 1–2 sendok produk.',
  },
  {
    code: '03 · Masalah Harian',
    title: 'Tips Bunda & Penanganan GTM Tanpa Stres',
    detail:
      'Membahas feeding rules, naik tekstur 8M+, penyimpanan food prep 30 hari, serta menghadapi fase tutup mulut.',
  },
  {
    code: '04 · Edukasi Keamanan',
    title: 'Parenting & Standar Dapur Produk SobatBunda',
    detail:
      'Membedakan tekstur Abon 6M+ vs Kremesan 8M+, standar 0% MSG sintetis, dan prinsip meja makan bebas gawai.',
  },
];

const PIPELINE_WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Naskah Manusia / Antrean Keyword',
    detail:
      'Anggota menaruh naskah berstatus Ready for AI Edit di Notion, atau sistem memilih fokus keyword unik terkurasi.',
  },
  {
    step: '02',
    title: 'Arsip Asli & Concurrency Guard',
    detail:
      'Naskah asli dikunci & diarsipkan (KV + blok inline Notion) disertai verifikasi stempel waktu & sidik blok pasca-arsip agar revisi manusia tidak tertimpa.',
  },
  {
    step: '03',
    title: 'AI Proofreading & Suara Bunda',
    detail:
      'Gemini merapikan tata bahasa EYD, struktur H2/H3, kata sapaan "Bunda", serta menjaga maksud asli penulis.',
  },
  {
    step: '04',
    title: 'SEO & Verified Internal Linking',
    detail:
      'internalLinkRegistry.ts menanam tautan internal khusus ke URL produk & artikel terbit yang valid tanpa broken link.',
  },
  {
    step: '05',
    title: 'Autonomous Self-Correction & Medical Gate',
    detail:
      'Memperbaiki panjang kata/tautan secara mandiri, sekaligus menahan klaim medis berisiko (mis. madu <12 bulan). AI QC membantu penyaringan editorial — bukan pengganti dokter anak/ahli gizi.',
  },
  {
    step: '06',
    title: 'Notion CMS Staged Publish & Cron 08.00 WIB',
    detail:
      'Pembaruan bertahap dengan rollback aman konkurensi sebelum terbit 1 edisi per hari pada pukul 08.00 WIB.',
  },
];

/**
 * SLIDE 11 — Blog Strategy & Animated Hybrid Editorial Workflow
 */
export const Slide11BlogStrategy: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const showPipeline = revealAll || narrativeStep >= 1;
  const showBoundary = revealAll || narrativeStep >= 2;
  const currentStage = PIPELINE_WORKFLOW_STAGES[activeStageIdx] || PIPELINE_WORKFLOW_STAGES[0];

  return (
    <div className="flex flex-col justify-between gap-4 h-full min-h-0" data-interactive="true">
      {/* Top 4 Editorial Pillars Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-[#6B1F2B]/15 pb-3.5 shrink-0">
        {EDITORIAL_PILLARS.map((pillar) => (
          <div key={pillar.code} className="space-y-1">
            <p className="text-[11px] font-bold text-[#6B1F2B]">{pillar.code}</p>
            <h3 className="portfolio-display text-sm sm:text-base font-bold text-[#052C65] leading-snug">
              {pillar.title}
            </h3>
            <p className="text-xs text-[#2B1B1B]/78 leading-relaxed">{pillar.detail}</p>
          </div>
        ))}
      </div>

      {/* Animated Manuscript Pipeline Demonstration (Stage 1) */}
      <NarrativeStage
        visible={showPipeline}
        className="flex-1 flex flex-col justify-between gap-3 bg-[#EAF7FC]/65 border-t-2 border-[#052C65] p-4 sm:p-5 min-h-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
              Simulasi Alur Kerja Editorial Hibrida (Klik Tahap Naskah)
            </span>
            <h3 className="portfolio-display text-lg sm:text-xl font-bold text-[#052C65]">
              Dari Naskah Mentah hingga Terbit Otonom Terlindungi
            </h3>
          </div>
          <EvidenceStatusText tier="verified" />
        </div>

        {/* Interactive 6-Node Animated Flow */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {PIPELINE_WORKFLOW_STAGES.map((st, idx) => {
            const selected = idx === activeStageIdx;
            const passed = idx < activeStageIdx;
            return (
              <button
                key={st.step}
                type="button"
                onClick={() => setActiveStageIdx(idx)}
                className={`text-left p-2.5 border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#052C65] text-white border-[#052C65]'
                    : passed
                    ? 'bg-[#FFFDF8] text-[#052C65] border-[#052C65]/40'
                    : 'bg-[#FFFDF8]/75 text-[#2B1B1B]/78 border-[#052C65]/15 hover:bg-white'
                }`}
              >
                <span
                  className={`text-[10px] font-bold portfolio-tabular ${
                    selected ? 'text-[#BCE4F4]' : 'text-[#6B1F2B]'
                  }`}
                >
                  Tahap {st.step}
                </span>
                <p className="portfolio-display text-xs font-bold mt-0.5 leading-snug">
                  {st.title}
                </p>
              </button>
            );
          })}
        </div>

        <div className="bg-[#FFFDF8] p-3.5 border border-[#052C65]/15 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 max-w-3xl">
            <p className="text-xs font-bold text-[#6B1F2B]">
              Tahap {currentStage.step}: {currentStage.title}
            </p>
            <p className="text-xs sm:text-sm text-[#2B1B1B]/88 leading-relaxed">
              {currentStage.detail}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setActiveStageIdx((prev) => (prev + 1) % PIPELINE_WORKFLOW_STAGES.length)
            }
            className="px-3 py-1.5 text-xs font-bold bg-[#6B1F2B] text-white hover:bg-[#4E151E] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            Lanjut Simulasi →
          </button>
        </div>

        {/* Boundary Warning (Stage 2) */}
        <NarrativeStage
          visible={showBoundary}
          className="pt-2 border-t border-[#052C65]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#052C65]"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#2D6E26] shrink-0" />
            Batasan Etis: Kontrol Kualitas AI berfungsi sebagai penyaring struktur &amp; keamanan awal — tidak menggantikan keahlian dokter anak maupun ahli gizi klinis.
          </span>
          <span className="font-mono">32 Automated Regression Tests</span>
        </NarrativeStage>
      </NarrativeStage>
    </div>
  );
};

/**
 * SLIDE 12 — Blog Content Showcase (Live Dynamic Published Article Anthology)
 */
export const Slide12BlogShowcase: React.FC<SlideRenderProps> = ({
  onOpenLightbox,
  liveArticles,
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

  return (
    <div className="flex flex-col h-full min-h-0 gap-3.5" data-interactive="true">
      {/* Category Tabs + Live Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#6B1F2B]/15 pb-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-1 bg-[#FFFDF8] p-1 border border-[#6B1F2B]/18">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          Menampilkan <AnimatedCounter value={filtered.length} /> dari{' '}
          <strong>{articles.length}</strong> artikel terbit aktif
        </span>
      </div>

      {/* Magazine Directory Split: List Index (Left) + Featured Article Spotlight (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        <div className="lg:col-span-6 divide-y divide-[#6B1F2B]/12 border-t border-b border-[#6B1F2B]/15 overflow-y-auto pf-scroll-subtle pr-1">
          {filtered.map((art, idx) => {
            const selected = art.slug === spotlight?.slug;
            return (
              <button
                key={art.slug}
                type="button"
                onClick={() => setSelectedSlug(art.slug)}
                className={`w-full text-left py-2.5 px-3 transition-colors flex items-baseline gap-3 cursor-pointer ${
                  selected ? 'bg-[#6B1F2B] text-white' : 'hover:bg-[#FFFDF8] text-[#2B1B1B]'
                }`}
              >
                <span
                  className={`portfolio-tabular text-xs font-bold shrink-0 ${
                    selected ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="portfolio-display text-sm font-bold truncate">{art.title}</p>
                  <p
                    className={`text-[11px] truncate ${
                      selected ? 'text-[#FFFDF8]/75' : 'text-[#4E151E]/65'
                    }`}
                  >
                    {art.category} · {art.publishedDate} · {art.relatedProductSlugs?.slice(0, 2).join(', ') || 'Edukasi Umum'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {spotlight && (
          <div className="lg:col-span-6 bg-[#FFFDF8] border-t-2 border-[#6B1F2B] p-5 flex flex-col justify-between gap-3.5 overflow-y-auto pf-scroll-subtle">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#6B1F2B]">
                  {spotlight.category} · {spotlight.publishedDate}
                </span>
                <EvidenceStatusText tier="verified" />
              </div>

              <div className="aspect-[16/9] max-h-[190px] w-full overflow-hidden bg-[#FFF7E8]">
                <img
                  src={resolveSectionImage(spotlight.coverImage, spotlight.category)}
                  alt={spotlight.coverImageAlt || spotlight.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <h3 className="portfolio-display text-xl font-bold text-[#2B1B1B] leading-snug">
                {spotlight.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#2B1B1B]/80 leading-relaxed">
                {spotlight.excerpt}
              </p>
            </div>

            <div className="pt-3 border-t border-[#6B1F2B]/14 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[#052C65] truncate max-w-[260px]">
                /artikel/{spotlight.slug}
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    title: spotlight.title,
                    subtitle: `${spotlight.category} · Terbit ${spotlight.publishedDate} · /artikel/${spotlight.slug}`,
                    tier: 'verified',
                    image: resolveSectionImage(spotlight.coverImage, spotlight.category),
                    bodyParagraphs: [
                      spotlight.excerpt,
                      spotlight.highlightedTip ? `Tips Inti Artikel: "${spotlight.highlightedTip}"` : '',
                      `Tautan Internal SKU Terpasang: ${
                        spotlight.relatedProductSlugs?.length
                          ? spotlight.relatedProductSlugs.join(', ')
                          : 'Terhubung via rekomendasi kontekstual katalog'
                      }.`,
                    ].filter(Boolean),
                    metaPairs: [
                      { label: 'SEO Title', value: spotlight.seoTitle || spotlight.title },
                      { label: 'Slug Kanonikal', value: `/artikel/${spotlight.slug}` },
                      { label: 'Status Editorial', value: `${spotlight.status} (${spotlight.source})` },
                    ],
                  })
                }
                className="px-3.5 py-2 bg-[#6B1F2B] text-white font-bold hover:bg-[#4E151E] transition-colors cursor-pointer"
              >
                Buka Pratinjau Lengkap →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * SLIDE 13 — Technical SEO, Internal Linking & Indexing Audit
 */
export const Slide13TechnicalSeoAudit: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  onOpenLightbox,
  liveArticles,
}) => {
  const articleCount = getVerifiedArticlePortfolio(liveArticles).length;
  const showTable = revealAll || narrativeStep >= 1;

  const auditRows = [
    {
      item: 'Struktur URL Kanonikal Bersih',
      impl: '/artikel/[slug], /product/[slug], /shop/[kategori], cleanUrls: true di Vercel',
      status: 'verified' as const,
    },
    {
      item: 'Pre-rendering HTML Statis & Meta Tag SEO',
      impl: 'scripts/prerender.ts merender HTML penuh + Title, Meta Description & OpenGraph',
      status: 'verified' as const,
    },
    {
      item: 'Dynamic XML Sitemap & Isolasi Portofolio',
      impl: `api/sitemap menghimpun 14 halaman statis + 12 produk + ${articleCount} artikel terbit (kecuali /portfolio)`,
      status: 'verified' as const,
    },
    {
      item: 'Structured Data Schema.org JSON-LD',
      impl: 'Organization, WebSite, Product/AggregateOffer, BlogPosting, & BreadcrumbList di seo.ts',
      status: 'verified' as const,
    },
    {
      item: 'Internal Link Registry Terverifikasi',
      impl: 'Katalog produk & daftar artikel ditautkan otomatis tanpa tautan 404',
      status: 'verified' as const,
    },
    {
      item: 'Tag Verifikasi Google Search Console',
      impl: 'Meta google-site-verification aktif di index.html & HTML prerendered',
      status: 'verified' as const,
    },
    {
      item: 'Bukti Indeksasi & Impresi GSC Live',
      impl: 'Tangkapan layar Coverage / Performance dari dashboard Google Search Console',
      status: 'pending' as const,
    },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      {/* Top Readiness Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center border-b border-[#6B1F2B]/15 pb-3.5 shrink-0">
        <div className="lg:col-span-7 space-y-1.5">
          <MaskedHeadline as="h2" className="portfolio-display text-2xl font-bold text-[#2B1B1B]">
            6 dari 7 fondasi Technical SEO sudah berjalan di produksi.
          </MaskedHeadline>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/78">
            Satu komponen terakhir—tangkapan layar indeksasi dan impresi Search Console aktual—dipisahkan
            secara jujur sampai ekspor resmi diunggah tim.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col items-end gap-2">
          <div className="w-full h-3 bg-[#FFFDF8] border border-[#6B1F2B]/15 overflow-hidden flex">
            <div className="bg-[#2D6E26] h-full" style={{ width: '85.7%' }} />
            <div className="bg-[#FCC4C4] h-full" style={{ width: '14.3%' }} />
          </div>
          <div className="w-full flex items-center justify-between text-xs portfolio-tabular">
            <span className="font-semibold text-[#2D6E26]">85.7% Infrastruktur Aktif</span>
            <button
              type="button"
              onClick={() =>
                onOpenLightbox({
                  title: 'Permintaan Lampiran Bukti Google Search Console',
                  subtitle: 'Checklist Pengunggahan Bukti Teknis SEO untuk Sidang',
                  tier: 'pending',
                  bodyParagraphs: [
                    '1. Tab Sitemaps: menunjukkan sitemap.xml berhasil dibaca tanpa error.',
                    '2. Tab Pages / Indexing: menunjukkan jumlah URL terindeks aktual.',
                    '3. Tab Performance: menunjukkan klik & impresi query organik aktual.',
                  ],
                })
              }
              className="font-bold text-[#6B1F2B] underline underline-offset-4 cursor-pointer"
            >
              Checklist Bukti GSC →
            </button>
          </div>
        </div>
      </div>

      {/* Audit Ledger (Stage 1) */}
      <NarrativeStage
        visible={showTable}
        className="overflow-y-auto pf-scroll-subtle border-b border-[#6B1F2B]/15 flex-1 min-h-0"
      >
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#6B1F2B]/20 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
              <th className="py-2.5 px-3 font-bold">Kriteria Technical SEO</th>
              <th className="py-2.5 px-3 font-bold">Implementasi Nyata di SobatBunda</th>
              <th className="py-2.5 px-3 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {auditRows.map((row) => (
              <tr key={row.item} className="border-b last:border-b-0 border-[#6B1F2B]/10">
                <td className="py-2.5 px-3 font-bold text-[#052C65]">{row.item}</td>
                <td className="py-2.5 px-3 text-xs text-[#2B1B1B]/82">{row.impl}</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {row.status === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6E26]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1F2B]">
                      <Clock className="w-3.5 h-3.5" /> Menunggu Upload Tim
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </NarrativeStage>
    </div>
  );
};
