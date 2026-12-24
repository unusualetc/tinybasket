import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink, Globe, Laptop, RotateCcw } from 'lucide-react';
import {
  getArticleCategorySummary,
  getVerifiedArticlePortfolio,
  normalizeArticleCategory,
} from '../portfolioData';
import { ResilientArticleImage } from '../../components/ui/ResilientArticleImage';
import type { SlideRenderProps } from './EditorialShared';

export const Slide12BlogArchitecture: React.FC<SlideRenderProps> = ({
  liveArticles,
  isLiveArticles = false,
}) => {
  const [viewMode, setViewMode] = useState<'local' | 'live'>('local');
  const [selectedCat, setSelectedCat] = useState<string>('Semua');
  const [iframeReady, setIframeReady] = useState<boolean>(false);

  const verifiedArticles = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles),
    [liveArticles]
  );

  const { total: totalArticles, categories: categoryCounts } = useMemo(
    () => getArticleCategorySummary(verifiedArticles),
    [verifiedArticles]
  );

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

  const sourceLabel = isLiveArticles
    ? `${totalArticles} artikel · Live CMS`
    : `${totalArticles} artikel · Arsip bundled`;

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="sb-ba-canvas sb-ba-v2" data-interactive="true">
      {/* Compact Editorial Masthead */}
      <header className="sb-ba-head">
        <div>
          <h2 className="sb-ba-title">
            Our Blog Home{' '}
            <span className="sb-ba-title-accent">at /artikel</span>
          </h2>
          <p className="sb-ba-v2-sub">
            Edukasi MPASI sebelum promosi · {sourceLabel}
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

      {/* Dominant Visual Preview + Interactive Category Column */}
      <div className="sb-ba-v2-layout">
        {/* Left: Synchronized Interactive Category Taxonomy */}
        <aside className="sb-ba-v2-cats" aria-label="Kategori artikel blog SobatBunda">
          <div className="sb-ba-v2-cats-title">
            <span>{categoryCounts.length} Kategori</span>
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
            {categoryCounts.map((cat) => {
              const active = selectedCat === cat.name;
              return (
                <li key={cat.name}>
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
                    <span className="sb-ba-v2-cat-name">{cat.name}</span>
                    <strong className="sb-ba-v2-cat-count portfolio-tabular">{cat.count}</strong>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="sb-ba-v2-prov">
            <span className={isLiveArticles ? 'is-live' : 'is-bundled'}>
              {isLiveArticles ? 'Live CMS Feed' : 'Arsip Bundled'} · Total {totalArticles}
            </span>
          </div>
        </aside>

        {/* Right: Visually Dominant Blog Browser Showcase */}
        <section
          className="sb-ba-v2-stage"
          aria-label="Pratinjau halaman blog SobatBunda /artikel"
          onClick={stopBubble}
        >
          <div className="sb-ba-v2-browser">
            {/* Clean Browser Top Bar */}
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

            {/* Viewport: Reliable Authentic Local Preview by Default, Live Iframe Optional */}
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
                  {/* Simulated authentic /artikel masthead */}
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

                  {/* Authentic Article Editorial Grid */}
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
    </div>
  );
};
