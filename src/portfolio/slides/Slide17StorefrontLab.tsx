import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  PackageCheck,
  Palette,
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
  top: string;
  left: string;
  width: string;
  height: string;
  tone: 'blue' | 'pink' | 'navy' | 'burgundy';
}

interface StrategyConfig {
  id: OptimizationMode;
  no: string;
  label: string;
  phrases: string;
  wing: 'left' | 'right';
  screenshotSrc: string;
  screenshotAlt: string;
  highlights: HighlightBox[];
  icon: React.ReactNode;
}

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
    phrases: 'Keyword-first titles · Search relevance.',
    wing: 'left',
    screenshotSrc: SCREENSHOT_DAGING_SAPI,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop listing MPASI Kremesan Daging Sapi 80g & 125g MOMACY',
    highlights: [
      {
        id: 'title',
        label: 'Actual Title',
        top: '67.8%',
        left: '2.2%',
        width: '86.5%',
        height: '6.8%',
        tone: 'burgundy',
      },
    ],
    icon: <Search className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'branding',
    no: '02',
    label: 'Visual Branding',
    phrases: 'Baby blue & pink · Consistent catalog identity.',
    wing: 'left',
    screenshotSrc: SCREENSHOT_TERI_NASI,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop listing MPASI Kremesan Teri Nasi 80g & 125g MOMACY',
    highlights: [
      {
        id: 'banner',
        label: 'Catalog Identity',
        top: '11.4%',
        left: '1%',
        width: '98%',
        height: '46.2%',
        tone: 'blue',
      },
    ],
    icon: <Palette className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'trust',
    no: '03',
    label: 'Product Trust',
    phrases: 'Product information · Package sizes · Label transparency.',
    wing: 'right',
    screenshotSrc: SCREENSHOT_DAGING_SAPI,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop listing Kremesan Daging Sapi menampilkan label usia 9+ bulan dan ukuran 80g & 125g',
    highlights: [
      {
        id: 'info-icons',
        label: 'Product Info',
        top: '22.8%',
        left: '4.5%',
        width: '16.0%',
        height: '22.8%',
        tone: 'navy',
      },
      {
        id: 'age-label',
        label: '9+ bln (banner)',
        top: '23.0%',
        left: '79.5%',
        width: '17.0%',
        height: '7.4%',
        tone: 'burgundy',
      },
      {
        id: 'sizes',
        label: '80g & 125g',
        top: '48.8%',
        left: '72.0%',
        width: '26.5%',
        height: '7.6%',
        tone: 'blue',
      },
    ],
    icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'bundling',
    no: '04',
    label: 'Smart Bundling',
    phrases: 'Need-based packages · Cross-selling · AOV strategy.',
    wing: 'right',
    screenshotSrc: SCREENSHOT_BUNDLING,
    screenshotAlt:
      'Tangkapan layar aktual TikTok Shop Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi',
    highlights: [
      {
        id: 'bundle-banner',
        label: '3-Variant Bundle',
        top: '11.4%',
        left: '1%',
        width: '98%',
        height: '46.2%',
        tone: 'pink',
      },
      {
        id: 'bundle-title',
        label: 'Bundle Listing',
        top: '70.4%',
        left: '2.2%',
        width: '87.5%',
        height: '7.2%',
        tone: 'burgundy',
      },
    ],
    icon: <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

interface TitleFormulaToken {
  id: string;
  role: string;
  text: string;
  separatorAfter?: string;
  toneClass: string;
}

