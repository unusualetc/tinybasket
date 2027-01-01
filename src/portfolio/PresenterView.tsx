import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Grid2x2,
  HelpCircle,
  Monitor,
  MonitorOff,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import {
  PORTFOLIO_CHAPTERS,
  PORTFOLIO_SLIDES,
  type SlideDefinition,
} from './portfolioData';
import {
  EvidenceStatusText,
  type LightboxPayload,
  type SlideRenderProps,
} from './slides/EditorialShared';
import { SlideSyncProvider } from './SlideSyncContext';
import {
  type AudienceConnectionStatus,
  type SlideStatesMap,
  buildAudienceUrl,
  copyTextSafely,
  createActionId,
  createPresenterSyncChannel,
  getSecondaryScreenFeatures,
  getSlideInternalStepCount,
  isEditableTarget,
  normalizeSlideStep,
  patchSlideStatesMap,
  readNotesFontSize,
  readSessionSnapshot,
  supportsWindowManagementApi,
  writeNotesFontSize,
  writeSessionSnapshot,
  clearSessionSnapshot,
  type SyncTransport,
} from './presenterSync';

const EMPTY_SLIDE_STATE: Record<string, unknown> = {};

const TOTAL_SLIDES = PORTFOLIO_SLIDES.length;
const PRESET_MINUTES = [5, 10, 15, 20] as const;

const SURFACE_BG: Record<string, string> = {
  cream: '#FFF7E8',
  pink: '#FCC4C4',
  blue: '#BCE4F4',
  navy: '#052C65',
  wine: '#6B1F2B',
};

const SURFACE_FG: Record<string, string> = {
  cream: '#6B1F2B',
  pink: '#6B1F2B',
  blue: '#052C65',
  navy: '#FFF7E8',
  wine: '#FFF7E8',
};

