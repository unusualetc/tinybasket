import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, Send, CheckCircle2, ShieldCheck, Heart, ChefHat, AlertCircle } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { sectionImages } from '../../data/sectionImages';
import { ANALYTICS_PREFERENCES_EVENT } from '../../lib/ga4';
import { getWhatsAppCheckoutUrl } from '../../lib/utils';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { Doodle } from '../ui/Doodle';
import { KitchenTimelineSection } from '../ui/KitchenTimelineSection';
import { ReadyToJoinCtaSection } from '../ui/ReadyToJoinCtaSection';

interface StaticPageProps {
  page:
    | 'tentang-kami'
    | 'filosofi'
    | 'yang-kami-lakukan'
    | 'faq'
    | 'kontak'
    | 'kebijakan-privasi'
    | 'syarat-ketentuan';
  queryProduct?: string;
  currentRoute?: string;
  onNavigate: (href: string) => void;
}

export const StaticPagesView: React.FC<StaticPageProps> = ({
  page,
  queryProduct = '',
  currentRoute = '',
  onNavigate,
}) => {
  const [selectedFaqCat, setSelectedFaqCat] = useState<string>('Semua');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [contactName, setContactName] = useState('');
  const [contactMessage, setContactMessage] = useState(
    queryProduct
      ? `Halo SobatBunda, saya ingin menanyakan ketersediaan dan cara pemesanan untuk: ${queryProduct}`
      : ''
  );
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Tab state for 'tentang-kami': 'filosofi' or 'proses'
  const getInitialTab = (): 'filosofi' | 'proses' => {
    if (page === 'filosofi') return 'filosofi';
    if (page === 'yang-kami-lakukan') return 'proses';
    if (typeof window !== 'undefined') {
      const href = currentRoute || window.location.href;
      if (
        href.includes('/yang-kami-lakukan') ||
        href.includes('/standar-kualitas') ||
        href.includes('tab=proses') ||
        href.includes('#komitmen') ||
        href.includes('#bahan-proses') ||
        href.includes('#standar')
      ) {
        return 'proses';
      }
    }
    return 'filosofi';
  };

  const [activeAboutTab, setActiveAboutTab] = useState<'filosofi' | 'proses'>(getInitialTab);

  useEffect(() => {
    setActiveAboutTab(getInitialTab());
  }, [page, currentRoute]);

  const handleTabSwitch = (tab: 'filosofi' | 'proses') => {
    setActiveAboutTab(tab);
    if (tab === 'filosofi') {
      onNavigate('/filosofi');
    } else {
      onNavigate('/yang-kami-lakukan');
    }
  };

  if (page === 'tentang-kami' || page === 'filosofi' || page === 'yang-kami-lakukan') {
    const isFilosofi = activeAboutTab === 'filosofi';

    const editorialValues = [
      {
        num: '01',
        title: 'Menemani tanpa menghakimi',
        desc: 'Memasak menu segar maupun menambahkan taburan praktis SobatBunda adalah wujud kasih sayang yang sama besarnya di meja makan.',
        pastelBg: '#FFE8D6',
        accentBar: '#FF8A00',
        titleColor: '#6B1F2B',
        doodle: 'heart' as const,
      },
      {
        num: '02',
        title: 'Menghargai tahap usia si kecil',
        desc: 'Abon bertekstur ekstra halus untuk usia 6 bulan+, sedangkan Kremesan bertekstur renyah lembut mudah lumer mulai usia 8 bulan+.',
        pastelBg: '#E2F7E1',
        accentBar: '#55A64B',
        titleColor: '#14532D',
        doodle: 'spoon' as const,
      },
      {
        num: '03',
        title: 'Kejujuran dapur rumah',
        desc: 'Diolah dari protein hewani asli dan rempah Nusantara tanpa MSG sintetis serta tanpa pengawet—standar yang sama untuk keluarga kami.',
        pastelBg: '#F3E8FF',
        accentBar: '#8E00C8',
        titleColor: '#581C87',
        doodle: 'bowl' as const,
      },
    ];

    const qualityCommitments = [
      {
        title: 'Protein hewani asli',
        desc: 'Pilihan ayam, bebek, sapi, aneka ikan, dan jeroan.',
        bg: '#FFF7E8',
        border: 'border-[#FFD84D]/45',
        titleColor: '#6B1F2B',
        icon: <Doodle name="fish" size={24} />,
      },
      {
        title: 'Tanpa pengawet & MSG',
        desc: 'Gurih alami dari kaldu asli dan rempah dapur.',
        bg: '#E2F7E1',
        border: 'border-[#55A64B]/25',
        titleColor: '#14532D',
        icon: <Doodle name="carrot" size={24} />,
      },
      {
        title: 'Sesuai tahapan usia',
        desc: 'Abon halus 6M+ dan Kremesan mudah lumer 8M+.',
        bg: '#F3E8FF',
        border: 'border-[#8E00C8]/20',
        titleColor: '#581C87',
        icon: <Doodle name="bowl" size={24} />,
      },
      {
        title: 'Higienis & food-grade',
        desc: 'Peralatan higienis dan kemasan kedap udara.',
        bg: '#E3F5FC',
        border: 'border-[#052C65]/20',
        titleColor: '#052C65',
        icon: <ShieldCheck className="w-5 h-5 text-[#052C65]" aria-hidden="true" />,
      },
    ];

    return (
      <div className="py-5 sm:py-8 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div className="max-w-[1140px] mx-auto space-y-6 sm:space-y-8 pb-10">
          <div className="space-y-3">
            <Breadcrumbs
              items={[
                { name: 'Beranda', href: '/' },
                { name: 'Tentang SobatBunda', href: '/tentang-kami' },
                {
                  name: isFilosofi
                    ? 'Filosofi SobatBunda'
                    : 'Yang Kami Lakukan Dengan Serius',
                  href: isFilosofi ? '/filosofi' : '/yang-kami-lakukan',
                },
              ]}
              onNavigate={onNavigate}
            />

            {/* Compact Semantic Segmented Navigation (Zero outer container bloat) */}
            <nav
              aria-label="Halaman Tentang SobatBunda"
              className="grid grid-cols-2 sm:inline-flex items-center gap-2 pt-0.5"
            >
              <a
                href="/filosofi"
                aria-current={isFilosofi ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  handleTabSwitch('filosofi');
                }}
                className={`min-h-[44px] px-3.5 sm:px-5 py-2.5 rounded-full font-display text-xs min-[375px]:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  isFilosofi
                    ? 'bg-[#FF8A00] text-white shadow-xs'
                    : 'bg-[#FFFDF8] text-[#4A2525]/85 border border-[#4A2525]/12 hover:bg-[#FFF6CC] hover:text-[#6B1F2B]'
                }`}
              >
                <Heart
                  className={`w-4 h-4 shrink-0 ${isFilosofi ? 'fill-white' : 'text-[#FF8A00]'}`}
                  aria-hidden="true"
                />
                <span>Filosofi Kami</span>
              </a>
              <a
                href="/yang-kami-lakukan"
                aria-current={!isFilosofi ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  handleTabSwitch('proses');
                }}
                className={`min-h-[44px] px-3.5 sm:px-5 py-2.5 rounded-full font-display text-xs min-[375px]:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  !isFilosofi
                    ? 'bg-[#D9008B] text-white shadow-xs'
                    : 'bg-[#FFFDF8] text-[#4A2525]/85 border border-[#4A2525]/12 hover:bg-[#FCC4C4]/35 hover:text-[#6B1F2B]'
                }`}
              >
                <ChefHat
                  className={`w-4 h-4 shrink-0 ${!isFilosofi ? 'text-white' : 'text-[#D9008B]'}`}
                  aria-hidden="true"
                />
                <span>Komitmen Kami</span>
              </a>
            </nav>
          </div>

          {/* =================================================================
              PAGE 1: FILOSOFI SOBATBUNDA — Warm Editorial Brand Magazine
          ================================================================== */}
          {isFilosofi && (
            <div className="space-y-7 sm:space-y-9">
              {/* 1. Editorial Split Hero */}
              <section
                id="filosofi"
                className="bg-[#FCC4C4]/55 organic-panel p-5 sm:p-8 lg:p-10 relative overflow-hidden"
              >
                <Doodle
                  name="star"
                  size={44}
                  className="block scale-75 sm:scale-100 absolute top-3 right-3 sm:top-5 sm:right-6 rotate-12 opacity-85"
                />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-9 items-center relative z-10">
                  <div className="lg:col-span-7 space-y-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B1F2B]">
                      <Doodle name="heart" size={16} />
                      <span>nilai hangat &amp; cerita di balik meja makan</span>
                    </p>
                    <h1 className="heading-section text-[#6B1F2B] [text-wrap:balance]">
                      filosofi SobatBunda: Setiap Suapan Si Kecil Adalah Bahasa Kasih Sayang.
                    </h1>
                    <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed max-w-xl [text-wrap:pretty]">
                      Waktu makan bukan tentang menjadi paling sempurna, melainkan kebersamaan hangat bersama si kecil. Kami hadir tanpa menghakimi dengan lauk tabur kaya protein hewani yang praktis dan menenangkan hati.
                    </p>
                  </div>
                  <div className="lg:col-span-5 relative">
                    <img
                      src={siteConfig.ugcMainImage}
                      alt="Kebersamaan hangat Bunda dan si kecil bersama SobatBunda"
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] lg:aspect-[5/4] object-cover rounded-3xl border-4 border-[#FFFDF8] shadow-sm"
                    />
                    <Doodle
                      name="heart"
                      size={40}
                      className="block scale-75 sm:scale-100 absolute -bottom-3 -left-2 -rotate-12"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Merged Editorial Origin Story (Chapter 01 · Chapter 02) */}
              <section
                id="cerita"
                aria-labelledby="origin-story-heading"
                className="bg-[#FFFDF8] organic-panel p-5 sm:p-8 lg:p-10 border border-[#6B1F2B]/8 shadow-2xs space-y-6 sm:space-y-8 relative overflow-hidden"
              >
                <div className="max-w-2xl space-y-1.5">
                  <p className="text-xs font-bold text-[#FF8A00]">
                    cerita kami
                  </p>
                  <h2
                    id="origin-story-heading"
                    className="heading-section text-[#6B1F2B] [text-wrap:balance]"
                  >
                    berawal dari meja makan, tumbuh bersama Bunda.
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 md:gap-x-10">
                  {/* Chapter 01 */}
                  <article className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3.5 md:flex md:flex-col md:gap-4">
                    {/* Mobile left icon rail + desktop dedicated illustration row */}
                    <div className="flex flex-col items-center md:flex-row md:items-center md:h-12 md:w-full">
                      <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-[#FFF7E8] border border-[#FF8A00]/25 flex items-center justify-center shrink-0">
                        <Doodle name="heart" size={24} />
                      </div>

                      {/* Mobile: vertical dashed connector in dedicated left gutter */}
                      <div
                        aria-hidden="true"
                        className="md:hidden flex-1 w-0.5 pt-2 -mb-4 flex justify-center"
                      >
                        <span className="h-full border-l-2 border-dashed border-[#FF8A00]/40" />
                      </div>

                      {/* Desktop: organic curved dashed SVG strictly between Heart & Star badges */}
                      <div
                        aria-hidden="true"
                        className="hidden md:flex items-center flex-1 h-8 ml-3 -mr-7 pointer-events-none"
                      >
                        <svg
                          viewBox="0 0 320 32"
                          fill="none"
                          preserveAspectRatio="none"
                          className="w-full h-full overflow-visible"
                        >
                          <defs>
                            <linearGradient
                              id="originStoryConnectorGradient"
                              x1="0%"
                              y1="0%"
                              x2="100%"
                              y2="0%"
                            >
                              <stop offset="0%" stopColor="#FF8A00" stopOpacity="0.55" />
                              <stop offset="55%" stopColor="#FF8A00" stopOpacity="0.35" />
                              <stop offset="100%" stopColor="#052C65" stopOpacity="0.35" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M 2 18 C 78 4, 242 28, 318 14"
                            stroke="url(#originStoryConnectorGradient)"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeDasharray="6 6"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                      </div>
                    </div>

                    {/* Text column / row (completely separated from connecting line) */}
                    <div className="space-y-2 pb-1 md:pb-0">
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-bold text-[#FF8A00] tracking-wide block">
                          Chapter 01
                        </span>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#6B1F2B] leading-snug">
                          Awal perjalanan kami.
                        </h3>
                      </div>
                      <p className="text-sm text-[#4A2525]/85 leading-relaxed">
                        Lahir dari obrolan jujur para ibu di dapur rumah: cemas saat fase GTM, bingung memvariasikan protein hewani harian, dan lelah memasak menu rumit dari nol. Bunda tidak butuh tuntutan—melainkan teman yang mengerti.
                      </p>
                    </div>
                  </article>

                  {/* Chapter 02 */}
                  <article className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3.5 md:flex md:flex-col md:gap-4">
                    {/* Mobile left icon rail + desktop dedicated illustration row */}
                    <div className="flex flex-col items-center md:flex-row md:items-center md:h-12">
                      <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-[#E3F5FC] border border-[#052C65]/15 flex items-center justify-center shrink-0">
                        <Doodle name="star" size={24} />
                      </div>
                    </div>

                    {/* Text column / row */}
                    <div className="space-y-2">
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-bold text-[#052C65] tracking-wide block">
                          Chapter 02
                        </span>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#052C65] leading-snug">
                          Mengapa SobatBunda?
                        </h3>
                      </div>
                      <p className="text-sm text-[#4A2525]/85 leading-relaxed">
                        Kami memposisikan diri sebagai Teman—sahabat yang hadir di samping meja makan Bunda, mendengar tanpa menghakimi, dan menyiapkan taburan bernutrisi tinggi yang praktis setiap jam makan tiba.
                      </p>
                    </div>
                  </article>
                </div>
              </section>

              {/* 3. Editorial Values List (Clean Magazine Columns on Desktop, Horizontal Media List on Mobile) */}
              <section
                aria-labelledby="editorial-values-heading"
                className="px-1 sm:px-2 space-y-5 sm:space-y-7"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#4A2525]/10 pb-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#FF8A00]">
                      prinsip meja makan kami
                    </p>
                    <h2
                      id="editorial-values-heading"
                      className="heading-section text-[#6B1F2B] [text-wrap:balance]"
                    >
                      3 hal yang selalu kami percaya.
                    </h2>
                  </div>
                  <a
                    href="/yang-kami-lakukan"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      handleTabSwitch('proses');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D9008B] hover:underline shrink-0 cursor-pointer"
                  >
                    <span>Lihat standar dapur kami</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                {/* Mobile: Compact Horizontal List | Desktop: 3-Column Editorial Strip */}
                <ol className="divide-y divide-[#4A2525]/10 md:divide-y-0 md:grid md:grid-cols-3 md:gap-7">
                  {editorialValues.map((val) => (
                    <li
                      key={val.num}
                      className="py-4 first:pt-1 last:pb-1 md:py-0 flex items-start gap-3.5 md:flex-col md:gap-3"
                    >
                      <div
                        style={{ backgroundColor: val.pastelBg }}
                        className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs"
                      >
                        <Doodle name={val.doodle} size={28} />
                      </div>
                      <div className="min-w-0 space-y-1 md:pt-1 md:border-t-2 md:w-full" style={{ borderColor: val.accentBar }}>
                        <span
                          style={{ color: val.accentBar }}
                          className="text-[11px] font-bold tracking-wider uppercase block md:mt-2"
                        >
                          {val.num}
                        </span>
                        <h3
                          style={{ color: val.titleColor }}
                          className="font-display text-base sm:text-lg font-bold leading-snug"
                        >
                          {val.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4A2525]/80 leading-relaxed">
                          {val.desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* 4. Shared Product-Led Closing CTA */}
              <ReadyToJoinCtaSection
                onNavigate={onNavigate}
                eyebrow="lauk tabur untuk meja makan di rumah"
                headline="setiap suapan, bagian dari cerita si kecil."
                description="Temukan pilihan Kremesan Bayi dan Abon untuk menemani perjalanan MPASI si kecil."
                ctaLabel="Jelajahi Semua Produk"
                ctaHref="/shop"
                variant="baby-blue"
              />
            </div>
          )}

          {/* =================================================================
              PAGE 2: YANG KAMI LAKUKAN DENGAN SERIUS — Illustrated Quality Journal
          ================================================================== */}
          {!isFilosofi && (
            <div className="space-y-7 sm:space-y-9">
              {/* 1. Editorial Hero Standar Dapur */}
              <section
                id="komitmen"
                className="bg-[#BCE4F4]/45 organic-panel p-5 sm:p-8 lg:p-10 relative overflow-hidden"
              >
                <Doodle
                  name="carrot"
                  size={44}
                  className="block scale-75 sm:scale-100 absolute top-3 right-3 sm:top-5 sm:right-6 rotate-12 opacity-85"
                />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-9 items-center relative z-10">
                  <div className="lg:col-span-7 space-y-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#052C65]">
                      <ChefHat className="w-3.5 h-3.5 text-[#D9008B]" aria-hidden="true" />
                      <span>standar dapur &amp; komitmen mutu</span>
                    </p>
                    <h1 className="heading-section text-[#6B1F2B] [text-wrap:balance]">
                      yang kami lakukan dengan serius: Dari Bahan Segar Hingga Meja Makan Si Kecil.
                    </h1>
                    <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed max-w-xl [text-wrap:pretty]">
                      Menyiapkan pendamping makan bayi adalah amanah besar. Dapur kami bekerja dengan higienitas terjaga, protein hewani murni, dan penyesuaian tekstur presisi untuk tiap tahap usia si kecil.
                    </p>
                  </div>
                  <div className="lg:col-span-5 relative">
                    <img
                      src={sectionImages.editorialKitchen}
                      alt="Suasana dapur editorial SobatBunda yang higienis dan terstandar"
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] lg:aspect-[5/4] object-cover rounded-3xl border-4 border-[#FFFDF8] shadow-sm"
                    />
                    <Doodle
                      name="bowl"
                      size={42}
                      className="block scale-75 sm:scale-100 absolute -bottom-3 -left-2 -rotate-6"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Compact Responsive Quality Commitment Grid + Illustrated Kitchen Timeline */}
              <section
                id="standar"
                className="bg-[#FFFDF8] organic-panel p-5 sm:p-8 lg:p-9 space-y-7 border border-[#6B1F2B]/8 shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div className="max-w-2xl space-y-1">
                    <p className="text-xs font-bold text-[#D9008B]">
                      4 standar mutu dapur kami
                    </p>
                    <h2 className="heading-section text-[#6B1F2B] [text-wrap:balance]">
                      komitmen kualitas yang kami jalankan setiap hari
                    </h2>
                  </div>
                  <a
                    href="/filosofi"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      handleTabSwitch('filosofi');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#FF8A00] hover:underline shrink-0 cursor-pointer"
                  >
                    <span>Baca filosofi kami</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                {/* Mobile: Compact 2x2 Grid (with 1-col fallback <300px) | Desktop: 4 Columns */}
                <div className="grid grid-cols-1 min-[300px]:grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-2.5 sm:gap-3 lg:gap-4 items-stretch">
                  {qualityCommitments.map((item) => (
                    <article
                      key={item.title}
                      style={{ backgroundColor: item.bg }}
                      className={`organic-card p-3 min-[375px]:p-3.5 sm:p-4 border ${item.border} flex flex-col justify-start gap-2 sm:gap-2.5 h-full shadow-2xs`}
                    >
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#FFFDF8] flex items-center justify-center shadow-2xs shrink-0">
                        {item.icon}
                      </div>
                      <div className="space-y-1">
                        <h3
                          style={{ color: item.titleColor }}
                          className="font-display text-[13.5px] min-[375px]:text-[14.5px] sm:text-base font-bold leading-tight"
                        >
                          {item.title}
                        </h3>
                        <p className="text-[11.5px] min-[375px]:text-xs text-[#4A2525]/85 leading-snug sm:leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>

                {/* 3. Preserved & Refined Illustrated Kitchen Timeline */}
                <KitchenTimelineSection />
              </section>

              {/* 4. Shared Product-Led Closing CTA */}
              <ReadyToJoinCtaSection
                onNavigate={onNavigate}
                eyebrow="siap menemani jam makan si kecil"
                headline="dari dapur kami, untuk mangkuk si kecil."
                description="Kenali pilihan taburan SobatBunda dan temukan varian yang sesuai dengan kebutuhan si kecil."
                ctaLabel="Jelajahi Semua Produk"
                ctaHref="/shop"
                variant="baby-blue"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (page === 'faq') {
    const faqCategories = [
      'Semua',
      'Produk',
      'Penyimpanan',
      'Cara Penyajian',
      'Pengiriman',
      'Pemesanan',
      'MPASI',
    ];

    const faqItems = [
      {
        id: 'faq-1',
        category: 'Produk',
        q: 'Apa saja pilihan produk dan ukuran kemasan SobatBunda?',
        a: 'Tersedia 10 varian Kremesan Bayi (kemasan 80g & 125g) serta 2 varian Abon Bayi Ayam Kampung & Ikan Lele (kemasan 50g & 100g) dari protein hewani asli.',
      },
      {
        id: 'faq-2',
        category: 'Cara Penyajian',
        q: 'Bagaimana cara menyajikan Kremesan dan Abon SobatBunda?',
        a: 'Cukup taburkan 1–2 sendok makan (±10g) langsung di atas bubur, nasi tim hangat, atau lauk makan si kecil. Praktis tanpa perlu dimasak ulang.',
      },
      {
        id: 'faq-3',
        category: 'Penyimpanan',
        q: 'Bagaimana cara menyimpan produk setelah dibuka?',
        a: 'Gunakan sendok bersih dan kering, tutup rapat kembali kemasan, lalu simpan di tempat sejuk dan kering. Sebaiknya habiskan dalam 30 hari setelah segel dibuka.',
      },
      {
        id: 'faq-4',
        category: 'Pemesanan',
        q: 'Bagaimana cara memilih ukuran kemasan saat memesan?',
        a: 'Pilih ukuran kemasan yang diinginkan pada kartu atau halaman produk sebelum menekan tombol "Tambah ke Tas" atau memesan via WhatsApp.',
      },
      {
        id: 'faq-5',
        category: 'Pengiriman',
        q: 'Dari mana pesanan dikirim dan bagaimana pengemasannya?',
        a: 'Pesanan dikirim Senin–Sabtu dari dapur kami di Surakarta, Jawa Tengah ke seluruh Indonesia, lengkap dengan bubble wrap tebal dan kardus pelindung.',
      },
      {
        id: 'faq-6',
        category: 'MPASI',
        q: 'Untuk usia berapa produk SobatBunda bisa dikonsumsi?',
        a: 'Abon Bayi SobatBunda dengan tekstur serat ekstra halus (fluffy) selembut kapas cocok dikonsumsi si kecil mulai usia 6 bulan ke atas (6M+). Sedangkan Kremesan Bayi dengan tekstur renyah lembut yang mudah lumer dianjurkan untuk si kecil mulai usia 8 bulan ke atas (8M+). Seluruh varian kaya protein hewani murni serta dibuat tanpa MSG sintetis dan tanpa bahan pengawet.',
      },
    ];

    const visibleFaqs =
      selectedFaqCat === 'Semua'
        ? faqItems
        : faqItems.filter((f) => f.category === selectedFaqCat);

    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
        <div className="max-w-[960px] mx-auto pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Tanya Jawab (FAQ)', href: '/faq' },
            ]}
            onNavigate={onNavigate}
          />

          <div className="bg-[#FFF6CC] organic-panel p-6 sm:p-10 my-4">
            <h1 className="heading-section text-[#6B1F2B]">
              pertanyaan yang sering ditanyakan Bunda
            </h1>
            <p className="text-sm sm:text-base text-[#4A2525]/80 mt-2">
              Temukan informasi seputar produk, penyimpanan, cara penyajian, dan pemesanan SobatBunda.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 my-6">
            {faqCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedFaqCat(cat)}
                className={`btn-playful px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                  selectedFaqCat === cat
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFFDF8] text-[#4A2525] hover:bg-[#FCC4C4]/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-[#FFFDF8] organic-card border border-[#4A2525]/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#D9008B] block mb-0.5">
                        {item.category}
                      </span>
                      <span className="font-display text-base sm:text-lg font-bold text-[#6B1F2B]">
                        {item.q}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#D9008B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed border-t border-[#4A2525]/8 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'kontak') {
    const trimmedName = contactName.trim();
    const trimmedMessage = contactMessage.trim();
    const whatsappMessage = encodeURIComponent(
      `Halo Bunda Care SobatBunda, saya ${trimmedName || 'Bunda'}.\n\n${trimmedMessage}`
    );
    const whatsappForwardUrl = getWhatsAppCheckoutUrl(whatsappMessage);

    const handleContactSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!trimmedName || trimmedName.length < 2) {
        setContactError('Mohon isi nama Bunda minimal 2 huruf ya.');
        return;
      }
      if (!trimmedMessage || trimmedMessage.length < 8) {
        setContactError('Mohon tuliskan pertanyaan Bunda minimal beberapa kata agar kami bisa membantu dengan tepat.');
        return;
      }
      setContactError(null);
      setContactSubmitted(true);
    };

    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
        <div className="max-w-[1100px] mx-auto pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Hubungi Kami', href: '/kontak' },
            ]}
            onNavigate={onNavigate}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
            {/* Left Contact Channels */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#BCE4F4]/60 organic-panel p-6 sm:p-8 space-y-4">
                <Doodle name="heart" size={40} />
                <h1 className="heading-section text-[#6B1F2B]">
                  sapa tim SobatBunda
                </h1>
                <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                  Ada pertanyaan tentang varian Kremesan Bayi, Abon, atau ingin berkonsultasi mengenai pemesanan? Kami siap menemani Bunda.
                </p>

                <div className="space-y-3 pt-2 text-sm">
                  <a
                    href={siteConfig.socialLinks.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#E2F7E1] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D9008B]">WhatsApp Bunda Care</span>
                      <span className="text-[11px] font-bold text-[#2E7D32] bg-[#E2F7E1] px-2 py-0.5 rounded-full group-hover:bg-[#2E7D32] group-hover:text-white transition-colors">
                        Chat Sekarang ↗
                      </span>
                    </div>
                    <div className="font-display text-base text-[#6B1F2B] mt-1 font-bold">
                      {siteConfig.contact.whatsapp}
                    </div>
                  </a>

                  <a
                    href={siteConfig.socialLinks.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#E3F5FC] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D9008B]">TikTok SobatBunda</span>
                      <span className="text-[11px] font-bold text-[#052C65] bg-[#E3F5FC] px-2 py-0.5 rounded-full group-hover:bg-[#052C65] group-hover:text-white transition-colors">
                        Kunjungi ↗
                      </span>
                    </div>
                    <div className="font-display text-base text-[#6B1F2B] mt-1 font-bold">
                      {siteConfig.contact.tiktok}
                    </div>
                  </a>

                  <div className="p-4 rounded-2xl bg-[#FFFDF8]">
                    <div className="text-xs font-bold text-[#D9008B]">Email Resmi</div>
                    <div className="font-display text-base text-[#6B1F2B] mt-0.5">
                      {siteConfig.contact.email}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFDF8]">
                    <div className="text-xs font-bold text-[#D9008B]">Jam Operasional</div>
                    <div className="text-xs sm:text-sm text-[#4A2525] mt-0.5">
                      {siteConfig.contact.operationalHours}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Message Form */}
            <div className="lg:col-span-7 bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs">
              <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
                yuk, ngobrol bareng kami!
              </h2>
              <p className="text-xs sm:text-sm text-[#4A2525]/80 mb-6 leading-relaxed">
                Ada yang ingin Bunda tanyakan seputar produk atau pemesanan? Kami siap membantu dengan senang hati.
              </p>

              {contactSubmitted ? (
                <div className="p-6 rounded-3xl bg-[#E2F7E1] text-[#4A2525] space-y-3.5">
                  <CheckCircle2 className="w-8 h-8 text-[#2D6A2E]" />
                  <h3 className="font-display text-xl text-[#6B1F2B]">
                    Terima kasih, Bunda {trimmedName}!
                  </h3>
                  <p className="text-sm leading-relaxed">
                    Pesan Bunda sudah siap dikirim. Klik tombol di bawah ini untuk langsung terhubung dengan WhatsApp Bunda Care agar pertanyaan Bunda segera kami balas.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={whatsappForwardUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-playful min-h-[44px] px-5 py-2.5 bg-[#1F9D4F] hover:bg-[#198240] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Kirim via WhatsApp Bunda Care</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setContactSubmitted(false);
                        setContactMessage('');
                      }}
                      className="btn-playful min-h-[44px] px-5 py-2.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      Tulis Pesan Lain
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                  {contactError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-2xl bg-[#FFE8EE] border border-[#D9008B]/25 text-xs sm:text-sm text-[#6B1F2B] flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-[#D9008B] shrink-0" />
                      <span>{contactError}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="bunda-name"
                      className="block text-xs font-bold text-[#6B1F2B] mb-1.5"
                    >
                      Nama Bunda
                    </label>
                    <input
                      id="bunda-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => {
                        setContactName(e.target.value);
                        if (contactError) setContactError(null);
                      }}
                      placeholder="Contoh: Bunda Nadia"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/15 text-sm text-[#4A2525]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bunda-msg"
                      className="block text-xs font-bold text-[#6B1F2B] mb-1.5"
                    >
                      Apa yang ingin Bunda tanyakan?
                    </label>
                    <textarea
                      id="bunda-msg"
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => {
                        setContactMessage(e.target.value);
                        if (contactError) setContactError(null);
                      }}
                      placeholder="Ceritakan kebutuhan atau pertanyaan Bunda di sini..."
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/15 text-sm text-[#4A2525]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-playful min-h-[46px] px-7 py-3 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Legal Pages: Kebijakan Privasi & Syarat Ketentuan
  const isPrivacy = page === 'kebijakan-privasi';
  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[880px] mx-auto pb-12">
        <Breadcrumbs
          items={[
            { name: 'Beranda', href: '/' },
            {
              name: isPrivacy ? 'Kebijakan Privasi' : 'Syarat & Ketentuan',
              href: isPrivacy ? '/kebijakan-privasi' : '/syarat-ketentuan',
            },
          ]}
          onNavigate={onNavigate}
        />

        <article className="bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs space-y-5 mt-4">
          <h1 className="heading-section text-[#6B1F2B]">
            {isPrivacy ? 'Kebijakan Privasi SobatBunda' : 'Syarat & Ketentuan SobatBunda'}
          </h1>
          <p className="text-xs text-[#4A2525]/70">
            Informasi Resmi SobatBunda • Berlaku untuk layanan website dan pemesanan produk SobatBunda.
          </p>

          {isPrivacy ? (
            <div className="space-y-4 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
              <h2 className="font-display text-xl text-[#6B1F2B]">
                1. Informasi yang Kami Kumpulkan
              </h2>
              <p>
                SobatBunda menghormati privasi setiap Bunda yang mengunjungi situs ini. Informasi yang Bunda berikan secara sukarela saat menghubungi kami (seperti nama, nomor kontak, dan alamat pengiriman) hanya digunakan untuk memproses pesanan dan layanan pelanggan.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">
                2. Penggunaan &amp; Keamanan Data
              </h2>
              <p>
                Kami tidak memperjualbelikan data pribadi pelanggan kepada pihak ketiga. Data pelanggan dikelola secara aman dan hanya digunakan untuk keperluan layanan serta pemrosesan pesanan Bunda.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">3. Analitik Website (Opsional)</h2>
              <p>
                Dengan persetujuan Bunda, Google Analytics 4 menggunakan cookie analitik untuk mengukur kunjungan, interaksi katalog, artikel, dan klik menuju toko atau WhatsApp. Kami tidak mengirim isi pesan, nama, nomor kontak, atau isian formulir ke Analytics. Analitik dapat ditolak tanpa memengaruhi layanan belanja.
                Pelajari <a className="underline text-[#6B1F2B]" href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">cara Google menggunakan data dari situs mitra</a>.
              </p>
              <button type="button" className="rounded-xl border border-[#6B1F2B] px-3 py-2 font-semibold text-[#6B1F2B]" onClick={() => window.dispatchEvent(new Event(ANALYTICS_PREFERENCES_EVENT))}>Ubah preferensi analitik</button>
            </div>
          ) : (
            <div className="space-y-4 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
              <h2 className="font-display text-xl text-[#6B1F2B]">
                1. Ketentuan Umum Penggunaan Situs
              </h2>
              <p>
                Seluruh konten informasi produk dan artikel panduan MPASI di situs SobatBunda disediakan sebagai informasi umum dan pendamping perjalanan makan si kecil di rumah.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">
                2. Informasi Produk &amp; Pemesanan
              </h2>
              <p>
                Rincian varian, komposisi bahan, berat bersih, dan harga mengacu pada informasi resmi yang tertera pada kemasan produk SobatBunda saat transaksi dilakukan.
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
