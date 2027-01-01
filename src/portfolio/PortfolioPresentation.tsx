import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './portfolio.css';
import './presenterMode.css';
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
  Slide03Objectives,
} from './slides/Chapter1Slides';
import {
  Chapter1CoverSlide,
  Chapter2CoverSlide,
  Chapter3CoverSlide,
  Chapter4CoverSlide,
  Chapter5CoverSlide,
} from './slides/ChapterCoverSlides';
import { Slide03BehindScenes } from './slides/Slide03BehindScenes';
import { SlideWhySobatBunda } from './slides/SlideWhySobatBunda';
import { SlideBrandDna } from './slides/SlideBrandDna';
import { Slide04DigitalEcosystem } from './slides/Slide04DigitalEcosystem';
import { Slide08CustomerJourney } from './slides/Slide08CustomerJourney';
import {
  Slide05ProductCatalog,
  Slide06AudiencePersona,
} from './slides/Chapter2Slides';
import {
  Slide11BlogStrategy,
} from './slides/Chapter3Slides';
import { Slide12BlogArchitecture } from './slides/Slide12BlogArchitecture';
import { Slide13SeoStrategy } from './slides/Slide13SeoStrategy';
import { Slide17StorefrontLab } from './slides/Slide17StorefrontLab';
import { Slide18TikTokLiveExecution } from './slides/Slide18TikTokLiveExecution';
import { SlideLiveJourney } from './slides/SlideLiveJourney';
import { SlideTikTokAdsPerformance } from './slides/SlideTikTokAdsPerformance';
import { SlideAnalyticsControlRoom } from './slides/SlideAnalyticsControlRoom';
import { SlideBundleStrategy } from './slides/SlideBundleStrategy';
import { SlideStoreNumbers } from './slides/SlideStoreNumbers';
import { Slide17MetricsIntegrity } from './slides/Chapter4Slides';
import {
  Slide19EvidenceGallery,
  Slide24Closing,
} from './slides/Chapter5Slides';
import { SlideMomacyReimagined } from './slides/SlideMomacyReimagined';
import { SlideProjectEvaluation } from './slides/SlideProjectEvaluation';
import { SlideRecommendations } from './slides/SlideRecommendations';
import { SlideProjectSynthesis } from './slides/SlideProjectSynthesis';
import { Maximize2, Minimize2, Presentation, X } from 'lucide-react';
import { PresenterView } from './PresenterView';
import { SlideSyncProvider } from './SlideSyncContext';
import {
  type PresentationMode,
  type SlideActionEvent,
  type SlideStatesMap,
  buildAudienceUrl,
  buildNormalPortfolioUrl,
  buildPresenterUrl,
  clearSessionSnapshot,
  createPresenterSyncChannel,
  createSessionId,
  getSlideInternalStepCount,
  isEditableTarget,
  normalizeSlideStep,
  parsePresentationMode,
  patchSlideStatesMap,
  readSessionSnapshot,
  sanitizeSlideStates,
} from './presenterSync';

const EMPTY_SLIDE_STATE: Record<string, unknown> = {};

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
  (s) => s.id === 'slide-10'
);

const SLIDE_COMPONENT_BY_ID: Record<string, React.FC<SlideRenderProps>> = {
  'slide-01': Slide01Cover,
  'chapter-01-cover': Chapter1CoverSlide,
  'slide-02': Slide02MeetTeam,
  'slide-03-obj': Slide03Objectives,
  'slide-why-sobatbunda': SlideWhySobatBunda,
  'slide-brand-dna': SlideBrandDna,
  'slide-03': Slide04DigitalEcosystem,
  'chapter-02-cover': Chapter2CoverSlide,
  'slide-04': Slide05ProductCatalog,
  'slide-05': Slide06AudiencePersona,
  'slide-06': Slide08CustomerJourney,
  'slide-07': Slide17StorefrontLab,
  'slide-15': SlideBundleStrategy,
  'chapter-03-cover': Chapter3CoverSlide,
  'slide-08': Slide12BlogArchitecture,
  'slide-09': Slide13SeoStrategy,
  'slide-10': Slide11BlogStrategy,
  'chapter-04-cover': Chapter4CoverSlide,
  'slide-12': Slide18TikTokLiveExecution,
  'slide-live-journey': SlideLiveJourney,
  'slide-13': Slide17MetricsIntegrity,
  'slide-14': SlideTikTokAdsPerformance,
  'slide-analytics-room': SlideAnalyticsControlRoom,
  'slide-store-numbers': SlideStoreNumbers,
  'chapter-05-cover': Chapter5CoverSlide,
  'slide-16': Slide19EvidenceGallery,
  'slide-18-eval': SlideProjectEvaluation,
  'slide-17': SlideMomacyReimagined,
  'slide-19-rec': SlideRecommendations,
  'slide-20-synth': SlideProjectSynthesis,
  'slide-03-bts': Slide03BehindScenes,
  'slide-18': Slide24Closing,
};

