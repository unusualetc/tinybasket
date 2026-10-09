import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { BreadcrumbEntry } from '../../lib/seo';

interface BreadcrumbsProps {
  items: BreadcrumbEntry[];
  onNavigate: (href: string) => void;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items, onNavigate }) => {
  return (
    <nav aria-label="Breadcrumb" className="py-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#4A2525]/75">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.href}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />}
              {isLast ? (
                <span
                  aria-current="page"
                  className="font-semibold text-[#6B1F2B] truncate max-w-[220px] sm:max-w-xs"
                >
                  {item.name}
                </span>
              ) : (
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.href);
                  }}
                  className="hover:text-[#D9008B] hover:underline transition-colors whitespace-nowrap"
                >
                  {item.name}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
