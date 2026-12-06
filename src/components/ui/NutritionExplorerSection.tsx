import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getProductMainImage } from '../../data/productImages';
import { Doodle } from './Doodle';
import {
  NutritionIllustration,
  type NutritionIllustrationType,
} from './NutritionIllustration';
import { trackAnalyticsEvent } from '../../lib/analytics';

interface NutritionCategoryItem {
  id:
    | 'omega-3'
    | 'zat-besi'
    | 'energi-lemak'
    | 'kalsium'
    | 'albumin'
    | 'protein';
  selectorLabel: string;
  selectorSubtleBg: string;
  selectorActiveBg: string;
  selectorAccentBorder: string;
  selectorActiveText: string;
  benefit: string;
  variants: string;
  productName: string;
  shortDesc: string;
  slug: string;
  bg: string;
  accentBg: string;
  badgeText: string;
  badgeColor: string;
  illustration: NutritionIllustrationType;
  photo: string;
  stats: Array<{ val: string; label: string }>;
}

const NUTRITION_CATEGORIES: NutritionCategoryItem[] = [
  {
    id: 'omega-3',
    selectorLabel: 'Omega-3',
    selectorSubtleBg: '#EEF9FE',
    selectorActiveBg: '#BCE4F4',
    selectorAccentBorder: '#052C65',
    selectorActiveText: '#052C65',
    benefit: 'Perkembangan Otak & Saraf',
    variants: 'Kremesan Ikan Kembung & Tenggiri',
    productName: 'Kremesan Bayi — Ikan Kembung',
    shortDesc:
      'Mengandung Omega-3 (DHA & EPA) alami dari ikan laut segar untuk mendampingi perkembangan otak, fungsi saraf, dan penglihatan si kecil.',
    slug: 'kremesan-ikan-kembung',
    bg: '#E3F5FC',
    accentBg: '#BCE4F4',
    badgeText: 'Omega-3',
    badgeColor: '#052C65',
    illustration: 'fish-omega',
    photo: getProductMainImage('kremesan-ikan-kembung'),
    stats: [
      { val: '52 kkal', label: 'Energi' },
      { val: '2,8 g', label: 'Protein' },
      { val: '220 mg', label: 'Omega-3' },
    ],
  },
  {
    id: 'zat-besi',
    selectorLabel: 'Zat Besi',
    selectorSubtleBg: '#FFF1E8',
    selectorActiveBg: '#FCC4C4',
    selectorAccentBorder: '#D9008B',
    selectorActiveText: '#6B1F2B',
    benefit: 'Penuhi Kebutuhan Zat Besi',
    variants: 'Kremesan Hati Ayam & Daging Sapi',
    productName: 'Kremesan Bayi — Hati Ayam',
    shortDesc:
      'Sumber zat besi heme dan zinc yang mudah diserap tubuh untuk membantu memenuhi kebutuhan zat besi harian dan pembentukan sel darah merah.',
    slug: 'kremesan-hati-ayam',
    bg: '#FFE8D6',
    accentBg: '#FCC4C4',
    badgeText: 'Tinggi Fe',
    badgeColor: '#D9008B',
    illustration: 'iron-meat',
    photo: getProductMainImage('kremesan-hati-ayam'),
    stats: [
      { val: '54 kkal', label: 'Energi' },
      { val: '3,1 g', label: 'Protein' },
      { val: '1,6 mg', label: 'Zat Besi' },
    ],
  },
  {
    id: 'energi-lemak',
    selectorLabel: 'Energi & Lemak',
    selectorSubtleBg: '#FFFBE6',
    selectorActiveBg: '#FFE985',
    selectorAccentBorder: '#B85000',
    selectorActiveText: '#4A2525',
    benefit: 'Padat Energi & Lemak Baik',
    variants: 'Kremesan Otak Sapi & Bebek',
    productName: 'Kremesan Bayi — Otak Sapi',
    shortDesc:
      'Mengandung kalori padat, lemak baik, serta kolin alami untuk membantu mencukupi kebutuhan energi harian pada menu MPASI si kecil.',
    slug: 'kremesan-otak-sapi',
    bg: '#FFF6CC',
    accentBg: '#FFE985',
    badgeText: 'Padat Kalori',
    badgeColor: '#B85000',
    illustration: 'bb-booster',
    photo: getProductMainImage('kremesan-otak-sapi'),
    stats: [
      { val: '60 kkal', label: 'Energi' },
      { val: '4,1 g', label: 'Lemak Baik' },
      { val: '39 mg', label: 'Kolin' },
    ],
  },
  {
    id: 'kalsium',
    selectorLabel: 'Kalsium',
    selectorSubtleBg: '#EFFCEF',
    selectorActiveBg: '#C5EFC3',
    selectorAccentBorder: '#2D6A2E',
    selectorActiveText: '#1F4D20',
    benefit: 'Dukung Tulang & Gigi Kuat',
    variants: 'Kremesan Teri Nasi Segar',
    productName: 'Kremesan Bayi — Teri Nasi',
    shortDesc:
      'Dari teri nasi basah tawar (tidak asin) yang mengandung kalsium dan fosfor alami untuk membantu menjaga kesehatan tulang dan gigi si kecil.',
    slug: 'kremesan-teri-nasi',
    bg: '#E2F7E1',
    accentBg: '#C5EFC3',
    badgeText: 'Tinggi Ca',
    badgeColor: '#2D6A2E',
    illustration: 'calcium-anchovy',
    photo: getProductMainImage('kremesan-teri-nasi'),
    stats: [
      { val: '51 kkal', label: 'Energi' },
      { val: '3,2 g', label: 'Protein' },
      { val: '68 mg', label: 'Kalsium' },
    ],
  },
  {
    id: 'albumin',
    selectorLabel: 'Albumin',
    selectorSubtleBg: '#F8F2FF',
    selectorActiveBg: '#E4CCFF',
    selectorAccentBorder: '#8E00C8',
    selectorActiveText: '#530075',
    benefit: 'Protein Albumin & Daya Tahan',
    variants: 'Kremesan Gabus, Lele & Ayam',
    productName: 'Kremesan Bayi — Ikan Gabus',
    shortDesc:
      'Mengandung albumin alami dari ikan gabus untuk membantu penyerapan zat gizi dan mendukung daya tahan tubuh si kecil di masa pertumbuhan.',
    slug: 'kremesan-ikan-gabus',
    bg: '#F3E8FF',
    accentBg: '#E4CCFF',
    badgeText: 'Albumin',
    badgeColor: '#8E00C8',
    illustration: 'albumin-broth',
    photo: getProductMainImage('kremesan-ikan-gabus'),
    stats: [
      { val: '53 kkal', label: 'Energi' },
      { val: '3,3 g', label: 'Protein' },
      { val: '0,5 g', label: 'Albumin' },
    ],
  },
  {
    id: 'protein',
    selectorLabel: 'Protein',
    selectorSubtleBg: '#FFF1F5',
    selectorActiveBg: '#FCC4C4',
    selectorAccentBorder: '#6B1F2B',
    selectorActiveText: '#6B1F2B',
    benefit: 'Protein Padat Serat Halus',
    variants: 'Abon Ayam Kampung & Ikan Lele',
    productName: 'Abon Bayi — Ikan Lele',
    shortDesc:
      '100% daging asli bertekstur sehalus kapas untuk membantu memenuhi kebutuhan protein hewani pada bubur dan nasi tim si kecil.',
    slug: 'abon-ikan-lele',
    bg: '#FFE8EE',
    accentBg: '#FCC4C4',
    badgeText: 'Ekstra Halus',
    badgeColor: '#6B1F2B',
    illustration: 'fluffy-abon',
    photo: getProductMainImage('abon-ikan-lele'),
    stats: [
      { val: '48 kkal', label: 'Energi' },
      { val: '4,6 g', label: 'Protein' },
      { val: '14% AKG', label: 'Zinc' },
    ],
  },
];

