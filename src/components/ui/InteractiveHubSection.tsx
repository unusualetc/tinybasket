import React from 'react';
import { ArrowRight } from 'lucide-react';
import { WaveDivider } from './WaveDivider';
import { trackAnalyticsEvent } from '../../lib/analytics';

interface InteractiveHubSectionProps {
  onOpenQuiz?: () => void;
  onOpenCalculator?: () => void;
}

/**
 * Lightweight custom SVG: Checklist & Product Matchmaker storybook illustration
 */
const ProductMatchmakerIllustration: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 140 124"
    fill="none"
    aria-hidden="true"
    className={`select-none pointer-events-none ${className}`}
  >
    {/* Soft organic cream backing */}
    <path
      d="M16 62C14 26 42 10 74 12C106 14 128 32 126 66C124 98 98 112 68 112C38 112 18 96 16 62Z"
      fill="#FFFDF8"
    />
    {/* Mini Jar Silhouette peeking behind clipboard */}
    <rect
      x="82"
      y="36"
      width="34"
      height="44"
      rx="9"
      transform="rotate(9 82 36)"
      fill="#FFD84D"
      stroke="#6B1F2B"
      strokeWidth="2.6"
    />
    <rect
      x="85"
      y="28"
      width="30"
      height="9"
      rx="4"
      transform="rotate(9 85 28)"
      fill="#FF8A00"
      stroke="#6B1F2B"
      strokeWidth="2.4"
    />
    <circle cx="97" cy="58" r="7" fill="#FFFDF8" stroke="#6B1F2B" strokeWidth="2" />
    {/* Checklist Clipboard */}
    <rect
      x="24"
      y="26"
      width="64"
      height="78"
      rx="13"
      transform="rotate(-4 24 26)"
      fill="#FFF7E8"
      stroke="#6B1F2B"
      strokeWidth="2.8"
    />
    {/* Clipboard Top Clip */}
    <rect
      x="43"
      y="18"
      width="24"
      height="11"
      rx="5.5"
      transform="rotate(-4 43 18)"
      fill="#FCC4C4"
      stroke="#6B1F2B"
      strokeWidth="2.5"
    />
    {/* Row 1 Checked */}
    <circle cx="39" cy="46" r="6" fill="#55A64B" />
    <path
      d="M36.2 46L38.2 48L42 44"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M50 45H75"
      stroke="#6B1F2B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Row 2 Checked */}
    <circle cx="39" cy="64" r="6" fill="#D9008B" />
    <path
      d="M36.5 64L38.5 66L42 62"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M51 63H73"
      stroke="#6B1F2B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Row 3 Checked */}
    <circle cx="40" cy="82" r="6" fill="#FF8A00" />
    <path
      d="M37.2 82L39.2 84L42.8 80"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M52 81H71"
      stroke="#6B1F2B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Playful 4-point Sparkle */}
    <path
      d="M114 14L116.5 21.5L124 24L116.5 26.5L114 34L111.5 26.5L104 24L111.5 21.5L114 14Z"
      fill="#FFD84D"
      stroke="#6B1F2B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="19" cy="28" r="4" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2" />
  </svg>
);

/**
 * Lightweight custom SVG: Warm MPASI Bowl, Baby Spoon & Nutrition Elements
 */
