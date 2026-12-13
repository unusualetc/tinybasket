export const BLOG_ARTICLES_PER_PAGE = 6;

export interface PaginatedBlogResult<T> {
  featuredArticle: T | null;
  regularArticles: T[];
  gridArticles: T[];
  totalPages: number;
  activePage: number;
  isFirstPage: boolean;
}

/**
 * Separates the newest/featured article from the paginated grid dataset (`regularArticles`).
 * Page 1 shows 1 featured article on top plus `pageSize` (default 6) regular articles in the grid.
 * Page 2+ shows `pageSize` remaining non-featured articles without duplicating the featured item.
 */
export function paginateBlogArticles<T>(
  sortedArticles: readonly T[],
  currentPage: number,
  pageSize: number = BLOG_ARTICLES_PER_PAGE
): PaginatedBlogResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const latestArticle = sortedArticles[0] ?? null;
  const regularArticles = sortedArticles.slice(1);
  const totalPages = Math.max(1, Math.ceil(regularArticles.length / safePageSize));
  const activePage = Math.min(Math.max(1, currentPage), totalPages);
  const isFirstPage = activePage === 1;
  const featuredArticle = isFirstPage ? latestArticle : null;
  const startIndex = (activePage - 1) * safePageSize;
  const gridArticles = regularArticles.slice(startIndex, startIndex + safePageSize);

  return {
    featuredArticle,
    regularArticles,
    gridArticles,
    totalPages,
    activePage,
    isFirstPage,
  };
}
