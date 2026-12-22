import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, RotateCcw, Search, Sparkles } from 'lucide-react';
import { formatDateJakartaID } from '../../lib/articleSort';
import {
  DEFAULT_SEARCH_QUERY,
  rankTopPublishedArticles,
  type ScoredPortfolioArticle,
} from '../articleQualityScore';
import { ResilientArticleImage } from '../../components/ui/ResilientArticleImage';
import type { SlideRenderProps } from './EditorialShared';

function renderHeadlineWords(text: string): React.ReactNode {
  return text.split(' ').map((word, idx, arr) => (
    <React.Fragment key={`${word}-${idx}`}>
      <span className="maskword">
        <span>{word}</span>
      </span>
      {idx < arr.length - 1 ? ' ' : null}
    </React.Fragment>
  ));
}

function buildArticleBreakdownLightbox(item: ScoredPortfolioArticle, rank: number) {
  const { article, breakdown, totalScore, derivedFocusKeyword, metaDescription } = item;
  const formattedDate = article.publishedDate
    ? formatDateJakartaID(article.publishedDate)
    : 'Terbit Aktif';

  return {
    title: article.title,
    subtitle: `Peringkat Internal #${rank} · Skor Kualitas Konten ${totalScore}/100 · /artikel/${article.slug}`,
    tier: 'verified' as const,
    image: item.resolvedCover,
    bodyParagraphs: [
      `Meta Description: "${metaDescription}"`,
      `Rincian Skor Internal (${totalScore}/100): Kelengkapan Editorial ${breakdown.completeness}/30 · Kedalaman Artikel ${breakdown.depth}/20 (~${item.wordCountEstimate} kata, ${item.headingCount} subjudul H2/H3) · Kebaruan ${breakdown.freshness}/15 · Kejelasan Keyword ${breakdown.keywordClarity}/15 · Tautan Internal & CTA ${breakdown.ctaInternalLinks}/10 (${item.internalLinkCount} tautan/SKU) · Kualitas Visual ${breakdown.visualQuality}/10.`,
      article.highlightedTip
        ? `Kutipan Inti Dapur: "${article.highlightedTip}"`
        : 'Peringkat ini merupakan evaluasi kualitas editorial internal SobatBunda, bukan posisi pencarian Google aktual.',
    ],
    metaPairs: [
      { label: 'Focus Keyword', value: derivedFocusKeyword },
      {
        label: 'Slug & Tanggal',
        value: `/artikel/${article.slug} · ${formattedDate}`,
      },
      {
        label: 'Referensi & Status',
        value: `${item.referenceCount} rujukan · ${article.status} (${article.source})`,
      },
    ],
  };
}

