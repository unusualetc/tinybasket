import React, { useState } from 'react';
import { ShoppingBag, ArrowRight, Scale, Heart } from 'lucide-react';
import type { Product } from '../../data/products';
import { formatPrice } from '../../lib/utils';
import { Doodle } from './Doodle';

interface ProductCardProps {
  product: Product;
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (slug: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onNavigate,
  onAddToCart,
  isFavorite = false,
  onToggleFavorite,
}) => {
  const [imgError, setImgError] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.weightOptions[0]?.label || '80g'
  );

  const handleCardClick = () => {
    onNavigate(`/product/${product.slug}`);
  };

  const activeWeightOption =
    product.weightOptions?.find((w) => w.label === selectedSize) ||
    product.weightOptions?.[0] || {
      label: '80g',
      weightGrams: 80,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
    };

  return (
    <article
      className="organic-card bg-[#FFFDF8] p-3.5 sm:p-4 flex flex-col justify-between relative group shadow-xs hover:shadow-md"
    >
      {/* Top-left Sticker Badge (9M+) */}
      <div
        style={{
          backgroundColor: product.colors.badgeBg,
          color: product.colors.badgeText,
        }}
        className="sticker-badge absolute -top-3 -left-2 z-20 w-13 h-13 flex flex-col items-center justify-center text-center px-1 transform -rotate-6"
      >
        <span className="font-display text-xs font-bold leading-tight">
          {product.ageRange}
        </span>
      </div>

      {/* Top-right Favorite Heart Toggle */}
      {onToggleFavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.slug);
          }}
          aria-label={isFavorite ? `Hapus ${product.name} dari favorit` : `Simpan ${product.name} ke favorit`}
          className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-xs cursor-pointer transition-transform active:scale-90"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite ? 'fill-[#E94B35] text-[#E94B35]' : 'text-[#4A2525]/60 hover:text-[#E94B35]'
            }`}
          />
        </button>
      )}

      <div>
        {/* Colorful Packaging Backdrop Container */}
        <div
          onClick={handleCardClick}
          style={{ backgroundColor: product.colors.cardBg }}
          className="relative rounded-2xl p-4 sm:p-5 aspect-4/3 flex items-center justify-center overflow-hidden cursor-pointer mb-3.5"
        >
          {/* Decorative organic circle inside card backdrop */}
          <div
            style={{ backgroundColor: product.colors.accentBg }}
            className="w-36 h-36 sm:w-44 sm:h-44 rounded-full absolute opacity-65 transition-transform duration-200 group-hover:scale-105"
          />

          {!imgError && product.image ? (
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="relative z-10 w-full h-full object-cover rounded-xl transition-transform duration-200 group-hover:scale-105 shadow-xs"
            />
          ) : (
            <div className="relative z-10 flex flex-col items-center justify-center text-center p-4">
              <Doodle
                name={product.category === 'kremesan' ? 'carrot' : 'bowl'}
                size={48}
              />
              <span className="font-display text-sm text-[#6B1F2B] mt-2">
                {product.name}
              </span>
            </div>
          )}
        </div>

        {/* Clean Unboxed Metadata (Zero-Pill Discipline) */}
        <div className="px-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A2525]/70 mb-1">
            <span>{product.categoryDisplay}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#052C65]">{product.weight}</span>
            {product.bestSeller && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#D9008B] font-semibold">Favorit Bunda</span>
              </>
            )}
          </div>

          <h3 className="heading-card text-[#4A2525] mb-1">
            <a
              href={`/product/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                handleCardClick();
              }}
              className="hover:text-[#D9008B] transition-colors"
            >
              {product.name}
            </a>
          </h3>

          {/* Key Nutrition Line */}
          {product.nutritionFacts && (
            <p className="text-[11px] font-semibold text-[#55A64B] mb-1.5 truncate">
              Protein {product.nutritionFacts.proteinGram}g/saji · {product.nutritionFacts.keyNutrients[0]}
            </p>
          )}

          <p className="text-xs sm:text-sm text-[#4A2525]/75 line-clamp-2 leading-relaxed mb-3">
            {product.shortDescription}
          </p>
        </div>
      </div>

      {/* Interactive Size Selector (80g vs 125g), Price & Action Footer */}
      <div className="px-1 pt-2.5 border-t border-[#4A2525]/8 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          {/* Interactive Segmented Size Buttons on Card */}
          <div
            role="group"
            aria-label={`Pilih ukuran kemasan ${product.name}`}
            className="inline-flex items-center gap-1 bg-[#FFF7E8] p-1 rounded-xl border border-[#4A2525]/10"
          >
            {product.weightOptions.map((opt) => {
              const sz = opt.label;
              const isSelected = selectedSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#6B1F2B] text-white shadow-2xs'
                      : 'text-[#4A2525]/75 hover:text-[#6B1F2B]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>

          {/* Dynamic Price for Selected Size */}
          <div className="text-right">
            <span className="font-display text-base font-bold text-[#6B1F2B] tabular-nums block leading-tight">
              {formatPrice(activeWeightOption.price)}
            </span>
            {activeWeightOption.compareAtPrice && (
              <span className="text-[11px] text-[#4A2525]/45 line-through tabular-nums block leading-none">
                {formatPrice(activeWeightOption.compareAtPrice)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/product/${product.slug}`}
            onClick={(e) => {
              e.preventDefault();
              handleCardClick();
            }}
            style={{
              backgroundColor: product.colors.buttonBg,
              color: product.colors.buttonText,
            }}
            className="btn-playful flex-1 py-2.5 px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Lihat Gizi &amp; Detail</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </a>

          <button
            type="button"
            onClick={() => onAddToCart(product, 1, selectedSize)}
            aria-label={`Tambah ${product.name} kemasan ${selectedSize} ke Tas Bunda`}
            title={`Tambah kemasan ${selectedSize} (${formatPrice(activeWeightOption.price)})`}
            className="btn-playful p-2.5 bg-[#FFF7E8] hover:bg-[#FCC4C4] text-[#6B1F2B] shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>

        <a
          href={`/bandingkan?produk=${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/bandingkan?produk=${product.slug}`);
          }}
          className="w-full py-2 px-3 rounded-xl bg-[#FFF7E8]/90 hover:bg-[#BCE4F4]/60 text-[#6B1F2B] border border-[#4A2525]/10 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Scale className="w-3.5 h-3.5 text-[#D9008B] shrink-0" />
          <span>Bandingkan dengan Produk Lain</span>
        </a>
      </div>
    </article>
  );
};
