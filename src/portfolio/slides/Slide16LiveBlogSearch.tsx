import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, RotateCcw, Search } from 'lucide-react';
import { formatDateJakartaID } from '../../lib/articleSort';
import { resolveArticleCoverImage } from '../../data/articleStockImages';
import {
  getArticleCategorySummary,
  getVerifiedArticlePortfolio,
  normalizeArticleCategory,
} from '../portfolioData';
import { ResilientArticleImage } from '../../components/ui/ResilientArticleImage';
import type { Article } from '../../lib/articlesData';
import type { SlideRenderProps } from './EditorialShared';

/**
 * Picks up to `limit` diverse published articles across categories so the
 * exhibition proves breadth immediately without requiring search clicks.
 */
function pickDiverseShowcase(articles: Article[], limit: number): Article[] {
  const picked: Article[] = [];
  const usedSlugs = new Set<string>();
  const usedCategories = new Set<string>();

  for (const art of articles) {
    const cat = normalizeArticleCategory(art.category);
    if (!usedCategories.has(cat)) {
      usedCategories.add(cat);
      usedSlugs.add(art.slug);
      picked.push(art);
    }
    if (picked.length === limit) return picked;
  }

  for (const art of articles) {
    if (!usedSlugs.has(art.slug)) {
      usedSlugs.add(art.slug);
      picked.push(art);
    }
    if (picked.length === limit) break;
  }

  return picked;
}

