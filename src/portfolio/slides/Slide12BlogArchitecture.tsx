import React, { useEffect, useMemo, useState } from 'react';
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

type StackGroupId =
  | 'frontend'
  | 'cms'
  | 'hosting'
  | 'ai'
  | 'database'
  | 'analytics';

interface StackGroupItem {
  id: StackGroupId;
  no: string;
  functionLabel: string;
  technologies: string[];
  roleSummary: string;
  codeAnchor: string;
  accent: 'blue' | 'pink';
}

const TECH_STACK_GROUPS: StackGroupItem[] = [
  {
    id: 'frontend',
    no: '01',
    functionLabel: 'Frontend & Programming Language',
    technologies: ['React 19', 'Vite 8', 'TypeScript'],
    roleSummary: 'SPA + static HTML prerender dengan routing kanonikal cepat.',
    codeAnchor: 'package.json · src/App.tsx',
    accent: 'blue',
  },
  {
    id: 'cms',
    no: '02',
    functionLabel: 'Content Management System',
    technologies: ['Notion CMS'],
    roleSummary: 'Antrean naskah, metadata SEO, referensi, & arsip artikel.',
    codeAnchor: 'src/lib/notion.ts · manuscriptStore.ts',
    accent: 'pink',
  },
  {
    id: 'hosting',
    no: '03',
    functionLabel: 'Hosting & Deployment',
    technologies: ['GitHub', 'Vercel', 'Vercel Cron'],
    roleSummary: 'Deploy otomatis + jadwal publikasi harian 08.00 WIB (0 1 * * *).',
    codeAnchor: 'vercel.json · api/cron/daily-article.ts',
    accent: 'blue',
  },
  {
    id: 'ai',
    no: '04',
    functionLabel: 'AI & Automation',
    technologies: ['Gemini API'],
    roleSummary: 'Proofreading EYD, validasi suara Bunda, & QC medis sisi server.',
    codeAnchor: 'server/editorial/articleGenerator.ts',
    accent: 'pink',
  },
  {
    id: 'database',
    no: '05',
    functionLabel: 'Database & Persistence',
    technologies: ['Upstash Redis'],
    roleSummary: 'Kunci konkurensi harian, dedup keyword, & arsip pemulihan.',
    codeAnchor: 'server/editorial/persistenceStore.ts',
    accent: 'blue',
  },
  {
    id: 'analytics',
    no: '06',
    functionLabel: 'Analytics & Search Monitoring',
    technologies: ['GA4', 'Google Search Console'],
    roleSummary: 'Event hook konversi (analytics.ts) & meta verifikasi domain.',
    codeAnchor: 'src/lib/analytics.ts · index.html',
    accent: 'pink',
  },
];

const EDITORIAL_APPROACHES = [
  { no: '01', text: 'Education before promotion.' },
  { no: '02', text: 'Search-intent driven content.' },
  { no: '03', text: 'Contextual product recommendation.' },
  { no: '04', text: 'Human + AI editorial workflow.' },
];

type PillarId = 'nutrisi' | 'resep' | 'tips' | 'parenting';

const CONTENT_PILLARS: Array<{
  id: PillarId;
  name: string;
  focus: string;
}> = [
  { id: 'nutrisi', name: 'Nutrisi Bayi', focus: 'Zat besi, DHA, protein & lemak' },
  { id: 'resep', name: 'Resep MPASI', focus: 'Menu 6M+ hingga tekstur 8M+' },
  { id: 'tips', name: 'Tips Bunda', focus: 'Feeding rules & atasi GTM' },
  { id: 'parenting', name: 'Parenting', focus: 'Rutinitas makan tanpa drama' },
];

const PRIMARY_KEYWORDS = [
  { label: 'Menu MPASI 6 bulan', tone: 'blue', tilt: '-1.8deg' },
  { label: 'MPASI penambah berat badan bayi', tone: 'pink', tilt: '1.2deg' },
  { label: 'Tekstur MPASI 8 bulan', tone: 'cream', tilt: '-1.1deg' },
  { label: 'Jadwal makan MPASI bayi', tone: 'blue', tilt: '1.5deg' },
  { label: 'GTM bayi', tone: 'pink', tilt: '-1.5deg' },
  { label: 'Zat besi untuk bayi', tone: 'cream', tilt: '1.1deg' },
  { label: 'DHA untuk bayi', tone: 'blue', tilt: '-1.3deg' },
  { label: 'Protein hewani untuk bayi', tone: 'pink', tilt: '1.4deg' },
] as const;

