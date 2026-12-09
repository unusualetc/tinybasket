import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type SlideRenderProps } from './EditorialShared';
import { PERSONA_CUTOUT_CONFIG } from './personaCutoutConfig';
import {
  JourneyAmbientScenery,
  StopIllustration,
  type JourneyStageId,
} from './JourneyIllustrations';

interface JourneyStageSpec {
  id: JourneyStageId;
  num: string;
  label: string;
  stageTag: string;
  subtitle: string;
  placement: 'above' | 'below';
  anchor: { x: number; y: number };
  targetProgress: number;
  searchIntent: string;
  blogSeo: string;
  adsAnalytics: string;
  ecommerceLive: string;
  kpi: string;
  activeNow: string;
  plannedNext: string;
}

const JOURNEY_PATH_D =
  'M 110 220 C 215 220, 240 118, 360 118 C 480 118, 515 226, 635 226 C 755 226, 792 118, 892 118';

const REPEAT_LOOP_PATH_D = 'M 892 104 C 818 18, 520 18, 386 98';

const JOURNEY_STAGES: JourneyStageSpec[] = [
  {
    id: 'discover',
    num: '01',
    label: 'Discover',
    stageTag: 'TOFU · Awareness',
    subtitle: 'Bunda mulai mencari solusi menu harian dan rasa aman saat fase MPASI.',
    placement: 'above',
    anchor: { x: 110, y: 220 },
    targetProgress: 0,
    searchIntent: 'Mencari ide variasi menu MPASI.',
    blogSeo: 'Edukasi GTM dan variasi lauk.',
    adsAnalytics: 'GSC impressions dan Search Ads edukasi.',
    ecommerceLive: 'Konten edukasi dan jadwal LIVE.',
    kpi: 'Views & New Users.',
    activeNow: 'Artikel edukasi GTM, variasi lauk MPASI, & hook analitik dasar.',
    plannedNext: 'Kampanye Search Ads edukasi, pembacaan GSC impressions, & jadwal LIVE rutin.',
  },
  {
    id: 'explore',
    num: '02',
    label: 'Explore',
    stageTag: 'MOFU · Interest',
    subtitle: 'Bunda membandingkan kandungan protein, tekstur, dan izin pangan sebelum memilih.',
    placement: 'below',
    anchor: { x: 360, y: 118 },
    targetProgress: 0.34,
    searchIntent: 'Membandingkan komposisi dan label produk.',
    blogSeo: 'Mengenal varian, komposisi, dan cara memeriksa izin.',
    adsAnalytics: 'GA4 engagement dan klik CTA.',
    ecommerceLive: 'Demo tekstur dan FAQ LIVE.',
    kpi: 'Watch Time & CTR.',
    activeNow: 'Halaman katalog varian, panduan cek izin pangan, & hook event GA4 klik CTA.',
    plannedNext: 'Sesi demo tekstur terjadwal di TikTok LIVE serta evaluasi CTR & Watch Time.',
  },
  {
    id: 'shop',
    num: '03',
    label: 'Shop',
    stageTag: 'BOFU · Action',
    subtitle: 'Bunda siap memilih ukuran jar atau pouch serta paket bundling hemat.',
    placement: 'above',
    anchor: { x: 635, y: 226 },
    targetProgress: 0.67,
    searchIntent: 'Mencari varian dan paket hemat.',
    blogSeo: 'CTA menuju katalog atau TikTok Shop.',
    adsAnalytics: 'High-intent Search Ads dan CPA.',
    ecommerceLive: 'Pin SKU, bundling, dan voucher.',
    kpi: 'CVR, Orders & ROAS.',
    activeNow: 'Tautan CTA blog menuju katalog/TikTok Shop & struktur paket bundling 12 varian.',
    plannedNext: 'High-intent Search Ads, voucher LIVE, serta pelaporan terukur CPA, CVR & ROAS.',
  },
  {
    id: 'return',
    num: '04',
    label: 'Return',
    stageTag: 'Retention · Repeat',
    subtitle: 'Stok habis, si kecil cocok, dan Bunda kembali untuk mencoba varian baru.',
    placement: 'below',
    anchor: { x: 892, y: 118 },
    targetProgress: 1,
    searchIntent: 'Restock dan mencoba varian lain.',
    blogSeo: 'Ide sajian 10 varian Kremesan.',
    adsAnalytics: 'Returning visitors dan CPA.',
    ecommerceLive: 'Ulasan jujur dan repeat order.',
    kpi: 'Repeat Order & Rating.',
    activeNow: 'Katalog 10 varian Kremesan & alur pemesanan ulang melalui kanal resmi.',
    plannedNext: 'Segmentasi returning visitors/CPA & dorongan ulasan jujur untuk repeat order.',
  },
];

