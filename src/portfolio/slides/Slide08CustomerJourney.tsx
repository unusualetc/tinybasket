import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { type SlideRenderProps } from './EditorialShared';
import { useSlideAction, useSyncedState } from '../SlideSyncContext';
import {
  JourneyAmbientScenery,
  StopIllustration,
  type JourneyStageId,
} from './JourneyIllustrations';

interface JourneyStageSpec {
  id: JourneyStageId;
  num: string;
  label: string;
  funnelCategory: string;
  speechText: string;
  placement: 'above' | 'below';
  bubbleSide: 'above-head' | 'below-peg';
  anchor: { x: number; y: number };
  fallbackProgress: number;
}

const VIEWBOX_W = 1200;
const VIEWBOX_H = 560;

// Spacious winding road centered harmoniously inside the expanded 1200×560 landscape
const JOURNEY_PATH_D =
  'M 136 354 C 256 354, 324 214, 444 214 C 564 214, 632 354, 752 354 C 872 354, 940 214, 1060 214';

// Repeat-order arc sweeps from Return's left shoulder cleanly above Shop toward Explore
const REPEAT_LOOP_PATH_D = 'M 1016 178 C 918 22, 582 22, 484 152';

const SARI_AVATAR_SRC = '/images/personas/sari.webp';

