import React, { useState, useEffect } from 'react';
import {
  Plus,
  Minus,
  ShoppingBag,
  ExternalLink,
  ChevronDown,
  ArrowLeft,
  Scale,
} from 'lucide-react';
import type { Product } from '../../data/products';
import type { Article } from '../../lib/notion';
import { getRelatedProducts } from '../../lib/products';
import {
  formatPrice,
  getTikTokShopUrl,
  getWhatsAppSingleProductUrl,
} from '../../lib/utils';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ProductCard } from '../ui/ProductCard';
import { ArticleCard } from '../ui/ArticleCard';
import { Doodle } from '../ui/Doodle';
import { trackCheckout } from '../../lib/analytics';
import { TikTokIcon, WhatsAppIcon } from '../ui/Icons';

import { Heart } from 'lucide-react';

interface ProductDetailViewProps {
  product?: Product;
  articles: Article[];
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (slug: string) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  articles,
  onNavigate,
  onAddToCart,
  isFavorite = false,
  onToggleFavorite,
}) => {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(
    product?.weightOptions[0]?.label || '80g'
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<
    'gizi' | 'cerita' | 'komposisi' | 'penyajian' | 'penyimpanan'
  >('gizi');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedSize(product?.weightOptions[0]?.label || '80g');
    setQuantity(1);
  }, [product?.slug]);

  if (!product) {
    return (
      <div className="py-20 px-4 text-center max-w-xl mx-auto">
        <Doodle name="bowl" size={64} className="mx-auto mb-4" />
        <h1 className="heading-section text-[#6B1F2B] mb-2">
          Produk Tidak Ditemukan
        </h1>
        <p className="text-sm text-[#4A2525]/80 mb-6">
          Maaf Bunda, varian produk yang dicari tidak tersedia atau tautannya telah berubah.
        </p>
        <a
          href="/shop"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/shop');
          }}
          className="btn-playful px-6 py-3 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer inline-block"
        >
          Kembali ke Katalog Produk
        </a>
      </div>
    );
  }

  const gallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image];
  const currentImg = gallery[selectedImageIdx] || product.image;

  const activeWeightOption =
    product.weightOptions?.find((w) => w.label === selectedSize) ||
    product.weightOptions?.[0] || {
      label: '80g',
      weightGrams: 80,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
    };

  const relatedProducts = getRelatedProducts(product, 4);
  const recommendedArticles = articles.slice(0, 3);
  const nf = product.nutritionFacts;

  const sizeSmall = product.weightOptions[0]?.label || '80g';
  const sizeLarge = product.weightOptions[1]?.label || '125g';
  const servingsSmall =
    product.weightOptions[0]?.servingsCount ??
    (sizeSmall === '50g' ? nf.servingsPer50g : nf.servingsPer80g);
  const servingsLarge =
    product.weightOptions[1]?.servingsCount ??
    (sizeLarge === '100g' ? nf.servingsPer100g : nf.servingsPer125g);

  const productFaqs = [
    {
      q: `Apa manfaat utama ${product.name}?`,
      a: nf.benefitSummary,
    },
    {
      q: `Apa bedanya kemasan ${sizeSmall} dan ${sizeLarge}?`,
      a: `Kemasan ${sizeSmall} (±${servingsSmall} porsi) praktis dibawa bepergian atau untuk coba varian, sedangkan kemasan ${sizeLarge} (±${servingsLarge} porsi) lebih hemat untuk stok harian di rumah.`,
    },
    {
      q: 'Bagaimana cara menyajikannya?',
      a:
        product.category === 'abon'
          ? 'Cukup taburkan 1–2 sendok makan (±10g) di atas bubur halus atau nasi tim hangat si kecil (mulai usia 6 bulan+).'
          : 'Cukup taburkan 1–2 sendok makan (±10g) di atas bubur atau nasi tim hangat si kecil (mulai usia 8 bulan+).',
    },
    {
      q: 'Bagaimana cara penyimpanannya?',
      a: 'Ambil dengan sendok bersih & kering, tutup rapat kembali, dan simpan di tempat sejuk. Habiskan dalam 30 hari setelah dibuka.',
    },
  ];

  const formatDecimal = (val: number) => String(val).replace('.', ',');
  const formatServings = (val?: number) => {
    if (val === undefined || isNaN(val)) return '-';
    return val === 12.5 ? '12–13' : String(val).replace('.', ',');
  };

  return (
    <div className="py-4 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
      <div className="max-w-[1240px] mx-auto">
        {/* Mobile Top Navigation Bar: Clean Single Row */}
        <div className="flex sm:hidden items-center justify-between gap-2 pb-3">
          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/shop');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF8] border border-[#4A2525]/12 text-xs font-bold text-[#6B1F2B] shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Belanja</span>
          </a>
          <span className="text-xs font-bold text-[#D9008B]">
            {product.categoryDisplay}
          </span>
        </div>

        {/* Desktop Breadcrumbs & Back Button */}
        <div className="hidden sm:flex items-center justify-between gap-4 flex-wrap">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Belanja', href: '/shop' },
              {
                name: product.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi',
                href: `/shop/${product.category}`,
              },
              { name: product.name, href: `/product/${product.slug}` },
            ]}
            onNavigate={onNavigate}
          />

          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/shop');
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6B1F2B] hover:text-[#D9008B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Belanja</span>
          </a>
        </div>

        {/* Main Product Detail Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 mt-1 sm:mt-4 items-start">
          {/* LEFT: Large Image Gallery + Desktop Nutrition Snapshot */}
          <div className="lg:col-span-6 space-y-3 sm:space-y-4">
            <div
              style={{ backgroundColor: product.colors.cardBg }}
              className="organic-panel p-4 sm:p-10 relative aspect-4/3 flex items-center justify-center overflow-hidden shadow-xs"
            >
              <div
                style={{
                  backgroundColor: product.colors.badgeBg,
                  color: product.colors.badgeText,
                }}
                className="sticker-badge absolute top-3 left-3 sm:top-4 sm:left-4 z-20 w-13 h-13 sm:w-16 sm:h-16 flex flex-col items-center justify-center text-center p-1 transform -rotate-8"
              >
                <span className="font-display text-xs font-bold">
                  {product.ageRange}
                </span>
              </div>

              <img
                src={currentImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                fetchPriority="high"
                className="w-full h-full object-cover rounded-2xl sm:rounded-3xl shadow-md relative z-10"
              />

              <Doodle
                name={product.category === 'kremesan' ? 'carrot' : 'spoon'}
                size={52}
                className="block scale-75 sm:scale-100 absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-20"
              />
            </div>

            {/* Gallery Thumbnails */}
            {gallery.length > 1 && (
              <div className="flex items-center gap-2.5 sm:gap-3">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`Lihat foto ${idx + 1}`}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                      selectedImageIdx === idx
                        ? 'border-[#D9008B] scale-105'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Desktop-only Quick Nutrition Highlights Card under Gallery */}
            <div className="hidden lg:block bg-[#FFFDF8] organic-card p-5 border border-[#4A2525]/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-base font-bold text-[#6B1F2B]">
                  Ringkasan Gizi per Sajian (10g)
                </p>
                <span className="text-xs font-semibold text-[#55A64B] bg-[#E2F7E1] px-2.5 py-0.5 rounded-full">
                  ±1,5 sdm · Protein Asli
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-2xl bg-[#FFF7E8]">
                  <div className="font-display text-lg font-bold text-[#6B1F2B] tabular-nums whitespace-nowrap">
                    {nf.energyKcal} kkal
                  </div>
                  <div className="text-[11px] text-[#4A2525]/70">Energi</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-[#E3F5FC]">
                  <div className="font-display text-lg font-bold text-[#052C65] tabular-nums whitespace-nowrap">
                    {formatDecimal(nf.proteinGram)} g
                  </div>
                  <div className="text-[11px] text-[#052C65]/80">Protein</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-[#FFE8D6]">
                  <div className="font-display text-lg font-bold text-[#6B1F2B] tabular-nums whitespace-nowrap">
                    {formatDecimal(nf.totalFatGram)} g
                  </div>
                  <div className="text-[11px] text-[#4A2525]/70">Lemak</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-[#E2F7E1]">
                  <div className="font-display text-lg font-bold text-[#55A64B] tabular-nums whitespace-nowrap">
                    {nf.ironPercentAKG}%
                  </div>
                  <div className="text-[11px] text-[#4A2525]/70">AKG Besi</div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Contiguous Purchase Module */}
          <div className="lg:col-span-6 bg-[#FFFDF8] organic-panel p-4 sm:p-8 lg:p-10 shadow-xs space-y-4 sm:space-y-5">
            {/* Compact Metadata Line */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A2525]/75">
              <span className="font-bold text-[#D9008B]">
                {product.categoryDisplay}
              </span>
              <span aria-hidden="true">·</span>
              <span>Usia {product.ageRange}</span>
              <span aria-hidden="true">·</span>
              <span>Kemasan {activeWeightOption.label}</span>
            </div>

            {/* Product Name */}
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#6B1F2B] leading-snug">
              {product.name}
            </h1>

            {/* Price & Stock Status Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[#4A2525]/8">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-2xl sm:text-3xl font-bold text-[#4A2525] tabular-nums">
                  {formatPrice(activeWeightOption.price)}
                </span>
                {activeWeightOption.compareAtPrice && (
                  <span className="text-xs sm:text-sm text-[#4A2525]/45 line-through tabular-nums">
                    {formatPrice(activeWeightOption.compareAtPrice)}
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E2F7E1] text-[11px] font-bold text-[#2E7D32]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#55A64B]" />
                Siap Kirim
              </span>
            </div>

            {/* Short Description */}
            <p className="text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
              {product.shortDescription}
            </p>

            {/* Key Nutrient Chips */}
            <div className="flex flex-wrap gap-1.5">
              {nf.keyNutrients.map((kn) => (
                <span
                  key={kn}
                  className="px-2.5 py-1 rounded-xl bg-[#E2F7E1]/75 text-[#2E7D32] text-[11px] sm:text-xs font-bold"
                >
                  ✓ {kn}
                </span>
              ))}
            </div>

            {/* Mobile-only Compact Nutrition Snapshot (4 Neat Boxes) */}
            <div className="lg:hidden bg-[#FFF7E8]/80 rounded-2xl p-3 border border-[#4A2525]/8 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[#6B1F2B]">
                  Gizi per Takaran Saji (10g)
                </span>
                <span className="text-[11px] font-semibold text-[#4A2525]/70">
                  ± 1,5 sdm
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="py-2 px-1 rounded-xl bg-[#FFFDF8] border border-[#4A2525]/6">
                  <div className="font-display text-xs font-bold text-[#6B1F2B] tabular-nums whitespace-nowrap">
                    {nf.energyKcal} kkal
                  </div>
                  <div className="text-[10px] text-[#4A2525]/70 mt-0.5">Energi</div>
                </div>
                <div className="py-2 px-1 rounded-xl bg-[#E3F5FC]/70 border border-[#052C65]/8">
                  <div className="font-display text-xs font-bold text-[#052C65] tabular-nums whitespace-nowrap">
                    {formatDecimal(nf.proteinGram)} g
                  </div>
                  <div className="text-[10px] text-[#052C65]/80 mt-0.5">Protein</div>
                </div>
                <div className="py-2 px-1 rounded-xl bg-[#FFE8D6]/70 border border-[#6B1F2B]/8">
                  <div className="font-display text-xs font-bold text-[#6B1F2B] tabular-nums whitespace-nowrap">
                    {formatDecimal(nf.totalFatGram)} g
                  </div>
                  <div className="text-[10px] text-[#4A2525]/70 mt-0.5">Lemak</div>
                </div>
                <div className="py-2 px-1 rounded-xl bg-[#E2F7E1]/80 border border-[#55A64B]/12">
                  <div className="font-display text-xs font-bold text-[#2E7D32] tabular-nums whitespace-nowrap">
                    {nf.ironPercentAKG}%
                  </div>
                  <div className="text-[10px] text-[#4A2525]/70 mt-0.5">AKG Besi</div>
                </div>
              </div>
            </div>

            {/* Pack Weight Selector: 80 gram vs 125 gram (Stacked cleanly for mobile) */}
            <div className="space-y-2 pt-0.5">
              <span className="block text-xs sm:text-sm font-bold text-[#6B1F2B]">
                Pilih Ukuran Kemasan:
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {product.weightOptions.map((opt) => {
                  const isSelected = selectedSize === opt.label;
                  const porsiCount =
                    opt.servingsCount ??
                    (opt.label === '80g'
                      ? nf.servingsPer80g
                      : opt.label === '125g'
                      ? nf.servingsPer125g
                      : opt.label === '50g'
                      ? nf.servingsPer50g
                      : opt.label === '100g'
                      ? nf.servingsPer100g
                      : opt.weightGrams / 10);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSelectedSize(opt.label)}
                      className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#6B1F2B] bg-[#FFF7E8] shadow-2xs'
                          : 'border-[#4A2525]/12 bg-[#FFFDF8] hover:border-[#6B1F2B]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-sm sm:text-base font-bold text-[#6B1F2B]">
                          Kemasan {opt.label}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-[#6B1F2B] bg-[#6B1F2B]'
                              : 'border-[#4A2525]/30'
                          }`}
                        >
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>
                      <div className="font-display text-base sm:text-lg font-bold text-[#D9008B] tabular-nums mt-1">
                        {formatPrice(opt.price)}
                      </div>
                      <p className="text-[11px] text-[#4A2525]/70 mt-0.5 tabular-nums">
                        ± {formatServings(porsiCount)} porsi saji
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Purchase CTA Row */}
            <div className="pt-1 space-y-3">
              <div className="flex items-center justify-between gap-4 bg-[#FFF7E8] rounded-2xl px-3.5 py-2 border border-[#4A2525]/10">
                <span className="text-xs sm:text-sm font-bold text-[#4A2525]">
                  Jumlah ({activeWeightOption.label}):
                </span>
                <div className="inline-flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Kurangi jumlah"
                    className="w-8 h-8 rounded-xl bg-[#FFFDF8] border border-[#4A2525]/10 flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display text-base font-bold tabular-nums min-w-[24px] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Tambah jumlah"
                    className="w-8 h-8 rounded-xl bg-[#FFFDF8] border border-[#4A2525]/10 flex items-center justify-center text-[#4A2525] hover:bg-[#BCE4F4] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Primary Cart Button + Favorite Toggle */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddToCart(product, quantity, selectedSize)}
                  className="btn-playful flex-1 py-3.5 px-5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>
                    Tambah ke Tas · {formatPrice(activeWeightOption.price * quantity)}
                  </span>
                </button>

                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(product.slug)}
                    aria-label={isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                    title={isFavorite ? 'Tersimpan di Favorit' : 'Simpan ke Favorit'}
                    className="w-12 h-12 rounded-2xl bg-[#FFFDF8] hover:bg-white border-2 border-[#4A2525]/15 flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer shadow-xs"
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        isFavorite ? 'fill-[#E94B35] text-[#E94B35]' : 'text-[#4A2525]/60'
                      }`}
                    />
                  </button>
                )}
              </div>

              {/* Dual Direct Checkout Options: TikTok Shop & WhatsApp */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#6B1F2B] uppercase tracking-wider text-[11px]">
                    Atau Langsung Checkout:
                  </span>
                  <span className="text-[11px] text-[#2E7D32] font-semibold bg-[#E2F7E1] px-2 py-0.5 rounded-full">
                    Gratis Ongkir min. 120rb
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={getTikTokShopUrl(product)}
                    data-sb-checkout=""
                    onClick={() => trackCheckout('tiktok', [{ product, quantity, size: activeWeightOption.label, unitPrice: activeWeightOption.price }], 'product')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-playful w-full py-3 px-3 bg-[#111111] hover:bg-[#262626] text-white font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer group text-center"
                  >
                    <TikTokIcon className="w-4 h-4 shrink-0 text-[#25F4EE]" />
                    <span>Beli di TikTok Shop</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                  </a>

                  <a
                    href={getWhatsAppSingleProductUrl(
                      product.name,
                      quantity,
                      activeWeightOption.label,
                      activeWeightOption.price
                    )}
                    data-sb-checkout=""
                    onClick={() => trackCheckout('whatsapp', [{ product, quantity, size: activeWeightOption.label, unitPrice: activeWeightOption.price }], 'product')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-playful w-full py-3 px-3 bg-[#25D366] hover:bg-[#1ebd5b] text-white font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer group text-center"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>Pesan via WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                  </a>
                </div>

                <p className="text-[10.5px] text-center text-[#4A2525]/70 leading-tight">
                  Pilih <strong>TikTok Shop</strong> untuk voucher diskon &amp; promo ongkir, atau <strong>WhatsApp</strong> untuk chat langsung dengan Bunda Care.
                </p>
              </div>

              <a
                href={`/bandingkan?produk=${product.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/bandingkan?produk=${product.slug}`);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#FFF7E8] hover:bg-[#BCE4F4]/60 text-[#6B1F2B] border border-[#4A2525]/12 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Scale className="w-4 h-4 text-[#D9008B] shrink-0" />
                <span>Bandingkan dengan Produk Lain</span>
              </a>
            </div>

            {/* Compact Trust Highlights Strip */}
            <div className="pt-3 border-t border-[#4A2525]/10 grid grid-cols-2 gap-2 text-[11px] sm:text-xs text-[#4A2525]/85">
              <div className="p-2.5 rounded-xl bg-[#E2F7E1]/60 border border-[#2E7D32]/10">
                <strong className="block text-[#2E7D32] flex items-center gap-1 font-bold">
                  <span>🍃</span>
                  <span>Tanpa MSG &amp; Pengawet</span>
                </strong>
                <span className="text-[10.5px] text-[#4A2525]/80 leading-tight block mt-0.5">
                  Diolah dari kaldu protein hewani asli yang segar
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#111111]/5 border border-[#111111]/10">
                <strong className="block text-[#111111] flex items-center gap-1 font-bold">
                  <span>🚚</span>
                  <span>Bisa COD &amp; Bebas Ongkir</span>
                </strong>
                <span className="text-[10.5px] text-[#4A2525]/80 leading-tight block mt-0.5">
                  Voucher promo &amp; bayar di tempat via TikTok Shop
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#E3F5FC]/60 border border-[#052C65]/10">
                <strong className="block text-[#052C65] font-bold">
                  Tahan 30 Hari
                </strong>
                <span className="text-[10.5px] text-[#4A2525]/80 leading-tight block mt-0.5">
                  Tutup rapat &amp; simpan di suhu sejuk
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FFE8D6]/60 border border-[#6B1F2B]/10">
                <strong className="block text-[#6B1F2B] font-bold">
                  Packing Kardus &amp; Bubble
                </strong>
                <span className="text-[10.5px] text-[#4A2525]/80 leading-tight block mt-0.5">
                  Pelindung tebal gratis, tiba utuh &amp; renyah
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Below: Nutrition Facts, Product Story, Ingredients, Serving, Storage Tabs */}
        <div className="mt-8 sm:mt-12 bg-[#FFFDF8] organic-panel p-4 sm:p-10 shadow-2xs">
          <div
            role="tablist"
            aria-label="Detail Informasi Produk & Gizi"
            className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-4 border-b border-[#4A2525]/10 -mx-1 px-1"
          >
            {[
              { id: 'gizi', label: 'Nilai Gizi' },
              { id: 'cerita', label: 'Manfaat & Cerita' },
              { id: 'komposisi', label: 'Komposisi' },
              { id: 'penyajian', label: 'Cara Saji' },
              { id: 'penyimpanan', label: 'Penyimpanan' },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                type="button"
                onClick={() =>
                  setActiveTab(
                    tab.id as
                      | 'gizi'
                      | 'cerita'
                      | 'komposisi'
                      | 'penyajian'
                      | 'penyimpanan'
                  )
                }
                className={`btn-playful shrink-0 whitespace-nowrap px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFF7E8] text-[#4A2525] hover:bg-[#FCC4C4]/45'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pt-5 pb-2">
            {activeTab === 'gizi' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Left Nutrition Table */}
                <div className="lg:col-span-6 bg-[#FFF7E8] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#4A2525]/12">
                  <h2 className="font-display text-lg sm:text-xl text-[#6B1F2B] border-b-2 border-[#6B1F2B] pb-2 mb-3">
                    Informasi Nilai Gizi — {product.variantLabel}
                  </h2>
                  <div className="text-xs text-[#4A2525]/80 space-y-1 border-b border-[#4A2525]/15 pb-3 mb-3 tabular-nums">
                    <div>Takaran Saji: <strong>{nf.servingSize}</strong></div>
                    <div>
                      Sajian per Kemasan:{' '}
                      {product.weightOptions.map((opt, idx) => {
                        const count =
                          opt.servingsCount ??
                          (opt.label === '80g'
                            ? nf.servingsPer80g
                            : opt.label === '125g'
                            ? nf.servingsPer125g
                            : opt.label === '50g'
                            ? nf.servingsPer50g
                            : opt.label === '100g'
                            ? nf.servingsPer100g
                            : opt.weightGrams / 10);
                        return (
                          <React.Fragment key={opt.label}>
                            {idx > 0 && ' · '}
                            <strong>
                              {formatServings(count)} porsi ({opt.label})
                            </strong>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>

                  <table className="w-full text-xs sm:text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-[#4A2525]/15 text-left text-[#6B1F2B]">
                        <th className="py-1.5 font-bold">Zat Gizi per Sajian</th>
                        <th className="py-1.5 font-bold text-right">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#4A2525]/10">
                      <tr>
                        <td className="py-2 font-semibold">Energi Total</td>
                        <td className="py-2 text-right font-bold">{nf.energyKcal} kkal</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold text-[#052C65]">Protein Hewani</td>
                        <td className="py-2 text-right font-bold text-[#052C65]">{formatDecimal(nf.proteinGram)} g</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold">Lemak Total</td>
                        <td className="py-2 text-right font-bold">{formatDecimal(nf.totalFatGram)} g</td>
                      </tr>
                      <tr>
                        <td className="py-2 pl-3 text-[#4A2525]/75">Lemak Jenuh</td>
                        <td className="py-2 text-right">{formatDecimal(nf.saturatedFatGram)} g</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold">Karbohidrat Total</td>
                        <td className="py-2 text-right font-bold">{formatDecimal(nf.carbohydrateGram)} g</td>
                      </tr>
                      <tr>
                        <td className="py-2 pl-3 text-[#4A2525]/75">Gula Total</td>
                        <td className="py-2 text-right">{formatDecimal(nf.sugarGram)} g</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold">Natrium (Sodium)</td>
                        <td className="py-2 text-right font-bold">{nf.sodiumMg} mg</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold text-[#2E7D32]">Zat Besi (Iron)</td>
                        <td className="py-2 text-right font-bold text-[#2E7D32]">{nf.ironPercentAKG}% AKG*</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold">Kalsium (Calcium)</td>
                        <td className="py-2 text-right font-bold">{nf.calciumPercentAKG}% AKG*</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-semibold">Seng (Zinc)</td>
                        <td className="py-2 text-right font-bold">{nf.zincPercentAKG}% AKG*</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="text-[11px] text-[#4A2525]/65 mt-3 leading-relaxed">
                    *Persen AKG dihitung berdasarkan acuan standar AKG Bayi 6–11 bulan (Kemenkes RI).
                  </p>
                </div>

                {/* Right Nutritional Benefit Explanation */}
                <div className="lg:col-span-6 space-y-3.5">
                  <h3 className="font-display text-lg sm:text-2xl text-[#6B1F2B] leading-snug">
                    Mengapa Varian {product.variantLabel} Baik untuk Si Kecil?
                  </h3>
                  <p className="text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
                    {nf.benefitSummary}
                  </p>
                  <div className="p-4 rounded-2xl bg-[#E3F5FC]/60 space-y-2">
                    <div className="font-display text-xs sm:text-sm font-bold text-[#052C65]">
                      Keunggulan Utama {product.name}:
                    </div>
                    <ul className="list-disc pl-5 text-xs sm:text-sm text-[#4A2525]/85 space-y-1">
                      {nf.keyNutrients.map((kn) => (
                        <li key={kn}>{kn}</li>
                      ))}
                      <li>Tersedia dalam kemasan praktis {product.weight}</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'cerita' && (
              <div className="max-w-3xl space-y-3 text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
                <h2 className="font-display text-lg sm:text-2xl text-[#6B1F2B]">
                  Cerita di Balik {product.name}
                </h2>
                <p>{product.story}</p>
                <p>{product.description}</p>
              </div>
            )}
            {activeTab === 'komposisi' && (
              <div className="max-w-3xl space-y-3 text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
                <h2 className="font-display text-lg sm:text-2xl text-[#6B1F2B]">
                  Komposisi Bahan Alami
                </h2>
                <p>
                  Daftar komposisi untuk <strong>{product.name}</strong> (kemasan {product.weight}):
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {product.ingredients.map((ing) => (
                    <li
                      key={ing}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FFF7E8] text-xs sm:text-sm font-medium text-[#4A2525]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D9008B] shrink-0" />
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {activeTab === 'penyajian' && (
              <div className="max-w-3xl space-y-3 text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
                <h2 className="font-display text-lg sm:text-2xl text-[#6B1F2B]">
                  Saran Penyajian untuk Si Kecil
                </h2>
                <p>{product.servingSuggestion}</p>
              </div>
            )}
            {activeTab === 'penyimpanan' && (
              <div className="max-w-3xl space-y-3 text-xs sm:text-base text-[#4A2525]/85 leading-relaxed">
                <h2 className="font-display text-lg sm:text-2xl text-[#6B1F2B]">
                  Petunjuk Penyimpanan
                </h2>
                <p>{product.storageInfo}</p>
              </div>
            )}
          </div>
        </div>

        {/* Product FAQ Accordion */}
        <div className="mt-8 sm:mt-10 bg-[#FFFDF8] organic-panel p-4 sm:p-10 shadow-2xs">
          <h2 className="heading-section text-[#6B1F2B] mb-4 sm:mb-6">
            tanya jawab seputar {product.variantLabel}
          </h2>
          <div className="space-y-2.5 sm:space-y-3 max-w-3xl">
            {productFaqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-4 py-3.5 sm:px-5 sm:py-4 text-left flex items-center justify-between gap-3 font-display text-sm sm:text-lg font-bold text-[#6B1F2B] leading-snug cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#D9008B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 sm:px-5 sm:pb-4 text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-10 sm:mt-14">
          <div className="flex items-end justify-between gap-4 mb-4 sm:mb-6">
            <h2 className="heading-section text-[#6B1F2B]">
              varian lain untuk dicoba
            </h2>
            <div className="hidden sm:inline-flex items-center gap-4">
              <a
                href={`/bandingkan?produk=${product.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/bandingkan?produk=${product.slug}`);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#052C65] hover:underline cursor-pointer"
              >
                <span>Bandingkan dengan Produk Lain</span>
              </a>
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/shop');
                }}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D9008B] hover:underline cursor-pointer"
              >
                <span>Lihat Semua</span>
              </a>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {relatedProducts.map((rel, idx) => (
              <div
                key={rel.id}
                className={idx >= 2 ? 'hidden sm:block' : 'block'}
              >
                <ProductCard
                  product={rel}
                  onNavigate={onNavigate}
                  onAddToCart={(p, qty, sz) => onAddToCart(p, qty, sz)}
                />
              </div>
            ))}
          </div>
          <div className="sm:hidden mt-4 flex flex-col gap-2 text-center">
            <a
              href={`/bandingkan?produk=${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/bandingkan?produk=${product.slug}`);
              }}
              className="btn-playful w-full py-3 px-5 bg-[#FFD84D] text-[#4A2525] font-display text-xs font-bold cursor-pointer block"
            >
              Bandingkan dengan Produk Lain
            </a>
            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/shop');
              }}
              className="btn-playful w-full py-3 px-5 bg-[#FFFDF8] border border-[#4A2525]/15 text-[#6B1F2B] font-display text-xs font-bold cursor-pointer block"
            >
              Lihat Semua 12 Varian Produk
            </a>
          </div>
        </div>

        {/* Educational Article Recommendations */}
        {recommendedArticles.length > 0 && (
          <div className="mt-10 sm:mt-14 pb-8 sm:pb-10">
            <h2 className="heading-section text-[#6B1F2B] mb-4 sm:mb-6">
              bacaan pendamping waktu makan
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {recommendedArticles.map((art, idx) => (
                <div
                  key={art.id}
                  className={idx >= 1 ? 'hidden md:block' : 'block'}
                >
                  <ArticleCard
                    article={art}
                    onNavigate={onNavigate}
                  />
                </div>
              ))}
            </div>
            <div className="md:hidden mt-4 text-center">
              <a
                href="/artikel"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/artikel');
                }}
                className="btn-playful w-full py-3 px-5 bg-[#BCE4F4] text-[#052C65] font-display text-xs font-bold cursor-pointer block"
              >
                Lihat Artikel &amp; Cerita Lainnya
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
