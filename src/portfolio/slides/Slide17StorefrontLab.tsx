import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSyncedState } from '../SlideSyncContext';
import {
  ArrowUpRight,
  Camera,
  PackageCheck,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import type { SlideRenderProps } from './EditorialShared';

type OptimizationMode = 'discoverability' | 'branding' | 'trust' | 'bundling';

interface HighlightBox {
  id: string;
  label: string;
  /** Percentage coordinates relative to the 1206x2622 actual screenshot */
  topPct: number;
  leftPct: number;
  widthPct: number;
  heightPct: number;
  tone: 'blue' | 'pink' | 'navy' | 'burgundy';
}

interface StrategyConfig {
  id: OptimizationMode;
  no: string;
  label: string;
  shortHint: string;
  screenshotSrc: string;
  screenshotAlt: string;
  highlights: HighlightBox[];
  connectorFromYPct: number;
  connectorTone: 'burgundy' | 'navy';
  autoDurationMs: number;
  icon: React.ReactNode;
}

const IMG_W = 1206;
const IMG_H = 2622;

const SCREENSHOT_DAGING_SAPI =
  '/assets/aistudio/WhatsApp_Image_2026-12-11_at_23.04.21__2__044c0453.jpeg';
const SCREENSHOT_TERI_NASI =
  '/assets/aistudio/WhatsApp_Image_2026-12-11_at_23.04.21_a7c7cb3a.jpeg';
const SCREENSHOT_BUNDLING =
  '/assets/aistudio/WhatsApp_Image_2026-12-11_at_23.04.21__1__fdb6ce77.jpeg';

const STRATEGIES: StrategyConfig[] = [
  {
    id: 'discoverability',
    no: '01',
    label: 'Discoverability',
    shortHint: 'Keyword-first title',
    screenshotSrc: SCREENSHOT_DAGING_SAPI,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop listing MPASI Kremesan Daging Sapi 80g & 125g MOMACY',
    highlights: [
      {
        id: 'title',
        label: 'Judul Produk',
        topPct: 67.6,
        leftPct: 2.2,
        widthPct: 87.5,
        heightPct: 7.0,
        tone: 'burgundy',
      },
    ],
    connectorFromYPct: 71.1,
    connectorTone: 'burgundy',
    autoDurationMs: 5200,
    icon: <Search className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'branding',
    no: '02',
    label: 'Visual Branding',
    shortHint: 'Catalog identity',
    screenshotSrc: SCREENSHOT_TERI_NASI,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop listing MPASI Kremesan Teri Nasi 80g & 125g MOMACY',
    highlights: [
      {
        id: 'banner',
        label: 'Identitas Katalog',
        topPct: 11.4,
        leftPct: 0.8,
        widthPct: 98.4,
        heightPct: 46.0,
        tone: 'blue',
      },
    ],
    connectorFromYPct: 34.4,
    connectorTone: 'navy',
    autoDurationMs: 3900,
    icon: <Palette className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'trust',
    no: '03',
    label: 'Product Trust',
    shortHint: 'Label transparency',
    screenshotSrc: SCREENSHOT_DAGING_SAPI,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop listing Kremesan Daging Sapi menampilkan label usia 9+ bulan, ikon produk, dan ukuran 80g & 125g',
    highlights: [
      {
        id: 'store-badge',
        label: 'Toko Resmi',
        topPct: 12.2,
        leftPct: 0.6,
        widthPct: 29.0,
        heightPct: 5.4,
        tone: 'navy',
      },
      {
        id: 'info-icons',
        label: 'Ikon Info',
        topPct: 22.4,
        leftPct: 3.8,
        widthPct: 16.8,
        heightPct: 23.2,
        tone: 'navy',
      },
      {
        id: 'age-label',
        label: '9+ Bulan',
        topPct: 22.8,
        leftPct: 79.4,
        widthPct: 17.8,
        heightPct: 7.8,
        tone: 'burgundy',
      },
      {
        id: 'sizes',
        label: '80g & 125g',
        topPct: 48.6,
        leftPct: 71.5,
        widthPct: 26.8,
        heightPct: 7.8,
        tone: 'blue',
      },
    ],
    connectorFromYPct: 34.0,
    connectorTone: 'navy',
    autoDurationMs: 4200,
    icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'bundling',
    no: '04',
    label: 'Smart Bundling',
    shortHint: '3-variant package',
    screenshotSrc: SCREENSHOT_BUNDLING,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi',
    highlights: [
      {
        id: 'bundle-banner',
        label: 'Paket 3 Varian',
        topPct: 11.4,
        leftPct: 0.8,
        widthPct: 98.4,
        heightPct: 46.0,
        tone: 'pink',
      },
      {
        id: 'bundle-price',
        label: 'Rp138.000',
        topPct: 59.4,
        leftPct: 2.2,
        widthPct: 42.0,
        heightPct: 4.3,
        tone: 'burgundy',
      },
      {
        id: 'bundle-title',
        label: 'Judul Paket',
        topPct: 70.6,
        leftPct: 2.2,
        widthPct: 87.5,
        heightPct: 7.2,
        tone: 'burgundy',
      },
    ],
    connectorFromYPct: 44.0,
    connectorTone: 'burgundy',
    autoDurationMs: 4200,
    icon: <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

interface TitleAnatomyToken {
  id: string;
  role: string;
  text: string;
  separatorAfter?: string;
  toneClass: string;
}

const TITLE_ANATOMY_TOKENS: TitleAnatomyToken[] = [
  {
    id: 'primary-kw',
    role: 'Primary Keyword',
    text: 'MPASI Kremesan',
    toneClass: 'is-tok-1',
  },
  {
    id: 'variant',
    role: 'Product Variant',
    text: 'Daging Sapi',
    toneClass: 'is-tok-2',
  },
  {
    id: 'size',
    role: 'Package Size',
    text: '80g & 125g',
    separatorAfter: '|',
    toneClass: 'is-tok-3',
  },
  {
    id: 'secondary-kw',
    role: 'Secondary Keyword',
    text: 'Lauk Praktis Bayi',
    separatorAfter: '|',
    toneClass: 'is-tok-4',
  },
  {
    id: 'brand',
    role: 'Brand',
    text: 'MOMACY',
    toneClass: 'is-tok-5',
  },
];

const BRAND_SWATCHES = [
  { name: 'Baby Blue', hex: '#BCE4F4', text: '#052C65' },
  { name: 'Soft Pink', hex: '#FCC4C4', text: '#6B1F2B' },
  { name: 'Warm Cream', hex: '#FFF7E8', text: '#052C65' },
  { name: 'Navy', hex: '#052C65', text: '#FFF7E8' },
];

interface ScreenshotCropProps {
  src: string;
  alt: string;
  x: number;
  y: number;
  width: number;
  height: number;
  className?: string;
  preserveAspectRatio?: string;
}

/** Crisp SVG crop anchored directly to the native 1206×2622 screenshot coordinate system. */
const ScreenshotCrop: React.FC<ScreenshotCropProps> = ({
  src,
  alt,
  x,
  y,
  width,
  height,
  className,
  preserveAspectRatio = 'xMidYMid meet',
}) => (
  <svg
    viewBox={`${x} ${y} ${width} ${height}`}
    preserveAspectRatio={preserveAspectRatio}
    className={className}
    role="img"
    aria-label={alt}
  >
    <image href={src} x={0} y={0} width={IMG_W} height={IMG_H} />
  </svg>
);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const Slide17StorefrontLab: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [mode, setMode] = useSyncedState<OptimizationMode>('mode', 'discoverability');
  const [activeTokenId, setActiveTokenId] = useSyncedState<string | null>('activeTokenId', null);
  const [isAutoPlaying, setIsAutoPlaying] = useSyncedState<boolean>('isAutoPlaying', false);
  const [hasCompletedIntro, setHasCompletedIntro] = useState<boolean>(false);
  const [lensEpoch, setLensEpoch] = useSyncedState<number>('lensEpoch', 0);

  const autoTimerRef = useRef<number | null>(null);
  const sequenceStepRef = useRef<number>(0);

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const stopAutoPlayback = useCallback(() => {
    clearAutoTimer();
    setIsAutoPlaying(false);
  }, [clearAutoTimer]);

  // Initialize slide cleanly on entry/re-entry; run short auto-intro unless reduced motion
  useEffect(() => {
    clearAutoTimer();
    if (!isActive) {
      setIsAutoPlaying(false);
      return;
    }
    setMode('discoverability');
    setActiveTokenId(null);
    setHasCompletedIntro(false);
    setLensEpoch((e) => e + 1);
    sequenceStepRef.current = 0;

    if (prefersReducedMotion()) {
      setIsAutoPlaying(false);
      return;
    }
    setIsAutoPlaying(true);
  }, [isActive, visitEpoch, clearAutoTimer]);

  // Auto-intro sequence: 01 -> 02 -> 03 -> 04 -> settle on 01
  useEffect(() => {
    if (!isActive || !isAutoPlaying) {
      clearAutoTimer();
      return;
    }

    const currentIdx = STRATEGIES.findIndex((s) => s.id === mode);
    const current = STRATEGIES[currentIdx >= 0 ? currentIdx : 0];

    autoTimerRef.current = window.setTimeout(() => {
      if (sequenceStepRef.current < STRATEGIES.length - 1) {
        const nextStep = sequenceStepRef.current + 1;
        sequenceStepRef.current = nextStep;
        setMode(STRATEGIES[nextStep].id);
        setActiveTokenId(null);
        setLensEpoch((e) => e + 1);
      } else {
        // Settle cleanly back on 01 Discoverability after showing all 4 strategies
        sequenceStepRef.current = 0;
        setMode('discoverability');
        setActiveTokenId(null);
        setLensEpoch((e) => e + 1);
        setIsAutoPlaying(false);
        setHasCompletedIntro(true);
      }
    }, current.autoDurationMs);

    return () => clearAutoTimer();
  }, [isActive, isAutoPlaying, mode, clearAutoTimer]);

  useEffect(() => {
    return () => clearAutoTimer();
  }, [clearAutoTimer]);

  const activeIndex = useMemo(
    () => Math.max(0, STRATEGIES.findIndex((s) => s.id === mode)),
    [mode]
  );
  const activeStrategy = STRATEGIES[activeIndex] || STRATEGIES[0];

  const handleSelectStrategy = (e: React.MouseEvent, nextMode: OptimizationMode) => {
    e.stopPropagation();
    stopAutoPlayback();
    setHasCompletedIntro(false);
    if (nextMode !== mode) {
      setMode(nextMode);
      setActiveTokenId(null);
      setLensEpoch((v) => v + 1);
    }
  };

  const handleStrategyKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      stopAutoPlayback();
      const next = STRATEGIES[(idx + 1) % STRATEGIES.length];
      setMode(next.id);
      setActiveTokenId(null);
      setLensEpoch((v) => v + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      stopAutoPlayback();
      const prev = STRATEGIES[(idx - 1 + STRATEGIES.length) % STRATEGIES.length];
      setMode(prev.id);
      setActiveTokenId(null);
      setLensEpoch((v) => v + 1);
    }
  };

  const handleToggleAutoPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (prefersReducedMotion()) return;
    if (isAutoPlaying) {
      stopAutoPlayback();
    } else {
      sequenceStepRef.current = activeIndex;
      setHasCompletedIntro(false);
      setIsAutoPlaying(true);
    }
  };

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearAutoTimer();
    sequenceStepRef.current = 0;
    setMode('discoverability');
    setActiveTokenId(null);
    setHasCompletedIntro(false);
    setLensEpoch((v) => v + 1);
    if (!prefersReducedMotion()) {
      setIsAutoPlaying(true);
    }
  };

  // Dynamic connector geometry (normalized 0..100 vertical coordinate space matching phone & lens)
  const bridgeStroke = activeStrategy.connectorTone === 'burgundy' ? '#6B1F2B' : '#052C65';
  const startY = activeStrategy.connectorFromYPct;
  const endY = mode === 'discoverability' ? 30 : 42;
  const midX = 36;
  const connectorPath = `M 2 ${startY} C ${midX} ${startY}, ${midX} ${endY}, 78 ${endY}`;

  const activeToken = activeTokenId
    ? TITLE_ANATOMY_TOKENS.find((t) => t.id === activeTokenId) || null
    : null;

  return (
    <div className="sb-lab-canvas sb-lab-microscope" data-interactive="true">
      {/* 1. Compact Exhibition Header (Preserves Title, Authentic Badge & TikTok Shop CTA) */}
      <header className="sb-lab-head">
        <div className="sb-lab-head-titlewrap">
          <div className="sb-lab-eyebrow">STOREFRONT &amp; CATALOG OPTIMIZATION</div>
          <h2 className="sb-lab-title">
            <span className="maskword">
              <span>Helping Parents Spot Every Variant</span>
            </span>
          </h2>
        </div>

        <div className="sb-lab-head-actions">
          <span className="sb-lab-discreet-note">
            <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Tangkapan Layar Aktual</span>
          </span>
          <a
            href={siteConfig.purchaseSettings.tiktokShopUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="sb-lab-visit-btn"
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Visit Our TikTok Shop</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* 2. Storefront Under the Microscope Workbench */}
      <div className="sb-lab-workbench">
        {/* Subtle Handcrafted Ambient Doodles */}
        <svg
          className="sb-lab-bg-doodle is-doodle-left"
          viewBox="0 0 120 90"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M18 18 L22 30 L34 34 L22 38 L18 50 L14 38 L2 34 L14 30 Z"
            fill="#FFF7E8"
            fillOpacity="0.88"
          />
          <path
            d="M42 64 C62 56, 82 74, 108 62"
            stroke="#6B1F2B"
            strokeOpacity="0.24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
        </svg>

        <svg
          className="sb-lab-bg-doodle is-doodle-right"
          viewBox="0 0 120 90"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="88" cy="24" r="14" stroke="#BCE4F4" strokeWidth="3" strokeDasharray="5 5" />
          <path
            d="M36 52 L40 60 L48 64 L40 68 L36 76 L32 68 L24 64 L32 60 Z"
            fill="#BCE4F4"
          />
        </svg>

        {/* LEFT: Authentic Source Smartphone */}
        <section
          className="sb-lab-phone-stage"
          aria-label="Bukti tangkapan layar aktual etalase TikTok Shop SobatBunda"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sb-lab-phone-halo" aria-hidden="true" />

          <div className="sb-lab-phone">
            <div className="sb-lab-phone-bezel" aria-hidden="true">
              <span className="sb-lab-phone-speaker" />
              <span className="sb-lab-phone-cam" />
            </div>

            <div id="sb-lab-phone-screen" className="sb-lab-phone-screen">
              <div key={`${activeStrategy.id}-${lensEpoch}`} className="sb-lab-shot-stage">
                <img
                  src={activeStrategy.screenshotSrc}
                  alt={activeStrategy.screenshotAlt}
                  referrerPolicy="no-referrer"
                  className="sb-lab-shot-img"
                />

                {/* SVG Spotlight Mask dimming non-highlighted regions accurately */}
                <svg
                  className="sb-lab-spotlight-svg"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <mask id={`sb-lab-mask-${activeStrategy.id}`}>
                      <rect x="0" y="0" width="100" height="100" fill="white" />
                      {activeStrategy.highlights.map((box) => (
                        <rect
                          key={`cut-${box.id}`}
                          x={box.leftPct}
                          y={box.topPct}
                          width={box.widthPct}
                          height={box.heightPct}
                          rx="1.8"
                          fill="black"
                        />
                      ))}
                    </mask>
                  </defs>
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="100"
                    fill="rgba(5, 44, 101, 0.28)"
                    mask={`url(#sb-lab-mask-${activeStrategy.id})`}
                  />
                </svg>

                {/* Crisp Source Region Highlight Frames */}
                <div className="sb-lab-highlight-layer" aria-hidden="true">
                  {activeStrategy.highlights.map((box, boxIdx) => (
                    <div
                      key={box.id}
                      className={`sb-lab-focus-box is-tone-${box.tone}`}
                      style={
                        {
                          top: `${box.topPct}%`,
                          left: `${box.leftPct}%`,
                          width: `${box.widthPct}%`,
                          height: `${box.heightPct}%`,
                          '--delay': `${boxIdx * 80}ms`,
                        } as React.CSSProperties
                      }
                    >
                      <span className="sb-lab-focus-tag">{box.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sb-lab-phone-homebar" aria-hidden="true">
              <span />
            </div>
          </div>

          <span className="sb-lab-source-caption">
            @sobatbunda.ofc · {activeStrategy.screenshotSrc === SCREENSHOT_TERI_NASI ? 'Teri Nasi' : activeStrategy.screenshotSrc === SCREENSHOT_BUNDLING ? 'Paket Bundling' : 'Daging Sapi'}
          </span>
        </section>

        {/* CENTER: Precision Connecting Spotlight Line */}
        <svg
          key={`bridge-${activeStrategy.id}-${lensEpoch}`}
          className="sb-lab-bridge"
          viewBox="0 0 84 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="2" cy={startY} r="3.4" vectorEffect="non-scaling-stroke" fill={bridgeStroke} className="sb-lab-bridge-dot" />
          <path
            d={connectorPath}
            fill="none"
            stroke={bridgeStroke}
            strokeWidth="2.2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={100}
            className="sb-lab-bridge-line"
          />
          <circle cx="79" cy={endY} r="2.8" vectorEffect="non-scaling-stroke" fill={bridgeStroke} className="sb-lab-bridge-end" />
        </svg>

        {/* RIGHT: Microscope Enlarged Evidence Lens */}
        <section
          key={`lens-${activeStrategy.id}-${lensEpoch}`}
          id="sb-lab-lens-panel"
          role="tabpanel"
          aria-label={`Detail pembesaran: ${activeStrategy.label}`}
          className={`sb-lab-lens is-mode-${activeStrategy.id}`}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="sb-lab-lens-tape" aria-hidden="true" />

          {/* Lens Top Meta Row */}
          <div className="sb-lab-lens-head">
            <div className="sb-lab-lens-kicker-row">
              <span className="sb-lab-lens-no">{activeStrategy.no}</span>
              <span className="sb-lab-lens-sep" aria-hidden="true">—</span>
              <h3 className="sb-lab-lens-title">{activeStrategy.label}</h3>
            </div>
            <span className="sb-lab-lens-source-tag">
              {mode === 'discoverability' && 'Ekstraksi Judul Aktual'}
              {mode === 'branding' && '2 Listing Aktual'}
              {mode === 'trust' && 'Label Kemasan Aktual'}
              {mode === 'bundling' && 'Listing Bundling Aktual'}
            </span>
          </div>

          {/* 01 — DISCOVERABILITY: Magnified Title Crop + Staggered 5-Part Anatomy */}
          {mode === 'discoverability' && (
            <div className="sb-lab-lens-body is-discoverability">
              <div className="sb-lab-mag-title-frame">
                <ScreenshotCrop
                  src={SCREENSHOT_DAGING_SAPI}
                  alt="Pembesaran judul listing aktual: MPASI Kremesan Daging Sapi 80g & 125g | Lauk Praktis Bayi | MOMACY"
                  x={22}
                  y={1766}
                  width={1066}
                  height={196}
                  className="sb-lab-mag-title-svg"
                />
              </div>

              <div className="sb-lab-anatomy-rail" aria-hidden="true">
                <span className="sb-lab-anatomy-line" />
                <span className="sb-lab-anatomy-label">Pemisahan 5 komponen judul</span>
                <span className="sb-lab-anatomy-line" />
              </div>

              <div className="sb-lab-anatomy-grid">
                {TITLE_ANATOMY_TOKENS.map((tok, idx) => {
                  const isTokActive = activeTokenId === tok.id;
                  return (
                    <button
                      key={tok.id}
                      type="button"
                      onMouseEnter={() => {
                        stopAutoPlayback();
                        setActiveTokenId(tok.id);
                      }}
                      onMouseLeave={() => setActiveTokenId(null)}
                      onFocus={() => {
                        stopAutoPlayback();
                        setActiveTokenId(tok.id);
                      }}
                      onBlur={() => setActiveTokenId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        stopAutoPlayback();
                        setActiveTokenId((prev) => (prev === tok.id ? null : tok.id));
                      }}
                      aria-pressed={isTokActive}
                      className={`sb-lab-anatomy-card ${tok.toneClass} ${isTokActive ? 'is-active' : ''}`}
                      style={{ '--tok-i': idx } as React.CSSProperties}
                    >
                      <span className="sb-lab-anatomy-text">{tok.text}</span>
                      <span className="sb-lab-anatomy-role">{tok.role}</span>
                    </button>
                  );
                })}
              </div>

              <p className="sb-lab-lens-takeaway">
                {activeToken
                  ? `${activeToken.role}: “${activeToken.text}” — bagian dari strategi penamaan terstruktur.`
                  : 'Mempermudah pencarian dan identifikasi varian produk.'}
              </p>
            </div>
          )}

          {/* 02 — VISUAL BRANDING: Authentic Side-by-Side Catalog Art Spotlight */}
          {mode === 'branding' && (
            <div className="sb-lab-lens-body is-branding">
              <div className="sb-lab-brand-pair">
                <figure className="sb-lab-brand-crop-card" style={{ '--crop-i': 0 } as React.CSSProperties}>
                  <ScreenshotCrop
                    src={SCREENSHOT_DAGING_SAPI}
                    alt="Artwork katalog aktual Kremesan Daging Sapi"
                    x={0}
                    y={299}
                    width={1206}
                    height={1206}
                    className="sb-lab-square-crop"
                  />
                  <figcaption>Daging Sapi · Aktual</figcaption>
                </figure>

                <figure className="sb-lab-brand-crop-card" style={{ '--crop-i': 1 } as React.CSSProperties}>
                  <ScreenshotCrop
                    src={SCREENSHOT_TERI_NASI}
                    alt="Artwork katalog aktual Kremesan Teri Nasi"
                    x={0}
                    y={299}
                    width={1206}
                    height={1206}
                    className="sb-lab-square-crop"
                  />
                  <figcaption>Teri Nasi · Aktual</figcaption>
                </figure>
              </div>

              <div className="sb-lab-brand-meta-strip">
                <div className="sb-lab-swatch-row" aria-label="Palet warna katalog">
                  {BRAND_SWATCHES.map((sw) => (
                    <div key={sw.name} className="sb-lab-swatch-item">
                      <span
                        className="sb-lab-swatch-dot"
                        style={{ backgroundColor: sw.hex }}
                        aria-hidden="true"
                      />
                      <span className="sb-lab-swatch-name">{sw.name}</span>
                    </div>
                  ))}
                </div>
                <p className="sb-lab-lens-takeaway is-inline">
                  Tipografi konsisten · Foto produk asli · Identifikasi varian jelas.
                </p>
              </div>
            </div>
          )}

          {/* 03 — PRODUCT TRUST: Magnified Verified Label Details */}
          {mode === 'trust' && (
            <div className="sb-lab-lens-body is-trust">
              <div className="sb-lab-trust-grid">
                <figure className="sb-lab-trust-card is-tall" style={{ '--crop-i': 0 } as React.CSSProperties}>
                  <ScreenshotCrop
                    src={SCREENSHOT_DAGING_SAPI}
                    alt="Pembesaran ikon label aktual pada banner: Real Food, Tanpa MSG, Tanpa Pengawet"
                    x={44}
                    y={584}
                    width={206}
                    height={606}
                    className="sb-lab-trust-crop"
                  />
                  <figcaption>
                    <strong>Label Kemasan Aktual</strong>
                    <span>Tercantum pada banner pemasok</span>
                  </figcaption>
                </figure>

                <div className="sb-lab-trust-right">
                  <div className="sb-lab-trust-row">
                    <figure className="sb-lab-trust-card" style={{ '--crop-i': 1 } as React.CSSProperties}>
                      <ScreenshotCrop
                        src={SCREENSHOT_DAGING_SAPI}
                        alt="Pembesaran label usia 9+ Bulan pada banner Daging Sapi"
                        x={956}
                        y={596}
                        width={220}
                        height={212}
                        className="sb-lab-trust-crop"
                      />
                      <figcaption>
                        <strong>Usia 9+ Bulan</strong>
                        <span>Banner terbaru (katalog awal: 8M+)</span>
                      </figcaption>
                    </figure>

                    <figure className="sb-lab-trust-card" style={{ '--crop-i': 2 } as React.CSSProperties}>
                      <ScreenshotCrop
                        src={SCREENSHOT_DAGING_SAPI}
                        alt="Pembesaran pilihan ukuran kemasan 80 gr dan 125 gr"
                        x={858}
                        y={1272}
                        width={324}
                        height={208}
                        className="sb-lab-trust-crop"
                      />
                      <figcaption>
                        <strong>2 Ukuran Kemasan</strong>
                        <span>80 gr &amp; 125 gr</span>
                      </figcaption>
                    </figure>
                  </div>

                  <figure className="sb-lab-trust-card is-wide" style={{ '--crop-i': 3 } as React.CSSProperties}>
                    <ScreenshotCrop
                      src={SCREENSHOT_DAGING_SAPI}
                      alt="Identifikasi toko resmi Sobat Bunda Official Store"
                      x={12}
                      y={316}
                      width={355}
                      height={138}
                      className="sb-lab-trust-crop is-badge"
                    />
                    <figcaption>
                      <strong>Identifikasi Toko</strong>
                      <span>Sobat Bunda Official Store</span>
                    </figcaption>
                  </figure>
                </div>
              </div>

              <p className="sb-lab-lens-takeaway">
                Seluruh detail diambil langsung dari tangkapan layar asli tanpa tambahan klaim medis atau sertifikasi baru.
              </p>
            </div>
          )}

          {/* 04 — SMART BUNDLING: Authentic 3-Variant Bundle Screenshot */}
          {mode === 'bundling' && (
            <div className="sb-lab-lens-body is-bundling">
              <div className="sb-lab-bundle-layout">
                <figure className="sb-lab-bundle-hero" style={{ '--crop-i': 0 } as React.CSSProperties}>
                  <ScreenshotCrop
                    src={SCREENSHOT_BUNDLING}
                    alt="Artwork aktual Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi (3 varian)"
                    x={0}
                    y={299}
                    width={1206}
                    height={1206}
                    className="sb-lab-square-crop"
                  />
                </figure>

                <div className="sb-lab-bundle-details">
                  <figure className="sb-lab-bundle-snip" style={{ '--crop-i': 1 } as React.CSSProperties}>
                    <ScreenshotCrop
                      src={SCREENSHOT_BUNDLING}
                      alt="Harga aktual Paket Bundling Rp138.000 di TikTok Shop"
                      x={22}
                      y={1554}
                      width={520}
                      height={118}
                      className="sb-lab-bundle-snip-svg"
                    />
                  </figure>

                  <figure className="sb-lab-bundle-snip" style={{ '--crop-i': 2 } as React.CSSProperties}>
                    <ScreenshotCrop
                      src={SCREENSHOT_BUNDLING}
                      alt="Judul aktual listing Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi"
                      x={22}
                      y={1856}
                      width={1075}
                      height={208}
                      className="sb-lab-bundle-snip-svg"
                    />
                  </figure>

                  <div className="sb-lab-bundle-variants" aria-label="Isi 3 varian dalam paket">
                    <span>Teri Nasi</span>
                    <span>Ikan Kembung</span>
                    <span>Ikan Lele</span>
                  </div>

                  <p className="sb-lab-bundle-strategy-line">
                    Harga bundling terverifikasi TikTok Shop (Rp138.000) — bukan penjumlahan harga satuan (3 × Rp56.000).
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 3. Calm Bottom 4-Strategy Selector Rail + Auto-Sequence Controls */}
      <nav
        className="sb-lab-rail"
        aria-label="Pilih strategi optimasi etalase"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sb-lab-rail-tabs" role="tablist" aria-label="Empat strategi optimasi etalase">
          {STRATEGIES.map((strategy, idx) => {
            const selected = mode === strategy.id;
            return (
              <button
                key={strategy.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="sb-lab-lens-panel"
                onClick={(e) => handleSelectStrategy(e, strategy.id)}
                onKeyDown={(e) => handleStrategyKeyDown(e, idx)}
                className={`sb-lab-rail-tab is-tab-${strategy.id} ${selected ? 'is-active' : ''}`}
              >
                <span className="sb-lab-rail-head">
                  <span className="sb-lab-rail-no">{strategy.no}</span>
                  {strategy.icon}
                  <span className="sb-lab-rail-label">{strategy.label}</span>
                </span>
                <span className="sb-lab-rail-hint">{strategy.shortHint}</span>
                {selected && isAutoPlaying && (
                  <span
                    key={`prog-${strategy.id}-${lensEpoch}`}
                    className="sb-lab-rail-progress"
                    style={{ '--dur': `${strategy.autoDurationMs}ms` } as React.CSSProperties}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="sb-lab-rail-controls">
          <button
            type="button"
            onClick={handleToggleAutoPlay}
            className="sb-lab-ctrl-btn"
            aria-label={isAutoPlaying ? 'Jeda tur otomatis strategi' : 'Putar tur otomatis strategi'}
            title={isAutoPlaying ? 'Jeda' : 'Putar'}
          >
            {isAutoPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{hasCompletedIntro ? 'Ulang Tur' : 'Tur'}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleReplay}
            className="sb-lab-ctrl-icon-btn"
            aria-label="Ulang urutan dari strategi 01"
            title="Ulang dari 01"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </div>
  );
};
