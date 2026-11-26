import React from 'react';
import { Doodle, type DoodleType } from './Doodle';

export interface DiscoveryCategoryItem {
  id: string;
  badgeTop: string;
  badgeSub: string;
  badgeBg: string;
  cardBg: string;
  circleBg: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
  doodle: DoodleType;
}

interface ProductCategoryCardProps {
  item: DiscoveryCategoryItem;
  onNavigate: (href: string) => void;
}

/**
 * Recreates the reference's iconic 4-column category cards with top-left circular sticker
 * badge, pastel colored square panel with inner circle, and warm yellow bottom CTA button.
 */
export const ProductCategoryCard: React.FC<ProductCategoryCardProps> = ({
  item,
  onNavigate,
}) => {
  return (
    <div
      onClick={() => onNavigate(item.href)}
      className="organic-card bg-[#FFFDF8] p-3.5 flex flex-col justify-between relative group cursor-pointer shadow-xs hover:shadow-md"
    >
      {/* Top-Left Circular Sticker Badge */}
      <div
        style={{ backgroundColor: item.badgeBg }}
        className="sticker-badge absolute -top-4 -left-3 z-20 w-16 h-16 flex flex-col items-center justify-center text-white text-center p-1 transform -rotate-12"
      >
        <span className="font-display text-base font-bold leading-none">
          {item.badgeTop}
        </span>
        <span className="font-display text-[11px] leading-tight opacity-95">
          {item.badgeSub}
        </span>
      </div>

      {/* Colored Panel with Inner Circle, Product Image & Unclipped Description */}
      <div
        style={{ backgroundColor: item.cardBg }}
        className="rounded-2xl p-4 sm:p-5 pb-6 flex-1 flex flex-col items-center justify-between relative overflow-hidden mb-3.5"
      >
        <div
          style={{ backgroundColor: item.circleBg }}
          className="w-40 h-40 sm:w-44 sm:h-44 rounded-full absolute top-6 left-1/2 -translate-x-1/2 transition-transform duration-200 group-hover:scale-105"
        />

        <div className="relative z-10 w-full flex items-center justify-center pt-1 pb-3">
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="w-full aspect-4/3 object-cover rounded-2xl shadow-sm transform group-hover:-translate-y-1 transition-transform duration-200"
          />
          <Doodle
            name={item.doodle}
            size={34}
            className="absolute -bottom-1 right-1 z-20 drop-shadow-2xs"
          />
        </div>

        <div className="relative z-10 text-center w-full px-1 pt-1">
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#4A2525]">
            {item.title}
          </h3>
          <p className="text-xs sm:text-[13px] text-[#4A2525]/85 leading-relaxed mt-1.5">
            {item.description}
          </p>
        </div>
      </div>

      {/* Full-width Yellow CTA Button (matching reference "Shop 6 months +" button) */}
      <a
        href={item.href}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onNavigate(item.href);
        }}
        className="btn-playful w-full py-2.5 px-4 bg-[#FFB81C] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm font-semibold text-center whitespace-nowrap cursor-pointer block"
      >
        {item.ctaLabel}
      </a>
    </div>
  );
};