/**
 * Compact hand-drawn SVG icons tailored for the 6 nutrition selector tiles
 * (No generic stock icons or standard emoji).
 */
const CategoryMiniGlyph: React.FC<{ id: NutritionCategoryItem['id'] }> = ({ id }) => {
  switch (id) {
    case 'omega-3':
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className="w-7 h-6">
          <path
            d="M4 14C8 6 19 5 26 11C29 12.5 31.5 8 33 7C32 12 32 16 33 21C31.5 20 29 15.5 26 17C19 23 8 22 4 14Z"
            fill="#55C9E8"
            stroke="#052C65"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="10.5" cy="12.5" r="1.4" fill="#052C65" />
        </svg>
      );
    case 'zat-besi':
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className="w-7 h-6">
          <path
            d="M5 15C4.5 8 11 4.5 19.5 5C27.5 5.5 32 9.5 31.5 16C31 22 24.5 24 16 23.5C8.5 23 5.5 20.5 5 15Z"
            fill="#E94B35"
            stroke="#6B1F2B"
            strokeWidth="2.1"
          />
          <circle cx="13.5" cy="14" r="4" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.8" />
          <circle cx="13.5" cy="14" r="1.5" fill="#FCC4C4" />
        </svg>
      );
    case 'energi-lemak':
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className="w-7 h-6">
          <path
            d="M7 14C7 9.5 11.5 7 15 9C17 6 22 6 24 9.5C27 8.5 30 11 29.5 14H7Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M6 14H30C29.5 21 24.5 25 18 25C11.5 25 6.5 21 6 14Z"
            fill="#FF8A00"
            stroke="#4A2525"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'kalsium':
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className="w-7 h-6">
          <path
            d="M11 6C8.5 6 7 8 7 11.5C7 16 9 23.5 12 23.5C13.8 23.5 14.5 18.5 18 18.5C21.5 18.5 22.2 23.5 24 23.5C27 23.5 29 16 29 11.5C29 8 27.5 6 25 6C22.5 6 20.5 7.5 18 7.5C15.5 7.5 13.5 6 11 6Z"
            fill="#FFFDF8"
            stroke="#2D6A2E"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M14 11.5H22"
            stroke="#55A64B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'albumin':
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className="w-7 h-6">
          <rect
            x="7"
            y="10"
            width="22"
            height="14"
            rx="5"
            fill="#8E00C8"
            stroke="#4A2525"
            strokeWidth="2"
          />
          <path
            d="M9 10C10.5 6 25.5 6 27 10H9Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2"
          />
          <path
            d="M18 20.5C18 20.5 14 18 14 15.5C14 14.2 15.2 13.5 16.4 13.5C17.2 13.5 17.8 14 18 14.5C18.2 14 18.8 13.5 19.6 13.5C20.8 13.5 22 14.2 22 15.5C22 18 18 20.5 18 20.5Z"
            fill="#FCC4C4"
          />
        </svg>
      );
    case 'protein':
    default:
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className="w-7 h-6">
          <path
            d="M7 15C5 12 7.5 8 11.5 8.5C13.5 5 19.5 4.5 22.5 7C26.5 6 30 9 29 13C31 15 29.5 18 26.5 18.5H9.5C7 18.5 6 16.8 7 15Z"
            fill="#D97724"
            stroke="#4A2525"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 17.5H27.5C26.5 22.5 22.5 24.5 18 24.5C13.5 24.5 9.5 22.5 8.5 17.5Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2"
          />
        </svg>
      );
  }
};

