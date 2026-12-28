import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Article } from '../../lib/notion';
import { canonicalizeArticleCategory } from '../../lib/articlesData';
import { sortArticlesDescending } from '../../lib/articleSort';
import {
  BLOG_ARTICLES_PER_PAGE,
  getPaginationItems,
  paginateBlogArticles,
  type PaginationViewportMode,
} from '../../lib/articlePagination';
import { getStickyHeaderHeight } from '../../lib/articleToc';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ArticleCard } from '../ui/ArticleCard';
import { Doodle } from '../ui/Doodle';

interface ArticleListViewProps {
  articles: Article[];
  isLoading?: boolean;
  initialCategory?: string;
  onNavigate: (href: string) => void;
  onArticlesUpdated?: (articles: Article[]) => void;
}

const ARTICLES_PER_PAGE = BLOG_ARTICLES_PER_PAGE;

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function readHistoryBlogPage(): number {
  if (typeof window === 'undefined') return 1;
  const state = window.history.state as { __sbBlogPage?: unknown } | null;
  const rawPage = Number(state?.__sbBlogPage);
  return Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
}

function persistBlogPageInHistory(page: number, nextUrl?: string): void {
  if (typeof window === 'undefined') return;
  const prevState =
    window.history.state && typeof window.history.state === 'object'
      ? (window.history.state as Record<string, unknown>)
      : {};
  window.history.replaceState(
    { ...prevState, __sbBlogPage: page },
    '',
    nextUrl ?? window.location.href
  );
}

