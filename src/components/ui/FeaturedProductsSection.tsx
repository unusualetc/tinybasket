import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Product } from '../../data/products';
import {
  getHomepageFeaturedProducts,
  getProductMinPriceInfo,
} from '../../lib/products';
import {
  trackFeaturedExploreAllClick,
  trackFeaturedSelectItem,
  trackFeaturedViewItemList,
} from '../../lib/analytics';
import { formatPrice } from '../../lib/utils';
import { Doodle, type DoodleType } from './Doodle';
import { WaveDivider } from './WaveDivider';

interface FeaturedProductsSectionProps {
  products: Product[];
  onNavigate: (href: string) => void;
}

interface PastelPhotoTheme {
  photoBg: string;
  circleBg: string;
  doodle: DoodleType;
}

const CARD_PASTEL_THEMES: PastelPhotoTheme[] = [
  {
    photoBg: '#E2F7E1',
    circleBg: '#BCE8BA',
    doodle: 'broccoli',
  },
  {
    photoBg: '#FFF6CC',
    circleBg: '#FFE380',
    doodle: 'egg',
  },
  {
    photoBg: '#F3E8FF',
    circleBg: '#E4CCFF',
    doodle: 'fish',
  },
  {
    photoBg: '#FFE8D6',
    circleBg: '#FCC4C4',
    doodle: 'bowl',
  },
];

export const FeaturedProductsSection: React.FC<
  FeaturedProductsSectionProps
