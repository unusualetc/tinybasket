import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { Article } from '../../lib/notion';
import { canonicalizeArticleCategory } from '../../lib/articlesData';
import { getArticleEditionDate } from '../../lib/articleSort';
import { formatDateID } from '../../lib/utils';
import { resolveArticleImageTitle } from '../../lib/articleImageMeta';
import { ResilientArticleImage } from './ResilientArticleImage';

interface ArticleCardProps {
  article: Article;
  featuredLayout?: boolean;
  loading?: 'lazy' | 'eager';
  onNavigate: (href: string) => void;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  featuredLayout = false,
  loading = 'lazy',
  onNavigate,
}) => {
  const articleHref = `/artikel/${article.slug}`;
  const editionDate = getArticleEditionDate(article);
  const imageTitle = resolveArticleImageTitle({
    imageTitle: article.coverImageTitle,
    articleTitle: article.title,
    slug: article.slug,
  });

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(articleHref);
  };

  if (featuredLayout) {
    return (
      <article className="relative organic-card bg-[#FFFDF8] p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center cursor-pointer group shadow-xs hover:shadow-md focus-within:ring-2 focus-within:ring-[#6B1F2B]/50 focus-within:ring-offset-2 focus-within:ring-offset-[#FFF7E8] min-w-0">
        <div className="relative z-10 lg:col-span-7 w-full rounded-2xl overflow-hidden bg-[#F7EBDA] min-w-0">
          <a
            href={articleHref}
            onClick={handleAnchorClick}
            tabIndex={-1}
            className="block w-full"
          >
            <ResilientArticleImage
              coverImage={article.coverImage}
              category={article.category}
              slug={article.slug}
              alt={article.coverImageAlt || article.title}
              title={imageTitle}
              width={1200}
              height={675}
              loading={loading}
              decoding="async"
              className="block w-full aspect-[16/9] h-auto object-cover group-hover:scale-103 transition-transform duration-200"
            />
          </a>
        </div>
        <div className="lg:col-span-5 space-y-2.5 sm:space-y-3 pr-1 sm:pr-2 min-w-0">
          {/* Clean Unboxed Metadata */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs text-[#4A2525]/70">
            <span className="font-semibold text-[#D9008B]">
              {canonicalizeArticleCategory(article.category)}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={editionDate}>{formatDateID(editionDate)}</time>
          </div>

          <h3 className="font-display text-lg sm:text-2xl lg:text-3xl font-bold text-[#6B1F2B] group-hover:text-[#D9008B] transition-colors leading-snug sm:leading-tight break-words">
            <a
              href={articleHref}
              onClick={handleAnchorClick}
              className="block after:content-[''] after:absolute after:inset-0 after:z-0"
            >
              {article.title}
            </a>
          </h3>

          <p className="text-xs sm:text-base text-[#4A2525]/80 leading-relaxed line-clamp-3 sm:line-clamp-none break-words">
            {article.excerpt}
          </p>

          <div className="pt-1.5 sm:pt-2">
            <a
              href={articleHref}
              onClick={handleAnchorClick}
              tabIndex={-1}
              aria-hidden="true"
              className="relative z-10 btn-playful inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 bg-[#FFD84D] text-[#4A2525] text-xs sm:text-sm font-semibold"
            >
              <span>Baca Cerita Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </a>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="relative organic-card bg-[#FFFDF8] p-4 flex flex-col justify-between cursor-pointer group shadow-xs hover:shadow-md focus-within:ring-2 focus-within:ring-[#6B1F2B]/50 focus-within:ring-offset-2 focus-within:ring-offset-[#FFF7E8] min-w-0">
      <div className="min-w-0">
        <div className="relative z-10 w-full rounded-2xl overflow-hidden bg-[#F7EBDA] mb-4">
          <a
            href={articleHref}
            onClick={handleAnchorClick}
            tabIndex={-1}
            className="block w-full"
          >
            <ResilientArticleImage
              coverImage={article.coverImage}
              category={article.category}
              slug={article.slug}
              alt={article.coverImageAlt || article.title}
              title={imageTitle}
              width={800}
              height={600}
              loading={loading}
              decoding="async"
              className="block w-full aspect-[4/3] h-auto object-cover group-hover:scale-105 transition-transform duration-200"
            />
          </a>
        </div>

        {/* Clean Unboxed Metadata */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A2525]/70 mb-1.5">
          <span className="font-semibold text-[#D9008B]">
            {canonicalizeArticleCategory(article.category)}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={editionDate}>{formatDateID(editionDate)}</time>
        </div>

        <h3 className="heading-card text-[#6B1F2B] group-hover:text-[#D9008B] transition-colors mb-2 break-words">
          <a
            href={articleHref}
            onClick={handleAnchorClick}
            className="block after:content-[''] after:absolute after:inset-0 after:z-0"
          >
            {article.title}
          </a>
        </h3>

        <p className="text-xs sm:text-sm text-[#4A2525]/75 line-clamp-3 leading-relaxed mb-4 break-words">
          {article.excerpt}
        </p>
      </div>

      <a
        href={articleHref}
        onClick={handleAnchorClick}
        tabIndex={-1}
        aria-hidden="true"
        className="relative z-10 pt-2 border-t border-[#4A2525]/8 flex items-center justify-between text-xs font-bold text-[#6B1F2B] group-hover:text-[#D9008B]"
      >
        <span>Baca Cerita Lengkap</span>
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
      </a>
    </article>
  );
};
