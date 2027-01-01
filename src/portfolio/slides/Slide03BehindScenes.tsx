import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import {
  BEHIND_THE_SCENES_ITEMS,
  type BehindTheScenesPhoto,
} from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

interface MosaicRect {
  c: number;
  r: number;
  w: number;
  h: number;
}

interface WashiConfig {
  corner: 'tl' | 'tr';
  tone: 'pink' | 'blue' | 'butter';
  rotate: number;
}

// Curated subset of 5 photos receiving dainty corner washi tape accents along outer top edges
const WASHI_TAPE_MAP: Record<number, WashiConfig> = {
  0: { corner: 'tl', tone: 'pink', rotate: -18 },
  2: { corner: 'tr', tone: 'blue', rotate: 16 },
  5: { corner: 'tl', tone: 'butter', rotate: -14 },
  8: { corner: 'tr', tone: 'pink', rotate: 19 },
  10: { corner: 'tl', tone: 'blue', rotate: -16 },
};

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
  const [step, setStep] = useSyncedState<number>('step', 0);
  const [layoutIdx, setLayoutIdx] = useSyncedState<number>('layoutIdx', 0);
  const [isPortraitViewport, setIsPortraitViewport] = useState(false);
  const [isPaused, setIsPaused] = useSyncedState<boolean>('isPaused', false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [viewerIndex, setViewerIndex] = useSyncedState<number | null>('viewerIndex', null);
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

  const isAmbientPaused = !isActive || isPaused || isViewerOpen || prefersReducedMotion;

  return (
    <>
      {/* Full-bleed Memory Board scrapbook background strictly behind the kinetic collage */}
      <div
        className="sb-bts-memory-bg"
        data-paused={isAmbientPaused ? 'true' : 'false'}
        aria-hidden="true"
      >
        <div className="sb-bts-paper-glow" />
        <div className="sb-bts-dot-grid" />
        <div className="sb-bts-paper-grain" />

        {/* Subtle pastel scrapbook paper corners tucked in far viewport margins */}
        <span className="sb-bts-corner-scrap is-tl" />
        <span className="sb-bts-corner-scrap is-br" />
        <span className="sb-bts-corner-scrap is-tr-note" />

        {/* Hand-drawn margin doodles distributed across negative space (never over photos) */}
        <svg
          className="sb-bts-doodle-layer"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {/* Top-left header loop swirl */}
          <path
            className="sb-bts-doodle is-float-a"
            d="M28 118 C42 96, 62 112, 48 128 C38 140, 26 128, 36 116"
            stroke="#6B1F2B"
            strokeOpacity="0.28"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Top center-right curved trail between heading and Pause button */}
          <path
            className="sb-bts-doodle is-drift"
            d="M780 68 C842 52, 916 80, 984 62"
            stroke="#052C65"
            strokeOpacity="0.2"
            strokeWidth="1.8"
            strokeDasharray="5 6"
            strokeLinecap="round"
          />
          <circle cx="998" cy="59" r="3" fill="#FCC4C4" fillOpacity="0.9" />
          <circle cx="764" cy="72" r="2.5" fill="#BCE4F4" fillOpacity="0.95" />

          {/* Far-left vertical margin heart + stitched line */}
          <g transform="translate(26, 390) rotate(-10)">
            <g className="sb-bts-doodle is-float-b">
              <path
                d="M14 23 C14 23 3 15 3 8.5 C3 4.8 6 2.5 9.2 2.5 C11.4 2.5 13 3.8 14 5.4 C15 3.8 16.6 2.5 18.8 2.5 C22 2.5 25 4.8 25 8.5 C25 15 14 23 14 23 Z"
                fill="#FCC4C4"
                fillOpacity="0.72"
                stroke="#6B1F2B"
                strokeOpacity="0.42"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </g>
          </g>
          <path
            d="M36 446 L36 530"
            stroke="#6B1F2B"
            strokeOpacity="0.16"
            strokeWidth="1.6"
            strokeDasharray="4 7"
            strokeLinecap="round"
          />
          <g transform="translate(20, 620) rotate(8)">
            <g className="sb-bts-doodle is-float-a">
              <path
                d="M11 1 L13.4 7.8 L20.5 8.2 L15 12.6 L16.8 19.6 L11 15.6 L5.2 19.6 L7 12.6 L1.5 8.2 L8.6 7.8 Z"
                fill="#F5DDA0"
                fillOpacity="0.75"
                stroke="#6B1F2B"
                strokeOpacity="0.32"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Far-right margin twinkle star + delicate swirl + heart outline */}
          <g transform="translate(1394, 240) rotate(6)">
            <g className="sb-bts-doodle is-float-a">
              <path
                d="M12 1 C12.6 7.2 15.8 10.4 22 11 C15.8 11.6 12.6 14.8 12 21 C11.4 14.8 8.2 11.6 2 11 C8.2 10.4 11.4 7.2 12 1 Z"
                fill="#BCE4F4"
                fillOpacity="0.88"
                stroke="#052C65"
                strokeOpacity="0.3"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
            </g>
          </g>
          <path
            className="sb-bts-doodle is-drift"
            d="M1402 455 C1422 478, 1384 510, 1408 538"
            stroke="#052C65"
            strokeOpacity="0.2"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <g transform="translate(1392, 610) rotate(12)">
            <g className="sb-bts-doodle is-float-b">
              <path
                d="M12 20 C12 20 3 13 3 7.5 C3 4.5 5.4 2.5 8 2.5 C9.8 2.5 11.2 3.5 12 4.8 C12.8 3.5 14.2 2.5 16 2.5 C18.6 2.5 21 4.5 21 7.5 C21 13 12 20 12 20 Z"
                fill="none"
                stroke="#6B1F2B"
                strokeOpacity="0.32"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Bottom-margin stitched scrapbook marks & subtle curved doodles */}
          <path
            d="M190 834 C240 822, 300 844, 360 830"
            stroke="#6B1F2B"
            strokeOpacity="0.18"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="382" cy="828" r="3" fill="#BCE4F4" fillOpacity="0.9" />
          <circle cx="395" cy="834" r="2.2" fill="#FCC4C4" fillOpacity="0.9" />

          <g transform="translate(1070, 822) rotate(-6)">
            <path
              d="M10 1 C10.5 6 13 8.5 18 9 C13 9.5 10.5 12 10 17 C9.5 12 7 9.5 2 9 C7 8.5 9.5 6 10 1 Z"
              fill="#FCC4C4"
              fillOpacity="0.72"
              stroke="#6B1F2B"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
          <path
            d="M1110 832 L1215 832"
            stroke="#052C65"
            strokeOpacity="0.16"
            strokeWidth="1.6"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />

          {/* Subtle photo-transition beat doodles (re-trigger gently each time layout shuffles) */}
          <g
            key={`beat-${step}`}
            className={`sb-bts-beat-group ${!isAmbientPaused && step > 0 ? 'is-beat' : ''}`}
          >
            <g transform="translate(1082, 58)">
              <g className="sb-bts-beat-star">
                <path
                  d="M10 1 C10.6 5.8 13.2 8.4 18 9 C13.2 9.6 10.6 12.2 10 17 C9.4 12.2 6.8 9.6 2 9 C6.8 8.4 9.4 5.8 10 1 Z"
                  fill="#F5DDA0"
                  stroke="#6B1F2B"
                  strokeOpacity="0.32"
                  strokeWidth="1.1"
                />
              </g>
            </g>
            <g transform="translate(524, 62)">
              <g className="sb-bts-beat-star">
                <path
                  d="M8 0.5 C8.5 4.4 10.6 6.5 14.5 7 C10.6 7.5 8.5 9.6 8 13.5 C7.5 9.6 5.4 7.5 1.5 7 C5.4 6.5 7.5 4.4 8 0.5 Z"
                  fill="#FCC4C4"
                  stroke="#6B1F2B"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
              </g>
            </g>
            <g transform="translate(26, 200)">
              <g className="sb-bts-beat-star">
                <path
                  d="M8 0.5 C8.5 4.4 10.6 6.5 14.5 7 C10.6 7.5 8.5 9.6 8 13.5 C7.5 9.6 5.4 7.5 1.5 7 C5.4 6.5 7.5 4.4 8 0.5 Z"
                  fill="#BCE4F4"
                  stroke="#052C65"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
              </g>
            </g>
            <g transform="translate(692, 824)">
              <g className="sb-bts-beat-star">
                <path
                  d="M8 0.5 C8.5 4.4 10.6 6.5 14.5 7 C10.6 7.5 8.5 9.6 8 13.5 C7.5 9.6 5.4 7.5 1.5 7 C5.4 6.5 7.5 4.4 8 0.5 Z"
                  fill="#F5DDA0"
                  stroke="#6B1F2B"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
              </g>
            </g>
          </g>
        </svg>
      </div>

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
              const washi = WASHI_TAPE_MAP[itemIdx];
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
                  } ${isLoaded ? 'is-loaded' : ''} ${washi ? 'has-washi' : ''}`}
                  style={tileStyle}
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewerIndex(itemIdx);
                  }}
                  aria-label={item.alt}
                >
                  <span className="sb-bts-img-clip">
                    <img
                      src={item.photoSrc}
                      alt={item.alt}
                      decoding="async"
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="sb-bts-img"
                    />
                  </span>
                  {washi && (
                    <span
                      aria-hidden="true"
                      className={`sb-bts-washi is-corner-${washi.corner} is-tone-${washi.tone}`}
                      style={{ '--washi-rot': `${washi.rotate}deg` } as React.CSSProperties}
                    />
                  )}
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
    </>
  );
};
