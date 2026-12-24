import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  BEHIND_THE_SCENES_ITEMS,
  type BehindTheScenesSlot,
} from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

interface MosaicRect {
  c: number;
  r: number;
  w: number;
  h: number;
}

/**
 * 6 exact 12x6 tiling configurations (72 units each = 0 empty cells, 0 overlaps).
 * Combined with tile index permutation every 3s, each slot fluidly transforms
 * position, width, height, and aspect ratio like a kinetic Rubik's bento grid.
 */
const DESKTOP_MOSAIC_LAYOUTS: MosaicRect[][] = [
  // 0: Hero Left + Staggered Right
  [
    { c: 0, r: 0, w: 4, h: 4 },
    { c: 4, r: 0, w: 3, h: 2 },
    { c: 7, r: 0, w: 3, h: 2 },
    { c: 10, r: 0, w: 2, h: 3 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 6, r: 2, w: 4, h: 2 },
    { c: 0, r: 4, w: 2, h: 2 },
    { c: 2, r: 4, w: 3, h: 2 },
    { c: 5, r: 4, w: 2, h: 2 },
    { c: 7, r: 4, w: 3, h: 2 },
    { c: 10, r: 3, w: 2, h: 1 },
    { c: 10, r: 4, w: 2, h: 2 },
  ],
  // 1: Top-Right Feature Spotlight
  [
    { c: 0, r: 0, w: 2, h: 3 },
    { c: 2, r: 0, w: 3, h: 2 },
    { c: 5, r: 0, w: 2, h: 2 },
    { c: 7, r: 0, w: 5, h: 3 },
    { c: 2, r: 2, w: 2, h: 2 },
    { c: 4, r: 2, w: 3, h: 2 },
    { c: 0, r: 3, w: 2, h: 3 },
    { c: 7, r: 3, w: 2, h: 3 },
    { c: 9, r: 3, w: 3, h: 2 },
    { c: 2, r: 4, w: 3, h: 2 },
    { c: 5, r: 4, w: 2, h: 2 },
    { c: 9, r: 5, w: 3, h: 1 },
  ],
  // 2: Center Editorial Anchor
  [
    { c: 0, r: 0, w: 3, h: 2 },
    { c: 3, r: 0, w: 2, h: 2 },
    { c: 5, r: 0, w: 4, h: 2 },
    { c: 9, r: 0, w: 3, h: 3 },
    { c: 0, r: 2, w: 3, h: 2 },
    { c: 3, r: 2, w: 4, h: 3 },
    { c: 7, r: 2, w: 2, h: 2 },
    { c: 9, r: 3, w: 3, h: 3 },
    { c: 0, r: 4, w: 3, h: 2 },
    { c: 3, r: 5, w: 2, h: 1 },
    { c: 5, r: 5, w: 2, h: 1 },
    { c: 7, r: 4, w: 2, h: 2 },
  ],
  // 3: Tall Editorial Columns
  [
    { c: 0, r: 0, w: 2, h: 4 },
    { c: 2, r: 0, w: 3, h: 3 },
    { c: 5, r: 0, w: 2, h: 2 },
    { c: 7, r: 0, w: 2, h: 3 },
    { c: 9, r: 0, w: 3, h: 2 },
    { c: 5, r: 2, w: 2, h: 2 },
    { c: 9, r: 2, w: 3, h: 4 },
    { c: 0, r: 4, w: 2, h: 2 },
    { c: 2, r: 3, w: 3, h: 3 },
    { c: 5, r: 4, w: 2, h: 2 },
    { c: 7, r: 3, w: 2, h: 2 },
    { c: 7, r: 5, w: 2, h: 1 },
  ],
  // 4: Panoramic Horizon Split
  [
    { c: 0, r: 0, w: 5, h: 2 },
    { c: 5, r: 0, w: 4, h: 2 },
    { c: 9, r: 0, w: 3, h: 2 },
    { c: 0, r: 2, w: 3, h: 2 },
    { c: 3, r: 2, w: 2, h: 2 },
    { c: 5, r: 2, w: 3, h: 4 },
    { c: 8, r: 2, w: 4, h: 2 },
    { c: 0, r: 4, w: 2, h: 2 },
    { c: 2, r: 4, w: 3, h: 2 },
    { c: 8, r: 4, w: 2, h: 2 },
    { c: 10, r: 4, w: 2, h: 1 },
    { c: 10, r: 5, w: 2, h: 1 },
  ],
  // 5: Bottom-Left Hero Cascade
  [
    { c: 0, r: 0, w: 2, h: 2 },
    { c: 2, r: 0, w: 4, h: 2 },
    { c: 6, r: 0, w: 2, h: 3 },
    { c: 8, r: 0, w: 4, h: 2 },
    { c: 0, r: 2, w: 4, h: 4 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 8, r: 2, w: 2, h: 2 },
    { c: 10, r: 2, w: 2, h: 2 },
    { c: 6, r: 3, w: 2, h: 3 },
    { c: 4, r: 4, w: 2, h: 2 },
    { c: 8, r: 4, w: 2, h: 2 },
    { c: 10, r: 4, w: 2, h: 2 },
  ],
];

