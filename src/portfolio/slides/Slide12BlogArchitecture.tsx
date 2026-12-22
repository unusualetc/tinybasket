import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Home,
  Laptop,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { getVerifiedArticlePortfolio } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

type RhythmStepId = 'notion' | 'curation' | 'publish';

interface RhythmStepItem {
  id: RhythmStepId;
  no: string;
  title: string;
  shortTag: string;
  summary: string;
  accent: 'blue' | 'pink';
}

const DAILY_RHYTHM_STEPS: RhythmStepItem[] = [
  {
    id: 'notion',
    no: '01',
    title: 'Draf Notion & Rujukan',
    shortTag: 'Riset Kata Kunci',
    summary:
      'Tim menyiapkan antrean topik MPASI bersama rujukan resmi IDAI dan WHO sebelum masuk ke meja sunting.',
    accent: 'blue',
  },
  {
    id: 'curation',
    no: '02',
    title: 'Sunting Hangat & Cek Aman',
    shortTag: 'Suara Bunda · EYD',
    summary:
      'Bahasa dirapikan agar akrab disapa "Bunda", lalu melewati saringan keamanan usia bayi dan tautan katalog.',
    accent: 'pink',
  },
  {
    id: 'publish',
    no: '03',
    title: 'Tayang Pagi 08.00 WIB',
    shortTag: 'Terjadwal di /artikel',
    summary:
      'Satu artikel terbit otomatis tiap pagi di alamat /artikel dengan ringkasan jelas dan saran varian terkait.',
    accent: 'blue',
  },
];

type PillarId = 'nutrisi' | 'resep' | 'tips' | 'parenting';

const CONTENT_PILLARS: Array<{
  id: PillarId;
  name: string;
  focus: string;
  tone: 'blue' | 'pink';
  tilt: string;
}> = [
  { id: 'nutrisi', name: 'Nutrisi Bayi', focus: 'Zat besi, DHA, protein & lemak', tone: 'blue', tilt: '-1.1deg' },
  { id: 'resep', name: 'Resep MPASI', focus: 'Menu 6M+ hingga tekstur 8M+', tone: 'pink', tilt: '1deg' },
  { id: 'tips', name: 'Tips Bunda', focus: 'Feeding rules & atasi GTM', tone: 'pink', tilt: '-0.8deg' },
  { id: 'parenting', name: 'Parenting', focus: 'Rutinitas makan tanpa drama', tone: 'blue', tilt: '1.1deg' },
];

const PRIMARY_KEYWORDS: Array<{
  label: string;
  pillar: PillarId;
  tone: 'blue' | 'pink' | 'cream';
  tilt: string;
}> = [
  { label: 'Menu MPASI 6 bulan', pillar: 'resep', tone: 'blue', tilt: '-1.6deg' },
  { label: 'MPASI penambah berat badan bayi', pillar: 'resep', tone: 'pink', tilt: '1.1deg' },
  { label: 'Tekstur MPASI 8 bulan', pillar: 'tips', tone: 'cream', tilt: '-1deg' },
  { label: 'Jadwal makan MPASI bayi', pillar: 'tips', tone: 'blue', tilt: '1.4deg' },
  { label: 'GTM bayi', pillar: 'parenting', tone: 'pink', tilt: '-1.4deg' },
  { label: 'Zat besi untuk bayi', pillar: 'nutrisi', tone: 'cream', tilt: '1deg' },
  { label: 'DHA untuk bayi', pillar: 'nutrisi', tone: 'blue', tilt: '-1.2deg' },
  { label: 'Protein hewani untuk bayi', pillar: 'nutrisi', tone: 'pink', tilt: '1.3deg' },
];