const StackLogoMark: React.FC<{ id: StackGroupId }> = ({ id }) => {
  switch (id) {
    case 'frontend':
      return (
        <svg viewBox="0 0 36 22" className="sb-ba-logo-svg" aria-hidden="true">
          {/* React orbit */}
          <circle cx="11" cy="11" r="2.1" fill="#052C65" />
          <ellipse cx="11" cy="11" rx="8.5" ry="3.4" fill="none" stroke="#052C65" strokeWidth="1.3" />
          <ellipse
            cx="11"
            cy="11"
            rx="8.5"
            ry="3.4"
            fill="none"
            stroke="#052C65"
            strokeWidth="1.3"
            transform="rotate(60 11 11)"
          />
          <ellipse
            cx="11"
            cy="11"
            rx="8.5"
            ry="3.4"
            fill="none"
            stroke="#052C65"
            strokeWidth="1.3"
            transform="rotate(-60 11 11)"
          />
          {/* TS badge */}
          <rect x="22" y="3" width="13" height="16" rx="2.5" fill="#052C65" />
          <text x="28.5" y="14.5" textAnchor="middle" fill="#FFF7E8" fontSize="8" fontWeight="800">
            TS
          </text>
        </svg>
      );
    case 'cms':
      return (
        <svg viewBox="0 0 26 22" className="sb-ba-logo-svg" aria-hidden="true">
          <path
            d="M4 4.5 L17 3 L22 5.2 L22 18.5 L8 19.5 L4 16.5 Z"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9.5 15 V7.5 L15.5 15 V7.5" fill="none" stroke="#6B1F2B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'hosting':
      return (
        <svg viewBox="0 0 36 22" className="sb-ba-logo-svg" aria-hidden="true">
          {/* Vercel triangle */}
          <polygon points="10,4 17,17 3,17" fill="#052C65" />
          {/* Clock / Cron ring */}
          <circle cx="27" cy="11" r="6.8" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.6" />
          <path d="M27 7.5 V11 L29.6 12.6" fill="none" stroke="#6B1F2B" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'ai':
      return (
        <svg viewBox="0 0 26 22" className="sb-ba-logo-svg" aria-hidden="true">
          <path
            d="M13 2 C13.9 7.6, 16.2 9.9, 22 11 C16.2 12.1, 13.9 14.4, 13 20 C12.1 14.4, 9.8 12.1, 4 11 C9.8 9.9, 12.1 7.6, 13 2 Z"
            fill="#6B1F2B"
          />
        </svg>
      );
    case 'database':
      return (
        <svg viewBox="0 0 26 22" className="sb-ba-logo-svg" aria-hidden="true">
          <ellipse cx="13" cy="6" rx="8" ry="3.1" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" />
          <path d="M5 6 V11 C5 12.7, 8.6 14.1, 13 14.1 C17.4 14.1, 21 12.7, 21 11 V6" fill="none" stroke="#052C65" strokeWidth="1.4" />
          <path d="M5 11 V16 C5 17.7, 8.6 19.1, 13 19.1 C17.4 19.1, 21 17.7, 21 16 V11" fill="none" stroke="#052C65" strokeWidth="1.4" />
        </svg>
      );
    case 'analytics':
      return (
        <svg viewBox="0 0 36 22" className="sb-ba-logo-svg" aria-hidden="true">
          <rect x="4" y="13" width="4" height="6" rx="1.2" fill="#052C65" />
          <rect x="10" y="9" width="4" height="10" rx="1.2" fill="#6B1F2B" />
          <rect x="16" y="4" width="4" height="15" rx="1.2" fill="#052C65" />
          <circle cx="27" cy="10" r="4.5" fill="none" stroke="#6B1F2B" strokeWidth="1.6" />
          <path d="M30.2 13.2 L33.5 16.5" stroke="#6B1F2B" strokeWidth="1.8" strokeLinecap="round" />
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
          <path d="M11 16 L14.5 19.5 L21.5 12" fill="none" stroke="#6B1F2B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
  visitEpoch,
  liveArticles,
}) => {
  const [activeStackId, setActiveStackId] = useState<StackGroupId>('frontend');
  const [iframeRevision, setIframeRevision] = useState<number>(0);
  const [iframeStatus, setIframeStatus] = useState<'loading' | 'loaded' | 'fallback'>('loading');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );

  const previewArticles = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles).slice(0, 4),
    [liveArticles]
  );

  const activeStack =
    TECH_STACK_GROUPS.find((g) => g.id === activeStackId) || TECH_STACK_GROUPS[0];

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
    setIframeStatus('loading');
    const timer = window.setTimeout(() => {
      setIframeStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [isActive, visitEpoch, iframeRevision, isOnline]);

  const handleResetToBlogHome = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIframeRevision((r) => r + 1);
    setIframeStatus(isOnline ? 'loading' : 'fallback');
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="sb-ba-canvas" data-interactive="true">
      {/* Upper Editorial Exhibition Header */}
      <header className="sb-ba-head">
        <div className="sb-ba-head-left">
          <div className="sb-ba-eyebrow">THE CONTENT ECOSYSTEM</div>
          <h2 className="sb-ba-title">
            <span className="maskword">
              <span>Built to educate. Designed to scale.</span>
            </span>
          </h2>
        </div>

        <div className="sb-ba-head-right">
          <span className="sb-ba-route-meta">
            Blog Live Route: /artikel · {getVerifiedArticlePortfolio(liveArticles).length} Artikel Terbit
          </span>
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

      {/* Main Two-Column Technology Exhibition */}
      <div className="sb-ba-grid">
        {/* LEFT COLUMN: Verified Stack Circuit + Editorial Approach + 4 Content Pillars + Keyword Cloud */}
        <section className="sb-ba-left" aria-label="Arsitektur teknologi, pilar, dan fokus keyword blog">
          {/* 1. Technology Stack Topology with Connecting Lines */}
          <div className="sb-ba-panel sb-ba-stack-panel">
            <div className="sb-ba-section-bar">
              <span className="sb-ba-section-kicker">Technology Stack &amp; Integration Flow</span>
              <span className="sb-ba-section-anchor">{activeStack.codeAnchor}</span>
            </div>

            <div className="sb-ba-stack-diagram">
              {/* Animated SVG Connecting Lines linking all 6 Stack Functions */}
              <svg
                className="sb-ba-circuit-svg"
                viewBox="0 0 600 180"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  className="sb-ba-circuit-line"
                  d="M100 48 H300 H500"
                  stroke="#052C65"
                  strokeOpacity="0.3"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                  fill="none"
                />
                <path
                  className="sb-ba-circuit-line is-delay-2"
                  d="M100 132 H300 H500"
                  stroke="#6B1F2B"
                  strokeOpacity="0.32"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                  fill="none"
                />
                <path
                  className="sb-ba-circuit-line is-delay-3"
                  d="M100 48 V132 M300 48 V132 M500 48 V132"
                  stroke="#BCE4F4"
                  strokeWidth="2.4"
                  strokeDasharray="5 4"
                  fill="none"
                />
              </svg>

              <div className="sb-ba-stack-grid" role="tablist" aria-label="Kelompok teknologi SobatBunda">
                {TECH_STACK_GROUPS.map((grp, idx) => {
                  const selected = grp.id === activeStackId;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveStackId(grp.id);
                      }}
                      style={{ '--idx': idx } as React.CSSProperties}
                      className={`sb-ba-stack-node is-accent-${grp.accent} ${selected ? 'is-selected' : ''}`}
                    >
                      <div className="sb-ba-stack-node-top">
                        <StackLogoMark id={grp.id} />
                        <span className="sb-ba-stack-no">{grp.no}</span>
                      </div>
                      <span className="sb-ba-stack-fn">{grp.functionLabel}</span>
                      <strong className="sb-ba-stack-names">{grp.technologies.join(' · ')}</strong>
                    </button>
                  );
                })}
              </div>
            </div>

            <div key={activeStack.id} className="sb-ba-stack-readout">
              <strong>{activeStack.technologies.join(' + ')}:</strong>{' '}
              <span>{activeStack.roleSummary}</span>
            </div>
          </div>

          {/* 2. Middle Split: Editorial Approach (4) & Content Pillars (4 with custom SVG doodles) */}
          <div className="sb-ba-mid-split">
            <div className="sb-ba-approach">
              <span className="sb-ba-section-kicker">Editorial Approach</span>
              <ul className="sb-ba-approach-list">
                {EDITORIAL_APPROACHES.map((item) => (
                  <li key={item.no}>
                    <span>{item.no}</span>
                    <strong>{item.text}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div className="sb-ba-pillars">
              <span className="sb-ba-section-kicker">Content Pillars</span>
              <div className="sb-ba-pillar-grid">
                {CONTENT_PILLARS.map((pillar, idx) => (
                  <div
                    key={pillar.id}
                    style={{ '--idx': idx } as React.CSSProperties}
                    className="sb-ba-pillar-item"
                  >
                    <PillarDoodleSvg id={pillar.id} />
                    <div>
                      <strong>{pillar.name}</strong>
                      <span>{pillar.focus}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Animated Editorial Keyword Cloud (8 Actual Terms, Zero Fake Volume) */}
          <div className="sb-ba-keywords" aria-label="Fokus keyword utama artikel">
            <span className="sb-ba-section-kicker">Primary Keyword Focus</span>
            <div className="sb-ba-kw-cloud">
              {PRIMARY_KEYWORDS.map((kw, idx) => (
                <span
                  key={kw.label}
                  style={
                    {
                      '--idx': idx,
                      '--kw-tilt': kw.tilt,
                    } as React.CSSProperties
                  }
                  className={`sb-ba-kw-cutout is-tone-${kw.tone}`}
                >
                  {kw.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Large Laptop Mockup with Live Same-Origin /artikel Blog Preview */}
        <section
          className="sb-ba-laptop-stage"
          aria-label="Pratinjau langsung halaman Blog SobatBunda dalam layar laptop"
          onClick={stopBubble}
          onWheel={stopBubble}
          onTouchStart={stopBubble}
          onTouchEnd={stopBubble}
        >
          <div className="sb-ba-laptop-halo" aria-hidden="true" />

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
                      key={iframeRevision}
                      src="/artikel"
                      title="Live Homepage Blog Edukasi MPASI SobatBunda"
                      className="sb-ba-live-iframe"
                      onLoad={() => setIframeStatus('loaded')}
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
                          Menampilkan daftar artikel terbit terverifikasi tanpa mengubah header keamanan situs utama.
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
            Live Blog (/artikel) · Scroll &amp; buka artikel langsung di dalam layar
          </p>
        </section>
      </div>
    </div>
  );
};
