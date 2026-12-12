import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Pause, Play, RotateCcw } from 'lucide-react';
import { getVerifiedArticlePortfolio } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

export type IngredientId =
  | 'keyword'
  | 'onpage'
  | 'linking'
  | 'technical'
  | 'content'
  | 'monitoring';

type KitchenPhase = 'settling' | 'intro' | 'stirring';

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
  implementationStatus: 'Implemented' | 'Active + Scheduled';
  evidenceParagraphs: string[];
  evidenceMeta: Array<{ label: string; value: string }>;
}

const INTRO_SETTLE_MS = 320;
const STEP_DURATION_MS = 1200; // 6 * 1200ms = 7.2s (~7.52s total with settle)
const LAND_TIME_MS = 780; // Appears in bowl cleanly inside the 500ms-900ms pouring window

const ALL_INGREDIENT_IDS: IngredientId[] = [
  'keyword',
  'onpage',
  'linking',
  'technical',
  'content',
  'monitoring',
];

const KITCHEN_INGREDIENTS: KitchenIngredient[] = [
  {
    id: 'keyword',
    no: '01',
    label: 'Keyword Research',
    side: 'left',
    x: 155,
    y: 112,
    dx: 313,
    dy: 54,
    tiltDeg: 44,
    enterFrom: { x: -75, y: -36 },
    enterDelayMs: 60,
    accentColor: '#F3C76E',
    secondaryColor: '#FCE6A6',
    outlineColor: '#6B1F2B',
    particleShape: 'grain',
    phrases: [
      'Search intent mapping',
      'Primary & secondary keywords',
      'Topic clustering',
    ],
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
    dx: 343,
    dy: -84,
    tiltDeg: 44,
    enterFrom: { x: -90, y: 0 },
    enterDelayMs: 95,
    accentColor: '#FCC4C4',
    secondaryColor: '#F59A9A',
    outlineColor: '#6B1F2B',
    particleShape: 'flake',
    phrases: [
      'SEO title & meta',
      'H1–H3 heading hierarchy',
      'Clean URL slugs',
    ],
    implementationStatus: 'Implemented',
    evidenceParagraphs: [
      'Terverifikasi aktif di src/lib/seo.ts dan server/editorial/qualityControl.ts: setiap halaman blog menggunakan seoTitle, seoDescription, slug kanonikal (/artikel/[slug]), struktur heading H1–H3, penempatan kata kunci alami, serta atribut coverImageAlt.',
      'Struktur halaman aktual dapat diperiksa langsung pada rute blog /artikel.',
    ],
    evidenceMeta: [
      { label: 'Status', value: 'Implemented in Production' },
      { label: 'Pola Slug', value: '/artikel/[slug]' },
      { label: 'Bukti Modul', value: 'seo.ts · qualityControl.ts' },
    ],
  },
  {
    id: 'linking',
    no: '03',
    label: 'Internal Linking',
    side: 'left',
    x: 165,
    y: 388,
    dx: 303,
    dy: -222,
    tiltDeg: 44,
    enterFrom: { x: -75, y: 42 },
    enterDelayMs: 130,
    accentColor: '#BCE4F4',
    secondaryColor: '#76BEE0',
    outlineColor: '#052C65',
    particleShape: 'bead',
    phrases: [
      'Related articles',
      'Product recommendations',
      'Category link paths',
    ],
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
    dx: -313,
    dy: 54,
    tiltDeg: -44,
    enterFrom: { x: 75, y: -36 },
    enterDelayMs: 80,
    accentColor: '#052C65',
    secondaryColor: '#BCE4F4',
    outlineColor: '#052C65',
    particleShape: 'pearl',
    phrases: [
      'XML Sitemap & Robots.txt',
      'Canonical & JSON-LD schema',
      'Prerender indexability',
    ],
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
  },
  {
    id: 'content',
    no: '05',
    label: 'Content Strategy',
    side: 'right',
    x: 1075,
    y: 250,
    dx: -343,
    dy: -84,
    tiltDeg: -44,
    enterFrom: { x: 90, y: 0 },
    enterDelayMs: 115,
    accentColor: '#85A78B',
    secondaryColor: '#B8D4BD',
    outlineColor: '#052C65',
    particleShape: 'leaf',
    phrases: [
      'Educational-first MPASI',
      'Four editorial pillars',
      'Credible health references',
    ],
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
    dx: -303,
    dy: -222,
    tiltDeg: -44,
    enterFrom: { x: 75, y: 42 },
    enterDelayMs: 150,
    accentColor: '#6B1F2B',
    secondaryColor: '#FCC4C4',
    outlineColor: '#6B1F2B',
    particleShape: 'crystal',
    phrases: [
      'Google Search Console',
      'Indexing & impression checks',
      'CTR & average position',
    ],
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

function renderSingleParticle(
  shape: KitchenIngredient['particleShape'],
  accent: string,
  secondary: string
) {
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

// Smoothly staggered drop particles tuned to the 400ms pouring window (500ms-900ms of 1.2s cycle)
const POUR_TRAJECTORIES = [
  { delay: '0.48s', px: 58, py: 74, rot: 24 },
  { delay: '0.52s', px: 74, py: 84, rot: -20 },
  { delay: '0.56s', px: 64, py: 94, rot: 36 },
  { delay: '0.60s', px: 86, py: 80, rot: -28 },
  { delay: '0.64s', px: 70, py: 96, rot: 18 },
];

// All 6 ingredient spots coexist cleanly without overlap inside the bowl well (r <= 46)
const BOWL_GARNISH_SPOTS: Record<
  IngredientId,
  Array<{ x: number; y: number; rot: number; scale: number }>
> = {
  keyword: [
    { x: -34, y: -14, rot: -15, scale: 0.9 },
    { x: -16, y: 26, rot: 32, scale: 0.88 },
    { x: 18, y: -26, rot: 25, scale: 0.86 },
  ],
  onpage: [
    { x: -24, y: -32, rot: 18, scale: 0.9 },
    { x: -32, y: 12, rot: 12, scale: 0.86 },
    { x: 26, y: -14, rot: -28, scale: 0.86 },
  ],
  linking: [
    { x: -18, y: -20, rot: 0, scale: 0.86 },
    { x: -22, y: 20, rot: 0, scale: 0.85 },
    { x: 22, y: 24, rot: 0, scale: 0.85 },
  ],
  technical: [
    { x: 36, y: -4, rot: 0, scale: 0.86 },
    { x: 4, y: -34, rot: 0, scale: 0.85 },
    { x: -4, y: 34, rot: 0, scale: 0.85 },
  ],
  content: [
    { x: 24, y: 10, rot: 24, scale: 0.94 },
    { x: -12, y: -8, rot: -22, scale: 0.92 },
    { x: -4, y: 16, rot: 14, scale: 0.9 },
  ],
  monitoring: [
    { x: 28, y: 28, rot: -12, scale: 0.9 },
    { x: -28, y: 26, rot: 15, scale: 0.9 },
    { x: 4, y: -14, rot: 22, scale: 0.92 },
  ],
};

export const Slide13SeoStrategy: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  isLightboxOpen = false,
  liveArticles,
  onOpenLightbox,
}) => {
  const [phase, setPhase] = useState<KitchenPhase>('settling');
  const [introIdx, setIntroIdx] = useState<number>(0);
  const [enteredIds, setEnteredIds] = useState<IngredientId[]>([]);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const settleTimerRef = useRef<number | null>(null);
  const landTimerRef = useRef<number | null>(null);
  const nextStepTimerRef = useRef<number | null>(null);
  const remainingStepMsRef = useRef<number>(STEP_DURATION_MS);
  const stepStartedAtRef = useRef<number | null>(null);
  const landedCurrentRef = useRef<boolean>(false);

  const articleCount = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles).length,
    [liveArticles]
  );

  const effectivelyPaused = isPaused || isLightboxOpen;

  const clearAllTimers = () => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (landTimerRef.current !== null) {
      window.clearTimeout(landTimerRef.current);
      landTimerRef.current = null;
    }
    if (nextStepTimerRef.current !== null) {
      window.clearTimeout(nextStepTimerRef.current);
      nextStepTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  // Reset cleanly on slide entry / revisit (short Phase 1 intro -> permanent Phase 2 stir)
  useEffect(() => {
    clearAllTimers();
    stepStartedAtRef.current = null;
    remainingStepMsRef.current = STEP_DURATION_MS;
    landedCurrentRef.current = false;
    setIsPaused(false);

    if (prefersReducedMotion) {
      setEnteredIds(ALL_INGREDIENT_IDS);
      setIntroIdx(ALL_INGREDIENT_IDS.length - 1);
      setPhase('stirring');
      return;
    }

    setEnteredIds([]);
    setIntroIdx(0);
    setPhase('settling');
  }, [isActive, visitEpoch, prefersReducedMotion]);

  // Brief settle before Phase 1 starts
  useEffect(() => {
    if (!isActive || prefersReducedMotion || phase !== 'settling' || effectivelyPaused) {
      return;
    }

    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      remainingStepMsRef.current = STEP_DURATION_MS;
      landedCurrentRef.current = false;
      setIntroIdx(0);
      setPhase('intro');
    }, INTRO_SETTLE_MS);

    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [isActive, prefersReducedMotion, phase, effectivelyPaused]);

  // Phase 1: Sequential entry of 6 jars (1.2s each, ~7.2s total), keeping every poured ingredient
  useEffect(() => {
    if (!isActive || prefersReducedMotion || phase !== 'intro') {
      return;
    }

    if (effectivelyPaused) {
      if (landTimerRef.current !== null) {
        window.clearTimeout(landTimerRef.current);
        landTimerRef.current = null;
      }
      if (nextStepTimerRef.current !== null) {
        window.clearTimeout(nextStepTimerRef.current);
        nextStepTimerRef.current = null;
      }
      if (stepStartedAtRef.current !== null) {
        const elapsed = Date.now() - stepStartedAtRef.current;
        remainingStepMsRef.current = Math.max(0, remainingStepMsRef.current - elapsed);
        stepStartedAtRef.current = null;
      }
      return;
    }

    const activeJar = KITCHEN_INGREDIENTS[introIdx];
    const remaining = Math.max(40, remainingStepMsRef.current);
    const alreadyElapsed = STEP_DURATION_MS - remaining;
    stepStartedAtRef.current = Date.now();

    if (!landedCurrentRef.current && activeJar) {
      const waitLand = Math.max(16, LAND_TIME_MS - alreadyElapsed);
      landTimerRef.current = window.setTimeout(() => {
        landTimerRef.current = null;
        if (landedCurrentRef.current) return;
        landedCurrentRef.current = true;
        setEnteredIds((prev) =>
          prev.includes(activeJar.id) ? prev : [...prev, activeJar.id]
        );
      }, waitLand);
    }

    nextStepTimerRef.current = window.setTimeout(() => {
      nextStepTimerRef.current = null;
      stepStartedAtRef.current = null;

      if (activeJar) {
        setEnteredIds((prev) =>
          prev.includes(activeJar.id) ? prev : [...prev, activeJar.id]
        );
      }

      if (introIdx >= KITCHEN_INGREDIENTS.length - 1) {
        // All 6 ingredients added -> enter permanent Phase 2 steady stirring loop (NEVER resets)
        setEnteredIds((prev) =>
          prev.length === ALL_INGREDIENT_IDS.length ? prev : ALL_INGREDIENT_IDS
        );
        setPhase('stirring');
      } else {
        remainingStepMsRef.current = STEP_DURATION_MS;
        landedCurrentRef.current = false;
        setIntroIdx((prev) => prev + 1);
      }
    }, remaining);

    return () => {
      if (landTimerRef.current !== null) {
        window.clearTimeout(landTimerRef.current);
        landTimerRef.current = null;
      }
      if (nextStepTimerRef.current !== null) {
        window.clearTimeout(nextStepTimerRef.current);
        nextStepTimerRef.current = null;
      }
    };
  }, [isActive, prefersReducedMotion, phase, introIdx, effectivelyPaused]);

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const pouringIngredient =
    isActive && !prefersReducedMotion && phase === 'intro'
      ? KITCHEN_INGREDIENTS[introIdx] || null
      : null;

  const isPhase2Stirring = isActive && phase === 'stirring';

  const handleTogglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPaused((prev) => !prev);
  };

  const handleReplayIntro = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearAllTimers();
    stepStartedAtRef.current = null;
    remainingStepMsRef.current = STEP_DURATION_MS;
    landedCurrentRef.current = false;
    setIsPaused(false);
    setEnteredIds([]);
    setIntroIdx(0);
    setPhase('intro');
  };

  const openJarEvidence = (item: KitchenIngredient, e: React.SyntheticEvent) => {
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

  const pourOrigin = pouringIngredient
    ? pouringIngredient.side === 'left'
      ? { x: 486, y: 156, dir: 1 }
      : { x: 714, y: 156, dir: -1 }
    : null;

  const captionIngredient =
    phase === 'stirring' || prefersReducedMotion
      ? null
      : KITCHEN_INGREDIENTS[introIdx] || KITCHEN_INGREDIENTS[0];

  return (
    <div
      className="sb-kit-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
      data-phase={phase}
      data-paused={effectivelyPaused ? 'true' : 'false'}
    >
      {/* Minimal Editorial Header */}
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

        <nav className="sb-kit-head-links" aria-label="Kontrol animasi dan tautan SEO">
          <button
            type="button"
            onClick={handleTogglePause}
            className="sb-kit-playbtn"
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Lanjutkan animasi' : 'Jeda animasi'}
          >
            {isPaused ? (
              <>
                <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Lanjut</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Jeda</span>
              </>
            )}
          </button>
          {isPhase2Stirring && !prefersReducedMotion && (
            <button
              type="button"
              onClick={handleReplayIntro}
              className="sb-kit-playbtn is-subtle"
              aria-label="Putar ulang masuknya 6 bahan"
              title="Putar ulang intro bahan"
            >
              <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
            </button>
          )}
          <span className="sb-kit-sep" aria-hidden="true">·</span>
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

      {/* Main Flat-Lay Kitchen Stage */}
      <div className="sb-kit-stage" onClick={stopBubble}>
        <div className="sb-kit-frame">
          <svg
            key={visitEpoch}
            className="sb-kit-svg"
            viewBox="0 0 1200 540"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Ilustrasi meja dapur flat-lay SobatBunda: enam toples bahan SEO dituangkan ke mangkuk biru bayi lalu diaduk perlahan oleh sendok salmon secara berkelanjutan"
          >
            <defs>
              <radialGradient id="sbKitTableGlow" cx="38%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.95" />
                <stop offset="58%" stopColor="#FFF7E8" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#F8ECD4" stopOpacity="0.95" />
              </radialGradient>

              <radialGradient id="sbKitSoftShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#6B1F2B" stopOpacity="0.16" />
                <stop offset="72%" stopColor="#6B1F2B" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#6B1F2B" stopOpacity="0" />
              </radialGradient>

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

              <radialGradient id="sbKitBlendedPorridge" cx="44%" cy="40%" r="64%">
                <stop offset="0%" stopColor="#F9ECD2" />
                <stop offset="52%" stopColor="#F1D9BC" />
                <stop offset="100%" stopColor="#E6C9B2" />
              </radialGradient>

              <radialGradient id="sbKitBlendedPastel" cx="56%" cy="46%" r="62%">
                <stop offset="0%" stopColor="#F4D7CC" />
                <stop offset="48%" stopColor="#EAE4CE" />
                <stop offset="100%" stopColor="#D8E5EC" />
              </radialGradient>

              <clipPath id="sbKitPorridgeClip">
                <circle cx="0" cy="2" r="55.5" />
              </clipPath>

              <linearGradient id="sbKitGlassBody" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
                <stop offset="55%" stopColor="#FFFDF8" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#E6F4FA" stopOpacity="0.92" />
              </linearGradient>
            </defs>

            {/* 1. Tabletop Surface */}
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
              <line x1="28" y1="184" x2="1172" y2="184" stroke="#6B1F2B" strokeOpacity="0.045" strokeWidth="1" />
              <line x1="28" y1="358" x2="1172" y2="358" stroke="#6B1F2B" strokeOpacity="0.045" strokeWidth="1" />
            </g>

            {/* 2. Pink Gingham Napkin */}
            <g transform="translate(600, 240)">
              <g className="sb-kit-napkin">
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

            {/* 3. Large Baby Blue Feeding Bowl + Permanent Accumulated Ingredients + Phase 2 Swirl */}
            <g transform="translate(600, 240)">
              <g className="sb-kit-bowl">
                <circle cx="8" cy="12" r="126" fill="url(#sbKitSoftShadow)" />
                <circle
                  cx="0"
                  cy="0"
                  r="116"
                  fill="url(#sbKitBowlOuter)"
                  stroke="#052C65"
                  strokeWidth="2.2"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="103"
                  fill="url(#sbKitBowlInner)"
                  stroke="#052C65"
                  strokeOpacity="0.26"
                  strokeWidth="1.4"
                />
                <circle
                  cx="0"
                  cy="2"
                  r="74"
                  fill="#F7FCFE"
                  stroke="#8BC8E2"
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                <path
                  d="M-78 -72 A106 106 0 0 1 28 -104"
                  fill="none"
                  stroke="#FFFDF8"
                  strokeOpacity="0.82"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="-109.5" r="2.8" fill="#6B1F2B" fillOpacity="0.55" />

                {/* Porridge Base + Unified Blended Color + Liquid Swirl & Dissolving Ingredients */}
                <g className="sb-kit-bowl-contents" clipPath="url(#sbKitPorridgeClip)">
                  {/* Pale cream base */}
                  <circle cx="0" cy="2" r="56" fill="#FFF4DC" fillOpacity="0.95" />

                  {/* Gradual warm creamy blended porridge tone from all 6 ingredients */}
                  <circle
                    cx="0"
                    cy="2"
                    r="56"
                    fill="url(#sbKitBlendedPorridge)"
                    className={`sb-kit-blended-base ${isPhase2Stirring ? 'is-blended' : ''}`}
                  />
                  <circle
                    cx="0"
                    cy="2"
                    r="56"
                    fill="url(#sbKitBlendedPastel)"
                    className={`sb-kit-blended-tint ${isPhase2Stirring ? 'is-blended' : ''}`}
                  />

                  {/* Soft marbled pastel swirl ribbons representing the 6 dissolved ingredients */}
                  <g className={`sb-kit-marbled-swirl ${isPhase2Stirring ? 'is-active' : ''}`}>
                    <path
                      d="M-38 -18 C-14 -38, 28 -30, 34 -2 C40 24, -8 40, -32 16"
                      fill="none"
                      stroke="#F3D6A4"
                      strokeOpacity="0.42"
                      strokeWidth="13"
                      strokeLinecap="round"
                    />
                    <path
                      d="M28 -26 C42 -4, 30 34, -4 36 C-28 36, -38 8, -22 -14"
                      fill="none"
                      stroke="#F2CFCB"
                      strokeOpacity="0.34"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-24 24 C-6 40, 32 24, 32 -6 C32 -28, 2 -38, -18 -24"
                      fill="none"
                      stroke="#D3E5ED"
                      strokeOpacity="0.34"
                      strokeWidth="11"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-12 -32 C16 -36, 36 -10, 22 18 C8 38, -28 24, -30 -4"
                      fill="none"
                      stroke="#DCE6D2"
                      strokeOpacity="0.32"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-26 -4 C-14 -24, 16 -22, 22 2 C26 22, -6 28, -20 12"
                      fill="none"
                      stroke="#E9C7B7"
                      strokeOpacity="0.28"
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Circular liquid drag ripple synchronized with spoon stir */}
                  <g className={`sb-kit-porridge-swirl ${isPhase2Stirring ? 'is-active' : ''}`}>
                    <path
                      d="M-20 -8 C-10 -22, 16 -20, 20 -2 C24 14, -4 22, -16 8"
                      fill="none"
                      stroke="#FFF6E5"
                      strokeOpacity={isPhase2Stirring ? 0.62 : 0.4}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M8 -30 A32 32 0 0 1 31 12"
                      fill="none"
                      stroke="#FFF9EE"
                      strokeOpacity={isPhase2Stirring ? 0.56 : 0}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-28 16 A32 32 0 0 1 -10 -30"
                      fill="none"
                      stroke="#F7DFC4"
                      strokeOpacity={isPhase2Stirring ? 0.48 : 0}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Poured Ingredients — Visible on entry, then gradually dissolve into unified creamy mix */}
                  <g className={`sb-kit-mixed-layer ${isPhase2Stirring ? 'is-swirling' : ''}`}>
                    {enteredIds.map((mId) => {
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
                              <g
                                className={`${
                                  idx === 2
                                    ? 'sb-kit-garnish-fleck'
                                    : idx === 1
                                    ? 'sb-kit-garnish-body is-mid'
                                    : 'sb-kit-garnish-body'
                                } ${isPhase2Stirring ? 'is-blending' : ''}`}
                              >
                                {renderSingleParticle(
                                  item.particleShape,
                                  item.accentColor,
                                  item.secondaryColor
                                )}
                              </g>
                            </g>
                          ))}
                        </g>
                      );
                    })}

                    {/* Subtle tiny seasoning specks visible in the final blended texture */}
                    <g
                      className={`sb-kit-tiny-specks ${isPhase2Stirring ? 'is-active' : ''}`}
                      aria-hidden="true"
                    >
                      <circle cx="-18" cy="-12" r="1.7" fill="#D9A85C" fillOpacity="0.65" />
                      <circle cx="16" cy="-16" r="1.5" fill="#D98B8B" fillOpacity="0.6" />
                      <circle cx="24" cy="12" r="1.6" fill="#6F9476" fillOpacity="0.62" />
                      <circle cx="-10" cy="22" r="1.5" fill="#466996" fillOpacity="0.52" />
                      <circle cx="4" cy="-2" r="1.4" fill="#8C4852" fillOpacity="0.55" />
                    </g>
                  </g>
                </g>
              </g>
            </g>

            {/* 5. Six Illustrated Ingredient Jars (Always permanently mounted in fixed order) */}
            <g className="sb-kit-jars-layer">
              {KITCHEN_INGREDIENTS.map((jar) => {
                const isPouring = pouringIngredient?.id === jar.id;
                const isEntered = enteredIds.includes(jar.id);

                return (
                  <g
                    key={jar.id}
                    transform={`translate(${jar.x}, ${jar.y})`}
                    style={
                      {
                        '--dx': `${jar.dx}px`,
                        '--dy': `${jar.dy}px`,
                        '--tilt': `${jar.tiltDeg}deg`,
                      } as React.CSSProperties
                    }
                    className={`sb-kit-jar-root is-side-${jar.side} ${
                      isPouring ? 'is-pouring' : ''
                    } ${isEntered ? 'is-added' : ''}`}
                  >
                    <g className="sb-kit-jar-enter">
                      {/* Grounded Coaster Mat */}
                      <circle
                        cx="0"
                        cy="8"
                        r="46"
                        fill={isPouring ? '#FCE6A6' : '#FFFDF8'}
                        fillOpacity={isPouring ? 0.68 : 0.76}
                        stroke={isPouring ? '#6B1F2B' : '#052C65'}
                        strokeOpacity={isPouring ? 0.62 : isEntered ? 0.24 : 0.14}
                        strokeWidth={isPouring ? 2 : 1.2}
                        strokeDasharray={isEntered || isPouring ? 'none' : '4 4'}
                      />

                      {/* Interactive Jar Hit Area (Opens Evidence Lightbox without resetting bowl) */}
                      <g
                        role="button"
                        tabIndex={0}
                        aria-label={`${jar.no} ${jar.label}: klik untuk melihat bukti implementasi`}
                        className="sb-kit-jar-hit"
                        onClick={(e) => openJarEvidence(jar, e)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openJarEvidence(jar, e);
                          }
                        }}
                      >
                        <rect x="-56" y="-52" width="112" height="132" fill="transparent" />

                        <g className="sb-kit-jar-anim-wrap">
                          {/* Lid Group */}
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

                          {/* Travel + Tilt Body */}
                          <g className="sb-kit-jar-travel">
                            <g className="sb-kit-jar-tilt">
                              <g className="sb-kit-jar-body">
                                <ellipse
                                  cx="3"
                                  cy="10"
                                  rx="33"
                                  ry="31"
                                  fill="#6B1F2B"
                                  fillOpacity="0.12"
                                />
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
                                <g className="sb-kit-jar-ingredients">
                                  {renderIngredientFill(jar)}
                                </g>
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
                      </g>

                      {/* Permanently Visible Jar Label */}
                      <g
                        className="sb-kit-jar-label-grp"
                        onClick={(e) => openJarEvidence(jar, e)}
                      >
                        <rect
                          x="-66"
                          y="49"
                          width="132"
                          height="24"
                          rx="6"
                          fill={isPouring ? '#6B1F2B' : '#FFFDF8'}
                          fillOpacity={isPouring ? 1 : 0.94}
                          stroke={isPouring ? '#6B1F2B' : '#052C65'}
                          strokeOpacity={isPouring ? 1 : 0.18}
                          strokeWidth="1.2"
                        />
                        <text
                          x="0"
                          y="64.5"
                          textAnchor="middle"
                          className="sb-kit-jar-label-txt"
                          fill={isPouring ? '#FFF7E8' : '#052C65'}
                        >
                          {jar.label}
                        </text>
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 5. Pink Salmon Baby Spoon (Dips into bowl center and stirs through the mixture on top layer) */}
            <g transform="translate(600, 240)" className="sb-kit-spoon-layer">
              <g className="sb-kit-spoon-enter">
                <g className={`sb-kit-spoon-dip ${isPhase2Stirring ? 'is-stirring' : ''}`}>
                  <g className={`sb-kit-spoon-orbit ${isPhase2Stirring ? 'is-stirring' : ''}`}>
                    <g transform="rotate(28)">
                      <g transform="translate(4, 7)" opacity="0.2">
                        <ellipse cx="0" cy="-42" rx="20" ry="26" fill="#6B1F2B" />
                        <path
                          d="M-6 -20 L-7 34 L-9 116 A9 9 0 0 0 9 116 L7 34 L6 -20 Z"
                          fill="#6B1F2B"
                        />
                      </g>
                      <path
                        d="M0 -68 C13 -68, 21 -56, 20 -40 C19 -28, 10 -20, 6 -16 L8 42 L10 118 A10 10 0 0 1 -10 118 L-8 42 L-6 -16 C-10 -20, -19 -28, -20 -40 C-21 -56, -13 -68, 0 -68 Z"
                        fill="#FCC4C4"
                        stroke="#052C65"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <ellipse
                        cx="0"
                        cy="-43"
                        rx="13.5"
                        ry="18.5"
                        fill="#F69E9E"
                        fillOpacity="0.62"
                      />
                      {/* Subtle creamy immersion sheen along scoop tip while stirring inside porridge */}
                      <path
                        d="M-15 -50 C-15 -62, -6 -66.5, 0 -66.5 C6 -66.5, 15 -62, 15 -50 C10 -43, -10 -43, -15 -50 Z"
                        fill="#F5DFC2"
                        className={`sb-kit-scoop-immersion ${isPhase2Stirring ? 'is-active' : ''}`}
                      />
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

            {/* 6. Phase-1 Pouring Stream Particles */}
            {pouringIngredient && pourOrigin && (
              <g
                key={`pour-${pouringIngredient.id}`}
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
                          '--pour-x': `${pt.px * pourOrigin.dir}px`,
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

          {/* 7. Minimal Phase-Synced Caption */}
          <div className="sb-kit-note-dock" aria-live="polite">
            {captionIngredient ? (
              <div key={captionIngredient.id} className="sb-kit-active-caption">
                <div className="sb-kit-caption-heading">
                  <span className="sb-kit-caption-no">{captionIngredient.no}</span>
                  <span className="sb-kit-caption-dash" aria-hidden="true">—</span>
                  <span className="sb-kit-caption-title">{captionIngredient.label}</span>
                </div>
                <div className="sb-kit-caption-phrases">
                  {captionIngredient.phrases.slice(0, 3).map((phrase, idx) => (
                    <React.Fragment key={phrase}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{phrase}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ) : (
              <div key="blended" className="sb-kit-active-caption is-blended">
                <div className="sb-kit-caption-heading">
                  <span className="sb-kit-caption-no">6/6</span>
                  <span className="sb-kit-caption-dash" aria-hidden="true">—</span>
                  <span className="sb-kit-caption-title">Organic SEO Recipe Blended</span>
                </div>
                <div className="sb-kit-caption-phrases">
                  <span>Keyword &amp; intent</span>
                  <span aria-hidden="true">·</span>
                  <span>On-page &amp; linking</span>
                  <span aria-hidden="true">·</span>
                  <span>Technical &amp; Search Console</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