const VIEWBOX_W = 1000;
const VIEWBOX_H = 320;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const Slide08CustomerJourney: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [sariImgError, setSariImgError] = useState<boolean>(false);
  const [totalPathLen, setTotalPathLen] = useState<number>(1020);
  const [traversedProgress, setTraversedProgress] = useState<number>(0);
  const [sariCoords, setSariCoords] = useState<{ xPct: number; yPct: number; facing: 1 | -1 }>({
    xPct: (JOURNEY_STAGES[0].anchor.x / VIEWBOX_W) * 100,
    yPct: (JOURNEY_STAGES[0].anchor.y / VIEWBOX_H) * 100,
    facing: 1,
  });
  const [isWalking, setIsWalking] = useState<boolean>(false);

  const pathRef = useRef<SVGPathElement | null>(null);
  const stopProgressRef = useRef<number[]>(JOURNEY_STAGES.map((s) => s.targetProgress));
  const currentProgressRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const sariPersona = PERSONA_CUTOUT_CONFIG.sari;
  const activeStage = JOURNEY_STAGES[activeIdx];

  // Sample exact curve parameter t closest to each stop anchor once SVG path mounts
  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;
    const len = pathEl.getTotalLength();
    if (!Number.isFinite(len) || len <= 0) return;

    setTotalPathLen(len);

    const samples = 240;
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

  // Reset cleanly to Discover on revisiting the slide so signature opening choreography plays smoothly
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

  // Smooth SVG path traversal animation for Sari cutout (never teleports)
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
      setSariCoords((prev) => ({
        xPct: (pt.x / VIEWBOX_W) * 100,
        yPct: (pt.y / VIEWBOX_H) * 100,
        facing: targetT >= startT ? 1 : -1,
      }));
      setIsWalking(false);
      return;
    }

    const duration = Math.min(1150, Math.max(580, Math.abs(targetT - startT) * 1250));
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

  const handlePrevStage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIdx((prev) => Math.max(0, prev - 1));
  };

  const handleNextStage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIdx((prev) => Math.min(JOURNEY_STAGES.length - 1, prev + 1));
  };

  const handleStopKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      setActiveIdx(Math.min(JOURNEY_STAGES.length - 1, idx + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      setActiveIdx(Math.max(0, idx - 1));
    }
  };

  const dashOffset = Math.max(0, totalPathLen * (1 - traversedProgress));

  return (
    <div className="sb-jrn-canvas" data-interactive="true">
      {/* Header */}
      <header className="sb-jrn-head">
        <div>
          <div className="sb-jrn-eyebrow">THE CUSTOMER JOURNEY</div>
          <h2 className="sb-jrn-title">
            <span className="maskword">
              <span>From curious to loyal.</span>
            </span>
          </h2>
        </div>

        <div className="sb-jrn-legend" aria-label="Keterangan status implementasi">
          <span>
            <i className="sb-jrn-dot is-active" aria-hidden="true" />
            Fondasi aktif di web &amp; katalog
          </span>
          <span>
            <i className="sb-jrn-dot is-planned" aria-hidden="true" />
            Skema kampanye &amp; KPI target
          </span>
        </div>
      </header>

      {/* Main Storybook Map Stage (all 4 stops always visible, never covered) */}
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
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </marker>
            </defs>

            {/* Repeat Purchase Circular Return Loop (Return -> Explore/Shop) */}
            <path
              className={`sb-jrn-loop-path ${activeStage.id === 'return' ? 'is-highlighted' : ''}`}
              d={REPEAT_LOOP_PATH_D}
              stroke="#6B1F2B"
              strokeWidth="2.4"
              strokeDasharray="7 6"
              strokeLinecap="round"
              markerEnd="url(#sb-jrn-loop-arrow)"
            />

            {/* Soft path outer board-game border */}
            <path
              className="sb-jrn-road-bed"
              d={JOURNEY_PATH_D}
              stroke="#FFFFFF"
              strokeWidth="22"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Unvisited base organic trail */}
            <path
              ref={pathRef}
              className="sb-jrn-road-base"
              d={JOURNEY_PATH_D}
              stroke="#BCE4F4"
              strokeOpacity="0.65"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Traversed colored path synced continuously with Sari's movement */}
            <path
              className="sb-jrn-road-traversed"
              d={JOURNEY_PATH_D}
              stroke="#FCC4C4"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={totalPathLen}
              strokeDashoffset={dashOffset}
            />

            {/* Dotted storybook trail center */}
            <path
              className="sb-jrn-road-stitch"
              d={JOURNEY_PATH_D}
              stroke="#052C65"
              strokeOpacity="0.28"
              strokeWidth="2"
              strokeDasharray="4 9"
              strokeLinecap="round"
            />
          </svg>

          {/* Repeat loop micro-caption */}
          <div
            className={`sb-jrn-loop-label ${activeStage.id === 'return' ? 'is-highlighted' : ''}`}
            aria-hidden="true"
          >
            Loop Repeat Order · Restock &amp; Coba Varian Baru
          </div>

          {/* Interactive 4 Stops */}
          <div className="sb-jrn-stops-layer" role="tablist" aria-label="Tahapan Customer Journey">
            {JOURNEY_STAGES.map((stage, idx) => {
              const isSelected = idx === activeIdx;
              const isVisited = idx <= activeIdx;
              const leftPct = (stage.anchor.x / VIEWBOX_W) * 100;
              const topPct = (stage.anchor.y / VIEWBOX_H) * 100;

              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls="sb-jrn-paper-panel"
                  id={`sb-jrn-tab-${stage.id}`}
                  onClick={(e) => handleSelectStage(e, idx)}
                  onKeyDown={(e) => handleStopKeyDown(e, idx)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`sb-jrn-stop sb-jrn-stop-${idx + 1} is-${stage.placement} ${
                    isSelected ? 'is-selected' : ''
                  } ${isVisited ? 'is-visited' : ''}`}
                >
                  {/* Milestone peg directly on the organic trail */}
                  <span className="sb-jrn-stop-peg" aria-hidden="true">
                    <span>{stage.num}</span>
                  </span>

                  {/* Custom Illustration + Stop Title Anchor */}
                  <span className="sb-jrn-stop-visual">
                    <span className="sb-jrn-stop-illu-wrap">
                      <StopIllustration stage={stage.id} active={isSelected} />
                    </span>
                    <span className="sb-jrn-stop-meta">
                      <span className="sb-jrn-stop-name">
                        {stage.num} — {stage.label}
                      </span>
                      <span className="sb-jrn-stop-tag">{stage.stageTag}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Animated Sari Cutout Character following the SVG curve */}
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
              {!sariImgError ? (
                <img
                  src={sariPersona.photoSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="sb-jrn-sari-img"
                  onError={() => setSariImgError(true)}
                />
              ) : (
                <svg className="sb-jrn-sari-fallback" viewBox="0 0 64 78" fill="none">
                  <circle cx="32" cy="24" r="15" fill="#FCC4C4" stroke="#052C65" strokeWidth="2.5" />
                  <path
                    d="M14 70C15 50 49 50 50 70Z"
                    fill="#BCE4F4"
                    stroke="#052C65"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <circle cx="27" cy="23" r="1.8" fill="#052C65" />
                  <circle cx="37" cy="23" r="1.8" fill="#052C65" />
                  <path
                    d="M28 29C30 31.5 34 31.5 36 29"
                    stroke="#6B1F2B"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
            <span className="sb-jrn-sari-tag">Sari · Bunda</span>
          </div>
        </div>
      </div>

      {/* Non-overlapping Editorial Paper Reveal Below the Map */}
      <div className="sb-jrn-paper-dock">
        <article
          key={activeStage.id}
          id="sb-jrn-paper-panel"
          role="tabpanel"
          aria-labelledby={`sb-jrn-tab-${activeStage.id}`}
          className="sb-jrn-paper"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sb-jrn-paper-lead">
            <div className="sb-jrn-paper-kicker">
              <span>{activeStage.num}</span>
              <span>{activeStage.stageTag}</span>
            </div>
            <h3 className="sb-jrn-paper-title">{activeStage.label}</h3>
            <p className="sb-jrn-paper-sub">{activeStage.subtitle}</p>

            <div className="sb-jrn-paper-controls">
              <button
                type="button"
                onClick={handlePrevStage}
                disabled={activeIdx === 0}
                className="sb-jrn-nav-btn"
                aria-label="Tahap sebelumnya"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                <span>Previous Stage</span>
              </button>
              <button
                type="button"
                onClick={handleNextStage}
                disabled={activeIdx === JOURNEY_STAGES.length - 1}
                className="sb-jrn-nav-btn"
                aria-label="Tahap berikutnya"
              >
                <span>Next Stage</span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="sb-jrn-paper-columns">
            <div className="sb-jrn-cell">
              <span className="sb-jrn-cell-label">Search Intent</span>
              <p className="sb-jrn-cell-copy">{activeStage.searchIntent}</p>
            </div>
            <div className="sb-jrn-cell">
              <span className="sb-jrn-cell-label">Blog &amp; SEO</span>
              <p className="sb-jrn-cell-copy">{activeStage.blogSeo}</p>
            </div>
            <div className="sb-jrn-cell">
              <span className="sb-jrn-cell-label">Google Ads &amp; Analytics</span>
              <p className="sb-jrn-cell-copy">{activeStage.adsAnalytics}</p>
            </div>
            <div className="sb-jrn-cell">
              <span className="sb-jrn-cell-label">E-Commerce &amp; LIVE</span>
              <p className="sb-jrn-cell-copy">{activeStage.ecommerceLive}</p>
            </div>
          </div>

          <div className="sb-jrn-paper-kpi">
            <div className="sb-jrn-kpi-box">
              <span className="sb-jrn-cell-label">KPI Kerangka Pantauan</span>
              <strong className="sb-jrn-kpi-val">{activeStage.kpi}</strong>
              <span className="sb-jrn-kpi-note">Indikator target, bukan angka realisasi</span>
            </div>

            <div className="sb-jrn-status-split">
              <div>
                <span className="sb-jrn-status-tag is-active">Sudah Berjalan</span>
                <p>{activeStage.activeNow}</p>
              </div>
              <div>
                <span className="sb-jrn-status-tag is-planned">Direncanakan</span>
                <p>{activeStage.plannedNext}</p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
