import React from 'react';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';

interface ReadyToJoinCtaSectionProps {
  onNavigate: (href: string) => void;
}

/**
 * Reusable Navy Closing CTA Banner ("Siap menemani momen makan si kecil?").
 * Preserved with all original photos, doodles, and sticker assets for reuse
 * on the Tentang SobatBunda page in Phase 2.
 */
export const ReadyToJoinCtaSection: React.FC<ReadyToJoinCtaSectionProps> = ({
  onNavigate,
}) => {
  return (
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
          <span className="font-display text-xs leading-tight">MPASI</span>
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
              Jelajahi 10 varian Kremesan Bayi dan 2 varian Abon dari dapur
              SobatBunda, atau temukan inspirasi menu dan tips harian di halaman
              Blog kami.
            </p>
            <div className="pt-1 sm:pt-2 grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 min-[375px]:gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <a
                href="/shop"
                onClick={(e) => {
                  if (
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.altKey ||
                    e.button !== 0
                  ) {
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
                  if (
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.altKey ||
                    e.button !== 0
                  ) {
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
  );
};
