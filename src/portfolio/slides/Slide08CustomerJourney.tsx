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
      'Rencana Search Ads edukasi',
      'Konten pengenalan & LIVE',
    ],
    kpiLabel: 'Target KPI: Views & New Users',
    placement: 'above',
    anchor: { x: 145, y: 292 },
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
    targetProgress: 1,
  },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const Slide08CustomerJourney: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [totalPathLen, setTotalPathLen] = useState<number>(1180);
  const [traversedProgress, setTraversedProgress] = useState<number>(0);
  const [sariCoords, setSariCoords] = useState<{ xPct: number; yPct: number; facing: 1 | -1 }>({
    xPct: (JOURNEY_STAGES[0].anchor.x / VIEWBOX_W) * 100,
    yPct: (JOURNEY_STAGES[0].anchor.y / VIEWBOX_H) * 100,
    facing: 1,
  });
  const [isWalking, setIsWalking] = useState<boolean>(false);

  const pathRef = useRef<SVGPathElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stopProgressRef = useRef<number[]>(JOURNEY_STAGES.map((s) => s.targetProgress));
  const currentProgressRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const activeStage = JOURNEY_STAGES[activeIdx];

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
    const initialT = mapped[0] ?? 0;
    currentProgressRef.current = initialT;
    setTraversedProgress(initialT);
    const pt = pathEl.getPointAtLength(len * initialT);
    setSariCoords({
      xPct: (pt.x / VIEWBOX_W) * 100,
      yPct: (pt.y / VIEWBOX_H) * 100,
      facing: 1,
    });
  }, []);

  // Reset cleanly to Discover when entering the slide
  useEffect(() => {
    if (!isActive) return;
    setActiveIdx(0);
    const startT = stopProgressRef.current[0] ?? 0;
    currentProgressRef.current = startT;
    setTraversedProgress(startT);
    setIsWalking(false);

    const pathEl = pathRef.current;
    if (pathEl) {
      const len = pathEl.getTotalLength();
      const pt = pathEl.getPointAtLength(len * startT);
      setSariCoords({
        xPct: (pt.x / VIEWBOX_W) * 100,
        yPct: (pt.y / VIEWBOX_H) * 100,
        facing: 1,
      });
    }
  }, [isActive, visitEpoch]);

  // Smooth continuous SVG path traversal for Sari along the curved trail
  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const len = pathEl.getTotalLength();
    if (!Number.isFinite(len) || len <= 0) return;

    const targetT = stopProgressRef.current[activeIdx] ?? JOURNEY_STAGES[activeIdx].targetProgress;
    const startT = currentProgressRef.current;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (Math.abs(targetT - startT) < 0.002 || prefersReducedMotion || !isActive) {
      currentProgressRef.current = targetT;
      setTraversedProgress(targetT);
      const pt = pathEl.getPointAtLength(len * targetT);
      setSariCoords({
        xPct: (pt.x / VIEWBOX_W) * 100,
        yPct: (pt.y / VIEWBOX_H) * 100,
        facing: targetT >= startT ? 1 : -1,
      });
      setIsWalking(false);
      return;
    }

    const distanceRatio = Math.abs(targetT - startT);
    const duration = Math.min(1450, Math.max(680, distanceRatio * 1650));
    const facingDir: 1 | -1 = targetT >= startT ? 1 : -1;
    let startTime: number | null = null;
    setIsWalking(true);

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / duration);
      const eased = easeInOutCubic(ratio);
      const nextT = startT + (targetT - startT) * eased;

      currentProgressRef.current = nextT;
      setTraversedProgress(nextT);

      const pt = pathEl.getPointAtLength(len * nextT);
      setSariCoords({
        xPct: (pt.x / VIEWBOX_W) * 100,
        yPct: (pt.y / VIEWBOX_H) * 100,
        facing: facingDir,
      });

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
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
  }, [activeIdx, isActive]);

  const handleSelectStage = (e: React.SyntheticEvent, idx: number) => {
    e.stopPropagation();
    setActiveIdx(idx);
  };

  const handleStopKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      const nextIdx = Math.min(JOURNEY_STAGES.length - 1, idx + 1);
      setActiveIdx(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const prevIdx = Math.max(0, idx - 1);
      setActiveIdx(prevIdx);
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

        <p className="sb-jrn-hint">Klik destinasi untuk mengikuti perjalanan Sari</p>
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
              const isSelected = idx === activeIdx;
              const isVisited = idx <= activeIdx;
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
                  aria-selected={isSelected}
                  aria-controls="sb-jrn-story-bar"
                  id={`sb-jrn-tab-${stage.id}`}
                  onClick={(e) => handleSelectStage(e, idx)}
                  onKeyDown={(e) => handleStopKeyDown(e, idx)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`sb-jrn-stop sb-jrn-stop-${idx + 1} is-${stage.placement} ${
                    isSelected ? 'is-selected' : ''
                  } ${isVisited ? 'is-visited' : ''}`}
                >
                  <span className="sb-jrn-stop-peg" aria-hidden="true">
                    <span>{stage.num}</span>
                  </span>

                  <span className="sb-jrn-stop-visual">
                    <span className="sb-jrn-stop-illu-wrap">
                      <StopIllustration stage={stage.id} active={isSelected} />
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

      {/* Strict Minimal Active-Stage Editorial Ribbon */}
      <footer
        key={activeStage.id}
        id="sb-jrn-story-bar"
        role="tabpanel"
        aria-labelledby={`sb-jrn-tab-${activeStage.id}`}
        className="sb-jrn-story-bar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sb-jrn-story-stage">
          <span className="sb-jrn-story-num">
            {activeStage.num} — {activeStage.label}
          </span>
          <span className="sb-jrn-story-funnel">{activeStage.funnelCategory}</span>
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
