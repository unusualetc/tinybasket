import React from 'react';
import { CheckCircle2, Clock, Layers } from 'lucide-react';
import type { EvidenceTier } from '../portfolioData';
import type { Article } from '../../lib/articlesData';
import { AnimatedSvgPath } from '../motion/MotionPrimitives';

export interface LightboxPayload {
  title: string;
  subtitle: string;
  tier: EvidenceTier;
  image?: string;
  bodyParagraphs: string[];
  metaPairs?: Array<{ label: string; value: string }>;
}

export interface SlideRenderProps {
  narrativeStep: number;
  revealAll: boolean;
  onSetNarrativeStep: (step: number) => void;
  onNextStepOrSlide: () => void;
  onNextSlide: () => void;
  onGoToSlide: (slideNumber: number) => void;
  onOpenLightbox: (payload: LightboxPayload) => void;
  liveArticles: Article[];
}

export function formatIdr(value: number): string {
  const abs = Math.abs(Math.round(value));
  const prefix = value < 0 ? '−Rp' : 'Rp';
  return `${prefix}${abs.toLocaleString('id-ID')}`;
}

/**
 * Unboxed typographic status label honoring zero-pill discipline.
 */
export const EvidenceStatusText: React.FC<{
  tier: EvidenceTier;
  dark?: boolean;
  className?: string;
}> = ({ tier, dark = false, className = '' }) => {
  if (tier === 'verified') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${
          dark ? 'text-[#BCE4F4]' : 'text-[#2D6E26]'
        } ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Terverifikasi di Sistem</span>
      </span>
    );
  }
  if (tier === 'conceptual') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${
          dark ? 'text-[#FFD84D]' : 'text-[#8C4C00]'
        } ${className}`}
      >
        <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Konsep / Model Simulasi</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${
        dark ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
      } ${className}`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Menunggu Bukti Tim</span>
    </span>
  );
};

/**
 * Animated SVG motif for Slide 01/02 symbolizing "From a little spoon to a bigger story".
 */
export const LittleSpoonMotifSvg: React.FC<{
  className?: string;
  articleCount?: number;
}> = ({ className = '', articleCount = 22 }) => (
  <svg
    viewBox="0 0 380 124"
    fill="none"
    className={className}
    aria-label="Diagram alur: Dari satu sendok MPASI menuju ekosistem digital SobatBunda"
    role="img"
  >
    <AnimatedSvgPath
      d="M46 78 C114 22, 214 20, 314 60"
      stroke="#6B1F2B"
      strokeWidth={2.2}
      strokeDasharray="6 6"
      opacity={0.55}
      delay={0.15}
      duration={0.9}
    />
    {/* Node 1: Little Spoon */}
    <circle cx="46" cy="78" r="24" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2.2" />
    <path
      d="M38 70 C42 64, 50 64, 52 71 C53 75, 49 79, 46 81 L37 90"
      stroke="#6B1F2B"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <text x="46" y="115" textAnchor="middle" fill="#4E151E" fontSize="11" fontWeight="700">
      1 Sendok MPASI
    </text>

    {/* Node 2: Catalog + Editorial */}
    <circle cx="186" cy="38" r="26" fill="#BCE4F4" stroke="#052C65" strokeWidth="2.2" />
    <rect
      x="175"
      y="28"
      width="22"
      height="20"
      rx="3"
      fill="#FFFDF8"
      stroke="#052C65"
      strokeWidth="2"
    />
    <line x1="180" y1="34" x2="192" y2="34" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
    <line x1="180" y1="40" x2="189" y2="40" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
    <text x="186" y="80" textAnchor="middle" fill="#052C65" fontSize="11" fontWeight="700">
      {articleCount}+ Artikel &amp; 24 SKU
    </text>

    {/* Node 3: SobatBunda Ecosystem */}
    <circle cx="322" cy="64" r="28" fill="#FFD84D" stroke="#6B1F2B" strokeWidth="2.2" />
    <path
      d="M322 50 L326 59 L336 60 L328 67 L330 77 L322 72 L314 77 L316 67 L308 60 L318 59 Z"
      fill="#FFFDF8"
      stroke="#6B1F2B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <text x="322" y="109" textAnchor="middle" fill="#4E151E" fontSize="11" fontWeight="700">
      Ekosistem SobatBunda
    </text>
  </svg>
);
