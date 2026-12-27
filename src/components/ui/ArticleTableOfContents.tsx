import React, { useEffect, useState } from 'react';
import { ChevronDown, List } from 'lucide-react';
import {
  getStickyHeaderHeight,
  type ArticleTocItem,
} from '../../lib/articleToc';

interface ArticleTableOfContentsProps {
  items: ArticleTocItem[];
  contentRef: React.RefObject<HTMLElement | null>;
  articleSlug: string;
}

export const ArticleTableOfContents: React.FC<ArticleTableOfContentsProps> = ({
  items,
  contentRef,
  articleSlug,
}) => {
  // Collapsed by default (safe for SSR & mobile first); expanded on desktop via effect.
  const [isOpen, setIsOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const isDesktop = window.matchMedia('(min-width: 768px)').matches;
    setIsOpen(isDesktop);
    setActiveId(items[0]?.id || '');
  }, [articleSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (items.length === 0 || typeof window === 'undefined') return;

    let rafId: number | null = null;

    const updateActiveHeading = () => {
      rafId = null;
      const container = contentRef.current;
      if (!container) return;

      const headerOffset = getStickyHeaderHeight();
      const threshold = headerOffset + 36;
      const headings = Array.from(
        container.querySelectorAll<HTMLElement>('h2[id], h3[id]')
      );
      if (headings.length === 0) return;

      let currentId = headings[0].id;
      for (const heading of headings) {
        const rect = heading.getBoundingClientRect();
        if (rect.top <= threshold) {
          currentId = heading.id;
        } else {
          break;
        }
      }

      setActiveId((prev) => (prev === currentId ? prev : currentId));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveHeading);
    };

    updateActiveHeading();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [items, contentRef, articleSlug]);

  if (items.length < 2) {
    return null;
  }

  const handleItemClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    e.preventDefault();
    const container = contentRef.current;
    const target =
      (container && container.querySelector<HTMLElement>(`#${CSS.escape(id)}`)) ||
      document.getElementById(id);
    if (!target) return;

    const headerHeight = getStickyHeaderHeight();
    document.documentElement.style.setProperty(
      '--article-sticky-offset',
      `${headerHeight}px`
    );
    const targetTop = target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });

    setActiveId(id);

    // Keep mobile reading area uncluttered after selecting a section.
    if (
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(min-width: 768px)').matches
    ) {
      setIsOpen(false);
    }
  };

  return (
    <nav
      aria-label="Daftar Isi Artikel"
      className="article-toc max-w-[70ch] mx-auto mb-6 sm:mb-8 rounded-[14px] sm:rounded-2xl bg-[#FFF7E8] border border-[#6B1F2B]/14 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="article-toc-list"
        className="w-full px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FCC4C4]/15 transition-colors"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <List className="w-4 h-4 text-[#6B1F2B] shrink-0" aria-hidden="true" />
          <span className="article-toc-heading font-display text-[16px] sm:text-base font-semibold text-[#6B1F2B] truncate">
            Daftar Isi
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#6B1F2B]/80 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ol
          id="article-toc-list"
          className="px-4 pb-3.5 pt-2.5 sm:px-5 sm:pb-4 sm:pt-1.5 border-t border-[#6B1F2B]/10 space-y-2 sm:space-y-0.5"
        >
          {items.map((item) => {
            const isActive = activeId === item.id;
            const isH3 = item.level === 3;
            return (
              <li key={item.id} className={isH3 ? 'pl-4' : ''}>
                <a
                  href={`#${item.id}`}
                  onClick={(e) => handleItemClick(e, item.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`article-toc-link block py-1 px-2.5 sm:py-1.5 rounded-[6px] sm:rounded-lg border-l-2 text-left text-[14px] leading-[1.45] sm:leading-snug transition-colors ${
                    isH3
                      ? 'sm:text-[13.5px]'
                      : 'sm:text-[14.5px]'
                  } ${
                    isActive
                      ? 'border-[#6B1F2B] bg-[#FCC4C4]/22 text-[#6B1F2B] font-semibold'
                      : isH3
                        ? 'border-transparent text-[#4A2525]/76 hover:text-[#6B1F2B] hover:bg-[#FCC4C4]/12'
                        : 'border-transparent text-[#4A2525]/90 font-medium sm:font-normal hover:text-[#6B1F2B] hover:bg-[#FCC4C4]/12'
                  }`}
                >
                  {item.text}
                </a>
              </li>
            );
          })}
        </ol>
      )}
    </nav>
  );
};
