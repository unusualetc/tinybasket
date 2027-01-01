import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSyncedState } from '../SlideSyncContext';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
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
  floatDelaySec: number;
  floatDurSec: number;
  accentColor: string;
  secondaryColor: string;
  outlineColor: string;
  particleShape: 'grain' | 'flake' | 'bead' | 'pearl' | 'leaf' | 'crystal';
  summary: string;
}

const STEP_DURATION_MS = 1200; // 250ms lift/open, 250ms travel, 400ms pour, 300ms return/close
const LAND_TIME_MS = 780; // Appears in bowl cleanly inside the pouring window

const BOWL_CENTER_X = 600;
const BOWL_CENTER_Y = 224;
const BOWL_SCALE = 1.02;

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
    dx: 311,
    dy: 26,
    tiltDeg: 44,
    floatDelaySec: 0,
    floatDurSec: 4.2,
    accentColor: '#F3C76E',
    secondaryColor: '#FCE6A6',
    outlineColor: '#6B1F2B',
    particleShape: 'grain',
    summary: 'Riset kata kunci potensial seputar MPASI berdasarkan kebutuhan pencarian.',
  },
  {
    id: 'onpage',
    no: '02',
    label: 'On-Page SEO',
    side: 'left',
    x: 125,
    y: 250,
    dx: 341,
    dy: -112,
    tiltDeg: 44,
    floatDelaySec: 0.7,
    floatDurSec: 4.6,
    accentColor: '#FCC4C4',
    secondaryColor: '#F59A9A',
    outlineColor: '#6B1F2B',
    particleShape: 'flake',
    summary: 'Optimasi judul, deskripsi, dan struktur artikel.',
  },
  {
    id: 'linking',
    no: '03',
    label: 'Internal Linking',
    side: 'left',
    x: 165,
    y: 388,
    dx: 301,
    dy: -250,
    tiltDeg: 44,
    floatDelaySec: 1.4,
    floatDurSec: 3.9,
    accentColor: '#BCE4F4',
    secondaryColor: '#76BEE0',
    outlineColor: '#052C65',
    particleShape: 'bead',
    summary: 'Menautkan artikel dengan bacaan pendukung yang relevan.',
  },
  {
    id: 'technical',
    no: '04',
    label: 'Technical SEO',
    side: 'right',
    x: 1045,
    y: 112,
    dx: -311,
    dy: 26,
    tiltDeg: -44,
    floatDelaySec: 0.4,
    floatDurSec: 4.4,
    accentColor: '#052C65',
    secondaryColor: '#BCE4F4',
    outlineColor: '#052C65',
    particleShape: 'pearl',
    summary: 'Memastikan halaman website dapat ditemukan dan diindeks Google.',
  },
  {
    id: 'content',
    no: '05',
    label: 'Content Strategy',
    side: 'right',
    x: 1075,
    y: 250,
    dx: -341,
    dy: -112,
    tiltDeg: -44,
    floatDelaySec: 1.1,
    floatDurSec: 4.8,
    accentColor: '#85A78B',
    secondaryColor: '#B8D4BD',
    outlineColor: '#052C65',
    particleShape: 'leaf',
    summary: 'Merencanakan topik, kategori, dan publikasi artikel edukasi.',
  },
  {
    id: 'monitoring',
    no: '06',
    label: 'Search Monitoring',
    side: 'right',
    x: 1035,
    y: 388,
    dx: -301,
    dy: -250,
    tiltDeg: -44,
    floatDelaySec: 1.8,
    floatDurSec: 4.1,
    accentColor: '#6B1F2B',
    secondaryColor: '#FCC4C4',
    outlineColor: '#6B1F2B',
    particleShape: 'crystal',
    summary: 'Memantau performa artikel melalui Google Search Console.',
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

// Smoothly staggered drop particles tuned to the pouring window inside the 1.2s sequence
const POUR_TRAJECTORIES = [
  { delay: '0.48s', px: 58, py: 74, rot: 24 },
  { delay: '0.52s', px: 74, py: 84, rot: -20 },
  { delay: '0.56s', px: 64, py: 94, rot: 36 },
  { delay: '0.60s', px: 86, py: 80, rot: -28 },
  { delay: '0.64s', px: 70, py: 96, rot: 18 },
];

// Four-point star centered at (0,0), crisp concave geometry matching Slide 16 mockup
const FOUR_POINT_STAR_PATH =
  'M0 -11 Q1.8 -2.2 11 0 Q1.8 2.2 0 11 Q-1.8 2.2 -11 0 Q-1.8 -2.2 0 -11 Z';

// 12 ambient pastel four-point sparkles positioned strictly in open warm ivory lanes
// (zero overlap with 6 jars, jar labels, napkin/bowl, or bottom explanation panel)
const AMBIENT_SPARKLES: Array<{
  x: number;
  y: number;
  scale: number;
  color: string;
  dur: string;
  delay: string;
  rotStart: string;
  rotEnd: string;
  maxOpacity: string;
}> = [
  // Left open lane + safe left margin
  { x: 296, y: 82, scale: 0.96, color: '#F5A4AD', dur: '3.2s', delay: '0.1s', rotStart: '-10deg', rotEnd: '12deg', maxOpacity: '0.92' },
  { x: 354, y: 154, scale: 1.24, color: '#F2CA5A', dur: '3.8s', delay: '1.3s', rotStart: '6deg', rotEnd: '-14deg', maxOpacity: '0.95' },
  { x: 258, y: 224, scale: 0.88, color: '#7EC8E8', dur: '2.9s', delay: '2.1s', rotStart: '-8deg', rotEnd: '10deg', maxOpacity: '0.9' },
  { x: 334, y: 308, scale: 0.78, color: '#F5A4AD', dur: '4.3s', delay: '0.8s', rotStart: '12deg', rotEnd: '-8deg', maxOpacity: '0.86' },
  { x: 254, y: 358, scale: 0.72, color: '#F2CA5A', dur: '3.6s', delay: '2.7s', rotStart: '-6deg', rotEnd: '14deg', maxOpacity: '0.84' },
  { x: 58, y: 138, scale: 0.82, color: '#F3C76E', dur: '4.6s', delay: '1.7s', rotStart: '8deg', rotEnd: '-10deg', maxOpacity: '0.82' },
  // Right open lane + safe right margin
  { x: 848, y: 96, scale: 0.88, color: '#7EC8E8', dur: '3.5s', delay: '0.5s', rotStart: '-12deg', rotEnd: '8deg', maxOpacity: '0.92' },
  { x: 916, y: 176, scale: 1.2, color: '#F5A4AD', dur: '4.1s', delay: '1.9s', rotStart: '10deg', rotEnd: '-12deg', maxOpacity: '0.94' },
  { x: 840, y: 266, scale: 0.96, color: '#F2CA5A', dur: '2.7s', delay: '2.5s', rotStart: '-8deg', rotEnd: '12deg', maxOpacity: '0.94' },
  { x: 924, y: 326, scale: 0.78, color: '#7EC8E8', dur: '4.5s', delay: '1.1s', rotStart: '14deg', rotEnd: '-6deg', maxOpacity: '0.86' },
  { x: 938, y: 368, scale: 0.68, color: '#F5A4AD', dur: '3.3s', delay: '3.0s', rotStart: '-10deg', rotEnd: '10deg', maxOpacity: '0.82' },
  { x: 1144, y: 372, scale: 0.86, color: '#F3C76E', dur: '4.0s', delay: '0.3s', rotStart: '6deg', rotEnd: '-14deg', maxOpacity: '0.84' },
];

// 6 soft drifting ambient particles in the open warm ivory space
const AMBIENT_PARTICLES: Array<{
  x: number;
  y: number;
  r: number;
  color: string;
  dur: string;
  delay: string;
  driftX: string;
  driftY: string;
}> = [
  { x: 46, y: 368, r: 2.8, color: '#7EC8E8', dur: '6.2s', delay: '0.4s', driftX: '4px', driftY: '-9px' },
  { x: 292, y: 276, r: 2.5, color: '#F2CA5A', dur: '7.4s', delay: '1.6s', driftX: '5px', driftY: '-10px' },
  { x: 364, y: 72, r: 3.1, color: '#F5A4AD', dur: '6.8s', delay: '0.9s', driftX: '-3px', driftY: '-8px' },
  { x: 846, y: 178, r: 2.6, color: '#F5A4AD', dur: '7.8s', delay: '2.2s', driftX: '4px', driftY: '-9px' },
  { x: 932, y: 82, r: 3.0, color: '#7EC8E8', dur: '6.5s', delay: '1.2s', driftX: '-5px', driftY: '-8px' },
  { x: 1142, y: 152, r: 2.7, color: '#F2CA5A', dur: '8.2s', delay: '2.8s', driftX: '-4px', driftY: '-10px' },
];

// Staggered arrival flash sparkle offsets around the landing zone in bowl coordinates
const BOWL_FLASH_SPARKS = [
  { x: -24, y: -18, scale: 0.62, color: '#F2CA5A', rot: '-18deg' },
  { x: 24, y: -16, scale: 0.56, color: '#FFFDF8', rot: '22deg' },
  { x: -30, y: 8, scale: 0.48, color: '#F5A4AD', rot: '12deg' },
  { x: 28, y: 10, scale: 0.52, color: '#7EC8E8', rot: '-14deg' },
  { x: 0, y: -28, scale: 0.68, color: '#FFFDF8', rot: '8deg' },
  { x: 2, y: 20, scale: 0.46, color: '#F2CA5A', rot: '-26deg' },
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

// Harmonious optical pastel rainbow wedges arranged clockwise around the bowl well
// (Yellow -> Mint -> Baby Blue -> Lavender -> Pink -> Soft Peach) so blending never turns muddy
const RAINBOW_SWIRL_SEGMENTS: Array<{
  id: IngredientId;
  angle: number;
  gradId: string;
  innerColor: string;
  outerColor: string;
  ribbonColor: string;
}> = [
  {
    id: 'keyword',
    angle: 0,
    gradId: 'sbKitSwirlYellow',
    innerColor: '#FFF3AE',
    outerColor: '#FFE169',
    ribbonColor: '#FFF9D6',
  },
  {
    id: 'content',
    angle: 60,
    gradId: 'sbKitSwirlMint',
    innerColor: '#C9F7DE',
    outerColor: '#86E2B3',
    ribbonColor: '#E6FCF0',
  },
  {
    id: 'linking',
    angle: 120,
    gradId: 'sbKitSwirlBlue',
    innerColor: '#C2EDFF',
    outerColor: '#7BD0F7',
    ribbonColor: '#E6F7FF',
  },
  {
    id: 'technical',
    angle: 180,
    gradId: 'sbKitSwirlLavender',
    innerColor: '#E3D8FF',
    outerColor: '#BE9FFF',
    ribbonColor: '#F3EEFF',
  },
  {
    id: 'onpage',
    angle: 240,
    gradId: 'sbKitSwirlPink',
    innerColor: '#FFD0E3',
    outerColor: '#FF9AC3',
    ribbonColor: '#FFEAF2',
  },
  {
    id: 'monitoring',
    angle: 300,
    gradId: 'sbKitSwirlPeach',
    innerColor: '#FFDCC9',
    outerColor: '#FFAE85',
    ribbonColor: '#FFF0E8',
  },
];

// One curved spiral wedge covering ~70deg so neighboring pastel colors overlap seamlessly with zero gaps
const RAINBOW_WEDGE_PATH =
  'M 0 0 C 22 -8, 46 -22, 68 0 A 68 68 0 0 1 25.5 63 C 37.6 34.4, 15.7 17.4, 0 0 Z';
const RAINBOW_RIBBON_PATH = 'M 5 2 C 18 -6, 35 -10, 48 2';

// Bowl broth fill opacity grows gradually with each added ingredient (0/6 = completely empty bowl)
const FILL_LEVEL_OPACITY = [0, 0.28, 0.48, 0.65, 0.78, 0.9, 1];

export const Slide13SeoStrategy: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  isLightboxOpen = false,
  liveArticles,
}) => {
  const [addedIds, setAddedIds] = useSyncedState<IngredientId[]>('addedIds', []);
  const [pouringId, setPouringId] = useSyncedState<IngredientId | null>('pouringId', null);
  const [selectedId, setSelectedId] = useSyncedState<IngredientId | null>('selectedId', null);
  const [isStirring, setIsStirring] = useSyncedState<boolean>('isStirring', false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const isPourLockedRef = useRef<boolean>(false);
  const landTimerRef = useRef<number | null>(null);
  const finishPourTimerRef = useRef<number | null>(null);

  const articleCount = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles).length,
    [liveArticles]
  );

  const clearAllTimers = () => {
    if (landTimerRef.current !== null) {
      window.clearTimeout(landTimerRef.current);
      landTimerRef.current = null;
    }
    if (finishPourTimerRef.current !== null) {
      window.clearTimeout(finishPourTimerRef.current);
      finishPourTimerRef.current = null;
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

  const resetRecipeState = () => {
    clearAllTimers();
    isPourLockedRef.current = false;
    setAddedIds([]);
    setPouringId(null);
    setSelectedId(null);
    setIsStirring(false);
  };

  // Start clean every time the presenter enters or revisits the slide (no autoplay!)
  useEffect(() => {
    resetRecipeState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, visitEpoch]);

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleResetRecipe = (e: React.MouseEvent) => {
    e.stopPropagation();
    resetRecipeState();
  };

  const handleSelectJar = (item: KitchenIngredient, e: React.SyntheticEvent) => {
    e.stopPropagation();

    // If this ingredient is already in the bowl, just reopen its explanation without duplicating anything
    if (addedIds.includes(item.id)) {
      setSelectedId(item.id);
      return;
    }

    // Guard against rapid clicking or overlapping pour animations
    if (isPourLockedRef.current) {
      return;
    }

    setSelectedId(item.id);

    if (prefersReducedMotion) {
      setAddedIds((prev) => {
        if (prev.includes(item.id)) return prev;
        const next = [...prev, item.id];
        if (next.length === ALL_INGREDIENT_IDS.length) {
          setIsStirring(true);
        }
        return next;
      });
      return;
    }

    isPourLockedRef.current = true;
    setPouringId(item.id);

    landTimerRef.current = window.setTimeout(() => {
      landTimerRef.current = null;
      setAddedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    }, LAND_TIME_MS);

    finishPourTimerRef.current = window.setTimeout(() => {
      finishPourTimerRef.current = null;
      setPouringId(null);
      isPourLockedRef.current = false;

      setAddedIds((prev) => {
        const next = prev.includes(item.id) ? prev : [...prev, item.id];
        if (next.length === ALL_INGREDIENT_IDS.length) {
          setIsStirring(true);
        }
        return next;
      });
    }, STEP_DURATION_MS);
  };

  const pouringIngredient =
    isActive && !prefersReducedMotion && pouringId
      ? KITCHEN_INGREDIENTS.find((k) => k.id === pouringId) || null
      : null;

  const selectedIngredient = selectedId
    ? KITCHEN_INGREDIENTS.find((i) => i.id === selectedId) || null
    : null;

  const isComplete = addedIds.length === ALL_INGREDIENT_IDS.length;
  const isFinalStirActive = isActive && isComplete && isStirring;
  const fillOpacity = FILL_LEVEL_OPACITY[Math.min(addedIds.length, 6)] ?? 0;

  const pourOrigin = pouringIngredient
    ? pouringIngredient.side === 'left'
      ? { x: 486, y: 136, dir: 1 }
      : { x: 714, y: 136, dir: -1 }
    : null;

  const hasResettableState = addedIds.length > 0 || selectedId !== null || pouringId !== null;
  const motionPaused = isLightboxOpen;

  return (
    <div
      className="sb-kit-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
      data-phase={isFinalStirActive ? 'stirring' : pouringId ? 'pouring' : 'manual'}
      data-paused={motionPaused ? 'true' : 'false'}
      data-progress={`${addedIds.length}/6`}
    >
      {/* Minimal Editorial Header */}
      <header className="sb-kit-head">
        <div className="sb-kit-head-left">
          <div className="sb-kit-title-row">
            <h2 className="sb-kit-title">
              <span className="maskword">
                <span>Six Ingredients Behind Discovery</span>
              </span>
            </h2>
          </div>
        </div>

        <nav className="sb-kit-head-links" aria-label="Kontrol resep SEO Kitchen">
          <span
            className={`sb-kit-progress-text ${isComplete ? 'is-complete' : ''}`}
            aria-live="polite"
          >
            {addedIds.length} of 6 ingredients added
          </span>
          <span className="sb-kit-sep" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleResetRecipe}
            disabled={!hasResettableState}
            className="sb-kit-playbtn"
            aria-label="Reset resep SEO Kitchen"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reset Recipe</span>
          </button>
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
            aria-label="Ilustrasi meja dapur interaktif SobatBunda: klik enam toples bahan SEO untuk menuangkannya ke mangkuk biru bayi"
          >
            <defs>
              <radialGradient id="sbKitTableGlow" cx="46%" cy="38%" r="74%">
                <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.98" />
                <stop offset="56%" stopColor="#FFF7E8" stopOpacity="0.94" />
                <stop offset="100%" stopColor="#F7E8CC" stopOpacity="0.98" />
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

              {RAINBOW_SWIRL_SEGMENTS.map((seg) => (
                <radialGradient
                  key={seg.gradId}
                  id={seg.gradId}
                  cx="0"
                  cy="0"
                  r="64"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={seg.innerColor} />
                  <stop offset="68%" stopColor={seg.outerColor} />
                  <stop offset="100%" stopColor={seg.outerColor} />
                </radialGradient>
              ))}

              <radialGradient id="sbKitRainbowSheen" cx="38%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
                <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#7A5FA8" stopOpacity="0.08" />
              </radialGradient>

              <linearGradient id="sbKitRainbowSpoonTip" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE169" />
                <stop offset="32%" stopColor="#FF9AC3" />
                <stop offset="66%" stopColor="#BE9FFF" />
                <stop offset="100%" stopColor="#7BD0F7" />
              </linearGradient>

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
            </g>

            {/* 1b. Ambient Pastel Sparkles & Floating Magic Particles (always gentle behind props) */}
            <g className="sb-kit-ambient-magic" aria-hidden="true">
              {AMBIENT_PARTICLES.map((p, idx) => (
                <circle
                  key={`amb-dot-${idx}`}
                  cx={p.x}
                  cy={p.y}
                  r={p.r}
                  fill={p.color}
                  className="sb-kit-amb-dot"
                  style={
                    {
                      '--amb-dur': p.dur,
                      '--amb-delay': p.delay,
                      '--amb-dx': p.driftX,
                      '--amb-dy': p.driftY,
                    } as React.CSSProperties
                  }
                />
              ))}
              {AMBIENT_SPARKLES.map((s, idx) => (
                <g key={`amb-sp-${idx}`} transform={`translate(${s.x}, ${s.y})`}>
                  <path
                    d={FOUR_POINT_STAR_PATH}
                    fill={s.color}
                    className="sb-kit-amb-spark"
                    style={
                      {
                        '--amb-dur': s.dur,
                        '--amb-delay': s.delay,
                        '--amb-scale': s.scale,
                        '--amb-rot-a': s.rotStart,
                        '--amb-rot-b': s.rotEnd,
                        '--amb-max-op': s.maxOpacity,
                      } as React.CSSProperties
                    }
                  />
                </g>
              ))}
            </g>

            {/* 2. Pink Gingham Napkin (elevated slightly to clear the editorial panel cleanly) */}
            <g transform={`translate(${BOWL_CENTER_X}, ${BOWL_CENTER_Y}) scale(${BOWL_SCALE})`}>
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

            {/* 3. Large Baby Blue Feeding Bowl (starts empty, fills gradually as presenter adds each jar) */}
            <g transform={`translate(${BOWL_CENTER_X}, ${BOWL_CENTER_Y}) scale(${BOWL_SCALE})`}>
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
                {/* Empty-bowl inner ceramic floor */}
                <circle
                  cx="0"
                  cy="2"
                  r="56"
                  fill="#EEF8FC"
                  stroke="#8BC8E2"
                  strokeOpacity={addedIds.length === 0 ? 0.55 : 0.25}
                  strokeWidth="1.2"
                  strokeDasharray={addedIds.length === 0 ? '5 5' : 'none'}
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

                {/* Progressive Pastel Rainbow Mixture + Persistent Ingredients + Stirring Swirl */}
                <g className="sb-kit-bowl-contents" clipPath="url(#sbKitPorridgeClip)">
                  {/* Subtle pastel cream wash that appears only after the first ingredient lands */}
                  <circle
                    cx="0"
                    cy="2"
                    r="56"
                    fill="#FFFDF8"
                    className="sb-kit-fill-base"
                    style={{ opacity: fillOpacity * 0.92 }}
                  />

                  {/* Full-Surface Pastel Rainbow Wheel (6 distinct ribbons introduced per ingredient) */}
                  <g transform="translate(0, 2)">
                    <g
                      className={`sb-kit-rainbow-wheel ${isFinalStirActive ? 'is-swirling' : ''}`}
                    >
                      {RAINBOW_SWIRL_SEGMENTS.map((seg) => {
                        const isPresent = addedIds.includes(seg.id);
                        return (
                          <g
                            key={seg.id}
                            transform={`rotate(${seg.angle})`}
                            className={`sb-kit-rainbow-wedge ${isPresent ? 'is-in' : ''} ${
                              isFinalStirActive ? 'is-vivid' : ''
                            }`}
                          >
                            <path d={RAINBOW_WEDGE_PATH} fill={`url(#${seg.gradId})`} />
                            {/* Distinct smooth color highlight ribbon flowing along each swirl arm */}
                            <path
                              d={RAINBOW_RIBBON_PATH}
                              fill="none"
                              stroke={seg.ribbonColor}
                              strokeOpacity={isFinalStirActive ? 0.78 : 0.45}
                              strokeWidth={isFinalStirActive ? 7.5 : 5}
                              strokeLinecap="round"
                            />
                          </g>
                        );
                      })}
                    </g>
                  </g>

                  {/* Glossy swirl drag arcs synced with the spoon orbit when recipe completes */}
                  <g
                    transform="translate(0, 2)"
                    className={`sb-kit-porridge-swirl ${isFinalStirActive ? 'is-active' : ''}`}
                  >
                    <path
                      d="M-20 -10 C-10 -24, 16 -22, 20 -4 C24 12, -4 20, -16 6"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity={isFinalStirActive ? 0.72 : 0}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M8 -32 A34 34 0 0 1 32 10"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity={isFinalStirActive ? 0.62 : 0}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-30 14 A34 34 0 0 1 -10 -32"
                      fill="none"
                      stroke="#FFF9E6"
                      strokeOpacity={isFinalStirActive ? 0.56 : 0}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Soft creamy dome highlight giving the rainbow swirl a velvety texture */}
                  {addedIds.length > 0 && (
                    <circle
                      cx="0"
                      cy="2"
                      r="56"
                      fill="url(#sbKitRainbowSheen)"
                      className="sb-kit-rainbow-sheen"
                      pointerEvents="none"
                    />
                  )}

                  {/* Poured Ingredients — Remain visible inside bowl until completion stir blends them */}
                  <g className={`sb-kit-mixed-layer ${isFinalStirActive ? 'is-swirling' : ''}`}>
                    {addedIds.map((mId) => {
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
                                } ${isFinalStirActive ? 'is-blending' : ''}`}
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

                    {/* Subtle seasoning specks visible in the final blended texture */}
                    <g
                      className={`sb-kit-tiny-specks ${isFinalStirActive ? 'is-active' : ''}`}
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

                {/* Subtle inner empty hint count directly inside bowl center before first click */}
                {addedIds.length === 0 && (
                  <g className="sb-kit-bowl-empty-hint" aria-hidden="true">
                    <text
                      x="0"
                      y="-2"
                      textAnchor="middle"
                      className="sb-kit-bowl-hint-num"
                    >
                      0 / 6
                    </text>
                    <text
                      x="0"
                      y="15"
                      textAnchor="middle"
                      className="sb-kit-bowl-hint-sub"
                    >
                      Empty Bowl
                    </text>
                  </g>
                )}
              </g>
            </g>

            {/* 4. Six Illustrated Ingredient Jars */}
            <g className="sb-kit-jars-layer">
              {KITCHEN_INGREDIENTS.map((jar) => {
                const isPouring = pouringIngredient?.id === jar.id;
                const isAdded = addedIds.includes(jar.id);
                const isSelected = selectedId === jar.id;

                return (
                  <g
                    key={jar.id}
                    transform={`translate(${jar.x}, ${jar.y})`}
                    style={
                      {
                        '--dx': `${jar.dx}px`,
                        '--dy': `${jar.dy}px`,
                        '--tilt': `${jar.tiltDeg}deg`,
                        '--float-delay': `${jar.floatDelaySec}s`,
                        '--float-dur': `${jar.floatDurSec}s`,
                      } as React.CSSProperties
                    }
                    className={`sb-kit-jar-root is-side-${jar.side} ${
                      isPouring ? 'is-pouring' : ''
                    } ${isAdded ? 'is-added' : ''} ${isSelected ? 'is-selected' : ''}`}
                  >
                    <g className="sb-kit-jar-enter">
                      {/* Soft Selection Halo */}
                      {isSelected && (
                        <circle
                          cx="0"
                          cy="8"
                          r="52"
                          fill="none"
                          stroke="#6B1F2B"
                          strokeOpacity="0.34"
                          strokeWidth="2"
                          strokeDasharray="6 4"
                          className="sb-kit-jar-halo"
                          aria-hidden="true"
                        />
                      )}

                      {/* Grounded Coaster Mat */}
                      <circle
                        cx="0"
                        cy="8"
                        r="46"
                        fill={isPouring ? '#FCE6A6' : isSelected ? '#FFF4DE' : '#FFFDF8'}
                        fillOpacity={isPouring ? 0.72 : isSelected ? 0.92 : 0.78}
                        stroke={isPouring || isSelected ? '#6B1F2B' : isAdded ? '#245B34' : '#052C65'}
                        strokeOpacity={isPouring || isSelected ? 0.65 : isAdded ? 0.36 : 0.16}
                        strokeWidth={isPouring || isSelected ? 2.2 : isAdded ? 1.6 : 1.2}
                        strokeDasharray={isAdded || isPouring || isSelected ? 'none' : '4 4'}
                      />

                      {/* Subtle Added Completion Badge on Coaster */}
                      {isAdded && (
                        <g className="sb-kit-jar-check" transform="translate(34, -26)" aria-hidden="true">
                          <circle cx="0" cy="0" r="10" fill="#245B34" stroke="#FFFDF8" strokeWidth="2" />
                          <path
                            d="M-4 0.3 L-1.2 3.2 L4.4 -2.8"
                            fill="none"
                            stroke="#FFFDF8"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </g>
                      )}

                      {/* Interactive Jar Hit Area */}
                      <g
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        aria-label={`${jar.no} ${jar.label}${
                          isAdded ? ' (sudah ditambahkan, buka kembali penjelasan)' : ': klik untuk menambahkan ke mangkuk'
                        }`}
                        className="sb-kit-jar-hit"
                        onClick={(e) => handleSelectJar(jar, e)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectJar(jar, e);
                          }
                        }}
                      >
                        <rect x="-58" y="-52" width="116" height="132" fill="transparent" />

                        <g className="sb-kit-jar-float">
                          <g className="sb-kit-jar-anim-wrap">
                            {/* Travel + Tilt Body (painted beneath lid so closed lid wraps opening cleanly) */}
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

                            {/* Centered Cylindrical Lid Group (origin anchored at exact lid center y=-25) */}
                            <g transform="translate(0, -25)" aria-hidden="true">
                              <g className="sb-kit-jar-lid">
                                {/* Soft contact shadow resting along jar neck */}
                                <ellipse
                                  cx="0"
                                  cy="5.2"
                                  rx="24.2"
                                  ry="7.6"
                                  fill="#052C65"
                                  fillOpacity="0.14"
                                />
                                {/* Cylindrical lid skirt aligned precisely to jar opening (rx 24.5 vs neck rx 23) */}
                                <path
                                  d="M-24.5 -3 L-24.5 3.5 A24.5 7.8 0 0 0 24.5 3.5 L24.5 -3 Z"
                                  fill="#F4E3C3"
                                  stroke="#052C65"
                                  strokeWidth="1.8"
                                  strokeLinejoin="round"
                                />
                                {/* Subtle left sheen on lid skirt */}
                                <path
                                  d="M-19 0.2 L-19 5.8"
                                  stroke="#FFFDF8"
                                  strokeOpacity="0.65"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                />
                                {/* Lid top face matching opening perspective ratio */}
                                <ellipse
                                  cx="0"
                                  cy="-3"
                                  rx="24.5"
                                  ry="7.8"
                                  fill={jar.secondaryColor}
                                  stroke="#052C65"
                                  strokeWidth="1.8"
                                />
                                {/* Subtle curved top highlight */}
                                <path
                                  d="M-14 -6.4 A17 4.8 0 0 1 7 -7.8"
                                  fill="none"
                                  stroke="#FFFDF8"
                                  strokeOpacity="0.72"
                                  strokeWidth="1.7"
                                  strokeLinecap="round"
                                />
                                {/* Knob base shadow + centered round knob */}
                                <ellipse
                                  cx="0"
                                  cy="-2.2"
                                  rx="5.2"
                                  ry="2.1"
                                  fill="#052C65"
                                  fillOpacity="0.16"
                                />
                                <circle
                                  cx="0"
                                  cy="-5.2"
                                  r="4"
                                  fill="#FFF7E8"
                                  stroke="#052C65"
                                  strokeWidth="1.5"
                                />
                              </g>
                            </g>
                          </g>
                        </g>
                      </g>

                      {/* Permanently Visible Jar Label */}
                      <g
                        className="sb-kit-jar-label-grp"
                        onClick={(e) => handleSelectJar(jar, e)}
                      >
                        <rect
                          x="-68"
                          y="49"
                          width="136"
                          height="25"
                          rx="6"
                          fill={isPouring || isSelected ? '#6B1F2B' : '#FFFDF8'}
                          fillOpacity={isPouring || isSelected ? 1 : 0.96}
                          stroke={isPouring || isSelected ? '#6B1F2B' : isAdded ? '#245B34' : '#052C65'}
                          strokeOpacity={isPouring || isSelected ? 1 : isAdded ? 0.35 : 0.2}
                          strokeWidth="1.3"
                        />
                        <text
                          x="0"
                          y="65.5"
                          textAnchor="middle"
                          className="sb-kit-jar-label-txt"
                          fill={isPouring || isSelected ? '#FFF7E8' : '#052C65'}
                        >
                          {jar.label}
                        </text>
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 5. Pink Salmon Baby Spoon (dips & stirs when all 6 ingredients are added) */}
            <g transform={`translate(${BOWL_CENTER_X}, ${BOWL_CENTER_Y}) scale(${BOWL_SCALE})`} className="sb-kit-spoon-layer">
              <g className="sb-kit-spoon-enter">
                <g className={`sb-kit-spoon-dip ${isFinalStirActive ? 'is-stirring' : ''}`}>
                  <g className={`sb-kit-spoon-orbit ${isFinalStirActive ? 'is-stirring' : ''}`}>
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
                      <path
                        d="M-15 -50 C-15 -62, -6 -66.5, 0 -66.5 C6 -66.5, 15 -62, 15 -50 C10 -43, -10 -43, -15 -50 Z"
                        fill="url(#sbKitRainbowSpoonTip)"
                        className={`sb-kit-scoop-immersion ${isFinalStirActive ? 'is-active' : ''}`}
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

            {/* 6. Presenter-Triggered Sparkle Trail + Pouring Stream Particles + Arrival Flash */}
            {pouringIngredient && pourOrigin && (
              <>
                <g
                  key={`trail-${pouringIngredient.id}`}
                  className="sb-kit-trail-layer"
                  aria-hidden="true"
                >
                  {[0.14, 0.28, 0.44, 0.6, 0.76, 0.9].map((t, idx) => {
                    const tx = pouringIngredient.x + pouringIngredient.dx * t;
                    const ty =
                      pouringIngredient.y -
                      10 +
                      pouringIngredient.dy * t -
                      Math.sin(t * Math.PI) * 20;
                    const trailColor =
                      idx % 3 === 0
                        ? pouringIngredient.accentColor
                        : idx % 3 === 1
                        ? '#F2CA5A'
                        : '#FFFDF8';
                    const trailStroke =
                      idx % 3 === 2 ? pouringIngredient.secondaryColor : 'none';
                    return (
                      <g key={idx} transform={`translate(${tx}, ${ty})`}>
                        <path
                          d={FOUR_POINT_STAR_PATH}
                          fill={trailColor}
                          stroke={trailStroke}
                          strokeWidth={trailStroke === 'none' ? 0 : 1.4}
                          className="sb-kit-trail-spark"
                          style={
                            {
                              '--trail-delay': `${(0.16 + idx * 0.068).toFixed(3)}s`,
                              '--trail-scale': `${(0.62 + (idx % 2) * 0.24).toFixed(2)}`,
                              '--trail-rot': `${idx % 2 === 0 ? 18 : -18}deg`,
                            } as React.CSSProperties
                          }
                        />
                      </g>
                    );
                  })}
                </g>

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

                {/* Brief arrival flash & radiating glint synced with ingredient landing (~0.74s) */}
                <g
                  key={`flash-${pouringIngredient.id}`}
                  transform={`translate(${BOWL_CENTER_X}, ${BOWL_CENTER_Y}) scale(${BOWL_SCALE})`}
                  className="sb-kit-bowl-flash"
                  aria-hidden="true"
                >
                  <g transform={`translate(${pouringIngredient.side === 'left' ? -18 : 18}, -4)`}>
                    <circle
                      cx="0"
                      cy="0"
                      r="34"
                      fill="none"
                      stroke={pouringIngredient.accentColor}
                      strokeWidth="3.5"
                      className="sb-kit-flash-ring"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r="20"
                      fill="#FFFDF8"
                      className="sb-kit-flash-core"
                    />
                    {BOWL_FLASH_SPARKS.map((sp, idx) => (
                      <g key={idx} transform={`translate(${sp.x}, ${sp.y})`}>
                        <path
                          d={FOUR_POINT_STAR_PATH}
                          fill={sp.color}
                          stroke={sp.color === '#FFFDF8' ? '#F2CA5A' : 'none'}
                          strokeWidth="1.2"
                          className="sb-kit-flash-ray"
                          style={
                            {
                              '--ray-scale': sp.scale,
                              '--ray-rot': sp.rot,
                              '--ray-delay': `${(0.64 + idx * 0.025).toFixed(3)}s`,
                            } as React.CSSProperties
                          }
                        />
                      </g>
                    ))}
                  </g>
                </g>
              </>
            )}

            {/* 6b. Elegant Pastel Celebration Sparkles around the bowl once 6/6 ingredients swirl together */}
            {isFinalStirActive && (
              <g className="sb-kit-complete-sparkles" aria-hidden="true">
                <circle
                  cx={BOWL_CENTER_X}
                  cy={BOWL_CENTER_Y}
                  r="134"
                  fill="none"
                  stroke="#F2CA5A"
                  strokeWidth="2.5"
                  className="sb-kit-celeb-ring"
                />
                <circle
                  cx={BOWL_CENTER_X}
                  cy={BOWL_CENTER_Y}
                  r="152"
                  fill="none"
                  stroke="#F5A4AD"
                  strokeWidth="1.8"
                  strokeDasharray="6 8"
                  className="sb-kit-celeb-ring is-outer"
                />
                <circle cx="470" cy="226" r="5.5" fill="#F5A4AD" className="sb-kit-spark s1" />
                <circle cx="730" cy="222" r="5.5" fill="#7EC8E8" className="sb-kit-spark s2" />
                <circle cx="542" cy="110" r="4.8" fill="#86E2B3" className="sb-kit-spark s5" />
                <circle cx="658" cy="336" r="4.8" fill="#FFAE85" className="sb-kit-spark s6" />
                <circle cx="598" cy="96" r="4" fill="#F2CA5A" className="sb-kit-spark s3" />
                <circle cx="602" cy="348" r="4" fill="#BE9FFF" className="sb-kit-spark s4" />
                <g transform="translate(504, 166) scale(1.05)">
                  <path d={FOUR_POINT_STAR_PATH} fill="#F2CA5A" className="sb-kit-spark s3" />
                </g>
                <g transform="translate(696, 162) scale(1.02)">
                  <path d={FOUR_POINT_STAR_PATH} fill="#BE9FFF" className="sb-kit-spark s4" />
                </g>
                <g transform="translate(496, 290) scale(0.88)">
                  <path d={FOUR_POINT_STAR_PATH} fill="#FFFDF8" stroke="#F5A4AD" strokeWidth="1.4" className="sb-kit-spark s2" />
                </g>
                <g transform="translate(702, 286) scale(0.88)">
                  <path d={FOUR_POINT_STAR_PATH} fill="#FFFDF8" stroke="#86E2B3" strokeWidth="1.4" className="sb-kit-spark s1" />
                </g>
                <g transform="translate(462, 182) scale(0.76)">
                  <path d={FOUR_POINT_STAR_PATH} fill="#7EC8E8" className="sb-kit-spark s6" />
                </g>
                <g transform="translate(740, 266) scale(0.78)">
                  <path d={FOUR_POINT_STAR_PATH} fill="#F5A4AD" className="sb-kit-spark s5" />
                </g>
              </g>
            )}
          </svg>

          {/* 7. Compact Projection-Friendly Explanation Panel */}
          <div className="sb-kit-note-dock" aria-live="polite">
            {isComplete && (
              <div className="sb-kit-complete-banner" role="status">
                <span className="sb-kit-complete-title">Our Recipe for Organic Growth.</span>
                <span className="sb-kit-complete-sub">
                  Enam strategi. Satu tujuan: lebih mudah ditemukan.
                </span>
              </div>
            )}

            {selectedIngredient ? (
              <article
                key={selectedIngredient.id}
                className="sb-kit-editorial-panel is-filled"
              >
                <h3 className="sb-kit-ed-title">
                  <span
                    className="sb-kit-ed-swatch"
                    style={{ backgroundColor: selectedIngredient.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{selectedIngredient.no} — {selectedIngredient.label}</span>
                </h3>
                <p className="sb-kit-ed-summary">{selectedIngredient.summary}</p>
              </article>
            ) : (
              <div className="sb-kit-editorial-panel is-empty">
                <p className="sb-kit-empty-prompt">Select an ingredient to begin.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