interface NutritionExplorerSectionProps {
  onNavigate: (href: string) => void;
}

export const NutritionExplorerSection: React.FC<NutritionExplorerSectionProps> = ({
  onNavigate,
}) => {
  const [activeCategoryId, setActiveCategoryId] =
    useState<NutritionCategoryItem['id']>('omega-3');

  const activeIndex = NUTRITION_CATEGORIES.findIndex(
    (c) => c.id === activeCategoryId
  );
  const activeCard =
    NUTRITION_CATEGORIES[activeIndex >= 0 ? activeIndex : 0];

  const handleSelectCategory = (item: NutritionCategoryItem) => {
    if (item.id !== activeCategoryId) {
      setActiveCategoryId(item.id);
    }
    trackAnalyticsEvent('nutrition_category_select', {
      nutrition_category: item.selectorLabel,
      product_name: item.productName,
      section_name: 'nutrition_explorer',
    });
  };

  const handleNavigateProduct = (item: NutritionCategoryItem) => {
    trackAnalyticsEvent('nutrition_explorer_product_click', {
      nutrition_category: item.selectorLabel,
      product_name: item.productName,
      section_name: 'nutrition_explorer',
    });
    onNavigate(`/product/${item.slug}`);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (index + 1) % NUTRITION_CATEGORIES.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx =
        (index - 1 + NUTRITION_CATEGORIES.length) % NUTRITION_CATEGORIES.length;
    } else if (e.key === 'ArrowDown') {
      nextIdx = (index + 3) % NUTRITION_CATEGORIES.length;
    } else if (e.key === 'ArrowUp') {
      nextIdx =
        (index - 3 + NUTRITION_CATEGORIES.length) % NUTRITION_CATEGORIES.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = NUTRITION_CATEGORIES.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const targetItem = NUTRITION_CATEGORIES[nextIdx];
      handleSelectCategory(targetItem);
      const targetBtn = document.getElementById(`nutrition-tab-${targetItem.id}`);
      targetBtn?.focus();
    }
  };

  return (
    <section
      aria-labelledby="nutrition-explorer-heading"
      className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] relative overflow-hidden"
    >
      {/* Well-Spaced Falling Food Doodles */}
      <Doodle
        name="carrot"
        size={56}
        className="block scale-75 sm:scale-100 absolute top-3 right-3 lg:top-6 lg:right-64 -rotate-12 opacity-85"
      />
      <Doodle
        name="beef"
        size={54}
        className="block scale-75 sm:scale-100 absolute bottom-2 left-3 md:bottom-3 md:left-10 rotate-12 opacity-80"
      />

      <div className="max-w-[1240px] mx-auto">
        <div className="bg-[#FFFDF8] organic-panel p-4 min-[375px]:p-5 sm:p-8 lg:p-10 shadow-2xs space-y-5 sm:space-y-8 relative">
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-4 relative z-10">
            <div>
              <p className="text-xs font-bold text-[#D9008B] mb-1">
                SobatBunda Nutrition Explorer
              </p>
              <h2
                id="nutrition-explorer-heading"
                className="heading-section text-[#6B1F2B] [text-wrap:balance]"
              >
                Beda kebutuhan, beda pilihan.
              </h2>
              <p className="text-sm text-[#4A2525]/85 mt-1.5 max-w-xl leading-relaxed [text-wrap:pretty]">
                Kenali kandungan nutrisi dari setiap pilihan protein hewani untuk menemani tumbuh kembang si kecil.
              </p>
            </div>
            <a
              href="/bandingkan"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                onNavigate('/bandingkan');
              }}
              className="btn-playful self-start md:self-auto min-h-[44px] inline-flex items-center px-5 py-2.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Bandingkan Semua Varian
            </a>
          </div>

          {/* ===============================================================
              MOBILE (< md): 3x2 Interactive Category Selector + Single Dynamic Card
          ================================================================ */}
          <div className="md:hidden space-y-4 relative z-10">
            <div
              role="tablist"
              aria-label="Pilih kategori nutrisi protein hewani"
              className="grid grid-cols-3 gap-1.5 min-[375px]:gap-2"
            >
              {NUTRITION_CATEGORIES.map((item, idx) => {
                const isActive = item.id === activeCard.id;
                return (
                  <button
                    key={item.id}
                    id={`nutrition-tab-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`nutrition-panel-${item.id}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => handleSelectCategory(item)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    style={{
                      backgroundColor: isActive
                        ? item.selectorActiveBg
                        : item.selectorSubtleBg,
                      borderColor: isActive
                        ? item.selectorAccentBorder
                        : 'rgba(74, 37, 37, 0.1)',
                      color: isActive ? item.selectorActiveText : '#4A2525',
                    }}
                    className={`min-h-[76px] rounded-2xl border-2 px-1.5 py-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all duration-150 focus-visible:outline-none ${
                      isActive
                        ? 'shadow-[0_3px_0_rgba(74,37,37,0.12)] -translate-y-0.5'
                        : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    <CategoryMiniGlyph id={item.id} />
                    <span className="font-display text-[11px] min-[375px]:text-[11.5px] font-bold leading-tight text-center">
                      {item.selectorLabel}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: isActive
                          ? item.selectorAccentBorder
                          : 'transparent',
                      }}
                      className="w-5 h-1 rounded-full transition-colors duration-150"
                    />
                  </button>
                );
              })}
            </div>

            {/* Active Dynamic Nutrition Card */}
            <div
              key={activeCard.id}
              id={`nutrition-panel-${activeCard.id}`}
              role="tabpanel"
              aria-labelledby={`nutrition-tab-${activeCard.id}`}
              style={{ backgroundColor: activeCard.bg }}
              className="animate-panel-enter organic-card p-4 min-[375px]:p-5 relative shadow-xs border border-[#4A2525]/8"
            >
              {/* Playful Floating Nutrition Badge (Positioned safely inside bounds so zero clipping on 320px) */}
              <div
                style={{ backgroundColor: activeCard.badgeColor }}
                className="sticker-badge absolute top-2.5 right-2.5 z-20 px-3 py-1.5 text-white font-display text-[11px] font-bold transform rotate-3"
              >
                {activeCard.badgeText}
              </div>

              {/* Visual Header Canvas: Framed Real Product Photo + Custom Illustration */}
              <div
                style={{ backgroundColor: activeCard.accentBg }}
                className="rounded-2xl p-2.5 min-[375px]:p-3 mb-3.5 relative overflow-hidden h-28 min-[375px]:h-30 flex items-center justify-between gap-2"
              >
                <div className="w-20 h-20 min-[375px]:w-22 min-[375px]:h-22 rounded-2xl overflow-hidden border-3 border-[#FFFDF8] shadow-xs shrink-0 transform -rotate-3 bg-[#FFFDF8]">
                  <img
                    src={activeCard.photo}
                    alt={activeCard.variants}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 flex items-center justify-center">
                  <NutritionIllustration
                    type={activeCard.illustration}
                    className="w-28 h-20 drop-shadow-2xs"
                  />
                </div>
              </div>

              {/* Benefit Headline & Variants */}
              <h3 className="font-display text-lg font-bold text-[#6B1F2B] leading-snug pr-16">
                {activeCard.benefit}
              </h3>
              <p className="text-xs font-bold text-[#D9008B] mt-0.5 mb-3">
                {activeCard.variants}
              </p>

              {/* 3-Column Nutrition Stats */}
              <div className="grid grid-cols-3 gap-1.5 mb-3">
                {activeCard.stats.map((st) => (
                  <div
                    key={st.label}
                    className="bg-[#FFFDF8]/95 rounded-xl py-2 px-1 text-center border border-[#4A2525]/8"
                  >
                    <span className="block font-display text-[12px] min-[375px]:text-[13px] font-bold text-[#052C65] tabular-nums leading-tight">
                      {st.val}
                    </span>
                    <span className="block text-[10px] text-[#4A2525]/75 mt-0.5 leading-tight">
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Responsible Educational Summary */}
              <p className="text-xs text-[#4A2525]/90 leading-relaxed mb-3.5">
                {activeCard.shortDesc}
              </p>

              {/* Accessible Product CTA (Left-aligned label keeps clear of bottom-right floating button) */}
              <a
                href={`/product/${activeCard.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  handleNavigateProduct(activeCard);
                }}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFFDF8] hover:bg-[#6B1F2B] text-[#6B1F2B] hover:text-white border border-[#6B1F2B]/15 font-display text-xs font-bold flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer shadow-2xs"
              >
                <span>Lihat Produk</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </a>
            </div>
          </div>

          {/* ===============================================================
              TABLET & DESKTOP (md: >= 768px): Preserved 6-Card Grid
              (Ensures all 6 nutrient cards & internal links remain visible on
              tablet/desktop and crawlable in SSR HTML for Technical SEO)
          ================================================================ */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 relative z-10">
            {NUTRITION_CATEGORIES.map((card) => (
              <article
                key={card.id}
                onClick={() => handleNavigateProduct(card)}
                style={{ backgroundColor: card.bg }}
                className="organic-card p-5 cursor-pointer flex flex-col justify-between gap-3.5 relative group shadow-2xs hover:shadow-md"
              >
                {/* Top-Right Sticker Badge */}
                <div
                  style={{ backgroundColor: card.badgeColor }}
                  className="sticker-badge absolute -top-2.5 -right-2 z-20 px-3 py-2 text-white font-display text-[11px] font-bold transform rotate-6"
                >
                  {card.badgeText}
                </div>

                <div>
                  {/* Visual Header Canvas: Framed Photo + Custom Hand-Drawn SVG Illustration */}
                  <div
                    style={{ backgroundColor: card.accentBg }}
                    className="rounded-2xl p-3 mb-3.5 relative overflow-hidden h-32 flex items-center justify-between gap-2"
                  >
                    <div className="w-24 h-24 rounded-2xl overflow-hidden border-3 border-[#FFFDF8] shadow-xs shrink-0 transform -rotate-3 group-hover:rotate-0 transition-transform duration-200 bg-[#FFFDF8]">
                      <img
                        src={card.photo}
                        alt={card.variants}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 flex items-center justify-center transform group-hover:scale-105 transition-transform duration-200">
                      <NutritionIllustration
                        type={card.illustration}
                        className="w-28 h-22 drop-shadow-2xs"
                      />
                    </div>
                  </div>

                  {/* Scannable Title & Variant Subtitle */}
                  <h3 className="font-display text-lg font-bold text-[#6B1F2B] leading-snug">
                    <a
                      href={`/product/${card.slug}`}
                      onClick={(e) => {
                        if (
                          e.metaKey ||
                          e.ctrlKey ||
                          e.shiftKey ||
                          e.altKey ||
                          e.button !== 0
                        ) {
                          e.stopPropagation();
                          return;
                        }
                        e.preventDefault();
                        e.stopPropagation();
                        handleNavigateProduct(card);
                      }}
                      className="hover:text-[#D9008B] transition-colors"
                    >
                      {card.benefit}
                    </a>
                  </h3>
                  <p className="text-xs font-bold text-[#D9008B] mb-2.5">
                    {card.variants}
                  </p>

                  {/* 3 Clean Mini Stat Boxes (Per 10g Serving) */}
                  <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                    {card.stats.map((st) => (
                      <div
                        key={st.label}
                        className="bg-[#FFFDF8]/90 rounded-xl py-2 px-1.5 text-center border border-[#4A2525]/6"
                      >
                        <span className="block font-display text-xs sm:text-sm font-bold text-[#052C65] tabular-nums leading-tight">
                          {st.val}
                        </span>
                        <span className="block text-[10px] text-[#4A2525]/75 mt-0.5">
                          {st.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Short Benefit Summary */}
                  <p className="text-xs text-[#4A2525]/85 leading-relaxed">
                    {card.shortDesc}
                  </p>
                </div>

                {/* Simple Clean Footer Link */}
                <a
                  href={`/product/${card.slug}`}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      e.stopPropagation();
                      return;
                    }
                    e.preventDefault();
                    e.stopPropagation();
                    handleNavigateProduct(card);
                  }}
                  className="pt-2 border-t border-[#4A2525]/8 flex items-center justify-between text-xs font-bold text-[#6B1F2B] group-hover:text-[#D9008B]"
                >
                  <span>Lihat Produk</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </article>
            ))}
          </div>

          {/* Concise Scientific Data Source & Serving Reference Note */}
          <p className="text-[11px] text-[#4A2525]/70 leading-relaxed pt-1 relative z-10">
            *Estimasi nilai gizi per 1 takaran saji (10 g / ±1,5 sdm) berdasarkan data komposisi produk SobatBunda dengan acuan <strong>TKPI Kemenkes RI &amp; USDA</strong>.
          </p>
        </div>
      </div>
    </section>
  );
};
