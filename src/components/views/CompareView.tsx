import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ShoppingBag,
  Sparkles,
  Check,
  ArrowRight,
  Scale,
  ChevronDown,
} from 'lucide-react';
import type { Product } from '../../data/products';
import { formatPrice } from '../../lib/utils';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { Doodle } from '../ui/Doodle';

interface CompareViewProps {
  products: Product[];
  initialSlugA?: string;
  initialSlugB?: string;
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
}

type SortCriterion =
  | 'default'
  | 'protein'
  | 'iron'
  | 'calcium'
  | 'zinc'
  | 'energy';

const QUICK_PAIRS: {
  label: string;
  subtitle: string;
  slugA: string;
  slugB: string;
  slugC: string;
  bg: string;
}[] = [
  {
    label: 'BB Booster & Kalori',
    subtitle: 'Otak Sapi vs Bebek',
    slugA: 'kremesan-otak-sapi',
    slugB: 'kremesan-bebek',
    slugC: 'kremesan-daging-sapi',
    bg: '#FFF6CC',
  },
  {
    label: 'Tinggi Zat Besi (Fe)',
    subtitle: 'Hati Ayam vs Daging Sapi',
    slugA: 'kremesan-hati-ayam',
    slugB: 'kremesan-daging-sapi',
    slugC: 'kremesan-ikan-lele',
    bg: '#FFE8D6',
  },
  {
    label: 'Omega-3 & Otak',
    subtitle: 'Ikan Kembung vs Tenggiri',
    slugA: 'kremesan-ikan-kembung',
    slugB: 'kremesan-ikan-tenggiri',
    slugC: 'kremesan-teri-nasi',
    bg: '#E3F5FC',
  },
  {
    label: 'Kalsium & Albumin',
    subtitle: 'Teri Nasi vs Ikan Gabus',
    slugA: 'kremesan-teri-nasi',
    slugB: 'kremesan-ikan-gabus',
    slugC: 'kremesan-ikan-lele',
    bg: '#E2F7E1',
  },
  {
    label: 'Abon Ekstra Halus',
    subtitle: 'Abon Ayam vs Abon Ikan Lele',
    slugA: 'abon-ayam',
    slugB: 'abon-ikan-lele',
    slugC: 'kremesan-ayam-kampung',
    bg: '#F3E8FF',
  },
];

const getPrimaryFocusLabel = (slug: string): string => {
  switch (slug) {
    case 'kremesan-ikan-kembung':
    case 'kremesan-ikan-tenggiri':
      return 'Otak & DHA (Omega-3)';
    case 'kremesan-hati-ayam':
    case 'kremesan-daging-sapi':
      return 'Tinggi Zat Besi (Cegah Anemia)';
    case 'kremesan-otak-sapi':
    case 'kremesan-bebek':
      return 'BB Booster & Lemak Baik';
    case 'kremesan-teri-nasi':
      return 'Tinggi Kalsium Tulang & Gigi';
    case 'kremesan-ikan-gabus':
    case 'kremesan-ikan-lele':
    case 'kremesan-ayam-kampung':
      return 'Albumin & Daya Tahan Tubuh';
    case 'abon-ayam':
    case 'abon-ikan-lele':
      return 'Protein Padat Serat Halus';
    default:
      return 'Protein Hewani MPASI';
  }
};

const getTextureLabel = (category: 'kremesan' | 'abon'): string => {
  return category === 'kremesan'
    ? 'Renyah lembut, mudah lumer di bubur'
    : 'Serat ekstra halus selembut kapas';
};