const JOURNEY_STAGES: JourneyStageSpec[] = [
  {
    id: 'discover',
    num: '01',
    label: 'Discover',
    funnelCategory: 'TOFU · Awareness',
    speechText: '“Pulang kerja udah capek. Besok masak MPASI apa lagi, ya?”',
    placement: 'above',
    bubbleSide: 'below-peg',
    anchor: { x: 136, y: 354 },
    fallbackProgress: 0,
  },
  {
    id: 'explore',
    num: '02',
    label: 'Explore',
    funnelCategory: 'MOFU · Interest',
    speechText: '“Produknya praktis sih, tapi komposisinya aman nggak buat anakku?”',
    placement: 'below',
    bubbleSide: 'above-head',
    anchor: { x: 444, y: 214 },
    fallbackProgress: 0.34,
  },
  {
    id: 'shop',
    num: '03',
    label: 'Shop',
    funnelCategory: 'BOFU · Action',
    speechText: '“Kayaknya abon ini cocok buat stok di rumah. Coba beli satu dulu, deh.”',
    placement: 'above',
    bubbleSide: 'below-peg',
    anchor: { x: 752, y: 354 },
    fallbackProgress: 0.67,
  },
  {
    id: 'return',
    num: '04',
    label: 'Return',
    funnelCategory: 'Retention · Repeat',
    speechText: '“Anakku ternyata suka! Besok coba varian lain, ah.”',
    placement: 'below',
    bubbleSide: 'above-head',
    anchor: { x: 1060, y: 214 },
    fallbackProgress: 1,
  },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const Slide08CustomerJourney: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [targetIdx, setTargetIdx] = useSyncedState<number>('targetIdx', 0);
  const [arrivedIdx, setArrivedIdx] = useSyncedState<number>('arrivedIdx', 0);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [bubbleVisible, setBubbleVisible] = useState<boolean>(true);
  const [arrivalPulseEpoch, setArrivalPulseEpoch] = useState<number>(0);
  const [replayEpoch, setReplayEpoch] = useState<number>(0);

  const trackFrameRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const traversedPathRef = useRef<SVGPathElement | null>(null);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const pinBodyRef = useRef<HTMLSpanElement | null>(null);
  const pinFrameRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pegRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const totalPathLenRef = useRef<number>(1180);
  const stopProgressRef = useRef<number[]>(JOURNEY_STAGES.map((s) => s.fallbackProgress));
  const currentProgressRef = useRef<number>(0);
  const moveTokenRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const hasMountedRef = useRef<boolean>(false);
  const hasUserMovedRef = useRef<boolean>(false);
  const lastVisitEpochRef = useRef<number>(visitEpoch);

  const activeStage = JOURNEY_STAGES[arrivedIdx];
  const isTraveling = isMoving && targetIdx !== arrivedIdx;
  const showBubble = bubbleVisible && !isMoving && !isTraveling;

  // Imperatively place the shared pin+bubble anchor at the exact SVG centerline point
  // and synchronize the pink traversed route fill.
  const applyProgressToDom = useCallback((progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    currentProgressRef.current = clamped;

    const pathEl = pathRef.current;
    const anchorEl = anchorRef.current;
    const traversedEl = traversedPathRef.current;
    const len = totalPathLenRef.current;

    if (pathEl && len > 0) {
      const pt = pathEl.getPointAtLength(len * clamped);
      if (anchorEl) {
        anchorEl.style.left = `${(pt.x / VIEWBOX_W) * 100}%`;
        anchorEl.style.top = `${(pt.y / VIEWBOX_H) * 100}%`;
      }
      if (traversedEl) {
        traversedEl.setAttribute('stroke-dasharray', String(len));
        traversedEl.setAttribute('stroke-dashoffset', String(Math.max(0, len * (1 - clamped))));
      }
    }
  }, []);

  // Dynamically anchor the speech bubble directly to Sari's avatar coordinate origin,
  // maintaining a proportional 12–20px gap, keeping the tail aimed directly at Sari's head,
  // and clamping cleanly within the landscape boundaries across all viewports/fullscreen.
  const positionBubbleToAvatar = useCallback(() => {
    const frameEl = trackFrameRef.current;
    const anchorEl = anchorRef.current;
    const pinFrameEl = pinFrameRef.current;
    const bubbleEl = bubbleRef.current;
    if (!frameEl || !anchorEl || !pinFrameEl || !bubbleEl) return;

    const frameRect = frameEl.getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();
    const pinFrameRect = pinFrameEl.getBoundingClientRect();
    if (frameRect.width <= 0 || frameRect.height <= 0) return;

    const stage = JOURNEY_STAGES[arrivedIdx];
    const pegEl = pegRefs.current[arrivedIdx];
    const pegRect = pegEl?.getBoundingClientRect();

    const frameW = frameRect.width;
    const frameH = frameRect.height;
    const bw = bubbleEl.offsetWidth;
    const bh = bubbleEl.offsetHeight;
    if (bw <= 0 || bh <= 0) return;

    // Proportional gap strictly in the 12–20px range relative to the active presentation frame
    const gapPx = clamp(Math.round(frameW * 0.0135), 12, 20);
    const safeMargin = frameW < 820 ? 10 : frameW < 1050 ? 12 : 14;
    const safeRightMargin = frameW < 820 ? 8 : 10;

    // Exact anchor origin in track-frame pixel space (pin tip sits right at (anchorX, anchorY))
    const anchorX = anchorRect.left - frameRect.left;
    const anchorY = anchorRect.top - frameRect.top;
    // Use layout offsetHeight of pin-body so the arrival settle bounce never shifts bubble height
    const pinBodyH = pinBodyRef.current?.offsetHeight ?? 0;
    const avatarTopLocalY =
      pinBodyH > 0
        ? -pinBodyH
        : pinFrameRect.height > 0
          ? pinFrameRect.top - frameRect.top - anchorY
          : -74;
    const pegBottomLocalY =
      pegRect && pegRect.height > 0 ? pegRect.bottom - frameRect.top - anchorY : 42;

    const minFrameX = safeMargin - anchorX;
    const maxFrameX = frameW - safeRightMargin - bw - anchorX;
    const minFrameY = safeMargin - anchorY;
    const maxFrameY = frameH - safeMargin - bh - anchorY;

    let localLeft = -bw / 2;
    let localTop = avatarTopLocalY - gapPx - bh;

    if (stage.bubbleSide === 'above-head') {
      // Positioned directly above Sari's circular head with exact 12–20px gap
      localTop = clamp(avatarTopLocalY - gapPx - bh, minFrameY, maxFrameY);

      if (stage.id === 'explore') {
        // Nudge slightly left so bubble stays clear of the Repeat Order loop arc
        const halfPin = pinFrameRect.width > 0 ? pinFrameRect.width / 2 : 34;
        localLeft = clamp(halfPin + Math.round(gapPx * 0.65) - bw, minFrameX, maxFrameX);
      } else {
        // Return (04): center on Sari first, then automatically clamp inside the right boundary
        // and clear the Repeat Order loop shoulder where viewport width is compact
        const loopSafeMinX = frameW * 0.802 - anchorX;
        const desiredLeft = Math.max(-bw / 2, Math.min(loopSafeMinX, maxFrameX));
        localLeft = clamp(desiredLeft, minFrameX, maxFrameX);
      }
    } else {
      // Discover (01) & Shop (03): positioned cleanly below the active checkpoint peg
      // so the numbered badge, road dot, and neighboring illustrations remain 100% unobstructed
      const desiredRatio = stage.id === 'discover' ? 0.34 : 0.46;
      localLeft = clamp(-bw * desiredRatio, minFrameX, maxFrameX);
      localTop = clamp(pegBottomLocalY + gapPx, minFrameY, maxFrameY);
    }

    // Tail x along bubble edge points directly toward Sari's head centerline (local x = 0)
    const tailPad = bw < 190 ? 18 : 22;
    const tailX = clamp(-localLeft, tailPad, Math.max(tailPad, bw - tailPad));

    bubbleEl.style.left = `${Math.round(localLeft * 10) / 10}px`;
    bubbleEl.style.top = `${Math.round(localTop * 10) / 10}px`;
    bubbleEl.style.setProperty('--jrn-tail-x', `${Math.round(tailX * 10) / 10}px`);
    bubbleEl.style.visibility = 'visible';
  }, [arrivedIdx]);

  // Sample exact arc-length parameter t on the mounted SVG curve for every checkpoint anchor.
  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const len = pathEl.getTotalLength();
    if (!Number.isFinite(len) || len <= 0) return;
    totalPathLenRef.current = len;

    const samples = 400;
    const sampledPoints: { t: number; x: number; y: number }[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = pathEl.getPointAtLength(len * t);
      sampledPoints.push({ t, x: pt.x, y: pt.y });
    }

    const mapped = JOURNEY_STAGES.map((stage) => {
      let bestT = stage.fallbackProgress;
      let bestDist = Infinity;
      for (const p of sampledPoints) {
        const dx = p.x - stage.anchor.x;
        const dy = p.y - stage.anchor.y;
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
          bestDist = d;
          bestT = p.t;
        }
      }
      return bestT;
    });

    stopProgressRef.current = mapped;
    applyProgressToDom(mapped[0] ?? 0);
    hasMountedRef.current = true;
  }, [applyProgressToDom]);

  // Reset cleanly to Discover when entering or leaving the slide.
  useEffect(() => {
    moveTokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    lastVisitEpochRef.current = visitEpoch;

    if (!isActive) {
      setIsMoving(false);
      setBubbleVisible(false);
      return;
    }

    const startT = stopProgressRef.current[0] ?? 0;
    hasUserMovedRef.current = false;
    setTargetIdx(0);
    setArrivedIdx(0);
    setIsMoving(false);
    setBubbleVisible(true);
    setArrivalPulseEpoch((n) => n + 1);
    applyProgressToDom(startT);
  }, [isActive, visitEpoch, applyProgressToDom]);

  // Smooth, interruptible, distance-based SVG path traversal (manual interaction only).
  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (visitEpoch !== lastVisitEpochRef.current) return;
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const len = pathEl.getTotalLength();
    if (!Number.isFinite(len) || len <= 0) return;
    totalPathLenRef.current = len;

    const targetT = stopProgressRef.current[targetIdx] ?? JOURNEY_STAGES[targetIdx].fallbackProgress;
    const startT = currentProgressRef.current;
    const token = ++moveTokenRef.current;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const distanceRatio = Math.abs(targetT - startT);
    if (distanceRatio < 0.0015 || prefersReducedMotion || !isActive) {
      applyProgressToDom(targetT);
      setArrivedIdx(targetIdx);
      setIsMoving(false);
      setBubbleVisible(true);
      setArrivalPulseEpoch((n) => n + 1);
      return;
    }

    const distancePx = distanceRatio * len;
    const duration = Math.min(1280, Math.max(480, distancePx * 1.08));
    let startTime: number | null = null;
    setBubbleVisible(false);
    setIsMoving(true);

    const step = (now: number) => {
      if (moveTokenRef.current !== token) return;
      if (startTime === null) startTime = now;

      const ratio = Math.min(1, (now - startTime) / duration);
      const eased = easeInOutCubic(ratio);
      const nextT = startT + (targetT - startT) * eased;

      applyProgressToDom(nextT);

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        applyProgressToDom(targetT);
        setArrivedIdx(targetIdx);
        setIsMoving(false);
        setBubbleVisible(true);
        setArrivalPulseEpoch((n) => n + 1);
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetIdx, isActive, visitEpoch, applyProgressToDom]);

  // Synchronously measure & anchor the speech bubble right after arrival and on every resize/fullscreen change.
  useLayoutEffect(() => {
    if (!showBubble || !isActive) return;
    positionBubbleToAvatar();
    const rafId = requestAnimationFrame(() => positionBubbleToAvatar());
    return () => cancelAnimationFrame(rafId);
  }, [showBubble, isActive, arrivedIdx, arrivalPulseEpoch, positionBubbleToAvatar]);

  useEffect(() => {
    const frameEl = trackFrameRef.current;
    if (!frameEl || !isActive) return;

    const handleResize = () => {
      if (showBubble) positionBubbleToAvatar();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(frameEl);
    }
    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', handleResize);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleResize);
    };
  }, [isActive, showBubble, positionBubbleToAvatar]);

  const navigateToStage = (idx: number) => {
    if (idx === targetIdx && !isMoving) {
      setBubbleVisible(true);
      setArrivalPulseEpoch((n) => n + 1);
      return;
    }
    hasUserMovedRef.current = true;
    // Immediately dismiss previous speech bubble before Sari starts moving.
    setBubbleVisible(false);
    setIsMoving(true);
    setTargetIdx(idx);
  };

  const handleSelectStage = (e: React.SyntheticEvent, idx: number) => {
    e.stopPropagation();
    navigateToStage(idx);
  };

  const runReplay = useCallback(() => {
    moveTokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const startT = stopProgressRef.current[0] ?? 0;
    hasUserMovedRef.current = false;
    setTargetIdx(0);
    setArrivedIdx(0);
    setIsMoving(false);
    setBubbleVisible(true);
    setArrivalPulseEpoch((n) => n + 1);
    setReplayEpoch((n) => n + 1);
    applyProgressToDom(startT);
  }, [applyProgressToDom, setArrivedIdx, setTargetIdx]);

  const triggerReplay = useSlideAction('replayJourney', runReplay);

  const handleReplayClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    triggerReplay();
  };

  const handleStopKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      const nextIdx = Math.min(JOURNEY_STAGES.length - 1, idx + 1);
      navigateToStage(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const prevIdx = Math.max(0, idx - 1);
      navigateToStage(prevIdx);
      tabRefs.current[prevIdx]?.focus();
    }
  };

  const bubbleTailEdge = activeStage.bubbleSide === 'above-head' ? 'bottom' : 'top';

  return (
    <div className="sb-jrn-canvas sb-s08-pin-edition" data-interactive="true">
      {/* Compact Editorial Slide Title */}
      <header className="sb-jrn-head">
        <div>
          <h2 className="sb-jrn-title">
            <span className="maskword">
              <span>How Parents Meet SobatBunda</span>
            </span>
          </h2>
        </div>
        <div className="sb-jrn-head-actions">
          <p className="sb-jrn-hint">
            Hipotesis perjalanan persona fiktif · Klik titik untuk memindahkan pin Sari
          </p>
          <button
            type="button"
            onClick={handleReplayClick}
            className="sb-jrn-replay-btn"
            aria-label="Ulangi animasi perjalanan dari tahap Discover"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ulangi Perjalanan</span>
          </button>
        </div>
      </header>

      {/* Full-Height Immersive Illustrated Storybook Landscape */}
      <div
        className="sb-jrn-board"
        role="region"
        aria-label="Peta perjalanan interaktif Bunda bersama pin Sari"
        onClick={(e) => e.stopPropagation()}
      >
        <JourneyAmbientScenery />

        <div ref={trackFrameRef} className="sb-jrn-track-frame">
          <svg
            className="sb-jrn-map-svg"
            viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
            preserveAspectRatio="xMidYMid meet"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="sb-jrn-loop-arrow"
                viewBox="0 0 12 12"
                refX="9"
                refY="6"
                markerWidth="7"
                markerHeight="7"
                orient="auto"
              >
                <path
                  d="M2 2L10 6L2 10"
                  fill="none"
                  stroke="#6B1F2B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </marker>
            </defs>

            {/* Repeat Purchase Highlight Arc (Return -> Explore) */}
            <path
              key={`loop-${replayEpoch}`}
              className={`sb-jrn-loop-path ${activeStage.id === 'return' && !isTraveling ? 'is-highlighted' : ''}`}
              d={REPEAT_LOOP_PATH_D}
              stroke="#6B1F2B"
              strokeWidth="2.8"
              strokeDasharray="8 6"
              strokeLinecap="round"
              markerEnd="url(#sb-jrn-loop-arrow)"
            />

            {/* Permanent invisible geometry master path (always mounted for getPointAtLength) */}
            <path
              ref={pathRef}
              d={JOURNEY_PATH_D}
              stroke="none"
              fill="none"
            />

            {/* Animated draw-in layers (remount cleanly on Ulangi Perjalanan) */}
            <g key={`road-draw-${replayEpoch}`}>
              {/* Subtle Warm Cream Road Rim */}
              <path
                className="sb-jrn-road-bed"
                d={JOURNEY_PATH_D}
                stroke="#FFF7E8"
                strokeWidth="32"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Option B stronger pink winding road */}
              <path
                className="sb-jrn-road-base"
                d={JOURNEY_PATH_D}
                stroke="#F29EA9"
                strokeOpacity="0.96"
                strokeWidth="20"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Deeper rose traversed accent synchronized to the moving Sari pin */}
            <path
              ref={traversedPathRef}
              className="sb-jrn-road-traversed"
              d={JOURNEY_PATH_D}
              stroke="#E67D8C"
              strokeWidth="20"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={totalPathLenRef.current}
              strokeDashoffset={totalPathLenRef.current}
            />

            {/* Crisp white dashed centerline sitting above both road & traversed stroke */}
            <path
              key={`stitch-${replayEpoch}`}
              className="sb-jrn-road-stitch"
              d={JOURNEY_PATH_D}
              stroke="#FFFFFF"
              strokeOpacity="0.95"
              strokeWidth="2.8"
              strokeDasharray="9 11"
              strokeLinecap="round"
            />
          </svg>

          {/* Repeat Loop Micro-Label (clickable shortcut back to Explore) */}
          <button
            type="button"
            className={`sb-jrn-loop-label ${activeStage.id === 'return' && !isTraveling ? 'is-highlighted' : ''}`}
            onClick={(e) => handleSelectStage(e, 1)}
            aria-label="Ulangi siklus menuju tahap Explore"
          >
            Siklus Repeat Order
          </button>

          {/* All Four Destinations Permanently Visible (replays sequential reveal on Ulangi Perjalanan) */}
          <div key={`stops-${replayEpoch}`} className="sb-jrn-stops-layer" role="tablist" aria-label="Tahapan Customer Journey">
            {JOURNEY_STAGES.map((stage, idx) => {
              const isArrived = idx === arrivedIdx && !isTraveling;
              const isDestination = idx === targetIdx && isTraveling;
              const isVisited = idx <= arrivedIdx;
              const leftPct = (stage.anchor.x / VIEWBOX_W) * 100;
              const topPct = (stage.anchor.y / VIEWBOX_H) * 100;

              return (
                <button
                  key={stage.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={idx === targetIdx}
                  aria-controls={`sb-jrn-bubble-${stage.id}`}
                  id={`sb-jrn-tab-${stage.id}`}
                  onClick={(e) => handleSelectStage(e, idx)}
                  onKeyDown={(e) => handleStopKeyDown(e, idx)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`sb-jrn-stop sb-jrn-stop-${idx + 1} is-${stage.placement} ${
                    isArrived ? 'is-selected' : ''
                  } ${isDestination ? 'is-destination' : ''} ${isVisited ? 'is-visited' : ''}`}
                >
                  {/* Exact centerline road anchor dot + expanding arrival ring */}
                  <span className="sb-jrn-node-dot" aria-hidden="true">
                    {isArrived && (
                      <span
                        key={arrivalPulseEpoch}
                        className="sb-jrn-arrival-ring"
                        aria-hidden="true"
                      />
                    )}
                  </span>

                  {/* Numbered badge placed cleanly beneath the road node so the pin never hides it */}
                  <span
                    ref={(el) => {
                      pegRefs.current[idx] = el;
                    }}
                    className="sb-jrn-stop-peg"
                    aria-hidden="true"
                  >
                    <span>{stage.num}</span>
                  </span>

                  <span className="sb-jrn-stop-visual">
                    <span className="sb-jrn-stop-illu-wrap">
                      <StopIllustration stage={stage.id} active={isArrived} />
                    </span>
                    <span className="sb-jrn-stop-meta">
                      <span className="sb-jrn-stop-name">
                        {stage.num} — {stage.label}
                      </span>
                      <span className="sb-jrn-stop-tag">{stage.funnelCategory}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Shared Avatar & Speech Bubble Coordinate Anchor (locked strictly to the SVG road centerline) */}
          <div
            ref={anchorRef}
            className="sb-jrn-anchor"
            style={{
              left: `${(JOURNEY_STAGES[0].anchor.x / VIEWBOX_W) * 100}%`,
              top: `${(JOURNEY_STAGES[0].anchor.y / VIEWBOX_H) * 100}%`,
            }}
          >
            {/* Personalized Photographic Persona Location Pin (tip anchored precisely to anchor origin 0,0) */}
            <div
              className={`sb-jrn-pin ${isTraveling ? 'is-moving' : 'is-arrived'}`}
              aria-hidden="true"
            >
              <span className="sb-jrn-pin-shadow" />
              <span
                ref={pinBodyRef}
                key={isTraveling ? 'moving' : `settled-${arrivedIdx}-${arrivalPulseEpoch}`}
                className="sb-jrn-pin-body"
              >
                <span ref={pinFrameRef} className="sb-jrn-pin-frame">
                  <span className="sb-jrn-pin-ring">
                    <span className="sb-jrn-pin-crop">
                      <img
                        src={SARI_AVATAR_SRC}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="sb-jrn-pin-avatar"
                      />
                    </span>
                  </span>
                </span>
                <span className="sb-jrn-pin-tip" />
              </span>
            </div>

            {/* Speech Bubble anchored directly inside the shared pin origin (pops in only on arrival) */}
            {showBubble && (
              <div
                ref={bubbleRef}
                key={`${activeStage.id}-${arrivalPulseEpoch}`}
                id={`sb-jrn-bubble-${activeStage.id}`}
                role="tabpanel"
                aria-labelledby={`sb-jrn-tab-${activeStage.id}`}
                aria-live="polite"
                onClick={(e) => e.stopPropagation()}
                style={{ visibility: 'hidden' }}
                className={`sb-jrn-bubble is-stage-${activeStage.id} tail-edge-${bubbleTailEdge} ${
                  hasUserMovedRef.current ? 'is-arrival-pop' : 'is-initial-pop'
                }`}
              >
                <span className="sb-jrn-bubble-tail" aria-hidden="true" />
                <p className="sb-jrn-bubble-quote">{activeStage.speechText}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
