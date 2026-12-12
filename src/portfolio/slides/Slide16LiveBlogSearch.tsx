import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, Sparkles } from 'lucide-react';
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

  // Coordinated signature typing animation on slide entrance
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

  // Keep ranking stable on DEFAULT_SEARCH_QUERY while signature typing plays
  const rankingQuery = hasCustomQuery ? searchQuery : DEFAULT_SEARCH_QUERY;

  const { topResults, totalPublishedCount, matchedCount, isFilteredQuery } = useMemo(
    () => rankTopPublishedArticles(liveArticles, 5, rankingQuery),
    [liveArticles, rankingQuery]
  );

  const leftColumnResults = topResults.slice(0, 3);
  const rightColumnResults = topResults.slice(3, 5);

  const handleQueryChange = (value: string) => {
    setHasCustomQuery(true);
    setIsAutoTyping(false);
    setSearchQuery(value);
    setTypedQuery(value);
  };

  const handleResetQuery = () => {
    setHasCustomQuery(false);
    setIsAutoTyping(false);
    setSearchQuery(DEFAULT_SEARCH_QUERY);
    setTypedQuery(DEFAULT_SEARCH_QUERY);
  };

  const openScoringLogicModal = () => {
    onOpenLightbox({
      title: 'Cara Kerja Auto-Ranking Kualitas Artikel',
      subtitle:
        'Peringkat editorial internal berbasis metadata aktual Notion CMS & repositori artikel (bukan posisi SERP Google aktual)',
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

  const renderResultItem = (item: ScoredPortfolioArticle, rank: number) => {
    const isHighlightBlue = rank % 2 === 1;
    return (
      <article
        key={item.article.slug}
        className="sb-lgs-item"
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
        <div className="sb-lgs-thumb-wrap">
          <div className="sb-lgs-thumb-mask">
            <ResilientArticleImage
              coverImage={item.resolvedCover}
              category={item.article.category}
              slug={item.article.slug}
              alt={item.article.coverImageAlt || item.article.title}
            />
          </div>
          <span className="sb-lgs-rank portfolio-tabular">#{rank}</span>
        </div>

        <div className="sb-lgs-item-body">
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

          <p className="sb-lgs-item-desc">{item.metaDescription}</p>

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
      {/* Header Zone: Single-line desktop headline + quiet formula action */}
      <header className="sb-lgs-head">
        <div className="sb-lgs-head-left">
          <div className="sb-lgs-eyebrow">PASCA-UTS · CONTENT MARKETING: BLOG</div>
          <h2 className="sb-lgs-title">{renderHeadlineWords('Little reads. Big impact.')}</h2>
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

      {/* One Prominent Editorial Google-Inspired Search Bar */}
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

          {hasCustomQuery &&
            searchQuery.trim().toLowerCase() !== DEFAULT_SEARCH_QUERY && (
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

        <p className="sb-lgs-search-caption">
          {isFilteredQuery
            ? `Menampilkan ${topResults.length} dari ${matchedCount} artikel cocok — peringkat editorial internal SobatBunda.`
            : 'Peringkat editorial internal berdasarkan kelengkapan & kualitas konten SobatBunda — bukan posisi pencarian Google aktual.'}
        </p>
      </div>

      {/* Main Results: Balanced Two-Column Editorial List */}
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
        <div className="sb-lgs-results-grid">
          <div className="sb-lgs-col">
            {leftColumnResults.map((item, idx) => renderResultItem(item, idx + 1))}
          </div>

          <div className="sb-lgs-col">
            {rightColumnResults.map((item, idx) => renderResultItem(item, idx + 4))}

            {/* Balanced 6th slot: Quiet Editorial Guidance Note */}
            <aside className="sb-lgs-col-note">
              <div className="sb-lgs-note-title">Kurasi Otomatis Blog SobatBunda</div>
              <p className="sb-lgs-note-copy">
                Judul artikel membuka halaman live di blog. Klik area baris untuk melihat rincian evaluasi kualitas konten.
              </p>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
};