export const ArticleListView: React.FC<ArticleListViewProps> = ({
  articles,
  isLoading = false,
  initialCategory = 'Semua',
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [currentPage, setCurrentPage] = useState<number>(() => readHistoryBlogPage());
  const [paginationMode, setPaginationMode] = useState<PaginationViewportMode>('xs');
  const articleListRef = useRef<HTMLDivElement>(null);
  const pendingScrollToListRef = useRef(false);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateMode = () => {
      const w = window.innerWidth;
      if (w >= 640) {
        setPaginationMode('desktop');
      } else if (w >= 400) {
        setPaginationMode('sm');
      } else {
        setPaginationMode('xs');
      }
    };
    updateMode();
    window.addEventListener('resize', updateMode, { passive: true });
    return () => window.removeEventListener('resize', updateMode);
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setSelectedCategory(initialCategory || 'Semua');
    setCurrentPage(readHistoryBlogPage());
    pendingScrollToListRef.current = false;
  }, [initialCategory]);

  const categories = [
    'Semua',
    'Nutrisi Bayi',
    'Resep MPASI',
    'Tips Bunda',
    'Parenting',
    'Produk SobatBunda',
  ];

  const normalizedCategory =
    selectedCategory.toLowerCase() === 'resep' || selectedCategory.toLowerCase() === 'mpasi'
      ? 'Resep MPASI'
      : selectedCategory === 'Semua'
        ? 'Semua'
        : canonicalizeArticleCategory(selectedCategory);

  const filteredArticles = sortArticlesDescending(
    normalizedCategory === 'Semua'
      ? articles
      : articles.filter((a) => {
          const cat = canonicalizeArticleCategory(a.category).toLowerCase();
          const target = normalizedCategory.toLowerCase();
          if (target === 'resep mpasi') {
            return cat === 'resep mpasi' || cat === 'resep' || cat === 'mpasi';
          }
          return cat === target;
        })
  );

  const {
    featuredArticle,
    gridArticles,
    totalPages,
    activePage,
  } = paginateBlogArticles(filteredArticles, currentPage, ARTICLES_PER_PAGE);

  useIsomorphicLayoutEffect(() => {
    if (!pendingScrollToListRef.current) return;
    pendingScrollToListRef.current = false;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const listEl = articleListRef.current;
    if (!listEl) return;

    const headerHeight = getStickyHeaderHeight();
    const targetY = Math.max(
      0,
      Math.round(listEl.getBoundingClientRect().top + window.scrollY - headerHeight - 16)
    );
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, targetY);
    html.scrollTop = targetY;
    document.body.scrollTop = targetY;
    html.style.scrollBehavior = prevBehavior;
  }, [activePage]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === activePage) return;
    pendingScrollToListRef.current = true;
    setCurrentPage(newPage);
    persistBlogPageInHistory(newPage);
  };

  const paginationItems = getPaginationItems(activePage, totalPages, paginationMode);

  return (
    <div className="pt-5 pb-6 sm:pt-9 sm:pb-8 px-3 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[1240px] mx-auto min-w-0">
        <Breadcrumbs
          items={[
            { name: 'Beranda', href: '/' },
            { name: 'Blog', href: '/artikel' },
          ]}
          onNavigate={onNavigate}
        />

        {/* Editorial Hero */}
        <div className="bg-[#FCC4C4]/55 organic-panel p-6 sm:p-10 my-4 relative overflow-hidden">
          <div className="max-w-2xl relative z-10">
            <p className="text-xs font-bold text-[#6B1F2B] mb-1">
              blog dapur SobatBunda • inspirasi & nutrisi harian
            </p>
            <h1 className="heading-section text-[#6B1F2B]">
              cerita, tips, dan teman perjalanan MPASI
            </h1>
            <p className="text-sm sm:text-base text-[#4A2525]/85 mt-2.5 leading-relaxed">
              Mulai dari ide menu rumahan, cara menyajikan taburan kremesan dan abon, hingga catatan hangat untuk menemani Bunda di setiap fase makan si kecil.
            </p>
          </div>
          <Doodle
            name="apple"
            size={58}
            className="block scale-75 sm:scale-100 absolute right-3 top-2 sm:right-8 sm:top-4 rotate-12 opacity-85"
          />
          <Doodle
            name="carrot"
            size={56}
            className="block scale-75 sm:scale-100 absolute right-24 bottom-1 sm:right-36 sm:bottom-3 -rotate-12 opacity-85"
          />
        </div>

        {/* Category Filter Buttons */}
        <div
          role="tablist"
          aria-label="Filter Kategori Artikel"
          className="flex flex-wrap items-center gap-2 my-6"
        >
          {categories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  pendingScrollToListRef.current = false;
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                  const nextUrl =
                    cat === 'Semua' ? '/artikel' : `/artikel?kategori=${encodeURIComponent(cat)}`;
                  persistBlogPageInHistory(1, nextUrl);
                }}
                className={`btn-playful px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFFDF8] text-[#4A2525] hover:bg-[#BCE4F4]/60'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Featured + Asymmetric Article Grid, Loading Skeleton, or Empty State */}
        {isLoading && filteredArticles.length === 0 ? (
          <div
            aria-busy="true"
            aria-label="Memuat artikel SobatBunda"
            className="space-y-8 pb-4"
          >
            {/* Featured Article Skeleton */}
            <div className="organic-card bg-[#FFFDF8] p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-xs animate-pulse">
              <div className="lg:col-span-7 rounded-2xl aspect-16/9 bg-[#F4E6D2]" />
              <div className="lg:col-span-5 space-y-3 pr-1 sm:pr-2">
                <div className="h-3.5 w-36 rounded-full bg-[#F4E6D2]" />
                <div className="h-7 w-full rounded-xl bg-[#EFE0CA]" />
                <div className="h-7 w-4/5 rounded-xl bg-[#EFE0CA]" />
                <div className="space-y-2 pt-1">
                  <div className="h-3.5 w-full rounded-full bg-[#F6ECDC]" />
                  <div className="h-3.5 w-5/6 rounded-full bg-[#F6ECDC]" />
                </div>
                <div className="pt-2">
                  <div className="h-10 w-44 rounded-full bg-[#F4E6D2]" />
                </div>
              </div>
            </div>

            {/* 4 Regular Grid Card Skeletons (1 featured + 4 regular = 5 per page) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: Math.max(0, ARTICLES_PER_PAGE - 1) }, (_, idx) => (
                <div
                  key={`article-skeleton-${idx}`}
                  className="organic-card bg-[#FFFDF8] p-4 flex flex-col justify-between shadow-xs animate-pulse"
                >
                  <div>
                    <div className="rounded-2xl aspect-4/3 bg-[#F4E6D2] mb-4" />
                    <div className="h-3 w-28 rounded-full bg-[#F4E6D2] mb-2" />
                    <div className="h-5 w-full rounded-lg bg-[#EFE0CA] mb-1.5" />
                    <div className="h-5 w-3/4 rounded-lg bg-[#EFE0CA] mb-3" />
                    <div className="space-y-1.5 mb-4">
                      <div className="h-3 w-full rounded-full bg-[#F6ECDC]" />
                      <div className="h-3 w-5/6 rounded-full bg-[#F6ECDC]" />
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[#4A2525]/8 flex items-center justify-between">
                    <div className="h-3.5 w-28 rounded-full bg-[#F4E6D2]" />
                    <div className="h-4 w-4 rounded-full bg-[#F4E6D2]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="bg-[#FFFDF8] organic-panel p-12 text-center my-8">
            <Doodle name="flower" size={56} className="mx-auto mb-3" />
            <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
              Belum ada artikel di kategori &ldquo;{selectedCategory}&rdquo;
            </h2>
            <p className="text-sm text-[#4A2525]/75 max-w-md mx-auto mb-5">
              Nantikan artikel dan panduan MPASI terbaru seputar {selectedCategory} dari dapur SobatBunda.
            </p>
            <button
              type="button"
              onClick={() => {
                pendingScrollToListRef.current = false;
                setSelectedCategory('Semua');
                setCurrentPage(1);
                persistBlogPageInHistory(1, '/artikel');
              }}
              className="btn-playful px-6 py-2.5 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer"
            >
              Lihat Semua Artikel
            </button>
          </div>
        ) : (
          <div ref={articleListRef} className="space-y-7 sm:space-y-8 pb-0 min-w-0">
            {featuredArticle && (
              <ArticleCard
                article={featuredArticle}
                featuredLayout={true}
                onNavigate={onNavigate}
              />
            )}

            {gridArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 min-w-0">
                {gridArticles.map((art) => (
                  <ArticleCard
                    key={art.id}
                    article={art}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            )}

            {/* Compact Responsive Pagination Controls */}
            {totalPages > 1 && (
              <nav
                role="navigation"
                aria-label="Navigasi Halaman Artikel"
                className="pt-6 pb-1 sm:pt-7 sm:pb-2 flex flex-col lg:flex-row items-center justify-between gap-3 sm:gap-4 border-t border-[#4A2525]/12 w-full min-w-0"
              >
                <p className="text-xs sm:text-sm text-[#4A2525]/75 font-medium text-center lg:text-left">
                  Halaman <strong className="text-[#6B1F2B] font-bold">{activePage}</strong> dari{' '}
                  <strong className="text-[#6B1F2B] font-bold">{totalPages}</strong> ·{' '}
                  <span className="tabular-nums">{filteredArticles.length}</span> artikel
                </p>

                <div className="flex items-center justify-center gap-1 sm:gap-1.5 max-w-full">
                  {/* Tombol Sebelumnya */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage - 1)}
                    disabled={activePage <= 1}
                    className="inline-flex items-center justify-center gap-1 min-w-[36px] h-9 md:h-10 px-2 md:px-3 rounded-xl text-xs sm:text-sm font-bold bg-[#FFFDF8] hover:bg-[#FFD84D]/40 text-[#4A2525] border border-[#4A2525]/15 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs shrink-0"
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span className="hidden md:inline">Sebelumnya</span>
                  </button>

                  {/* Angka Halaman + Elipsis Dinamis */}
                  {paginationItems.map((item, idx) => {
                    if (item === 'ellipsis') {
                      return (
                        <span
                          key={`ellipsis-${idx}`}
                          aria-hidden="true"
                          className="w-5 sm:w-7 h-9 md:h-10 inline-flex items-center justify-center text-xs sm:text-sm font-bold text-[#4A2525]/55 select-none shrink-0"
                        >
                          &hellip;
                        </span>
                      );
                    }
                    const isActive = item === activePage;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={`Halaman ${item}`}
                        className={`min-w-[36px] h-9 md:min-w-[40px] md:h-10 px-1.5 rounded-xl font-display text-xs sm:text-sm font-bold tabular-nums transition-all cursor-pointer inline-flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[#6B1F2B] text-white shadow-xs'
                            : 'bg-[#FFFDF8] hover:bg-[#FCC4C4]/50 text-[#4A2525] border border-[#4A2525]/15'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}

                  {/* Tombol Selanjutnya */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage + 1)}
                    disabled={activePage >= totalPages}
                    className="inline-flex items-center justify-center gap-1 min-w-[36px] h-9 md:h-10 px-2 md:px-3 rounded-xl text-xs sm:text-sm font-bold bg-[#FFFDF8] hover:bg-[#FFD84D]/40 text-[#4A2525] border border-[#4A2525]/15 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs shrink-0"
                    aria-label="Halaman selanjutnya"
                  >
                    <span className="hidden md:inline">Selanjutnya</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
