import React, { useEffect, useRef, useState } from 'react';
import { type SlideRenderProps } from './EditorialShared';
import {
  JourneyAmbientScenery,
  SariTravelerIllustration,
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
  sariOffset: { x: number; y: number };
  arrivedFacing: 1 | -1;
  targetProgress: number;
}

const VIEWBOX_W = 1200;
const VIEWBOX_H = 450;

const JOURNEY_PATH_D =
  'M 145 292 C 258 292, 290 164, 425 164 C 560 164, 608 298, 745 298 C 882 298, 934 164, 1055 164';

const REPEAT_LOOP_PATH_D = 'M 1055 144 C 955 24, 600 24, 452 138';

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
    sariOffset: { x: -82, y: 44 },
    arrivedFacing: 1,
    targetProgress: 0,
  },
  {
    id: 'explore',
    num: '02',
    label: 'Explore',
    funnelCategory: 'MOFU · Interest',
    customerThought: '“Apa komposisinya aman, proteinnya jelas, dan teksturnya pas?”',
    strategyPhrases: [
      'Panduan varian & izin pangan',
      'Hook event GA4 klik CTA',
      'Rencana demo tekstur LIVE',
    ],
    kpiLabel: 'Target KPI: Watch Time & CTR',
    placement: 'below',
    anchor: { x: 425, y: 164 },
    sariOffset: { x: 150, y: 48 },
    arrivedFacing: -1,
    targetProgress: 0.34,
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
    sariOffset: { x: -84, y: 42 },
    arrivedFacing: 1,
    targetProgress: 0.67,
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
    sariOffset: { x: -138, y: 76 },
    arrivedFacing: 1,
    targetProgress: 1,
  },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const Slide08CustomerJourney: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [targetIdx, setTargetIdx] = useState<number>(0);
  const [arrivedIdx, setArrivedIdx] = useState<number>(0);
  const [totalPathLen, setTotalPathLen] = useState<number>(1180);
  const [traversedProgress, setTraversedProgress] = useState<number>(0);
  const [sariCoords, setSariCoords] = useState<{ xPct: number; yPct: number; facing: 1 | -1 }>({
    xPct: ((JOURNEY_STAGES[0].anchor.x + JOURNEY_STAGES[0].sariOffset.x) / VIEWBOX_W) * 100,
    yPct: ((JOURNEY_STAGES[0].anchor.y + JOURNEY_STAGES[0].sariOffset.y) / VIEWBOX_H) * 100,
    facing: JOURNEY_STAGES[0].arrivedFacing,
  });
  const [isWalking, setIsWalking] = useState<boolean>(false);

  const pathRef = useRef<SVGPathElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stopProgressRef = useRef<number[]>(JOURNEY_STAGES.map((s) => s.targetProgress));
  const currentProgressRef = useRef<number>(0);
  const currentOffsetRef = useRef<{ x: number; y: number }>({
    x: JOURNEY_STAGES[0].sariOffset.x,
    y: JOURNEY_STAGES[0].sariOffset.y,
  });
  const moveTokenRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const activeStage = JOURNEY_STAGES[arrivedIdx];
  const isTraveling = isWalking && targetIdx !== arrivedIdx;

  // Sample exact curve parameter t closest to each destination anchor once SVG mounts
  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;
    const len = pathEl.getTotalLength();
    if (!Number.isFinite(len) || len <= 0) return;

    setTotalPathLen(len);

    const samples = 260;
    const sampledPoints: { t: number; x: number; y: number }[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = pathEl.getPointAtLength(len * t);
      sampledPoints.push({ t, x: pt.x, y: pt.y });
    }

    const mapped = JOURNEY_STAGES.map((stage) => {
      let bestT = stage.targetProgress;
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
    const initialStage = JOURNEY_STAGES[0];
    const initialT = mapped[0] ?? 0;
    currentProgressRef.current = initialT;
    currentOffsetRef.current = { ...initialStage.sariOffset };
    setTraversedProgress(initialT);
    const pt = pathEl.getPointAtLength(len * initialT);
    setSariCoords({
      xPct: ((pt.x + initialStage.sariOffset.x) / VIEWBOX_W) * 100,
      yPct: ((pt.y + initialStage.sariOffset.y) / VIEWBOX_H) * 100,
      facing: initialStage.arrivedFacing,
    });
  }, []);

  // Reset cleanly to Discover stopping zone when entering or leaving the slide
  useEffect(() => {
    moveTokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!isActive) return;

    const initialStage = JOURNEY_STAGES[0];
    setTargetIdx(0);
    setArrivedIdx(0);
    const startT = stopProgressRef.current[0] ?? 0;
    currentProgressRef.current = startT;
    currentOffsetRef.current = { ...initialStage.sariOffset };
    setTraversedProgress(startT);
    setIsWalking(false);

    const pathEl = pathRef.current;
    if (pathEl) {
      const len = pathEl.getTotalLength();
      const pt = pathEl.getPointAtLength(len * startT);
      setSariCoords({
        xPct: ((pt.x + initialStage.sariOffset.x) / VIEWBOX_W) * 100,
        yPct: ((pt.y + initialStage.sariOffset.y) / VIEWBOX_H) * 100,
        facing: initialStage.arrivedFacing,
      });
    }
  }, [isActive, visitEpoch]);

  // Smooth continuous SVG path traversal synchronized to arrival state (safe against rapid clicks)
  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const len = pathEl.getTotalLength();
    if (!Number.isFinite(len) || len <= 0) return;

    const targetStage = JOURNEY_STAGES[targetIdx];
    const targetT = stopProgressRef.current[targetIdx] ?? targetStage.targetProgress;
    const targetOffset = targetStage.sariOffset;
    const startT = currentProgressRef.current;
    const startOffset = { ...currentOffsetRef.current };

    const token = ++moveTokenRef.current;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const distToOffset = Math.hypot(targetOffset.x - startOffset.x, targetOffset.y - startOffset.y);
    if ((Math.abs(targetT - startT) < 0.002 && distToOffset < 1) || prefersReducedMotion || !isActive) {
      currentProgressRef.current = targetT;
      currentOffsetRef.current = { ...targetOffset };
      setTraversedProgress(targetT);
      const pt = pathEl.getPointAtLength(len * targetT);
      setSariCoords({
        xPct: ((pt.x + targetOffset.x) / VIEWBOX_W) * 100,
        yPct: ((pt.y + targetOffset.y) / VIEWBOX_H) * 100,
        facing: targetStage.arrivedFacing,
      });
      setArrivedIdx(targetIdx);
      setIsWalking(false);
      return;
    }

    const distanceRatio = Math.abs(targetT - startT);
    const duration = Math.min(1400, Math.max(680, distanceRatio * 1650));
    const travelFacing: 1 | -1 = targetT >= startT ? 1 : -1;
    let startTime: number | null = null;
    setIsWalking(true);

    const isDirectAdjacentBridge =
      (targetIdx === 2 && startOffset.x > 0 && targetOffset.x < 0 && targetT > startT) ||
      (targetIdx === 1 && startOffset.x < 0 && targetOffset.x > 0 && targetT < startT);

    const step = (now: number) => {
      if (moveTokenRef.current !== token) return;
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / duration);
      const eased = easeInOutCubic(ratio);
      const nextT = startT + (targetT - startT) * eased;

      let ox = 0;
      let oy = 0;
      if (isDirectAdjacentBridge) {
        ox = startOffset.x + (targetOffset.x - startOffset.x) * eased;
        oy = startOffset.y + (targetOffset.y - startOffset.y) * eased;
      } else if (ratio < 0.22) {
        const leaveProgress = easeInOutCubic(ratio / 0.22);
        ox = startOffset.x * (1 - leaveProgress);
        oy = startOffset.y * (1 - leaveProgress);
      } else if (ratio > 0.78) {
        const arriveProgress = easeInOutCubic((ratio - 0.78) / 0.22);
        ox = targetOffset.x * arriveProgress;
        oy = targetOffset.y * arriveProgress;
      }

      currentProgressRef.current = nextT;
      currentOffsetRef.current = { x: ox, y: oy };
      setTraversedProgress(nextT);

      const pt = pathEl.getPointAtLength(len * nextT);
      setSariCoords({
        xPct: ((pt.x + ox) / VIEWBOX_W) * 100,
        yPct: ((pt.y + oy) / VIEWBOX_H) * 100,
        facing: ratio < 0.96 ? travelFacing : targetStage.arrivedFacing,
      });

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        currentProgressRef.current = targetT;
        currentOffsetRef.current = { ...targetOffset };
        setTraversedProgress(targetT);
        setSariCoords({
          xPct: ((pt.x + targetOffset.x) / VIEWBOX_W) * 100,
          yPct: ((pt.y + targetOffset.y) / VIEWBOX_H) * 100,
          facing: targetStage.arrivedFacing,
        });
        setArrivedIdx(targetIdx);
        setIsWalking(false);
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

  const dashOffset = Math.max(0, totalPathLen * (1 - traversedProgress));

  return (
    <div className="sb-jrn-canvas" data-interactive="true">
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
      </header>

      {/* ~85% Illustrated Storybook Landscape */}
      <div
        className="sb-jrn-board"
        role="region"
        aria-label="Peta perjalanan interaktif Bunda bersama Sari"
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
              className={`sb-jrn-loop-path ${activeStage.id === 'return' ? 'is-highlighted' : ''}`}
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

            {/* Unvisited Baby Blue Storybook Path */}
            <path
              ref={pathRef}
              className="sb-jrn-road-base"
              d={JOURNEY_PATH_D}
              stroke="#BCE4F4"
              strokeOpacity="0.72"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Traversed Pink Salmon Path Synced to Sari */}
            <path
              className="sb-jrn-road-traversed"
              d={JOURNEY_PATH_D}
              stroke="#FCC4C4"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={totalPathLen}
              strokeDashoffset={dashOffset}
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

          {/* Repeat Loop Micro-Label */}
          <div
            className={`sb-jrn-loop-label ${activeStage.id === 'return' ? 'is-highlighted' : ''}`}
            aria-hidden="true"
          >
            Siklus Repeat Order
          </div>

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

          {/* Living Anatomical Sari Character Walking Along the Path */}
          <div
            className={`sb-jrn-sari ${isWalking ? 'is-walking' : ''}`}
            style={{
              left: `${sariCoords.xPct}%`,
              top: `${sariCoords.yPct}%`,
            }}
            aria-hidden="true"
          >
            <div className="sb-jrn-sari-shadow" />
            <div
              className="sb-jrn-sari-cutout"
              style={{ transform: `scaleX(${sariCoords.facing})` }}
            >
              <SariTravelerIllustration />
            </div>
            <span className="sb-jrn-sari-tag">Sari · Bunda</span>
          </div>
        </div>
      </div>

      {/* Strict Minimal Active-Stage Editorial Ribbon (updates on Sari's arrival) */}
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
            {isTraveling ? 'Sari sedang berjalan...' : activeStage.funnelCategory}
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