const RhythmStepMark: React.FC<{ id: RhythmStepId }> = ({ id }) => {
  switch (id) {
    case 'notion':
      return (
        <svg viewBox="0 0 28 24" className="sb-ba-logo-svg" aria-hidden="true">
          <rect
            x="4"
            y="3"
            width="18"
            height="18"
            rx="4"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="1.7"
          />
          <line x1="8" y1="9" x2="18" y2="9" stroke="#6B1F2B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="8" y1="13" x2="16" y2="13" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="8" y1="17" x2="14" y2="17" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'curation':
      return (
        <svg viewBox="0 0 28 24" className="sb-ba-logo-svg" aria-hidden="true">
          <path
            d="M14 2.5 C14.9 8.1, 17.2 10.4, 23 11.5 C17.2 12.6, 14.9 14.9, 14 20.5 C13.1 14.9, 10.8 12.6, 5 11.5 C10.8 10.4, 13.1 8.1, 14 2.5 Z"
            fill="#6B1F2B"
          />
          <circle cx="22.5" cy="5.5" r="2" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1" />
        </svg>
      );
    case 'publish':
      return (
        <svg viewBox="0 0 28 24" className="sb-ba-logo-svg" aria-hidden="true">
          <circle cx="14" cy="12" r="8" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.7" />
          <path
            d="M14 7.5 V12 L17.4 14"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

const PillarDoodleSvg: React.FC<{ id: PillarId }> = ({ id }) => {
  switch (id) {
    case 'nutrisi':
      return (
        <svg viewBox="0 0 32 32" className="sb-ba-pillar-svg" aria-hidden="true">
          <path
            d="M10 22 C10 13, 17 7, 25 7 C25 15, 19 22, 10 22 Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M7 25 L19 13" stroke="#6B1F2B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'resep':
      return (
        <svg viewBox="0 0 32 32" className="sb-ba-pillar-svg" aria-hidden="true">
          <path
            d="M6 15 H26 C26 22, 22 25, 16 25 C10 25, 6 22, 6 15 Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 10 C12 7.5, 14 7.5, 14 5" fill="none" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18 10 C18 7.5, 20 7.5, 20 5" fill="none" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'tips':
      return (
        <svg viewBox="0 0 32 32" className="sb-ba-pillar-svg" aria-hidden="true">
          <rect
            x="6"
            y="6"
            width="20"
            height="20"
            rx="4"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="1.8"
          />
          <path
            d="M11 16 L14.5 19.5 L21.5 12"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'parenting':
      return (
        <svg viewBox="0 0 32 32" className="sb-ba-pillar-svg" aria-hidden="true">
          <path
            d="M16 25 C9 20, 6 15.5, 6 11.5 C6 8.5, 8.4 6.5, 11.2 6.5 C13.3 6.5, 15 7.7, 16 9.5 C17 7.7, 18.7 6.5, 20.8 6.5 C23.6 6.5, 26 8.5, 26 11.5 C26 15.5, 23 20, 16 25 Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const Slide12BlogArchitecture: React.FC<SlideRenderProps> = ({
  isActive,
  liveArticles,
}) => {
  const [activeStepId, setActiveStepId] = useState<RhythmStepId>('notion');
  const [activePillarId, setActivePillarId] = useState<PillarId | null>(null);
  const [iframeRevision, setIframeRevision] = useState<number>(0);
  const [iframeStatus, setIframeStatus] = useState<'loading' | 'loaded' | 'fallback'>('loading');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const loadedRevisionRef = useRef<number | null>(null);

  const verifiedArticles = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles),
    [liveArticles]
  );
  const previewArticles = useMemo(() => verifiedArticles.slice(0, 4), [verifiedArticles]);

  const activeStep =
    DAILY_RHYTHM_STEPS.find((g) => g.id === activeStepId) || DAILY_RHYTHM_STEPS[0];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setIframeStatus('fallback');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isActive) return;
    if (!isOnline) {
      setIframeStatus('fallback');
      return;
    }
    if (loadedRevisionRef.current === iframeRevision) {
      setIframeStatus('loaded');
      return;
    }
    try {
      const doc = iframeRef.current?.contentDocument;
      if (
        doc?.readyState === 'complete' &&
        doc.location?.pathname?.startsWith('/artikel')
      ) {
        loadedRevisionRef.current = iframeRevision;
        setIframeStatus('loaded');
        return;
      }
    } catch {
      // Cross-frame inspection unavailable; rely on onLoad handler
    }
    setIframeStatus('loading');
    const currentRev = iframeRevision;
    const timer = window.setTimeout(() => {
      if (loadedRevisionRef.current !== currentRev) {
        setIframeStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
      }
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [isActive, iframeRevision, isOnline]);

  const handleResetToBlogHome = (e: React.MouseEvent) => {
    e.stopPropagation();
    loadedRevisionRef.current = null;
    setIframeRevision((r) => r + 1);
    setIframeStatus(isOnline ? 'loading' : 'fallback');
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="sb-ba-canvas" data-interactive="true">
      {/* Expressive Editorial Masthead */}
      <header className="sb-ba-head">
        <div className="sb-ba-head-left">
          <div className="sb-ba-eyebrow">THE CONTENT ECOSYSTEM · JOURNAL /ARTIKEL</div>
          <h2 className="sb-ba-title">
            <span className="maskword">
              <span>
                Our Blog Home{' '}
                <span className="sb-ba-title-accent">at /artikel</span>
              </span>
            </span>
          </h2>
        </div>

        <div className="sb-ba-head-right">
          <div className="sb-ba-route-meta">
            <span>Edukasi sebelum promosi</span>
            <span aria-hidden="true">·</span>
            <strong>{verifiedArticles.length} Artikel Terbit</strong>
          </div>
          <a
            href="/artikel"
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopBubble}
            className="sb-ba-open-btn"
          >
            <span>Buka Halaman Blog</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Cohesive Asymmetric Two-Column Exhibition */}
      <div className="sb-ba-grid">
        {/* LEFT COLUMN: Cheerful 3-Band Publishing Storyboard */}
        <section
          className="sb-ba-left"
          aria-label="Alur penerbitan harian, empat pilar bacaan, dan topik prioritas blog"
        >
          {/* 1. Interactive 3-Step Daily Publishing Rhythm */}
          <div className="sb-ba-arch-band">
            <div className="sb-ba-section-bar">
              <span className="sb-ba-section-kicker">
                01. Ritme Penerbitan Harian
              </span>
              <span className="sb-ba-section-anchor">Klik tahap untuk rincian</span>
            </div>

            <div className="sb-ba-rhythm-diagram">
              <svg
                className="sb-ba-rhythm-svg"
                viewBox="0 0 600 90"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  className="sb-ba-circuit-line"
                  d="M95 45 C180 18, 220 72, 300 45 C380 18, 420 72, 505 45"
                  stroke="#052C65"
                  strokeOpacity="0.24"
                  strokeWidth="2.2"
                  strokeDasharray="6 5"
                  fill="none"
                />
              </svg>

              <div
                className="sb-ba-rhythm-grid"
                role="tablist"
                aria-label="Tiga langkah harian blog SobatBunda"
              >
                {DAILY_RHYTHM_STEPS.map((step, idx) => {
                  const selected = step.id === activeStepId;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveStepId(step.id);
                      }}
                      style={{ '--idx': idx } as React.CSSProperties}
                      className={`sb-ba-stack-node is-accent-${step.accent} ${
                        selected ? 'is-selected' : ''
                      }`}
                    >
                      <div className="sb-ba-stack-node-top">
                        <RhythmStepMark id={step.id} />
                        <span className="sb-ba-stack-no">{step.no}</span>
                      </div>
                      <span className="sb-ba-stack-fn">{step.shortTag}</span>
                      <strong className="sb-ba-stack-names">{step.title}</strong>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Presenter Takeaway Slip */}
            <div key={activeStep.id} className="sb-ba-stack-readout">
              <div className="sb-ba-readout-body">
                <div className="sb-ba-readout-head">
                  <span className="sb-ba-readout-badge">
                    Tahap {activeStep.no} · {activeStep.title}
                  </span>
                </div>
                <p className="sb-ba-readout-copy">{activeStep.summary}</p>
              </div>
            </div>
          </div>

          {/* 2. Four Interactive Content Pillars */}
          <div className="sb-ba-pillars">
            <div className="sb-ba-pillar-head">
              <span className="sb-ba-section-kicker">02. Empat Pilar Bacaan Keluarga</span>
              {activePillarId && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePillarId(null);
                  }}
                  className="sb-ba-pillar-reset"
                >
                  Semua Pilar
                </button>
              )}
            </div>
            <div className="sb-ba-pillar-grid">
              {CONTENT_PILLARS.map((pillar, idx) => {
                const isFocused = activePillarId === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePillarId((prev) => (prev === pillar.id ? null : pillar.id));
                    }}
                    aria-pressed={isFocused}
                    style={
                      {
                        '--idx': idx,
                        '--pillar-tilt': pillar.tilt,
                      } as React.CSSProperties
                    }
                    className={`sb-ba-pillar-item is-tone-${pillar.tone} ${
                      isFocused ? 'is-focused' : ''
                    }`}
                  >
                    <PillarDoodleSvg id={pillar.id} />
                    <div className="sb-ba-pillar-copy">
                      <strong>{pillar.name}</strong>
                      <span>{pillar.focus}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Tactile Paper-Cutout Keyword Strip */}
          <div className="sb-ba-keywords" aria-label="Fokus topik pencarian utama orang tua">
            <div className="sb-ba-kw-head">
              <span className="sb-ba-section-kicker">03. Topik Pencarian Prioritas</span>
              <span className="sb-ba-kw-note">
                {activePillarId
                  ? `Sorotan pilar: ${CONTENT_PILLARS.find((p) => p.id === activePillarId)?.name}`
                  : '8 topik prioritas · klik pilar untuk sorotan'}
              </span>
            </div>
            <div className="sb-ba-kw-cloud">
              {PRIMARY_KEYWORDS.map((kw, idx) => {
                const isRelated = activePillarId !== null && kw.pillar === activePillarId;
                const isMuted = activePillarId !== null && kw.pillar !== activePillarId;
                return (
                  <span
                    key={kw.label}
                    style={
                      {
                        '--idx': idx,
                        '--kw-tilt': kw.tilt,
                      } as React.CSSProperties
                    }
                    className={`sb-ba-kw-cutout is-tone-${kw.tone} ${
                      isRelated ? 'is-highlighted' : ''
                    } ${isMuted ? 'is-muted' : ''}`}
                  >
                    {kw.label}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Connected Studio Showcase Stage + Live Same-Origin /artikel Laptop */}
        <section
          className="sb-ba-laptop-stage"
          aria-label="Pratinjau langsung halaman Blog SobatBunda dalam layar laptop"
          onClick={stopBubble}
          onWheel={stopBubble}
          onTouchStart={stopBubble}
          onTouchEnd={stopBubble}
        >
          {/* Hand-drawn Playful Bridge connecting Storyboard -> Live Blog */}
          <div className="sb-ba-bridge" aria-hidden="true">
            <svg viewBox="0 0 110 38" className="sb-ba-bridge-svg">
              <path
                d="M6 26 C36 6, 72 6, 98 20"
                fill="none"
                stroke="#6B1F2B"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
              <path
                d="M91 14 L100 20.5 L92 25"
                fill="none"
                stroke="#6B1F2B"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Pratinjau Live Blog</span>
          </div>

          {/* Layered Pastel Studio Paper Backing */}
          <div className="sb-ba-studio-mat is-back" aria-hidden="true" />
          <div className="sb-ba-studio-mat is-front" aria-hidden="true" />

          <div className="sb-ba-laptop">
            {/* Laptop Lid & Screen Bezel */}
            <div className="sb-ba-laptop-lid">
              <div className="sb-ba-laptop-cam" aria-hidden="true" />

              {/* Browser Address & Control Strip */}
              <div className="sb-ba-browser-bar">
                <div className="sb-ba-traffic" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>

                <div className="sb-ba-url-bar" title="Same-origin live route /artikel">
                  <Laptop className="w-3 h-3 shrink-0 text-[#052C65]" aria-hidden="true" />
                  <span>sobatbunda.vercel.app/artikel</span>
                </div>

                <div className="sb-ba-browser-actions">
                  <button
                    type="button"
                    onClick={handleResetToBlogHome}
                    className="sb-ba-ctrl-btn"
                    title="Kembali ke Homepage Blog (/artikel)"
                  >
                    <Home className="w-3 h-3" aria-hidden="true" />
                    <span>Home Blog</span>
                  </button>
                  <a
                    href="/artikel"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={stopBubble}
                    className="sb-ba-ctrl-link"
                    aria-label="Buka /artikel di tab baru"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Screen Viewport with Responsive Scaled Live Same-Origin Iframe */}
              <div
                className="sb-ba-screen"
                onClick={stopBubble}
                onPointerDown={stopBubble}
                onWheel={stopBubble}
              >
                {iframeStatus !== 'fallback' && isOnline ? (
                  <div className="sb-ba-iframe-scale-wrap">
                    <iframe
                      ref={iframeRef}
                      key={iframeRevision}
                      src="/artikel"
                      title="Live Homepage Blog Edukasi MPASI SobatBunda"
                      className="sb-ba-live-iframe"
                      onLoad={() => {
                        loadedRevisionRef.current = iframeRevision;
                        setIframeStatus('loaded');
                      }}
                      onError={() => setIframeStatus('fallback')}
                    />
                    {iframeStatus === 'loading' && (
                      <div className="sb-ba-iframe-loading">
                        <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
                        <span>Memuat halaman Blog SobatBunda (/artikel)...</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="sb-ba-iframe-fallback">
                    <div className="sb-ba-fallback-banner">
                      <WifiOff className="w-4 h-4 shrink-0 text-[#6B1F2B]" aria-hidden="true" />
                      <div>
                        <strong>Pratinjau Live Tertahan / Offline</strong>
                        <p>
                          Menampilkan daftar artikel terbit terverifikasi secara langsung dari arsip blog.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetToBlogHome}
                        className="sb-ba-retry-btn"
                      >
                        <RefreshCw className="w-3 h-3" aria-hidden="true" />
                        <span>Muat Ulang</span>
                      </button>
                    </div>

                    <div className="sb-ba-fallback-articles">
                      {previewArticles.map((art) => (
                        <a
                          key={art.slug}
                          href={`/artikel/${art.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={stopBubble}
                          className="sb-ba-fallback-row"
                        >
                          <span className="sb-ba-fallback-cat">{art.category}</span>
                          <strong>{art.title}</strong>
                          <span className="sb-ba-fallback-slug">/artikel/{art.slug}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Laptop Hinge & Aluminum Base */}
            <div className="sb-ba-laptop-base" aria-hidden="true">
              <div className="sb-ba-laptop-notch" />
            </div>
          </div>

          <p className="sb-ba-laptop-caption">
            <span>Halaman Asli /artikel</span>
            <span aria-hidden="true">·</span>
            <span>Terbit 08.00 WIB</span>
            <span aria-hidden="true">·</span>
            <strong>Scroll &amp; buka {verifiedArticles.length} artikel langsung</strong>
          </p>
        </section>
      </div>
    </div>
  );
};