const NutritionBowlIllustration: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 140 124"
    fill="none"
    aria-hidden="true"
    className={`select-none pointer-events-none ${className}`}
  >
    {/* Soft organic cream backing */}
    <path
      d="M16 64C16 28 42 12 72 12C104 12 126 30 126 64C126 96 102 112 70 112C38 112 16 96 16 64Z"
      fill="#FFFDF8"
    />
    {/* Baby Spoon resting at angle */}
    <path
      d="M99 20C106 20 111 26 109 34C107 40 100 43 93 41L66 67C63 70 59 66 62 63L89 37C87 30 91 20 99 20Z"
      fill="#FCC4C4"
      stroke="#6B1F2B"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Fluffy MPASI & Kremesan Mound */}
    <path
      d="M32 62C33 48 45 41 56 45C62 35 78 35 84 44C95 40 107 47 108 62H32Z"
      fill="#FFD84D"
      stroke="#6B1F2B"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    {/* Protein Flake Dots on Top */}
    <circle cx="56" cy="53" r="2.2" fill="#FF8A00" />
    <circle cx="71" cy="48" r="2.4" fill="#D9008B" />
    <circle cx="85" cy="54" r="2.2" fill="#FF8A00" />
    {/* Warm Navy/Baby Blue MPASI Bowl */}
    <path
      d="M28 62H112C110 85 93 98 70 98C47 98 30 85 28 62Z"
      fill="#55C9E8"
      stroke="#052C65"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <path
      d="M52 98H88"
      stroke="#052C65"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    {/* Happy Smile on Bowl */}
    <path
      d="M61 77C65 82 75 82 79 77"
      stroke="#052C65"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Floating Nutrient Droplet Badges (Protein / Fe / Ω3) */}
    <circle cx="32" cy="30" r="10.5" fill="#FF8A00" stroke="#6B1F2B" strokeWidth="2.2" />
    <text
      x="32"
      y="33.5"
      textAnchor="middle"
      fontFamily="Fredoka, sans-serif"
      fontWeight="700"
      fontSize="8.5"
      fill="#FFFDF8"
    >
      Fe
    </text>
    <circle cx="115" cy="54" r="10.5" fill="#052C65" stroke="#FFFDF8" strokeWidth="2" />
    <text
      x="115"
      y="57.5"
      textAnchor="middle"
      fontFamily="Fredoka, sans-serif"
      fontWeight="700"
      fontSize="8.5"
      fill="#FFFFFF"
    >
      Ω3
    </text>
  </svg>
);

