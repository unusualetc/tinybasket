import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import './portfolio.css';
import {
  PORTFOLIO_CHAPTERS,
  PORTFOLIO_SLIDES,
  type SlideDefinition,
} from './portfolioData';
import {
  Slide01Cover,
  Slide02ExecSummary,
  Slide03TeamGovernance,
  Slide04BrandAudit,
  Slide05ProductCatalog,
  Slide06AudiencePersona,
  Slide07OmnichannelFunnel,
  Slide08VisualConcept,
  type SlideRenderProps,
} from './slides/PortfolioSlidesPart1';
import {
  Slide09KeywordResearch,
  Slide10TechFoundation,
  Slide11BlogStrategy,
  Slide12BlogShowcase,
  Slide13TechnicalSeoAudit,
  Slide14PaidMediaBlueprint,
  Slide15TikTokLive,
  Slide16EcommerceExecution,
} from './slides/PortfolioSlidesPart2';
import {
  Slide17MetricsIntegrity,
  Slide18UnitEconomics,
  Slide19EvidenceGallery,
  Slide20ChallengesMitigations,
  Slide21BrandExtension,
  Slide22GrowthRoadmap,
  Slide23ApprovalSheet,
} from './slides/PortfolioSlidesPart3';
import { EvidenceStatusText, type LightboxPayload } from './slides/SlideVisuals';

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
}