export const Slide16LiveBlogSearch: React.FC<SlideRenderProps> = ({
  liveArticles,
  isLiveArticles = false,
  onOpenLightbox,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');

  const articles = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles),
    [liveArticles]
  );

  const { total: totalArticles, categories: categorySummary } = useMemo(
    () => getArticleCategorySummary(articles),
    [articles]
  );

  const filterTabs = useMemo(
    () => [
      { name: 'Semua', count: totalArticles },
      ...categorySummary.filter((c) => c.count > 0),
    ],
    [categorySummary, totalArticles]
  );

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      const cat = normalizeArticleCategory(a.category);
      if (categoryFilter !== 'Semua' && cat !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q)
      );
    });
  }, [articles, categoryFilter, searchQuery]);

  const showcaseArticles = useMemo(() => {
    if (categoryFilter === 'Semua' && !searchQuery.trim()) {
      return pickDiverseShowcase(filteredPool, 5);
    }
    return filteredPool.slice(0, 5);
  }, [filteredPool, categoryFilter, searchQuery]);

  const featured = showcaseArticles[0];
  const secondary = showcaseArticles.slice(1, 5);
  const isFiltered = categoryFilter !== 'Semua' || Boolean(searchQuery.trim());

  const openReaderPreview = (art: Article) => {
    const cat = normalizeArticleCategory(art.category);
    const formattedDate = art.publishedDate
      ? formatDateJakartaID(art.publishedDate)
      : 'Terbit';
    onOpenLightbox({
      title: art.title,
      subtitle: `${cat} · ${formattedDate} · /artikel/${art.slug}`,
      tier: isLiveArticles ? 'verified' : 'conceptual',
      image: resolveArticleCoverImage(art.coverImage, art.category, art.slug),
      bodyParagraphs: [
        art.excerpt,
        art.highlightedTip ? `Tips Inti: "${art.highlightedTip}"` : '',
      ].filter(Boolean),
      metaPairs: [
        { label: 'Kategori', value: cat },
        { label: 'Tautan Blog', value: `/artikel/${art.slug}` },
        { label: 'Sumber Data', value: isLiveArticles ? 'Live CMS' : 'Arsip Bundled' },
      ],
    });
  };

  const handleReset = () => {
    setCategoryFilter('Semua');
    setSearchQuery('');
  };

  return (
    <div className="sb-lgs-canvas sb-lgs-exhibit" data-interactive="true">
      {/* Minimal Editorial Masthead */}
      <header className="sb-lgs-head">
        <div>
          <h2 className="sb-lgs-title">Published Content Showcase</h2>
          <p className="sb-lgs-exhibit-sub">
            {totalArticles} artikel terbit ·{' '}
            {isLiveArticles ? 'Live CMS' : 'Arsip bundled'}
            {isFiltered ? ` · ${filteredPool.length} cocok` : ''}
          </p>
        </div>

        {/* Understated Inline Search */}
        <div className="sb-lgs-exhibit-search">
          <Search className="w-3.5 h-3.5 shrink-0 text-[#6B1F2B]" aria-hidden="true" />
          <label htmlFor="sb-lgs-exhibit-input" className="sr-only">
            Cari artikel terbit SobatBunda
          </label>
          <input
            id="sb-lgs-exhibit-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari topik..."
            autoComplete="off"
          />
          {isFiltered && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset filter artikel"
              className="sb-lgs-exhibit-reset"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Slim Synchronized Category Filter Strip with Consistent Counts */}
      <div className="sb-lgs-cat-strip" role="tablist" aria-label="Filter kategori artikel">
        {filterTabs.map((tab) => {
          const active = categoryFilter === tab.name;
          return (
            <button
              key={tab.name}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategoryFilter(tab.name)}
              className={`sb-lgs-cat-btn ${active ? 'is-active' : ''}`}
            >
              <span>{tab.name}</span>
              <span className="sb-lgs-cat-count portfolio-tabular">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Editorial Magazine Exhibition */}
      {showcaseArticles.length === 0 ? (
        <div className="sb-lgs-empty-state">
          <p className="sb-lgs-empty-title">
            Belum ada artikel untuk “{searchQuery}”.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="sb-lgs-empty-reset"
          >
            Tampilkan Koleksi Utama
          </button>
        </div>
      ) : (
        <div className="sb-lgs-mag-spread sb-lgs-mag-animate" key={`${categoryFilter}-${searchQuery.trim()}`}>
          {featured && (
            <article
              key={featured.slug}
              className="sb-lgs-mag-feature sb-lgs-exhibit-feature"
              style={{ '--row-idx': 0 } as React.CSSProperties}
              role="button"
              tabIndex={0}
              onClick={() => openReaderPreview(featured)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openReaderPreview(featured);
                }
              }}
            >
              <div className="sb-lgs-mag-feature-media sb-ba-img-shell">
                <ResilientArticleImage
                  coverImage={featured.coverImage}
                  category={featured.category}
                  slug={featured.slug}
                  alt={featured.coverImageAlt || featured.title}
                />
              </div>

              <div className="sb-lgs-mag-feature-body">
                <div className="sb-lgs-mag-feature-meta">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{normalizeArticleCategory(featured.category)}</span>
                </div>

                <h3 className="sb-lgs-item-title-wrap">
                  <a
                    href={`/artikel/${featured.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="sb-lgs-item-title is-feature"
                  >
                    {featured.title}
                  </a>
                </h3>

                <p className="sb-lgs-mag-feature-desc">{featured.excerpt}</p>

                <div className="sb-lgs-mag-feature-foot">
                  <a
                    href={`/artikel/${featured.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="sb-lgs-exhibit-link"
                  >
                    <span>Baca Artikel</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          )}

          <div className="sb-lgs-mag-side">
            <div className="sb-lgs-mag-grid">
              {secondary.map((art, idx) => (
                <article
                  key={art.slug}
                  className="sb-lgs-mag-card sb-lgs-mag-card-v2"
                  style={{ '--row-idx': idx + 1 } as React.CSSProperties}
                  role="button"
                  tabIndex={0}
                  onClick={() => openReaderPreview(art)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openReaderPreview(art);
                    }
                  }}
                >
                  <div className="sb-lgs-mag-card-media sb-ba-img-shell">
                    <ResilientArticleImage
                      coverImage={art.coverImage}
                      category={art.category}
                      slug={art.slug}
                      alt={art.coverImageAlt || art.title}
                    />
                  </div>
                  <div className="sb-lgs-mag-card-body">
                    <div className="sb-lgs-mag-card-cat">
                      {normalizeArticleCategory(art.category)}
                    </div>
                    <h3 className="sb-lgs-item-title-wrap">
                      <a
                        href={`/artikel/${art.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="sb-lgs-item-title"
                      >
                        {art.title}
                      </a>
                    </h3>
                    {art.excerpt && (
                      <p className="sb-lgs-mag-card-excerpt">{art.excerpt}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