const SCENE_CLASS_BY_ID: Record<string, string> = {
  'slide-01': 'sb-s01',
  'chapter-01-cover': 'sb-scene-chapter-cover',
  'slide-02': 'sb-s02-team',
  'slide-03-obj': 'sb-s03-obj',
  'slide-why-sobatbunda': 'sb-why-brand-scene',
  'slide-brand-dna': 'sb-brand-dna-scene',
  'slide-03': 'sb-s04-eco',
  'chapter-02-cover': 'sb-scene-chapter-cover',
  'slide-04': 'sb-s05',
  'slide-05': 'sb-s09-persona',
  'slide-06': 'sb-s08-journey',
  'slide-07': 'sb-s17-storefront',
  'slide-15': 'sb-scene-bundle',
  'chapter-03-cover': 'sb-scene-chapter-cover',
  'slide-08': 'sb-s12-blog',
  'slide-09': 'sb-s13-seo',
  'slide-10': 'sb-s11',
  'chapter-04-cover': 'sb-scene-chapter-cover',
  'slide-12': 'sb-s18-tiktok',
  'slide-live-journey': 'sb-lj',
  'slide-13': 'sb-s21-cinematic',
  'slide-14': 'sb-scene-ads',
  'slide-analytics-room': 'sb-acr',
  'slide-store-numbers': 'sb-store-numbers',
  'chapter-05-cover': 'sb-scene-chapter-cover',
  'slide-16': 'sb-s19-archive',
  'slide-18-eval': 'sb-s18-eval',
  'slide-17': 'sb-s21-brand',
  'slide-19-rec': 'sb-s19-rec',
  'slide-20-synth': 'sb-s20-synth',
  'slide-03-bts': 'sb-s03-bts',
  'slide-18': 'sb-s24',
};

const SLIDE_COMPONENTS: React.FC<SlideRenderProps>[] = PORTFOLIO_SLIDES.map(
  (slide) => SLIDE_COMPONENT_BY_ID[slide.id] || Slide01Cover
);

export interface PortfolioPresentationProps {
  initialRoute?: string;
  articles?: Article[];
}

