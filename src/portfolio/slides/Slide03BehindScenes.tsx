import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import {
  BEHIND_THE_SCENES_ITEMS,
  type BehindTheScenesPhoto,
} from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

interface MosaicRect {
  c: number;
  r: number;
  w: number;
  h: number;
}

/**
 * 6 mathematically verified 12x6 tiling configurations (72 units each, zero gaps,
 * zero overlaps, zero skinny h=1 strips). Balanced so landscape 4:3 photos match
 * wider tiles and portrait 3:4 photos match taller/square tiles cleanly.
 */
const DESKTOP_MOSAIC_LAYOUTS: MosaicRect[][] = [
  // 0: Left Hero 4x3 + Right Gallery
  [
    { c: 0, r: 0, w: 4, h: 3 },
    { c: 4, r: 0, w: 3, h: 2 },
    { c: 7, r: 0, w: 3, h: 2 },
    { c: 10, r: 0, w: 2, h: 3 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 6, r: 2, w: 2, h: 2 },
    { c: 8, r: 2, w: 2, h: 2 },
    { c: 0, r: 3, w: 2, h: 3 },
    { c: 2, r: 3, w: 2, h: 3 },
    { c: 4, r: 4, w: 3, h: 2 },
    { c: 7, r: 4, w: 3, h: 2 },
    { c: 10, r: 3, w: 2, h: 3 },
  ],
  // 1: Right Hero 4x3 + Left Gallery
  [
    { c: 0, r: 0, w: 2, h: 3 },
    { c: 2, r: 0, w: 3, h: 2 },
    { c: 5, r: 0, w: 3, h: 2 },
    { c: 8, r: 0, w: 4, h: 3 },
    { c: 2, r: 2, w: 2, h: 2 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 6, r: 2, w: 2, h: 2 },
    { c: 0, r: 3, w: 2, h: 3 },
    { c: 2, r: 4, w: 3, h: 2 },
    { c: 5, r: 4, w: 3, h: 2 },
    { c: 8, r: 3, w: 2, h: 3 },
    { c: 10, r: 3, w: 2, h: 3 },
  ],
  // 2: Center Double Feature + Portrait Wings
  [
    { c: 0, r: 0, w: 2, h: 3 },
    { c: 2, r: 0, w: 2, h: 3 },
    { c: 4, r: 0, w: 4, h: 2 },
    { c: 8, r: 0, w: 2, h: 3 },
    { c: 10, r: 0, w: 2, h: 3 },
    { c: 4, r: 2, w: 4, h: 2 },
    { c: 0, r: 3, w: 2, h: 3 },
    { c: 2, r: 3, w: 2, h: 3 },
    { c: 4, r: 4, w: 2, h: 2 },
    { c: 6, r: 4, w: 2, h: 2 },
    { c: 8, r: 3, w: 2, h: 3 },
    { c: 10, r: 3, w: 2, h: 3 },
  ],
  // 3: Asymmetric Center Split
  [
    { c: 0, r: 0, w: 3, h: 2 },
    { c: 3, r: 0, w: 2, h: 3 },
    { c: 5, r: 0, w: 4, h: 2 },
    { c: 9, r: 0, w: 3, h: 2 },
    { c: 0, r: 2, w: 3, h: 2 },
    { c: 5, r: 2, w: 2, h: 2 },
    { c: 7, r: 2, w: 2, h: 2 },
    { c: 9, r: 2, w: 3, h: 2 },
    { c: 0, r: 4, w: 3, h: 2 },
    { c: 3, r: 3, w: 2, h: 3 },
    { c: 5, r: 4, w: 4, h: 2 },
    { c: 9, r: 4, w: 3, h: 2 },
  ],
  // 4: Right Tall Twins + Left Stack
  [
    { c: 0, r: 0, w: 3, h: 2 },
    { c: 3, r: 0, w: 3, h: 2 },
    { c: 6, r: 0, w: 2, h: 3 },
    { c: 8, r: 0, w: 2, h: 3 },
    { c: 10, r: 0, w: 2, h: 3 },
    { c: 0, r: 2, w: 2, h: 2 },
    { c: 2, r: 2, w: 2, h: 2 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 0, r: 4, w: 3, h: 2 },
    { c: 3, r: 4, w: 3, h: 2 },
    { c: 6, r: 3, w: 3, h: 3 },
    { c: 9, r: 3, w: 3, h: 3 },
  ],
  // 5: Bottom-Left Hero 4x3 + Right Gallery
  [
    { c: 0, r: 0, w: 2, h: 3 },
    { c: 2, r: 0, w: 2, h: 3 },
    { c: 4, r: 0, w: 3, h: 2 },
    { c: 7, r: 0, w: 3, h: 2 },
    { c: 10, r: 0, w: 2, h: 3 },
    { c: 4, r: 2, w: 2, h: 2 },
    { c: 6, r: 2, w: 2, h: 2 },
    { c: 8, r: 2, w: 2, h: 2 },
    { c: 0, r: 3, w: 4, h: 3 },
    { c: 4, r: 4, w: 3, h: 2 },
    { c: 7, r: 4, w: 3, h: 2 },
    { c: 10, r: 3, w: 2, h: 3 },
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

/**
 * Assigns every photograph to a layout tile matching its orientation while
 * smoothly rotating both groups so every photo receives prominent hero turns.
 */
function buildOrientationAwareAssignment(
  items: BehindTheScenesPhoto[],
  rects: MosaicRect[],
  step: number,
  isPortraitViewport: boolean
): number[] {
  const aspectFactor = isPortraitViewport ? 0.85 : 1.14;
  const rankedRectIndices = rects
    .map((rect, idx) => ({
      idx,
      ratio: (rect.w / rect.h) * aspectFactor,
      area: rect.w * rect.h,
    }))
    .sort((a, b) => b.ratio - a.ratio || b.area - a.area)
    .map((entry) => entry.idx);

  const landscapeItems: number[] = [];
  const portraitItems: number[] = [];
  items.forEach((item, idx) => {
    if (item.orientation === 'landscape') landscapeItems.push(idx);
    else portraitItems.push(idx);
  });

  const landscapeSlots = rankedRectIndices.slice(0, landscapeItems.length);
  const portraitSlots = rankedRectIndices.slice(landscapeItems.length);

  // Also sort portrait slots by area descending on alternate steps so each portrait gets hero turns
  const rotatedLandscape = landscapeItems.map(
    (_, i) => landscapeItems[(i + step) % landscapeItems.length]
  );
  const rotatedPortrait = portraitItems.map(
    (_, i) => portraitItems[(i + step * 2) % portraitItems.length]
  );

  const assignment = new Array<number>(items.length).fill(0);
  rotatedLandscape.forEach((itemIdx, pos) => {
    assignment[itemIdx] = landscapeSlots[pos];
  });
  rotatedPortrait.forEach((itemIdx, pos) => {
    assignment[itemIdx] = portraitSlots[pos];
  });
  return assignment;
}

/**
 * SLIDE 03 — Behind the Scenes (The Living Photo Journal)
 */
export const Slide03BehindScenes: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const [step, setStep] = useState(0);
  const [layoutIdx, setLayoutIdx] = useState(0);
  const [isPortraitViewport, setIsPortraitViewport] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const viewerCloseRef = useRef<HTMLButtonElement | null>(null);

  const isViewerOpen = viewerIndex !== null;

  // Preload all 12 photographs once so mosaic transitions never flicker or show blank tiles
  useEffect(() => {
    let active = true;
    BEHIND_THE_SCENES_ITEMS.forEach((item) => {
      const img = new Image();
      img.onload = () => {
        if (active) {
          setLoadedMap((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }));
        }
      };
      img.onerror = () => {
        if (active) {
          setLoadedMap((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }));
        }
      };
      img.src = item.photoSrc;
    });
    return () => {
      active = false;
    };
  }, []);

  // Detect portrait viewport & reduced motion preference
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

  // Reset calmly on slide revisit; close viewer when leaving slide
  useEffect(() => {
    if (!isActive) {
      setViewerIndex(null);
      return;
    }
    setLayoutIdx(0);
    setStep(0);
    setIsPaused(false);
    setViewerIndex(null);
  }, [visitEpoch, isActive]);

  // Kinetic 4.5-second transformation — paused whenever slide inactive, user paused, viewer open, or reduced motion
  useEffect(() => {
    if (!isActive || isPaused || isViewerOpen || prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      const pool = isPortraitViewport
        ? MOBILE_MOSAIC_LAYOUTS.length
        : DESKTOP_MOSAIC_LAYOUTS.length;
      setStep((prev) => prev + 1);
      setLayoutIdx((prev) => (prev + 1) % pool);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isActive, isPaused, isViewerOpen, isPortraitViewport, prefersReducedMotion]);

  const closeViewer = useCallback(() => setViewerIndex(null), []);

  const stepViewer = useCallback((delta: number) => {
    setViewerIndex((prev) => {
      if (prev === null) return null;
      const total = BEHIND_THE_SCENES_ITEMS.length;
      return (prev + delta + total) % total;
    });
  }, []);

  // Focus close button & intercept Escape / Arrow keys when viewer is open
  useEffect(() => {
    if (!isViewerOpen) return;
    viewerCloseRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        closeViewer();
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        e.preventDefault();
        stepViewer(1);
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        e.preventDefault();
        stepViewer(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isViewerOpen, closeViewer, stepViewer]);

  const activeLayouts = isPortraitViewport
    ? MOBILE_MOSAIC_LAYOUTS
    : DESKTOP_MOSAIC_LAYOUTS;
  const currentRects = activeLayouts[layoutIdx % activeLayouts.length];
  const cols = isPortraitViewport ? 6 : 12;
  const rows = isPortraitViewport ? 8 : 6;

  const slotOrder = useMemo(
    () =>
      buildOrientationAwareAssignment(
        BEHIND_THE_SCENES_ITEMS,
        currentRects,
        step,
        isPortraitViewport
      ),
    [currentRects, step, isPortraitViewport]
  );

  const activeViewerPhoto =
    viewerIndex !== null ? BEHIND_THE_SCENES_ITEMS[viewerIndex] : null;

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
          <p className="sb-bts-micro">The moments in between.</p>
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
        className="sb-bts-mosaic sb-bts-journal"
        role="region"
        aria-label="Behind the scenes photo gallery"
        data-interactive="true"
      >
        <div className="sb-bts-grid-inner">
          {BEHIND_THE_SCENES_ITEMS.map((item, itemIdx) => {
            const targetBoxIdx = slotOrder[itemIdx] ?? itemIdx;
            const rect = currentRects[targetBoxIdx] || currentRects[itemIdx];
            const isLoaded = Boolean(loadedMap[item.id]);
            const tileStyle = {
              left: `calc(${(rect.c / cols) * 100}% + 4px)`,
              top: `calc(${(rect.r / rows) * 100}% + 4px)`,
              width: `calc(${(rect.w / cols) * 100}% - 8px)`,
              height: `calc(${(rect.h / rows) * 100}% - 8px)`,
              '--bts-i': itemIdx,
            } as React.CSSProperties;

            return (
              <button
                key={item.id}
                type="button"
                className={`sb-bts-tile sb-bts-photo-tile ${
                  item.orientation === 'portrait' ? 'is-portrait' : 'is-landscape'
                } ${isLoaded ? 'is-loaded' : ''}`}
                style={tileStyle}
                onClick={(e) => {
                  e.stopPropagation();
                  setViewerIndex(itemIdx);
                }}
                aria-label={item.alt}
              >
                <img
                  src={item.photoSrc}
                  alt={item.alt}
                  decoding="async"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="sb-bts-img"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimalist Captionless Full-Screen Photo Lightbox */}
      {activeViewerPhoto && (
        <div
          className="sb-bts-viewer-backdrop pf-no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Photo preview"
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            closeViewer();
          }}
        >
          <button
            ref={viewerCloseRef}
            type="button"
            className="sb-bts-viewer-close"
            onClick={(e) => {
              e.stopPropagation();
              closeViewer();
            }}
            aria-label="Tutup pratinjau foto"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="sb-bts-viewer-nav is-prev"
            onClick={(e) => {
              e.stopPropagation();
              stepViewer(-1);
            }}
            aria-label="Foto sebelumnya"
          >
            <ChevronLeft className="w-6 h-6" aria-hidden="true" />
          </button>

          <div
            className="sb-bts-viewer-frame"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              key={activeViewerPhoto.id}
              src={activeViewerPhoto.photoSrc}
              alt={activeViewerPhoto.alt}
              className="sb-bts-viewer-img"
            />
          </div>

          <button
            type="button"
            className="sb-bts-viewer-nav is-next"
            onClick={(e) => {
              e.stopPropagation();
              stepViewer(1);
            }}
            aria-label="Foto berikutnya"
          >
            <ChevronRight className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
