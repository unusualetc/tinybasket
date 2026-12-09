import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw, X } from 'lucide-react';
import { getVerifiedArticlePortfolio } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

export type IngredientId =
  | 'keyword'
  | 'onpage'
  | 'linking'
  | 'technical'
  | 'content'
  | 'monitoring';

interface KitchenIngredient {
  id: IngredientId;
  no: string;
  label: string;
  side: 'left' | 'right';
  x: number;
  y: number;
  dx: number;
  dy: number;
  tiltDeg: number;
  enterFrom: { x: number; y: number };
  enterDelayMs: number;
  accentColor: string;
  secondaryColor: string;
  outlineColor: string;
  particleShape: 'grain' | 'flake' | 'bead' | 'pearl' | 'leaf' | 'crystal';
  phrases: string[];
  recipeNote: string;
  implementationStatus: 'Implemented' | 'Active + Scheduled';
  evidenceParagraphs: string[];
  evidenceMeta: Array<{ label: string; value: string }>;
  actionLink?: { label: string; href: string };
}

const POUR_DURATION_MS = 2350;
const LAND_TIME_MS = 1150;

const KITCHEN_INGREDIENTS: KitchenIngredient[] = [
  {
    id: 'keyword',
    no: '01',
    label: 'Keyword Research',
    side: 'left',
    x: 155,
    y: 112,
    dx: 281,
    dy: 66,
    tiltDeg: 48,
    enterFrom: { x: -110, y: -60 },
    enterDelayMs: 680,
    accentColor: '#F3C76E',
    secondaryColor: '#FCE6A6',
    outlineColor: '#6B1F2B',
    particleShape: 'grain',
    phrases: [
      'Search intent mapping',
      'Primary & secondary keywords',
      'Topic clustering',
      'Overlap prevention',
    ],
    recipeNote:
      'Klaster kata kunci MPASI dipetakan per intensi agar setiap artikel tidak saling tumpang tindih.',
    implementationStatus: 'Implemented',
    evidenceParagraphs: [
      'Implementasi aktif pada modul server/editorial/keywordStrategy.ts: memetakan klaster kata kunci ke intensi Informational, How-To, Recipe, dan Commercial Investigation serta menyematkan deteksi kemiripan Jaccard (>= 0.55) guna mencegah duplikasi topik.',
      'Pada skema artikel (src/lib/articlesData.ts & portfolioData.ts), setiap topik menyimpan focusKeyword dan secondaryKeywords. Volume pencarian serta CPC Google Keyword Planner tetap dipisahkan sebagai data yang menunggu ekspor resmi tim.',
    ],
    evidenceMeta: [
      { label: 'Status', value: 'Implemented in Codebase' },
      { label: 'Bukti Modul', value: 'keywordStrategy.ts' },
      { label: 'Data Volume', value: 'Menunggu Ekspor Keyword Planner' },
    ],
  },
  {
    id: 'onpage',
    no: '02',
    label: 'On-Page SEO',
    side: 'left',
    x: 125,
    y: 250,
    dx: 311,
    dy: -72,
    tiltDeg: 48,
    enterFrom: { x: -135, y: 0 },
    enterDelayMs: 790,
    accentColor: '#FCC4C4',
    secondaryColor: '#F59A9A',
    outlineColor: '#6B1F2B',
    particleShape: 'flake',
    phrases: [
      'SEO title & meta',
      'H1, H2, H3 hierarchy',
      'Clean URL slugs',
      'Alt text & placement',
    ],
    recipeNote:
      'Judul, hierarki heading, slug bersih, dan alt text menjaga relevansi serta keterbacaan.',
    implementationStatus: 'Implemented',
    evidenceParagraphs: [
      'Terverifikasi aktif di src/lib/seo.ts dan server/editorial/qualityControl.ts: setiap halaman blog menggunakan seoTitle, seoDescription, slug kanonikal (/artikel/[slug]), struktur heading H1–H3, penempatan kata kunci alami, serta atribut coverImageAlt.',
      'Anda dapat memeriksa struktur halaman aktual secara langsung pada rute blog /artikel.',
    ],
    evidenceMeta: [
      { label: 'Status', value: 'Implemented in Production' },
      { label: 'Pola Slug', value: '/artikel/[slug]' },
      { label: 'Bukti Modul', value: 'seo.ts · qualityControl.ts' },
    ],
    actionLink: { label: 'Buka Blog /artikel', href: '/artikel' },
  },
  {
    id: 'linking',
    no: '03',
    label: 'Internal Linking',
    side: 'left',
    x: 165,
    y: 388,
    dx: 271,
    dy: -210,
    tiltDeg: 48,
    enterFrom: { x: -110, y: 72 },
    enterDelayMs: 900,
    accentColor: '#BCE4F4',
    secondaryColor: '#76BEE0',
    outlineColor: '#052C65',
    particleShape: 'bead',
    phrases: [
      'Related articles',
      'Product recommendations',
      'Article-to-category links',
      'Link validation',
    ],
    recipeNote:
      'Tautan antarkonten dan rekomendasi produk menghubungkan pembaca edukasi menuju katalog secara alami.',
    implementationStatus: 'Implemented',
    evidenceParagraphs: [
      'Terverifikasi aktif di server/editorial/internalLinkRegistry.ts: membangun daftar rute valid untuk halaman statis (/shop, /shop/kremesan, /shop/abon, /bandingkan), 12 produk (/product/[slug]), dan artikel terbit.',
      'Validasi internal link memastikan setiap rekomendasi produk atau tautan kategori di dalam artikel mengarah ke URL kanonikal yang benar tanpa broken link.',
    ],
    evidenceMeta: [
      { label: 'Status', value: 'Implemented in Codebase' },
      { label: 'Cakupan Tautan', value: 'Artikel · 12 SKU · Kategori' },
      { label: 'Bukti Modul', value: 'internalLinkRegistry.ts' },
    ],
  },
  {
    id: 'technical',
    no: '04',
    label: 'Technical SEO',
    side: 'right',
    x: 1045,
    y: 112,
    dx: -281,
    dy: 66,
    tiltDeg: -48,
    enterFrom: { x: 110, y: -60 },
    enterDelayMs: 740,
    accentColor: '#052C65',
    secondaryColor: '#BCE4F4',
    outlineColor: '#052C65',
    particleShape: 'pearl',
    phrases: [
      'XML Sitemap & Robots.txt',
      'Canonical URLs',
      'BlogPosting schema',
      'Prerender indexability',
    ],
    recipeNote:
      'Sitemap, robots, kanonikal, schema BlogPosting, dan prerender menyiapkan halaman mudah dirayapi.',
    implementationStatus: 'Implemented',
    evidenceParagraphs: [
      'Terverifikasi aktif di repository: public/sitemap.xml & api/sitemap.ts, public/robots.txt (mengizinkan perayapan publik dan memblokir /api/), buildCanonicalUrl serta generateArticleSchema (@type BlogPosting JSON-LD) di src/lib/seo.ts.',
      'Skrip scripts/prerender.ts menghasilkan 52 rute HTML statis saat build agar konten blog dan produk langsung terbaca mesin pencari, sementara /portfolio diisolasi dengan tag noindex.',
    ],
    evidenceMeta: [
      { label: 'Status', value: 'Implemented & Prerendered' },
      { label: 'Output Build', value: '52 Rute HTML Statis' },
      { label: 'Schema Aktif', value: 'BlogPosting · Product' },
    ],
    actionLink: { label: 'Lihat /sitemap.xml', href: '/sitemap.xml' },
  },
  {
    id: 'content',
    no: '05',
    label: 'Content Strategy',
    side: 'right',
    x: 1075,
    y: 250,
    dx: -311,
    dy: -72,
    tiltDeg: -48,
    enterFrom: { x: 135, y: 0 },
    enterDelayMs: 850,
    accentColor: '#85A78B',
    secondaryColor: '#B8D4BD',
    outlineColor: '#052C65',
    particleShape: 'leaf',
    phrases: [
      'Educational-first',
      'MPASI pillars',
      'Credible health refs',
      'Readability & quality',
    ],
    recipeNote:
      'Konten mengutamakan edukasi MPASI berbasis rujukan kesehatan kredibel yang jelas dibaca orang tua.',
    implementationStatus: 'Implemented',
    evidenceParagraphs: [
      'Terverifikasi pada pilar konten SobatBunda (Nutrisi Bayi, Resep MPASI, Tips Bunda, dan Produk SobatBunda) yang mengedepankan edukasi sebelum rekomendasi produk serta keterbacaan ramah orang tua.',
      'Rujukan kesehatan dari domain tepercaya (IDAI, WHO, Kemenkes, AAP) diperiksa di server/editorial/referenceVerifier.ts dan qualityControl.ts. Pengungkapan akademik: alur editorial memadukan kurasi manusia dan asistensi AI—bukan pengganti dokter anak dan tanpa klaim kepengarangan medis.',
    ],
    evidenceMeta: [
      { label: 'Status', value: 'Implemented Workflow' },
      { label: 'Rujukan', value: 'IDAI · WHO · Kemenkes' },
      { label: 'Disclosure', value: 'Human + AI-Assisted' },
    ],
  },
  {
    id: 'monitoring',
    no: '06',
    label: 'Search Monitoring',
    side: 'right',
    x: 1035,
    y: 388,
    dx: -271,
    dy: -210,
    tiltDeg: -48,
    enterFrom: { x: 110, y: 72 },
    enterDelayMs: 960,
    accentColor: '#6B1F2B',
    secondaryColor: '#FCC4C4',
    outlineColor: '#6B1F2B',
    particleShape: 'crystal',
    phrases: [
      'Google Search Console',
      'Indexing monitoring',
      'Impressions, clicks & CTR',
      'Average position',
    ],
    recipeNote:
      'Search Console memantau status indeks, impresi, klik, CTR, dan posisi rata-rata secara berkala.',
    implementationStatus: 'Active + Scheduled',
    evidenceParagraphs: [
      'Fondasi teknis terpasang: tag meta google-site-verification aktif di index.html dan scripts/prerender.ts guna menghubungkan domain dengan Google Search Console.',
      'Aktivitas pemantauan lanjutan (status indexing coverage, impressions, clicks, CTR, dan average position) merupakan agenda evaluasi berkala setelah peluncuran—tim tidak memalsukan angka ranking atau trafik sebelum ekspor GSC resmi tersedia.',
    ],
    evidenceMeta: [
      { label: 'Verifikasi Site', value: 'Meta Tag Terpasang' },
      { label: 'Laporan GSC', value: 'Scheduled / Menunggu Ekspor' },
      { label: 'Metrik Fokus', value: 'Index · Clicks · CTR · Pos' },
    ],
    actionLink: { label: 'Cek /robots.txt', href: '/robots.txt' },
  },
];

