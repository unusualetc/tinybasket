import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, ArrowDown, Heart, ShieldCheck } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { sectionImages } from '../../data/sectionImages';
import { getProductMainImage } from '../../data/productImages';
import type { Product } from '../../data/products';
import type { Article } from '../../lib/notion';
import { sortArticlesDescending } from '../../lib/articleSort';
import type { Testimonial } from '../../data/testimonials';
import { Doodle } from '../ui/Doodle';
import {
  NutritionIllustration,
  type NutritionIllustrationType,
} from '../ui/NutritionIllustration';
import { WaveDivider } from '../ui/WaveDivider';
import {
  ProductCategoryCard,
  type DiscoveryCategoryItem,
} from '../ui/ProductCategoryCard';
import { ProductCard } from '../ui/ProductCard';
import { ArticleCard } from '../ui/ArticleCard';
import { TestimonialCarousel } from '../ui/TestimonialCarousel';

interface HomeViewProps {
  products: Product[];
  articles: Article[];
  testimonials: Testimonial[];
  onNavigate: (href: string) => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
  onOpenQuiz?: () => void;
  onOpenCalculator?: () => void;
  favorites?: string[];
  onToggleFavorite?: (slug: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  articles,
  testimonials,
  onNavigate,
  onAddToCart,
  onOpenQuiz,
  onOpenCalculator,
  favorites = [],
  onToggleFavorite,
}) => {
  const discoveryCategories: DiscoveryCategoryItem[] = [
    {
      id: 'cat-kremesan',
      badgeTop: '10',
      badgeSub: 'varian',
      badgeBg: '#8E00C8',
      cardBg: '#F3E8FF',
      circleBg: '#E4CCFF',
      title: 'Kremesan Bayi',
      description: 'Taburan renyah kaya protein hewani untuk MPASI.',
      ctaLabel: 'Lihat 10 Kremesan +',
      href: '/shop/kremesan',
      image: siteConfig.kremesanCategoryImage,
      doodle: 'carrot',
    },
    {
      id: 'cat-abon',
      badgeTop: '2',
      badgeSub: 'varian',
      badgeBg: '#052C65',
      cardBg: '#E3F5FC',
      circleBg: '#BCE4F4',
      title: 'Abon Bayi',
      description: 'Abon ayam kampung & abon ikan lele ekstra halus tanpa pengawet.',
      ctaLabel: 'Lihat 2 Abon +',
      href: '/shop/abon',
      image: siteConfig.abonCategoryImage,
      doodle: 'spoon',
    },
    {
      id: 'cat-paket',
      badgeTop: '6',
      badgeSub: 'paket',
      badgeBg: '#55A64B',
      cardBg: '#FFE8D6',
      circleBg: '#FCC4C4',
      title: 'Paket Pilihan',
      description: 'Bundling hemat 3 produk sesuai kebutuhan gizi.',
      ctaLabel: 'Lihat 6 Paket +',
      href: '/shop/paket',
      image: sectionImages.paketBundling,
      doodle: 'bowl',
    },
    {
      id: 'cat-semua',
      badgeTop: '12',
      badgeSub: 'produk',
      badgeBg: '#6B1F2B',
      cardBg: '#E2F7E1',
      circleBg: '#BCE8BA',
      title: 'Semua Produk',
      description: 'Lihat lengkap 12 varian Kremesan & Abon.',
      ctaLabel: 'Belanja Semua +',
      href: '/shop',
      image: sectionImages.semuaProduk,
      doodle: 'broccoli',
    },
  ];

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);
  const sortedArticles = sortArticlesDescending(articles);
  const leadArticle = sortedArticles[0];
  const supportingArticles = sortedArticles.slice(1, 4);

  const benefitFeatures = [
    {
      title: 'kaya protein hewani asli',
      desc: '10 varian Kremesan & 2 varian Abon (Ayam Kampung & Ikan Lele) dari aneka ikan segar, unggas, hati, otak, serta daging sapi asli.',
      bg: '#E3F5FC',
      doodle: 'bowl' as const,
    },
    {
      title: 'pilihan kemasan praktis',
      desc: 'Tersedia ukuran ringkas untuk travelling & coba varian, serta ukuran lebih besar yang hemat untuk stok di meja makan.',
      bg: '#FFE8D6',
      doodle: 'spoon' as const,
    },
    {
      title: 'tanpa pengawet & MSG',
      desc: 'Diolah segar dengan kaldu asli, rempah aromatik alami, dan minyak kelapa sehingga gurih dan tidak amis.',
      bg: '#F3E8FF',
      doodle: 'carrot' as const,
    },
    {
      title: 'mudah lumer & disajikan',
      desc: 'Cukup taburkan 1–2 sendok makan di atas nasi tim hangat atau bubur bertekstur si kecil (Abon mulai usia 6 bulan+, Kremesan mulai 8 bulan+).',
      bg: '#E2F7E1',
      doodle: 'star' as const,
    },
  ];

  const benefitsTrackRef = useRef<HTMLDivElement | null>(null);
  const benefitsRafRef = useRef<number | null>(null);
  const [activeBenefitIndex, setActiveBenefitIndex] = useState(0);

  useEffect(() => {
    return () => {
      if (benefitsRafRef.current !== null) {
        window.cancelAnimationFrame(benefitsRafRef.current);
      }
    };
  }, []);

  const handleBenefitsScroll = () => {
    if (benefitsRafRef.current !== null) {
      window.cancelAnimationFrame(benefitsRafRef.current);
    }
    benefitsRafRef.current = window.requestAnimationFrame(() => {
      const container = benefitsTrackRef.current;
      if (!container) return;
      const cards = Array.from(container.children) as HTMLElement[];
      if (cards.length === 0) return;

      const { scrollLeft, clientWidth, scrollWidth } = container;
      if (scrollWidth <= clientWidth + 2) {
        setActiveBenefitIndex(0);
        return;
      }
      if (scrollLeft + clientWidth >= scrollWidth - 12) {
        setActiveBenefitIndex(cards.length - 1);
        return;
      }

      const padLeft = parseFloat(window.getComputedStyle(container).paddingLeft) || 0;
      let closestIdx = 0;
      let smallestDist = Infinity;
      cards.forEach((card, idx) => {
        const dist = Math.abs(card.offsetLeft - padLeft - scrollLeft);
        if (dist < smallestDist) {
          smallestDist = dist;
          closestIdx = idx;
        }
      });
      setActiveBenefitIndex(closestIdx);
    });
  };

  const scrollToBenefit = (index: number) => {
    const clamped = Math.max(0, Math.min(benefitFeatures.length - 1, index));
    setActiveBenefitIndex(clamped);
    const container = benefitsTrackRef.current;
    if (!container) return;
    const targetCard = container.children[clamped] as HTMLElement | undefined;
    if (!targetCard) return;

    const padLeft = parseFloat(window.getComputedStyle(container).paddingLeft) || 0;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const nextLeft = Math.min(maxScroll, Math.max(0, targetCard.offsetLeft - padLeft));
    container.scrollTo({ left: nextLeft, behavior: 'smooth' });
  };

  const handleBenefitsKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToBenefit(activeBenefitIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToBenefit(activeBenefitIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      scrollToBenefit(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      scrollToBenefit(benefitFeatures.length - 1);
    }
  };

  return (
    <div>
      {/* =====================================================================
          1. HERO SECTION (Editorial Baby Photography + Overlapping Typography + Cutout Stickers)
      ===================================================================== */}
      <section className="relative bg-[#FFF7E8] overflow-hidden">
        <div className="relative w-full max-w-[1440px] mx-auto min-h-[480px] sm:min-h-[560px] lg:min-h-[640px] flex items-center">
          {/* Large Dominant Baby Eating MPASI Photography */}
          <div className="absolute inset-0">
            <img
              src={siteConfig.heroImage}
              alt="Momen hangat Bunda menyuapi si kecil MPASI bersama SobatBunda"
              referrerPolicy="no-referrer"
              fetchPriority="high"
              className="w-full h-full object-cover object-[92%_center] sm:object-center"
            />
            {/* Measured Contrast Scrim so overlapping white hand-drawn typography has >4.5:1 contrast */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#4A2525]/70 via-[#4A2525]/35 to-transparent" />
          </div>

          {/* Overlapping Hand-Drawn Headline & Doodles (Inspired by Reference Hero) */}
          <div className="relative z-10 max-w-[1240px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="max-w-xl transform -rotate-2">
              <h1 className="heading-hero text-white drop-shadow-md">
                <span className="inline-flex items-center gap-2 flex-wrap">
                  <span>Teman</span>
                  <span className="relative inline-flex items-center text-[#FFD84D]">
                    kecil,
                    <Doodle name="heart" size={42} className="inline-block -mt-2 ml-1" />
                  </span>
                </span>
                <span className="block mt-1">petualangan besar</span>
                <span className="inline-flex items-center gap-1.5 flex-wrap mt-1">
                  <span>dimulai d</span>
                  <Doodle name="star" size={44} className="inline-block -mx-1" />
                  <span>ri sini!</span>
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-white/95 font-medium max-w-md leading-relaxed drop-shadow-xs rotate-1">
                Pilihan MPASI dan teman makan si kecil yang dibuat untuk menemani perjalanan makan, satu momen kecil setiap harinya.
              </p>
            </div>
          </div>

          {/* Hand-drawn Food Sticker Cutouts Overlapping Hero Boundaries (Well-spaced on Mobile & Desktop) */}
          <Doodle
            name="fish"
            size={82}
            className="block scale-75 sm:scale-100 absolute top-5 right-4 sm:top-10 sm:right-14 lg:right-24 z-20 rotate-12"
          />
          <Doodle
            name="carrot"
            size={100}
            className="block scale-75 sm:scale-100 absolute bottom-6 left-3 sm:bottom-8 sm:left-8 lg:left-14 z-20 -rotate-12"
          />
          <Doodle
            name="tomato"
            size={84}
            className="block scale-75 sm:scale-100 absolute bottom-2 left-[42%] z-20 rotate-6"
          />
          <Doodle
            name="onion"
            size={92}
            className="block scale-75 sm:scale-100 absolute bottom-5 right-3 sm:bottom-7 sm:right-10 lg:right-16 z-20 -rotate-6"
          />
        </div>

        {/* Scalloped Wave Transition into Cream Body + Centered Yellow CTA */}
        <div className="relative z-20 -mt-10">
          <WaveDivider fill="#FFF7E8" variant="scallop" />
          <div className="bg-[#FFF7E8] pb-6 pt-2 flex flex-wrap items-center justify-center gap-3 px-4">
            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/shop');
              }}
              className="btn-playful px-8 py-3.5 bg-[#FFB81C] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-base font-bold shadow-sm cursor-pointer inline-block"
            >
              Belanja Produk
            </a>
            <a
              href="/tentang-kami"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/tentang-kami');
              }}
              className="btn-playful px-6 py-3.5 bg-[#FFFDF8] hover:bg-[#FCC4C4]/40 text-[#6B1F2B] border border-[#6B1F2B]/15 font-display text-base font-semibold cursor-pointer inline-block"
            >
              Kenali SobatBunda
            </a>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. PRODUCT DISCOVERY ("temukan favorit si kecil" — 4 Colorful Category Cards)
      ===================================================================== */}
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] relative overflow-hidden">
        {/* Well-Spaced Falling Food Doodles in Section 2 (Far apart, asymmetrical) */}
        <Doodle
          name="apple"
          size={54}
          className="block scale-75 sm:scale-100 absolute top-4 left-3 sm:top-8 sm:left-10 -rotate-12 opacity-85"
        />
        <Doodle
          name="broccoli"
          size={54}
          className="block scale-75 sm:scale-100 absolute top-6 right-3 sm:top-10 sm:right-10 rotate-12 opacity-85"
        />
        <Doodle
          name="beef"
          size={54}
          className="block scale-75 sm:scale-100 absolute bottom-4 right-4 sm:bottom-8 sm:right-12 -rotate-6 opacity-85"
        />

        <div className="max-w-[1240px] mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 relative">
            <h2 className="heading-section text-[#6B1F2B] inline-block relative">
              temukan{' '}
              <span className="relative inline-block">
                favorit si kecil
                <span
                  aria-hidden="true"
                  className="block h-1.5 bg-[#FFB81C] rounded-full mt-1"
                />
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#4A2525]/80 mt-3 leading-relaxed">
              Pilihan camilan dan lauk pendamping untuk menemani momen makan si kecil.
            </p>
          </div>

          {/* 4 Colorful Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
            {discoveryCategories.map((item) => (
              <ProductCategoryCard
                key={item.id}
                item={item}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          2.5 INTERACTIVE MPASI TOOLS BANNER (Kuis Pas & Kalkulator Gizi)
      ===================================================================== */}
      <section className="py-6 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div className="max-w-[1240px] mx-auto bg-gradient-to-br from-[#FFFDF8] via-[#FFF7E8] to-[#FCEFEB] rounded-3xl p-6 sm:p-8 lg:p-9 border-2 border-[#6B1F2B]/12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD84D]/70 text-[#6B1F2B] text-xs font-bold">
                <span>✦</span>
                <span>Pusat Solusi Meja Makan</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl text-[#6B1F2B] leading-tight">
                Bingung Pilih Varian atau Si Kecil Sedang GTM?
              </h2>
              <p className="text-xs sm:text-sm text-[#4A2525]/80 leading-relaxed">
                Gunakan dua alat interaktif kami untuk menemukan varian paling tepat atau hitung tambahan nutrisi harian si kecil.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Tool 1: Quiz Card */}
              <div className="bg-white p-5 rounded-2xl border border-[#4A2525]/10 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#FCC4C4] text-[#D9008B] flex items-center justify-center mb-3">
                    <Doodle name="star" size={24} />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#6B1F2B] mb-1">
                    Kuis Cari Varian Pas
                  </h3>
                  <p className="text-xs text-[#4A2525]/75 leading-relaxed">
                    3 pertanyaan singkat (usia, tantangan makan, preferensi lauk) untuk temukan 3 varian paling pas.
                  </p>
                </div>
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={onOpenQuiz}
                    className="btn-playful w-full py-2.5 px-4 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Mulai Kuis 30 Detik</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Tool 2: Nutrition Calculator Card */}
              <div className="bg-white p-5 rounded-2xl border border-[#4A2525]/10 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#BCE4F4] text-[#052C65] flex items-center justify-center mb-3">
                    <Doodle name="bowl" size={24} />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#6B1F2B] mb-1">
                    Kalkulator Nutrisi Mangkuk
                  </h3>
                  <p className="text-xs text-[#4A2525]/75 leading-relaxed">
                    Hitung tambahan asupan Protein, Zat Besi, Kalsium &amp; Omega-3 dari 1 sdm taburan pilihan Bunda.
                  </p>
                </div>
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={onOpenCalculator}
                    className="btn-playful w-full py-2.5 px-4 bg-[#BCE4F4] hover:bg-[#052C65] hover:text-white text-[#052C65] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Hitung Gizi Mangkuk</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. FEATURED PRODUCTS ("favorit untuk si kecil")
      ===================================================================== */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] relative overflow-hidden">
        {/* Well-Spaced Falling Food Doodles in Section 3 */}
        <Doodle
          name="chicken"
          size={56}
          className="block scale-75 sm:scale-100 absolute top-3 right-4 lg:top-6 lg:left-1/2 lg:right-auto -rotate-12 opacity-85"
        />
        <Doodle
          name="fish"
          size={56}
          className="block scale-75 sm:scale-100 absolute bottom-3 left-4 lg:bottom-5 lg:left-10 rotate-12 opacity-85"
        />

        <div className="max-w-[1240px] mx-auto relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="heading-section text-[#6B1F2B]">
                favorit untuk si kecil
              </h2>
              <p className="text-sm sm:text-base text-[#4A2525]/80 mt-2">
                Temukan pilihan kremesan dan abon SobatBunda untuk menemani waktu makan di rumah.
              </p>
            </div>
            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/shop');
              }}
              className="btn-playful self-start sm:self-auto px-5 py-2.5 bg-[#FCC4C4] hover:bg-[#6B1F2B] hover:text-white text-[#6B1F2B] font-display text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Lihat Semua 12 Produk</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
            {featuredProducts.map((product) => (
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
      </section>

      {/* =====================================================================
          4. NUTRITIONAL GUIDE ("manfaat protein hewani untuk si kecil" — TKPI Kemenkes RI)
      ===================================================================== */}
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] relative overflow-hidden">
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
          {/* Nutritional Guide for SobatBunda's 12 Variants — Rich Visual Cards with Illustrations, Photos & Nutrient Bars */}
          <div className="bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs space-y-8 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 relative z-10">
              <div>
                <p className="text-xs font-bold text-[#D9008B] mb-1">
                  nutrisi di setiap taburan
                </p>
                <h2 className="heading-section text-[#6B1F2B]">
                  manfaat protein hewani untuk si kecil
                </h2>
                <p className="text-sm text-[#4A2525]/80 mt-1.5 max-w-xl">
                  Setiap bahan protein hewani punya keunggulan zat gizi unik untuk mendampingi tahapan tumbuh kembang si kecil.
                </p>
              </div>
              <a
                href="/bandingkan"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/bandingkan');
                }}
                className="btn-playful self-start md:self-auto px-5 py-2.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-xs sm:text-sm font-bold cursor-pointer inline-block"
              >
                Bandingkan Semua Varian
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 relative z-10">
              {[
                {
                  benefit: 'Perkembangan Otak & Saraf',
                  variants: 'Kremesan Ikan Kembung & Tenggiri',
                  shortDesc: 'Kaya DHA & EPA alami dari ikan laut segar untuk dukung kecerdasan dan fokus si kecil.',
                  slug: 'kremesan-ikan-kembung',
                  bg: '#E3F5FC',
                  accentBg: '#BCE4F4',
                  badgeText: 'Omega-3',
                  badgeColor: '#052C65',
                  illustration: 'fish-omega' as NutritionIllustrationType,
                  photo: getProductMainImage('kremesan-ikan-kembung'),
                  stats: [
                    { val: '52 kkal', label: 'Energi' },
                    { val: '2,8 g', label: 'Protein' },
                    { val: '220 mg', label: 'Omega-3' },
                  ],
                },
                {
                  benefit: 'Cegah Anemia & Tambah Darah',
                  variants: 'Kremesan Hati Ayam & Daging Sapi',
                  shortDesc: 'Sumber zat besi heme dan zinc yang paling mudah diserap tubuh bayi.',
                  slug: 'kremesan-hati-ayam',
                  bg: '#FFE8D6',
                  accentBg: '#FCC4C4',
                  badgeText: 'Tinggi Fe',
                  badgeColor: '#D9008B',
                  illustration: 'iron-meat' as NutritionIllustrationType,
                  photo: getProductMainImage('kremesan-hati-ayam'),
                  stats: [
                    { val: '54 kkal', label: 'Energi' },
                    { val: '3,1 g', label: 'Protein' },
                    { val: '1,6 mg', label: 'Zat Besi' },
                  ],
                },
                {
                  benefit: 'BB Booster & Lemak Baik',
                  variants: 'Kremesan Otak Sapi & Bebek',
                  shortDesc: 'Padat kalori sehat dan kolin alami untuk bantu kejar berat badan si kecil.',
                  slug: 'kremesan-otak-sapi',
                  bg: '#FFF6CC',
                  accentBg: '#FFE985',
                  badgeText: 'BB Booster',
                  badgeColor: '#FF8A00',
                  illustration: 'bb-booster' as NutritionIllustrationType,
                  photo: getProductMainImage('kremesan-otak-sapi'),
                  stats: [
                    { val: '60 kkal', label: 'Energi' },
                    { val: '4,1 g', label: 'Lemak Baik' },
                    { val: '39 mg', label: 'Kolin' },
                  ],
                },
                {
                  benefit: 'Kekuatan Tulang & Gigi',
                  variants: 'Kremesan Teri Nasi Segar',
                  shortDesc: 'Dari teri nasi basah tawar (tidak asin) yang tinggi kalsium dan fosfor alami.',
                  slug: 'kremesan-teri-nasi',
                  bg: '#E2F7E1',
                  accentBg: '#C5EFC3',
                  badgeText: 'Tinggi Ca',
                  badgeColor: '#55A64B',
                  illustration: 'calcium-anchovy' as NutritionIllustrationType,
                  photo: getProductMainImage('kremesan-teri-nasi'),
                  stats: [
                    { val: '51 kkal', label: 'Energi' },
                    { val: '3,2 g', label: 'Protein' },
                    { val: '68 mg', label: 'Kalsium' },
                  ],
                },
                {
                  benefit: 'Imunitas & Pemulihan Tubuh',
                  variants: 'Kremesan Gabus, Lele & Ayam',
                  shortDesc: 'Kaya albumin alami untuk bantu daya tahan tubuh dan penyerapan nutrisi.',
                  slug: 'kremesan-ikan-gabus',
                  bg: '#F3E8FF',
                  accentBg: '#E4CCFF',
                  badgeText: 'Albumin',
                  badgeColor: '#8E00C8',
                  illustration: 'albumin-broth' as NutritionIllustrationType,
                  photo: getProductMainImage('kremesan-ikan-gabus'),
                  stats: [
                    { val: '53 kkal', label: 'Energi' },
                    { val: '3,3 g', label: 'Protein' },
                    { val: '0,5 g', label: 'Albumin' },
                  ],
                },
                {
                  benefit: 'Protein Padat Serat Halus',
                  variants: 'Abon Ayam Kampung & Ikan Lele',
                  shortDesc: '100% daging asli bertekstur sehalus kapas untuk pelengkap bubur & nasi tim.',
                  slug: 'abon-ikan-lele',
                  bg: '#FFE8EE',
                  accentBg: '#FCC4C4',
                  badgeText: 'Ekstra Halus',
                  badgeColor: '#6B1F2B',
                  illustration: 'fluffy-abon' as NutritionIllustrationType,
                  photo: getProductMainImage('abon-ikan-lele'),
                  stats: [
                    { val: '48 kkal', label: 'Energi' },
                    { val: '4,6 g', label: 'Protein' },
                    { val: '14%', label: 'Zinc' },
                  ],
                },
              ].map((card) => (
                <article
                  key={card.benefit}
                  onClick={() => onNavigate(`/product/${card.slug}`)}
                  style={{ backgroundColor: card.bg }}
                  className="organic-card p-4 sm:p-5 cursor-pointer flex flex-col justify-between gap-3.5 relative group shadow-2xs hover:shadow-md"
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
                      <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-3 border-[#FFFDF8] shadow-xs shrink-0 transform -rotate-3 group-hover:rotate-0 transition-transform duration-200 bg-[#FFFDF8]">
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
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#6B1F2B] leading-snug">
                      <a
                        href={`/product/${card.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onNavigate(`/product/${card.slug}`);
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
                          <span className="block text-[10px] text-[#4A2525]/70 mt-0.5">
                            {st.label}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Short 1-Sentence Benefit Summary */}
                    <p className="text-xs text-[#4A2525]/85 leading-relaxed">
                      {card.shortDesc}
                    </p>
                  </div>

                  {/* Simple Clean Footer Link */}
                  <a
                    href={`/product/${card.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onNavigate(`/product/${card.slug}`);
                    }}
                    className="pt-2 border-t border-[#4A2525]/8 flex items-center justify-between text-xs font-bold text-[#6B1F2B] group-hover:text-[#D9008B]"
                  >
                    <span>Lihat Produk</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </a>
                </article>
              ))}
            </div>

            {/* Concise Scientific Data Source & AKG Reference Note */}
            <p className="text-[11px] text-[#4A2525]/65 leading-relaxed pt-1 relative z-10">
              *Estimasi gizi per 1 takaran saji (10g / ±1,5 sdm) berdasarkan acuan <strong>TKPI Kemenkes RI &amp; USDA</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. SOCIAL PROOF ("kata para Bunda" — Highchair Reviews Carousel)
      ===================================================================== */}
      <TestimonialCarousel
        testimonials={testimonials}
        onNavigate={onNavigate}
      />

      {/* =====================================================================
          6. USER GENERATED CONTENT COLLAGE + SOCIALS ("momen kecil, berarti besar")
      ===================================================================== */}
      <section className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div className="max-w-[1240px] mx-auto bg-[#FFFDF8] organic-panel p-4 sm:p-6 shadow-xs relative">
          <div className="bg-[#FCC4C4] rounded-3xl p-5 sm:p-8 lg:p-10 relative overflow-hidden">
            {/* 1. Heading */}
            <div className="max-w-xl mx-auto text-center">
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6B1F2B] leading-tight transform -rotate-1 inline-block">
                <span>momen kecil,</span>
                <span className="inline-flex items-center gap-1.5 ml-1.5">
                  berarti
                  <Doodle name="heart" size={32} />
                </span>
                <span className="block">besar setiap</span>
                <span className="inline-flex items-center gap-1">
                  h
                  <Doodle name="star" size={30} />
                  rinya!
                </span>
              </h2>
            </div>

            {/* 2. Gambar (Compact & Mobile-Friendly Photo Collage — No Excessive Scrolling) */}
            <div className="my-5 sm:my-7 relative max-w-4xl mx-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
                <div className="rounded-2xl overflow-hidden h-32 sm:h-44 lg:h-48 bg-[#FFF7E8] shadow-xs">
                  <img
                    src={siteConfig.ugcGalleryImages[0]}
                    alt="Momen si kecil lahap menyantap suapan pertama MPASI"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden h-32 sm:h-44 lg:h-48 bg-[#FFF7E8] shadow-xs">
                  <img
                    src={siteConfig.ugcGalleryImages[1]}
                    alt="Bunda dengan penuh kasih mendampingi si kecil di kursi makan"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden h-32 sm:h-44 lg:h-48 bg-[#FFF7E8] shadow-xs">
                  <img
                    src={siteConfig.ugcGalleryImages[2]}
                    alt="Keceriaan si kecil makan sendiri dengan mangkuk makan"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden h-32 sm:h-44 lg:h-48 bg-[#FFF7E8] shadow-xs relative">
                  <img
                    src={siteConfig.ugcGalleryImages[3]}
                    alt="Suasana hangat keluarga berkumpul di meja makan saat jam MPASI"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <Doodle
                name="carrot"
                size={48}
                className="block scale-75 sm:scale-100 absolute -top-3 -left-2 sm:-left-4 -rotate-12 z-10"
              />
              <Doodle
                name="banana"
                size={52}
                className="block scale-75 sm:scale-100 absolute -bottom-3 -right-2 sm:-right-4 z-10"
              />
            </div>

            {/* 3. Paragraph */}
            <p className="text-sm sm:text-base text-[#4A2525]/90 leading-relaxed max-w-2xl mx-auto text-center">
              Mulai usia 6 bulan untuk Abon bertekstur serat halus dan usia 8 bulan saat si kecil belajar tekstur renyah lembut Kremesan, temani mangkuk nasi tim hangatnya dengan taburan SobatBunda—setiap suapan lahapnya adalah kebahagiaan terbaik Bunda.
            </p>

            {/* 4. CTA Button with natural relevant downward arrow */}
            <div className="pt-5 relative z-10 flex flex-col items-center justify-center">
              <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#6B1F2B] mb-2.5 font-display bg-white/70 px-3.5 py-1.5 rounded-full shadow-2xs">
                <span>Yuk ngobrol bareng kami di sosial media</span>
                <ArrowDown className="w-4 h-4 text-[#FF8A00] animate-bounce shrink-0" />
              </div>
              <a
                href="/kontak"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/kontak');
                }}
                className="btn-playful inline-flex items-center gap-2.5 px-6 sm:px-8 py-3.5 bg-[#FFB81C] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm sm:text-base font-bold cursor-pointer shadow-md group transition-all"
              >
                <span>Sapa Kami di Sosial Media</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </a>
            </div>

            <Doodle
              name="strawberry"
              size={56}
              className="block scale-75 sm:scale-100 absolute -bottom-2 -right-2 opacity-90"
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. BRAND STORY & KOMITMEN KUALITAS ("cara kami menemani Bunda — lebih dari sekadar makanan")
      ===================================================================== */}
      <WaveDivider fill="#FFF6CC" bg="#FFF7E8" variant="organic" />

      <section
        style={{ backgroundColor: 'var(--color-soft-butter)' }}
        className="py-9 sm:py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      >
        {/* Well-Spaced Falling Food Doodles */}
        <Doodle
          name="apple"
          size={52}
          className="block scale-75 sm:scale-100 absolute top-3 left-3 sm:top-6 sm:left-10 -rotate-12 opacity-85"
        />
        <Doodle
          name="fish"
          size={54}
          className="block scale-75 sm:scale-100 absolute bottom-3 right-3 sm:bottom-6 sm:right-10 rotate-12 opacity-85"
        />

        <div className="max-w-[1240px] mx-auto space-y-6 sm:space-y-12 relative z-10">
          {/* Split Brand Story */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-bold text-[#D9008B]">
                cerita SobatBunda
              </p>
              <h2 className="heading-section text-[#6B1F2B]">
                lebih dari sekadar makanan
              </h2>

              {/* Mobile-only Photo Placement */}
              <div className="block lg:hidden relative my-4">
                <div className="organic-panel overflow-hidden bg-[#FFFDF8] p-2.5 shadow-sm">
                  <img
                    src={siteConfig.editorialKitchenImage}
                    alt="Bahan-bahan segar di dapur SobatBunda"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-56 sm:h-72 object-cover rounded-3xl"
                  />
                </div>
                <Doodle
                  name="tomato"
                  size={56}
                  className="block scale-75 sm:scale-100 absolute -bottom-3 -left-2 -rotate-6"
                />
                <Doodle
                  name="fish"
                  size={54}
                  className="block scale-75 sm:scale-100 absolute -top-3 -right-2 rotate-12"
                />
              </div>

              <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                Kami percaya perjalanan MPASI bukan perlombaan menuju piring yang selalu bersih sempurna. Setiap hari adalah momen baru bagi si kecil untuk mengenal rasa, dan bagi Bunda untuk menemukan ritme yang paling nyaman di rumah.
              </p>
              <p className="text-sm sm:text-base text-[#4A2525]/80 leading-relaxed">
                Itulah mengapa SobatBunda menghadirkan pilihan Kremesan Bayi dan Abon sebagai teman praktis di meja makan—lengkap dengan panduan hangat yang menemani Bunda tanpa menghakimi.
              </p>
              <div className="pt-2">
                <a
                  href="/tentang-kami"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/tentang-kami');
                  }}
                  className="btn-playful px-5 py-2.5 bg-[#BCE4F4] hover:bg-[#052C65] hover:text-white text-[#052C65] font-display text-sm font-semibold cursor-pointer inline-block"
                >
                  Baca Cerita Lengkap Kami
                </a>
              </div>
            </div>

            {/* Desktop Photo Placement */}
            <div className="hidden lg:block lg:col-span-6 relative">
              <div className="organic-panel overflow-hidden bg-[#FFFDF8] p-3 shadow-sm">
                <img
                  src={siteConfig.editorialKitchenImage}
                  alt="Bahan-bahan segar di dapur SobatBunda"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-72 sm:h-80 object-cover rounded-3xl"
                />
              </div>
              <Doodle
                name="tomato"
                size={60}
                className="block scale-75 sm:scale-100 absolute -bottom-4 -left-2 sm:-left-4 -rotate-6"
              />
              <Doodle
                name="fish"
                size={58}
                className="block scale-75 sm:scale-100 absolute -top-4 -right-2 sm:-top-5 sm:-right-4 rotate-12"
              />
            </div>
          </div>

          {/* 4 Positioning Feature Cards ("Why SobatBunda" — Mobile Peek Carousel, Desktop/Tablet Grid) */}
          <div className="relative">
            <div
              ref={benefitsTrackRef}
              onScroll={handleBenefitsScroll}
              onKeyDown={handleBenefitsKeyDown}
              tabIndex={0}
              role="region"
              aria-roledescription="carousel"
              aria-label="Keunggulan produk SobatBunda"
              className="relative flex items-stretch gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-pl-4 no-scrollbar -mx-4 px-4 pt-1.5 pb-2 overscroll-x-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1F2B]/60 rounded-3xl sm:mx-0 sm:px-0 sm:pt-0 sm:pb-0 sm:scroll-pl-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5"
            >
              {benefitFeatures.map((feat) => (
                <div
                  key={feat.title}
                  style={{ backgroundColor: feat.bg }}
                  className="w-[82%] max-w-[380px] shrink-0 snap-start snap-always sm:w-auto sm:max-w-none sm:shrink organic-card p-5 sm:p-6 flex flex-col justify-between gap-4 bg-white/80 shadow-2xs"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#FFFDF8] flex items-center justify-center shadow-2xs shrink-0">
                    <Doodle name={feat.doodle} size={32} />
                  </div>
                  <div>
                    <h3 className="heading-card text-[#6B1F2B] mb-1.5">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4A2525]/80 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Minimalist Mobile Pagination Indicator */}
            <div
              className="flex sm:hidden items-center justify-center gap-1 mt-2"
              role="tablist"
              aria-label="Pilih kartu keunggulan produk"
              onKeyDown={handleBenefitsKeyDown}
            >
              {benefitFeatures.map((feat, idx) => {
                const isActive = idx === activeBenefitIndex;
                return (
                  <button
                    key={feat.title}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Keunggulan ${idx + 1} dari ${benefitFeatures.length}: ${feat.title}`}
                    onClick={() => scrollToBenefit(idx)}
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1F2B]"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'w-6 bg-[#D9008B]'
                          : 'w-2 bg-[#4A2525]/25 hover:bg-[#4A2525]/45'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Two Secondary Navigation Pill Buttons on Mobile (50:50), Bold Feature Cards on Tablet/Desktop */}
          <div className="grid grid-cols-1 min-[300px]:grid-cols-2 gap-2 min-[375px]:gap-2.5 md:gap-6 text-left pt-0.5 md:pt-2 items-stretch">
            <a
              href="/filosofi"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                onNavigate('/filosofi');
              }}
              style={{ backgroundColor: 'var(--color-orange)' }}
              className="rounded-full md:rounded-[24px_28px_26px_24px] h-[46px] min-h-[44px] md:h-full px-2.5 min-[360px]:px-3.5 md:p-7 text-[#4A2525] md:text-white flex items-center justify-between md:shadow-sm cursor-pointer group transition-all duration-150 hover:-translate-y-0.5 md:hover:-translate-y-1 md:hover:scale-[1.01]"
            >
              {/* Mobile Compact Horizontal Pill Button */}
              <span className="flex md:hidden items-center justify-between gap-1 min-[360px]:gap-1.5 w-full min-w-0">
                <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-display text-[12px] min-[375px]:text-[13px] min-[414px]:text-[13.5px] font-bold leading-none text-center truncate">
                  Filosofi Kami
                </span>
                <ChevronRight
                  className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>

              {/* Desktop / Tablet Preserved Horizontal Card Layout */}
              <div className="hidden md:flex md:items-center md:justify-between md:gap-4 md:w-full">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#FFF7E8]/25 flex items-center justify-center shrink-0">
                    <Doodle name="heart" size={40} />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                      filosofi
                      <br />
                      SobatBunda
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 font-medium mt-1">
                      Nilai hangat &amp; cerita di balik meja makan
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-7 h-7 text-white/90 shrink-0 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </a>

            <a
              href="/yang-kami-lakukan"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                onNavigate('/yang-kami-lakukan');
              }}
              style={{ backgroundColor: 'var(--color-magenta)' }}
              className="rounded-full md:rounded-[24px_28px_26px_24px] h-[46px] min-h-[44px] md:h-full px-2.5 min-[360px]:px-3.5 md:p-7 text-white flex items-center justify-between md:shadow-sm cursor-pointer group transition-all duration-150 hover:-translate-y-0.5 md:hover:-translate-y-1 md:hover:scale-[1.01]"
            >
              {/* Mobile Compact Horizontal Pill Button */}
              <span className="flex md:hidden items-center justify-between gap-1 min-[360px]:gap-1.5 w-full min-w-0">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-display text-[12px] min-[375px]:text-[13px] min-[414px]:text-[13.5px] font-bold leading-none text-center truncate">
                  Komitmen Kami
                </span>
                <ChevronRight
                  className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>

              {/* Desktop / Tablet Preserved Horizontal Card Layout */}
              <div className="hidden md:flex md:items-center md:justify-between md:gap-4 md:w-full">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#BCE4F4]/30 flex items-center justify-center shrink-0">
                    <Doodle name="bowl" size={40} />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                      yang kami lakukan
                      <br />
                      dengan serius
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 font-medium mt-1">
                      Standar dapur, higienitas &amp; formulasi usia
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-7 h-7 text-white/90 shrink-0 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </a>
          </div>
        </div>
      </section>

      <WaveDivider fill="#FFF7E8" bg="#FFF6CC" variant="gentle" />

      {/* =====================================================================
          8. EDUCATIONAL CONTENT ("cerita dari dapur SobatBunda" — Notion CMS)
      ===================================================================== */}
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] relative overflow-hidden">
        {/* Well-Spaced Falling Food Doodles in Blog Section */}
        <Doodle
          name="egg"
          size={52}
          className="block scale-75 sm:scale-100 absolute top-3 right-4 lg:top-8 lg:right-1/3 rotate-12 opacity-85"
        />
        <Doodle
          name="tomato"
          size={52}
          className="block scale-75 sm:scale-100 absolute bottom-3 left-4 lg:bottom-6 lg:left-10 -rotate-12 opacity-85"
        />

        <div className="max-w-[1240px] mx-auto relative z-10">
          <div className="mb-6 sm:mb-8">
            <p className="text-xs font-bold text-[#D9008B] mb-1">
              blog &amp; cerita perjalanan MPASI
            </p>
            <h2 className="heading-section text-[#6B1F2B]">
              cerita dari dapur SobatBunda
            </h2>
            <p className="text-sm sm:text-base text-[#4A2525]/80 mt-2 max-w-xl">
              Mulai dari ide menu, tips makan, sampai hal-hal kecil yang sering bikin Bunda bertanya-tanya.
            </p>
          </div>

          {leadArticle && (
            <div className="space-y-6">
              <ArticleCard
                article={leadArticle}
                featuredLayout={true}
                onNavigate={onNavigate}
              />
              {supportingArticles.length > 0 && (
                <div className="hidden md:grid md:grid-cols-3 gap-6">
                  {supportingArticles.map((art) => (
                    <ArticleCard
                      key={art.id}
                      article={art}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
              <div className="pt-1 sm:pt-2 text-center">
                <a
                  href="/artikel"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    onNavigate('/artikel');
                  }}
                  className="btn-playful w-full sm:w-auto py-3 px-6 sm:px-7 bg-[#BCE4F4] hover:bg-[#052C65] hover:text-white text-[#052C65] font-display text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <span>Jelajahi Semua Artikel</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          9. STRONG COLORFUL CTA SECTION (Modeled on Reference's Deep Navy
             "join the tastebuddies club" Panel with Cyan Sticker & Doodles)
      ===================================================================== */}
      <section className="py-8 pb-10 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div
          style={{ backgroundColor: 'var(--color-navy)' }}
          className="max-w-[1240px] mx-auto organic-panel p-5 pb-6 sm:p-10 lg:p-12 text-white relative"
        >
          {/* Top-Left Cyan Sticker Badge */}
          <div
            style={{ backgroundColor: '#0095FF' }}
            className="sticker-badge absolute -top-6 left-6 sm:left-10 z-20 w-22 h-22 flex flex-col items-center justify-center text-center p-2 transform -rotate-12"
          >
            <span className="font-display text-lg font-bold leading-none">
              TEMAN
            </span>
            <span className="font-display text-xs leading-tight">
              MPASI
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center pt-5 sm:pt-4">
            {/* Left Visual Collage of Products & Guide */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <img
                  src={siteConfig.kremesanCategoryImage}
                  alt="Kremesan Bayi SobatBunda"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="rounded-2xl object-cover aspect-square shadow-lg transform -rotate-3 border-4 border-[#FFFDF8]"
                />
                <img
                  src={siteConfig.abonCategoryImage}
                  alt="Abon SobatBunda"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="rounded-2xl object-cover aspect-square shadow-lg transform rotate-3 mt-4 border-4 border-[#FFFDF8]"
                />
              </div>
              <Doodle
                name="broccoli"
                size={68}
                className="absolute -bottom-4 left-1/2 -translate-x-1/2"
              />
            </div>

            {/* Right CTA Copy & Buttons */}
            <div className="lg:col-span-7 space-y-3 sm:space-y-4 relative">
              <Doodle
                name="fish"
                size={54}
                className="block scale-75 sm:scale-100 absolute -top-5 right-2 sm:right-6 rotate-12 opacity-90"
              />
              <h2 className="heading-section text-white">
                Siap menemani momen makan si kecil?
              </h2>
              <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                Jelajahi 10 varian Kremesan Bayi dan 2 varian Abon dari dapur SobatBunda, atau temukan inspirasi menu dan tips harian di halaman Blog kami.
              </p>
              <div className="pt-1 sm:pt-2 grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 min-[375px]:gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                <a
                  href="/shop"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    onNavigate('/shop');
                  }}
                  className="h-[46px] min-h-[44px] px-3 sm:h-auto sm:px-7 sm:py-3 rounded-full sm:rounded-[16px_20px_18px_16px] bg-[#FFB81C] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-[13px] min-[375px]:text-[13.5px] min-[414px]:text-sm sm:text-base font-bold whitespace-nowrap flex items-center justify-center sm:inline-flex cursor-pointer transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0"
                >
                  Jelajahi Produk
                </a>
                <a
                  href="/artikel"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    onNavigate('/artikel');
                  }}
                  className="h-[46px] min-h-[44px] px-2.5 sm:h-auto sm:px-6 sm:py-3 rounded-full sm:rounded-[16px_20px_18px_16px] bg-white/15 hover:bg-white/25 text-white font-display text-[13px] min-[375px]:text-[13.5px] min-[414px]:text-sm sm:text-base font-semibold whitespace-nowrap flex items-center justify-center sm:inline-flex cursor-pointer transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0"
                >
                  Baca Blog
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
