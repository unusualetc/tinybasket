import React, { useEffect, useRef, useState } from 'react';

interface KitchenStepItem {
  stepNumber: string;
  title: string;
  description: string;
  cardBg: string;
  nodeBg: string;
  badgeColor: string;
  borderColor: string;
  illustration: React.ReactNode;
}

/** Step 01: Fresh mackerel/fish, prime meat & fresh herbs selection */
const StepIngredientsIllustration: React.FC = () => (
  <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className="w-16 h-16 sm:w-[72px] sm:h-[72px]">
    <circle cx="44" cy="44" r="38" fill="#FFFDF8" />
    {/* Fresh Fish Silhouette */}
    <path
      d="M18 46C24 33 41 31 53 39C58 41 62 34 65 32C64 40 64 50 65 58C62 56 58 49 53 51C41 59 24 57 18 46Z"
      fill="#55C9E8"
      stroke="#052C65"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <circle cx="28" cy="44" r="2.2" fill="#052C65" />
    {/* Fresh Beef/Protein Cut peeking behind */}
    <path
      d="M44 20C54 18 66 23 67 31C67 37 59 41 51 39C44 37 40 28 44 20Z"
      fill="#E94B35"
      stroke="#6B1F2B"
      strokeWidth="2.3"
    />
    <circle cx="54" cy="28" r="3.2" fill="#FFF7E8" />
    {/* Fresh Green Herb Leaf */}
    <path
      d="M27 25C30 19 38 19 40 25C35 28 30 28 27 25Z"
      fill="#55A64B"
      stroke="#2D6A2E"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Crisp Quality Sparkle */}
    <path
      d="M68 58L70 63L75 65L70 67L68 72L66 67L61 65L66 63L68 58Z"
      fill="#FFD84D"
      stroke="#4A2525"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

/** Step 02: Warm simmering broth pot, steam curls & aromatic spices */
const StepBrothIllustration: React.FC = () => (
  <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className="w-16 h-16 sm:w-[72px] sm:h-[72px]">
    <circle cx="44" cy="44" r="38" fill="#FFFDF8" />
    {/* Gentle Warm Steam Curls */}
    <path
      d="M32 30C30 25 34 21 32 16M44 28C42 22 46 18 44 13M56 30C54 25 58 21 56 16"
      stroke="#FF8A00"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Simmering Broth Pot Handles */}
    <path
      d="M17 44H24M64 44H71"
      stroke="#6B1F2B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Pot Body */}
    <rect
      x="24"
      y="36"
      width="40"
      height="32"
      rx="11"
      fill="#FF8A00"
      stroke="#6B1F2B"
      strokeWidth="2.6"
    />
    {/* Golden Broth Rim */}
    <ellipse
      cx="44"
      cy="37"
      rx="19"
      ry="5.5"
      fill="#FFD84D"
      stroke="#6B1F2B"
      strokeWidth="2.4"
    />
    {/* Aromatic Herb Leaf & Garlic Accent */}
    <path
      d="M37 36C39 32 45 32 47 36"
      fill="#55A64B"
      stroke="#2D6A2E"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="51" cy="53" r="4.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.8" />
    <circle cx="37" cy="55" r="3" fill="#FFF7E8" />
  </svg>
);

/** Step 03: Baby bowl, spoon, fluffy abon & airy golden kremesan textures */
const StepTextureIllustration: React.FC = () => (
  <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className="w-16 h-16 sm:w-[72px] sm:h-[72px]">
    <circle cx="44" cy="44" r="38" fill="#FFFDF8" />
    {/* Baby Spoon tucked in */}
    <path
      d="M61 17C66 17 69 21 67 27C66 31 61 33 56 31L41 46C39 48 36 45 38 43L53 28C52 23 55 17 61 17Z"
      fill="#BCE4F4"
      stroke="#052C65"
      strokeWidth="2.3"
    />
    {/* Fluffy Abon & Golden Kremesan Mound */}
    <path
      d="M23 47C23 37 33 32 41 35C46 28 57 29 61 36C66 36 69 41 67 47H23Z"
      fill="#FFD84D"
      stroke="#4A2525"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Fluffy Abon Floss Texture */}
    <path
      d="M32 41C35 38 39 38 41 41M49 39C52 36 56 36 58 39"
      stroke="#8E00C8"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Lavender MPASI Bowl */}
    <path
      d="M20 47H68C66 62 56 70 44 70C32 70 22 62 20 47Z"
      fill="#8E00C8"
      stroke="#4A2525"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path d="M35 70H53" stroke="#4A2525" strokeWidth="2.8" strokeLinecap="round" />
    {/* Happy Smile */}
    <path
      d="M39 56C41.5 59 46.5 59 49 56"
      stroke="#FFFDF8"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

