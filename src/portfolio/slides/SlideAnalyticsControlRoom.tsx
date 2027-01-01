import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, FileImage, ShoppingCart, X } from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './analyticsControlRoom.css';

type SimEventId = 'page_view' | 'article_view' | 'view_item' | 'add_to_cart';
type ViewerKind = 'gsc' | 'ga4' | null;

interface SimButtonSpec {
  id: SimEventId;
  label: string;
  stageCaption: string;
  cursorPos: { x: string; y: string };
}

const SIM_SEQUENCE: SimButtonSpec[] = [
  {
    id: 'page_view',
    label: 'Visit Website',
    stageCaption: 'Homepage',
    cursorPos: { x: '26%', y: '78%' },
  },
  {
    id: 'article_view',
    label: 'Read Article',
    stageCaption: 'Artikel',
    cursorPos: { x: '62%', y: '62%' },
  },
  {
    id: 'view_item',
    label: 'View Product',
    stageCaption: 'Produk',
    cursorPos: { x: '62%', y: '78%' },
  },
  {
    id: 'add_to_cart',
    label: 'Add to Cart',
    stageCaption: 'Keranjang',
    cursorPos: { x: '78%', y: '80%' },
  },
];

// Honest GSC measurement scopes (no unverified performance or indexing statuses)
const GSC_ROWS = [
  { label: 'Search Impressions', value: 'Monitored' },
  { label: 'Organic Clicks', value: 'Monitored' },
  { label: 'Search Performance', value: 'In GSC' },
  { label: 'Indexing & Sitemap', value: 'sitemap.xml' },
] as const;

// Approved control-room illustration used directly as the 16:9 background asset
const CONTROL_ROOM_BG = '/assets/aistudio/control-room_8909512f.webp';

// Optional GitHub-replaceable real evidence screenshots
const ANALYTICS_EVIDENCE = {
  websitePreview: '/images/analytics/website-preview.webp',
  gscOverview: '/images/analytics/gsc-overview.webp',
  gscSitemap: '/images/analytics/gsc-sitemap.webp',
  ga4Realtime: '/images/analytics/ga4-realtime.webp',
  ga4DataStream: '/images/analytics/ga4-datastream.webp',
} as const;

const REAL_PRODUCTION_URL = 'https://sobatbunda.vercel.app/';
const REAL_GA4_ID = 'G-P7TGZFDK1L';

// Exact star coordinates inside the panoramic space window
const STAR_TWINKLES = [
  { x: 43.87, y: 7.21, size: 2.2, dur: 3.4, delay: -0.4 },
  { x: 57.51, y: 14.06, size: 2.1, dur: 4.1, delay: -1.7 },
  { x: 81.07, y: 17.06, size: 1.9, dur: 3.7, delay: -2.2 },
  { x: 48.29, y: 16.26, size: 1.5, dur: 4.5, delay: -0.9 },
  { x: 69.79, y: 10.52, size: 1.3, dur: 3.2, delay: -1.3 },
  { x: 41.37, y: 16.84, size: 1.4, dur: 4.0, delay: -2.8 },
  { x: 85.37, y: 10.95, size: 1.3, dur: 3.6, delay: -0.2 },
  { x: 62.76, y: 10.14, size: 1.2, dur: 4.4, delay: -1.9 },
  { x: 64.75, y: 14.26, size: 1.1, dur: 3.5, delay: -2.5 },
  { x: 46.25, y: 9.3, size: 1.1, dur: 4.2, delay: -0.7 },
  { x: 20.78, y: 9.25, size: 1.1, dur: 3.9, delay: -1.5 },
  { x: 50.3, y: 10.7, size: 1.0, dur: 4.6, delay: -3.0 },
  { x: 39.13, y: 10.63, size: 1.0, dur: 3.3, delay: -1.1 },
  { x: 34.81, y: 6.56, size: 1.0, dur: 4.3, delay: -2.1 },
] as const;

