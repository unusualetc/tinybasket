import React, { useEffect, useRef, useState } from 'react';
import { type SlideRenderProps } from './EditorialShared';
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
  customerThought: string;
  strategyPhrases: [string, string, string];
  kpiLabel: string;
  placement: 'above' | 'below';
  anchor: { x: number; y: number };
  fallbackProgress: number;
}

const VIEWBOX_W = 1200;
const VIEWBOX_H = 450;

const JOURNEY_PATH_D =
  'M 145 292 C 258 292, 290 164, 425 164 C 560 164, 608 298, 745 298 C 882 298, 934 164, 1055 164';

const REPEAT_LOOP_PATH_D = 'M 1055 144 C 955 24, 600 24, 452 138';

const SARI_AVATAR_SRC = '/images/personas/sari.webp';

const JOURNEY_STAGES: JourneyStageSpec[] = [
  {
    id: 'discover',
    num: '01',
    label: 'Discover',
    funnelCategory: 'TOFU · Awareness',
    customerThought: '“Butuh ide menu MPASI harian yang aman dan tidak bikin anak bosan.”',
    strategyPhrases: [
      'Artikel edukasi GTM',
      'Rencana TikTok Ads edukasi',
      'Konten pengenalan & LIVE',
    ],
    kpiLabel: 'Target KPI: Views & New Users',
    placement: 'above',
    anchor: { x: 145, y: 292 },
    fallbackProgress: 0,
  },
  {
    id: 'explore',
    num: '02',
    label: 'Explore',
    funnelCategory: 'MOFU · Interest',
    customerThought: '“Apa komposisinya aman, proteinnya jelas, dan teksturnya pas?”',
    strategyPhrases: [
      'Panduan varian & izin pangan',
      'Perbandingan nutrisi & tekstur',
      'Rencana demo tekstur LIVE',
    ],
    kpiLabel: 'Target KPI: Watch Time & CTR',
    placement: 'below',
    anchor: { x: 425, y: 164 },
    fallbackProgress: 0.34,
  },
  {
    id: 'shop',
    num: '03',
    label: 'Shop',
    funnelCategory: 'BOFU · Action',
    customerThought: '“Ukuran atau paket bundling mana yang paling hemat untuk dicoba?”',
    strategyPhrases: [
      'CTA katalog & TikTok Shop',
      'Paket bundling 12 varian',
      'Rencana High-Intent Ads',
    ],
    kpiLabel: 'Target KPI: CVR, Orders & ROAS',
    placement: 'above',
    anchor: { x: 745, y: 298 },
    fallbackProgress: 0.67,
  },
  {
    id: 'return',
    num: '04',
    label: 'Return',
    funnelCategory: 'Retention · Repeat',
    customerThought: '“Si kecil lahap — stok menipis, saatnya restock dan coba rasa baru.”',
    strategyPhrases: [
      'Inspirasi 10 varian Kremesan',
      'Alur restock kanal resmi',
      'Rencana segmen returning',
    ],
    kpiLabel: 'Target KPI: Repeat Order & Rating',
    placement: 'below',
    anchor: { x: 1055, y: 164 },
    fallbackProgress: 1,
  },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const Slide08CustomerJourney: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [targetIdx, setTargetIdx] = useState<number>(0);
  const [arrivedIdx, setArrivedIdx] = useState<number>(0);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [arrivalPulseEpoch, setArrivalPulseEpoch] = useState<number>(0);

  const pathRef = useRef<SVGPathElement | null>(null);
  const traversedPathRef = useRef<SVGPathElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const totalPathLenRef = useRef<number>(1180);
  const stopProgressRef = useRef<number[]>(JOURNEY_STAGES.map((s) => s.fallbackProgress));
  const currentProgressRef = useRef<number>(0);
  const moveTokenRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const hasMountedRef = useRef<boolean>(false);
  const lastVisitEpochRef = useRef<number>(visitEpoch);

  const activeStage = JOURNEY_STAGES[arrivedIdx];
  const isTraveling = isMoving && targetIdx !== arrivedIdx;

  // Imperatively place the pin's exact bottom tip on the SVG centerline and sync the pink route fill.
  const applyProgressToDom = (progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    currentProgressRef.current = clamped;

    const pathEl = pathRef.current;
    const pinEl = pinRef.current;
    const traversedEl = traversedPathRef.current;
    const len = totalPathLenRef.current;

    if (pathEl && len > 0) {
      const pt = pathEl.getPointAtLength(len * clamped);
      if (pinEl) {
        pinEl.style.left = `${(pt.x / VIEWBOX_W) * 100}%`;
        pinEl.style.top = `${(pt.y / VIEWBOX_H) * 100}%`;
      }
      if (traversedEl) {
        traversedEl.setAttribute('stroke-dasharray', String(len));
        traversedEl.setAttribute('stroke-dashoffset', String(Math.max(0, len * (1 - clamped))));
      }
    }
  };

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
  }, []);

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
      return;
    }

    const startT = stopProgressRef.current[0] ?? 0;
    setTargetIdx(0);
    setArrivedIdx(0);
    setIsMoving(false);
    setArrivalPulseEpoch((n) => n + 1);
    applyProgressToDom(startT);
  }, [isActive, visitEpoch]);

  // Smooth, interruptible, distance-based SVG path traversal (forward & backward).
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
      setArrivalPulseEpoch((n) => n + 1);
      return;
    }

    const distancePx = distanceRatio * len;
    const duration = Math.min(1320, Math.max(460, distancePx * 1.12));
    let startTime: number | null = null;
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
  }, [targetIdx, isActive]);

  const handleSelectStage = (e: React.SyntheticEvent, idx: number) => {
    e.stopPropagation();
    if (idx === targetIdx && !isMoving) {
      setArrivalPulseEpoch((n) => n + 1);
      return;
    }
    setTargetIdx(idx);
  };

  const handleStopKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      const nextIdx = Math.min(JOURNEY_STAGES.length - 1, idx + 1);
      setTargetIdx(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const prevIdx = Math.max(0, idx - 1);
      setTargetIdx(prevIdx);
      tabRefs.current[prevIdx]?.focus();
    }
  };

  return (
    <div className="sb-jrn-canvas sb-s08-pin-edition" data-interactive="true">
      {/* Compact Editorial Slide Title */}
      <header className="sb-jrn-head">
        <div>
          <div className="sb-jrn-eyebrow">THE CUSTOMER JOURNEY</div>
          <h2 className="sb-jrn-title">
            <span className="maskword">
              <span>How Parents Meet SobatBunda</span>
            </span>
          </h2>
        </div>
        <p className="sb-jrn-hint">
          Hipotesis perjalanan persona fiktif · Klik titik untuk memindahkan pin Sari
        </p>
      </header>

      {/* ~85% Illustrated Storybook Landscape */}
      <div
        className="sb-jrn-board"
        role="region"
        aria-label="Peta perjalanan interaktif Bunda bersama pin Sari"
        onClick={(e) => e.stopPropagation()}
      >
        <JourneyAmbientScenery />

        <div className="sb-jrn-track-frame">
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
              className={`sb-jrn-loop-path ${activeStage.id === 'return' && !isTraveling ? 'is-highlighted' : ''}`}
              d={REPEAT_LOOP_PATH_D}
              stroke="#6B1F2B"
              strokeWidth="2.8"
              strokeDasharray="8 6"
              strokeLinecap="round"
              markerEnd="url(#sb-jrn-loop-arrow)"
            />

            {/* Soft Warm Cream Road Cushion */}
            <path
              className="sb-jrn-road-bed"
              d={JOURNEY_PATH_D}
              stroke="#FFFDF8"
              strokeWidth="28"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Upcoming Soft Blue Storybook Path (master SVG geometry reference) */}
            <path
              ref={pathRef}
              className="sb-jrn-road-base"
              d={JOURNEY_PATH_D}
              stroke="#BCE4F4"
              strokeOpacity="0.82"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Completed Soft Pink Path Synchronized to the Moving Persona Pin */}
            <path
              ref={traversedPathRef}
              className="sb-jrn-road-traversed"
              d={JOURNEY_PATH_D}
              stroke="#FCC4C4"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={totalPathLenRef.current}
              strokeDashoffset={totalPathLenRef.current}
            />

            {/* Storybook Center Stitching */}
            <path
              className="sb-jrn-road-stitch"
              d={JOURNEY_PATH_D}
              stroke="#052C65"
              strokeOpacity="0.28"
              strokeWidth="2.2"
              strokeDasharray="5 10"
              strokeLinecap="round"
            />
          </svg>

          {/* Repeat Loop Micro-Label (clickable shortcut back to Explore if user chooses) */}
          <button
            type="button"
            className={`sb-jrn-loop-label ${activeStage.id === 'return' && !isTraveling ? 'is-highlighted' : ''}`}
            onClick={(e) => handleSelectStage(e, 1)}
            aria-label="Ulangi siklus menuju tahap Explore"
          >
            Siklus Repeat Order
          </button>

          {/* All Four Destinations Permanently Visible */}
          <div className="sb-jrn-stops-layer" role="tablist" aria-label="Tahapan Customer Journey">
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
                  aria-controls="sb-jrn-story-bar"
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
                  <span className="sb-jrn-stop-peg" aria-hidden="true">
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

          {/* Personalized Photographic Persona Location Pin (tip anchored precisely to SVG centerline) */}
          <div
            ref={pinRef}
            className={`sb-jrn-pin ${isTraveling ? 'is-moving' : 'is-arrived'}`}
            style={{
              left: `${(JOURNEY_STAGES[0].anchor.x / VIEWBOX_W) * 100}%`,
              top: `${(JOURNEY_STAGES[0].anchor.y / VIEWBOX_H) * 100}%`,
            }}
            aria-hidden="true"
          >
            <span className="sb-jrn-pin-shadow" />
            <span
              key={isTraveling ? 'moving' : `settled-${arrivedIdx}-${arrivalPulseEpoch}`}
              className="sb-jrn-pin-body"
            >
              <span className="sb-jrn-pin-frame">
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
        </div>
      </div>

      {/* Minimal Active-Stage Editorial Ribbon (synchronized to pin arrival) */}
      <footer
        key={`${activeStage.id}-${arrivedIdx}`}
        id="sb-jrn-story-bar"
        role="tabpanel"
        aria-labelledby={`sb-jrn-tab-${activeStage.id}`}
        className={`sb-jrn-story-bar ${isTraveling ? 'is-traveling' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sb-jrn-story-stage">
          <span className="sb-jrn-story-num">
            {isTraveling
              ? `Menuju ${JOURNEY_STAGES[targetIdx].num} — ${JOURNEY_STAGES[targetIdx].label}`
              : `${activeStage.num} — ${activeStage.label}`}
          </span>
          <span className="sb-jrn-story-funnel">
            {isTraveling ? 'Bergerak mengikuti rute...' : activeStage.funnelCategory}
          </span>
        </div>

        <p className="sb-jrn-story-thought">{activeStage.customerThought}</p>

        <div className="sb-jrn-story-phrases" aria-label="Poin strategi tahap ini">
          {activeStage.strategyPhrases.map((phrase, i) => (
            <React.Fragment key={phrase}>
              {i > 0 && <span className="sb-jrn-story-sep" aria-hidden="true">·</span>}
              <span>{phrase}</span>
            </React.Fragment>
          ))}
        </div>

        <div className="sb-jrn-story-kpi">{activeStage.kpiLabel}</div>
      </footer>
    </div>
  );
};
