export const BLOG_ARTICLES_PER_PAGE = 5;

export interface PaginatedBlogResult<T> {
  featuredArticle: T | null;
  regularArticles: T[];
  gridArticles: T[];
  totalPages: number;
  activePage: number;
  isFirstPage: boolean;
}

/**
 * Keeps the newest/featured article inside the regular paginated collection.
 * Its featured status is purely a visual treatment applied to index 0 on page 1.
 * - Page 1: 1 featured article + up to `pageSize - 1` (4) regular articles (5 total)
 * - Page 2+: up to `pageSize` (5) regular articles
 * - Final page: remaining articles
 */
export function paginateBlogArticles<T>(
  sortedArticles: readonly T[],
  currentPage: number,
  pageSize: number = BLOG_ARTICLES_PER_PAGE
): PaginatedBlogResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const regularArticles = sortedArticles.slice(1);
  const totalPages = Math.max(1, Math.ceil(sortedArticles.length / safePageSize));
  const activePage = Math.min(Math.max(1, Math.floor(currentPage) || 1), totalPages);
  const isFirstPage = activePage === 1;
  const startIndex = (activePage - 1) * safePageSize;
  const pageArticles = sortedArticles.slice(startIndex, startIndex + safePageSize);
  const featuredArticle = isFirstPage ? (pageArticles[0] ?? null) : null;
  const gridArticles = isFirstPage ? pageArticles.slice(1) : pageArticles;

  return {
    featuredArticle,
    regularArticles,
    gridArticles,
    totalPages,
    activePage,
    isFirstPage,
  };
}

export type PaginationItem = number | 'ellipsis';
export type PaginationViewportMode = 'xs' | 'sm' | 'desktop';

/**
 * Generates compact, viewport-aware pagination items with dynamic ellipsis.
 * - `xs` (< 400px, e.g. 320px/375px/390px): max 5 slots (e.g. 1 2 3 … 8, 1 … 4 … 8, 1 … 6 7 8)
 * - `sm` (400px–639px, e.g. 414px/430px): shows immediate neighbors on middle pages (e.g. 1 … 3 4 5 … 8)
 * - `desktop` (>= 640px): shows all pages up to 9, otherwise compact ellipsis around active page
 */
export function getPaginationItems(
  activePage: number,
  totalPages: number,
  mode: PaginationViewportMode = 'desktop'
): PaginationItem[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeActive = Math.min(Math.max(1, Math.floor(activePage)), safeTotal);

  if (mode === 'xs') {
    if (safeTotal <= 5) {
      return Array.from({ length: safeTotal }, (_, i) => i + 1);
    }
    if (safeActive <= 2) {
      return [1, 2, 3, 'ellipsis', safeTotal];
    }
    if (safeActive >= safeTotal - 1) {
      return [1, 'ellipsis', safeTotal - 2, safeTotal - 1, safeTotal];
    }
    return [1, 'ellipsis', safeActive, 'ellipsis', safeTotal];
  }

  if (mode === 'sm') {
    if (safeTotal <= 6) {
      return Array.from({ length: safeTotal }, (_, i) => i + 1);
    }
    if (safeActive <= 2) {
      return [1, 2, 3, 'ellipsis', safeTotal];
    }
    if (safeActive >= safeTotal - 1) {
      return [1, 'ellipsis', safeTotal - 2, safeTotal - 1, safeTotal];
    }
    const start = Math.max(2, safeActive - 1);
    const end = Math.min(safeTotal - 1, safeActive + 1);
    const items: PaginationItem[] = [1];
    if (start > 2) items.push('ellipsis');
    for (let p = start; p <= end; p += 1) items.push(p);
    if (end < safeTotal - 1) items.push('ellipsis');
    items.push(safeTotal);
    return items;
  }

  if (safeTotal <= 9) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }
  if (safeActive <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', safeTotal];
  }
  if (safeActive >= safeTotal - 3) {
    return [1, 'ellipsis', safeTotal - 4, safeTotal - 3, safeTotal - 2, safeTotal - 1, safeTotal];
  }
  return [1, 'ellipsis', safeActive - 1, safeActive, safeActive + 1, 'ellipsis', safeTotal];
}