export const InteractiveHubSection: React.FC<InteractiveHubSectionProps> = ({
  onOpenQuiz,
  onOpenCalculator,
}) => {
  const handleQuizClick = () => {
    trackAnalyticsEvent('product_matchmaker_click', {
      section_name: 'sobatbunda_interactive_hub',
    });
    onOpenQuiz?.();
  };

  const handleCalculatorClick = () => {
    trackAnalyticsEvent('nutrition_calculator_click', {
      section_name: 'sobatbunda_interactive_hub',
    });
    onOpenCalculator?.();
  };

  return (
    <>
      <WaveDivider fill="#BCE4F4" bg="#FFF7E8" variant="gentle" />

      <section
        aria-labelledby="interactive-hub-heading"
        style={{ backgroundColor: '#BCE4F4' }}
        className="py-7 sm:py-12 lg:py-14 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      >
        {/* Lightweight Custom Decorative Ornaments (Sparkle, Baby Spoon & Mini Bowl) */}
        <svg
          width="68"
          height="68"
          viewBox="0 0 68 68"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block absolute top-5 left-5 lg:left-12 opacity-80 select-none pointer-events-none"
        >
          <path
            d="M34 6L39 24L57 29L39 34L34 52L29 34L11 29L29 24L34 6Z"
            fill="#FFD84D"
            stroke="#6B1F2B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="54" cy="50" r="5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2" />
        </svg>

        <svg
          width="74"
          height="74"
          viewBox="0 0 74 74"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block absolute bottom-4 right-5 lg:right-12 opacity-85 select-none pointer-events-none rotate-12"
        >
          <path
            d="M16 38H58C56 51 47 58 37 58C27 58 18 51 16 38Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M23 37C26 31 33 31 37 37C41 31 48 31 51 37"
            stroke="#FFFDF8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="57" cy="20" r="6" fill="#FFD84D" stroke="#6B1F2B" strokeWidth="2" />
        </svg>

        <div className="max-w-[1160px] mx-auto relative z-10">
          {/* Editorial Header */}
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-9">
            <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#052C65] mb-1.5">
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M10 1.5L12.1 7.9L18.5 10L12.1 12.1L10 18.5L7.9 12.1L1.5 10L7.9 7.9L10 1.5Z"
                  fill="#FFD84D"
                  stroke="#6B1F2B"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
              <span>SobatBunda Interactive</span>
            </p>

            <h2
              id="interactive-hub-heading"
              className="heading-section text-[#6B1F2B] [text-wrap:balance]"
            >
              MPASI nggak harus bikin Bunda{' '}
              <span className="relative inline-block">
                overthinking.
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

            <p className="text-sm sm:text-base text-[#052C65]/90 leading-relaxed mt-2.5 [text-wrap:pretty]">
              Kenali kebutuhan si kecil dan temukan pilihan MPASI yang sesuai lewat dua tools interaktif kami.
            </p>
          </div>

          {/* Two Balanced Feature Cards (Stacked Compact on Mobile, Side-by-Side on Tablet/Desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-7 items-stretch">
            {/* Card 1: Product Matchmaker */}
            <article className="bg-[#FFFDF8] organic-panel p-4 min-[375px]:p-5 sm:p-6 lg:p-7 border-2 border-[#6B1F2B]/12 shadow-[0_10px_28px_-10px_rgba(5,44,101,0.16)] flex flex-col justify-between gap-4 group transition-transform duration-200 hover:-translate-y-1">
              <div className="flex flex-row items-center gap-3.5 md:flex-col-reverse md:items-stretch lg:flex-row lg:items-center lg:gap-5">
                <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#D9008B]">
                    <span>01</span>
                    <span aria-hidden="true">·</span>
                    <span>Product Matchmaker</span>
                  </div>
                  <h3 className="font-display text-[17px] min-[375px]:text-lg sm:text-xl font-bold text-[#6B1F2B] leading-snug">
                    Temukan varian favorit si kecil!
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
                    Jawab 3 pertanyaan singkat untuk menemukan varian yang sesuai dengan kebutuhan si kecil.
                  </p>
                </div>

                <div className="w-[84px] h-[84px] min-[375px]:w-24 min-[375px]:h-24 md:w-full md:h-32 lg:w-36 lg:h-32 shrink-0 rounded-2xl bg-[#FCC4C4]/55 border border-[#6B1F2B]/10 flex items-center justify-center p-1.5 sm:p-2 transition-transform duration-200 group-hover:scale-[1.03]">
                  <ProductMatchmakerIllustration className="w-full h-full max-w-[126px]" />
                </div>
              </div>

              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={handleQuizClick}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-full sm:rounded-[16px_20px_18px_16px] bg-[#FFD84D] hover:bg-[#FF8A00] text-[#4A2525] hover:text-white font-display text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_3px_0_rgba(107,31,43,0.16)] cursor-pointer transition-all duration-150 active:translate-y-0.5"
                >
                  <span>Mulai Kuis 30 Detik</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </article>

            {/* Card 2: Nutrition Calculator */}
            <article className="bg-[#FFFDF8] organic-panel p-4 min-[375px]:p-5 sm:p-6 lg:p-7 border-2 border-[#6B1F2B]/12 shadow-[0_10px_28px_-10px_rgba(5,44,101,0.16)] flex flex-col justify-between gap-4 group transition-transform duration-200 hover:-translate-y-1">
              <div className="flex flex-row items-center gap-3.5 md:flex-col-reverse md:items-stretch lg:flex-row lg:items-center lg:gap-5">
                <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#052C65]">
                    <span>02</span>
                    <span aria-hidden="true">·</span>
                    <span>Nutrition Calculator</span>
                  </div>
                  <h3 className="font-display text-[17px] min-[375px]:text-lg sm:text-xl font-bold text-[#6B1F2B] leading-snug">
                    Ada apa di mangkuk si kecil?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
                    Kenali tambahan protein, zat besi, kalsium, dan Omega-3 dari taburan pilihan Bunda.
                  </p>
                </div>

                <div className="w-[84px] h-[84px] min-[375px]:w-24 min-[375px]:h-24 md:w-full md:h-32 lg:w-36 lg:h-32 shrink-0 rounded-2xl bg-[#FFF6CC] border border-[#6B1F2B]/10 flex items-center justify-center p-1.5 sm:p-2 transition-transform duration-200 group-hover:scale-[1.03]">
                  <NutritionBowlIllustration className="w-full h-full max-w-[126px]" />
                </div>
              </div>

              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={handleCalculatorClick}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-full sm:rounded-[16px_20px_18px_16px] bg-[#6B1F2B] hover:bg-[#D9008B] text-white font-display text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_3px_0_rgba(74,37,37,0.2)] cursor-pointer transition-all duration-150 active:translate-y-0.5"
                >
                  <span>Hitung Gizi Mangkuk</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      <WaveDivider fill="#FFF7E8" bg="#BCE4F4" variant="organic" />
    </>
  );
};
