import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Article } from '../../lib/notion';
import { sortArticlesDescending } from '../../lib/articleSort';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ArticleCard } from '../ui/ArticleCard';
import { Doodle } from '../ui/Doodle';

interface ArticleListViewProps {
  articles: Article[];
  initialCategory?: string;
  onNavigate: (href: string) => void;
  onArticlesUpdated?: (articles: Article[]) => void;
}

const ARTICLES_PER_PAGE = 6;

export const ArticleListView: React.FC<ArticleListViewProps> = ({
  articles,
  initialCategory = 'Semua',
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [currentPage, setCurrentPage] = useState(1);
  const articleListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'Semua');
    setCurrentPage(1);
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
      : selectedCategory;

  const filteredArticles = sortArticlesDescending(
    normalizedCategory === 'Semua'
      ? articles
      : articles.filter((a) => {
          const cat = (a.category || '').toLowerCase();
          const target = normalizedCategory.toLowerCase();
          if (target === 'resep mpasi') {
            return cat === 'resep mpasi' || cat === 'resep' || cat === 'mpasi';
          }
          return cat === target;
        })
  );

  const totalPages = Math.ceil(filteredArticles.length / ARTICLES_PER_PAGE) || 1;
  const activePage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (activePage - 1) * ARTICLES_PER_PAGE;
  const currentArticles = filteredArticles.slice(startIndex, startIndex + ARTICLES_PER_PAGE);

  const isFirstPage = activePage === 1;
  const featuredArticle = isFirstPage ? currentArticles[0] : null;
  const gridArticles = isFirstPage ? currentArticles.slice(1) : currentArticles;

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    if (typeof window !== 'undefined') {
      articleListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[1240px] mx-auto">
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
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                  if (typeof window !== 'undefined') {
                    const nextUrl =
                      cat === 'Semua' ? '/artikel' : `/artikel?kategori=${encodeURIComponent(cat)}`;
                    window.history.replaceState({}, '', nextUrl);
                  }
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

        {/* Featured + Asymmetric Article Grid or Empty State */}
        {filteredArticles.length === 0 ? (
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
                setSelectedCategory('Semua');
                setCurrentPage(1);
              }}
              className="btn-playful px-6 py-2.5 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer"
            >
              Lihat Semua Artikel
            </button>
          </div>
        ) : (
          <div ref={articleListRef} className="space-y-8 pb-14 scroll-mt-24">
            {featuredArticle && (
              <ArticleCard
                article={featuredArticle}
                featuredLayout={true}
                onNavigate={onNavigate}
              />
            )}

            {gridArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {gridArticles.map((art) => (
                  <ArticleCard
                    key={art.id}
                    article={art}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav
                role="navigation"
                aria-label="Navigasi Halaman Artikel"
                className="pt-8 pb-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#4A2525]/12"
              >
                <p className="text-xs sm:text-sm text-[#4A2525]/75 font-medium">
                  Menampilkan halaman <strong className="text-[#6B1F2B] font-bold">{activePage}</strong> dari{' '}
                  <strong className="text-[#6B1F2B] font-bold">{totalPages}</strong> ({filteredArticles.length} artikel)
                </p>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {/* Tombol Sebelumnya */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage - 1)}
                    disabled={activePage <= 1}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#FFFDF8] hover:bg-[#FFD84D]/40 text-[#4A2525] border border-[#4A2525]/15 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs"
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                  </button>

                  {/* Angka Halaman */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const isActive = pageNum === activePage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl font-display text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center ${
                          isActive
                            ? 'bg-[#6B1F2B] text-white shadow-xs scale-105'
                            : 'bg-[#FFFDF8] hover:bg-[#FCC4C4]/50 text-[#4A2525] border border-[#4A2525]/15'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  {/* Tombol Selanjutnya */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage + 1)}
                    disabled={activePage >= totalPages}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#FFFDF8] hover:bg-[#FFD84D]/40 text-[#4A2525] border border-[#4A2525]/15 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-2xs"
                    aria-label="Halaman selanjutnya"
                  >
                    <span className="hidden sm:inline">Selanjutnya</span>
                    <ChevronRight className="w-4 h-4" />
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
