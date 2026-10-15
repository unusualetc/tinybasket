import React, { useState, useEffect } from 'react';
import type { Article } from '../../lib/notion';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ArticleCard } from '../ui/ArticleCard';
import { Doodle } from '../ui/Doodle';

interface ArticleListViewProps {
  articles: Article[];
  initialCategory?: string;
  onNavigate: (href: string) => void;
}

export const ArticleListView: React.FC<ArticleListViewProps> = ({
  articles,
  initialCategory = 'Semua',
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'Semua');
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

  const filteredArticles =
    normalizedCategory === 'Semua'
      ? articles
      : articles.filter((a) => {
          const cat = (a.category || '').toLowerCase();
          const target = normalizedCategory.toLowerCase();
          if (target === 'resep mpasi') {
            return cat === 'resep mpasi' || cat === 'resep' || cat === 'mpasi';
          }
          return cat === target;
        });

  const featuredArticle = filteredArticles[0];
  const gridArticles = filteredArticles.slice(1);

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
              blog dapur SobatBunda • terhubung dengan Notion CMS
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
              Bunda dapat menambahkan artikel baru melalui database Notion dengan mengatur status <strong>Published</strong> dan memilih kategori <strong>{selectedCategory}</strong>.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className="btn-playful px-6 py-2.5 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer"
            >
              Lihat Semua Artikel
            </button>
          </div>
        ) : (
          <div className="space-y-8 pb-14">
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
          </div>
        )}
      </div>
    </div>
  );
};