export const PortfolioPresentation: React.FC<PortfolioPresentationProps> = ({
  initialRoute,
}) => {
  const [currentSlide, setCurrentSlide] = useState<number>(() =>
    parseSlideFromLocation(initialRoute)
  );
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const slideContentScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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

  const goToSlide = useCallback((target: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_SLIDES, target));
    setCurrentSlide((prev) => {
      if (clamped === prev) return prev;
      setDirection(clamped > prev ? 'next' : 'prev');
      return clamped;
    });
    setOverviewOpen(false);
  }, []);

  const handleNext = useCallback(() => {
    setCurrentSlide((prev) => {
      if (prev >= TOTAL_SLIDES) return prev;
      setDirection('next');
      return prev + 1;
    });
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentSlide((prev) => {
      if (prev <= 1) return prev;
      setDirection('prev');
      return prev - 1;
    });
  }, []);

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

  // Comprehensive Keyboard Controls (Arrows, Space, Home, End, F, G, Escape)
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

      if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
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

  // Touch Swipe Detection (horizontal swipe between slides without interfering with sliders/scroll)
  const onTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.tagName === 'INPUT') return;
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
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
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

  return (
    <div
      ref={shellRef}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="region"
      aria-roledescription="presentation"
      aria-label="SobatBunda Academic Keynote Portfolio"
      className="portfolio-shell pf-print-canvas w-full min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col justify-between transition-colors duration-200"
      style={{
        backgroundColor: slideMeta.theme.bg,
        color: slideMeta.theme.ink,
      }}
    >
      {/* Discreet Top Exhibition Chrome (Strictly non-commercial, zero site navbar) */}
      <header
        className="pf-no-print shrink-0 px-4 sm:px-8 py-3 border-b flex items-center justify-between gap-4"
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
        </div>

        <div className="hidden lg:block text-center min-w-0 max-w-xl">
          <p className="text-xs font-semibold truncate" style={{ color: slideMeta.theme.mutedInk }}>
            {slideMeta.title}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOverviewOpen(true)}
            aria-label="Buka indeks 23 slide (tombol G)"
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[36px] ${
              isDarkSlide
                ? 'border-[#BCE4F4]/30 text-white hover:bg-white/10'
                : 'border-[#2B1B1B]/18 text-[#2B1B1B] hover:bg-black/5'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Indeks Slide</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh (F)' : 'Mode layar penuh (F)'}
            className={`p-2 rounded-lg border transition-colors inline-flex items-center justify-center cursor-pointer min-w-[36px] min-h-[36px] ${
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
        className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden px-4 sm:px-8 lg:px-12 py-4 sm:py-6 flex flex-col"
      >
        <div
          key={slideMeta.id}
          className={`max-w-[1320px] w-full mx-auto flex-1 min-h-0 flex flex-col gap-3 sm:gap-4 ${
            direction === 'next' ? 'pf-slide-enter-next' : 'pf-slide-enter-prev'
          }`}
        >
          {/* Standardized Header for Slides 02–22 (Slide 01 has custom full cover, Slide 23 has formal letterhead) */}
          {currentSlide !== 1 && currentSlide !== 23 && (
            <div
              className="shrink-0 flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b"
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
              onNextSlide={handleNext}
              onGoToSlide={goToSlide}
              onOpenLightbox={setLightbox}
            />
          </div>
        </div>
      </main>

      {/* Bottom Discreet Presentation Bar */}
      <footer
        className="pf-no-print shrink-0 px-4 sm:px-8 py-2.5 border-t flex items-center justify-between gap-4"
        style={{ borderColor: slideMeta.theme.border }}
      >
        {/* Notes & Keyboard Hint */}
        <p
          className="hidden md:block text-[11px] truncate max-w-md"
          style={{ color: slideMeta.theme.mutedInk }}
        >
          {slideMeta.notes}
        </p>

        {/* Hairline Progress Indicator */}
        <div className="flex-1 max-w-md flex items-center gap-3">
          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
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
              className="h-full transition-all duration-200 rounded-full"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: slideMeta.theme.accent,
              }}
            />
          </div>
        </div>

        {/* Prev / Next Tactile Buttons (>= 40px touch target) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentSlide <= 1}
            aria-label="Slide sebelumnya"
            className={`min-w-[42px] min-h-[40px] px-3 rounded-lg border inline-flex items-center justify-center gap-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              isDarkSlide
                ? 'border-[#BCE4F4]/30 text-white hover:bg-white/10'
                : 'border-[#2B1B1B]/20 text-[#2B1B1B] hover:bg-black/5'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={currentSlide >= TOTAL_SLIDES}
            aria-label="Slide berikutnya"
            className={`min-w-[42px] min-h-[40px] px-3.5 rounded-lg inline-flex items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              isDarkSlide
                ? 'bg-[#BCE4F4] text-[#052C65] hover:bg-white'
                : 'bg-[#6B1F2B] text-white hover:bg-[#4E151E]'
            }`}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* 23-Slide Overview Grid Modal (Triggered by button or G key) */}
      {overviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Indeks Seluruh 23 Slide Portofolio"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
          onClick={() => setOverviewOpen(false)}
        >
          <div
            className="bg-[#FFFDF8] text-[#2B1B1B] w-full max-w-6xl max-h-[90dvh] rounded-3xl border border-[#6B1F2B]/20 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#6B1F2B]/15 flex items-center justify-between gap-4">
              <div>
                <h2 className="portfolio-display text-xl sm:text-2xl font-bold text-[#6B1F2B]">
                  Peta 23 Slide — Portofolio Akademik SobatBunda
                </h2>
                <p className="text-xs text-[#2B1B1B]/70 mt-0.5">
                  Tekan angka atau pilih slide untuk melompat langsung · Pintasan: Panah, Space,
                  F (Fullscreen), G (Indeks), Esc (Tutup)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOverviewOpen(false)}
                aria-label="Tutup indeks slide"
                className="p-2.5 rounded-xl border border-[#6B1F2B]/20 hover:bg-[#FFF0F0] text-[#6B1F2B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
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
                            className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                                : 'bg-[#FFF7E8] text-[#2B1B1B] border-[#6B1F2B]/15 hover:bg-[#EAF7FC]'
                            }`}
                          >
                            <span
                              className={`portfolio-tabular text-[11px] font-bold ${
                                isActive ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
                              }`}
                            >
                              Slide {String(s.number).padStart(2, '0')}
                            </span>
                            <p className="portfolio-display text-sm font-bold mt-1 leading-snug">
                              {s.title}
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
            className="bg-[#FFFDF8] text-[#2B1B1B] w-full max-w-3xl max-h-[88dvh] rounded-3xl border border-[#6B1F2B]/20 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#6B1F2B]/15 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <EvidenceStatusText tier={lightbox.tier} />
                <h2 className="portfolio-display text-lg sm:text-xl font-bold text-[#2B1B1B]">
                  {lightbox.title}
                </h2>
                <p className="text-xs text-[#2B1B1B]/70">{lightbox.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Tutup jendela bukti"
                className="p-2 rounded-xl border border-[#6B1F2B]/20 hover:bg-[#FFF0F0] text-[#6B1F2B] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto pf-scroll-subtle space-y-4">
              {lightbox.image && (
                <div className="rounded-2xl overflow-hidden border border-[#6B1F2B]/15 bg-[#FFF7E8] max-h-[340px] flex items-center justify-center">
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
                    <div key={pair.label} className="bg-[#FFF7E8] p-3 rounded-xl">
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