const TITLE_FORMULA_TOKENS: TitleFormulaToken[] = [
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

export const Slide17StorefrontLab: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [mode, setMode] = useState<OptimizationMode>('discoverability');
  const [activeTokenId, setActiveTokenId] = useState<string | null>(null);

  useEffect(() => {
    if (!isActive) return;
    setMode('discoverability');
    setActiveTokenId(null);
  }, [isActive, visitEpoch]);

  const activeStrategy = STRATEGIES.find((s) => s.id === mode) || STRATEGIES[0];
  const leftStrategies = STRATEGIES.filter((s) => s.wing === 'left');
  const rightStrategies = STRATEGIES.filter((s) => s.wing === 'right');

  const handleSelectStrategy = (e: React.MouseEvent, nextMode: OptimizationMode) => {
    e.stopPropagation();
    setMode(nextMode);
  };

  const handleStrategyKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      const next = STRATEGIES[(idx + 1) % STRATEGIES.length];
      setMode(next.id);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      const prev = STRATEGIES[(idx - 1 + STRATEGIES.length) % STRATEGIES.length];
      setMode(prev.id);
    }
  };

  return (
    <div className="sb-lab-canvas" data-interactive="true">
      {/* Editorial Exhibition Header */}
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

      {/* Editorial 3-Column Showcase: Left Strategies (01, 02) — Center Evidence Phone — Right Strategies (03, 04) */}
      <div className="sb-lab-exhibition">
        <svg
          className="sb-lab-bg-doodle is-doodle-left"
          viewBox="0 0 120 90"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M18 18 L22 30 L34 34 L22 38 L18 50 L14 38 L2 34 L14 30 Z"
            fill="#FFF7E8"
            fillOpacity="0.85"
          />
          <path
            d="M42 64 C62 56, 82 74, 108 62"
            stroke="#6B1F2B"
            strokeOpacity="0.26"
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

        {/* LEFT WING: Strategies 01 & 02 */}
        <div
          className="sb-lab-wing sb-lab-wing-left"
          role="tablist"
          aria-label="Strategi optimasi etalase kiri"
        >
          {leftStrategies.map((strategy, idx) => {
            const selected = mode === strategy.id;
            return (
              <div key={strategy.id} className={`sb-lab-note-slot is-slot-${strategy.id}`}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="sb-lab-phone-screen"
                  onClick={(e) => handleSelectStrategy(e, strategy.id)}
                  onKeyDown={(e) => handleStrategyKeyDown(e, idx)}
                  className={`sb-lab-paper-note is-paper-${strategy.id} ${selected ? 'is-selected' : ''}`}
                >
                  <span className="sb-lab-paper-tape" aria-hidden="true" />
                  <span className="sb-lab-paper-title">
                    <span className="sb-lab-paper-no">{strategy.no}</span>
                    <span className="sb-lab-paper-dash" aria-hidden="true">—</span>
                    {strategy.icon}
                    <span>{strategy.label}</span>
                  </span>
                  <span className="sb-lab-paper-hint">{strategy.phrases}</span>
                </button>

                <svg
                  className={`sb-lab-hw-arrow is-arrow-right ${selected ? 'is-drawn' : ''}`}
                  viewBox="0 0 120 52"
                  fill="none"
                  aria-hidden="true"
                >
                  {strategy.id === 'discoverability' ? (
                    <>
                      <path
                        className="sb-lab-arrow-shaft"
                        d="M6 16 C 36 8, 72 28, 110 24"
                        stroke="#6B1F2B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        className="sb-lab-arrow-head"
                        d="M99 16 L112 24 L100 32"
                        stroke="#6B1F2B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        className="sb-lab-arrow-shaft"
                        d="M6 34 C 38 42, 74 22, 110 20"
                        stroke="#052C65"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        className="sb-lab-arrow-head"
                        d="M99 13 L112 20 L101 29"
                        stroke="#052C65"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
              </div>
            );
          })}
        </div>

        {/* CENTER FOCAL POINT: Real TikTok Shop Screenshot Inside Editorial Smartphone */}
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
              <div key={activeStrategy.id} className="sb-lab-shot-stage">
                <img
                  src={activeStrategy.screenshotSrc}
                  alt={activeStrategy.screenshotAlt}
                  referrerPolicy="no-referrer"
                  className="sb-lab-shot-img"
                />

                <div className="sb-lab-highlight-layer" aria-hidden="true">
                  {activeStrategy.highlights.map((box, boxIdx) => (
                    <div
                      key={box.id}
                      className={`sb-lab-focus-box is-tone-${box.tone}`}
                      style={
                        {
                          top: box.top,
                          left: box.left,
                          width: box.width,
                          height: box.height,
                          '--delay': `${boxIdx * 90}ms`,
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
        </section>

        {/* RIGHT WING: Strategies 03 & 04 */}
        <div
          className="sb-lab-wing sb-lab-wing-right"
          role="tablist"
          aria-label="Strategi optimasi etalase kanan"
        >
          {rightStrategies.map((strategy, idx) => {
            const selected = mode === strategy.id;
            return (
              <div key={strategy.id} className={`sb-lab-note-slot is-slot-${strategy.id}`}>
                <svg
                  className={`sb-lab-hw-arrow is-arrow-left ${selected ? 'is-drawn' : ''}`}
                  viewBox="0 0 120 52"
                  fill="none"
                  aria-hidden="true"
                >
                  {strategy.id === 'trust' ? (
                    <>
                      <path
                        className="sb-lab-arrow-shaft"
                        d="M114 16 C 84 10, 46 28, 10 24"
                        stroke="#052C65"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        className="sb-lab-arrow-head"
                        d="M21 16 L8 24 L20 32"
                        stroke="#052C65"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        className="sb-lab-arrow-shaft"
                        d="M114 34 C 82 40, 46 22, 10 20"
                        stroke="#6B1F2B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        className="sb-lab-arrow-head"
                        d="M21 13 L8 20 L19 29"
                        stroke="#6B1F2B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>

                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="sb-lab-phone-screen"
                  onClick={(e) => handleSelectStrategy(e, strategy.id)}
                  onKeyDown={(e) => handleStrategyKeyDown(e, idx + leftStrategies.length)}
                  className={`sb-lab-paper-note is-paper-${strategy.id} ${selected ? 'is-selected' : ''}`}
                >
                  <span className="sb-lab-paper-tape" aria-hidden="true" />
                  <span className="sb-lab-paper-title">
                    <span className="sb-lab-paper-no">{strategy.no}</span>
                    <span className="sb-lab-paper-dash" aria-hidden="true">—</span>
                    {strategy.icon}
                    <span>{strategy.label}</span>
                  </span>
                  <span className="sb-lab-paper-hint">{strategy.phrases}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Keyword-First Actual Product Title Formula Strip (interactive on Discoverability) */}
      {mode === 'discoverability' ? (
        <section
          className="sb-lab-formula-strip is-focused"
          aria-label="Struktur judul listing aktual TikTok Shop"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sb-lab-formula-meta">
            <span className="sb-lab-formula-kicker">Rumus Judul Aktual</span>
            <span className="sb-lab-formula-pattern">
              {activeTokenId
                ? `${TITLE_FORMULA_TOKENS.find((t) => t.id === activeTokenId)?.role}: “${TITLE_FORMULA_TOKENS.find((t) => t.id === activeTokenId)?.text}”`
                : 'Kata Kunci Utama + Varian + Ukuran + Kata Kunci Pendukung + Merek'}
            </span>
          </div>

          <div className="sb-lab-formula-tokens">
            {TITLE_FORMULA_TOKENS.map((tok) => {
              const isTokActive = activeTokenId === tok.id;
              return (
                <React.Fragment key={tok.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTokenId(tok.id)}
                    onMouseLeave={() => setActiveTokenId(null)}
                    onFocus={() => setActiveTokenId(tok.id)}
                    onBlur={() => setActiveTokenId(null)}
                    onClick={() =>
                      setActiveTokenId((prev) => (prev === tok.id ? null : tok.id))
                    }
                    className={`sb-lab-formula-chip ${tok.toneClass} ${isTokActive ? 'is-active' : ''}`}
                    aria-pressed={isTokActive}
                  >
                    <span className="sb-lab-formula-word">{tok.text}</span>
                    <span className="sb-lab-formula-role">{tok.role}</span>
                  </button>
                  {tok.separatorAfter && (
                    <span className="sb-lab-formula-sep" aria-hidden="true">
                      {tok.separatorAfter}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </section>
      ) : (
        <section
          className="sb-lab-evidence-bar"
          aria-live="polite"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="sb-lab-evidence-kicker">
            {activeStrategy.no} · Bukti Terverifikasi
          </span>
          <p className="sb-lab-evidence-line">
            {mode === 'branding' &&
              'Tangkapan layar asli Kremesan Teri Nasi: konsistensi warna baby blue & soft pink mempermudah pengenalan lintas varian.'}
            {mode === 'trust' &&
              'Banner kemasan terbaru mencantumkan 9+ bln, berbeda dari metadata katalog awal 8M+ — perlu penyelarasan sebelum iklan berbayar.'}
            {mode === 'bundling' &&
              'Listing aktual TikTok Shop: Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi (3 varian: Teri Nasi, Ikan Kembung & Lele).'}
          </p>
        </section>
      )}
    </div>
  );
};
