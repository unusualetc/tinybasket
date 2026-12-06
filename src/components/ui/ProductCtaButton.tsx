import React from 'react';
import { ArrowRight } from 'lucide-react';

export interface ProductCtaButtonProps {
  href?: string;
  label: string;
  onClick?: (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>
  ) => void;
  disabled?: boolean;
  className?: string;
  showArrow?: boolean;
}

/**
 * Standardized primary product-detail CTA button using SobatBunda design tokens:
 * - Default: brand yellow background with burgundy text
 * - Hover (hover-capable pointer devices only): burgundy with white text
 * - Pressed (:active): darker burgundy with white text
 * - Focus (:focus-visible): visible accessible focus ring
 * - Disabled: neutral muted surface & text
 */
export const ProductCtaButton: React.FC<ProductCtaButtonProps> = ({
  href,
  label,
  onClick,
  disabled = false,
  className = '',
  showArrow = true,
}) => {
  const baseClasses =
    'btn-playful btn-product-cta flex-1 min-h-[42px] py-2.5 px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap select-none';

  if (href && !disabled) {
    return (
      <a
        href={href}
        onClick={onClick}
        className={`${baseClasses} cursor-pointer ${className}`.trim()}
      >
        <span>{label}</span>
        {showArrow && <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`${baseClasses} ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${className}`.trim()}
    >
      <span>{label}</span>
      {showArrow && <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
    </button>
  );
};