export const PortfolioPresentation: React.FC<PortfolioPresentationProps> = ({
  initialRoute,
  articles,
}) => {
  const initialModeMeta = useMemo(
    () => parsePresentationMode(initialRoute),
    [initialRoute]
  );

  const [viewMode, setViewMode] = useState<PresentationMode>(initialModeMeta.mode);
  const [sessionId, setSessionId] = useState<string | null>(initialModeMeta.sessionId);
  const [launchPopupBlocked, setLaunchPopupBlocked] = useState<boolean>(false);
  const [blackScreen, setBlackScreen] = useState<boolean>(() => {
    if (initialModeMeta.mode === 'audience' && initialModeMeta.sessionId) {
      return readSessionSnapshot(initialModeMeta.sessionId)?.blackScreen ?? false;
    }
    return false;
  });

  const [currentIdx, setCurrentIdx] = useState<number>(() => {
    if (initialModeMeta.mode === 'audience' && initialModeMeta.sessionId) {
      const snap = readSessionSnapshot(initialModeMeta.sessionId);
      if (snap && snap.slideIndex >= 0 && snap.slideIndex < TOTAL_SLIDES) {
        return snap.slideIndex;
      }
    }
    return parseSlideIndexFromLocation(initialRoute);
  });
  const [slideStep, setSlideStep] = useState<number>(() => {
    if (initialModeMeta.mode === 'audience' && initialModeMeta.sessionId) {
      const snap = readSessionSnapshot(initialModeMeta.sessionId);
      if (snap && snap.slideIndex >= 0 && snap.slideIndex < TOTAL_SLIDES) {
        return normalizeSlideStep(PORTFOLIO_SLIDES[snap.slideIndex]?.id, snap.slideStep);
      }
    }
    return 0;
  });
  const [outgoingIdx, setOutgoingIdx] = useState<number | null>(null);
  const [enteringIdx, setEnteringIdx] = useState<number | null>(null);
  const [pushOutActive, setPushOutActive] = useState<boolean>(false);
  const [visitEpoch, setVisitEpoch] = useState<number>(1);
  const [flowRunning, setFlowRunning] = useState<boolean>(false);
  const [notesOpen, setNotesOpen] = useState<boolean>(false);
  const [indexOpen, setIndexOpen] = useState<boolean>(false);
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(() => {
    if (initialModeMeta.mode === 'audience' && initialModeMeta.sessionId) {
      return (readSessionSnapshot(initialModeMeta.sessionId)?.lightbox as LightboxPayload | null) ?? null;
    }
    return null;
  });
  const [slideStates, setSlideStates] = useState<SlideStatesMap>(() => {
    if (initialModeMeta.mode === 'audience' && initialModeMeta.sessionId) {
      return readSessionSnapshot(initialModeMeta.sessionId)?.slideStates ?? {};
    }
    return {};
  });
  const [lastSlideAction, setLastSlideAction] = useState<SlideActionEvent | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const deckRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const flowTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const audienceSeqRef = useRef<number>(0);
  const audienceReplayRef = useRef<number>(1);
  const currentIdxRef = useRef<number>(currentIdx);
  currentIdxRef.current = currentIdx;
  const slideStepRef = useRef<number>(slideStep);
  slideStepRef.current = slideStep;
  const goRef = useRef<(targetIdx: number, targetStep?: number) => void>(() => {});

  const isAudienceMode = viewMode === 'audience';
  const isLiveArticles = Boolean(articles && articles.length > 0);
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
    (targetIdx: number, targetStep = 0) => {
      if (targetIdx < 0 || targetIdx >= TOTAL_SLIDES || targetIdx === currentIdx) {
        return;
      }

      closeOverlays();
      const reduced = isReducedMotion();
      const prevIdx = currentIdx;
      const pushOut = PORTFOLIO_SLIDES[targetIdx]?.transition === 'verticalPushOut';
      const normalizedStep = normalizeSlideStep(PORTFOLIO_SLIDES[targetIdx]?.id, targetStep);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      setOutgoingIdx(prevIdx);
      setPushOutActive(pushOut);
      setEnteringIdx(targetIdx);
      setCurrentIdx(targetIdx);
      setSlideStep(normalizedStep);
      setVisitEpoch((e) => e + 1);

      // Pause/reset Slide 12 editorial engine whenever navigating to or away from it
      if (targetIdx === EDITORIAL_ENGINE_SLIDE_INDEX || prevIdx === EDITORIAL_ENGINE_SLIDE_INDEX) {
        setFlowRunning(false);
      }

      timerRef.current = window.setTimeout(
        () => {
          setOutgoingIdx(null);
          setEnteringIdx(null);
          setPushOutActive(false);
          timerRef.current = null;
        },
        reduced ? 15 : 520
      );
    },
    [currentIdx, closeOverlays, isReducedMotion]
  );
  goRef.current = go;

  const runFlowOnSlide11 = useCallback(() => {
    if (flowRunning) {
      setFlowRunning(false);
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => setFlowRunning(true))
      );
    } else {
      setFlowRunning(true);
    }
  }, [flowRunning]);

  const next = useCallback(() => {
    const maxStep = getSlideInternalStepCount(currentSlide.id) - 1;
    if (slideStep < maxStep) {
      setSlideStep((s) => Math.min(maxStep, s + 1));
      return;
    }
    if (currentIdx < TOTAL_SLIDES - 1) {
      go(currentIdx + 1, 0);
    }
  }, [currentSlide.id, slideStep, currentIdx, go]);

  const prev = useCallback(() => {
    if (slideStep > 0) {
      setSlideStep((s) => Math.max(0, s - 1));
      return;
    }
    if (currentIdx <= 0) return;
    const prevIdx = currentIdx - 1;
    const prevLastStep = getSlideInternalStepCount(PORTFOLIO_SLIDES[prevIdx]?.id) - 1;
    go(prevIdx, prevLastStep);
  }, [slideStep, currentIdx, go]);

  const handleSelectSlideStep = useCallback(
    (step: number) => {
      setSlideStep(normalizeSlideStep(currentSlide.id, step));
    },
    [currentSlide.id]
  );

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

  // Launch Dual-Screen Presenter Mode synchronously inside user gesture
  const launchPresenterMode = useCallback(() => {
    const newSessionId = createSessionId();
    const slideNumber = currentIdx + 1;
    const audienceUrl = buildAudienceUrl(newSessionId, slideNumber);
    let blocked = false;
    try {
      const win = window.open(
        audienceUrl,
        `sobatbunda_audience_${newSessionId}`,
        'popup=yes,width=1280,height=720'
      );
      if (!win) {
        blocked = true;
      } else {
        try {
          win.focus();
        } catch {
          // Ignore focus restrictions safely
        }
      }
    } catch {
      blocked = true;
    }

    closeOverlays();
    setBlackScreen(false);
    setLaunchPopupBlocked(blocked);
    setSessionId(newSessionId);
    setViewMode('presenter');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', buildPresenterUrl(newSessionId, slideNumber));
    }
  }, [currentIdx, closeOverlays]);

  const handlePresenterSlideChange = useCallback((idx: number) => {
    setCurrentIdx(idx);
    if (typeof window !== 'undefined' && sessionId) {
      window.history.replaceState(null, '', buildPresenterUrl(sessionId, idx + 1));
    }
  }, [sessionId]);

  const handleEndPresentation = useCallback((finalIdx: number) => {
    setCurrentIdx(finalIdx);
    setBlackScreen(false);
    setLaunchPopupBlocked(false);
    setSessionId(null);
    setViewMode('normal');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', buildNormalPortfolioUrl(finalIdx + 1));
    }
  }, []);

  // Enable /portfolio isolated print route rules & cleanup timers
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.add('portfolio-route');
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.documentElement.classList.remove('portfolio-route');
      document.removeEventListener('fullscreenchange', syncFullscreen);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (flowTimerRef.current !== null) window.clearTimeout(flowTimerRef.current);
    };
  }, []);

  // Auto-play Editorial Engine diagram when active so no click is required
  useEffect(() => {
    if (flowTimerRef.current !== null) {
      window.clearTimeout(flowTimerRef.current);
      flowTimerRef.current = null;
    }
    if (currentIdx !== EDITORIAL_ENGINE_SLIDE_INDEX) return;
    if (isReducedMotion()) {
      setFlowRunning(true);
      return;
    }
    flowTimerRef.current = window.setTimeout(() => {
      flowTimerRef.current = null;
      setFlowRunning(true);
    }, 420);
    return () => {
      if (flowTimerRef.current !== null) {
        window.clearTimeout(flowTimerRef.current);
        flowTimerRef.current = null;
      }
    };
  }, [currentIdx, visitEpoch, isReducedMotion]);

  // Sync URL hash cleanly on slide change in normal/audience views
  useEffect(() => {
    if (typeof window === 'undefined' || viewMode === 'presenter') return;
    const hash = `#slide-${String(currentIdx + 1).padStart(2, '0')}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${hash}`
      );
    }
  }, [currentIdx, viewMode]);

  // Real-time Audience View sync (BroadcastChannel primary + localStorage fallback)
  useEffect(() => {
    if (viewMode !== 'audience' || !sessionId) return;

    // Immediately hydrate from persisted snapshot on refresh/reopen
    const initialSnap = readSessionSnapshot(sessionId);
    if (initialSnap) {
      audienceSeqRef.current = initialSnap.seq;
      audienceReplayRef.current = initialSnap.replayEpoch;
      setBlackScreen(initialSnap.blackScreen);
      setSlideStates(sanitizeSlideStates(initialSnap.slideStates));
      setLightbox((initialSnap.lightbox as LightboxPayload | null) ?? null);
      if (initialSnap.slideIndex >= 0 && initialSnap.slideIndex < TOTAL_SLIDES) {
        setCurrentIdx(initialSnap.slideIndex);
        setSlideStep(normalizeSlideStep(PORTFOLIO_SLIDES[initialSnap.slideIndex]?.id, initialSnap.slideStep));
      }
    }

    const transport = createPresenterSyncChannel(sessionId, (payload) => {
      if (payload.type === 'SYNC_STATE') {
        if (payload.seq < audienceSeqRef.current) return;
        audienceSeqRef.current = payload.seq;
        setBlackScreen(payload.blackScreen);
        if (payload.slideStates !== undefined) {
          setSlideStates(sanitizeSlideStates(payload.slideStates));
        }
        if (payload.lightbox !== undefined) {
          setLightbox((payload.lightbox as LightboxPayload | null) ?? null);
        }

        if (payload.slideIndex >= 0 && payload.slideIndex < TOTAL_SLIDES) {
          const nextStep = normalizeSlideStep(
            PORTFOLIO_SLIDES[payload.slideIndex]?.id,
            payload.slideStep
          );
          if (payload.slideIndex !== currentIdxRef.current) {
            goRef.current(payload.slideIndex, nextStep);
            if (payload.lightbox) {
              setLightbox(payload.lightbox as LightboxPayload);
            }
          } else {
            if (nextStep !== slideStepRef.current) {
              setSlideStep(nextStep);
            }
            if (payload.replayEpoch !== audienceReplayRef.current) {
              setVisitEpoch((e) => e + 1);
            }
          }
        }
        audienceReplayRef.current = payload.replayEpoch;
      } else if (payload.type === 'PATCH_SLIDE_STATE') {
        if (payload.seq < audienceSeqRef.current) return;
        audienceSeqRef.current = payload.seq;
        setSlideStates((prev) =>
          patchSlideStatesMap(prev, payload.slideId, payload.key, payload.value)
        );
      } else if (payload.type === 'SYNC_LIGHTBOX') {
        if (payload.seq < audienceSeqRef.current) return;
        audienceSeqRef.current = payload.seq;
        setLightbox((payload.lightbox as LightboxPayload | null) ?? null);
      } else if (payload.type === 'TRIGGER_SLIDE_ACTION') {
        if (payload.seq < audienceSeqRef.current) return;
        audienceSeqRef.current = payload.seq;
        setLastSlideAction({
          actionId: payload.actionId,
          slideId: payload.slideId,
          name: payload.name,
          payload: payload.payload,
        });
      } else if (payload.type === 'END_SESSION') {
        clearSessionSnapshot(sessionId);
        setBlackScreen(false);
        setLightbox(null);
        setSlideStates({});
        setLastSlideAction(null);
        setSessionId(null);
        setViewMode('normal');
        if (typeof window !== 'undefined') {
          window.history.replaceState(
            null,
            '',
            buildNormalPortfolioUrl(currentIdxRef.current + 1)
          );
        }
      }
    });

    // Handshake so Presenter View immediately replies with active slide & state
    transport.send({ type: 'AUDIENCE_READY' });

    const heartbeatId = window.setInterval(() => {
      transport.send({ type: 'HEARTBEAT' });
    }, 4000);

    const onUnload = () => {
      transport.send({ type: 'AUDIENCE_BYE' });
    };
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);

    return () => {
      window.clearInterval(heartbeatId);
      window.removeEventListener('pagehide', onUnload);
      window.removeEventListener('beforeunload', onUnload);
      transport.close();
    };
  }, [viewMode, sessionId]);

  // Listen to manual hash changes (disabled in Presenter View)
  useEffect(() => {
    if (viewMode === 'presenter') return;
    const onHash = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const idx = parseSlideIndexFromLocation();
      setOutgoingIdx(null);
      setEnteringIdx(null);
      setPushOutActive(false);
      if (idx !== EDITORIAL_ENGINE_SLIDE_INDEX) {
        setFlowRunning(false);
      }
      setCurrentIdx(idx);
      setSlideStep(0);
      setVisitEpoch((e) => e + 1);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [viewMode]);

  // Keyboard navigation aligned with V2-Lite benchmark + Presenter Mode (P)
  useEffect(() => {
    if (viewMode === 'presenter') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAudienceMode) setLightbox(null);
        else closeOverlays();
        return;
      }
      if (isEditableTarget(e.target)) return;

      const lower = e.key.toLowerCase();
      if (lower === 'f') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleFullscreen();
        }
        return;
      }

      // Strictly block presenter shortcuts & panels inside Audience View
      if (isAudienceMode) {
        return;
      }

      if (lower === 'p') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          launchPresenterMode();
        }
        return;
      }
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

      if (indexOpen || notesOpen || lightbox) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        next();
      } else if (e.key === ' ' && !(e.target instanceof HTMLElement && e.target.matches('button,a,[role="button"]'))) {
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
  }, [
    viewMode,
    isAudienceMode,
    closeOverlays,
    toggleFullscreen,
    launchPresenterMode,
    indexOpen,
    notesOpen,
    lightbox,
    next,
    prev,
    go,
  ]);

  const handleDeckClick = (e: React.MouseEvent<HTMLElement>) => {
    if (isAudienceMode) return;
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
    if (isAudienceMode) return;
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
    currentIdx === TOTAL_SLIDES - 1
      ? `Akhir presentasi · ${TOTAL_SLIDES} slide`
      : '';

  // Dedicated Presenter View Console (uses existing slide components & notes)
  if (viewMode === 'presenter' && sessionId) {
    return (
      <PresenterView
        sessionId={sessionId}
        initialSlideIdx={currentIdx}
        initialSlideStep={slideStep}
        initialPopupBlocked={launchPopupBlocked}
        slideComponents={SLIDE_COMPONENTS}
        sceneClassById={SCENE_CLASS_BY_ID}
        liveArticles={verifiedArticles}
        isLiveArticles={isLiveArticles}
        onSlideIndexChange={handlePresenterSlideChange}
        onSlideStepChange={setSlideStep}
        onEndPresentation={handleEndPresentation}
      />
    );
  }

  return (
    <main
      ref={deckRef}
      id="deck"
      className={`sb-keynote ${isAudienceMode ? `sb-audience-mode ${isFullscreen ? 'is-fullscreen' : ''}` : ''}`}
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

        const baseClass = SCENE_CLASS_BY_ID[slide.id] || '';
        const extraClass =
          slide.id === 'slide-10' && flowRunning ? `${baseClass} running` : baseClass;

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
              <SlideSyncProvider
                mode={isAudienceMode ? 'audience' : 'normal'}
                slideId={slide.id}
                slideState={isAudienceMode ? slideStates[slide.id] || EMPTY_SLIDE_STATE : EMPTY_SLIDE_STATE}
                lastAction={isAudienceMode ? lastSlideAction : null}
              >
                <SlideComp
                  isActive={isCurrent}
                  visitEpoch={visitEpoch}
                  onGoToSlide={isAudienceMode ? () => {} : go}
                  onOpenLightbox={isAudienceMode ? () => {} : setLightbox}
                  liveArticles={verifiedArticles}
                  isLiveArticles={isLiveArticles}
                  flowRunning={flowRunning}
                  onRunFlow={runFlowOnSlide11}
                  isLightboxOpen={Boolean(lightbox)}
                  activeStep={isCurrent ? slideStep : 0}
                  onSelectStep={isCurrent && !isAudienceMode ? handleSelectSlideStep : undefined}
                />
              </SlideSyncProvider>
            )}
          </section>
        );
      })}

      {/* Floating Transparent Keynote Chrome (hidden in Audience View) */}
      {!isAudienceMode && (
      <div
        className={`sb-chrome pf-no-print ${
          (currentSlide.id === 'slide-13' ? slideStep === 0 || slideStep === 2 : currentSlide.isDark)
            ? 'dark'
            : ''
        } ${currentSlide.id === 'slide-12' ? 'is-split-live' : ''}`}
      >
        <div className="sb-brand">
          <img src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))" alt="Logo SobatBunda" />
          <span>UNUSUAL · SobatBunda</span>
        </div>

        <div className="sb-tl">
          <button
            type="button"
            className="quiet sb-presenter-btn"
            onClick={launchPresenterMode}
            aria-label="Buka Dual-Screen Presenter Mode (P)"
            title="Presenter Mode — buka Presenter View & Audience View (P)"
          >
            <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Presenter</span>
            <span className="shortcut-key">· P</span>
          </button>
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
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh (F)' : 'Layar penuh (F)'}
            title={isFullscreen ? 'Keluar layar penuh (F)' : 'Layar penuh (F)'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="sb-bottom">
          <div className="sb-pagecount">
            <span>{String(currentIdx + 1).padStart(2, '0')}</span>
            <small>/ {String(TOTAL_SLIDES).padStart(2, '0')}</small>
          </div>

          <div className="sb-dots" aria-label="Navigasi titik slide per bab">
            {PORTFOLIO_CHAPTERS.map((chap) => {
              const chapSlides = PORTFOLIO_SLIDES.filter((s) => s.chapter === chap.id);
              return (
                <div
                  key={chap.id}
                  className="sb-dots-group"
                  role="group"
                  aria-label={`Chapter ${chap.roman}: ${chap.label}`}
                >
                  {chapSlides.map((s) => {
                    const idx = s.number - 1;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => go(idx)}
                        title={`${String(s.number).padStart(2, '0')} · ${s.shortTitle}`}
                        aria-label={`Slide ${s.number}: ${s.shortTitle}`}
                        aria-current={idx === currentIdx ? 'step' : undefined}
                        className={[
                          idx === currentIdx ? 'on' : '',
                          s.isChapterCover ? 'is-cover' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="sb-cue" aria-hidden={!cueText}>{cueText}</div>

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
              disabled={currentIdx === TOTAL_SLIDES - 1}
              aria-label="Slide berikutnya"
            >
              →
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Audience View: Minimal fullscreen trigger & pure Black Screen curtain only */}
      {isAudienceMode && (
        <>
          <button
            type="button"
            className="sb-audience-fs-btn"
            onClick={toggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isFullscreen ? 'Keluar' : 'Layar Penuh'}</span>
          </button>
          <div
            className={`sb-blackout-curtain ${blackScreen ? 'is-on' : ''}`}
            aria-hidden="true"
          />
        </>
      )}

      {/* Presenter Notes Drawer (N key — strictly never rendered in Audience View) */}
      {!isAudienceMode && (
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
      )}

      {/* Fullscreen Visual Slide Index Overlay (G key — strictly never rendered in Audience View) */}
      {!isAudienceMode && (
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
        <div className="kicker text-[#BCE4F4]">STIE Surakarta · {TOTAL_SLIDES} scenes</div>
        <h2>Pick a Chapter to Jump In</h2>

        {PORTFOLIO_CHAPTERS.map((chap) => {
          const items = PORTFOLIO_SLIDES.filter((s) => s.chapter === chap.id);
          return (
            <div key={chap.id} className="sb-index-chapter">
              <div className="sb-index-chapter-title">
                Chapter {chap.roman} — {chap.label}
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
                      className={slide.isChapterCover ? 'is-cover' : undefined}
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
                        {slide.isChapterCover && (
                          <small className="sb-thumb-kicker">Chapter {chap.roman}</small>
                        )}
                        <span>{slide.headline}</span>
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
      )}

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
