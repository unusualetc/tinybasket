import React, { useMemo, useState } from 'react';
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
 * SLIDE 11 — Editorial Engine (V2-Lite .s4 Signature Composition + 6-Stage Safeties Modal)
 */
const PIPELINE_WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Naskah Manusia / Antrean Topik',
    detail: 'Naskah antrean di Notion atau pilihan fokus topik terkurasi disiapkan sebelum jadwal terbit.',
  },
  {
    step: '02',
    title: 'Arsip Asli & Pengaman Revisi',
    detail: 'Versi asli penulis diamankan otomatis agar suntingan manusia tetap terjaga dan tidak tertimpa.',
  },
  {
    step: '03',
    title: 'Penyuntingan Bahasa & Suara Bunda',
    detail: 'Asisten sunting merapikan EYD, subjudul bacaan, dan sapaan hangat tanpa mengubah niat penulis.',
  },
  {
    step: '04',
    title: 'SEO & Tautan Katalog Terverifikasi',
    detail: 'Sistem tautan internal mengarahkan bacaan hanya ke produk dan artikel aktif tanpa tautan rusak.',
  },
  {
    step: '05',
    title: 'Saringan Medis & Cek Rujukan',
    detail: 'Mendeteksi topik berisiko bayi di bawah 12 bulan serta memverifikasi tautan rujukan WHO dan IDAI.',
  },
  {
    step: '06',
    title: 'Terbit Terjadwal · 08.00 WIB',
    detail: 'Satu artikel terbit rapi setiap pagi di /artikel/[slug] tanpa risiko publikasi ganda.',
  },
];

export const Slide11BlogStrategy: React.FC<SlideRenderProps> = ({
  flowRunning = false,
  onRunFlow,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <div className="section-head">
        <div>
          <div className="kicker">03 / Editorial engine</div>
          <h2>
            A Fresh Article
            <br />
            Every Morning
          </h2>
          <div className="subline">Alur redaksi di balik layar — dari draf tim hingga terbit tiap pagi.</div>
        </div>
      </div>

      <div className="flowpath">
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <path
            className="route-line"
            d="M125 72 C200 72 290 128 375 128 S540 72 625 72 S790 128 875 128"
          />
          <path
            className="route-active"
            pathLength={100}
            d="M125 72 C200 72 290 128 375 128 S540 72 625 72 S790 128 875 128"
          />
        </svg>

        <div className="flow-nodes">
          <div className="node" style={{ '--i': 0 } as React.CSSProperties}>
            <div className="roundnode">
              <svg className="icon" viewBox="0 0 24 24">
                <path d="M6 2h8l4 4v16H6z M14 2v5h5 M9 12h6 M9 16h6" />
              </svg>
            </div>
            Notion
          </div>
          <div className="node" style={{ '--i': 1 } as React.CSSProperties}>
            <div className="roundnode">
              <svg className="icon" viewBox="0 0 24 24">
                <path d="M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7z" />
              </svg>
            </div>
            AI Editor
          </div>
          <div className="node" style={{ '--i': 2 } as React.CSSProperties}>
            <div className="roundnode">
              <svg className="icon" viewBox="0 0 24 24">
                <path d="M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z M8 12l3 3 5-6" />
              </svg>
            </div>
            QC &amp; Safety
          </div>
          <div className="node" style={{ '--i': 3 } as React.CSSProperties}>
            <div className="roundnode">
              <svg className="icon" viewBox="0 0 24 24">
                <path d="M3 12l18-9-7 18-3-8z M11 13L21 3" />
              </svg>
            </div>
            Publish
          </div>
        </div>
      </div>

      <div className="run-controls" data-interactive="true">
        <button type="button" className="run" onClick={onRunFlow}>
          {flowRunning ? 'Ulangi alur ↻' : 'Jalankan alur →'}
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="sb-quiet-action text-[#BCE4F4]"
        >
          Detail 6 Tahap &amp; Safety Gate ↗
        </button>
      </div>

      <div className="schedule">
        <strong>08.00 WIB</strong>
        <span>Daily publishing schedule</span>
      </div>

      <KeynoteModal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        kicker="Arsitektur Hibrida Notion + Gemini QC"
        title="6 Tahap Otomatisasi Editorial & Batas Medis"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PIPELINE_WORKFLOW_STAGES.map((st) => (
              <div key={st.step} className="border-t-2 border-[#052C65] pt-2.5 space-y-1">
                <span className="text-xs font-bold text-[#6B1F2B] portfolio-tabular">
                  Tahap {st.step}
                </span>
                <h4 className="portfolio-display text-base font-bold text-[#052C65]">{st.title}</h4>
                <p className="text-xs text-[#2B1B1B]/82 leading-relaxed">{st.detail}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-[#6B1F2B]/20 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#052C65]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <ShieldCheck className="w-4 h-4 text-[#2D6E26]" />
              AI QC adalah penyaring editorial — bukan pengganti dokter anak maupun ahli gizi klinis.
            </span>
            <span className="font-semibold text-[#6B1F2B]">Tervalidasi Aman &amp; Terbit Terjadwal</span>
          </div>
        </div>
      </KeynoteModal>
    </>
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