/**
 * Exact 6x8 tiling configurations (48 units each) for portrait mobile viewports.
 */
const MOBILE_MOSAIC_LAYOUTS: MosaicRect[][] = [
  [
    { c: 0, r: 0, w: 3, h: 2 },
    { c: 3, r: 0, w: 3, h: 2 },
    { c: 0, r: 2, w: 2, h: 2 },
    { c: 2, r: 2, w: 2, h: 2 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 0, r: 4, w: 4, h: 2 },
    { c: 4, r: 4, w: 2, h: 1 },
    { c: 4, r: 5, w: 2, h: 1 },
    { c: 0, r: 6, w: 2, h: 2 },
    { c: 2, r: 6, w: 2, h: 1 },
    { c: 2, r: 7, w: 2, h: 1 },
    { c: 4, r: 6, w: 2, h: 2 },
  ],
  [
    { c: 0, r: 0, w: 2, h: 2 },
    { c: 2, r: 0, w: 4, h: 2 },
    { c: 0, r: 2, w: 4, h: 2 },
    { c: 4, r: 2, w: 2, h: 1 },
    { c: 4, r: 3, w: 2, h: 1 },
    { c: 0, r: 4, w: 2, h: 2 },
    { c: 2, r: 4, w: 2, h: 1 },
    { c: 2, r: 5, w: 2, h: 1 },
    { c: 4, r: 4, w: 2, h: 2 },
    { c: 0, r: 6, w: 2, h: 2 },
    { c: 2, r: 6, w: 2, h: 2 },
    { c: 4, r: 6, w: 2, h: 2 },
  ],
];

const PALETTE_TOKENS: Record<
  BehindTheScenesSlot['palette'],
  { bg: string; primary: string; secondary: string; ink: string; dot: string }
> = {
  burgundy: {
    bg: '#6B1F2B',
    primary: '#FCC4C4',
    secondary: '#BCE4F4',
    ink: '#FFF7E8',
    dot: '#FFF7E8',
  },
  blue: {
    bg: '#BCE4F4',
    primary: '#052C65',
    secondary: '#FCC4C4',
    ink: '#052C65',
    dot: '#FFF7E8',
  },
  pink: {
    bg: '#FCC4C4',
    primary: '#6B1F2B',
    secondary: '#FFF7E8',
    ink: '#6B1F2B',
    dot: '#052C65',
  },
  navy: {
    bg: '#052C65',
    primary: '#BCE4F4',
    secondary: '#FCC4C4',
    ink: '#FFF7E8',
    dot: '#FCC4C4',
  },
  cream: {
    bg: '#FFEED4',
    primary: '#6B1F2B',
    secondary: '#BCE4F4',
    ink: '#052C65',
    dot: '#FCC4C4',
  },
};