/** Step 04: Airtight ziplock pouch & quality inspection seal */
const StepPackagingIllustration: React.FC = () => (
  <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className="w-16 h-16 sm:w-[72px] sm:h-[72px]">
    <circle cx="44" cy="44" r="38" fill="#FFFDF8" />
    {/* Food-Grade Pouch Body */}
    <rect
      x="24"
      y="20"
      width="38"
      height="48"
      rx="9"
      fill="#C5EFC3"
      stroke="#2D6A2E"
      strokeWidth="2.6"
    />
    {/* Double Ziplock Seal Line */}
    <path
      d="M27 30H59M27 34H59"
      stroke="#2D6A2E"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Cream Label Window */}
    <rect
      x="31"
      y="41"
      width="24"
      height="19"
      rx="5"
      fill="#FFFDF8"
      stroke="#2D6A2E"
      strokeWidth="1.8"
    />
    <path
      d="M36 48H50M36 53H46"
      stroke="#6B1F2B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Inspection Checkmark Seal */}
    <circle
      cx="62"
      cy="58"
      r="11.5"
      fill="#55A64B"
      stroke="#FFFDF8"
      strokeWidth="2.4"
    />
    <path
      d="M57 58L60.5 61.5L67 55"
      stroke="#FFFFFF"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const KITCHEN_STEPS: KitchenStepItem[] = [
  {
    stepNumber: 'Langkah 01',
    title: 'Seleksi Bahan Segar',
    description:
      'Pengecekan kualitas daging & ikan segar lokal dari mitra terpercaya.',
    cardBg: '#E3F5FC',
    nodeBg: '#BCE4F4',
    badgeColor: '#052C65',
    borderColor: 'rgba(5, 44, 101, 0.16)',
    illustration: <StepIngredientsIllustration />,
  },
  {
    stepNumber: 'Langkah 02',
    title: 'Perebusan Kaldu',
    description:
      'Mengekstrak rasa gurih alami dan sari protein bersama rempah aromatik.',
    cardBg: '#FFE8D6',
    nodeBg: '#FCC4C4',
    badgeColor: '#B84B00',
    borderColor: 'rgba(184, 75, 0, 0.16)',
    illustration: <StepBrothIllustration />,
  },
  {
    stepNumber: 'Langkah 03',
    title: 'Pengaturan Tekstur',
    description:
      'Penggilingan halus abon (6M+) dan penirisan renyah lembut kremesan (8M+).',
    cardBg: '#F3E8FF',
    nodeBg: '#E4CCFF',
    badgeColor: '#8E00C8',
    borderColor: 'rgba(142, 0, 200, 0.16)',
    illustration: <StepTextureIllustration />,
  },
  {
    stepNumber: 'Langkah 04',
    title: 'Pengemasan Kedap Udara',
    description:
      'Segel ziplock kedap udara & inspeksi keamanan sebelum dikirim ke Bunda.',
    cardBg: '#E2F7E1',
    nodeBg: '#C5EFC3',
    badgeColor: '#2D6A2E',
    borderColor: 'rgba(45, 106, 46, 0.18)',
    illustration: <StepPackagingIllustration />,
  },
];

