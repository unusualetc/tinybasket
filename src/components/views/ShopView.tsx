import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, Sparkles, Filter, X, ArrowRight } from 'lucide-react';
import type { Product } from '../../data/products';
import { bundlesData } from '../../data/bundles';
import {
  filterProducts,
  babyNeedSolutions,
  unifiedFilterOptions,
  type UnifiedShopFilter,
  type ShopSortOption,
  type ShopFilterCategory,
} from '../../lib/products';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ProductCard } from '../ui/ProductCard';
import { BundleCard } from '../ui/BundleCard';
import { Doodle } from '../ui/Doodle';

interface ShopViewProps {
  initialCategory?: ShopFilterCategory;
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
  favorites?: string[];
  onToggleFavorite?: (slug: string) => void;
  initialFavoritesOnly?: boolean;
}

export const ShopView: React.FC<ShopViewProps> = ({
  initialCategory = 'semua',
  onNavigate,
  onAddToCart,
  favorites = [],
  onToggleFavorite,
  initialFavoritesOnly = false,
}) => {
  const [activeFilter, setActiveFilter] = useState<UnifiedShopFilter>(
    (initialCategory as UnifiedShopFilter) || 'semua'
  );
  const [selectedNeed, setSelectedNeed] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ShopSortOption>('urutan');
  const [onlyFavorites, setOnlyFavorites] = useState(initialFavoritesOnly);

  useEffect(() => {
    if (initialCategory) {
      setActiveFilter(initialCategory as UnifiedShopFilter);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (initialFavoritesOnly) {
      setOnlyFavorites(true);
    }
  }, [initialFavoritesOnly]);

  const rawFilteredProducts = filterProducts({
    unifiedFilter: activeFilter,
    searchQuery,
    sortBy,
  });

  const filteredProducts = onlyFavorites
    ? rawFilteredProducts.filter((p) => favorites.includes(p.slug))
    : rawFilteredProducts;

  const needCategories = [
    'Semua',
    ...Array.from(new Set(bundlesData.map((b) => b.needCategory))),
  ];

  const filteredBundles = bundlesData.filter((bundle) => {
    const matchesNeed =
      selectedNeed === 'Semua' || bundle.needCategory === selectedNeed;
    if (!searchQuery.trim()) return matchesNeed;
    const q = searchQuery.toLowerCase();
    const matchesText =
      bundle.name.toLowerCase().includes(q) ||
      bundle.needCategory.toLowerCase().includes(q) ||
      bundle.needTag.toLowerCase().includes(q) ||
      bundle.shortDescription.toLowerCase().includes(q) ||
      bundle.synergySummary.toLowerCase().includes(q);
    return matchesNeed && matchesText;
  });

  const activeFilterInfo = unifiedFilterOptions.find((f) => f.value === activeFilter);
  const activeSolutionDetail = babyNeedSolutions.find((s) => s.id === activeFilter);

  const handleFilterChange = (filterId: UnifiedShopFilter) => {
    setActiveFilter(filterId);
    if (filterId === 'semua') {
      onNavigate('/shop');
    } else if (['kremesan', 'abon', 'best-seller', 'paket'].includes(filterId)) {
      onNavigate(`/shop/${filterId}`);
    }
  };

  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[1240px] mx-auto">
        <Breadcrumbs
          items={[
            { name: 'Beranda', href: '/' },
            { name: 'Belanja Produk', href: '/shop' },
            ...(activeFilter !== 'semua'
              ? [
                  {
                    name: activeFilterInfo?.label || 'Kategori',
                    href: `/shop/${activeFilter}`,
                  },
                ]
              : []),
          ]}
          onNavigate={onNavigate}
        />

        {/* Editorial Shop Header Banner */}
        {activeFilter === 'paket' ? (
          <div className="bg-[#FFE8D6] organic-panel p-6 sm:p-10 my-4 relative overflow-hidden border border-[#4A2525]/10">
            <div className="max-w-xl relative z-10">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF8] text-[#D9008B] text-xs font-bold mb-2.5 shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bundling 3 Produk · Hemat 15%</span>
              </div>
              <h1 className="heading-section text-[#6B1F2B]">
                paket pilihan sesuai kebutuhan gizi
              </h1>
              <p className="text-sm sm:text-base text-[#4A2525]/85 mt-2 leading-relaxed">
                Kombinasi 3 varian saling dukung untuk Omega-3, Zat Besi, BB Booster, Kalsium, hingga Imunitas si kecil.
              </p>
            </div>
            <Doodle
              name="bowl"
              size={64}
              className="block scale-75 sm:scale-100 absolute right-3 top-2 sm:right-8 sm:top-4 rotate-12 opacity-85"
            />
            <Doodle
              name="heart"
              size={52}
              className="block scale-75 sm:scale-100 absolute right-24 bottom-2 sm:right-36 sm:bottom-4 -rotate-12 opacity-85"
            />
          </div>
        ) : (
          <div className="bg-[#BCE4F4]/55 organic-panel p-6 sm:p-10 my-4 relative overflow-hidden">
            <div className="max-w-2xl relative z-10">
              <h1 className="heading-section text-[#6B1F2B]">
                teman makan kaya protein hewani dari dapur SobatBunda
              </h1>
              <p className="text-sm sm:text-base text-[#4A2525]/85 mt-2.5 leading-relaxed">
                Kremesan (mulai usia 8 bulan+) &amp; Abon (mulai usia 6 bulan+) gurih bernutrisi tinggi dari protein hewani asli untuk menemani makan lahap si kecil.
              </p>
            </div>
            <Doodle
              name="fish"
              size={60}
              className="block scale-75 sm:scale-100 absolute right-3 top-2 sm:right-8 sm:top-4 rotate-12 opacity-85"
            />
            <Doodle
              name="chicken"
              size={56}
              className="block scale-75 sm:scale-100 absolute right-24 bottom-1 sm:right-36 sm:bottom-3 -rotate-12 opacity-85"
            />
          </div>
        )}

        {/* Unified Control Toolbar: Filter (Katalog + Kebutuhan) + Urutkan (A-Z, Harga, etc) + Cari */}
        <div className="bg-[#FFFDF8] organic-card p-4 sm:p-5 my-6 shadow-2xs space-y-3.5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* 1. Combined Filter Dropdown: Katalog Produk + Solusi & Kebutuhan Si Kecil */}
            <div className="md:col-span-5 relative">
              <label
                htmlFor="shop-unified-filter"
                className="text-[11px] font-bold text-[#6B1F2B] uppercase tracking-wider mb-1 flex items-center gap-1.5"
              >
                <Filter className="w-3.5 h-3.5 text-[#D9008B]" />
                <span>Pilih Kategori / Kebutuhan:</span>
              </label>
              <div className="relative">
                <select
                  id="shop-unified-filter"
                  value={activeFilter}
                  onChange={(e) =>
                    handleFilterChange(e.target.value as UnifiedShopFilter)
                  }
                  className="w-full pl-3.5 pr-8 py-2.5 rounded-xl bg-[#FFF7E8] border border-[#4A2525]/15 text-xs sm:text-sm font-semibold text-[#6B1F2B] focus:outline-none focus:ring-2 focus:ring-[#D9008B]/40 cursor-pointer appearance-none shadow-2xs"
                >
                  <optgroup label="── Katalog Produk ──">
                    {unifiedFilterOptions
                      .filter((opt) => opt.categoryGroup === 'Katalog Produk')
                      .map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="── Solusi & Kebutuhan Si Kecil ──">
                    {unifiedFilterOptions
                      .filter((opt) => opt.categoryGroup === 'Solusi & Kebutuhan MPASI')
                      .map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.badge ? `${opt.badge} ` : ''}
                          {opt.label}
                        </option>
                      ))}
                  </optgroup>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#6B1F2B]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* 2. Sort Dropdown (A-Z, Z-A, Harga, etc) */}
            <div className="md:col-span-4 relative">
              <label
                htmlFor="shop-sort"
                className="text-[11px] font-bold text-[#6B1F2B] uppercase tracking-wider mb-1 flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#D9008B]" />
                <span>Urutkan Berdasarkan:</span>
              </label>
              <div className="relative">
                <select
                  id="shop-sort"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as ShopSortOption)
                  }
                  className="w-full pl-3.5 pr-8 py-2.5 rounded-xl bg-[#FFF7E8] border border-[#4A2525]/15 text-xs sm:text-sm font-semibold text-[#6B1F2B] focus:outline-none focus:ring-2 focus:ring-[#D9008B]/40 cursor-pointer appearance-none shadow-2xs"
                >
                  <option value="urutan">Urutan Rekomendasi Katalog</option>
                  <option value="nama-az">Nama Produk: A – Z</option>
                  <option value="nama-za">Nama Produk: Z – A</option>
                  <option value="harga-rendah">Harga: Termurah ke Termahal</option>
                  <option value="harga-tinggi">Harga: Termahal ke Termurah</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#6B1F2B]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* 3. Search Box */}
            <div className="md:col-span-3 relative">
              <label
                htmlFor="shop-search"
                className="text-[11px] font-bold text-[#6B1F2B] uppercase tracking-wider mb-1 flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5 text-[#D9008B]" />
                <span>Cari Produk:</span>
              </label>
              <div className="relative">
                <input
                  id="shop-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari rasa / varian..."
                  className="w-full pl-3.5 pr-8 py-2.5 rounded-xl bg-[#FFF7E8] border border-[#4A2525]/15 text-xs sm:text-sm text-[#4A2525] focus:outline-none focus:ring-2 focus:ring-[#D9008B]/40 shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4A2525]/50 hover:text-[#6B1F2B] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Active Filter Helper Strip (if activeFilter !== 'semua' or searchQuery) */}
          {(activeFilter !== 'semua' || searchQuery) && (
            <div className="pt-2 border-t border-[#4A2525]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[#4A2525]/75">Menampilkan:</span>
                <span className="px-2.5 py-1 rounded-lg bg-[#6B1F2B] text-white font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs">
                  <span>{activeFilterInfo?.label || activeFilter}</span>
                </span>
                {activeSolutionDetail && (
                  <span className="text-[#4A2525]/80 text-[11px]">
                    — {activeSolutionDetail.description}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  handleFilterChange('semua');
                  setSearchQuery('');
                }}
                className="text-[#D9008B] font-bold hover:underline cursor-pointer inline-flex items-center gap-1 ml-auto"
              >
                <X className="w-3 h-3" />
                <span>Reset ke Semua Produk</span>
              </button>
            </div>
          )}
        </div>

        {/* Dedicated Bundling View when activeFilter === 'paket' */}
        {activeFilter === 'paket' ? (
          <div>
            {/* Need Category Filter Bar */}
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B1F2B]/80 mb-2.5 px-1">
                Filter Berdasarkan Kebutuhan Gizi Si Kecil:
              </p>
              <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                {needCategories.map((need) => {
                  const isNeedActive = selectedNeed === need;
                  return (
                    <button
                      key={need}
                      type="button"
                      onClick={() => setSelectedNeed(need)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-display font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                        isNeedActive
                          ? 'bg-[#D9008B] text-white border-[#D9008B] shadow-2xs'
                          : 'bg-[#FFFDF8] text-[#4A2525] border-[#4A2525]/12 hover:bg-[#FCC4C4]/35'
                      }`}
                    >
                      {need === 'Semua' ? 'Semua Kebutuhan (6 Paket)' : need}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bundle Count */}
            <div className="flex items-center justify-between text-xs sm:text-sm text-[#4A2525]/75 mb-5 px-1">
              <span>
                Menampilkan{' '}
                <strong className="text-[#6B1F2B] tabular-nums">
                  {filteredBundles.length}
                </strong>{' '}
                paket bundling nutrisi SobatBunda
              </span>
              {(searchQuery || selectedNeed !== 'Semua') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedNeed('Semua');
                  }}
                  className="text-[#D9008B] font-semibold hover:underline cursor-pointer"
                >
                  Reset filter paket
                </button>
              )}
            </div>

            {filteredBundles.length === 0 ? (
              <div className="bg-[#FFFDF8] organic-panel p-12 text-center my-6">
                <Doodle name="bowl" size={56} className="mx-auto mb-3" />
                <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
                  Paket belum ditemukan
                </h2>
                <p className="text-sm text-[#4A2525]/75 max-w-md mx-auto mb-6">
                  Tidak ada paket bundling yang cocok dengan pencarian Bunda saat ini.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNeed('Semua');
                    setSearchQuery('');
                  }}
                  className="btn-playful px-6 py-3 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer"
                >
                  Tampilkan Semua 6 Paket
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 pb-12">
                {filteredBundles.map((bundle) => (
                  <BundleCard
                    key={bundle.id}
                    bundle={bundle}
                    onNavigate={onNavigate}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Product Count Header */}
            <div className="flex items-center justify-between text-xs sm:text-sm text-[#4A2525]/75 mb-5 px-1">
              <span>
                Menampilkan{' '}
                <strong className="text-[#6B1F2B] tabular-nums">
                  {filteredProducts.length}
                </strong>{' '}
                varian produk SobatBunda
              </span>
              {(searchQuery || activeFilter !== 'semua') && (
                <button
                  type="button"
                  onClick={() => {
                    handleFilterChange('semua');
                    setSearchQuery('');
                  }}
                  className="text-[#D9008B] font-semibold hover:underline cursor-pointer"
                >
                  Reset semua filter
                </button>
              )}
            </div>

            {/* Product Grid or Empty State */}
            {filteredProducts.length === 0 ? (
              <div className="bg-[#FFFDF8] organic-panel p-12 text-center my-6">
                <Doodle name="spoon" size={56} className="mx-auto mb-3" />
                <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
                  Varian belum ditemukan
                </h2>
                <p className="text-sm text-[#4A2525]/75 max-w-md mx-auto mb-6">
                  Tidak ada produk yang cocok dengan filter atau kata kunci pencarian Bunda saat ini.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFilter('semua');
                    setSearchQuery('');
                  }}
                  className="btn-playful px-6 py-3 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer"
                >
                  Tampilkan Semua 12 Produk
                </button>
              </div>
            ) : (
              <div>
                <h2 className="sr-only">Daftar Produk MPASI SobatBunda</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7 pb-8">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onNavigate={onNavigate}
                      onAddToCart={onAddToCart}
                      isFavorite={favorites.includes(product.slug)}
                      onToggleFavorite={onToggleFavorite}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Helpful Callout Banner to Explore Nutrition Bundles */}
            <div className="bg-[#FFE8D6] organic-panel p-6 sm:p-8 mb-12 border border-[#4A2525]/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFFDF8] text-[#D9008B] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Lebih Hemat hingga Rp29.000 / Paket</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#6B1F2B]">
                  Bingung mengombinasikan varian untuk kebutuhan si kecil?
                </h2>
                <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
                  Lihat <strong>6 Paket Pilihan SobatBunda</strong> yang sudah dipasangkan berdasarkan sinergi gizi: <em>Omega-3 &amp; Kognitif</em>, <em>Zat Besi &amp; Cegah Anemia</em>, <em>BB Booster</em>, <em>Tulang &amp; Gigi</em>, <em>Imunitas</em>, hingga <em>Awal MPASI</em>.
                </p>
              </div>
              <a
                href="/shop/paket"
                onClick={(e) => {
                  e.preventDefault();
                  handleFilterChange('paket');
                }}
                className="btn-playful px-6 py-3.5 bg-[#6B1F2B] hover:bg-[#D9008B] text-white font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer"
              >
                <span>Lihat 6 Paket Bundling</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
