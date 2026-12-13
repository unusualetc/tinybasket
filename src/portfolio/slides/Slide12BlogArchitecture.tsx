import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
  shortLabel: string;
  technologies: string[];
  roleSummary: string;
  codeAnchor: string;
  accent: 'blue' | 'pink';
}

const TECH_STACK_GROUPS: StackGroupItem[] = [
  {
    id: 'frontend',
    no: '01',
    functionLabel: 'Frontend & SSR Runtime',
    shortLabel: 'Frontend & SSR',
    technologies: ['React 19', 'Vite 8 SSR', 'TypeScript'],
    roleSummary:
      'Hybrid SSR + hydration dinamis pada rute /, /artikel, & /artikel/[slug] lengkap dengan static HTML prerender dan JSON-LD BlogPosting.',
    codeAnchor: 'entry-server.tsx · ssrRenderer.ts · prerender.ts',
    accent: 'blue',
  },
  {
    id: 'cms',
    no: '02',
    functionLabel: 'Content Management System',
    shortLabel: 'Notion CMS',
    technologies: ['Notion CMS'],
    roleSummary:
      'Antrean naskah terstruktur (Ready for AI Edit / Ready to Publish), arsip naskah asli tim, metadata SEO, & rujukan ilmiah.',
    codeAnchor: 'src/lib/notion.ts · manuscriptStore.ts',
    accent: 'pink',
  },
  {
    id: 'hosting',
    no: '03',
    functionLabel: 'Hosting, Routing & Cron',
    shortLabel: 'Vercel & Cron',
    technologies: ['Vercel', 'Serverless SSR', 'Cron 08.00 WIB'],
    roleSummary:
      'Deploy otomatis via GitHub, rewrite SSR (/api/article-page), serta Vercel Cron harian 08.00 WIB (0 1 * * *) dengan backlog catch-up.',
    codeAnchor: 'vercel.json · api/cron/daily-article.ts',
    accent: 'blue',
  },
  {
    id: 'ai',
    no: '04',
    functionLabel: 'AI & Editorial Pipeline',
    shortLabel: 'Gemini & QC',
    technologies: ['Gemini API', 'QC & Safety Gate'],
    roleSummary:
      'Asisten editorial server-side (EYD & sapaan Bunda), self-correction terbatas, gerbang risiko medis anak, & fallback topik aman.',
    codeAnchor: 'articleGenerator.ts · editorialProcessor.ts',
    accent: 'pink',
  },
  {
    id: 'database',
    no: '05',
    functionLabel: 'Persistence & Deduplication',
    shortLabel: 'Redis & Queue',
    technologies: ['Upstash Redis', 'Keyword Queue'],
    roleSummary:
      'Lock konkurensi harian & naskah, snapshot artikel terbit untuk SSR cepat, serta antrean keyword anti-kanibalisasi.',
    codeAnchor: 'persistenceStore.ts · keywordStrategy.ts',
    accent: 'blue',
  },
  {
    id: 'analytics',
    no: '06',
    functionLabel: 'Search & Analytics',
    shortLabel: 'GA4 · GSC · XML',
    technologies: ['GA4', 'GSC', 'Dynamic Sitemap'],
    roleSummary:
      'Event hook konversi (analytics.ts), /sitemap.xml dinamis (api/sitemap.ts), robots.txt, & tag verifikasi Google Search Console.',
    codeAnchor: 'api/sitemap.ts · src/lib/analytics.ts',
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

const StackLogoMark: React.FC<{ id: StackGroupId }> = ({ id }) => {
  switch (id) {
    case 'frontend':
      return (
        <svg viewBox="0 0 36 22" className="sb-ba-logo-svg" aria-hidden="true">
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
          <path
            d="M9.5 15 V7.5 L15.5 15 V7.5"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'hosting':
      return (
        <svg viewBox="0 0 36 22" className="sb-ba-logo-svg" aria-hidden="true">
          <polygon points="10,4 17,17 3,17" fill="#052C65" />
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
          <path
            d="M5 6 V11 C5 12.7, 8.6 14.1, 13 14.1 C17.4 14.1, 21 12.7, 21 11 V6"
            fill="none"
            stroke="#052C65"
            strokeWidth="1.4"
          />
          <path
            d="M5 11 V16 C5 17.7, 8.6 19.1, 13 19.1 C17.4 19.1, 21 17.7, 21 16 V11"
            fill="none"
            stroke="#052C65"
            strokeWidth="1.4"
          />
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
  const [activeStackId, setActiveStackId] = useState<StackGroupId>('frontend');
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

  const activeStackIdx = Math.max(
    0,
    TECH_STACK_GROUPS.findIndex((g) => g.id === activeStackId)
  );
  const activeStack = TECH_STACK_GROUPS[activeStackIdx] || TECH_STACK_GROUPS[0];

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

  const handleStepStack = (dir: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIdx = (activeStackIdx + dir + TECH_STACK_GROUPS.length) % TECH_STACK_GROUPS.length;
    setActiveStackId(TECH_STACK_GROUPS[nextIdx].id);
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="sb-ba-canvas" data-interactive="true">
      {/* Expressive WebSlides-Inspired Masthead */}
      <header className="sb-ba-head">
        <div className="sb-ba-head-left">
          <div className="sb-ba-eyebrow">THE CONTENT ECOSYSTEM · SSR &amp; EDITORIAL ENGINE</div>
          <h2 className="sb-ba-title">
            <span className="maskword">
              <span>
                Built to educate.{' '}
                <span className="sb-ba-title-accent">Designed to scale.</span>
              </span>
            </span>
          </h2>
        </div>

        <div className="sb-ba-head-right">
          <div className="sb-ba-route-meta">
            <span>Route /artikel</span>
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
        {/* LEFT COLUMN: Connected Editorial Broadsheet & Architecture Flow */}
        <section
          className="sb-ba-left"
          aria-label="Arsitektur SSR, otomasi editorial, pilar, dan fokus keyword blog"
        >
          {/* 1. Interactive 6-Station Architecture Pipeline */}
          <div className="sb-ba-arch-band">
            <div className="sb-ba-section-bar">
              <span className="sb-ba-section-kicker">
                01. Architecture &amp; Automation Stack
              </span>
              <span className="sb-ba-section-anchor">{activeStack.codeAnchor}</span>
            </div>

            <div className="sb-ba-stack-diagram">
              {/* Flowing Bezier Thread connecting stations 01 → 06 */}
              <svg
                className="sb-ba-circuit-svg"
                viewBox="0 0 600 170"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  className="sb-ba-circuit-line"
                  d="M100 42 C200 18, 200 66, 300 42 C400 18, 400 66, 500 42 C545 42, 545 128, 500 128 C400 150, 400 104, 300 128 C200 150, 200 104, 100 128"
                  stroke="#052C65"
                  strokeOpacity="0.24"
                  strokeWidth="2.1"
                  strokeDasharray="6 5"
                  fill="none"
                />
                <path
                  className="sb-ba-circuit-line is-delay-2"
                  d="M100 42 V128 M300 42 V128 M500 42 V128"
                  stroke="#6B1F2B"
                  strokeOpacity="0.18"
                  strokeWidth="1.8"
                  strokeDasharray="4 5"
                  fill="none"
                />
              </svg>

              <div
                className="sb-ba-stack-grid"
                role="tablist"
                aria-label="Lapisan teknologi SSR dan otomasi SobatBunda"
              >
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
                      className={`sb-ba-stack-node is-accent-${grp.accent} ${
                        selected ? 'is-selected' : ''
                      }`}
                    >
                      <div className="sb-ba-stack-node-top">
                        <StackLogoMark id={grp.id} />
                        <span className="sb-ba-stack-no">{grp.no}</span>
                      </div>
                      <span className="sb-ba-stack-fn">{grp.shortLabel}</span>
                      <strong className="sb-ba-stack-names">{grp.technologies[0]}</strong>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Folio Readout Slip */}
            <div key={activeStack.id} className="sb-ba-stack-readout">
              <div className="sb-ba-readout-body">
                <div className="sb-ba-readout-head">
                  <span className="sb-ba-readout-badge">
                    {activeStack.no} · {activeStack.functionLabel}
                  </span>
                  <strong className="sb-ba-readout-tech">
                    {activeStack.technologies.join(' · ')}
                  </strong>
                </div>
                <p className="sb-ba-readout-copy">{activeStack.roleSummary}</p>
              </div>
              <div className="sb-ba-readout-nav">
                <button
                  type="button"
                  onClick={(e) => handleStepStack(-1, e)}
                  aria-label="Lapisan arsitektur sebelumnya"
                  className="sb-ba-step-btn"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => handleStepStack(1, e)}
                  aria-label="Lapisan arsitektur berikutnya"
                  className="sb-ba-step-btn"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* 2. Open Broadsheet Rhythm: Editorial Approach + Content Pillars */}
          <div className="sb-ba-editorial-band">
            <div className="sb-ba-approach">
              <span className="sb-ba-section-kicker">02. Editorial Approach</span>
              <ol className="sb-ba-approach-list">
                {EDITORIAL_APPROACHES.map((item) => (
                  <li key={item.no}>
                    <span className="sb-ba-approach-no">{item.no}</span>
                    <strong>{item.text}</strong>
                  </li>
                ))}
              </ol>
            </div>

            <div className="sb-ba-pillars">
              <div className="sb-ba-pillar-head">
                <span className="sb-ba-section-kicker">03. Content Pillars</span>
                {activePillarId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePillarId(null);
                    }}
                    className="sb-ba-pillar-reset"
                  >
                    Semua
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
          </div>

          {/* 3. Tactile Paper-Cutout Keyword Strip */}
          <div className="sb-ba-keywords" aria-label="Fokus keyword utama artikel">
            <div className="sb-ba-kw-head">
              <span className="sb-ba-section-kicker">04. Primary Keyword Focus</span>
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
          {/* Hand-drawn Playful Bridge connecting Blueprint -> Live SSR Blog */}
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
            <span>Live SSR Output</span>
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
            <span>SSR + Static Prerender</span>
            <span aria-hidden="true">·</span>
            <span>Cron 08.00 WIB</span>
            <span aria-hidden="true">·</span>
            <strong>Scroll &amp; buka {verifiedArticles.length} artikel langsung</strong>
          </p>
        </section>
      </div>
    </div>
  );
};