function renderIngredientFill(item: KitchenIngredient) {
  switch (item.particleShape) {
    case 'grain':
      return (
        <g>
          <ellipse cx="-11" cy="8" rx="6" ry="3.5" fill={item.accentColor} transform="rotate(-18 -11 8)" />
          <ellipse cx="4" cy="4" rx="5.5" ry="3.2" fill={item.secondaryColor} transform="rotate(14 4 4)" />
          <ellipse cx="14" cy="11" rx="5.5" ry="3.4" fill={item.accentColor} transform="rotate(-8 14 11)" />
          <ellipse cx="-5" cy="18" rx="6" ry="3.5" fill={item.secondaryColor} transform="rotate(22 -5 18)" />
          <ellipse cx="9" cy="20" rx="5" ry="3" fill={item.accentColor} transform="rotate(-24 9 20)" />
          <ellipse cx="0" cy="-3" rx="4.5" ry="2.8" fill={item.accentColor} transform="rotate(8 0 -3)" />
        </g>
      );
    case 'flake':
      return (
        <g>
          <rect x="-15" y="4" width="12" height="6" rx="2.5" fill={item.accentColor} transform="rotate(-14 -9 7)" />
          <rect x="2" y="1" width="11" height="5.5" rx="2.5" fill={item.secondaryColor} transform="rotate(18 7 4)" />
          <rect x="-10" y="15" width="13" height="6" rx="2.5" fill={item.secondaryColor} transform="rotate(10 -3 18)" />
          <rect x="6" y="13" width="11" height="5.5" rx="2.5" fill={item.accentColor} transform="rotate(-16 11 16)" />
          <rect x="-3" y="-7" width="10" height="4.5" rx="2" fill={item.accentColor} transform="rotate(5 2 -5)" />
        </g>
      );
    case 'bead':
      return (
        <g>
          <circle cx="-11" cy="7" r="5" fill={item.accentColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="2" cy="3" r="4.6" fill={item.secondaryColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="13" cy="9" r="4.8" fill={item.accentColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="-6" cy="18" r="5.2" fill={item.secondaryColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="8" cy="19" r="4.5" fill={item.accentColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="-2" cy="-5" r="4.2" fill={item.secondaryColor} stroke="#052C65" strokeWidth="1" />
        </g>
      );
    case 'pearl':
      return (
        <g>
          <circle cx="-11" cy="8" r="4.2" fill={item.accentColor} />
          <circle cx="-1" cy="2" r="4.6" fill={item.secondaryColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="12" cy="8" r="4" fill={item.accentColor} />
          <circle cx="-6" cy="18" r="4.5" fill={item.secondaryColor} stroke="#052C65" strokeWidth="1" />
          <circle cx="7" cy="19" r="4.4" fill={item.accentColor} />
          <circle cx="3" cy="-5" r="3.8" fill={item.accentColor} />
        </g>
      );
    case 'leaf':
      return (
        <g>
          <path d="M-16 8 C-14 0, -4 0, -2 8 C-4 13, -14 13, -16 8 Z" fill={item.accentColor} />
          <path d="M1 3 C4 -4, 14 -3, 15 4 C13 10, 3 9, 1 3 Z" fill={item.secondaryColor} />
          <path d="M-10 19 C-8 12, 2 12, 4 19 C2 24, -8 24, -10 19 Z" fill={item.secondaryColor} />
          <path d="M5 17 C7 11, 16 11, 17 17 C15 22, 7 22, 5 17 Z" fill={item.accentColor} />
        </g>
      );
    case 'crystal':
      return (
        <g>
          <polygon points="-10,2 -5,7 -10,12 -15,7" fill={item.accentColor} />
          <polygon points="3,-2 8,3 3,8 -2,3" fill="#F3C76E" />
          <polygon points="12,6 17,11 12,16 7,11" fill={item.secondaryColor} />
          <polygon points="-4,14 2,19 -4,24 -10,19" fill={item.secondaryColor} />
          <polygon points="8,15 13,20 8,25 3,20" fill={item.accentColor} />
        </g>
      );
  }
}

function renderSingleParticle(shape: KitchenIngredient['particleShape'], accent: string, secondary: string) {
  switch (shape) {
    case 'grain':
      return <ellipse cx="0" cy="0" rx="5.5" ry="3.2" fill={accent} stroke="#6B1F2B" strokeWidth="1" />;
    case 'flake':
      return <rect x="-5" y="-3" width="10" height="6" rx="2.5" fill={accent} stroke="#6B1F2B" strokeWidth="1" />;
    case 'bead':
      return <circle cx="0" cy="0" r="4.5" fill={accent} stroke="#052C65" strokeWidth="1.1" />;
    case 'pearl':
      return <circle cx="0" cy="0" r="4" fill={accent} stroke={secondary} strokeWidth="1" />;
    case 'leaf':
      return (
        <path
          d="M-6 0 C-4 -5, 4 -5, 6 0 C4 5, -4 5, -6 0 Z"
          fill={accent}
          stroke="#052C65"
          strokeWidth="1"
        />
      );
    case 'crystal':
      return <polygon points="0,-5 5,0 0,5 -5,0" fill={accent} stroke="#F3C76E" strokeWidth="1" />;
  }
}

const POUR_TRAJECTORIES = [
  { delay: '0.76s', px: -14, py: 76, rot: 28 },
  { delay: '0.84s', px: 6, py: 84, rot: -22 },
  { delay: '0.92s', px: -6, py: 90, rot: 45 },
  { delay: '1.00s', px: 16, py: 80, rot: -35 },
  { delay: '1.08s', px: 0, py: 94, rot: 18 },
  { delay: '1.16s', px: -12, py: 86, rot: -42 },
  { delay: '1.24s', px: 10, py: 88, rot: 34 },
  { delay: '1.32s', px: -4, py: 78, rot: -18 },
];

const BOWL_GARNISH_SPOTS: Record<
  IngredientId,
  Array<{ x: number; y: number; rot: number; scale: number }>
> = {
  keyword: [
    { x: -34, y: -18, rot: -15, scale: 0.9 },
    { x: 18, y: -28, rot: 25, scale: 0.85 },
    { x: -12, y: 24, rot: 40, scale: 0.9 },
    { x: 32, y: 12, rot: -20, scale: 0.85 },
  ],
  onpage: [
    { x: -24, y: -32, rot: 18, scale: 0.9 },
    { x: 28, y: -16, rot: -28, scale: 0.85 },
    { x: -30, y: 14, rot: 12, scale: 0.85 },
    { x: 14, y: 30, rot: -14, scale: 0.9 },
  ],
  linking: [
    { x: -14, y: -22, rot: 0, scale: 0.85 },
    { x: 24, y: -24, rot: 0, scale: 0.85 },
    { x: -22, y: 20, rot: 0, scale: 0.85 },
    { x: 22, y: 24, rot: 0, scale: 0.85 },
  ],
  technical: [
    { x: -40, y: -4, rot: 0, scale: 0.85 },
    { x: 4, y: -36, rot: 0, scale: 0.85 },
    { x: 38, y: -2, rot: 0, scale: 0.85 },
    { x: -4, y: 36, rot: 0, scale: 0.85 },
  ],
  content: [
    { x: -18, y: -8, rot: -24, scale: 0.95 },
    { x: 12, y: -12, rot: 28, scale: 0.9 },
    { x: -8, y: 12, rot: 14, scale: 0.9 },
    { x: 18, y: 10, rot: -18, scale: 0.95 },
  ],
  monitoring: [
    { x: -28, y: 26, rot: 15, scale: 0.9 },
    { x: 30, y: 26, rot: -12, scale: 0.9 },
    { x: 0, y: -18, rot: 22, scale: 0.9 },
    { x: 0, y: 2, rot: 0, scale: 0.95 },
  ],
};

export const Slide13SeoStrategy: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
  onOpenLightbox,
}) => {
  const [selectedId, setSelectedId] = useState<IngredientId | null>(null);
  const [pouringId, setPouringId] = useState<IngredientId | null>(null);
  const [pourCycleKey, setPourCycleKey] = useState<number>(0);
  const [isStirring, setIsStirring] = useState<boolean>(false);
  const [mixedIds, setMixedIds] = useState<IngredientId[]>([]);

  const landTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const articleCount = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles).length,
    [liveArticles]
  );

  const clearTimers = () => {
    if (landTimerRef.current !== null) {
      window.clearTimeout(landTimerRef.current);
      landTimerRef.current = null;
    }
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  // Reset active sequence cleanly when navigating away or revisiting slide
  useEffect(() => {
    clearTimers();
    setPouringId(null);
    setIsStirring(false);
    if (!isActive) return;
  }, [isActive, visitEpoch]);

  const activeIngredient = selectedId
    ? KITCHEN_INGREDIENTS.find((item) => item.id === selectedId) || null
    : null;

  const pouringIngredient = pouringId
    ? KITCHEN_INGREDIENTS.find((item) => item.id === pouringId) || null
    : null;

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleSelectIngredient = (id: IngredientId, e: React.SyntheticEvent) => {
    e.stopPropagation();
    // Enforce strictly one pouring sequence at a time
    if (pouringId !== null) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !isActive) {
      setSelectedId(id);
      setMixedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      return;
    }

    clearTimers();
    setPouringId(id);
    setPourCycleKey((k) => k + 1);
    setIsStirring(false);

    landTimerRef.current = window.setTimeout(() => {
      setMixedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setIsStirring(true);
      setSelectedId(id);
    }, LAND_TIME_MS);

    doneTimerRef.current = window.setTimeout(() => {
      setPouringId(null);
      setIsStirring(false);
    }, POUR_DURATION_MS);
  };

  const handleResetBowl = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pouringId !== null) return;
    setSelectedId(null);
    setMixedIds([]);
  };

  const openEvidenceModal = (item: KitchenIngredient, e: React.MouseEvent) => {
    e.stopPropagation();
    onOpenLightbox({
      title: `${item.no} — ${item.label}`,
      subtitle: `Evidence & Implementation Audit · ${item.implementationStatus}`,
      tier: item.id === 'monitoring' ? 'pending' : 'verified',
      bodyParagraphs: item.evidenceParagraphs,
      metaPairs: item.evidenceMeta,
    });
  };

  const openGscOverviewModal = (e: React.MouseEvent) => {
    e.stopPropagation();
    const monitoring = KITCHEN_INGREDIENTS.find((i) => i.id === 'monitoring')!;
    onOpenLightbox({
      title: 'Google Search Console & Technical Readiness',
      subtitle: 'Bukti verifikasi domain, sitemap, dan agenda pemantauan',
      tier: 'pending',
      bodyParagraphs: monitoring.evidenceParagraphs,
      metaPairs: [
        { label: 'Meta Verifikasi', value: 'Aktif di index.html & prerender' },
        { label: 'Rute Terindeks', value: `${articleCount} artikel + 12 SKU` },
        { label: 'Ekspor GSC', value: 'Terjadwal / Menunggu Ekspor Tim' },
      ],
    });
  };

  // Paint non-pouring jars first, then active pouring jar on top so it never clips under neighbors
  const orderedJars = useMemo(() => {
    if (!pouringId) return KITCHEN_INGREDIENTS;
    return [
      ...KITCHEN_INGREDIENTS.filter((j) => j.id !== pouringId),
      ...KITCHEN_INGREDIENTS.filter((j) => j.id === pouringId),
    ];
  }, [pouringId]);

  const pourOrigin = pouringIngredient
    ? pouringIngredient.side === 'left'
      ? { x: 468, y: 152, dir: 1 }
      : { x: 732, y: 152, dir: -1 }
    : null;

  return (
    <div
      className="sb-kit-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      {/* Minimal Editorial Header (~12% canvas height) */}
      <header className="sb-kit-head">
        <div className="sb-kit-head-left">
          <div className="sb-kit-eyebrow">OUR RECIPE FOR ORGANIC GROWTH</div>
          <div className="sb-kit-title-row">
            <h2 className="sb-kit-title">
              <span className="maskword">
                <span>The recipe for discoverability.</span>
              </span>
            </h2>
            <p className="sb-kit-tagline">Six ingredients. One recipe.</p>
          </div>
        </div>

        <nav className="sb-kit-head-links" aria-label="Tautan verifikasi SEO produksi">
          <a
            href="/artikel"
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopBubble}
            className="sb-kit-textlink is-strong"
          >
            <span>Blog ({articleCount})</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
          <span className="sb-kit-sep" aria-hidden="true">·</span>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopBubble}
            className="sb-kit-textlink"
          >
            <span>Sitemap</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
          <span className="sb-kit-sep" aria-hidden="true">·</span>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopBubble}
            className="sb-kit-textlink"
          >
            <span>Robots</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
          <span className="sb-kit-sep" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={openGscOverviewModal}
            className="sb-kit-textlink"
          >
            <span>GSC Proof</span>
          </button>
        </nav>
      </header>

      {/* Main Flat-Lay Kitchen Stage (~88% canvas height) */}
      <div
        className="sb-kit-stage"
        onClick={(e) => {
          e.stopPropagation();
          if (pouringId === null && selectedId !== null) {
            setSelectedId(null);
          }
        }}
      >
        <div className="sb-kit-frame">
          <svg
            key={visitEpoch}
            className="sb-kit-svg"
            viewBox="0 0 1200 540"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Ilustrasi meja dapur flat-lay SobatBunda dengan enam toples strategi SEO, serbet gingham pink, mangkuk biru bayi, dan sendok salmon"
          >
            <defs>
              {/* Warm Cream Overhead Tabletop Lighting */}
              <radialGradient id="sbKitTableGlow" cx="38%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.95" />
                <stop offset="58%" stopColor="#FFF7E8" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#F8ECD4" stopOpacity="0.95" />
              </radialGradient>

              {/* Soft Tabletop Shadows */}
              <radialGradient id="sbKitSoftShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#6B1F2B" stopOpacity="0.16" />
                <stop offset="72%" stopColor="#6B1F2B" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#6B1F2B" stopOpacity="0" />
              </radialGradient>

              {/* Authentic Pink Gingham Cloth Pattern */}
              <pattern
                id="sbKitGingham"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <rect width="32" height="32" fill="#FFF7E8" />
                <rect width="32" height="16" fill="#FCC4C4" fillOpacity="0.52" />
                <rect width="16" height="32" fill="#FCC4C4" fillOpacity="0.52" />
                <rect width="16" height="16" fill="#F8A8A8" fillOpacity="0.35" />
              </pattern>

              {/* Baby Blue Ceramic Bowl Gradients */}
              <radialGradient id="sbKitBowlOuter" cx="38%" cy="34%" r="68%">
                <stop offset="0%" stopColor="#D9F1FA" />
                <stop offset="68%" stopColor="#BCE4F4" />
                <stop offset="100%" stopColor="#9ED4EC" />
              </radialGradient>

              <radialGradient id="sbKitBowlInner" cx="42%" cy="38%" r="65%">
                <stop offset="0%" stopColor="#F5FBFE" />
                <stop offset="68%" stopColor="#DFF2FA" />
                <stop offset="100%" stopColor="#B8E1F2" />
              </radialGradient>

              {/* Subtle Glass Jar Gradient */}
              <linearGradient id="sbKitGlassBody" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
                <stop offset="55%" stopColor="#FFFDF8" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#E6F4FA" stopOpacity="0.92" />
              </linearGradient>
            </defs>

            {/* 1. Tabletop Surface + Ambient Subtle Particles */}
            <g className="sb-kit-tabletop">
              <rect
                x="14"
                y="10"
                width="1172"
                height="520"
                rx="26"
                fill="url(#sbKitTableGlow)"
                stroke="#052C65"
                strokeOpacity="0.08"
                strokeWidth="1.5"
              />
              {/* Quiet tabletop board seams */}
              <line x1="28" y1="184" x2="1172" y2="184" stroke="#6B1F2B" strokeOpacity="0.045" strokeWidth="1" />
              <line x1="28" y1="358" x2="1172" y2="358" stroke="#6B1F2B" strokeOpacity="0.045" strokeWidth="1" />

              {/* Few gentle ambient decorative particles */}
              <g className="sb-kit-ambient-particles" aria-hidden="true">
                <circle className="sb-kit-amb-dot is-a1" cx="338" cy="116" r="3" fill="#FCC4C4" />
                <circle className="sb-kit-amb-dot is-a2" cx="858" cy="108" r="2.6" fill="#BCE4F4" />
                <circle className="sb-kit-amb-dot is-a3" cx="312" cy="364" r="2.8" fill="#F3C76E" />
                <circle className="sb-kit-amb-dot is-a4" cx="888" cy="348" r="2.5" fill="#85A78B" />
              </g>
            </g>

            {/* 2. Pink Gingham Napkin (Choreography Step 1: Unfolds onto tabletop) */}
            <g transform="translate(600, 240)">
              <g className="sb-kit-napkin">
                {/* Cast cloth shadow */}
                <rect
                  x="-182"
                  y="-144"
                  width="372"
                  height="294"
                  rx="22"
                  fill="#6B1F2B"
                  fillOpacity="0.09"
                  transform="translate(7, 10)"
                />
                {/* Main woven gingham napkin */}
                <rect
                  x="-186"
                  y="-148"
                  width="372"
                  height="294"
                  rx="20"
                  fill="url(#sbKitGingham)"
                  stroke="#6B1F2B"
                  strokeOpacity="0.28"
                  strokeWidth="1.8"
                />
                {/* Fine stitched hem */}
                <rect
                  x="-174"
                  y="-136"
                  width="348"
                  height="270"
                  rx="14"
                  fill="none"
                  stroke="#052C65"
                  strokeOpacity="0.24"
                  strokeWidth="1.2"
                  strokeDasharray="5 5"
                />
                {/* Soft folded cloth crease */}
                <path
                  d="M-164 102 Q-90 124 -28 134"
                  fill="none"
                  stroke="#6B1F2B"
                  strokeOpacity="0.14"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* 3. Large Baby Blue Feeding Bowl (Choreography Step 2: Slides into center) */}
            <g transform="translate(600, 240)">
              <g className="sb-kit-bowl">
                {/* Soft directional ceramic shadow */}
                <circle cx="8" cy="12" r="126" fill="url(#sbKitSoftShadow)" />

                {/* Outer rim */}
                <circle
                  cx="0"
                  cy="0"
                  r="116"
                  fill="url(#sbKitBowlOuter)"
                  stroke="#052C65"
                  strokeWidth="2.2"
                />
                {/* Ceramic rim edge bevel */}
                <circle
                  cx="0"
                  cy="0"
                  r="103"
                  fill="url(#sbKitBowlInner)"
                  stroke="#052C65"
                  strokeOpacity="0.26"
                  strokeWidth="1.4"
                />
                {/* Recessed inner well */}
                <circle
                  cx="0"
                  cy="2"
                  r="74"
                  fill="#F7FCFE"
                  stroke="#8BC8E2"
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                {/* Glossy ceramic rim specular highlight */}
                <path
                  d="M-78 -72 A106 106 0 0 1 28 -104"
                  fill="none"
                  stroke="#FFFDF8"
                  strokeOpacity="0.82"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                {/* Delicate bowl rim stamp */}
                <circle cx="0" cy="-109.5" r="2.8" fill="#6B1F2B" fillOpacity="0.55" />

                {/* Bowl Recipe Contents Base + Mixed Ingredient Flecks */}
                <g className="sb-kit-bowl-contents">
                  <circle
                    cx="0"
                    cy="2"
                    r="56"
                    fill="#FFF4DC"
                    fillOpacity={mixedIds.length > 0 ? 0.92 : 0.62}
                  />
                  <path
                    d="M-24 -6 C-12 -22, 18 -20, 22 -2 C26 16, -6 24, -18 10"
                    fill="none"
                    stroke="#F4D89A"
                    strokeOpacity={mixedIds.length > 0 ? 0.72 : 0.36}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Stirring ripple rings when spoon stirs */}
                  {isStirring && (
                    <g className="sb-kit-stir-ripples" aria-hidden="true">
                      <circle
                        cx="0"
                        cy="2"
                        r="46"
                        fill="none"
                        stroke="#BCE4F4"
                        strokeWidth="2"
                        strokeDasharray="16 14"
                      />
                      <circle
                        cx="0"
                        cy="2"
                        r="62"
                        fill="none"
                        stroke="#FCC4C4"
                        strokeWidth="1.6"
                        strokeDasharray="10 18"
                      />
                    </g>
                  )}

                  {/* Accumulated garnishes from poured ingredients */}
                  {mixedIds.map((mId) => {
                    const item = KITCHEN_INGREDIENTS.find((k) => k.id === mId);
                    if (!item) return null;
                    const spots = BOWL_GARNISH_SPOTS[mId];
                    return (
                      <g key={mId} className="sb-kit-bowl-garnish">
                        {spots.map((sp, idx) => (
                          <g
                            key={idx}
                            transform={`translate(${sp.x}, ${sp.y}) rotate(${sp.rot}) scale(${sp.scale})`}
                          >
                            {renderSingleParticle(
                              item.particleShape,
                              item.accentColor,
                              item.secondaryColor
                            )}
                          </g>
                        ))}
                      </g>
                    );
                  })}
                </g>
              </g>
            </g>

            {/* 4. Pink Salmon Baby Spoon (Separate connected group orbiting bowl center (600, 240)) */}
            <g transform="translate(600, 240)">
              <g className="sb-kit-spoon-enter">
                <g
                  key={`stir-${pourCycleKey}`}
                  className={`sb-kit-spoon-stir ${isStirring ? 'is-stirring' : ''}`}
                >
                  <g className="sb-kit-spoon-idle">
                    {/* Angled physically connected baby spoon: scoop inside bowl, handle across rim */}
                    <g transform="rotate(28)">
                      {/* Cast shadow */}
                      <g transform="translate(4, 6)" opacity="0.16">
                        <ellipse cx="0" cy="-42" rx="20" ry="26" fill="#6B1F2B" />
                        <path
                          d="M-6 -20 L-7 34 L-9 116 A9 9 0 0 0 9 116 L7 34 L6 -20 Z"
                          fill="#6B1F2B"
                        />
                      </g>
                      {/* Continuous connected silicone spoon body */}
                      <path
                        d="M0 -68 C13 -68, 21 -56, 20 -40 C19 -28, 10 -20, 6 -16 L8 42 L10 118 A10 10 0 0 1 -10 118 L-8 42 L-6 -16 C-10 -20, -19 -28, -20 -40 C-21 -56, -13 -68, 0 -68 Z"
                        fill="#FCC4C4"
                        stroke="#052C65"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      {/* Concave inner scoop bowl */}
                      <ellipse
                        cx="0"
                        cy="-43"
                        rx="13.5"
                        ry="18.5"
                        fill="#F69E9E"
                        fillOpacity="0.62"
                      />
                      {/* Soft ceramic/silicone specular highlight */}
                      <path
                        d="M-8 -56 C-11 -48, -11 -36, -6 -28"
                        fill="none"
                        stroke="#FFF7E8"
                        strokeOpacity="0.72"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <line
                        x1="0"
                        y1="8"
                        x2="0"
                        y2="112"
                        stroke="#FFF7E8"
                        strokeOpacity="0.52"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>
                </g>
              </g>
            </g>

            {/* 5. Six Illustrated Ingredient Jars (Separate SVG groups: jar body, lid, ingredients) */}
            <g className="sb-kit-jars-layer">
              {orderedJars.map((jar) => {
                const isSelected = selectedId === jar.id;
                const isPouring = pouringId === jar.id;
                const isMixed = mixedIds.includes(jar.id);

                return (
                  <g
                    key={jar.id}
                    transform={`translate(${jar.x}, ${jar.y})`}
                    style={
                      {
                        '--enter-x': `${jar.enterFrom.x}px`,
                        '--enter-y': `${jar.enterFrom.y}px`,
                        '--enter-delay': `${jar.enterDelayMs}ms`,
                        '--dx': `${jar.dx}px`,
                        '--dy': `${jar.dy}px`,
                        '--tilt': `${jar.tiltDeg}deg`,
                      } as React.CSSProperties
                    }
                    className={`sb-kit-jar-root is-side-${jar.side} ${
                      isSelected ? 'is-selected' : ''
                    } ${isPouring ? 'is-pouring' : ''} ${
                      pouringId && !isPouring ? 'is-locked' : ''
                    }`}
                  >
                    <g className="sb-kit-jar-enter">
                      {/* Grounded Coaster Mat on Tabletop */}
                      <circle
                        cx="0"
                        cy="8"
                        r="46"
                        fill={isSelected ? '#FCE6A6' : '#FFFDF8'}
                        fillOpacity={isSelected ? 0.65 : 0.72}
                        stroke={isSelected ? '#6B1F2B' : '#052C65'}
                        strokeOpacity={isSelected ? 0.55 : 0.14}
                        strokeWidth={isSelected ? 1.8 : 1.2}
                        strokeDasharray={isMixed && !isSelected ? 'none' : '4 4'}
                      />

                      {/* Clickable Hit Area & Hover Scale Container */}
                      <g
                        role="button"
                        tabIndex={0}
                        aria-label={`${jar.no} ${jar.label}: klik untuk menuang bahan strategi SEO`}
                        aria-pressed={isSelected}
                        className="sb-kit-jar-hit"
                        onClick={(e) => handleSelectIngredient(jar.id, e)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectIngredient(jar.id, e);
                          }
                        }}
                      >
                        <rect x="-56" y="-52" width="112" height="132" fill="transparent" />

                        {/* Separate Lid Group — Moves completely off to side before jar tilts */}
                        <g className="sb-kit-jar-lid" aria-hidden="true">
                          <ellipse
                            cx="0"
                            cy="-27"
                            rx="26"
                            ry="9.5"
                            fill="#F4E3C3"
                            stroke="#052C65"
                            strokeWidth="1.8"
                          />
                          <ellipse
                            cx="0"
                            cy="-31"
                            rx="23"
                            ry="7.5"
                            fill={jar.secondaryColor}
                            stroke="#052C65"
                            strokeWidth="1.4"
                          />
                          <circle
                            cx="0"
                            cy="-32"
                            r="4.2"
                            fill="#FFF7E8"
                            stroke="#052C65"
                            strokeWidth="1.2"
                          />
                        </g>

                        {/* Separate Travel & Pour Tilt Groups */}
                        <g className="sb-kit-jar-travel">
                          <g className="sb-kit-jar-tilt">
                            {/* Separate Jar Body Group */}
                            <g className="sb-kit-jar-body">
                              {/* Soft jar shadow */}
                              <ellipse
                                cx="3"
                                cy="10"
                                rx="33"
                                ry="31"
                                fill="#6B1F2B"
                                fillOpacity="0.12"
                              />
                              {/* Rounded Pantry Glass Body */}
                              <rect
                                x="-31"
                                y="-22"
                                width="62"
                                height="58"
                                rx="20"
                                fill="url(#sbKitGlassBody)"
                                stroke="#052C65"
                                strokeWidth="2"
                              />
                              {/* Separate Ingredients Group Inside Jar */}
                              <g className="sb-kit-jar-ingredients">
                                {renderIngredientFill(jar)}
                              </g>
                              {/* Jar Neck Rim */}
                              <ellipse
                                cx="0"
                                cy="-22"
                                rx="23"
                                ry="7.5"
                                fill="#EAF6FC"
                                stroke="#052C65"
                                strokeWidth="1.8"
                              />
                              <ellipse
                                cx="0"
                                cy="-22"
                                rx="17"
                                ry="4.8"
                                fill="#FFFDF8"
                                stroke="#052C65"
                                strokeOpacity="0.32"
                                strokeWidth="1"
                              />
                              {/* Front Glass Highlight & Etched Number Tag */}
                              <path
                                d="M-22 -10 L-22 22"
                                stroke="#FFFFFF"
                                strokeOpacity="0.88"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                              />
                              <rect
                                x="-14"
                                y="22"
                                width="28"
                                height="12"
                                rx="4"
                                fill="#FFF7E8"
                                stroke={jar.outlineColor}
                                strokeWidth="1.2"
                              />
                              <text
                                x="0"
                                y="31"
                                textAnchor="middle"
                                className="sb-kit-jar-no-txt"
                                fill={jar.outlineColor}
                              >
                                {jar.no}
                              </text>
                            </g>
                          </g>
                        </g>
                      </g>

                      {/* Choreography Step 5: Ingredient Label Directly Below Jar (Never Tilts) */}
                      <g
                        className="sb-kit-jar-label-grp"
                        onClick={(e) => handleSelectIngredient(jar.id, e)}
                      >
                        <rect
                          x="-66"
                          y="49"
                          width="132"
                          height="24"
                          rx="6"
                          fill={isSelected ? '#6B1F2B' : '#FFFDF8'}
                          fillOpacity={isSelected ? 1 : 0.94}
                          stroke={isSelected ? '#6B1F2B' : '#052C65'}
                          strokeOpacity={isSelected ? 1 : 0.18}
                          strokeWidth="1.2"
                        />
                        <text
                          x="0"
                          y="64.5"
                          textAnchor="middle"
                          className="sb-kit-jar-label-txt"
                          fill={isSelected ? '#FFF7E8' : '#052C65'}
                        >
                          {jar.label}
                        </text>
                        {isMixed && (
                          <circle
                            cx="57"
                            cy="61"
                            r="3.2"
                            fill={isSelected ? '#FCC4C4' : '#85A78B'}
                          />
                        )}
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 6. Pouring Ingredient Particles Layer (Layered above active jar mouth & bowl well) */}
            {pouringIngredient && pourOrigin && (
              <g
                key={`pour-${pourCycleKey}`}
                className="sb-kit-pour-stream"
                aria-hidden="true"
              >
                {POUR_TRAJECTORIES.map((pt, idx) => (
                  <g
                    key={idx}
                    transform={`translate(${pourOrigin.x}, ${pourOrigin.y})`}
                  >
                    <g
                      className="sb-kit-pour-particle"
                      style={
                        {
                          '--pour-delay': pt.delay,
                          '--pour-x': `${(42 + pt.px) * pourOrigin.dir}px`,
                          '--pour-y': `${pt.py}px`,
                          '--pour-rot': `${pt.rot}deg`,
                        } as React.CSSProperties
                      }
                    >
                      {renderSingleParticle(
                        pouringIngredient.particleShape,
                        pouringIngredient.accentColor,
                        pouringIngredient.secondaryColor
                      )}
                    </g>
                  </g>
                ))}
              </g>
            )}
          </svg>

          {/* 7. Compact Editorial Recipe Note (Docked cleanly below bowl, never obscures bowl/jars) */}
          <div className="sb-kit-note-dock">
            {activeIngredient ? (
              <aside
                key={activeIngredient.id}
                className="sb-kit-recipe-note"
                role="region"
                aria-label={`Resep strategi ${activeIngredient.label}`}
                onClick={stopBubble}
              >
                <div className="sb-kit-note-top">
                  <div className="sb-kit-note-heading">
                    <span className="sb-kit-note-no">{activeIngredient.no}</span>
                    <h3 className="sb-kit-note-title">{activeIngredient.label}</h3>
                    <span className="sb-kit-note-status">
                      · {activeIngredient.implementationStatus}
                    </span>
                  </div>

                  <div className="sb-kit-note-actions">
                    <button
                      type="button"
                      onClick={(e) => openEvidenceModal(activeIngredient, e)}
                      className="sb-kit-note-action"
                    >
                      <span>Evidence</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </button>
                    {mixedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handleResetBowl}
                        className="sb-kit-note-iconbtn"
                        aria-label="Bersihkan isi mangkuk"
                        title="Reset mangkuk"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(null);
                      }}
                      className="sb-kit-note-iconbtn"
                      aria-label="Tutup catatan resep"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Max 3–4 short keyword phrases */}
                <div className="sb-kit-note-phrases">
                  {activeIngredient.phrases.slice(0, 4).map((phrase, idx) => (
                    <React.Fragment key={phrase}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{phrase}</span>
                    </React.Fragment>
                  ))}
                </div>

                {/* Strictly <= 15 words explanatory note */}
                <p className="sb-kit-note-copy">{activeIngredient.recipeNote}</p>
              </aside>
            ) : (
              <div className="sb-kit-idle-cue">
                <span>Klik salah satu toples bumbu untuk menuang strategi ke mangkuk</span>
                {mixedIds.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleResetBowl}
                      className="sb-kit-idle-reset"
                    >
                      Kosongkan mangkuk ({mixedIds.length}/6)
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
