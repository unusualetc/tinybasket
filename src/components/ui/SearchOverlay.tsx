import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { getAllProducts } from '../../lib/products';
import type { Article } from '../../lib/notion';
import { formatPrice } from '../../lib/utils';
import {
  getArticleStockFallback,
  resolveArticleCoverImage,
} from '../../data/articleStockImages';
import { Doodle } from './Doodle';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
  articles: Article[];
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  isOpen,
  onClose,
  onNavigate,
  articles,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const allProducts = getAllProducts();

  const matchedProducts = trimmed
    ? allProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.variantLabel.toLowerCase().includes(trimmed) ||
          p.categoryDisplay.toLowerCase().includes(trimmed) ||
          p.shortDescription.toLowerCase().includes(trimmed) ||
          p.badge.toLowerCase().includes(trimmed) ||
          p.ageRange.toLowerCase().includes(trimmed) ||
          p.nutritionFacts.benefitSummary.toLowerCase().includes(trimmed) ||
          p.nutritionFacts.keyNutrients.some((n) => n.toLowerCase().includes(trimmed)) ||
          p.ingredients.some((ing) => ing.toLowerCase().includes(trimmed))
      )
    : allProducts.slice(0, 4);

  const matchedArticles = trimmed
    ? articles.filter(
        (a) =>
          a.title.toLowerCase().includes(trimmed) ||
          a.category.toLowerCase().includes(trimmed) ||
          a.excerpt.toLowerCase().includes(trimmed) ||
          a.tags.some((t) => t.toLowerCase().includes(trimmed)) ||
          (a.highlightedTip && a.highlightedTip.toLowerCase().includes(trimmed))
      )
    : articles.slice(0, 3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Produk dan Artikel SobatBunda"
      className="fixed inset-0 z-50 bg-[#4A2525]/60 backdrop-blur-xs flex items-start justify-center p-4 sm:p-8 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#FFF7E8] organic-panel p-6 sm:p-8 shadow-2xl relative my-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <Doodle name="spoon" size={32} />
            <h2 className="font-display text-2xl text-[#6B1F2B]">
              Cari di Dapur SobatBunda
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="w-10 h-10 rounded-full bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mb-3">
          <Search className="w-5 h-5 text-[#4A2525]/60 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari varian, nutrisi, resep, atau kendala MPASI..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#4A2525]/15 text-[#4A2525] placeholder:text-[#4A2525]/50 text-base focus:border-[#D9008B]"
          />
        </div>

        {/* Popular Search Keywords */}
        <div className="flex flex-wrap items-center gap-1.5 mb-6 text-xs text-[#4A2525]/75">
          <span className="font-semibold text-[#6B1F2B]">Populer:</span>
          {['Booster BB', 'GTM', 'Zat Besi', 'Omega-3', 'Abon Bayi', 'Kalsium', '6 Bulan'].map(
            (tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="bg-white hover:bg-[#FFD84D]/40 text-[#4A2525] px-2.5 py-1 rounded-full border border-[#4A2525]/12 transition-colors cursor-pointer text-[11px] font-medium"
              >
                {tag}
              </button>
            )
          )}
        </div>

        {/* Empty State when no results match */}
        {trimmed && matchedProducts.length === 0 && matchedArticles.length === 0 ? (
          <div className="text-center py-10 px-4 bg-[#FFFDF8] rounded-3xl">
            <Doodle name="bowl" size={52} className="mx-auto mb-3" />
            <p className="font-display text-xl text-[#6B1F2B] mb-1">
              Belum ketemu yang Bunda cari
            </p>
            <p className="text-sm text-[#4A2525]/75 mb-5">
              Coba kata kunci lain seperti <strong>Kremesan</strong>, <strong>Abon</strong>, atau <strong>MPASI</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('/shop');
              }}
              className="btn-playful px-5 py-2.5 bg-[#FFD84D] text-[#4A2525] text-sm cursor-pointer"
            >
              Lihat Semua Produk
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Products Column */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-lg text-[#6B1F2B]">
                  {trimmed ? `Produk (${matchedProducts.length})` : 'Produk Pilihan'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('/shop');
                  }}
                  className="text-xs font-semibold text-[#D9008B] hover:underline cursor-pointer"
                >
                  Semua (12)
                </button>
              </div>
              <div className="space-y-2.5">
                {matchedProducts.slice(0, 5).map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/product/${product.slug}`);
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-[#FFFDF8] hover:bg-[#BCE4F4]/35 transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-semibold text-[#4A2525] truncate">
                        {product.name}
                      </div>
                      <div className="text-xs text-[#4A2525]/70 truncate">
                        {product.categoryDisplay} · {formatPrice(product.price)}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#6B1F2B] shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Articles Column */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-lg text-[#6B1F2B]">
                  {trimmed ? `Artikel MPASI (${matchedArticles.length})` : 'Panduan & Cerita'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('/artikel');
                  }}
                  className="text-xs font-semibold text-[#D9008B] hover:underline cursor-pointer"
                >
                  Semua Artikel
                </button>
              </div>
              <div className="space-y-2.5">
                {matchedArticles.map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/artikel/${article.slug}`);
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-[#FFFDF8] hover:bg-[#FCC4C4]/35 transition-colors flex items-start gap-3 cursor-pointer"
                  >
                    <img
                      src={resolveArticleCoverImage(article.coverImage, article.category, article.slug)}
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const img = e.currentTarget;
                        const fallback = getArticleStockFallback(article.category, article.slug);
                        if (img.dataset.fallbackApplied !== '1' && fallback) {
                          img.dataset.fallbackApplied = '1';
                          img.src = fallback;
                        }
                      }}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-[#D9008B] font-semibold">
                        {article.category}
                      </div>
                      <div className="font-display text-sm font-semibold text-[#4A2525] line-clamp-2">
                        {article.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