// Exact warm indicator lights & dome lamps
const INDICATOR_GLOWS = [
  { x: 30.65, y: 60.19, size: 6.6, dome: true, dur: 4.8, delay: -0.3 },
  { x: 69.41, y: 60.24, size: 6.6, dome: true, dur: 5.1, delay: -2.4 },
  { x: 35.99, y: 63.7, size: 2.0, dome: false, dur: 2.8, delay: -0.2 },
  { x: 37.86, y: 63.71, size: 2.0, dome: false, dur: 3.3, delay: -1.1 },
  { x: 39.72, y: 63.73, size: 2.0, dome: false, dur: 2.5, delay: -1.9 },
  { x: 74.08, y: 63.91, size: 2.0, dome: false, dur: 3.0, delay: -0.7 },
  { x: 75.98, y: 63.96, size: 2.0, dome: false, dur: 2.6, delay: -1.5 },
  { x: 77.92, y: 64.28, size: 2.0, dome: false, dur: 3.4, delay: -2.2 },
  { x: 8.87, y: 90.48, size: 2.4, dome: false, dur: 2.4, delay: -0.4 },
  { x: 10.86, y: 90.19, size: 2.4, dome: false, dur: 3.1, delay: -1.3 },
  { x: 12.88, y: 89.94, size: 2.4, dome: false, dur: 2.7, delay: -2.1 },
  { x: 87.12, y: 89.96, size: 2.4, dome: false, dur: 2.9, delay: -0.8 },
  { x: 89.12, y: 90.23, size: 2.4, dome: false, dur: 2.3, delay: -1.6 },
  { x: 91.12, y: 90.51, size: 2.4, dome: false, dur: 3.2, delay: -2.5 },
] as const;

/**
 * Safely probes an optional image path using an actual <img> decode check.
 * Prevents broken images AND ignores SPA HTML fallbacks returned by Vite dev server.
 */
const OptionalEvidenceImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}> = ({ src, alt, className, fallback }) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'missing'>('loading');

  useEffect(() => {
    setStatus('loading');
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => {
      setStatus(probe.naturalWidth > 0 ? 'loaded' : 'missing');
    };
    probe.onerror = () => setStatus('missing');
    probe.src = src;
    return () => {
      probe.onload = null;
      probe.onerror = null;
    };
  }, [src]);

  if (status === 'loaded') {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={className}
      />
    );
  }

  return <>{fallback}</>;
};

const GscLogoMark: React.FC = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <rect x="4" y="15" width="5" height="9" rx="2" fill="#4285F4" />
    <rect x="11.5" y="10" width="5" height="14" rx="2" fill="#34A853" />
    <rect x="19" y="5" width="5" height="19" rx="2" fill="#791F30" />
    <circle cx="6.5" cy="11" r="2.2" fill="#FCC4C4" />
  </svg>
);

const Ga4LogoMark: React.FC = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <rect x="4" y="17" width="5" height="7" rx="2.5" fill="#FCC4C4" />
    <rect x="11.5" y="11" width="5" height="13" rx="2.5" fill="#F9AB00" />
    <rect x="19" y="4" width="5" height="20" rx="2.5" fill="#E37400" />
  </svg>
);