> = ({ products, onNavigate }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasTrackedViewRef = useRef(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const featuredProducts = useMemo(
    () => getHomepageFeaturedProducts(products),
    [products]
  );

  // Fire GA4 view_item_list once when section actually enters viewport
  useEffect(() => {
    if (
      hasTrackedViewRef.current ||
      featuredProducts.length === 0 ||
      typeof IntersectionObserver === 'undefined' ||
      !sectionRef.current
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasTrackedViewRef.current) {
          if (trackFeaturedViewItemList(featuredProducts)) {
            hasTrackedViewRef.current = true;
            observer.disconnect();
          }
        }
      },
      { threshold: 0.3 }
    );

    const node = sectionRef.current;
    observer.observe(node);
    const reobserveOnConsent = () => {
      if (hasTrackedViewRef.current) return;
      observer.unobserve(node);
      observer.observe(node);
    };
    window.addEventListener('sobatbunda:analytics-ready', reobserveOnConsent);
    return () => {
      observer.disconnect();
      window.removeEventListener('sobatbunda:analytics-ready', reobserveOnConsent);
    };
  }, [featuredProducts]);

  if (featuredProducts.length === 0) {
    return null;
  }

  const handleProductClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    product: Product,
    index: number
  ) => {
    trackFeaturedSelectItem(product, index);
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(`/product/${product.slug}`);
  };

  const handleExploreAllClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackFeaturedExploreAllClick();
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate('/shop');
  };

  return (
    <>
      <WaveDivider fill="#BCE4F4" bg="#FFF7E8" variant="gentle" />

      <section
        ref={sectionRef}
        id="featured-products"
        aria-labelledby="featured-products-heading"
        style={{ backgroundColor: '#BCE4F4' }}
        className="py-8 sm:py-12 lg:py-14 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      >
        {/* Selective Playful Decorative Ornaments */}
        <Doodle
          name="chicken"
          size={54}
          className="block scale-75 sm:scale-100 absolute top-3 right-3 sm:top-6 sm:right-10 -rotate-12 opacity-85"
        />
        <Doodle
          name="corn"
          size={52}
          className="block scale-75 sm:scale-100 absolute bottom-3 left-3 sm:bottom-6 sm:left-10 rotate-12 opacity-85"
        />

        <div className="max-w-[1240px] mx-auto relative z-10">
          {/* Editorial Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-9">
            <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#052C65] mb-1.5">
              <Doodle name="star" size={16} />
              <span>pilihan dari dapur kami</span>
            </p>

            <h2
              id="featured-products-heading"
              className="heading-section text-[#6B1F2B] [text-wrap:balance]"
            >
              kenalan sama isi{' '}
              <span className="relative inline-block">
                mangkuk si kecil!
                <svg
                  viewBox="0 0 180 14"
                  fill="none"
                  aria-hidden="true"
                  className="w-full h-2.5 sm:h-3 -mt-0.5 block"
                >
                  <path
                    d="M3 10C48 3 118 12 177 5"
                    stroke="#FFD84D"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p className="text-sm sm:text-base text-[#052C65]/90 mt-2 leading-relaxed [text-wrap:pretty]">
              Aneka pilihan taburan untuk menemani setiap suapan.
            </p>
          </div>

          {/* 4-Product Responsive Editorial Grid: 2x2 on Mobile & Tablet, 4-Across on Desktop */}
          <div className="grid grid-cols-1 min-[300px]:grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-2.5 min-[375px]:gap-3 sm:gap-5 lg:gap-6 items-stretch">
            {featuredProducts.map((product, index) => {
              const theme =
                CARD_PASTEL_THEMES[index % CARD_PASTEL_THEMES.length];
              const { minPrice, hasPriceRange } =
                getProductMinPriceInfo(product);
              const imgHasError = Boolean(failedImages[product.id]);

              return (
                <a
                  key={product.id}
                  href={`/product/${product.slug}`}
                  onClick={(e) => handleProductClick(e, product, index)}
                  className="organic-card bg-[#FFFDF8] p-3 min-[375px]:p-3.5 sm:p-4 flex flex-col justify-between h-full shadow-xs hover:shadow-md border border-[#6B1F2B]/10 group transition-all duration-200 cursor-pointer"
                >
                  <div>
                    {/* Distinct Pastel Photo Area */}
                    <div
                      style={{ backgroundColor: theme.photoBg }}
                      className="relative rounded-2xl p-2.5 sm:p-3.5 aspect-[4/3] flex items-center justify-center overflow-hidden mb-3"
                    >
                      <div
                        aria-hidden="true"
                        style={{ backgroundColor: theme.circleBg }}
                        className="w-28 h-28 sm:w-36 sm:h-36 rounded-full absolute opacity-70 transition-transform duration-200 group-hover:scale-105 pointer-events-none"
                      />

                      {!imgHasError && product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [product.id]: true,
                            }))
                          }
                          className="relative z-10 w-full h-full object-cover rounded-xl transition-transform duration-200 group-hover:scale-[1.04] shadow-2xs"
                        />
                      ) : (
                        <div className="relative z-10 flex flex-col items-center justify-center text-center p-2">
                          <Doodle name={theme.doodle} size={42} />
                          <span className="font-display text-xs font-bold text-[#6B1F2B] mt-1.5">
                            {product.variantLabel}
                          </span>
                        </div>
                      )}

                      <Doodle
                        name={theme.doodle}
                        size={26}
                        className="hidden sm:block absolute bottom-1.5 right-1.5 z-20 drop-shadow-2xs opacity-90"
                      />
                    </div>

                    {/* Scannable Unboxed Metadata: Category & Available Sizes */}
                    <div className="px-0.5 space-y-1">
                      <p className="text-[11px] sm:text-xs text-[#4A2525]/75 leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>{product.categoryDisplay}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#052C65]">
                          {product.weight}
                        </span>
                      </p>

                      <h3 className="font-display text-[14px] min-[375px]:text-[15px] sm:text-base font-bold text-[#6B1F2B] leading-snug group-hover:text-[#D9008B] transition-colors">
                        {product.name}
                      </h3>
                    </div>
                  </div>

                  {/* Aligned Actual Price & Yellow Product CTA */}
                  <div className="mt-3 pt-2.5 border-t border-[#4A2525]/8 px-0.5 space-y-2.5">
                    <div>
                      {hasPriceRange && (
                        <span className="block text-[10.5px] sm:text-[11px] font-medium text-[#4A2525]/70 leading-tight">
                          Mulai dari
                        </span>
                      )}
                      <span className="font-display text-[15px] min-[375px]:text-base sm:text-lg font-bold text-[#6B1F2B] tabular-nums leading-tight block">
                        {formatPrice(minPrice)}
                      </span>
                    </div>

                    <span className="w-full min-h-[40px] sm:min-h-[42px] px-3 py-2 rounded-full sm:rounded-[14px_18px_16px_14px] bg-[#FFB81C] group-hover:bg-[#FF8A00] text-[#4A2525] group-hover:text-white font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors shadow-2xs whitespace-nowrap">
                      <span>Lihat Produk</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>

          {/* Primary Burgundy CTA */}
          <div className="mt-6 sm:mt-8 text-center">
            <a
              href="/shop"
              onClick={handleExploreAllClick}
              className="btn-playful w-full sm:w-auto px-6 sm:px-8 py-3.5 bg-[#6B1F2B] hover:bg-[#D9008B] text-white font-display text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm whitespace-nowrap"
            >
              <span>Jelajahi Semua Produk</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <WaveDivider fill="#FFF7E8" bg="#BCE4F4" variant="organic" />
    </>
  );
};
