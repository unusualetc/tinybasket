import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink, Laptop, Globe, RotateCcw } from 'lucide-react';
import {
  getArticleCategorySummary,
  getVerifiedArticlePortfolio,
  normalizeArticleCategory,
} from '../portfolioData';
import { ResilientArticleImage } from '../../components/ui/ResilientArticleImage';
import { useCountUp, type SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

interface PipelineNode {
  id: 'notion' | 'react-vite' | 'vercel';
  name: string;
  role: string;
  badgeClass: string;
}

/**
 * Verified against the actual repository architecture (package.json, vercel.json,
 * api/articles.ts, server/editorial/persistenceStore.ts):
 * Notion CMS -> React + Vite (SSR prerender) -> Vercel.
 * (Replaces Astro from the original academic plan to reflect the real implementation.)
 */
const PIPELINE_NODES: PipelineNode[] = [
  {
    id: 'notion',
    name: 'Notion CMS',
    role: 'Content Management',
    badgeClass: 'is-node-notion',
  },
  {
    id: 'react-vite',
    name: 'React + Vite',
    role: 'Web Framework',
    badgeClass: 'is-node-react',
  },
  {
    id: 'vercel',
    name: 'Vercel',
    role: 'Deployment',
    badgeClass: 'is-node-vercel',
  },
];

const CATEGORY_BAR_COLORS = [
  '#052C65', // Navy
  '#6B1F2B', // Burgundy
  '#4F9EC2', // Baby Blue (high-contrast editorial shade)
  '#C96E7E', // Soft Pink (high-contrast editorial shade)
  '#6C9172', // Sage
];

const PipelineNodeIcon: React.FC<{ id: PipelineNode['id'] }> = ({ id }) => {
  if (id === 'notion') {
    return (
      <svg viewBox="0 0 24 24" className="sb-ba-pipe-icon" aria-hidden="true">
        <rect
          x="3.5"
          y="3.5"
          width="17"
          height="17"
          rx="3.2"
          fill="#FFF7E8"
          stroke="#052C65"
          strokeWidth="1.9"
        />
        <path
          d="M8 16.5V7.5L15.6 16.5V7.5"
          fill="none"
          stroke="#052C65"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === 'react-vite') {
    return (
      <svg viewBox="0 0 24 24" className="sb-ba-pipe-icon" aria-hidden="true">
        <circle cx="12" cy="12" r="2.1" fill="#6B1F2B" />
        <ellipse
          cx="12"
          cy="12"
          rx="9.2"
          ry="3.9"
          fill="none"
          stroke="#052C65"
          strokeWidth="1.65"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="9.2"
          ry="3.9"
          transform="rotate(60 12 12)"
          fill="none"
          stroke="#052C65"
          strokeWidth="1.65"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="9.2"
          ry="3.9"
          transform="rotate(-60 12 12)"
          fill="none"
          stroke="#4F9EC2"
          strokeWidth="1.65"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="sb-ba-pipe-icon" aria-hidden="true">
      <path d="M12 4.2L20.5 19H3.5L12 4.2Z" fill="#052C65" />
    </svg>
  );
};

interface EnergyConnectorProps {
  index: 0 | 1;
  active: boolean;
}

const EnergyConnector: React.FC<EnergyConnectorProps> = ({ index, active }) => {
  const gradId = `sb-ba-pulse-grad-${index}`;
  const isSecond = index === 1;
  return (
    <div
      className={`sb-ba-pipe-link ${isSecond ? 'is-link-2' : 'is-link-1'} ${active ? 'is-live' : ''}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 180 28"
        preserveAspectRatio="none"
        className="sb-ba-pipe-svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FCC4C4" stopOpacity="0" />
            <stop offset="42%" stopColor="#FCC4C4" stopOpacity="0.95" />
            <stop offset="76%" stopColor="#FFF7E8" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFF7E8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle ambient bed beneath cable */}
        <path
          d="M 4 14 L 176 14"
          className="sb-ba-pipe-bed"
          pathLength={100}
        />

        {/* Sequential draw-in baby-blue connector line (stays visible after connecting) */}
        <path
          d="M 4 14 L 176 14"
          className="sb-ba-pipe-core"
          pathLength={100}
        />

        {/* Seamless continuous traveling energy pulse */}
        <path
          d="M 4 14 L 176 14"
          stroke={`url(#${gradId})`}
          className="sb-ba-pipe-pulse sb-ba-pipe-pulse-a"
          pathLength={100}
        />
        <path
          d="M 4 14 L 176 14"
          stroke={`url(#${gradId})`}
          className="sb-ba-pipe-pulse sb-ba-pipe-pulse-b"
          pathLength={100}
        />

        {/* Stationary tiny directional chevron inside cable */}
        <path
          d="M 86 9.5 L 92.5 14 L 86 18.5"
          className="sb-ba-pipe-chevron"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Perfectly circular luminous traveling particles (cream core + soft pink glow) */}
      <span className="sb-ba-pipe-spark sb-ba-pipe-spark-a" />
      <span className="sb-ba-pipe-spark sb-ba-pipe-spark-b" />
      <span className="sb-ba-pipe-spark sb-ba-pipe-spark-c" />
    </div>
  );
};

export const Slide12BlogArchitecture: React.FC<SlideRenderProps> = ({
  isActive = false,
  visitEpoch = 0,
  liveArticles,
  isLiveArticles = false,
}) => {
  const [viewMode, setViewMode] = useSyncedState<'local' | 'live'>('viewMode', 'local');
  const [selectedCat, setSelectedCat] = useSyncedState<string>('selectedCat', 'Semua');
  const [iframeReady, setIframeReady] = useState<boolean>(false);

  const verifiedArticles = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles),
    [liveArticles]
  );

  const { total: totalArticles, categories: allCategoryCounts } = useMemo(
    () => getArticleCategorySummary(verifiedArticles),
    [verifiedArticles]
  );

  // Only show categories present in the verified dataset so active category count & bar sum reconcile strictly
  const categoryCounts = useMemo(
    () => allCategoryCounts.filter((c) => c.count > 0),
    [allCategoryCounts]
  );

  const maxCategoryCount = useMemo(
    () => Math.max(1, ...categoryCounts.map((c) => c.count)),
    [categoryCounts]
  );

  const animatedTotal = Math.round(useCountUp(totalArticles, isActive, visitEpoch, 950));
  const activeCategoriesCount = categoryCounts.length;

  const filteredArticles = useMemo(() => {
    if (selectedCat === 'Semua') return verifiedArticles;
    return verifiedArticles.filter(
      (art) => normalizeArticleCategory(art.category) === selectedCat
    );
  }, [verifiedArticles, selectedCat]);

  const leadArticle = filteredArticles[0] || verifiedArticles[0];
  const sideArticles = useMemo(() => {
    const pool = filteredArticles.slice(1);
    if (selectedCat !== 'Semua') return pool.slice(0, 3);
    const picked: typeof verifiedArticles = [];
    const seen = new Set<string>(
      leadArticle ? [normalizeArticleCategory(leadArticle.category)] : []
    );
    for (const art of pool) {
      const cat = normalizeArticleCategory(art.category);
      if (!seen.has(cat)) {
        seen.add(cat);
        picked.push(art);
      }
      if (picked.length === 3) break;
    }
    if (picked.length < 3) {
      for (const art of pool) {
        if (!picked.some((p) => p.slug === art.slug)) picked.push(art);
        if (picked.length === 3) break;
      }
    }
    return picked;
  }, [filteredArticles, verifiedArticles, leadArticle, selectedCat]);

  useEffect(() => {
    if (viewMode !== 'live') {
      setIframeReady(false);
    }
  }, [viewMode]);

  const sourceTag = isLiveArticles ? 'Live CMS' : 'Arsip bundled';

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={`sb-ba-canvas sb-ba-v2 sb-ba-eco ${isActive ? 'is-slide-active' : ''}`}
      data-interactive="true"
    >
      {/* 1. Editorial Masthead */}
      <header className="sb-ba-head">
        <div className="sb-ba-head-copy">
          <div className="sb-ba-eyebrow">THE EDITORIAL ECOSYSTEM · /ARTIKEL</div>
          <h2 className="sb-ba-title">
            <span className="maskword">
              <span>
                More Than <span className="sb-ba-title-accent">a Blog.</span>
              </span>
            </span>
          </h2>
          <p className="sb-ba-v2-sub">
            Edukasi dahulu, promosi kemudian.
            <span className="sb-ba-sub-sep" aria-hidden="true">·</span>
            <span className="sb-ba-sub-source">{sourceTag}</span>
          </p>
        </div>

        <a
          href="/artikel"
          target="_blank"
          rel="noopener noreferrer"
          onClick={stopBubble}
          className="sb-ba-open-btn"
        >
          <span>Buka /artikel</span>
          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </a>
      </header>

      {/* 2. Main Split: Editorial Achievement Column + Dominant Live Blog Preview */}
      <div className="sb-ba-v2-layout">
        {/* Left: Expressive Editorial Achievement Summary & Reconciled Distribution Bars */}
        <aside className="sb-ba-v2-cats" aria-label="Ringkasan publikasi dan kategori blog SobatBunda">
          <div className="sb-ba-hero-stat">
            <div className="sb-ba-stat-num-row">
              <strong
                className="sb-ba-stat-num portfolio-tabular"
                aria-label={`${totalArticles} artikel terbit`}
              >
                {animatedTotal}
              </strong>
              <span className="sb-ba-stat-unit">
                artikel
                <br />
                terbit
              </span>
            </div>
            <div className="sb-ba-stat-meta">
              <strong className="portfolio-tabular">{activeCategoriesCount}</strong> kategori aktif
              <span aria-hidden="true"> · </span>
              <span>{sourceTag}</span>
            </div>
          </div>

          <div className="sb-ba-dist-block">
            <div className="sb-ba-v2-cats-title">
              <span>Distribusi Kategori</span>
              {selectedCat !== 'Semua' && (
                <button
                  type="button"
                  className="sb-ba-v2-reset"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCat('Semua');
                  }}
                >
                  Semua
                </button>
              )}
            </div>

            <ul className="sb-ba-v2-cat-list">
              {categoryCounts.map((cat, idx) => {
                const active = selectedCat === cat.name;
                const barRatio = Math.max(0.08, cat.count / maxCategoryCount);
                const barColor = CATEGORY_BAR_COLORS[idx % CATEGORY_BAR_COLORS.length];
                return (
                  <li
                    key={cat.name}
                    style={{ '--cat-i': idx } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setViewMode('local');
                        setSelectedCat((prev) => (prev === cat.name ? 'Semua' : cat.name));
                      }}
                      className={`sb-ba-v2-cat-btn ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                    >
                      <span className="sb-ba-cat-row-top">
                        <span className="sb-ba-v2-cat-name">{cat.name}</span>
                        <strong className="sb-ba-v2-cat-count portfolio-tabular">
                          {cat.count}
                        </strong>
                      </span>
                      <span className="sb-ba-cat-bar-track" aria-hidden="true">
                        <span
                          className="sb-ba-cat-bar-fill"
                          style={
                            {
                              '--bar-ratio': barRatio.toFixed(4),
                              '--bar-color': active ? '#FCC4C4' : barColor,
                            } as React.CSSProperties
                          }
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="sb-ba-v2-prov">
            <span className={isLiveArticles ? 'is-live' : 'is-bundled'}>
              {isLiveArticles ? 'Live CMS Feed' : 'Arsip Bundled'} · Σ {totalArticles}
            </span>
          </div>
        </aside>

        {/* Right: Visually Dominant Blog Browser Showcase (Preserved Authentic Evidence) */}
        <section
          className="sb-ba-v2-stage"
          aria-label="Pratinjau halaman blog SobatBunda /artikel"
          onClick={stopBubble}
        >
          <div className="sb-ba-v2-browser">
            <div className="sb-ba-browser-bar">
              <div className="sb-ba-traffic" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>

              <div className="sb-ba-url-bar">
                <Laptop className="w-3 h-3 shrink-0 text-[#052C65]" aria-hidden="true" />
                <span>
                  sobatbunda.vercel.app/artikel
                  {viewMode === 'local' && selectedCat !== 'Semua'
                    ? `?kategori=${encodeURIComponent(selectedCat)}`
                    : ''}
                </span>
              </div>

              <div className="sb-ba-browser-actions">
                <button
                  type="button"
                  onClick={() => setViewMode((m) => (m === 'local' ? 'live' : 'local'))}
                  className="sb-ba-ctrl-btn"
                  aria-pressed={viewMode === 'live'}
                >
                  {viewMode === 'local' ? (
                    <>
                      <Globe className="w-3 h-3" aria-hidden="true" />
                      <span>Muat Live</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Pratinjau Lokal</span>
                    </>
                  )}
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

            <div className="sb-ba-v2-screen">
              {viewMode === 'live' ? (
                <div className="sb-ba-iframe-scale-wrap">
                  {!iframeReady && (
                    <div className="sb-ba-iframe-loading" role="status">
                      <span>Memuat halaman /artikel secara langsung…</span>
                    </div>
                  )}
                  <iframe
                    src="/artikel"
                    title="Tampilan langsung Blog SobatBunda (/artikel)"
                    className={`sb-ba-live-iframe ${iframeReady ? 'is-ready' : ''}`}
                    onLoad={() => setIframeReady(true)}
                  />
                </div>
              ) : (
                <div className="sb-ba-local-blog" key={selectedCat}>
                  <div className="sb-ba-local-nav">
                    <div className="sb-ba-local-brand">
                      <img src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))" alt="" />
                      <span>Jurnal SobatBunda</span>
                    </div>
                    <div className="sb-ba-local-links" aria-hidden="true">
                      <span>Nutrisi</span>
                      <span>Resep</span>
                      <span>Tips</span>
                      <span>Parenting</span>
                    </div>
                  </div>

                  <div className="sb-ba-local-grid">
                    {leadArticle && (
                      <a
                        href={`/artikel/${leadArticle.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={stopBubble}
                        className="sb-ba-local-hero"
                      >
                        <div className="sb-ba-local-hero-img sb-ba-img-shell">
                          <ResilientArticleImage
                            coverImage={leadArticle.coverImage}
                            category={leadArticle.category}
                            slug={leadArticle.slug}
                            alt={leadArticle.coverImageAlt || leadArticle.title}
                            loading="eager"
                          />
                        </div>
                        <div className="sb-ba-local-hero-copy">
                          <span className="sb-ba-local-cat">
                            {normalizeArticleCategory(leadArticle.category)}
                          </span>
                          <h3>{leadArticle.title}</h3>
                          <p>{leadArticle.excerpt}</p>
                        </div>
                      </a>
                    )}

                    <div className="sb-ba-local-side">
                      {sideArticles.map((art) => (
                        <a
                          key={art.slug}
                          href={`/artikel/${art.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={stopBubble}
                          className="sb-ba-local-item"
                        >
                          <div className="sb-ba-local-item-img sb-ba-img-shell">
                            <ResilientArticleImage
                              coverImage={art.coverImage}
                              category={art.category}
                              slug={art.slug}
                              alt={art.coverImageAlt || art.title}
                              loading="eager"
                            />
                          </div>
                          <div className="sb-ba-local-item-copy">
                            <span className="sb-ba-local-cat">
                              {normalizeArticleCategory(art.category)}
                            </span>
                            <strong>{art.title}</strong>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* 3. Living Content Pipeline — Verified Production Architecture */}
      <footer
        className={`sb-ba-pipeline ${isActive ? 'is-active' : ''}`}
        aria-label="Arsitektur konten aktual SobatBunda: Notion CMS ke React + Vite ke Vercel"
      >
        <div className="sb-ba-pipe-label">
          <span className="sb-ba-pipe-kicker">Content Pipeline</span>
          <span className="sb-ba-pipe-note">Konseptual · Stack aktual</span>
        </div>

        <div className="sb-ba-pipe-track">
          {PIPELINE_NODES.map((node, idx) => (
            <React.Fragment key={node.id}>
              <div className={`sb-ba-pipe-node ${node.badgeClass}`}>
                <span className="sb-ba-pipe-icon-wrap" aria-hidden="true">
                  <PipelineNodeIcon id={node.id} />
                </span>
                <div className="sb-ba-pipe-copy">
                  <strong className="sb-ba-pipe-name">{node.name}</strong>
                  <span className="sb-ba-pipe-role">{node.role}</span>
                </div>
              </div>
              {idx < PIPELINE_NODES.length - 1 && (
                <EnergyConnector index={idx as 0 | 1} active={isActive} />
              )}
            </React.Fragment>
          ))}
        </div>
      </footer>
    </div>
  );
};