function renderMotifShapes(
  motif: BehindTheScenesSlot['motif'],
  colors: (typeof PALETTE_TOKENS)[BehindTheScenesSlot['palette']]
): string {
  switch (motif) {
    case 'live':
      return `
        <circle cx="200" cy="135" r="76" fill="none" stroke="${colors.primary}" stroke-width="10" opacity="0.88" />
        <circle cx="200" cy="135" r="52" fill="${colors.secondary}" opacity="0.28" />
        <rect x="158" y="102" width="84" height="122" rx="14" fill="${colors.ink}" opacity="0.92" />
        <circle cx="200" cy="144" r="16" fill="${colors.primary}" />
        <circle cx="230" cy="116" r="5" fill="#6B1F2B" />
      `;
    case 'studio':
      return `
        <rect x="76" y="70" width="248" height="162" rx="18" fill="${colors.secondary}" opacity="0.26" />
        <path d="M128 212 L144 106 L256 106 L272 212 Z" fill="${colors.primary}" opacity="0.9" />
        <rect x="136" y="92" width="128" height="22" rx="10" fill="${colors.ink}" />
        <circle cx="200" cy="160" r="24" fill="${colors.dot}" opacity="0.9" />
        <path d="M98 74 L118 58 M302 74 L282 58" stroke="${colors.primary}" stroke-width="6" stroke-linecap="round" />
      `;
    case 'board':
      return `
        <rect x="64" y="54" width="272" height="186" rx="12" fill="${colors.ink}" opacity="0.14" stroke="${colors.primary}" stroke-width="4" />
        <rect x="92" y="84" width="66" height="58" rx="6" fill="${colors.secondary}" transform="rotate(-4 125 113)" />
        <rect x="176" y="78" width="70" height="58" rx="6" fill="${colors.primary}" transform="rotate(3 211 107)" />
        <rect x="140" y="156" width="124" height="52" rx="6" fill="${colors.dot}" opacity="0.85" />
        <path d="M158 112 L178 106 M210 138 L198 158" stroke="${colors.ink}" stroke-width="3" stroke-dasharray="4 4" />
      `;
    case 'pack':
      return `
        <circle cx="290" cy="82" r="52" fill="${colors.secondary}" opacity="0.35" />
        <rect x="116" y="78" width="94" height="148" rx="18" fill="${colors.primary}" />
        <rect x="184" y="102" width="102" height="128" rx="18" fill="${colors.ink}" opacity="0.92" />
        <circle cx="235" cy="166" r="22" fill="${colors.secondary}" />
        <line x1="128" y1="104" x2="196" y2="104" stroke="${colors.dot}" stroke-width="5" stroke-linecap="round" />
      `;
    case 'notes':
      return `
        <rect x="86" y="56" width="164" height="192" rx="12" fill="${colors.ink}" opacity="0.92" transform="rotate(-4 168 152)" />
        <rect x="148" y="68" width="164" height="182" rx="12" fill="${colors.secondary}" opacity="0.88" transform="rotate(5 230 159)" />
        <line x1="176" y1="114" x2="278" y2="122" stroke="${colors.primary}" stroke-width="8" stroke-linecap="round" />
        <line x1="172" y1="144" x2="262" y2="150" stroke="${colors.primary}" stroke-width="8" stroke-linecap="round" opacity="0.65" />
        <line x1="170" y1="174" x2="236" y2="178" stroke="${colors.primary}" stroke-width="8" stroke-linecap="round" opacity="0.45" />
      `;
    case 'table':
    default:
      return `
        <circle cx="118" cy="112" r="34" fill="${colors.primary}" opacity="0.9" />
        <circle cx="200" cy="96" r="38" fill="${colors.secondary}" opacity="0.92" />
        <circle cx="282" cy="112" r="34" fill="${colors.ink}" opacity="0.85" />
        <rect x="74" y="164" width="252" height="72" rx="22" fill="${colors.primary}" opacity="0.32" />
        <rect x="136" y="176" width="128" height="44" rx="10" fill="${colors.dot}" opacity="0.85" />
      `;
  }
}