export const SlideAnalyticsControlRoom: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [activeEvent, setActiveEvent] = useSyncedState<SimEventId>('activeEvent', 'page_view');
  const [pulseKey, setPulseKey] = useSyncedState<number>('pulseKey', 0);
  const [isPulsing, setIsPulsing] = useState<boolean>(false);
  const [viewer, setViewer] = useSyncedState<ViewerKind>('viewer', null);
  const [gscTab, setGscTab] = useSyncedState<'overview' | 'sitemap'>('gscTab', 'overview');
  const [ga4Tab, setGa4Tab] = useSyncedState<'realtime' | 'datastream'>('ga4Tab', 'realtime');
  const [autoPausedUntil, setAutoPausedUntil] = useState<number>(0);

  const pulseTimerRef = useRef<number | null>(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const firePulse = useCallback((targetEvent: SimEventId, isManual: boolean) => {
    setActiveEvent(targetEvent);
    setPulseKey((n) => n + 1);
    if (isManual) {
      setAutoPausedUntil(Date.now() + 9000);
    }

    setIsPulsing(true);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setIsPulsing(false);
      pulseTimerRef.current = null;
    }, 900);
  }, []);

  // Subtle autonomous website walkthrough when slide is active & no modal open
  useEffect(() => {
    if (!isActive || viewer || reducedMotion) return;
    const id = window.setInterval(() => {
      if (Date.now() < autoPausedUntil) return;
      setActiveEvent((prev) => {
        const idx = SIM_SEQUENCE.findIndex((s) => s.id === prev);
        const nextSpec = SIM_SEQUENCE[(idx + 1) % SIM_SEQUENCE.length];
        setPulseKey((n) => n + 1);
        setIsPulsing(true);
        if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = window.setTimeout(() => setIsPulsing(false), 850);
        return nextSpec.id;
      });
    }, 4200);
    return () => window.clearInterval(id);
  }, [isActive, viewer, autoPausedUntil, reducedMotion]);

  // Close modal & cleanup timers when leaving slide
  useEffect(() => {
    if (!isActive) {
      setViewer(null);
      setIsPulsing(false);
    }
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
    };
  }, [isActive]);

  // Capture-phase Escape closes evidence modal without affecting deck navigation
  useEffect(() => {
    if (!viewer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setViewer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [viewer]);

  const currentSpec = SIM_SEQUENCE.find((s) => s.id === activeEvent) || SIM_SEQUENCE[0];
  const featuredProduct = KEYNOTE_ASSETS.featuredProducts[0];

  return (
    <div className={`sb-acr-shell ${isActive ? 'is-running' : ''}`}>
      {/* Slide Title Block */}
      <header className="sb-acr-header">
        <p className="sb-acr-eyebrow">Google Ads &amp; Analytics · Measurement Infrastructure</p>
        <h2 className="sb-acr-title">
          Houston, We Have <span className="sb-acr-title-accent">Data.</span>
        </h2>
        <p className="sb-acr-subtitle">
          Turning search visibility and website interactions into measurable insights.
        </p>
      </header>

      {/* Locked 16:9 Stage Using the Approved Control-Room Illustration */}
      <div className="sb-acr-stage-wrap">
        <div className={`sb-acr-stage ${isActive ? 'is-running' : ''}`}>
          <img
            src={CONTROL_ROOM_BG}
            alt="SobatBunda Analytics Control Room"
            className="sb-acr-bg-img"
            referrerPolicy="no-referrer"
          />

          {/* Ambient Twinkling Stars & Indicator Glows */}
          <div className="sb-acr-ambient-layer" aria-hidden="true">
            {STAR_TWINKLES.map((s, idx) => (
              <span
                key={`star-${idx}`}
                className="sb-acr-star-glow"
                style={
                  {
                    left: `${s.x}%`,
                    top: `${s.y}%`,
                    width: `${s.size}%`,
                    aspectRatio: '1 / 1',
                    '--dur': `${s.dur}s`,
                    '--delay': `${s.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}

            {INDICATOR_GLOWS.map((l, idx) => (
              <span
                key={`lamp-${idx}`}
                className={`sb-acr-lamp-glow ${l.dome ? 'is-dome' : ''}`}
                style={
                  {
                    left: `${l.x}%`,
                    top: `${l.y}%`,
                    width: `${l.size}%`,
                    aspectRatio: '1 / 1',
                    '--dur': `${l.dur}s`,
                    '--delay': `${l.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Monitor Screen Spill Glow */}
          <div className="sb-acr-screen-spill is-left" aria-hidden="true" />
          <div
            className={`sb-acr-screen-spill is-center ${isPulsing ? 'is-active' : ''}`}
            aria-hidden="true"
          />
          <div
            className={`sb-acr-screen-spill is-right ${isPulsing ? 'is-active' : ''}`}
            aria-hidden="true"
          />

          {/* Subtle Data Pulse Between Center & Right Monitors */}
          <div
            key={`pulse-${pulseKey}`}
            className={`sb-acr-data-bridge ${isPulsing ? 'is-firing' : ''}`}
            aria-hidden="true"
          >
            <span className="sb-acr-data-orb" />
          </div>

          {/* LEFT MONITOR: Google Search Console */}
          <button
            type="button"
            data-interactive="true"
            className="sb-acr-screen-slot is-left"
            onClick={(e) => {
              e.stopPropagation();
              setViewer('gsc');
            }}
            aria-label="Buka bukti Google Search Console SobatBunda"
          >
            <span className="sb-acr-scanline" aria-hidden="true" />
            <div className="sb-acr-mon">
              <div className="sb-acr-mon-head">
                <span className="sb-acr-mon-logo">
                  <GscLogoMark />
                </span>
                <div className="sb-acr-mon-identity">
                  <div className="sb-acr-mon-title">Search Console</div>
                  <div className="sb-acr-mon-sub">sobatbunda.vercel.app</div>
                </div>
                <span className="sb-acr-status-pill">
                  <span className="sb-acr-status-dot" aria-hidden="true" />
                  Connected
                </span>
              </div>

              <div className="sb-acr-mon-body">
                <div className="sb-acr-gsc-grid">
                  {GSC_ROWS.map((item) => (
                    <div key={item.label} className="sb-acr-row">
                      <span className="sb-acr-row-label">{item.label}</span>
                      <span className="sb-acr-row-val">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sb-acr-mon-foot">
                <span className="sb-acr-foot-meta">Meta tag verified</span>
                <span className="sb-acr-foot-cta">Lihat Bukti</span>
              </div>
            </div>
          </button>

          {/* CENTER MONITOR: SobatBunda Website Miniature Browser */}
          <a
            href={REAL_PRODUCTION_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-interactive="true"
            className="sb-acr-screen-slot is-center"
            onClick={(e) => e.stopPropagation()}
            aria-label="Buka website produksi SobatBunda di tab baru"
          >
            <div className="sb-acr-browser">
              <div className="sb-acr-browser-bar">
                <span className="sb-acr-browser-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="sb-acr-browser-url">sobatbunda.vercel.app</span>
                <span className="sb-acr-browser-step">
                  {currentSpec.stageCaption}
                  <ExternalLink aria-hidden="true" />
                </span>
              </div>

              <div className="sb-acr-site-viewport">
                <OptionalEvidenceImage
                  src={ANALYTICS_EVIDENCE.websitePreview}
                  alt="Pratinjau website SobatBunda"
                  className="sb-acr-site-img-bg"
                  fallback={
                    <>
                      <div className="sb-acr-site-nav">
                        <span className="sb-acr-site-brand">SobatBunda</span>
                        <span
                          className={`sb-acr-site-cart ${
                            activeEvent === 'add_to_cart' ? 'has-item' : ''
                          }`}
                        >
                          <ShoppingCart aria-hidden="true" />
                          <span className="portfolio-tabular">
                            {activeEvent === 'add_to_cart' ? '1' : '0'}
                          </span>
                        </span>
                      </div>

                      {activeEvent === 'page_view' && (
                        <div key="pv" className="sb-acr-site-scene">
                          <div className="sb-acr-site-copy">
                            <span className="sb-acr-site-kicker">MPASI Praktis · 6 Bulan+</span>
                            <h4 className="sb-acr-site-h is-brand">Teman Makan Si Kecil</h4>
                            <p className="sb-acr-site-p">
                              Kremesan &amp; Abon protein hewani siap tabur.
                            </p>
                            <span className="sb-acr-site-cta">Lihat Katalog</span>
                          </div>
                          <img
                            src={KEYNOTE_ASSETS.heroBundaBayi}
                            alt="Hero SobatBunda"
                            referrerPolicy="no-referrer"
                            className="sb-acr-site-thumb"
                          />
                        </div>
                      )}

                      {activeEvent === 'article_view' && (
                        <div key="av" className="sb-acr-site-scene is-media-left">
                          <img
                            src={KEYNOTE_ASSETS.editorialKitchen}
                            alt="Artikel edukasi MPASI SobatBunda"
                            referrerPolicy="no-referrer"
                            className="sb-acr-site-thumb"
                          />
                          <div className="sb-acr-site-copy">
                            <span className="sb-acr-site-kicker">Edukasi MPASI · /artikel</span>
                            <h4 className="sb-acr-site-h">
                              Panduan Tekstur &amp; Protein Hewani Harian
                            </h4>
                            <p className="sb-acr-site-p">
                              Tips bertahap untuk makan si kecil yang lahap.
                            </p>
                            <span className="sb-acr-site-cta">Baca Artikel</span>
                          </div>
                        </div>
                      )}

                      {activeEvent === 'view_item' && (
                        <div key="vi" className="sb-acr-site-scene is-media-left">
                          <img
                            src={featuredProduct.image}
                            alt={featuredProduct.title}
                            referrerPolicy="no-referrer"
                            className="sb-acr-site-thumb"
                          />
                          <div className="sb-acr-site-copy">
                            <span className="sb-acr-site-kicker">{featuredProduct.tag}</span>
                            <h4 className="sb-acr-site-h">{featuredProduct.title}</h4>
                            <div className="sb-acr-site-price portfolio-tabular">
                              {featuredProduct.priceText} · {featuredProduct.weight}
                            </div>
                            <span className="sb-acr-site-cta">+ Keranjang</span>
                          </div>
                        </div>
                      )}

                      {activeEvent === 'add_to_cart' && (
                        <div key="atc" className="sb-acr-site-scene is-cart">
                          <div className="sb-acr-cart-card">
                            <div className="sb-acr-cart-top">
                              <img
                                src={featuredProduct.image}
                                alt={featuredProduct.title}
                                referrerPolicy="no-referrer"
                                className="sb-acr-cart-thumb"
                              />
                              <div className="sb-acr-cart-info">
                                <span className="sb-acr-site-kicker">Simulasi Keranjang</span>
                                <h4 className="sb-acr-site-h">
                                  {featuredProduct.title} ({featuredProduct.weight})
                                </h4>
                                <div className="sb-acr-site-price portfolio-tabular">
                                  1 × {featuredProduct.priceText}
                                </div>
                              </div>
                            </div>
                            <span className="sb-acr-site-cta is-full">
                              Lanjut via WhatsApp / TikTok Shop
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  }
                />

                {/* Animated Miniature Cursor */}
                <div
                  className="sb-acr-cursor"
                  aria-hidden="true"
                  style={{
                    transform: `translate(${currentSpec.cursorPos.x}, ${currentSpec.cursorPos.y})`,
                  }}
                >
                  <span className="sb-acr-cursor-ring" />
                  <svg viewBox="0 0 20 24">
                    <path
                      d="M2 2 L17 12 L10 13.2 L12.8 20 L9.8 21.2 L7 14.4 L2 18.5 Z"
                      fill="#FCF7E8"
                      stroke="#092B58"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </a>

          {/* RIGHT MONITOR: Google Analytics 4 */}
          <button
            type="button"
            data-interactive="true"
            className="sb-acr-screen-slot is-right"
            onClick={(e) => {
              e.stopPropagation();
              setViewer('ga4');
            }}
            aria-label="Buka bukti Google Analytics 4 SobatBunda"
          >
            <span className="sb-acr-scanline" aria-hidden="true" />
            <div className="sb-acr-mon">
              <div className="sb-acr-mon-head">
                <span className="sb-acr-mon-logo">
                  <Ga4LogoMark />
                </span>
                <div className="sb-acr-mon-identity">
                  <div className="sb-acr-mon-title">Analytics 4</div>
                  <div className="sb-acr-mon-sub">SobatBunda — Website</div>
                </div>
              </div>

              <div className="sb-acr-mon-body">
                <div className="sb-acr-ga4-body">
                  {/* Dedicated Connection Row (never overlaps first event row) */}
                  <div className="sb-acr-ga4-conn">
                    <span className="sb-acr-ga4-id">{REAL_GA4_ID}</span>
                    <span className="sb-acr-status-pill">
                      <span className="sb-acr-status-dot" aria-hidden="true" />
                      Connected
                    </span>
                  </div>

                  {/* Four Implemented Events */}
                  <div className="sb-acr-ga4-events">
                    {SIM_SEQUENCE.map((ev) => {
                      const isLit = activeEvent === ev.id;
                      return (
                        <div
                          key={ev.id}
                          className={`sb-acr-row ${isLit ? 'is-lit' : ''}`}
                        >
                          <span className="sb-acr-row-label is-mono">{ev.id}</span>
                          <span className="sb-acr-row-val">
                            {isLit ? 'Simulated' : 'Implemented'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="sb-acr-mon-foot">
                <span className="sb-acr-foot-meta">Event Simulation</span>
                <span className="sb-acr-foot-cta">Lihat Bukti</span>
              </div>
            </div>
          </button>

          {/* FOUR PHYSICAL CONSOLE BUTTONS (Centered Clean Labels Only) */}
          {SIM_SEQUENCE.map((btn, idx) => {
            const isBtnActive = activeEvent === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                data-interactive="true"
                className={`sb-acr-phys-btn is-${idx} ${isBtnActive ? 'is-active' : ''}`}
                aria-pressed={isBtnActive}
                onClick={(e) => {
                  e.stopPropagation();
                  firePulse(btn.id, true);
                }}
              >
                <span className="sb-acr-phys-btn-label">{btn.label}</span>
              </button>
            );
          })}

          {/* Single Concise Event Simulation Disclaimer */}
          <div className="sb-acr-panel-legend" aria-hidden="true">
            Event Simulation · Tidak dikirim ke GA4 produksi.
          </div>
        </div>
      </div>

      {/* Evidence Viewer Modal (Google Search Console) */}
      {viewer === 'gsc' && (
        <div
          className="sb-modal-backdrop pf-no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Bukti Google Search Console SobatBunda"
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            setViewer(null);
          }}
        >
          <div className="sb-acr-viewer-card" onClick={(e) => e.stopPropagation()}>
            <div className="sb-acr-viewer-head">
              <div>
                <p className="sb-acr-viewer-kicker">Google Search Console · Connected</p>
                <h3>Bukti Visibilitas Pencarian Organik</h3>
                <p className="sb-acr-viewer-desc">
                  Memantau bagaimana SobatBunda ditemukan melalui Google Search.
                </p>
              </div>
              <button
                type="button"
                className="sb-modal-close"
                aria-label="Tutup viewer Google Search Console"
                onClick={() => setViewer(null)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="sb-acr-viewer-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={gscTab === 'overview'}
                className={`sb-acr-viewer-tab ${gscTab === 'overview' ? 'is-active' : ''}`}
                onClick={() => setGscTab('overview')}
              >
                Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={gscTab === 'sitemap'}
                className={`sb-acr-viewer-tab ${gscTab === 'sitemap' ? 'is-active' : ''}`}
                onClick={() => setGscTab('sitemap')}
              >
                Sitemap &amp; Indexing
              </button>
            </div>

            <div className="sb-acr-viewer-body pf-scroll-subtle">
              <div className="sb-acr-evidence-frame">
                <OptionalEvidenceImage
                  src={gscTab === 'overview' ? ANALYTICS_EVIDENCE.gscOverview : ANALYTICS_EVIDENCE.gscSitemap}
                  alt={
                    gscTab === 'overview'
                      ? 'Screenshot Google Search Console Overview SobatBunda'
                      : 'Screenshot Google Search Console Sitemap SobatBunda'
                  }
                  fallback={
                    <div className="sb-acr-evidence-fallback">
                      <FileImage className="w-8 h-8" color="#791F30" aria-hidden="true" />
                      <strong>Screenshot bukti belum diunggah ke repositori</strong>
                      <span style={{ fontSize: '12.5px', maxWidth: '52ch', color: 'rgba(9,43,88,0.78)' }}>
                        Tambahkan tangkapan layar asli Google Search Console ke path berikut agar
                        otomatis tampil di sini tanpa angka rekayasa:
                      </span>
                      <code>
                        public
                        {gscTab === 'overview'
                          ? ANALYTICS_EVIDENCE.gscOverview
                          : ANALYTICS_EVIDENCE.gscSitemap}
                      </code>
                    </div>
                  }
                />
              </div>

              <dl className="sb-acr-meta-grid">
                <div className="sb-acr-meta-cell">
                  <dt>Properti</dt>
                  <dd>sobatbunda.vercel.app</dd>
                </div>
                <div className="sb-acr-meta-cell">
                  <dt>Verifikasi</dt>
                  <dd>Meta tag terpasang di index.html</dd>
                </div>
                <div className="sb-acr-meta-cell">
                  <dt>Fokus Pengukuran</dt>
                  <dd>Impressions, clicks, sitemap &amp; indexing</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* Evidence Viewer Modal (Google Analytics 4) */}
      {viewer === 'ga4' && (
        <div
          className="sb-modal-backdrop pf-no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Bukti Google Analytics 4 SobatBunda"
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            setViewer(null);
          }}
        >
          <div className="sb-acr-viewer-card" onClick={(e) => e.stopPropagation()}>
            <div className="sb-acr-viewer-head">
              <div>
                <p className="sb-acr-viewer-kicker">
                  Google Analytics 4 · <span className="sb-acr-mono">{REAL_GA4_ID}</span>
                </p>
                <h3>Bukti Pengukuran Interaksi Website</h3>
                <p className="sb-acr-viewer-desc">
                  Memahami bagaimana pengunjung berinteraksi dengan website, artikel, produk, dan
                  jalur pembelian SobatBunda.
                </p>
              </div>
              <button
                type="button"
                className="sb-modal-close"
                aria-label="Tutup viewer Google Analytics 4"
                onClick={() => setViewer(null)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="sb-acr-viewer-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={ga4Tab === 'realtime'}
                className={`sb-acr-viewer-tab ${ga4Tab === 'realtime' ? 'is-active' : ''}`}
                onClick={() => setGa4Tab('realtime')}
              >
                Realtime Report
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ga4Tab === 'datastream'}
                className={`sb-acr-viewer-tab ${ga4Tab === 'datastream' ? 'is-active' : ''}`}
                onClick={() => setGa4Tab('datastream')}
              >
                Data Stream
              </button>
            </div>

            <div className="sb-acr-viewer-body pf-scroll-subtle">
              <div className="sb-acr-evidence-frame">
                <OptionalEvidenceImage
                  src={ga4Tab === 'realtime' ? ANALYTICS_EVIDENCE.ga4Realtime : ANALYTICS_EVIDENCE.ga4DataStream}
                  alt={
                    ga4Tab === 'realtime'
                      ? 'Screenshot GA4 Realtime Report SobatBunda'
                      : 'Screenshot GA4 Data Stream SobatBunda'
                  }
                  fallback={
                    <div className="sb-acr-evidence-fallback">
                      <FileImage className="w-8 h-8" color="#791F30" aria-hidden="true" />
                      <strong>Screenshot bukti GA4 belum diunggah ke repositori</strong>
                      <span style={{ fontSize: '12.5px', maxWidth: '52ch', color: 'rgba(9,43,88,0.78)' }}>
                        Tambahkan tangkapan layar asli laporan GA4 ke path berikut. Integrasi GA4
                        produksi tetap opt-in dan mengecualikan halaman /portfolio.
                      </span>
                      <code>
                        public
                        {ga4Tab === 'realtime'
                          ? ANALYTICS_EVIDENCE.ga4Realtime
                          : ANALYTICS_EVIDENCE.ga4DataStream}
                      </code>
                    </div>
                  }
                />
              </div>

              <dl className="sb-acr-meta-grid">
                <div className="sb-acr-meta-cell">
                  <dt>Properti &amp; ID</dt>
                  <dd>
                    SobatBunda — Website · <span className="sb-acr-mono">{REAL_GA4_ID}</span>
                  </dd>
                </div>
                <div className="sb-acr-meta-cell">
                  <dt>Event Terimplementasi</dt>
                  <dd className="sb-acr-mono">page_view, article_view, view_item, add_to_cart</dd>
                </div>
                <div className="sb-acr-meta-cell">
                  <dt>Privasi &amp; Ruang Lingkup</dt>
                  <dd>Consent opt-in · /portfolio dikecualikan</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
