import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Grid,
  Maximize2,
  Minimize2,
  SkipForward,
  X,
} from 'lucide-react';
import './portfolio.css';
import type { Article } from '../lib/articlesData';
import {
  PORTFOLIO_CHAPTERS,
  PORTFOLIO_SLIDES,
  getVerifiedArticlePortfolio,
  type SlideDefinition,
} from './portfolioData';
import { KeynoteSlideStage } from './motion/MotionPrimitives';
import {
  EvidenceStatusText,
  type LightboxPayload,
  type SlideRenderProps,
} from './slides/EditorialShared';
import {
  Slide01Cover,
  Slide02ExecSummary,
  Slide03TeamGovernance,
  Slide04BrandAudit,
} from './slides/Chapter1Slides';
import {
  Slide05ProductCatalog,
  Slide06AudiencePersona,
  Slide07OmnichannelFunnel,
  Slide08VisualConcept,
} from './slides/Chapter2Slides';
import {
  Slide09KeywordResearch,
  Slide10TechFoundation,
  Slide11BlogStrategy,
  Slide12BlogShowcase,
  Slide13TechnicalSeoAudit,
} from './slides/Chapter3Slides';
import {
  Slide14PaidMediaBlueprint,
  Slide15TikTokLive,
  Slide16EcommerceExecution,
  Slide17MetricsIntegrity,
  Slide18UnitEconomics,
} from './slides/Chapter4Slides';
import {
  Slide19EvidenceGallery,
  Slide20ChallengesMitigations,
  Slide21BrandExtension,
  Slide22GrowthRoadmap,
  Slide23ApprovalSheet,
} from './slides/Chapter5Slides';

const TOTAL_SLIDES = PORTFOLIO_SLIDES.length;

function parseSlideFromLocation(initialRoute?: string): number {
  const raw =
    initialRoute ||
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : '');

  const hashMatch = raw.match(/#slide-(\d{1,2})/i);
  if (hashMatch) {
    const parsed = Number(hashMatch[1]);
    if (parsed >= 1 && parsed <= TOTAL_SLIDES) return parsed;
  }

  const queryMatch = raw.match(/[?&]slide=(\d{1,2})/i);
  if (queryMatch) {
    const parsed = Number(queryMatch[1]);
    if (parsed >= 1 && parsed <= TOTAL_SLIDES) return parsed;
  }

  return 1;
}

const SLIDE_COMPONENTS: Record<number, React.FC<SlideRenderProps>> = {
  1: Slide01Cover,
  2: Slide02ExecSummary,
  3: Slide03TeamGovernance,
  4: Slide04BrandAudit,
  5: Slide05ProductCatalog,
  6: Slide06AudiencePersona,
  7: Slide07OmnichannelFunnel,
  8: Slide08VisualConcept,
  9: Slide09KeywordResearch,
  10: Slide10TechFoundation,
  11: Slide11BlogStrategy,
  12: Slide12BlogShowcase,
  13: Slide13TechnicalSeoAudit,
  14: Slide14PaidMediaBlueprint,
  15: Slide15TikTokLive,
  16: Slide16EcommerceExecution,
  17: Slide17MetricsIntegrity,
  18: Slide18UnitEconomics,
  19: Slide19EvidenceGallery,
  20: Slide20ChallengesMitigations,
  21: Slide21BrandExtension,
  22: Slide22GrowthRoadmap,
  23: Slide23ApprovalSheet,
};

export interface PortfolioPresentationProps {
  initialRoute?: string;
  articles?: Article[];
}

