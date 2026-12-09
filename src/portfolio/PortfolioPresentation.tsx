import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './portfolio.css';
import type { Article } from '../lib/articlesData';
import {
  PORTFOLIO_CHAPTERS,
  PORTFOLIO_SLIDES,
  getVerifiedArticlePortfolio,
} from './portfolioData';
import {
  EvidenceStatusText,
  type LightboxPayload,
  type SlideRenderProps,
} from './slides/EditorialShared';
import {
  Slide01Cover,
  Slide02MeetTeam,
} from './slides/Chapter1Slides';
import { Slide03BehindScenes } from './slides/Slide03BehindScenes';
import { Slide04DigitalEcosystem } from './slides/Slide04DigitalEcosystem';
import { Slide07ProductDossier } from './slides/Slide07ProductDossier';
import { Slide08CustomerJourney } from './slides/Slide08CustomerJourney';
import {
  Slide05ProductCatalog,
  Slide06AudiencePersona,
  Slide08VisualConcept,
} from './slides/Chapter2Slides';
import {
  Slide09KeywordResearch,
  Slide11BlogStrategy,
  Slide12BlogShowcase,
  Slide13TechnicalSeoAudit,
} from './slides/Chapter3Slides';
import { Slide12BlogArchitecture } from './slides/Slide12BlogArchitecture';
import { Slide13SeoStrategy } from './slides/Slide13SeoStrategy';
import { Slide16LiveBlogSearch } from './slides/Slide16LiveBlogSearch';
import { Slide17StorefrontLab } from './slides/Slide17StorefrontLab';
import { Slide18TikTokLiveExecution } from './slides/Slide18TikTokLiveExecution';
import {
  Slide14PaidMediaBlueprint,
  Slide17MetricsIntegrity,
  Slide18UnitEconomics,
} from './slides/Chapter4Slides';
import {
  Slide19EvidenceGallery,
  Slide20ChallengesMitigations,
  Slide21BrandExtension,
  Slide22GrowthRoadmap,
  Slide23ApprovalSheet,
  Slide24Closing,
} from './slides/Chapter5Slides';
import { X } from 'lucide-react';

const TOTAL_SLIDES = PORTFOLIO_SLIDES.length;

function parseSlideIndexFromLocation(initialRoute?: string): number {
  const raw =
    initialRoute ||
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : '');

  const hashMatch = raw.match(/#slide-(\d{1,2})/i);
  if (hashMatch) {
    const parsed = Number(hashMatch[1]);
    if (parsed >= 1 && parsed <= TOTAL_SLIDES) return parsed - 1;
  }

  const queryMatch = raw.match(/[?&]slide=(\d{1,2})/i);
  if (queryMatch) {
    const parsed = Number(queryMatch[1]);
    if (parsed >= 1 && parsed <= TOTAL_SLIDES) return parsed - 1;
  }

  return 0;
}

const EDITORIAL_ENGINE_SLIDE_INDEX = PORTFOLIO_SLIDES.findIndex(
  (s) => s.shortTitle === 'Editorial engine'
);

const SLIDE_COMPONENTS: React.FC<SlideRenderProps>[] = [
  Slide01Cover,
  Slide02MeetTeam,
  Slide03BehindScenes,
  Slide04DigitalEcosystem,
  Slide07ProductDossier,
  Slide05ProductCatalog,
  Slide06AudiencePersona,
  Slide08CustomerJourney,
  Slide17StorefrontLab,
  Slide08VisualConcept,
  Slide09KeywordResearch,
  Slide12BlogArchitecture,
  Slide13SeoStrategy,
  Slide11BlogStrategy,
  Slide12BlogShowcase,
  Slide16LiveBlogSearch,
  Slide13TechnicalSeoAudit,
  Slide14PaidMediaBlueprint,
  Slide18TikTokLiveExecution,
  Slide17MetricsIntegrity,
  Slide18UnitEconomics,
  Slide19EvidenceGallery,
  Slide20ChallengesMitigations,
  Slide21BrandExtension,
  Slide22GrowthRoadmap,
  Slide23ApprovalSheet,
  Slide24Closing,
];

export interface PortfolioPresentationProps {
  initialRoute?: string;
  articles?: Article[];
}