function formatClock(totalSeconds: number): string {
  const abs = Math.max(0, Math.floor(Math.abs(totalSeconds)));
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  if (h > 0) {
    return `${String(h)}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getChapterMeta(slide: SlideDefinition) {
  return (
    PORTFOLIO_CHAPTERS.find((c) => c.id === slide.chapter) || PORTFOLIO_CHAPTERS[0]
  );
}

export interface PresenterViewProps {
  sessionId: string;
  initialSlideIdx: number;
  initialSlideStep?: number;
  initialPopupBlocked?: boolean;
  slideComponents: React.FC<SlideRenderProps>[];
  sceneClassById: Record<string, string>;
  liveArticles: SlideRenderProps['liveArticles'];
  isLiveArticles: boolean;
  onSlideIndexChange: (idx: number) => void;
  onSlideStepChange?: (step: number) => void;
  onEndPresentation: (slideIdx: number) => void;
}

export const PresenterView: React.FC<PresenterViewProps> = ({
  sessionId,
  initialSlideIdx,
  initialSlideStep = 0,
  initialPopupBlocked = false,
  slideComponents,
  sceneClassById,
  liveArticles,
  isLiveArticles,
  onSlideIndexChange,
  onSlideStepChange,
  onEndPresentation,
}) => {
  const initialSnap = useMemo(() => readSessionSnapshot(sessionId), [sessionId]);
  const [currentIdx, setCurrentIdx] = useState<number>(initialSlideIdx);
  const [slideStep, setSlideStep] = useState<number>(() =>
    normalizeSlideStep(
      PORTFOLIO_SLIDES[initialSlideIdx]?.id,
      initialSnap?.slideIndex === initialSlideIdx ? initialSnap.slideStep : initialSlideStep
    )
  );
  const [blackScreen, setBlackScreen] = useState<boolean>(
    () => initialSnap?.blackScreen ?? false
  );
  const [replayEpoch, setReplayEpoch] = useState<number>(
    () => initialSnap?.replayEpoch ?? 1
  );
  const [slideStates, setSlideStates] = useState<SlideStatesMap>(
    () => initialSnap?.slideStates ?? {}
  );
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(
    () => (initialSnap?.lightbox as LightboxPayload | null) ?? null
  );
  const [pendingExtLink, setPendingExtLink] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const [indexOpen, setIndexOpen] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [popupBlocked, setPopupBlocked] = useState<boolean>(initialPopupBlocked);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [connectionStatus, setConnectionStatus] =
    useState<AudienceConnectionStatus>('waiting');
  const [notesFontSize, setNotesFontSize] = useState<number>(() => readNotesFontSize());

  // Timer state (never auto-starts — presenter explicitly clicks Start)
  const [durationMinutes, setDurationMinutes] = useState<number>(10);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('10');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [timerStatus, setTimerStatus] = useState<'idle' | 'running' | 'paused'>('idle');

  const transportRef = useRef<SyncTransport | null>(null);
  const seqRef = useRef<number>(initialSnap?.seq ?? 1);
  const lastSeenRef = useRef<number>(0);
  const audienceWinRef = useRef<Window | null>(null);
  const stateRef = useRef({
    currentIdx,
    slideStep,
    blackScreen,
    replayEpoch,
    slideStates,
    lightbox,
  });
  stateRef.current = {
    currentIdx,
    slideStep,
    blackScreen,
    replayEpoch,
    slideStates,
    lightbox,
  };

  // Scaled 16:9 preview box measurement
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const [previewSize, setPreviewSize] = useState<{ w: number; h: number; scale: number }>({
    w: 640,
    h: 360,
    scale: 640 / 1440,
  });

  const canUseWindowMgmt = useMemo(() => supportsWindowManagementApi(), []);
  const currentSlide = PORTFOLIO_SLIDES[currentIdx] || PORTFOLIO_SLIDES[0];
  const nextSlide =
    currentIdx < TOTAL_SLIDES - 1 ? PORTFOLIO_SLIDES[currentIdx + 1] : null;
  const currentChapter = getChapterMeta(currentSlide);
  const ActiveSlideComp = slideComponents[currentIdx] || slideComponents[0];

  const audienceUrl = useMemo(
    () => buildAudienceUrl(sessionId, currentSlide.number),
    [sessionId, currentSlide.number]
  );

  // Persist snapshot helper
  const persistSnapshot = useCallback(
    (
      nextIdx: number,
      nextBlack: boolean,
      nextReplay: number,
      nextStep: number,
      nextSlideStates: SlideStatesMap,
      nextLightbox: LightboxPayload | null,
      nextSeq: number
    ) => {
      const slide = PORTFOLIO_SLIDES[nextIdx] || PORTFOLIO_SLIDES[0];
      writeSessionSnapshot({
        sessionId,
        slideIndex: nextIdx,
        slideStep: normalizeSlideStep(slide.id, nextStep),
        chapterId: slide.chapter,
        blackScreen: nextBlack,
        replayEpoch: nextReplay,
        slideStates: nextSlideStates,
        lightbox: nextLightbox,
        seq: nextSeq,
        updatedAt: Date.now(),
      });
    },
    [sessionId]
  );

  // Publish monotonic full state snapshot + broadcast to Audience View
  const broadcastState = useCallback(
    (
      nextIdx: number,
      nextBlack: boolean,
      nextReplay: number,
      nextStep = 0,
      overrideSlideStates?: SlideStatesMap,
      overrideLightbox?: LightboxPayload | null
    ) => {
      const slide = PORTFOLIO_SLIDES[nextIdx] || PORTFOLIO_SLIDES[0];
      const safeStep = normalizeSlideStep(slide.id, nextStep);
      const nextStates = overrideSlideStates ?? stateRef.current.slideStates;
      const nextLb =
        overrideLightbox !== undefined ? overrideLightbox : stateRef.current.lightbox;
      const nextSeq = seqRef.current + 1;
      seqRef.current = nextSeq;
      persistSnapshot(nextIdx, nextBlack, nextReplay, safeStep, nextStates, nextLb, nextSeq);
      transportRef.current?.send({
        type: 'SYNC_STATE',
        slideIndex: nextIdx,
        slideStep: safeStep,
        chapterId: slide.chapter,
        blackScreen: nextBlack,
        replayEpoch: nextReplay,
        slideStates: nextStates,
        lightbox: nextLb,
        seq: nextSeq,
      });
    },
    [persistSnapshot]
  );

  // Publish semantic delta for a single slide state field
  const handleSetSlideValue = useCallback(
    (slideId: string, key: string, value: unknown) => {
      const prevStates = stateRef.current.slideStates;
      const nextStates = patchSlideStatesMap(prevStates, slideId, key, value);
      if (nextStates === prevStates) return;
      stateRef.current.slideStates = nextStates;
      setSlideStates(nextStates);
      const nextSeq = seqRef.current + 1;
      seqRef.current = nextSeq;
      persistSnapshot(
        stateRef.current.currentIdx,
        stateRef.current.blackScreen,
        stateRef.current.replayEpoch,
        stateRef.current.slideStep,
        nextStates,
        stateRef.current.lightbox,
        nextSeq
      );
      transportRef.current?.send({
        type: 'PATCH_SLIDE_STATE',
        slideId,
        key,
        value: value === undefined ? null : value,
        seq: nextSeq,
      });
    },
    [persistSnapshot]
  );

  // Publish semantic one-shot slide action (replay/reset/etc.)
  const handleTriggerSlideAction = useCallback(
    (slideId: string, name: string, payload?: unknown) => {
      const nextSeq = seqRef.current + 1;
      seqRef.current = nextSeq;
      transportRef.current?.send({
        type: 'TRIGGER_SLIDE_ACTION',
        actionId: createActionId(name),
        slideId,
        name,
        payload,
        seq: nextSeq,
      });
    },
    []
  );

  // Open or close evidence lightbox on both Presenter and Audience Views
  const handleSetLightbox = useCallback(
    (nextLb: LightboxPayload | null) => {
      stateRef.current.lightbox = nextLb;
      setLightbox(nextLb);
      const nextSeq = seqRef.current + 1;
      seqRef.current = nextSeq;
      persistSnapshot(
        stateRef.current.currentIdx,
        stateRef.current.blackScreen,
        stateRef.current.replayEpoch,
        stateRef.current.slideStep,
        stateRef.current.slideStates,
        nextLb,
        nextSeq
      );
      transportRef.current?.send({
        type: 'SYNC_LIGHTBOX',
        lightbox: nextLb,
        seq: nextSeq,
      });
    },
    [persistSnapshot]
  );

  // Intercept external / route links inside preview so Audience View never navigates away
  const handleStageClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const rawHref = anchor.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#')) return;
    e.preventDefault();
    e.stopPropagation();
    const label = (anchor.textContent || anchor.getAttribute('aria-label') || rawHref).trim().slice(0, 60);
    setPendingExtLink({ href: rawHref, label: label || rawHref });
  }, []);

  // Initialize sync transport & handshake
  useEffect(() => {
    const transport = createPresenterSyncChannel(sessionId, (payload) => {
      if (payload.type === 'AUDIENCE_READY' || payload.type === 'REQUEST_STATE') {
        lastSeenRef.current = Date.now();
        setConnectionStatus('connected');
        setPopupBlocked(false);
        const s = stateRef.current;
        broadcastState(
          s.currentIdx,
          s.blackScreen,
          s.replayEpoch,
          s.slideStep,
          s.slideStates,
          s.lightbox
        );
      } else if (payload.type === 'HEARTBEAT') {
        lastSeenRef.current = Date.now();
        setConnectionStatus('connected');
      } else if (payload.type === 'AUDIENCE_BYE') {
        lastSeenRef.current = 0;
        setConnectionStatus('disconnected');
      }
    });
    transportRef.current = transport;

    // Seed snapshot immediately so even a fresh/reloaded Audience View starts synced
    const s = stateRef.current;
    broadcastState(s.currentIdx, s.blackScreen, s.replayEpoch, s.slideStep);

    const checkInterval = window.setInterval(() => {
      if (lastSeenRef.current === 0) return;
      if (Date.now() - lastSeenRef.current > 10500) {
        setConnectionStatus('disconnected');
      }
    }, 3000);

    return () => {
      window.clearInterval(checkInterval);
      transport.close();
      transportRef.current = null;
    };
  }, [sessionId, broadcastState]);

  // Keep parent URL hash & active internal scene in sync with Presenter View
  useEffect(() => {
    onSlideIndexChange(currentIdx);
  }, [currentIdx, onSlideIndexChange]);

  useEffect(() => {
    onSlideStepChange?.(slideStep);
  }, [slideStep, onSlideStepChange]);

  // Measure Active Preview Box for exact 16:9 uniform scaling
  useEffect(() => {
    const el = stageBoxRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const w = Math.min(rect.width - 12, ((rect.height - 12) * 16) / 9);
      const h = (w * 9) / 16;
      setPreviewSize({
        w: Math.max(120, Math.floor(w)),
        h: Math.max(68, Math.floor(h)),
        scale: Math.max(0.08, w / 1440),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Timer tick (only runs while presenter started & not paused)
  useEffect(() => {
    if (timerStatus !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerStatus]);

  // Navigation actions
  const goToSlide = useCallback(
    (targetIdx: number, targetStep = 0) => {
      if (targetIdx < 0 || targetIdx >= TOTAL_SLIDES) return;
      setIndexOpen(false);
      const safeStep = normalizeSlideStep(PORTFOLIO_SLIDES[targetIdx]?.id, targetStep);
      if (targetIdx === stateRef.current.currentIdx) {
        if (safeStep !== stateRef.current.slideStep) {
          setSlideStep(safeStep);
          broadcastState(
            targetIdx,
            stateRef.current.blackScreen,
            stateRef.current.replayEpoch,
            safeStep
          );
        }
        return;
      }
      const nextReplay = stateRef.current.replayEpoch + 1;
      stateRef.current.lightbox = null;
      setLightbox(null);
      setPendingExtLink(null);
      setCurrentIdx(targetIdx);
      setSlideStep(safeStep);
      setReplayEpoch(nextReplay);
      broadcastState(
        targetIdx,
        stateRef.current.blackScreen,
        nextReplay,
        safeStep,
        stateRef.current.slideStates,
        null
      );
    },
    [broadcastState]
  );

  const selectSlideStep = useCallback(
    (step: number) => {
      const idx = stateRef.current.currentIdx;
      const safeStep = normalizeSlideStep(PORTFOLIO_SLIDES[idx]?.id, step);
      setSlideStep(safeStep);
      broadcastState(idx, stateRef.current.blackScreen, stateRef.current.replayEpoch, safeStep);
    },
    [broadcastState]
  );

  const goNext = useCallback(() => {
    const idx = stateRef.current.currentIdx;
    const maxStep = getSlideInternalStepCount(PORTFOLIO_SLIDES[idx]?.id) - 1;
    if (stateRef.current.slideStep < maxStep) {
      selectSlideStep(stateRef.current.slideStep + 1);
      return;
    }
    if (idx < TOTAL_SLIDES - 1) {
      goToSlide(idx + 1, 0);
    }
  }, [goToSlide, selectSlideStep]);

  const goPrev = useCallback(() => {
    if (stateRef.current.slideStep > 0) {
      selectSlideStep(stateRef.current.slideStep - 1);
      return;
    }
    const idx = stateRef.current.currentIdx;
    if (idx > 0) {
      const prevIdx = idx - 1;
      const prevLastStep = getSlideInternalStepCount(PORTFOLIO_SLIDES[prevIdx]?.id) - 1;
      goToSlide(prevIdx, prevLastStep);
    }
  }, [goToSlide, selectSlideStep]);

  const toggleBlackScreen = useCallback(() => {
    const nextBlack = !stateRef.current.blackScreen;
    setBlackScreen(nextBlack);
    broadcastState(
      stateRef.current.currentIdx,
      nextBlack,
      stateRef.current.replayEpoch,
      stateRef.current.slideStep
    );
  }, [broadcastState]);

  const replayAnimation = useCallback(() => {
    const nextReplay = stateRef.current.replayEpoch + 1;
    setReplayEpoch(nextReplay);
    broadcastState(
      stateRef.current.currentIdx,
      stateRef.current.blackScreen,
      nextReplay,
      stateRef.current.slideStep
    );
  }, [broadcastState]);

  const openAudienceWindow = useCallback(
    (features = 'popup=yes,width=1280,height=720') => {
      const targetUrl = buildAudienceUrl(
        sessionId,
        (PORTFOLIO_SLIDES[stateRef.current.currentIdx] || PORTFOLIO_SLIDES[0]).number
      );
      try {
        const win = window.open(
          targetUrl,
          `sobatbunda_audience_${sessionId}`,
          features
        );
        if (!win) {
          setPopupBlocked(true);
          return false;
        }
        audienceWinRef.current = win;
        setPopupBlocked(false);
        try {
          win.focus();
        } catch {
          // Ignore focus restrictions safely
        }
        return true;
      } catch {
        setPopupBlocked(true);
        return false;
      }
    },
    [sessionId]
  );

  const moveAudienceToSecondScreen = useCallback(async () => {
    const { found, features } = await getSecondaryScreenFeatures();
    if (audienceWinRef.current && !audienceWinRef.current.closed && found) {
      // Re-open on secondary screen cleanly so window placement applies reliably
      openAudienceWindow(features);
      return;
    }
    const opened = openAudienceWindow(features);
    if (!opened) {
      setGuideOpen(true);
    } else if (!found) {
      setGuideOpen(true);
    }
  }, [openAudienceWindow]);

  const handleCopyAudienceUrl = useCallback(async () => {
    const ok = await copyTextSafely(audienceUrl);
    if (ok) {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    }
  }, [audienceUrl]);

  const handleEndPresentation = useCallback(() => {
    transportRef.current?.send({ type: 'END_SESSION' });
    clearSessionSnapshot(sessionId);
    onEndPresentation(stateRef.current.currentIdx);
  }, [sessionId, onEndPresentation]);

  const adjustNotesFont = useCallback((delta: number) => {
    setNotesFontSize((prev) => {
      const next = Math.max(14, Math.min(28, prev + delta));
      writeNotesFontSize(next);
      return next;
    });
  }, []);

  const applyPresetMinutes = useCallback((mins: number) => {
    setDurationMinutes(mins);
    setCustomMinutesInput(String(mins));
    setElapsedSeconds(0);
    setTimerStatus('idle');
  }, []);

  const handleCustomDurationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.round(Number(customMinutesInput));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 180) return;
    setDurationMinutes(parsed);
    setCustomMinutesInput(String(parsed));
    setElapsedSeconds(0);
    setTimerStatus('idle');
  };

  // Keyboard shortcuts (safe guard when typing in any input/textarea/select)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (guideOpen) setGuideOpen(false);
        else if (indexOpen) setIndexOpen(false);
        else if (stateRef.current.lightbox) handleSetLightbox(null);
        else if (pendingExtLink) setPendingExtLink(null);
        return;
      }
      if (isEditableTarget(e.target)) return;

      const lower = e.key.toLowerCase();
      if (lower === 'g') {
        e.preventDefault();
        setGuideOpen(false);
        setIndexOpen((v) => !v);
        return;
      }
      if (lower === 'b') {
        e.preventDefault();
        toggleBlackScreen();
        return;
      }
      if (lower === 'r') {
        e.preventDefault();
        replayAnimation();
        return;
      }

      if (indexOpen || guideOpen) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === ' ' && !(e.target instanceof HTMLElement && e.target.matches('button,a,[role="button"]'))) {
        e.preventDefault();
        if (e.shiftKey) goPrev();
        else goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(TOTAL_SLIDES - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    guideOpen,
    indexOpen,
    pendingExtLink,
    handleSetLightbox,
    toggleBlackScreen,
    replayAnimation,
    goNext,
    goPrev,
    goToSlide,
  ]);

  // Countdown math & status
  const totalSeconds = durationMinutes * 60;
  const remainingSeconds = totalSeconds - elapsedSeconds;
  const timerVisualState =
    remainingSeconds < 0
      ? 'is-overtime'
      : remainingSeconds <= 30
        ? 'is-urgent'
        : remainingSeconds <= 120
          ? 'is-warning'
          : 'is-normal';

  const timerLabel =
    timerStatus === 'idle'
      ? 'Siap dimulai'
      : remainingSeconds < 0
        ? 'Overtime'
        : remainingSeconds <= 30
          ? '30 detik tersisa'
          : remainingSeconds <= 120
            ? '2 menit tersisa'
            : timerStatus === 'paused'
              ? 'Dijeda'
              : 'Berjalan';

  const connectionLabel =
    connectionStatus === 'connected'
      ? 'Audience Terhubung'
      : connectionStatus === 'disconnected'
        ? 'Audience Terputus'
        : 'Menunggu Audience';

  const extraClass = sceneClassById[currentSlide.id] || '';
  const activeSceneClass = [
    'sb-scene',
    `surface-${currentSlide.surface}`,
    extraClass,
    'active',
    'playing',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="sb-pv" aria-label="Presenter View SobatBunda">
      {/* Top Bar */}
      <header className="sb-pv-header">
        <div className="sb-pv-brand">
          <img src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))" alt="SobatBunda" />
          <div className="sb-pv-brand-copy">
            <div className="sb-pv-brand-title">
              <span>Presenter View</span>
              <span className="text-[#BCE4F4] font-semibold text-sm">
                {String(currentIdx + 1).padStart(2, '0')} / {String(TOTAL_SLIDES).padStart(2, '0')}
              </span>
            </div>
            <div className="sb-pv-brand-sub">
              Chapter {currentChapter.roman} — {currentChapter.label}
            </div>
          </div>
        </div>

        <div className="sb-pv-header-right">
          <div className={`sb-pv-conn is-${connectionStatus}`} role="status">
            <span className="sb-pv-conn-dot" aria-hidden="true" />
            <span>{connectionLabel}</span>
          </div>

          <button
            type="button"
            className="sb-pv-hbtn"
            onClick={() => openAudienceWindow()}
            title="Buka atau fokuskan jendela Audience View"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{connectionStatus === 'connected' ? 'Fokus Audience' : 'Buka Audience'}</span>
          </button>

          {canUseWindowMgmt && (
            <button
              type="button"
              className="sb-pv-hbtn"
              onClick={moveAudienceToSecondScreen}
              title="Coba pindahkan Audience View ke monitor eksternal"
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Monitor 2</span>
            </button>
          )}

          <button
            type="button"
            className="sb-pv-hbtn"
            onClick={() => setGuideOpen(true)}
            title="Panduan 2 layar, proyektor, dan Test Mode"
          >
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Panduan</span>
          </button>

          <button
            type="button"
            className="sb-pv-hbtn is-end"
            onClick={handleEndPresentation}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>End Presentation</span>
          </button>
        </div>
      </header>

      {/* Inline Popup Blocker Recovery Banner (no window.alert) */}
      {popupBlocked && (
        <div className="sb-pv-alert" role="alert">
          <div className="sb-pv-alert-text">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Jendela Audience View diblokir browser. Buka manual melalui tombol di kanan atau izinkan popup untuk situs ini.
            </span>
          </div>
          <div className="sb-pv-alert-actions">
            <a
              href={audienceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sb-pv-alert-link"
              onClick={() => setPopupBlocked(false)}
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Buka Audience View</span>
            </a>
            <button
              type="button"
              className="sb-pv-alert-btn is-ghost"
              onClick={handleCopyAudienceUrl}
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copiedUrl ? 'Tersalin!' : 'Salin URL'}</span>
            </button>
            <button
              type="button"
              className="sb-pv-alert-btn is-ghost"
              onClick={() => setGuideOpen(true)}
            >
              Cara Izinkan Popup
            </button>
            <button
              type="button"
              className="sb-pv-alert-btn is-ghost"
              aria-label="Tutup pemberitahuan popup"
              onClick={() => setPopupBlocked(false)}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Column Console */}
      <div className="sb-pv-main">
        {/* Left: Live Active Slide Preview + Controls + Next Slide Thumbnail */}
        <section className="sb-pv-left" aria-label="Preview slide dan kontrol navigasi">
          <div className="sb-pv-stage-wrap">
            <div className="sb-pv-card-label">
              <span>
                Slide Aktif · {currentSlide.shortTitle}
                {getSlideInternalStepCount(currentSlide.id) > 1
                  ? ` · Scene ${String(slideStep + 1).padStart(2, '0')}/${String(getSlideInternalStepCount(currentSlide.id)).padStart(2, '0')}`
                  : ''}
              </span>
              <span>{blackScreen ? 'Black Screen Aktif' : 'Tampil di Audience View'}</span>
            </div>

            <div ref={stageBoxRef} className="sb-pv-stage-box">
              <div
                className="sb-pv-stage-viewport"
                style={{ width: previewSize.w, height: previewSize.h }}
              >
                <div
                  className="sb-pv-stage-inner"
                  style={{ transform: `scale(${previewSize.scale})` }}
                  onClickCapture={handleStageClickCapture}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="sb-keynote">
                    <section key={`${currentSlide.id}-${replayEpoch}`} className={activeSceneClass}>
                      <SlideSyncProvider
                        mode="presenter"
                        slideId={currentSlide.id}
                        slideState={slideStates[currentSlide.id] || EMPTY_SLIDE_STATE}
                        setSlideValue={handleSetSlideValue}
                        triggerAction={handleTriggerSlideAction}
                      >
                        <ActiveSlideComp
                          isActive={true}
                          visitEpoch={replayEpoch}
                          onGoToSlide={goToSlide}
                          onOpenLightbox={handleSetLightbox}
                          liveArticles={liveArticles}
                          isLiveArticles={isLiveArticles}
                          flowRunning={currentSlide.id === 'slide-10'}
                          onRunFlow={replayAnimation}
                          isLightboxOpen={Boolean(lightbox)}
                          activeStep={slideStep}
                          onSelectStep={selectSlideStep}
                        />
                      </SlideSyncProvider>
                    </section>

                    {lightbox && (
                      <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={lightbox.title}
                        className="sb-modal-backdrop"
                        data-interactive="true"
                        onClick={() => handleSetLightbox(null)}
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
                              onClick={() => handleSetLightbox(null)}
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
                  </div>
                </div>
              </div>

              {blackScreen && (
                <div className="sb-pv-stage-blackout">
                  <MonitorOff className="w-7 h-7 text-[#FCC4C4]" aria-hidden="true" />
                  <span>Black Screen Aktif</span>
                  <small>Layar Audience saat ini gelap. Tekan B untuk kembali menampilkan slide.</small>
                </div>
              )}
            </div>

            {pendingExtLink && (
              <div className="sb-pv-extlink-bar" role="region" aria-label="Konfirmasi link eksternal">
                <div className="sb-pv-extlink-meta">
                  <ExternalLink className="w-3.5 h-3.5 text-[#FCC4C4] shrink-0" aria-hidden="true" />
                  <span title={pendingExtLink.href}>
                    Link ditahan agar Audience View tidak keluar: <strong>{pendingExtLink.label}</strong>
                  </span>
                </div>
                <div className="sb-pv-extlink-actions">
                  <a
                    href={pendingExtLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sb-pv-extlink-open"
                    onClick={() => setPendingExtLink(null)}
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    <span>Buka di Tab Baru</span>
                  </a>
                  <button
                    type="button"
                    className="sb-pv-extlink-close"
                    onClick={() => setPendingExtLink(null)}
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Transport Controls */}
          <div className="sb-pv-controls">
            <div className="sb-pv-ctrl-group">
              <button
                type="button"
                className="sb-pv-btn"
                onClick={goPrev}
                disabled={currentIdx === 0}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous</span>
                <span className="sb-pv-kbd">←</span>
              </button>
              <button
                type="button"
                className="sb-pv-btn is-primary"
                onClick={goNext}
                disabled={currentIdx === TOTAL_SLIDES - 1}
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                <span className="sb-pv-kbd">→</span>
              </button>
              <button
                type="button"
                className="sb-pv-btn"
                onClick={() => setIndexOpen(true)}
              >
                <Grid2x2 className="w-4 h-4" aria-hidden="true" />
                <span>Slide Index</span>
                <span className="sb-pv-kbd">G</span>
              </button>
            </div>

            <div className="sb-pv-ctrl-group">
              <button
                type="button"
                className={`sb-pv-btn ${blackScreen ? 'is-black-on' : ''}`}
                onClick={toggleBlackScreen}
                aria-pressed={blackScreen}
              >
                <MonitorOff className="w-4 h-4" aria-hidden="true" />
                <span>{blackScreen ? 'Show Slide' : 'Black Screen'}</span>
                <span className="sb-pv-kbd">B</span>
              </button>
              <button
                type="button"
                className="sb-pv-btn"
                onClick={replayAnimation}
                title="Putar ulang animasi slide aktif pada Presenter dan Audience View (R)"
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replay</span>
                <span className="sb-pv-kbd">R</span>
              </button>
            </div>
          </div>

          {getSlideInternalStepCount(currentSlide.id) > 1 && (
            <div className="sb-pv-controls" role="group" aria-label="Pilih scene internal Slide 21">
              <div className="sb-pv-ctrl-group">
                {[
                  { id: 0, code: '01', label: 'Consistency' },
                  { id: 1, code: '02', label: 'Discovery' },
                  { id: 2, code: '03', label: 'Engagement' },
                  { id: 3, code: '04', label: 'Commerce' },
                ].map((scene) => (
                  <button
                    key={scene.id}
                    type="button"
                    className={`sb-pv-btn ${slideStep === scene.id ? 'is-primary' : ''}`}
                    aria-pressed={slideStep === scene.id}
                    onClick={() => selectSlideStep(scene.id)}
                  >
                    <span className="font-bold">{scene.code}</span>
                    <span>{scene.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Lightweight Static Next Slide Preview */}
          <div className="sb-pv-next">
            <div className="sb-pv-card-label">
              <span>Slide Berikutnya</span>
              {nextSlide && (
                <span>
                  {String(nextSlide.number).padStart(2, '0')} / {String(TOTAL_SLIDES).padStart(2, '0')}
                </span>
              )}
            </div>
            <button
              type="button"
              className="sb-pv-next-card"
              onClick={goNext}
              disabled={!nextSlide}
            >
              <div
                className="sb-pv-next-thumb"
                style={{
                  background: nextSlide ? SURFACE_BG[nextSlide.surface] : '#0b2243',
                  color: nextSlide ? SURFACE_FG[nextSlide.surface] : '#BCE4F4',
                }}
              >
                {nextSlide?.thumbImage && (
                  <img src={nextSlide.thumbImage} alt="" referrerPolicy="no-referrer" />
                )}
                <small>{nextSlide ? nextSlide.kicker : 'Selesai'}</small>
                <span>{nextSlide ? nextSlide.headline : 'Akhir Presentasi'}</span>
              </div>
              <div className="sb-pv-next-meta">
                <strong>
                  {nextSlide
                    ? `${String(nextSlide.number).padStart(2, '0')} · ${nextSlide.shortTitle}`
                    : `Akhir presentasi · ${TOTAL_SLIDES} slide`}
                </strong>
                <span>
                  {nextSlide
                    ? `Chapter ${getChapterMeta(nextSlide).roman} — ${getChapterMeta(nextSlide).label}`
                    : 'Tidak ada slide berikutnya.'}
                </span>
                {nextSlide && <small>{nextSlide.subtitleId}</small>}
              </div>
            </button>
          </div>
        </section>

        {/* Right: Presentation Timer + Independent Scroll Speaker Notes */}
        <aside className="sb-pv-right" aria-label="Timer dan speaker notes presenter">
          <div className={`sb-pv-timer ${timerVisualState}`}>
            <div className="sb-pv-timer-top">
              <div className="sb-pv-timer-digits">
                <span className="sb-pv-countdown" aria-live="polite">
                  {remainingSeconds < 0 ? `+${formatClock(remainingSeconds)}` : formatClock(remainingSeconds)}
                </span>
                <span className="sb-pv-elapsed">
                  Elapsed {formatClock(elapsedSeconds)}
                </span>
              </div>
              <span className="sb-pv-timer-state">{timerLabel}</span>
            </div>

            <div className="sb-pv-timer-bar">
              <div className="sb-pv-presets" role="group" aria-label="Pilihan durasi presentasi">
                {PRESET_MINUTES.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`sb-pv-preset-btn ${durationMinutes === mins ? 'is-on' : ''}`}
                    onClick={() => applyPresetMinutes(mins)}
                  >
                    {mins}m
                  </button>
                ))}
                <form onSubmit={handleCustomDurationSubmit} className="inline-flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customMinutesInput}
                    onChange={(e) => setCustomMinutesInput(e.target.value)}
                    aria-label="Durasi custom dalam menit"
                    className="sb-pv-custom-dur"
                  />
                  <button type="submit" className="sb-pv-preset-btn">
                    Set
                  </button>
                </form>
              </div>

              <div className="sb-pv-timer-actions">
                {timerStatus === 'idle' && (
                  <button
                    type="button"
                    className="sb-pv-tbtn is-start"
                    onClick={() => setTimerStatus('running')}
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Start</span>
                  </button>
                )}
                {timerStatus === 'running' && (
                  <button
                    type="button"
                    className="sb-pv-tbtn"
                    onClick={() => setTimerStatus('paused')}
                  >
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </button>
                )}
                {timerStatus === 'paused' && (
                  <button
                    type="button"
                    className="sb-pv-tbtn is-start"
                    onClick={() => setTimerStatus('running')}
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                )}
                <button
                  type="button"
                  className="sb-pv-tbtn"
                  onClick={() => {
                    setTimerStatus('idle');
                    setElapsedSeconds(0);
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          <div className="sb-pv-notes">
            <div className="sb-pv-notes-head">
              <div>
                <h3>Speaker Notes · {String(currentSlide.number).padStart(2, '0')}</h3>
                <small>{currentSlide.shortTitle}</small>
              </div>
              <div className="sb-pv-font-ctrl" role="group" aria-label="Ukuran font speaker notes">
                <button
                  type="button"
                  className="sb-pv-font-btn"
                  onClick={() => adjustNotesFont(-2)}
                  aria-label="Perkecil ukuran font speaker notes"
                >
                  A−
                </button>
                <span className="sb-pv-font-val">{notesFontSize}px</span>
                <button
                  type="button"
                  className="sb-pv-font-btn"
                  onClick={() => adjustNotesFont(2)}
                  aria-label="Perbesar ukuran font speaker notes"
                >
                  A+
                </button>
              </div>
            </div>

            <div
              className="sb-pv-notes-scroll"
              style={{ fontSize: `${notesFontSize}px` }}
            >
              {currentSlide.presenterNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Presenter Slide Index Overlay (G key) */}
      {indexOpen && (
        <div
          className="sb-pv-index"
          role="dialog"
          aria-modal="true"
          aria-label="Slide Index Presenter View"
        >
          <div className="sb-pv-index-head">
            <div>
              <h2>Slide Index — {TOTAL_SLIDES} Slide</h2>
              <p className="text-xs text-[#BCE4F4]/85 mt-1">
                Klik slide mana pun untuk langsung berpindah pada Presenter View dan Audience View.
              </p>
            </div>
            <button
              type="button"
              className="sb-pv-modal-close"
              onClick={() => setIndexOpen(false)}
              aria-label="Tutup Slide Index"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {PORTFOLIO_CHAPTERS.map((chap) => {
            const items = PORTFOLIO_SLIDES.filter((s) => s.chapter === chap.id);
            return (
              <div key={chap.id} className="sb-pv-index-chap">
                <div className="sb-pv-index-chap-title">
                  Chapter {chap.roman} — {chap.label}
                </div>
                <div className="sb-pv-index-grid">
                  {items.map((slide) => {
                    const sIdx = slide.number - 1;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        className="sb-pv-index-item"
                        aria-current={sIdx === currentIdx ? 'true' : undefined}
                        onClick={() => goToSlide(sIdx)}
                      >
                        <div
                          className="sb-pv-index-thumb"
                          style={{
                            background: SURFACE_BG[slide.surface],
                            color: SURFACE_FG[slide.surface],
                          }}
                        >
                          {slide.thumbImage && (
                            <img src={slide.thumbImage} alt="" referrerPolicy="no-referrer" />
                          )}
                          {slide.isChapterCover && <small>Chapter {chap.roman}</small>}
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
        </div>
      )}

      {/* Multi-Monitor, Popup & Test Mode Guide Modal */}
      {guideOpen && (
        <div
          className="sb-pv-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Dual-Screen dan Test Mode"
          onClick={() => setGuideOpen(false)}
        >
          <div className="sb-pv-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sb-pv-modal-head">
              <h2>Panduan Dual-Screen &amp; Test Mode</h2>
              <button
                type="button"
                className="sb-pv-modal-close"
                onClick={() => setGuideOpen(false)}
                aria-label="Tutup panduan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="sb-pv-modal-body">
              <div className="sb-pv-guide-section">
                <h4>1. Windows Extend Display (HDMI / VGA)</h4>
                <ol>
                  <li>Sambungkan proyektor atau monitor eksternal via kabel HDMI/VGA.</li>
                  <li>Tekan <strong>Win + P</strong>, lalu pilih <strong>Extend</strong>.</li>
                  <li>Seret jendela <strong>Audience View</strong> ke layar proyektor (atau tekan <strong>Win + Shift + →</strong> / <strong>←</strong>).</li>
                  <li>Klik tombol layar penuh (atau tekan <strong>F</strong>) pada jendela Audience View.</li>
                </ol>
              </div>

              <div className="sb-pv-guide-section">
                <h4>2. Test Mode pada Satu Layar Laptop</h4>
                <p className="m-0">
                  Tidak ada monitor eksternal? Buka Audience View di jendela browser kedua, lalu atur kedua jendela berdampingan (<strong>Win + ←</strong> dan <strong>Win + →</strong>) untuk menguji navigasi, Black Screen, timer, dan sinkronisasi refresh secara langsung.
                </p>
              </div>

              <div className="sb-pv-guide-section">
                <h4>3. URL Audience View &amp; Popup Blocker</h4>
                <p className="m-0">
                  Jika browser memblokir popup, izinkan popup pada ikon di sebelah bilah alamat atau buka langsung tautan berikut di jendela/tab baru dalam browser yang sama:
                </p>
                <div className="sb-pv-modal-url">
                  <input type="text" readOnly value={audienceUrl} aria-label="URL Audience View" />
                  <button
                    type="button"
                    className="sb-pv-modal-cta is-secondary"
                    onClick={handleCopyAudienceUrl}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedUrl ? 'Tersalin' : 'Salin'}</span>
                  </button>
                  <a
                    href={audienceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sb-pv-modal-cta"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buka</span>
                  </a>
                </div>
              </div>

              <div className="sb-pv-guide-section">
                <h4>4. Shortcut Keyboard Presenter View</h4>
                <div className="sb-pv-kbd-grid">
                  <div><span>Slide berikutnya</span><kbd>→ / Space</kbd></div>
                  <div><span>Slide sebelumnya</span><kbd>←</kbd></div>
                  <div><span>Black Screen on/off</span><kbd>B</kbd></div>
                  <div><span>Slide Index</span><kbd>G</kbd></div>
                  <div><span>Replay animasi</span><kbd>R</kbd></div>
                  <div><span>Tutup dialog/panel</span><kbd>Esc</kbd></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
