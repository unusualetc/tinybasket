import React from 'react';
import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';

export interface ReadyToJoinCtaSectionProps {
  onNavigate: (href: string) => void;
  eyebrow?: string;
  headline?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  variant?: 'baby-blue' | 'navy';
}

/**
 * Shared Product-Led Closing CTA adapted from the former Homepage closing banner.
 * Preserves both original bowl/category photos, custom doodles, and single primary CTA
 * in a compact split-layout on desktop and stacked layout on mobile.
 */
export const ReadyToJoinCtaSection: React.FC<ReadyToJoinCtaSectionProps> = ({
  onNavigate,
  eyebrow = 'pilihan dapur SobatBunda',
  headline = 'setiap suapan, bagian dari cerita si kecil.',
  description = 'Temukan pilihan Kremesan Bayi dan Abon untuk menemani perjalanan MPASI si kecil.',
  ctaLabel = 'Jelajahi Semua Produk',
  ctaHref = '/shop',
  variant = 'baby-blue',
}) => {
  const isNavy = variant === 'navy';

  return (
    <section aria-labelledby="about-closing-cta-heading" className="pt-2">
      <div
        style={{
          backgroundColor: isNavy ? 'var(--color-navy)' : 'var(--color-blue)',
        }}
        className={`organic-panel p-5 sm:p-7 lg:p-8 relative overflow-hidden border ${
          isNavy
            ? 'text-white border-white/10'
            : 'text-[#6B1F2B] border-[#052C65]/10 shadow-xs'
        }`}
      >
        <Doodle
          name="fish"
          size={44}
          className="block scale-75 sm:scale-100 absolute top-2 right-3 sm:top-4 sm:right-6 rotate-12 opacity-85"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-center relative z-10">
          {/* Left Visual Collage of Original Product Bowl Photos */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 max-w-[260px] sm:max-w-[300px]">
              <img
                src={siteConfig.kremesanCategoryImage}
                alt="Kremesan Bayi SobatBunda"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="rounded-2xl object-cover aspect-square shadow-sm transform -rotate-3 border-3 border-[#FFFDF8]"
              />
              <img
                src={siteConfig.abonCategoryImage}
                alt="Abon SobatBunda"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="rounded-2xl object-cover aspect-square shadow-sm transform rotate-3 mt-2.5 border-3 border-[#FFFDF8]"
              />
            </div>
            <Doodle
              name="broccoli"
              size={50}
              className="block scale-75 sm:scale-100 absolute -bottom-3 left-1/2 -translate-x-1/2"
            />
          </div>

          {/* Right Compact Editorial Copy & Single Primary Yellow CTA */}
          <div className="lg:col-span-7 space-y-2.5 sm:space-y-3 text-center lg:text-left">
            <p
              className={`text-xs font-bold ${
                isNavy ? 'text-[#FFD84D]' : 'text-[#052C65]'
              }`}
            >
              {eyebrow}
            </p>
            <h2
              id="about-closing-cta-heading"
              className={`font-display text-2xl sm:text-3xl font-bold leading-tight [text-wrap:balance] ${
                isNavy ? 'text-white' : 'text-[#6B1F2B]'
              }`}
            >
              {headline}
            </h2>
            <p
              className={`text-sm sm:text-[15px] leading-relaxed max-w-xl mx-auto lg:mx-0 [text-wrap:pretty] ${
                isNavy ? 'text-white/90' : 'text-[#4A2525]/90'
              }`}
            >
              {description}
            </p>
            <div className="pt-1.5 flex justify-center lg:justify-start">
              <a
                href={ctaHref}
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
                  onNavigate(ctaHref);
                }}
                className="btn-playful min-h-[44px] px-6 py-2.5 bg-[#FFD84D] hover:bg-[#6B1F2B] text-[#6B1F2B] hover:text-white font-display text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors whitespace-nowrap"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
