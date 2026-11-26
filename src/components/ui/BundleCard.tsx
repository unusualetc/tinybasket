import React, { useState } from 'react';
import { ShoppingBag, Check } from 'lucide-react';
import type { Product } from '../../data/products';
import {
  resolveBundleProducts,
  createBundleCartProduct,
  type ProductBundle,
} from '../../data/bundles';
import { formatPrice } from '../../lib/utils';

interface BundleCardProps {
  bundle: ProductBundle;
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
}

export const BundleCard: React.FC<BundleCardProps> = ({
  bundle,
  onNavigate,
  onAddToCart,
}) => {
  const [selectedSize, setSelectedSize] = useState<'80g' | '125g'>('80g');
  const [justAdded, setJustAdded] = useState(false);

  const resolvedItems = resolveBundleProducts(bundle);
  const activePricing = bundle.pricing[selectedSize];

  const handleAddBundle = () => {
    const bundleProduct = createBundleCartProduct(bundle);
    onAddToCart(bundleProduct, 1, selectedSize);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1500);
  };

  return (
    <article
      style={{ backgroundColor: bundle.colors.cardBg }}
      className="organic-card p-4 sm:p-5 flex flex-col justify-between relative group transition-transform duration-200 hover:-translate-y-1 shadow-2xs"
    >
      {/* Top Sticker Badge (Savings %) */}
      <div
        style={{
          backgroundColor: bundle.colors.badgeBg,
          color: bundle.colors.badgeText,
        }}
        className="sticker-badge absolute -top-2.5 -left-2 z-20 px-3 py-1.5 font-display text-xs font-bold shadow-xs"
      >
        Hemat {activePricing.savingsPercent}%
      </div>

      <div>
        {/* 1 Unified Composite Photo Showing the 3 Bundled Products Together */}
        <div
          style={{ backgroundColor: bundle.colors.accentBg }}
          className="relative w-full aspect-4/3 rounded-2xl overflow-hidden mb-4 p-3 flex flex-col items-center justify-center border border-[#4A2525]/8"
        >
          {/* Subtle Top-Right Pack Count Pill */}
          <span className="absolute top-2.5 right-2.5 z-20 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFFDF8]/95 text-[#6B1F2B] shadow-2xs">
            Bundling {resolvedItems.length} Produk
          </span>

          {/* Soft Decorative Halo */}
          <div className="w-40 h-40 rounded-full bg-[#FFFDF8]/60 blur-md absolute pointer-events-none" />

          {/* 3 Product Packs Grouped Together into 1 Cohesive Bundle Photo */}
          <div className="relative z-10 flex items-end justify-center w-full px-2 pt-3 pb-1">
            {resolvedItems.map(({ product }, index) => {
              const isCenter = index === 1;
              const positionClasses =
                index === 0
                  ? '-mr-4 sm:-mr-5 -rotate-6 translate-y-1 z-10'
                  : index === 1
                  ? 'z-20 scale-108 -translate-y-1.5'
                  : '-ml-4 sm:-ml-5 rotate-6 translate-y-1 z-10';

              return (
                <a
                  key={product.id}
                  href={`/product/${product.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/product/${product.slug}`);
                  }}
                  title={`Lihat ${product.name}`}
                  className={`relative group/pack flex flex-col items-center transition-transform duration-200 hover:scale-112 hover:z-30 cursor-pointer ${positionClasses}`}
                >
                  <div
                    className={`w-22 h-26 sm:w-25 sm:h-30 rounded-xl overflow-hidden bg-[#FFFDF8] p-1 shadow-md border-2 ${
                      isCenter ? 'border-[#FFD84D]' : 'border-white'
                    }`}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <span
                    className={`mt-1.5 px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-display font-bold whitespace-nowrap shadow-2xs ${
                      isCenter
                        ? 'bg-[#6B1F2B] text-white'
                        : 'bg-[#FFFDF8] text-[#4A2525] border border-[#4A2525]/12'
                    }`}
                  >
                    {product.variantLabel}
                  </span>
                </a>
              );
            })}
          </div>
        </div>

        {/* Need Category & Age Tag */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFFDF8]/90 text-[#D9008B]">
            Fokus: {bundle.needCategory}
          </span>
          <span className="text-[11px] font-semibold text-[#4A2525]/70">
            Usia {bundle.ageRange}
          </span>
        </div>

        {/* Bundle Title */}
        <h3 className="font-display text-lg sm:text-xl font-bold text-[#6B1F2B] leading-snug">
          {bundle.name}
        </h3>

        {/* Concise 2-line Benefit Description */}
        <p className="text-xs sm:text-sm text-[#4A2525]/80 mt-1.5 line-clamp-2 leading-relaxed">
          {bundle.shortDescription}
        </p>

        {/* Compact 3-Product List Chips */}
        <div className="mt-3 pt-2.5 border-t border-[#4A2525]/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#4A2525]/60 mb-1.5">
            Isi 3 Varian Saling Dukung:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {resolvedItems.map(({ product }) => (
              <a
                key={product.id}
                href={`/product/${product.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/product/${product.slug}`);
                }}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#6B1F2B] text-[#6B1F2B] hover:text-white border border-[#4A2525]/10 transition-colors cursor-pointer"
              >
                {product.category === 'abon'
                  ? `Abon ${product.variantLabel}`
                  : `Kremesan ${product.variantLabel}`}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Size Toggle + Sliced Price + Add to Cart */}
      <div className="mt-4 pt-3 border-t border-[#4A2525]/10">
        {/* Size Selector (3 x 80g vs 3 x 125g) */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-semibold text-[#4A2525]/75">
            Kemasan:
          </span>
          <div
            role="group"
            aria-label={`Pilih ukuran kemasan ${bundle.name}`}
            className="inline-flex rounded-xl bg-[#FFFDF8]/90 p-0.5 border border-[#4A2525]/12"
          >
            {(['80g', '125g'] as const).map((sizeLabel) => {
              const isSelected = selectedSize === sizeLabel;
              return (
                <button
                  key={sizeLabel}
                  type="button"
                  onClick={() => setSelectedSize(sizeLabel)}
                  aria-pressed={isSelected}
                  className={`px-2.5 py-1 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#6B1F2B] text-white shadow-2xs'
                      : 'text-[#4A2525]/75 hover:text-[#6B1F2B]'
                  }`}
                >
                  3 &times; {sizeLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliced Price & CTA Row */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#4A2525]/50 line-through tabular-nums">
                {formatPrice(activePricing.normalPrice)}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FFFDF8] text-[#D9008B] tabular-nums">
                Hemat {formatPrice(activePricing.savingsAmount)}
              </span>
            </div>
            <span className="font-display text-lg sm:text-xl font-bold text-[#6B1F2B] tabular-nums block leading-tight mt-0.5">
              {formatPrice(activePricing.bundlePrice)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAddBundle}
            className={`btn-playful px-4 py-2.5 font-display text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
              justAdded
                ? 'bg-[#55A64B] text-white'
                : 'bg-[#FFD84D] hover:bg-[#6B1F2B] text-[#4A2525] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Masuk Tas</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>+ Tas</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