export const Slide16LiveBlogSearch: React.FC<SlideRenderProps> = ({
  liveArticles,
  onOpenLightbox,
  isActive,
  visitEpoch,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>(DEFAULT_SEARCH_QUERY);
  const [hasCustomQuery, setHasCustomQuery] = useState<boolean>(false);
  const [typedQuery, setTypedQuery] = useState<string>(DEFAULT_SEARCH_QUERY);
  const [isAutoTyping, setIsAutoTyping] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');

  const categories = useMemo(() => {
    const published = liveArticles.filter(
      (a) => !a.status || ['published', 'done'].includes(a.status.trim().toLowerCase())
    );
    return ['Semua', ...Array.from(new Set(published.map((a) => a.category).filter(Boolean)))];
  }, [liveArticles]);

  const categoryPool = useMemo(() => {
    if (categoryFilter === 'Semua') return liveArticles;
    return liveArticles.filter((a) => a.category === categoryFilter);
  }, [liveArticles, categoryFilter]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isActive) {
      setIsAutoTyping(false);
      return;
    }

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || hasCustomQuery) {
      setTypedQuery(hasCustomQuery ? searchQuery : DEFAULT_SEARCH_QUERY);
      setIsAutoTyping(false);
      return;
    }

    let intervalId: number | undefined;
    let charIdx = 0;
    setTypedQuery('');
    setIsAutoTyping(true);

    const startTimeout = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        charIdx += 1;
        setTypedQuery(DEFAULT_SEARCH_QUERY.slice(0, charIdx));
        if (charIdx >= DEFAULT_SEARCH_QUERY.length) {
          if (intervalId !== undefined) window.clearInterval(intervalId);
          setIsAutoTyping(false);
        }
      }, 28);
    }, 200);

    return () => {
      window.clearTimeout(startTimeout);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [isActive, visitEpoch, hasCustomQuery, searchQuery]);

  const rankingQuery = hasCustomQuery ? searchQuery : DEFAULT_SEARCH_QUERY;

  const { totalPublishedCount } = useMemo(
    () => rankTopPublishedArticles(liveArticles, 5, DEFAULT_SEARCH_QUERY),
    [liveArticles]
  );

  const { topResults, matchedCount, isFilteredQuery } = useMemo(
    () => rankTopPublishedArticles(categoryPool, 5, rankingQuery),
    [categoryPool, rankingQuery]
  );

  const featuredResult = topResults[0];
  const secondaryResults = topResults.slice(1, 5);

  const handleQueryChange = (value: string) => {
    setHasCustomQuery(true);
    setIsAutoTyping(false);
    setSearchQuery(value);
    setTypedQuery(value);
  };

  const handleResetQuery = () => {
    setHasCustomQuery(false);
    setIsAutoTyping(false);
    setCategoryFilter('Semua');
    setSearchQuery(DEFAULT_SEARCH_QUERY);
    setTypedQuery(DEFAULT_SEARCH_QUERY);
  };

  const openScoringLogicModal = () => {
    onOpenLightbox({
      title: 'Cara Kerja Auto-Ranking Kualitas Artikel',
      subtitle:
        'Peringkat editorial internal berbasis metadata aktual blog SobatBunda (bukan posisi SERP Google aktual)',
      tier: 'verified',
      bodyParagraphs: [
        'Setiap kali artikel baru berstatus Published ditambahkan di blog SobatBunda, sistem menghitung skor kualitas 0–100 secara otomatis dari enam sinyal terukur tanpa metrik trafik atau impresi fiktif.',
        'Bobot penilaian internal meliputi: (1) Kelengkapan Editorial 30 poin (judul, meta description optimal, cover image, focus keyword, slug SEO bersih); (2) Kedalaman Konten 20 poin (jumlah kata, struktur H2/H3, tips inti, rujukan ilmiah); (3) Kebaruan Tanggal Terbit 15 poin; (4) Keselarasan Keyword 15 poin; (5) Kesiapan Tautan Produk & Internal Link 10 poin; (6) Kualitas Visual & Alt Text 10 poin.',
        'Artikel baru dengan kualitas lebih tinggi akan otomatis menempati posisi teratas dan menggeser artikel berskor lebih rendah.',
      ],
      metaPairs: [
        {
          label: 'Sumber Data Live',
          value: `${totalPublishedCount} artikel terbit aktif`,
        },
        {
          label: 'Sifat Peringkat',
          value: 'Internal Editorial Score (Non-SERP)',
        },
        {
          label: 'Transparansi Data',
          value: 'Zero hardcoded rank · Zero mock analytics',
        },
      ],
    });
  };

  const renderMagazineCard = (item: ScoredPortfolioArticle, rank: number) => {
    const isHighlightBlue = rank % 2 === 1;
    return (
      <article
        key={item.article.slug}
        className="sb-lgs-mag-card"
        style={{ '--row-idx': rank - 1 } as React.CSSProperties}
        role="button"
        tabIndex={0}
        onClick={() => onOpenLightbox(buildArticleBreakdownLightbox(item, rank))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenLightbox(buildArticleBreakdownLightbox(item, rank));
          }
        }}
      >
        <div className="sb-lgs-mag-card-media">
          <ResilientArticleImage
            coverImage={item.resolvedCover}
            category={item.article.category}
            slug={item.article.slug}
            alt={item.article.coverImageAlt || item.article.title}
          />
          <span className="sb-lgs-rank portfolio-tabular">#{rank}</span>
        </div>

        <div className="sb-lgs-mag-card-body">
          <div className="sb-lgs-mag-card-cat">{item.article.category}</div>
          <h3 className="sb-lgs-item-title-wrap">
            <a
              href={`/artikel/${item.article.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="sb-lgs-item-title"
            >
              {item.article.title}
            </a>
          </h3>

          <div className="sb-lgs-kw-row">
            <span
              className={`sb-lgs-item-kw ${
                isHighlightBlue ? 'is-ink-blue' : 'is-ink-pink'
              }`}
            >
              <span className="sb-lgs-kw-ink" aria-hidden="true" />
              <span className="sb-lgs-kw-text">{item.derivedFocusKeyword}</span>
            </span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="sb-lgs-canvas" data-interactive="true">
      {/* Header Zone */}
      <header className="sb-lgs-head">
        <div className="sb-lgs-head-left">
          <div className="sb-lgs-eyebrow">03 / CONTENT HUB · {totalPublishedCount} ARTIKEL TERBIT</div>
          <h2 className="sb-lgs-title">{renderHeadlineWords('Our Published Reading Corner')}</h2>
        </div>

        <div className="sb-lgs-head-right">
          <span className="sb-lgs-live-meta portfolio-tabular">
            Live · {topResults.length} / {totalPublishedCount} artikel terbit
          </span>
          <button
            type="button"
            onClick={openScoringLogicModal}
            className="sb-lgs-logic-link"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quality Formula</span>
          </button>
        </div>
      </header>

      {/* Search Bar + Category Filter */}
      <div className="sb-lgs-search-shell">
        <div className={`sb-lgs-search-bar ${isAutoTyping ? 'is-typing' : ''}`}>
          <div className="sb-lgs-google-brand" aria-hidden="true">
            <span className="dot dot-blue" />
            <span className="dot dot-pink" />
            <span className="dot dot-cream" />
            <span className="dot dot-navy" />
          </div>

          <Search className="sb-lgs-search-icon" aria-hidden="true" />

          <label htmlFor="sb-lgs-query-input" className="sr-only">
            Cari artikel blog SobatBunda
          </label>
          <input
            id="sb-lgs-query-input"
            type="text"
            value={hasCustomQuery ? searchQuery : typedQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Ketik topik MPASI, zat besi, GTM, atau resep..."
            className="sb-lgs-search-input"
            autoComplete="off"
          />

          {isAutoTyping && <span className="sb-lgs-typing-caret" aria-hidden="true" />}

          {((hasCustomQuery &&
            searchQuery.trim().toLowerCase() !== DEFAULT_SEARCH_QUERY) ||
            categoryFilter !== 'Semua') && (
            <button
              type="button"
              onClick={handleResetQuery}
              className="sb-lgs-reset-link"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="sb-lgs-meta-bar">
          <div className="sb-lgs-cat-strip" role="tablist" aria-label="Filter kategori artikel">
            {categories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`sb-lgs-cat-btn ${active ? 'is-active' : ''}`}
                >
                  {cat === 'Produk Teman Mama' ? 'Produk' : cat}
                </button>
              );
            })}
          </div>
          <p className="sb-lgs-search-caption">
            {isFilteredQuery
              ? `${topResults.length} dari ${matchedCount} artikel cocok · kurasi kualitas internal`
              : 'Kurasi bacaan terbaik blog SobatBunda — klik judul untuk baca langsung.'}
          </p>
        </div>
      </div>

      {/* Main Results: Cozy Asymmetric Magazine Reading Spread */}
      {topResults.length === 0 ? (
        <div className="sb-lgs-empty-state">
          <p className="sb-lgs-empty-title">
            Tidak ada artikel terbit yang cocok dengan “{searchQuery}”.
          </p>
          <button
            type="button"
            onClick={handleResetQuery}
            className="sb-lgs-empty-reset"
          >
            Kembalikan 5 Artikel Teratas
          </button>
        </div>
      ) : (
        <div className="sb-lgs-mag-spread">
          {/* Featured Showcase Card (#1) */}
          {featuredResult && (
            <article
              key={featuredResult.article.slug}
              className="sb-lgs-mag-feature"
              style={{ '--row-idx': 0 } as React.CSSProperties}
              role="button"
              tabIndex={0}
              onClick={() => onOpenLightbox(buildArticleBreakdownLightbox(featuredResult, 1))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenLightbox(buildArticleBreakdownLightbox(featuredResult, 1));
                }
              }}
            >
              {/* Playful Corner Book/Sparkle Doodle */}
              <svg
                viewBox="0 0 60 60"
                className="sb-lgs-feature-doodle"
                aria-hidden="true"
              >
                <path
                  d="M36 6 L39 16 L49 19 L39 22 L36 32 L33 22 L23 19 L33 16 Z"
                  fill="#FCC4C4"
                  stroke="#6B1F2B"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <circle cx="15" cy="42" r="4" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" />
              </svg>

              <div className="sb-lgs-mag-feature-media">
                <ResilientArticleImage
                  coverImage={featuredResult.resolvedCover}
                  category={featuredResult.article.category}
                  slug={featuredResult.article.slug}
                  alt={featuredResult.article.coverImageAlt || featuredResult.article.title}
                />
                <span className="sb-lgs-rank is-feature portfolio-tabular">#1</span>
              </div>

              <div className="sb-lgs-mag-feature-body">
                <div className="sb-lgs-mag-feature-meta">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{featuredResult.article.category}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Pilihan Kualitas #1</span>
                </div>

                <h3 className="sb-lgs-item-title-wrap">
                  <a
                    href={`/artikel/${featuredResult.article.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="sb-lgs-item-title is-feature"
                  >
                    {featuredResult.article.title}
                  </a>
                </h3>

                <p className="sb-lgs-mag-feature-desc">{featuredResult.metaDescription}</p>

                <div className="sb-lgs-mag-feature-foot">
                  <span className="sb-lgs-item-kw is-ink-blue">
                    <span className="sb-lgs-kw-ink" aria-hidden="true" />
                    <span className="sb-lgs-kw-text">{featuredResult.derivedFocusKeyword}</span>
                  </span>
                  <span className="sb-lgs-mag-hint">Bedah skor kualitas ↗</span>
                </div>
              </div>
            </article>
          )}

          {/* Staggered 2x2 Reading Grid (#2-#5) */}
          <div className="sb-lgs-mag-side">
            <div className="sb-lgs-mag-grid">
              {secondaryResults.map((item, idx) => renderMagazineCard(item, idx + 2))}
            </div>
            <p className="sb-lgs-col-note-inline">
              Judul artikel membuka halaman blog langsung — klik badan kartu untuk membedah skor kualitas.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
