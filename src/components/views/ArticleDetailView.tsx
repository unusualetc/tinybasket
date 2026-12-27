import React, { useEffect, useRef } from 'react';
import { ArrowLeft, ShoppingBag, ArrowRight } from 'lucide-react';
import {
  detectArticleProductMentions,
  suggestContextualCategories,
  type Article,
  type MentionedCategoryType,
} from '../../lib/notion';
import { canonicalizeArticleCategory } from '../../lib/articlesData';
import {
  getArticleEditionDate,
  sortArticlesDescending,
  toDateOnlyWIB,
} from '../../lib/articleSort';
import type { Product } from '../../data/products';
import { siteConfig } from '../../data/siteConfig';
import {
  getArticleStockFallback,
  rewriteArticleHtmlImages,
} from '../../data/articleStockImages';
import { formatDateID, formatPrice } from '../../lib/utils';
import { resolveArticleImageTitle } from '../../lib/articleImageMeta';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ArticleCard } from '../ui/ArticleCard';
import { Doodle } from '../ui/Doodle';
import { ResilientArticleImage } from '../ui/ResilientArticleImage';

interface ArticleDetailViewProps {
  article?: Article;
  isLoading?: boolean;
  allArticles: Article[];
  allProducts: Product[];
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
}

export const ArticleDetailView: React.FC<ArticleDetailViewProps> = ({
  article,
  isLoading = false,
  allArticles,
  allProducts,
  onNavigate,
  onAddToCart,
}) => {
  const articleBodyRef = useRef<HTMLDivElement | null>(null);
  const articleHtml = article?.contentHtml || '';
  const articleCategory = article?.category;
  const articleSlug = article?.slug;

  useEffect(() => {
    const container = articleBodyRef.current;
    if (!container || !articleHtml) return;

    const fallbackSrc = getArticleStockFallback(articleCategory, articleSlug);
    const images = Array.from(container.querySelectorAll('img'));
    const retries = new WeakMap<HTMLImageElement, number>();
    const timers: number[] = [];
    const cleanups: Array<() => void> = [];

    for (const img of images) {
      const originalSrc = img.getAttribute('src') || '';
      if (!originalSrc) continue;

      const handleError = () => {
        const count = retries.get(img) ?? 0;
        if (count < 1) {
          retries.set(img, count + 1);
          const timerId = window.setTimeout(() => {
            if (!img.isConnected) return;
            img.src = originalSrc;
          }, 700);
          timers.push(timerId);
          return;
        }
        if (fallbackSrc && img.getAttribute('src') !== fallbackSrc) {
          img.src = fallbackSrc;
        }
      };

      img.addEventListener('error', handleError);
      cleanups.push(() => img.removeEventListener('error', handleError));
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [articleHtml, articleCategory, articleSlug]);

  if (!article && isLoading) {
    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div
          aria-busy="true"
          aria-label="Memuat artikel"
          className="max-w-[1100px] mx-auto animate-pulse"
        >
          <div className="h-5 w-48 rounded-full bg-[#F4E6D2] mb-4" />
          <div className="bg-[#FFFDF8] organic-panel p-5 sm:p-10 lg:p-14 shadow-xs">
            <div className="max-w-3xl mx-auto text-center space-y-4 mb-8">
              <div className="h-4 w-56 mx-auto rounded-full bg-[#F4E6D2]" />
              <div className="h-9 w-full rounded-xl bg-[#EFE0CA]" />
              <div className="h-9 w-3/4 mx-auto rounded-xl bg-[#EFE0CA]" />
              <div className="h-4 w-5/6 mx-auto rounded-full bg-[#F6ECDC]" />
            </div>
            <div className="rounded-2xl sm:rounded-3xl aspect-16/9 max-w-4xl mx-auto mb-8 bg-[#F4E6D2]" />
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="h-4 w-full rounded-full bg-[#F6ECDC]" />
              <div className="h-4 w-11/12 rounded-full bg-[#F6ECDC]" />
              <div className="h-4 w-4/5 rounded-full bg-[#F6ECDC]" />
              <div className="h-4 w-full rounded-full bg-[#F6ECDC]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="py-20 px-4 text-center max-w-xl mx-auto">
        <Doodle name="spoon" size={60} className="mx-auto mb-3" />
        <h1 className="heading-section text-[#6B1F2B] mb-2">
          Artikel Tidak Ditemukan
        </h1>
        <p className="text-sm text-[#4A2525]/80 mb-6">
          Maaf Bunda, halaman artikel yang dicari belum tersedia.
        </p>
        <a
          href="/artikel"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/artikel');
          }}
          className="btn-playful px-6 py-3 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer inline-block"
        >
          Kembali ke Semua Artikel
        </a>
      </div>
    );
  }

  // Detect specific variant keywords AND generic SobatBunda product lines ("Abon Bayi", "Kremesan").
  // Avoid guessing unmentioned flavor SKUs when the article only mentions the product category generally.
  const detection = detectArticleProductMentions(
    `${article.title} ${article.excerpt} ${article.contentHtml} ${article.highlightedTip || ''}`
  );
  const hasDirectProductMatch = detection.isDirectMatch;
  const mentionedCategories: MentionedCategoryType[] = hasDirectProductMatch
    ? detection.mentionedCategories
    : suggestContextualCategories(article);
  const maxProductSlots = Math.max(0, 4 - mentionedCategories.length);
  const mentionedProducts = detection.productSlugs
    .map((slug) => allProducts.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, maxProductSlots);
  const hasAnyCompanionItems =
    mentionedProducts.length > 0 || mentionedCategories.length > 0;
  const sortedPool = sortArticlesDescending(
    allArticles.filter((a) => a.slug !== article.slug)
  );
  const canonicalCurrentCat = canonicalizeArticleCategory(article.category);
  const sameCategoryPool = sortedPool.filter(
    (a) => canonicalizeArticleCategory(a.category) === canonicalCurrentCat
  );
  const relatedArticles = sortArticlesDescending(
    sameCategoryPool.length >= 3
      ? sameCategoryPool.slice(0, 3)
      : [
          ...sameCategoryPool,
          ...sortedPool.filter(
            (a) => canonicalizeArticleCategory(a.category) !== canonicalCurrentCat
          ),
        ].slice(0, 3)
  );

  const handleArticleBodyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
      <div className="max-w-[1100px] mx-auto">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Blog', href: '/artikel' },
              { name: article.title, href: `/artikel/${article.slug}` },
            ]}
            onNavigate={onNavigate}
          />
          <a
            href="/artikel"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/artikel');
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6B1F2B] hover:text-[#D9008B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Blog</span>
          </a>
        </div>

        {/* Premium Editorial Magazine Header */}
        <article className="bg-[#FFFDF8] organic-panel p-5 sm:p-10 lg:p-14 shadow-xs">
          <header className="max-w-3xl mx-auto text-center space-y-3 sm:space-y-4 mb-6 sm:mb-8">
            {/* Clean Unboxed Metadata */}
            {(() => {
              const editionDate = getArticleEditionDate(article);
              const hasSeparateEdition = Boolean(
                article.scheduledDate &&
                  toDateOnlyWIB(article.scheduledDate) !== toDateOnlyWIB(article.publishedDate)
              );
              return (
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-sm text-[#4A2525]/75">
                  <span className="font-bold text-[#D9008B]">
                    {canonicalizeArticleCategory(article.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Oleh {article.author}</span>
                  <span aria-hidden="true">·</span>
                  {hasSeparateEdition ? (
                    <>
                      <span>Edisi {formatDateID(editionDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Diterbitkan{' '}
                        <time dateTime={article.publishedDate}>
                          {formatDateID(article.publishedDate)}
                        </time>
                      </span>
                    </>
                  ) : (
                    <time dateTime={article.publishedDate}>
                      {formatDateID(article.publishedDate)}
                    </time>
                  )}
                </div>
              );
            })()}

            <h1 className="font-display text-xl sm:text-3xl lg:text-[40px] font-bold text-[#6B1F2B] leading-snug sm:leading-tight text-balance">
              {article.title}
            </h1>

            <p className="text-xs sm:text-base lg:text-lg text-[#4A2525]/80 leading-relaxed">
              {article.excerpt}
            </p>
          </header>

          {/* Hero Image */}
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden aspect-16/9 max-w-4xl mx-auto mb-6 sm:mb-10 bg-[#FFF7E8] shadow-xs">
            <ResilientArticleImage
              coverImage={article.coverImage}
              category={article.category}
              slug={article.slug}
              alt={article.coverImageAlt || article.title}
              title={resolveArticleImageTitle({
                imageTitle: article.coverImageTitle,
                articleTitle: article.title,
                slug: article.slug,
              })}
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Highlighted Bunda Tip Callout */}
          {article.highlightedTip && (
            <aside className="max-w-2xl mx-auto my-6 sm:my-8 p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#FFF6CC] border-2 border-[#FFD84D] flex items-start gap-3 sm:gap-4">
              <Doodle name="star" size={32} className="shrink-0 mt-0.5" />
              <p className="text-xs sm:text-base text-[#4A2525] font-medium leading-relaxed">
                {article.highlightedTip}
              </p>
            </aside>
          )}

          {/* Rendered Notion HTML Content */}
          <div
            ref={articleBodyRef}
            onClick={handleArticleBodyClick}
            className="max-w-2xl mx-auto space-y-4 sm:space-y-5 text-[13.5px] sm:text-[16.5px] text-[#4A2525]/90 leading-relaxed [&_h2]:font-display [&_h2]:text-lg sm:[&_h2]:text-2xl [&_h2]:text-[#6B1F2B] [&_h2]:pt-3 sm:[&_h2]:pt-4 [&_h3]:font-display [&_h3]:text-base sm:[&_h3]:text-xl [&_h3]:text-[#6B1F2B] [&_h3]:pt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_a]:text-[#D9008B] [&_a]:underline [&_a]:font-medium hover:[&_a]:text-[#6B1F2B] [&_blockquote]:p-4 sm:[&_blockquote]:p-5 [&_blockquote]:rounded-2xl [&_blockquote]:bg-[#FCC4C4]/30 [&_blockquote]:font-display [&_blockquote]:text-sm sm:[&_blockquote]:text-lg [&_blockquote]:text-[#6B1F2B] [&_.notion-callout]:my-5 [&_.notion-callout]:p-4 sm:[&_.notion-callout]:p-5 [&_.notion-callout]:rounded-2xl [&_.notion-callout]:bg-[#FFF6CC] [&_.notion-callout]:border-2 [&_.notion-callout]:border-[#FFD84D] [&_.notion-callout]:text-[#4A2525] [&_.notion-callout]:font-medium [&_.article-references]:mt-8 [&_.article-references]:pt-5 [&_.article-references]:border-t [&_.article-references]:border-[#4A2525]/12 [&_.article-references]:text-xs sm:[&_.article-references]:text-sm"
            dangerouslySetInnerHTML={{
              __html: rewriteArticleHtmlImages(
                article.contentHtml,
                article.category,
                article.slug,
                article.title
              ),
            }}
          />

          {/* Tags as Clean Unboxed Text with Separators */}
          {article.tags.length > 0 && (
            <div className="max-w-2xl mx-auto mt-10 pt-6 border-t border-[#4A2525]/10 text-xs text-[#4A2525]/70">
              <span className="font-semibold text-[#6B1F2B] mr-2">Topik:</span>
              {article.tags.join(' · ')}
            </div>
          )}

          {/* Compact Related / Mentioned Products Strip */}
          {hasAnyCompanionItems && (
            <div className="max-w-2xl mx-auto mt-6 pt-5 border-t border-[#4A2525]/10">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#6B1F2B] mb-3">
                {hasDirectProductMatch
                  ? 'teman makan yang disebutkan di artikel ini'
                  : 'rekomendasi teman makan untuk topik ini'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {mentionedProducts.map((prod) => {
                  const defaultSize = prod.weightOptions[0]?.label || '80g';
                  return (
                    <div
                      key={prod.id}
                      className="p-2.5 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/10 flex items-center justify-between gap-2.5 hover:border-[#6B1F2B]/30 transition-colors"
                    >
                      <a
                        href={`/product/${prod.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/product/${prod.slug}`);
                        }}
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer group"
                      >
                        <img
                          src={prod.image}
                          alt={prod.name}
                          title={prod.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#FFFDF8] border border-[#4A2525]/8"
                        />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold text-[#D9008B] leading-tight">
                            {prod.categoryDisplay} · {prod.weight}
                          </span>
                          <span className="font-display text-xs sm:text-sm font-bold text-[#6B1F2B] group-hover:text-[#D9008B] leading-snug block truncate">
                            {prod.variantLabel}
                          </span>
                          <span className="block text-[11px] font-semibold text-[#052C65] tabular-nums mt-0.5">
                            Mulai {formatPrice(prod.price)}
                          </span>
                        </div>
                      </a>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAddToCart(prod, 1, defaultSize)}
                          aria-label={`Tambah ${prod.name} ke Tas`}
                          title={`Tambah ${prod.name} (${defaultSize}) ke Tas`}
                          className="btn-playful px-2.5 py-1.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>+ Tas</span>
                        </button>
                        <a
                          href={`/product/${prod.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/product/${prod.slug}`);
                          }}
                          aria-label={`Lihat ${prod.name}`}
                          className="p-1.5 rounded-xl text-[#6B1F2B] hover:bg-[#FCC4C4]/40 cursor-pointer inline-flex items-center justify-center"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}

                {mentionedCategories.map((cat) => {
                  const categoryProducts = allProducts.filter((p) => p.category === cat);
                  const minPrice =
                    categoryProducts.length > 0
                      ? Math.min(...categoryProducts.map((p) => p.price))
                      : 38000;
                  const isAbon = cat === 'abon';
                  const href = isAbon ? '/shop/abon' : '/shop/kremesan';
                  const image = isAbon
                    ? siteConfig.abonCategoryImage
                    : siteConfig.kremesanCategoryImage;
                  const topLabel = isAbon
                    ? `${categoryProducts.length || 2} Varian · 50g & 100g (6M+)`
                    : `${categoryProducts.length || 10} Varian · 80g & 125g (8M+)`;
                  const title = isAbon ? 'Abon Bayi SobatBunda' : 'Kremesan SobatBunda';

                  return (
                    <div
                      key={`category-${cat}`}
                      className="p-2.5 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/10 flex items-center justify-between gap-2.5 hover:border-[#6B1F2B]/30 transition-colors"
                    >
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(href);
                        }}
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer group"
                      >
                        <img
                          src={image}
                          alt={title}
                          title={title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#FFFDF8] border border-[#4A2525]/8"
                        />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold text-[#D9008B] leading-tight">
                            {topLabel}
                          </span>
                          <span className="font-display text-xs sm:text-sm font-bold text-[#6B1F2B] group-hover:text-[#D9008B] leading-snug block truncate">
                            {title}
                          </span>
                          <span className="block text-[11px] font-semibold text-[#052C65] tabular-nums mt-0.5">
                            Mulai {formatPrice(minPrice)}
                          </span>
                        </div>
                      </a>

                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(href);
                        }}
                        className="btn-playful px-2.5 py-1.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>Lihat Varian</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </article>

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <section className="mt-12 pb-12">
            <h2 className="heading-section text-[#6B1F2B] mb-6">
              baca juga cerita lainnya
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((rel) => (
                <ArticleCard
                  key={rel.id}
                  article={rel}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