export const KitchenTimelineSection: React.FC = () => {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0.25);

  // Progressively fill timeline connector cleanly with rAF + passive scroll listener
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;

      // Map element progress cleanly from entering bottom of viewport to mid-top
      const start = viewportH * 0.85;
      const end = viewportH * 0.25;
      const traveled = start - rect.top;
      const totalSpan = Math.max(1, rect.height + (start - end) * 0.5);
      const ratio = Math.max(0.18, Math.min(1, traveled / totalSpan));
      setScrollProgress(ratio);
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      ref={timelineRef}
      className="pt-6 sm:pt-8 border-t border-[#FFD84D]/40 space-y-6 sm:space-y-8"
    >
      {/* Editorial Section Copywriting */}
      <div className="max-w-2xl space-y-1.5">
        <p className="text-xs font-bold text-[#D9008B]">
          di balik setiap toples
        </p>
        <h3 className="heading-section text-[#6B1F2B] [text-wrap:balance]">
          dari dapur kami, ke mangkuk si kecil.
        </h3>
        <p className="text-sm text-[#4A2525]/85 leading-relaxed">
          Kenali setiap langkah di balik pembuatan taburan SobatBunda.
        </p>
      </div>

      {/* ===================================================================
          MOBILE & TABLET (< lg): Vertical Illustrated Timeline
          Left: Custom SVG illustration nodes + organic dashed vertical line
          Right: Compact step information card
      =================================================================== */}
      <div className="lg:hidden relative space-y-4">
        {/* Continuous vertical organic dashed backdrop path + progressive highlight line */}
        <div
          aria-hidden="true"
          className="absolute left-[40px] min-[375px]:left-[44px] top-10 bottom-10 w-1 -translate-x-1/2 pointer-events-none"
        >
          <div className="w-full h-full border-l-2 border-dashed border-[#6B1F2B]/25 mx-auto" />
          <div
            style={{
              transform: `scaleY(${scrollProgress})`,
              transformOrigin: 'top center',
            }}
            className="absolute inset-x-0 top-0 h-full w-1 bg-[#D9008B]/70 rounded-full transition-transform duration-200 ease-out"
          />
        </div>

        <ol className="space-y-4 relative z-10">
          {KITCHEN_STEPS.map((step) => (
            <li
              key={step.stepNumber}
              className="flex items-center gap-3 min-[375px]:gap-4"
            >
              {/* Left Illustration Medallion Node */}
              <div
                style={{
                  backgroundColor: step.nodeBg,
                  borderColor: step.borderColor,
                }}
                className="w-20 h-20 min-[375px]:w-[88px] min-[375px]:h-[88px] rounded-[24px] border-2 shrink-0 flex items-center justify-center shadow-xs relative z-10"
              >
                {step.illustration}
              </div>

              {/* Right Step Info Card */}
              <div
                style={{
                  backgroundColor: step.cardBg,
                  borderColor: step.borderColor,
                }}
                className="flex-1 min-w-0 organic-card border p-3.5 min-[375px]:p-4 space-y-1 shadow-2xs"
              >
                <span
                  style={{ color: step.badgeColor }}
                  className="text-[11px] font-bold tracking-wide block"
                >
                  {step.stepNumber}
                </span>
                <h4 className="font-display text-[15px] min-[375px]:text-base font-bold text-[#6B1F2B] leading-snug">
                  {step.title}
                </h4>
                <p className="text-xs text-[#4A2525]/85 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* ===================================================================
          DESKTOP (lg: >= 1024px): Horizontal 4-Step Illustrated Timeline
      =================================================================== */}
      <div className="hidden lg:block relative">
        {/* Horizontal dashed connector line connecting the 4 illustrated step medallions */}
        <div
          aria-hidden="true"
          className="absolute top-[52px] left-[12.5%] right-[12.5%] h-1 pointer-events-none z-0"
        >
          <div className="w-full h-0.5 border-t-2 border-dashed border-[#6B1F2B]/25" />
          <div
            style={{
              transform: `scaleX(${scrollProgress})`,
              transformOrigin: 'left center',
            }}
            className="absolute top-0 left-0 right-0 h-1 bg-[#D9008B]/65 rounded-full transition-transform duration-200 ease-out"
          />
        </div>

        <ol className="grid grid-cols-4 gap-5 relative z-10 items-stretch">
          {KITCHEN_STEPS.map((step) => (
            <li
              key={step.stepNumber}
              className="flex flex-col items-center text-center h-full group"
            >
              {/* Illustrated Node Medallion */}
              <div
                style={{
                  backgroundColor: step.nodeBg,
                  borderColor: step.borderColor,
                }}
                className="w-[104px] h-[104px] rounded-[30px] border-2 flex items-center justify-center shadow-sm mb-4 transition-transform duration-200 group-hover:-translate-y-1"
              >
                {step.illustration}
              </div>

              {/* Balanced Vertical Card */}
              <div
                style={{
                  backgroundColor: step.cardBg,
                  borderColor: step.borderColor,
                }}
                className="w-full flex-1 organic-card border p-5 flex flex-col justify-start space-y-2 shadow-2xs transition-transform duration-200 group-hover:-translate-y-0.5"
              >
                <span
                  style={{ color: step.badgeColor }}
                  className="text-xs font-bold tracking-wide"
                >
                  {step.stepNumber}
                </span>
                <h4 className="font-display text-base font-bold text-[#6B1F2B] leading-snug">
                  {step.title}
                </h4>
                <p className="text-xs text-[#4A2525]/85 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};