export const PortfolioPresentation: React.FC<PortfolioPresentationProps> = ({
  initialRoute,
  articles,
}) => {
  const [currentSlide, setCurrentSlide] = useState<number>(() =>
    parseSlideFromLocation(initialRoute)
  );
  const [narrativeStep, setNarrativeStep] = useState<number>(0);
  const [revealAll, setRevealAll] = useState<boolean>(false);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const slideContentScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const verifiedArticles = useMemo(
    () => getVerifiedArticlePortfolio(articles),
    [articles]
  );

  const slideMeta: SlideDefinition = useMemo(
    () => PORTFOLIO_SLIDES[currentSlide - 1] || PORTFOLIO_SLIDES[0],
    [currentSlide]
  );

  const chapterMeta = useMemo(
    () =>
      PORTFOLIO_CHAPTERS.find((c) => c.id === slideMeta.chapter) ||
      PORTFOLIO_CHAPTERS[0],
    [slideMeta.chapter]
  );

  const maxStepForCurrentSlide = Math.max(0, (slideMeta.narrativeSteps || 1) - 1);

  const goToSlide = useCallback((target: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_SLIDES, target));
    setCurrentSlide((prev) => {
      if (clamped === prev) return prev;
      setDirection(clamped > prev ? 'next' : 'prev');
      return clamped;
    });
    setNarrativeStep(0);
    setOverviewOpen(false);
  }, []);

  const handleNextSlideDirect = useCallback(() => {
    setCurrentSlide((prev) => {
      if (prev >= TOTAL_SLIDES) return prev;
      setDirection('next');
      return prev + 1;
    });
    setNarrativeStep(0);
  }, []);

  const handleNext = useCallback(() => {
    if (!revealAll && narrativeStep < maxStepForCurrentSlide) {
      setNarrativeStep((prev) => Math.min(maxStepForCurrentSlide, prev + 1));
      return;
    }
    if (currentSlide < TOTAL_SLIDES) {
      setDirection('next');
      setCurrentSlide((prev) => Math.min(TOTAL_SLIDES, prev + 1));
      setNarrativeStep(0);
    }
  }, [revealAll, narrativeStep, maxStepForCurrentSlide, currentSlide]);

  const handlePrev = useCallback(() => {
    if (!revealAll && narrativeStep > 0) {
      setNarrativeStep((prev) => Math.max(0, prev - 1));
      return;
    }
    if (currentSlide > 1) {
      const prevSlideIdx = currentSlide - 1;
      const prevMeta = PORTFOLIO_SLIDES[prevSlideIdx - 1];
      const prevMaxStep = Math.max(0, (prevMeta?.narrativeSteps || 1) - 1);
      setDirection('prev');
      setCurrentSlide(prevSlideIdx);
      setNarrativeStep(revealAll ? 0 : prevMaxStep);
    }
  }, [revealAll, narrativeStep, currentSlide]);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        const target = shellRef.current || document.documentElement;
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Safe fallback in restricted preview iframes
    }
  }, []);

  // Enable clean printing on /portfolio without modifying main website behavior
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.add('portfolio-route');
    return () => {
      document.documentElement.classList.remove('portfolio-route');
    };
  }, []);

  // Sync URL hash cleanly on slide change and reset scroll inside slide body
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const targetHash = `#slide-${String(currentSlide).padStart(2, '0')}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${targetHash}`
      );
    }
    if (slideContentScrollRef.current) {
      slideContentScrollRef.current.scrollTop = 0;
    }
  }, [currentSlide]);

  // Listen to manual hash changes and fullscreen changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      const nextNum = parseSlideFromLocation();
      setCurrentSlide((prev) => {
        if (nextNum === prev) return prev;
        setDirection(nextNum > prev ? 'next' : 'prev');
        setNarrativeStep(0);
        return nextNum;
      });
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Comprehensive Keyboard Controls (Arrows, Space, PageUp/Down, Home, End, F, G, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName || '';
      const isFormInput =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (lightbox) {
          e.preventDefault();
          setLightbox(null);
          return;
        }
        if (overviewOpen) {
          e.preventDefault();
          setOverviewOpen(false);
          return;
        }
      }

      if (isFormInput) return;

      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setLightbox(null);
        setOverviewOpen((prev) => !prev);
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleFullscreen();
        }
        return;
      }

      if (overviewOpen || lightbox) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
        return;
      }

      if (
        e.key === ' ' &&
        tag !== 'BUTTON' &&
        tag !== 'A' &&
        target?.getAttribute('role') !== 'button'
      ) {
        e.preventDefault();
        if (e.shiftKey) {
          handlePrev();
        } else {
          handleNext();
        }
        return;
      }

      if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(1);
        return;
      }

      if (e.key === 'End') {
        e.preventDefault();
        goToSlide(TOTAL_SLIDES);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overviewOpen, lightbox, handleNext, handlePrev, goToSlide, toggleFullscreen]);

  // Touch Swipe Detection (strictly ignoring interactive zones, sliders, and horizontal scrollers)
  const onTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        '[data-interactive="true"], [data-scroll-x="true"], input, textarea, select'
      )
    ) {
      touchStartRef.current = null;
      return;
    }
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (overviewOpen || lightbox) return;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  const ActiveSlideComponent = SLIDE_COMPONENTS[currentSlide] || Slide01Cover;
  const progressPercent = (currentSlide / TOTAL_SLIDES) * 100;
  const isDarkSlide = slideMeta.theme.isDark;
  const hasMultiStep = slideMeta.narrativeSteps > 1;
  const isMidStep = !revealAll && narrativeStep < maxStepForCurrentSlide;
  const canGoPrev = currentSlide > 1 || (!revealAll && narrativeStep > 0);
  const canGoNext = currentSlide < TOTAL_SLIDES || isMidStep;
  const currentStepLabel =
    hasMultiStep && !revealAll ? slideMeta.stepLabels?.[narrativeStep] : undefined;

  return (
    <div
      ref={shellRef}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="region"
      aria-roledescription="presentation"
      aria-label="SobatBunda Interactive Editorial Keynote Portfolio"
      className="portfolio-shell pf-print-canvas w-full min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col justify-between transition-colors duration-300"
      style={{
        backgroundColor: slideMeta.theme.bg,
        color: slideMeta.theme.ink,
      }}
    >
      {/* Discreet Top Exhibition Chrome */}
      <header
        className="pf-no-print shrink-0 px-4 sm:px-8 py-2.5 border-b flex items-center justify-between gap-4"
        style={{ borderColor: slideMeta.theme.border }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="portfolio-tabular text-xs sm:text-sm font-bold tracking-wider whitespace-nowrap"
            style={{ color: slideMeta.theme.accent }}
          >
            {String(currentSlide).padStart(2, '0')} / {String(TOTAL_SLIDES).padStart(2, '0')}
          </span>
          <span aria-hidden="true" className="opacity-35">
            /
          </span>
          <span
            className="text-xs font-semibold truncate"
            style={{ color: slideMeta.theme.mutedInk }}
          >
            Bab {chapterMeta.roman} · {chapterMeta.label}
          </span>

          {/* Discreet Narrative Step Dots */}
          {hasMultiStep && !revealAll && (
            <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l" style={{ borderColor: slideMeta.theme.border }}>
              {Array.from({ length: slideMeta.narrativeSteps }).map((_, idx) => {
                const active = idx === narrativeStep;
                const passed = idx < narrativeStep;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setNarrativeStep(idx)}
                    aria-label={`Tahap naratif ${idx + 1} dari ${slideMeta.narrativeSteps}`}
                    className="p-0.5 cursor-pointer"
                  >
                    <span
                      className="block rounded-full transition-all"
                      style={{
                        width: active ? '18px' : '6px',
                        height: '6px',
                        backgroundColor: slideMeta.theme.accent,
                        opacity: active ? 1 : passed ? 0.55 : 0.22,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden xl:block text-center min-w-0 max-w-lg">
          <p className="text-xs font-semibold truncate" style={{ color: slideMeta.theme.mutedInk }}>
            {slideMeta.title}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRevealAll((v) => !v)}
            aria-pressed={revealAll}
            title="Tampilkan seluruh tahapan slide sekaligus"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer min-h-[34px] ${
              revealAll
                ? isDarkSlide
                  ? 'bg-[#BCE4F4] text-[#052C65] border-[#BCE4F4]'
                  : 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                : isDarkSlide
                ? 'border-[#BCE4F4]/30 text-white/90 hover:bg-white/10'
                : 'border-[#2B1B1B]/18 text-[#2B1B1B]/80 hover:bg-black/5'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{revealAll ? 'Mode Bertahap' : 'Semua Tahap'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOverviewOpen(true)}
            aria-label="Buka indeks 23 slide (tombol G)"
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[34px] ${
              isDarkSlide
                ? 'border-[#BCE4F4]/30 text-white hover:bg-white/10'
                : 'border-[#2B1B1B]/18 text-[#2B1B1B] hover:bg-black/5'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Indeks</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh (F)' : 'Mode layar penuh (F)'}
            className={`p-2 border transition-colors inline-flex items-center justify-center cursor-pointer min-w-[34px] min-h-[34px] ${
              isDarkSlide
                ? 'border-[#BCE4F4]/30 text-white hover:bg-white/10'
                : 'border-[#2B1B1B]/18 text-[#2B1B1B] hover:bg-black/5'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Active Slide Viewport */}
      <main
        ref={slideContentScrollRef}
        aria-live="polite"
        className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden px-4 sm:px-8 lg:px-12 py-4 sm:py-5 flex flex-col"
      >
        <div className="max-w-[1340px] w-full mx-auto flex-1 min-h-0 flex flex-col">
          <KeynoteSlideStage slideKey={slideMeta.id} direction={direction}>
            {/* Standardized Header for Slides 02–22 (Slide 01 has custom editorial cover, Slide 23 has custom closing/sheet) */}
            {currentSlide !== 1 && currentSlide !== 23 && (
              <div
                className="shrink-0 flex flex-wrap items-baseline justify-between gap-2 pb-2.5 mb-3 sm:mb-4 border-b"
                style={{ borderColor: slideMeta.theme.border }}
              >
                <div className="min-w-0">
                  <h1
                    className="portfolio-display text-xl sm:text-3xl font-bold leading-tight"
                    style={{ color: slideMeta.theme.ink }}
                  >
                    {String(currentSlide).padStart(2, '0')}. {slideMeta.title}
                  </h1>
                  <p
                    className="text-xs sm:text-sm mt-0.5 truncate max-w-4xl"
                    style={{ color: slideMeta.theme.mutedInk }}
                  >
                    {slideMeta.subtitle}
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider shrink-0"
                  style={{ color: slideMeta.theme.accent }}
                >
                  STIE Surakarta · UAS Sem. 5
                </span>
              </div>
            )}

            {/* Slide Body */}
            <div className="flex-1 min-h-0">
              <ActiveSlideComponent
                narrativeStep={narrativeStep}
                revealAll={revealAll}
                onSetNarrativeStep={setNarrativeStep}
                onNextStepOrSlide={handleNext}
                onNextSlide={handleNextSlideDirect}
                onGoToSlide={goToSlide}
                onOpenLightbox={setLightbox}
                liveArticles={verifiedArticles}
              />
            </div>
          </KeynoteSlideStage>
        </div>
      </main>

      {/* Bottom Discreet Presentation Bar */}
      <footer
        className="pf-no-print shrink-0 px-4 sm:px-8 py-2.5 border-t flex items-center justify-between gap-4"
        style={{ borderColor: slideMeta.theme.border }}
      >
        {/* Notes or Active Step Label */}
        <p
          className="hidden md:block text-[11px] truncate max-w-md"
          style={{ color: slideMeta.theme.mutedInk }}
        >
          {currentStepLabel
            ? `Tahap ${narrativeStep + 1}/${slideMeta.narrativeSteps}: ${currentStepLabel}`
            : slideMeta.notes}
        </p>

        {/* Hairline Progress Indicator */}
        <div className="flex-1 max-w-md flex items-center gap-3">
          <div
            className="w-full h-1 overflow-hidden"
            style={{
              backgroundColor: isDarkSlide
                ? 'rgba(255,255,255,0.16)'
                : 'rgba(43,27,27,0.12)',
            }}
            role="progressbar"
            aria-valuenow={currentSlide}
            aria-valuemin={1}
            aria-valuemax={TOTAL_SLIDES}
            aria-label="Progres slide portofolio"
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: slideMeta.theme.accent,
              }}
            />
          </div>
        </div>

        {/* Prev / Skip / Next Tactile Presenter Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!canGoPrev}
            aria-label="Tahap atau slide sebelumnya"
            className={`min-w-[40px] min-h-[38px] px-3 border inline-flex items-center justify-center gap-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              isDarkSlide
                ? 'border-[#BCE4F4]/30 text-white hover:bg-white/10'
                : 'border-[#2B1B1B]/20 text-[#2B1B1B] hover:bg-black/5'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {isMidStep && currentSlide < TOTAL_SLIDES && (
            <button
              type="button"
              onClick={handleNextSlideDirect}
              aria-label="Lewati sisa tahap ke slide berikutnya"
              className={`min-h-[38px] px-2.5 border inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isDarkSlide
                  ? 'border-[#BCE4F4]/30 text-[#BCE4F4] hover:bg-white/10'
                  : 'border-[#6B1F2B]/25 text-[#6B1F2B] hover:bg-[#FFF0F0]'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lewati</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            aria-label={isMidStep ? 'Tampilkan tahap berikutnya' : 'Slide berikutnya'}
            className={`min-w-[40px] min-h-[38px] px-3.5 inline-flex items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap ${
              isDarkSlide
                ? 'bg-[#BCE4F4] text-[#052C65] hover:bg-white'
                : 'bg-[#6B1F2B] text-white hover:bg-[#4E151E]'
            }`}
          >
            <span className="hidden sm:inline">
              {isMidStep
                ? `Lanjut (${narrativeStep + 1}/${slideMeta.narrativeSteps})`
                : 'Next'}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* 23-Slide Chapter-Grouped Index Overlay (G key) */}
      {overviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Indeks Seluruh 23 Slide Portofolio"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
          onClick={() => setOverviewOpen(false)}
        >
          <div
            className="bg-[#FFFDF8] text-[#2B1B1B] w-full max-w-6xl max-h-[90dvh] border border-[#6B1F2B]/25 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#6B1F2B]/15 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="portfolio-display text-xl sm:text-2xl font-bold text-[#6B1F2B]">
                  Peta 23 Slide — Portofolio Akademik SobatBunda
                </h2>
                <p className="text-xs text-[#2B1B1B]/72 mt-0.5">
                  Pintasan: Panah / Space (Navigasi bertahap), F (Fullscreen), G (Indeks), Esc (Tutup)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRevealAll((v) => !v)}
                  className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    revealAll
                      ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                      : 'border-[#6B1F2B]/25 text-[#6B1F2B] hover:bg-[#FFF0F0]'
                  }`}
                >
                  {revealAll ? '✓ Tampilkan Semua Tahap Aktif' : 'Tampilkan Semua Tahap'}
                </button>
                <button
                  type="button"
                  onClick={() => setOverviewOpen(false)}
                  aria-label="Tutup indeks slide"
                  className="p-2 border border-[#6B1F2B]/20 hover:bg-[#FFF0F0] text-[#6B1F2B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto pf-scroll-subtle space-y-6">
              {PORTFOLIO_CHAPTERS.map((chap) => {
                const slidesInChapter = PORTFOLIO_SLIDES.filter((s) => s.chapter === chap.id);
                return (
                  <section key={chap.id} className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#052C65] border-b border-[#052C65]/15 pb-1.5">
                      Bab {chap.roman} — {chap.label}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {slidesInChapter.map((s) => {
                        const isActive = s.number === currentSlide;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => goToSlide(s.number)}
                            className={`text-left p-3.5 border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                              isActive
                                ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                                : 'bg-[#FFF7E8] text-[#2B1B1B] border-[#6B1F2B]/15 hover:bg-[#EAF7FC]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`portfolio-tabular text-[11px] font-bold ${
                                    isActive ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
                                  }`}
                                >
                                  Slide {String(s.number).padStart(2, '0')}
                                </span>
                                <span
                                  className="w-5 h-2.5 border border-black/15 shrink-0"
                                  style={{ backgroundColor: s.theme.bg }}
                                  aria-hidden="true"
                                />
                              </div>
                              <p className="portfolio-display text-sm font-bold mt-1 leading-snug">
                                {s.title}
                              </p>
                            </div>
                            <p
                              className={`text-[10px] line-clamp-1 ${
                                isActive ? 'text-white/75' : 'text-[#2B1B1B]/60'
                              }`}
                            >
                              {s.narrativeSteps > 1
                                ? `${s.narrativeSteps} tahap penyampaian`
                                : 'Tampilan penuh'}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Evidence / Article / Product Inspector Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <div
            className="bg-[#FFFDF8] text-[#2B1B1B] w-full max-w-3xl max-h-[88dvh] border border-[#6B1F2B]/25 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#6B1F2B]/15 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <EvidenceStatusText tier={lightbox.tier} />
                <h2 className="portfolio-display text-lg sm:text-xl font-bold text-[#2B1B1B]">
                  {lightbox.title}
                </h2>
                <p className="text-xs text-[#2B1B1B]/72">{lightbox.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Tutup jendela bukti"
                className="p-2 border border-[#6B1F2B]/20 hover:bg-[#FFF0F0] text-[#6B1F2B] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto pf-scroll-subtle space-y-4">
              {lightbox.image && (
                <div className="overflow-hidden border border-[#6B1F2B]/15 bg-[#FFF7E8] max-h-[340px] flex items-center justify-center">
                  <img
                    src={lightbox.image}
                    alt={lightbox.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full max-h-[340px] object-contain"
                  />
                </div>
              )}

              <div className="space-y-2.5 text-sm text-[#2B1B1B]/85 leading-relaxed">
                {lightbox.bodyParagraphs.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>

              {lightbox.metaPairs && lightbox.metaPairs.length > 0 && (
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#6B1F2B]/15 text-xs">
                  {lightbox.metaPairs.map((pair) => (
                    <div key={pair.label} className="bg-[#FFF7E8] p-3 border border-[#6B1F2B]/12">
                      <dt className="font-bold text-[#6B1F2B]">{pair.label}</dt>
                      <dd className="text-[#2B1B1B]/85 mt-0.5 break-all">{pair.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