function buildPlaceholderSvgDataUri(slot: BehindTheScenesSlot): string {
  const colors = PALETTE_TOKENS[slot.palette];
  const shapes = renderMotifShapes(slot.motif, colors);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="${colors.bg}" />
      <circle cx="48" cy="252" r="78" fill="${colors.secondary}" opacity="0.18" />
      <circle cx="356" cy="44" r="56" fill="${colors.primary}" opacity="0.16" />
      ${shapes}
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const BtsSlotArtwork: React.FC<{ slot: BehindTheScenesSlot }> = ({ slot }) => {
  const colors = PALETTE_TOKENS[slot.palette];
  const shapesMarkup = renderMotifShapes(slot.motif, colors);
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className="sb-bts-svg"
      aria-hidden="true"
    >
      <rect width="400" height="300" fill={colors.bg} />
      <circle cx="48" cy="252" r="78" fill={colors.secondary} opacity="0.18" />
      <circle cx="356" cy="44" r="56" fill={colors.primary} opacity="0.16" />
      {/* Safe static geometry defined strictly from local constants */}
      <g dangerouslySetInnerHTML={{ __html: shapesMarkup }} />
    </svg>
  );
};

function createNextMosaicPermutation(prevOrder: number[], seedStep: number): number[] {
  const next = [...prevOrder];
  // Pseudo-random shuffle with guaranteed rotation so large & small positions trade places
  const n = next.length;
  for (let i = n - 1; i > 0; i--) {
    const pseudo = Math.sin((seedStep + 1) * 19.37 + i * 7.13) * 10000;
    const j = Math.floor((pseudo - Math.floor(pseudo)) * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  // Ensure index 0 doesn't stay trapped in slot 0 across consecutive ticks
  if (next[0] === prevOrder[0]) {
    [next[0], next[n - 1]] = [next[n - 1], next[0]];
  }
  return next;
}

/**
 * SLIDE 03 — Behind the Scenes (Kinetic Mosaic Gallery)
 */
export const Slide03BehindScenes: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  onOpenLightbox,
  isLightboxOpen = false,
}) => {
  const [step, setStep] = useState(0);
  const [layoutIdx, setLayoutIdx] = useState(0);
  const [slotOrder, setSlotOrder] = useState<number[]>(() =>
    BEHIND_THE_SCENES_ITEMS.map((_, idx) => idx)
  );
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  // Detect portrait viewport for 6x8 mobile grid adaptation and reduced motion preference
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(max-width: 790px) and (orientation: portrait)');
    const rmq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setIsPortraitViewport(mql.matches);
    const syncMotion = () => setPrefersReducedMotion(rmq.matches);
    sync();
    syncMotion();
    mql.addEventListener?.('change', sync);
    rmq.addEventListener?.('change', syncMotion);
    return () => {
      mql.removeEventListener?.('change', sync);
      rmq.removeEventListener?.('change', syncMotion);
    };
  }, []);

  // Reset calmly on fresh visit
  useEffect(() => {
    if (!isActive) return;
    setLayoutIdx(0);
    setSlotOrder(BEHIND_THE_SCENES_ITEMS.map((_, idx) => idx));
    setStep(0);
    setIsPaused(false);
  }, [visitEpoch, isActive]);

  // Kinetic 3-second transformation — active ONLY while slide is visible, unpaused, lightbox closed, and motion permitted
  useEffect(() => {
    if (!isActive || isPaused || isLightboxOpen || prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setStep((prevStep) => {
        const nextStep = prevStep + 1;
        setLayoutIdx((prevLayout) => {
          const pool = isPortraitViewport
            ? MOBILE_MOSAIC_LAYOUTS.length
            : DESKTOP_MOSAIC_LAYOUTS.length;
          const pseudo = Math.abs(Math.sin(nextStep * 12.9898) * 43758.5453);
          let nextLayout = Math.floor((pseudo - Math.floor(pseudo)) * pool);
          if (nextLayout === prevLayout) {
            nextLayout = (prevLayout + 1) % pool;
          }
          return nextLayout;
        });
        setSlotOrder((prevOrder) => createNextMosaicPermutation(prevOrder, nextStep));
        return nextStep;
      });
    }, 3000);

    return () => window.clearInterval(timer);
  }, [isActive, isPaused, isLightboxOpen, isPortraitViewport, prefersReducedMotion]);

  const activeLayouts = isPortraitViewport
    ? MOBILE_MOSAIC_LAYOUTS
    : DESKTOP_MOSAIC_LAYOUTS;
  const currentRects = activeLayouts[layoutIdx % activeLayouts.length];
  const cols = isPortraitViewport ? 6 : 12;
  const rows = isPortraitViewport ? 8 : 6;

  const handleOpenPhoto = (e: React.MouseEvent<HTMLButtonElement>, slot: BehindTheScenesSlot) => {
    e.stopPropagation();
    onOpenLightbox({
      title: slot.title,
      subtitle: `${slot.category} · Slot Dokumentasi ${slot.slotNo} / 12`,
      tier: slot.photoSrc ? 'verified' : 'pending',
      image: slot.photoSrc || buildPlaceholderSvgDataUri(slot),
      bodyParagraphs: [
        slot.caption,
        slot.photoSrc
          ? 'Dokumentasi foto terpasang langsung dari arsip tim SobatBunda.'
          : 'Slot ini memakai placeholder grafis jujur agar presentasi tidak menampilkan foto fiktif sebagai bukti kegiatan. Untuk mengganti, isi properti photoSrc pada BEHIND_THE_SCENES_ITEMS di portfolioData.ts.',
      ],
      metaPairs: [
        { label: 'Kategori', value: slot.category },
        { label: 'Slot Galeri', value: `${slot.slotNo} dari 12` },
        { label: 'Status Aset', value: slot.photoSrc ? 'Foto Asli Terpasang' : 'Placeholder Jujur' },
      ],
    });
  };

  const realPhotoCount = BEHIND_THE_SCENES_ITEMS.filter((item) => Boolean(item.photoSrc)).length;

  return (
    <div className="sb-bts-canvas" data-step={step}>
      <header className="sb-bts-head">
        <div>
          <h2>
            <span className="maskword">
              <span style={{ '--i': 0 } as React.CSSProperties}>
                Behind the <span className="sb-bts-accent">Scenes</span>
              </span>
            </span>
          </h2>
          <p className="sb-bts-micro">
            The making of SobatBunda · {realPhotoCount > 0 ? `${realPhotoCount}/12 foto asli terpasang` : '0/12 foto asli · slot siap diisi'}
          </p>
        </div>
        {!prefersReducedMotion && (
          <button
            type="button"
            className="sb-bts-pause-btn"
            onClick={(e) => {
              e.stopPropagation();
              setIsPaused((prev) => !prev);
            }}
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Lanjutkan animasi mozaik' : 'Jeda animasi mozaik'}
            data-interactive="true"
          >
            {isPaused ? (
              <>
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        )}
      </header>

      <div
        className="sb-bts-mosaic"
        role="region"
        aria-label="Galeri mozaik dokumentasi behind the scenes SobatBunda"
        data-interactive="true"
      >
        <div className="sb-bts-grid-inner">
          {BEHIND_THE_SCENES_ITEMS.map((item, itemIdx) => {
            const targetBoxIdx = slotOrder[itemIdx] ?? itemIdx;
            const rect = currentRects[targetBoxIdx] || currentRects[itemIdx];
            const tileStyle = {
              left: `calc(${(rect.c / cols) * 100}% + 3px)`,
              top: `calc(${(rect.r / rows) * 100}% + 3px)`,
              width: `calc(${(rect.w / cols) * 100}% - 6px)`,
              height: `calc(${(rect.h / rows) * 100}% - 6px)`,
              '--bts-i': itemIdx,
            } as React.CSSProperties;

            return (
              <button
                key={item.id}
                type="button"
                className={`sb-bts-tile ${item.photoSrc ? 'is-real-photo' : 'is-placeholder-slot'}`}
                style={tileStyle}
                onClick={(e) => handleOpenPhoto(e, item)}
                aria-label={`${item.category}: ${item.title} — ${item.photoSrc ? 'Foto asli' : 'Slot placeholder jujur'} — Klik untuk perbesar`}
              >
                <span className="sb-bts-scrap-tape" aria-hidden="true" />
                {item.photoSrc ? (
                  <img
                    src={item.photoSrc}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="sb-bts-img"
                  />
                ) : (
                  <BtsSlotArtwork slot={item} />
                )}

                <span className="sb-bts-tag" aria-hidden="true">
                  <b>{item.slotNo}</b>
                  <span>{item.category}</span>
                  <em className={`sb-bts-status-dot ${item.photoSrc ? 'is-live' : ''}`}>
                    {item.photoSrc ? 'Foto' : 'Slot'}
                  </em>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