export const PortfolioPresentation: React.FC<PortfolioPresentationProps> = ({
  initialRoute,
  articles,
}) => {
  const [currentIdx, setCurrentIdx] = useState<number>(() =>
    parseSlideIndexFromLocation(initialRoute)
  );
  const [outgoingIdx, setOutgoingIdx] = useState<number | null>(null);
  const [enteringIdx, setEnteringIdx] = useState<number | null>(null);
  const [pushOutActive, setPushOutActive] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [visitEpoch, setVisitEpoch] = useState<number>(1);
  const [flowRunning, setFlowRunning] = useState<boolean>(false);
  const [notesOpen, setNotesOpen] = useState<boolean>(false);
  const [indexOpen, setIndexOpen] = useState<boolean>(false);
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null);

  const deckRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const verifiedArticles = useMemo(
    () => getVerifiedArticlePortfolio(articles),
    [articles]
  );

  const currentSlide = PORTFOLIO_SLIDES[currentIdx] || PORTFOLIO_SLIDES[0];

  const isReducedMotion = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  const closeOverlays = useCallback(() => {
    setNotesOpen(false);
    setIndexOpen(false);
    setLightbox(null);
  }, []);

  const go = useCallback(
    (targetIdx: number) => {
      if (
        targetIdx < 0 ||
        targetIdx >= TOTAL_SLIDES ||
        targetIdx === currentIdx ||
        isBusy
      ) {
        return;
      }

      closeOverlays();
      const reduced = isReducedMotion();
      const prevIdx = currentIdx;
      const pushOut = PORTFOLIO_SLIDES[targetIdx]?.transition === 'verticalPushOut';

      setIsBusy(true);
      setOutgoingIdx(prevIdx);
      setPushOutActive(pushOut);
      setEnteringIdx(targetIdx);
      setCurrentIdx(targetIdx);
      setVisitEpoch((e) => e + 1);

      if (targetIdx === EDITORIAL_ENGINE_SLIDE_INDEX) {
        // Editorial Engine scene starts fresh awaiting interactive run click
        setFlowRunning(false);
      }

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(
        () => {
          setOutgoingIdx(null);
          setEnteringIdx(null);
          setPushOutActive(false);
          setIsBusy(false);
        },
        reduced ? 15 : 840
      );
    },
    [currentIdx, isBusy, closeOverlays, isReducedMotion]
  );

  const runFlowOnSlide11 = useCallback(() => {
    if (isBusy) return;
    if (flowRunning) {
      setFlowRunning(false);
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => setFlowRunning(true))
      );
    } else {
      setFlowRunning(true);
    }
  }, [isBusy, flowRunning]);

  const next = useCallback(() => {
    if (isBusy) return;
    // Benchmark interactive pause on Editorial Engine scene before advancing
    if (currentIdx === EDITORIAL_ENGINE_SLIDE_INDEX && !flowRunning) {
      runFlowOnSlide11();
      return;
    }
    if (currentIdx < TOTAL_SLIDES - 1) {
      go(currentIdx + 1);
    }
  }, [isBusy, currentIdx, flowRunning, runFlowOnSlide11, go]);

  const prev = useCallback(() => {
    if (isBusy || currentIdx <= 0) return;
    go(currentIdx - 1);
  }, [isBusy, currentIdx, go]);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (deckRef.current) {
        await deckRef.current.requestFullscreen();
      }
    } catch {
      // Safe fallback inside restricted iframes
    }
  }, []);

  // Enable /portfolio isolated print route rules & cleanup timer
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.add('portfolio-route');
    return () => {
      document.documentElement.classList.remove('portfolio-route');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Sync URL hash cleanly on slide change
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = `#slide-${String(currentIdx + 1).padStart(2, '0')}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${hash}`
      );
    }
  }, [currentIdx]);

  // Listen to manual hash changes
  useEffect(() => {
    const onHash = () => {
      const idx = parseSlideIndexFromLocation();
      setCurrentIdx(idx);
      setVisitEpoch((e) => e + 1);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Keyboard navigation aligned with V2-Lite benchmark
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key === 'Escape') {
        closeOverlays();
        return;
      }
      if (target && target.matches('input,textarea,select')) return;

      const lower = e.key.toLowerCase();
      if (lower === 'g') {
        e.preventDefault();
        setNotesOpen(false);
        setLightbox(null);
        setIndexOpen((v) => !v);
        return;
      }
      if (lower === 'n') {
        e.preventDefault();
        setIndexOpen(false);
        setLightbox(null);
        setNotesOpen((v) => !v);
        return;
      }
      if (lower === 'f') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleFullscreen();
        }
        return;
      }

      if (indexOpen || notesOpen || lightbox) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        next();
      } else if (e.key === ' ' && !target?.matches('button,a,[role="button"]')) {
        e.preventDefault();
        if (e.shiftKey) prev();
        else next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        go(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        go(TOTAL_SLIDES - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeOverlays, toggleFullscreen, indexOpen, notesOpen, lightbox, next, prev, go]);

  const handleDeckClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        'button,a,input,select,textarea,label,[role="button"],[data-interactive="true"],.sb-chrome,.sb-notes,.sb-index,.sb-modal-backdrop'
      )
    ) {
      return;
    }
    if (window.getSelection()?.toString()) return;
    if (notesOpen || indexOpen || lightbox) return;
    if (target?.closest('.sb-scene.active')) {
      next();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest('button,input,select,.sb-index,.sb-notes,.sb-modal-backdrop,[data-interactive="true"]')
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

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (indexOpen || notesOpen || lightbox) return;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
    }
  };

  const cueText =
    currentIdx === EDITORIAL_ENGINE_SLIDE_INDEX && !flowRunning
      ? 'Klik untuk menjalankan alur'
      : currentIdx === TOTAL_SLIDES - 1
      ? `End of presentation · ${TOTAL_SLIDES} scenes`
      : 'Klik layar atau tekan →';

  return (
    <main
      ref={deckRef}
      id="deck"
      className="sb-keynote"
      aria-label="SobatBunda Interactive Motion Keynote"
      onClick={handleDeckClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Active & Outgoing Scene Canvas Layers */}
      {PORTFOLIO_SLIDES.map((slide, idx) => {
        const isCurrent = idx === currentIdx;
        const isOutgoing = idx === outgoingIdx;
        const isEntering = idx === enteringIdx;
        const shouldMount = isCurrent || isOutgoing;
        const SlideComp = SLIDE_COMPONENTS[idx] || Slide01Cover;

        const SCENE_CLASS_BY_TITLE: Record<string, string> = {
          Opening: 'sb-s01',
          'Meet the team': 'sb-s02-team',
          'Behind the scenes': 'sb-s03-bts',
          'Digital ecosystem': 'sb-s04-eco',
          'Product dossier': 'sb-s07-dossier',
          'Product exhibition': 'sb-s05',
          'Customer journey': 'sb-s08-journey',
          'Blog architecture': 'sb-s12-blog',
          'SEO strategy': 'sb-s13-seo',
          'Live blog search': 'sb-s16-search',
          'Editorial engine': `sb-s11 ${flowRunning ? 'running' : ''}`,
          'Storefront Lab': 'sb-s17-storefront',
          'TikTok Live execution': 'sb-s18-tiktok',
          'Campaign metrics': 'sb-s17',
          'Closing statement': 'sb-s24',
        };
        const extraClass = SCENE_CLASS_BY_TITLE[slide.shortTitle] || '';

        const classes = [
          'sb-scene',
          `surface-${slide.surface}`,
          `tr-${slide.transition}`,
          extraClass,
          isCurrent ? 'active playing' : '',
          isOutgoing ? 'outgoing' : '',
          isOutgoing && pushOutActive ? 'push-out' : '',
          isEntering ? 'enter' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <section
            key={slide.id}
            id={slide.id}
            className={classes}
            aria-hidden={!isCurrent}
            aria-label={`Slide ${slide.number}: ${slide.shortTitle}`}
          >
            {shouldMount && (
              <SlideComp
                isActive={isCurrent}
                visitEpoch={visitEpoch}
                onGoToSlide={go}
                onOpenLightbox={setLightbox}
                liveArticles={verifiedArticles}
                flowRunning={flowRunning}
                onRunFlow={runFlowOnSlide11}
                isLightboxOpen={Boolean(lightbox)}
              />
            )}
          </section>
        );
      })}

      {/* Floating Transparent Keynote Chrome */}
      <div className={`sb-chrome pf-no-print ${currentSlide.isDark ? 'dark' : ''}`}>
        <div className="sb-brand">
          <img src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))" alt="Logo SobatBunda" />
          <span>SobatBunda / Presentation</span>
        </div>

        <div className="sb-tl">
          <button
            type="button"
            className="quiet"
            onClick={() => {
              setIndexOpen(false);
              setNotesOpen((v) => !v);
            }}
            aria-label="Presenter notes (N)"
          >
            Notes <span className="shortcut-key">· N</span>
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              setNotesOpen(false);
              setIndexOpen(true);
            }}
            aria-label="Indeks slide (G)"
          >
            Index <span className="shortcut-key">· G</span>
          </button>
          <button
            type="button"
            className="quiet"
            onClick={toggleFullscreen}
            aria-label="Fullscreen (F)"
          >
            ⛶
          </button>
        </div>

        <div className="sb-bottom">
          <div className="sb-pagecount">
            <span>{String(currentIdx + 1).padStart(2, '0')}</span>
            <small>/ {String(TOTAL_SLIDES).padStart(2, '0')}</small>
          </div>

          <div className="sb-dots" aria-label="Navigasi titik slide">
            {PORTFOLIO_SLIDES.map((s, idx) => {
              const prevSlide = PORTFOLIO_SLIDES[idx - 1];
              const isNewChapter = idx > 0 && prevSlide?.chapter !== s.chapter;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(idx)}
                  aria-label={`Slide ${idx + 1}: ${s.shortTitle}`}
                  aria-current={idx === currentIdx ? 'step' : undefined}
                  className={`${idx === currentIdx ? 'on' : ''} ${
                    isNewChapter ? 'chapter-break' : ''
                  }`}
                />
              );
            })}
          </div>

          <div className="sb-cue">{cueText}</div>

          <div className="sb-arrows">
            <button
              type="button"
              className="round"
              onClick={prev}
              disabled={currentIdx === 0}
              aria-label="Slide sebelumnya"
            >
              ←
            </button>
            <button
              type="button"
              className="round primary"
              onClick={next}
              disabled={
                currentIdx === TOTAL_SLIDES - 1 &&
                !(currentIdx === EDITORIAL_ENGINE_SLIDE_INDEX && !flowRunning)
              }
              aria-label="Slide berikutnya"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* Presenter Notes Drawer (N key) */}
      <div
        className={`sb-notes pf-no-print ${notesOpen ? 'open' : ''}`}
        aria-hidden={!notesOpen}
      >
        <button
          type="button"
          className="sb-notes-close"
          onClick={() => setNotesOpen(false)}
          aria-label="Tutup presenter notes"
        >
          ×
        </button>
        <h3>
          Presenter notes · {String(currentSlide.number).padStart(2, '0')}
        </h3>
        <p className="kicker opacity-75">{currentSlide.shortTitle}</p>
        {currentSlide.presenterNotes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>

      {/* Fullscreen Visual Slide Index Overlay (G key) */}
      <aside
        className={`sb-index pf-no-print ${indexOpen ? 'open' : ''}`}
        aria-hidden={!indexOpen}
      >
        <button
          type="button"
          className="close"
          onClick={() => setIndexOpen(false)}
          aria-label="Tutup indeks"
        >
          ×
        </button>
        <div className="kicker text-[#BCE4F4]">STIE Surakarta · {TOTAL_SLIDES} interactive scenes</div>
        <h2>Choose your moment.</h2>

        {PORTFOLIO_CHAPTERS.map((chap) => {
          const items = PORTFOLIO_SLIDES.filter((s) => s.chapter === chap.id);
          return (
            <div key={chap.id} className="sb-index-chapter">
              <div className="sb-index-chapter-title">
                Bab {chap.roman} — {chap.label}
              </div>
              <div className="sb-index-list">
                {items.map((slide) => {
                  const sIdx = slide.number - 1;
                  const bgMap: Record<string, string> = {
                    cream: 'var(--cream)',
                    pink: 'var(--pink)',
                    blue: 'var(--blue)',
                    navy: 'var(--navy)',
                    wine: 'var(--wine)',
                  };
                  const fgMap: Record<string, string> = {
                    cream: 'var(--wine)',
                    pink: 'var(--wine)',
                    blue: 'var(--navy)',
                    navy: 'var(--cream)',
                    wine: 'var(--cream)',
                  };
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      aria-current={sIdx === currentIdx ? 'true' : undefined}
                      onClick={() => go(sIdx)}
                    >
                      <div
                        className="sb-thumb"
                        style={{
                          background: bgMap[slide.surface],
                          color: fgMap[slide.surface],
                          border: slide.surface === 'navy' ? '1px solid rgba(188,228,244,0.35)' : undefined,
                        }}
                      >
                        {slide.thumbImage && (
                          <img src={slide.thumbImage} alt="" referrerPolicy="no-referrer" />
                        )}
                        <span>{slide.headline.split('.')[0]}</span>
                      </div>
                      <b>
                        {String(slide.number).padStart(2, '0')} · {slide.shortTitle}
                      </b>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </aside>

      {/* Evidence Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          className="sb-modal-backdrop pf-no-print"
          data-interactive="true"
          onClick={() => setLightbox(null)}
        >
          <div className="sb-modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sb-modal-head">
              <div>
                <EvidenceStatusText tier={lightbox.tier} />
                <h3 className="sb-modal-title">{lightbox.title}</h3>
                <p className="text-xs text-[#2B1B1B]/72 mt-1">{lightbox.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Tutup lightbox"
                className="sb-modal-close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="sb-modal-body pf-scroll-subtle space-y-4">
              {lightbox.image && (
                <div className="bg-[#FFF7E8] border border-[#6B1F2B]/15 max-h-[340px] flex items-center justify-center overflow-hidden">
                  <img
                    src={lightbox.image}
                    alt={lightbox.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full max-h-[340px] object-contain"
                  />
                </div>
              )}
              <div className="space-y-2.5 text-sm text-[#2B1B1B]/88 leading-relaxed">
                {lightbox.bodyParagraphs.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>
              {lightbox.metaPairs && lightbox.metaPairs.length > 0 && (
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#6B1F2B]/15 text-xs">
                  {lightbox.metaPairs.map((pair) => (
                    <div key={pair.label} className="bg-[#FFF7E8] p-3 border border-[#6B1F2B]/15">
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
    </main>
  );
};