export const CompareView: React.FC<CompareViewProps> = ({
  products,
  initialSlugA,
  initialSlugB,
  onNavigate,
  onAddToCart,
}) => {
  const initialA = initialSlugA || products[0]?.slug || 'kremesan-ikan-kembung';
  const defaultSecondSlug = products[1]?.slug || 'kremesan-hati-ayam';
  const initialB =
    initialSlugB ||
    (initialA === defaultSecondSlug
      ? products[0]?.slug || 'kremesan-ikan-kembung'
      : defaultSecondSlug);

  const [slugA, setSlugA] = useState<string>(initialA);
  const [slugB, setSlugB] = useState<string>(initialB);
  const [slugC, setSlugC] = useState<string>(
    products[3]?.slug || 'kremesan-otak-sapi'
  );
  const [selectedSize, setSelectedSize] = useState<'80g' | '125g'>('80g');
  const [tableCategory, setTableCategory] = useState<'semua' | 'kremesan' | 'abon'>(
    'semua'
  );
  const [sortBy, setSortBy] = useState<SortCriterion>('default');
  const [quickDropdownOpen, setQuickDropdownOpen] = useState(false);

  useEffect(() => {
    if (initialSlugA && products.some((p) => p.slug === initialSlugA)) {
      setSlugA(initialSlugA);
      if (!initialSlugB && initialSlugA === slugB) {
        const fallback = products.find((p) => p.slug !== initialSlugA);
        if (fallback) setSlugB(fallback.slug);
      }
    }
    if (initialSlugB && products.some((p) => p.slug === initialSlugB)) {
      setSlugB(initialSlugB);
    }
  }, [initialSlugA, initialSlugB, products]);

  const productA = useMemo(
    () => products.find((p) => p.slug === slugA) || products[0],
    [products, slugA]
  );
  const productB = useMemo(
    () => products.find((p) => p.slug === slugB) || products[1] || products[0],
    [products, slugB]
  );
  const productC = useMemo(
    () => products.find((p) => p.slug === slugC) || products[2] || products[0],
    [products, slugC]
  );

  const comparedPair = [productA, productB];
  const comparedTrio = [productA, productB, productC];

  const formatDecimal = (val: number) => String(val).replace('.', ',');

  const getPackOption = (product: Product, size: '80g' | '125g') => {
    const directMatch = product.weightOptions.find((w) => w.label === size);
    if (directMatch) return directMatch;
    // For Abon with 50g & 100g options:
    if (size === '125g') {
      return product.weightOptions[1] || product.weightOptions[0];
    }
    return product.weightOptions[0];
  };

  const getPriceForSize = (product: Product, size: '80g' | '125g') => {
    const opt = getPackOption(product, size);
    return opt ? opt.price : product.price;
  };

  const getPackSizeLabel = (product: Product, size: '80g' | '125g') => {
    const opt = getPackOption(product, size);
    return opt ? opt.label : size;
  };

  // Filtered & sorted list for the 12-product comparison matrix
  const matrixProducts = useMemo(() => {
    const list = products.filter((p) =>
      tableCategory === 'semua' ? true : p.category === tableCategory
    );

    return [...list].sort((a, b) => {
      if (sortBy === 'protein') {
        return b.nutritionFacts.proteinGram - a.nutritionFacts.proteinGram;
      }
      if (sortBy === 'iron') {
        return b.nutritionFacts.ironPercentAKG - a.nutritionFacts.ironPercentAKG;
      }
      if (sortBy === 'calcium') {
        return (
          b.nutritionFacts.calciumPercentAKG - a.nutritionFacts.calciumPercentAKG
        );
      }
      if (sortBy === 'zinc') {
        return b.nutritionFacts.zincPercentAKG - a.nutritionFacts.zincPercentAKG;
      }
      if (sortBy === 'energy') {
        return b.nutritionFacts.energyKcal - a.nutritionFacts.energyKcal;
      }
      return a.order - b.order;
    });
  }, [products, tableCategory, sortBy]);

  const getMaxInList = (
    items: Product[],
    getter: (p: Product) => number
  ): number => {
    return Math.max(...items.map(getter));
  };

  const numericMetrics = [
    {
      title: 'Energi per Saji (10g)',
      getNum: (p: Product) => p.nutritionFacts.energyKcal,
      renderVal: (p: Product) => `${p.nutritionFacts.energyKcal} kkal`,
      maxRef: 65,
    },
    {
      title: 'Protein Hewani (10g)',
      getNum: (p: Product) => p.nutritionFacts.proteinGram,
      renderVal: (p: Product) =>
        `${formatDecimal(p.nutritionFacts.proteinGram)} g`,
      maxRef: 5.0,
    },
    {
      title: 'Lemak Baik (10g)',
      getNum: (p: Product) => p.nutritionFacts.totalFatGram,
      renderVal: (p: Product) =>
        `${formatDecimal(p.nutritionFacts.totalFatGram)} g`,
      maxRef: 4.5,
    },
    {
      title: 'Zat Besi (% AKG Bayi)',
      getNum: (p: Product) => p.nutritionFacts.ironPercentAKG,
      renderVal: (p: Product) => `${p.nutritionFacts.ironPercentAKG}% AKG`,
      maxRef: 25,
    },
    {
      title: 'Kalsium (% AKG Bayi)',
      getNum: (p: Product) => p.nutritionFacts.calciumPercentAKG,
      renderVal: (p: Product) => `${p.nutritionFacts.calciumPercentAKG}% AKG`,
      maxRef: 30,
    },
    {
      title: 'Seng / Zinc (% AKG Bayi)',
      getNum: (p: Product) => p.nutritionFacts.zincPercentAKG,
      renderVal: (p: Product) => `${p.nutritionFacts.zincPercentAKG}% AKG`,
      maxRef: 22,
    },
  ];

  return (
    <div className="py-4 sm:py-10 px-3.5 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[1240px] mx-auto space-y-5 sm:space-y-9">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="hidden sm:block">
            <Breadcrumbs
              items={[
                { name: 'Beranda', href: '/' },
                { name: 'Bandingkan Varian Produk', href: '/bandingkan' },
              ]}
              onNavigate={onNavigate}
            />
          </div>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-0 sm:py-0 rounded-full sm:rounded-none bg-[#FFFDF8] sm:bg-transparent border border-[#4A2525]/12 sm:border-0 text-xs sm:text-sm font-bold text-[#6B1F2B] hover:text-[#D9008B] shadow-2xs sm:shadow-none cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Kembali</span>
          </a>

          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/shop');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF8] border border-[#4A2525]/12 text-xs sm:text-sm font-bold text-[#D9008B] hover:bg-[#FCC4C4]/30 shadow-2xs cursor-pointer"
          >
            <span>Ke Belanja</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Hero Header Banner */}
        <div className="bg-[#BCE4F4]/60 organic-panel p-4 sm:p-8 relative overflow-hidden">
          <Doodle
            name="fish"
            size={50}
            className="block scale-75 sm:scale-100 absolute top-2 right-2 sm:top-5 sm:right-10 rotate-12 opacity-85"
          />

          <div className="max-w-2xl relative z-10 space-y-1.5 sm:space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFDF8] text-[#052C65] text-[11px] sm:text-xs font-bold shadow-2xs">
              <Scale className="w-3.5 h-3.5 text-[#D9008B]" />
              <span>Bandingkan Gizi &amp; Manfaat</span>
            </div>
            <h1 className="heading-section text-[#6B1F2B]">
              bandingkan varian SobatBunda
            </h1>
            <p className="text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
              Pilih 2 varian di bawah untuk melihat perbandingan nilai gizi per takaran saji (10g) secara berdampingan.
            </p>
          </div>
        </div>

        {/* Quick Preset Comparison Pairs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-xs sm:text-sm font-bold text-[#6B1F2B] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#D9008B]" />
              <span>Rekomendasi Perbandingan Cepat:</span>
            </span>
          </div>

          {/* Mobile View: Colorful Custom Dropdown for all 5 preset categories */}
          <div className="sm:hidden relative z-30">
            {(() => {
              const activePair = QUICK_PAIRS.find(
                (p) => p.slugA === slugA && p.slugB === slugB
              );
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setQuickDropdownOpen((prev) => !prev)}
                    aria-expanded={quickDropdownOpen}
                    style={{
                      backgroundColor: activePair ? activePair.bg : '#FFF6CC',
                    }}
                    className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#6B1F2B] flex items-center justify-between gap-2 text-left shadow-2xs transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold text-[#6B1F2B] leading-tight">
                        {activePair
                          ? activePair.label
                          : 'Pilih Kategori Perbandingan (5 Pilihan)'}
                      </div>
                      <div className="text-[11px] text-[#4A2525]/80 mt-0.5 truncate">
                        {activePair
                          ? activePair.subtitle
                          : 'Ketuk untuk memilih rekomendasi pasangan produk'}
                      </div>
                    </div>
                    <span className="w-7 h-7 rounded-xl bg-[#FFFDF8]/80 flex items-center justify-center text-[#6B1F2B] shrink-0">
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          quickDropdownOpen ? 'rotate-180 text-[#D9008B]' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {quickDropdownOpen && (
                    <div className="mt-2 p-2 rounded-2xl bg-[#FFFDF8] border-2 border-[#6B1F2B]/20 shadow-lg space-y-1.5">
                      {QUICK_PAIRS.map((pair) => {
                        const isCurrent =
                          slugA === pair.slugA && slugB === pair.slugB;
                        return (
                          <button
                            key={pair.label}
                            type="button"
                            onClick={() => {
                              setSlugA(pair.slugA);
                              setSlugB(pair.slugB);
                              setSlugC(pair.slugC);
                              setQuickDropdownOpen(false);
                            }}
                            style={{ backgroundColor: pair.bg }}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 border-2 transition-all cursor-pointer ${
                              isCurrent
                                ? 'border-[#6B1F2B] shadow-2xs'
                                : 'border-transparent hover:border-[#6B1F2B]/30'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-display text-xs font-bold text-[#6B1F2B] leading-tight">
                                {pair.label}
                              </div>
                              <div className="text-[11px] text-[#4A2525]/80 mt-0.5">
                                {pair.subtitle}
                              </div>
                            </div>
                            {isCurrent && (
                              <span className="w-5 h-5 rounded-full bg-[#6B1F2B] text-white flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Desktop View: 5-Column Preset Cards */}
          <div className="hidden sm:grid sm:grid-cols-5 gap-2 pb-1">
            {QUICK_PAIRS.map((pair) => {
              const isCurrent =
                slugA === pair.slugA && slugB === pair.slugB;
              return (
                <button
                  key={pair.label}
                  type="button"
                  onClick={() => {
                    setSlugA(pair.slugA);
                    setSlugB(pair.slugB);
                    setSlugC(pair.slugC);
                  }}
                  style={{ backgroundColor: pair.bg }}
                  className={`p-2.5 sm:p-3 rounded-2xl text-left border-2 transition-all cursor-pointer ${
                    isCurrent
                      ? 'border-[#6B1F2B] shadow-2xs'
                      : 'border-transparent hover:border-[#6B1F2B]/30'
                  }`}
                >
                  <div className="font-display text-xs sm:text-sm font-bold text-[#6B1F2B] leading-tight">
                    {pair.label}
                  </div>
                  <div className="text-[11px] text-[#4A2525]/75 mt-0.5 truncate">
                    {pair.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* =====================================================================
            SECTION 1: INTERACTIVE SIDE-BY-SIDE HEAD-TO-HEAD COMPARATOR
        ===================================================================== */}
        <section className="bg-[#FFFDF8] organic-panel p-3.5 sm:p-8 shadow-2xs space-y-4 sm:space-y-5">
          {/* Header & Pack Size Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#4A2525]/10">
            <div>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#6B1F2B] leading-snug">
                Perbandingan Berdampingan
              </h2>
              <p className="text-[11px] sm:text-sm text-[#4A2525]/75">
                Takaran saji 10g (±1,5 sdm) · Ketuk nama varian untuk mengganti
              </p>
            </div>

            <div className="inline-flex items-center justify-between sm:justify-start gap-1.5 bg-[#FFF7E8] p-1 rounded-xl border border-[#4A2525]/10 self-start sm:self-auto">
              <span className="text-[11px] font-bold text-[#4A2525]/75 px-2">
                Harga Kemasan:
              </span>
              {(['80g', '125g'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selectedSize === sz
                      ? 'bg-[#6B1F2B] text-white'
                      : 'text-[#4A2525]/75 hover:text-[#6B1F2B]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Product Selector Cards (2 Equal Columns on Mobile, 3 on Desktop) */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5 items-stretch">
            {[
              {
                slotLabel: 'Produk 1',
                value: slugA,
                onChange: setSlugA,
                product: productA,
                hideOnMobile: false,
              },
              {
                slotLabel: 'Produk 2',
                value: slugB,
                onChange: setSlugB,
                product: productB,
                hideOnMobile: false,
              },
              {
                slotLabel: 'Produk 3',
                value: slugC,
                onChange: setSlugC,
                product: productC,
                hideOnMobile: true,
              },
            ].map((slot) => (
              <div
                key={slot.slotLabel}
                className={`${
                  slot.hideOnMobile ? 'hidden lg:flex' : 'flex'
                } flex-col justify-between rounded-2xl p-2.5 sm:p-4 border border-[#4A2525]/10`}
                style={{ backgroundColor: slot.product.colors.cardBg }}
              >
                <div className="space-y-2">
                  {/* Dropdown Selector */}
                  <select
                    aria-label={`Pilih ${slot.slotLabel}`}
                    value={slot.value}
                    onChange={(e) => slot.onChange(e.target.value)}
                    className="w-full px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl bg-[#FFFDF8] border border-[#4A2525]/20 font-display text-xs sm:text-sm font-bold text-[#6B1F2B] focus:outline-none cursor-pointer shadow-2xs truncate"
                  >
                    <optgroup label="Kremesan Bayi (10 Varian)">
                      {products
                        .filter((p) => p.category === 'kremesan')
                        .map((p) => (
                          <option key={p.slug} value={p.slug}>
                            {p.variantLabel} (Kremesan)
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Abon Bayi (2 Varian)">
                      {products
                        .filter((p) => p.category === 'abon')
                        .map((p) => (
                          <option key={p.slug} value={p.slug}>
                            {p.variantLabel} (Abon)
                          </option>
                        ))}
                    </optgroup>
                  </select>

                  {/* Product Thumbnail with Overlaid Category Badge */}
                  <a
                    href={`/product/${slot.product.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/product/${slot.product.slug}`);
                    }}
                    className="cursor-pointer group block"
                  >
                    <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-[#FFFDF8] mb-2 shadow-2xs">
                      <span
                        style={{
                          backgroundColor: slot.product.colors.badgeBg,
                          color: slot.product.colors.badgeText,
                        }}
                        className="absolute top-1.5 left-1.5 z-10 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold shadow-2xs"
                      >
                        {slot.product.category === 'kremesan' ? 'Kremesan' : 'Abon'}
                      </span>
                      <img
                        src={slot.product.image}
                        alt={slot.product.name}
                        referrerPolicy="no-referrer"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <h3 className="font-display text-sm sm:text-lg font-bold text-[#6B1F2B] leading-tight group-hover:text-[#D9008B] truncate">
                      {slot.product.variantLabel}
                    </h3>
                  </a>
                </div>

                {/* Stacked Clean Price Block (Never collides horizontally on mobile) */}
                <div className="pt-2 mt-2 border-t border-[#4A2525]/10 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
                  <span className="text-[10px] sm:text-xs text-[#4A2525]/70">
                    Kemasan {getPackSizeLabel(slot.product, selectedSize)}
                  </span>
                  <span className="font-display text-sm sm:text-lg font-bold text-[#D9008B] tabular-nums">
                    {formatPrice(getPriceForSize(slot.product, selectedSize))}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Numeric Nutrition Metric Rows with Visual Progress Bars */}
          <div className="space-y-2 pt-1">
            {numericMetrics.map((metric) => {
              const maxMobile = getMaxInList(comparedPair, metric.getNum);
              const maxDesktop = getMaxInList(comparedTrio, metric.getNum);

              return (
                <div
                  key={metric.title}
                  className="rounded-2xl bg-[#FFF7E8] p-2.5 sm:p-3.5 border border-[#4A2525]/8"
                >
                  <div className="text-[11px] sm:text-xs font-bold text-[#6B1F2B] text-center sm:text-left mb-2">
                    {metric.title}
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-5 items-stretch">
                    {[
                      { prod: productA, hideMobile: false },
                      { prod: productB, hideMobile: false },
                      { prod: productC, hideMobile: true },
                    ].map((col, idx) => {
                      const valNum = metric.getNum(col.prod);
                      const isWinnerMobile = valNum === maxMobile;
                      const isWinnerDesktop = valNum === maxDesktop;
                      const barPct = Math.min(
                        100,
                        Math.round((valNum / metric.maxRef) * 100)
                      );

                      return (
                        <div
                          key={`${metric.title}-${col.prod.slug}-${idx}`}
                          className={`${
                            col.hideMobile ? 'hidden lg:flex' : 'flex'
                          } flex-col justify-between rounded-xl bg-[#FFFDF8] p-2.5 sm:px-3.5 sm:py-2.5 border ${
                            isWinnerMobile || isWinnerDesktop
                              ? 'border-[#55A64B]/50 bg-[#E2F7E1]/30'
                              : 'border-[#4A2525]/6'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display text-xs sm:text-base font-bold text-[#052C65] tabular-nums whitespace-nowrap">
                              {metric.renderVal(col.prod)}
                            </span>

                            {isWinnerMobile && (
                              <span className="lg:hidden inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#55A64B] text-white text-[9px] font-bold shrink-0">
                                <Check className="w-2.5 h-2.5" />
                                <span>Unggul</span>
                              </span>
                            )}
                            {isWinnerDesktop && (
                              <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#55A64B] text-white text-[10px] font-bold shrink-0">
                                <Check className="w-3 h-3" />
                                <span>Tertinggi</span>
                              </span>
                            )}
                          </div>

                          {/* Visual Mini Bar */}
                          <div className="w-full h-1.5 rounded-full bg-[#4A2525]/8 overflow-hidden mt-1.5">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isWinnerMobile || isWinnerDesktop
                                  ? 'bg-[#55A64B]'
                                  : 'bg-[#052C65]/45'
                              }`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Qualitative Comparison Rows (Fokus Manfaat, Nutrisi Unggulan, Tekstur) */}
            <div className="rounded-2xl bg-[#FFF7E8] p-2.5 sm:p-3.5 border border-[#4A2525]/8">
              <div className="text-[11px] sm:text-xs font-bold text-[#6B1F2B] text-center sm:text-left mb-2">
                Fokus Manfaat Utama
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-5 items-stretch">
                {[
                  { prod: productA, hideMobile: false },
                  { prod: productB, hideMobile: false },
                  { prod: productC, hideMobile: true },
                ].map((col, idx) => (
                  <div
                    key={`focus-${col.prod.slug}-${idx}`}
                    className={`${
                      col.hideMobile ? 'hidden lg:flex' : 'flex'
                    } items-center rounded-xl bg-[#FFFDF8] p-2.5 sm:px-3.5 sm:py-2.5 border border-[#4A2525]/6 text-[11px] sm:text-sm font-bold text-[#6B1F2B] leading-snug`}
                  >
                    {getPrimaryFocusLabel(col.prod.slug)}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF7E8] p-2.5 sm:p-3.5 border border-[#4A2525]/8">
              <div className="text-[11px] sm:text-xs font-bold text-[#6B1F2B] text-center sm:text-left mb-2">
                Keunggulan Gizi Spesifik
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-5 items-stretch">
                {[
                  { prod: productA, hideMobile: false },
                  { prod: productB, hideMobile: false },
                  { prod: productC, hideMobile: true },
                ].map((col, idx) => (
                  <div
                    key={`nutrients-${col.prod.slug}-${idx}`}
                    className={`${
                      col.hideMobile ? 'hidden lg:flex' : 'flex'
                    } flex-col justify-center gap-1 rounded-xl bg-[#FFFDF8] p-2.5 sm:px-3.5 sm:py-2.5 border border-[#4A2525]/6`}
                  >
                    {col.prod.nutritionFacts.keyNutrients.map((kn) => (
                      <div
                        key={kn}
                        className="flex items-start gap-1 text-[11px] sm:text-xs font-medium text-[#4A2525] leading-tight"
                      >
                        <span className="text-[#55A64B] font-bold shrink-0">•</span>
                        <span>{kn}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF7E8] p-2.5 sm:p-3.5 border border-[#4A2525]/8">
              <div className="text-[11px] sm:text-xs font-bold text-[#6B1F2B] text-center sm:text-left mb-2">
                Karakter Tekstur
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-5 items-stretch">
                {[
                  { prod: productA, hideMobile: false },
                  { prod: productB, hideMobile: false },
                  { prod: productC, hideMobile: true },
                ].map((col, idx) => (
                  <div
                    key={`texture-${col.prod.slug}-${idx}`}
                    className={`${
                      col.hideMobile ? 'hidden lg:flex' : 'flex'
                    } items-center rounded-xl bg-[#FFFDF8] p-2.5 sm:px-3.5 sm:py-2.5 border border-[#4A2525]/6 text-[11px] sm:text-xs text-[#4A2525]/85 leading-snug`}
                  >
                    {getTextureLabel(col.prod.category)}
                  </div>
                ))}
              </div>
            </div>

            {/* Aligned Action Buttons at Bottom of Head-to-Head */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5 pt-2">
              {[
                { prod: productA, hideMobile: false },
                { prod: productB, hideMobile: false },
                { prod: productC, hideMobile: true },
              ].map((col, idx) => (
                <div
                  key={`actions-${col.prod.slug}-${idx}`}
                  className={`${
                    col.hideMobile ? 'hidden lg:flex' : 'flex'
                  } flex-col sm:flex-row gap-2`}
                >
                  <button
                    type="button"
                    onClick={() => onAddToCart(col.prod, 1, selectedSize)}
                    className="btn-playful w-full sm:flex-1 py-2.5 px-3 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                    <span>+ Tas ({selectedSize})</span>
                  </button>
                  <a
                    href={`/product/${col.prod.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/product/${col.prod.slug}`);
                    }}
                    className="btn-playful w-full sm:w-auto py-2 sm:py-2.5 px-3 bg-[#FFF7E8] hover:bg-[#6B1F2B] text-[#6B1F2B] hover:text-white border border-[#4A2525]/15 font-display text-xs sm:text-sm font-semibold inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
                  >
                    Lihat Detail
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 2: ALL 12 VARIANTS COMPARISON
            - Mobile (< md): Clean Scannable Comparison Cards (No horizontal overflow!)
            - Desktop (>= md): Full Comparison Matrix Table
        ===================================================================== */}
        <section className="bg-[#FFFDF8] organic-panel p-3.5 sm:p-8 shadow-2xs space-y-4 sm:space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 pb-3.5 border-b border-[#4A2525]/10">
            <div>
              <p className="text-xs font-bold text-[#D9008B] mb-0.5">
                daftar lengkap 12 varian
              </p>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#6B1F2B]">
                Urutkan &amp; Bandingkan Semua Varian
              </h2>
              <p className="text-xs sm:text-sm text-[#4A2525]/75 mt-0.5">
                Filter kategori atau urutkan dari kandungan gizi tertinggi.
              </p>
            </div>

            {/* Category & Sort Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-[#FFF7E8] p-1 rounded-xl border border-[#4A2525]/10">
                {[
                  { id: 'semua', label: 'Semua (12)' },
                  { id: 'kremesan', label: 'Kremesan (10)' },
                  { id: 'abon', label: 'Abon (2)' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setTableCategory(tab.id as 'semua' | 'kremesan' | 'abon')
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap text-center transition-colors cursor-pointer ${
                      tableCategory === tab.id
                        ? 'bg-[#6B1F2B] text-white'
                        : 'text-[#4A2525]/75 hover:text-[#6B1F2B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Urutkan perbandingan berdasarkan zat gizi"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortCriterion)}
                className="px-3 py-2 rounded-xl bg-[#FFF7E8] border border-[#4A2525]/15 text-xs sm:text-sm font-bold text-[#6B1F2B] focus:outline-none cursor-pointer"
              >
                <option value="default">Urutkan: Katalog Standar</option>
                <option value="protein">Urutkan: Protein Tertinggi</option>
                <option value="iron">Urutkan: Zat Besi (Fe) Tertinggi</option>
                <option value="calcium">Urutkan: Kalsium Tertinggi</option>
                <option value="zinc">Urutkan: Zinc Tertinggi</option>
                <option value="energy">Urutkan: Kalori / Energi Tertinggi</option>
              </select>
            </div>
          </div>

          {/* MOBILE VIEW (< md): Neat Structured Comparison Cards */}
          <div className="md:hidden space-y-3">
            {matrixProducts.map((p) => {
              const nf = p.nutritionFacts;
              const isSelectedInTop = p.slug === slugA || p.slug === slugB;
              return (
                <div
                  key={`mobile-matrix-${p.id}`}
                  className={`rounded-2xl p-3 border transition-colors ${
                    isSelectedInTop
                      ? 'bg-[#FFF6CC]/55 border-[#6B1F2B]/35'
                      : 'bg-[#FFF7E8] border-[#4A2525]/10'
                  }`}
                >
                  {/* Top Row: Thumbnail + Name + Price */}
                  <div className="flex items-center justify-between gap-2.5 mb-2.5">
                    <a
                      href={`/product/${p.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/product/${p.slug}`);
                      }}
                      className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#FFFDF8] border border-[#4A2525]/8"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-[#D9008B]">
                            {p.category === 'kremesan' ? 'Kremesan' : 'Abon'}
                          </span>
                          <span className="text-[10px] text-[#4A2525]/40">•</span>
                          <span className="text-[10px] font-semibold text-[#4A2525]/75 truncate">
                            {getPrimaryFocusLabel(p.slug)}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#6B1F2B] truncate">
                          {p.variantLabel}
                        </h3>
                      </div>
                    </a>

                    <div className="text-right shrink-0">
                      <div className="font-display text-sm font-bold text-[#D9008B] tabular-nums">
                        {formatPrice(getPriceForSize(p, selectedSize))}
                      </div>
                      <div className="text-[10px] text-[#4A2525]/65">
                        Kemasan {selectedSize}
                      </div>
                    </div>
                  </div>

                  {/* Middle Row: 4 Compact Nutrition Boxes */}
                  <div className="grid grid-cols-4 gap-1.5 text-center mb-2.5">
                    <div className="bg-[#FFFDF8] rounded-xl py-1.5 px-1 border border-[#4A2525]/6">
                      <div className="font-display text-xs font-bold text-[#6B1F2B] tabular-nums">
                        {nf.energyKcal} kkal
                      </div>
                      <div className="text-[9px] text-[#4A2525]/70">Energi</div>
                    </div>
                    <div className="bg-[#E3F5FC]/65 rounded-xl py-1.5 px-1 border border-[#052C65]/8">
                      <div className="font-display text-xs font-bold text-[#052C65] tabular-nums">
                        {formatDecimal(nf.proteinGram)} g
                      </div>
                      <div className="text-[9px] text-[#052C65]/80">Protein</div>
                    </div>
                    <div className="bg-[#E2F7E1]/75 rounded-xl py-1.5 px-1 border border-[#55A64B]/10">
                      <div className="font-display text-xs font-bold text-[#2E7D32] tabular-nums">
                        {nf.ironPercentAKG}%
                      </div>
                      <div className="text-[9px] text-[#4A2525]/75">AKG Besi</div>
                    </div>
                    <div className="bg-[#FFFDF8] rounded-xl py-1.5 px-1 border border-[#4A2525]/6">
                      <div className="font-display text-xs font-bold text-[#6B1F2B] tabular-nums">
                        {nf.calciumPercentAKG}%
                      </div>
                      <div className="text-[9px] text-[#4A2525]/70">AKG Kalsium</div>
                    </div>
                  </div>

                  {/* Bottom Row: Compare Action + Add to Cart */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (slugA !== p.slug) {
                          setSlugB(p.slug);
                        }
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`flex-1 py-2 px-3 rounded-xl font-display text-xs font-bold cursor-pointer transition-colors ${
                        isSelectedInTop
                          ? 'bg-[#6B1F2B] text-white'
                          : 'bg-[#FFFDF8] text-[#052C65] border border-[#4A2525]/12 hover:bg-[#BCE4F4]'
                      }`}
                    >
                      {isSelectedInTop
                        ? '✓ Sedang Dibandingkan'
                        : 'Naikkan ke Perbandingan Atas'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToCart(p, 1, selectedSize)}
                      aria-label={`Tambah ${p.name} ke Tas`}
                      className="btn-playful py-2 px-3 bg-[#FFD84D] text-[#4A2525] font-display text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>+ Tas</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* DESKTOP VIEW (>= md): Full Comparison Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm tabular-nums">
              <thead>
                <tr className="border-b-2 border-[#6B1F2B]/20 text-[#6B1F2B] bg-[#FFF7E8]">
                  <th className="py-3 px-3.5 rounded-tl-2xl font-display font-bold">
                    Varian Produk
                  </th>
                  <th className="py-3 px-3 font-display font-bold">
                    Fokus Manfaat
                  </th>
                  <th className="py-3 px-2.5 text-center font-display font-bold">
                    Energi
                  </th>
                  <th className="py-3 px-2.5 text-center font-display font-bold text-[#052C65]">
                    Protein
                  </th>
                  <th className="py-3 px-2.5 text-center font-display font-bold">
                    Lemak
                  </th>
                  <th className="py-3 px-2.5 text-center font-display font-bold text-[#2E7D32]">
                    Zat Besi
                  </th>
                  <th className="py-3 px-2.5 text-center font-display font-bold">
                    Kalsium
                  </th>
                  <th className="py-3 px-2.5 text-center font-display font-bold">
                    Zinc
                  </th>
                  <th className="py-3 px-3 text-right font-display font-bold">
                    Harga ({selectedSize})
                  </th>
                  <th className="py-3 px-3.5 rounded-tr-2xl text-right font-display font-bold">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4A2525]/10">
                {matrixProducts.map((p) => {
                  const nf = p.nutritionFacts;
                  const isCompared = p.slug === slugA || p.slug === slugB;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-[#FFF7E8]/80 transition-colors ${
                        isCompared ? 'bg-[#FFF6CC]/45' : ''
                      }`}
                    >
                      <td className="py-3 px-3.5">
                        <a
                          href={`/product/${p.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/product/${p.slug}`);
                          }}
                          className="flex items-center gap-2.5 text-left group cursor-pointer"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            decoding="async"
                            className="w-10 h-10 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                          />
                          <div>
                            <div className="font-display font-bold text-[#6B1F2B] group-hover:text-[#D9008B]">
                              {p.variantLabel}
                            </div>
                            <div className="text-[11px] text-[#4A2525]/65">
                              {p.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi'}
                            </div>
                          </div>
                        </a>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block px-2.5 py-1 rounded-xl bg-[#FFF7E8] text-[#4A2525] text-xs font-semibold">
                          {getPrimaryFocusLabel(p.slug)}
                        </span>
                      </td>
                      <td className="py-3 px-2.5 text-center font-semibold">
                        {nf.energyKcal} kkal
                      </td>
                      <td className="py-3 px-2.5 text-center font-bold text-[#052C65] bg-[#E3F5FC]/30">
                        {formatDecimal(nf.proteinGram)} g
                      </td>
                      <td className="py-3 px-2.5 text-center font-semibold">
                        {formatDecimal(nf.totalFatGram)} g
                      </td>
                      <td className="py-3 px-2.5 text-center font-bold text-[#2E7D32] bg-[#E2F7E1]/30">
                        {nf.ironPercentAKG}% AKG
                      </td>
                      <td className="py-3 px-2.5 text-center font-semibold">
                        {nf.calciumPercentAKG}% AKG
                      </td>
                      <td className="py-3 px-2.5 text-center font-semibold">
                        {nf.zincPercentAKG}% AKG
                      </td>
                      <td className="py-3 px-3 text-right font-display font-bold text-[#D9008B]">
                        {formatPrice(getPriceForSize(p, selectedSize))}
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSlugB(p.slug);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            title="Masukkan ke kolom perbandingan di atas"
                            className="px-2.5 py-1.5 rounded-xl bg-[#FFF7E8] hover:bg-[#BCE4F4] text-[#052C65] text-xs font-bold cursor-pointer"
                          >
                            Bandingkan
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddToCart(p, 1, selectedSize)}
                            aria-label={`Tambah ${p.name} ke Tas`}
                            className="p-2 rounded-xl bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-[#4A2525]/65 leading-relaxed pt-1">
            *Seluruh angka gizi dihitung per 1 takaran saji (10g / ±1,5 sdm) berdasarkan acuan <strong>TKPI Kementerian Kesehatan RI &amp; USDA</strong> serta persentase AKG Bayi 6–11 Bulan.
          </p>
        </section>
      </div>
    </div>
  );
};
