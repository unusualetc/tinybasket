export interface ArticleSortCandidate {
  id?: string;
  slug?: string;
  title?: string;
  publishedDate?: string;
  scheduledDate?: string;
  updatedDate?: string;
}

/**
 * Returns the article's edition date (`scheduledDate` when available, otherwise `publishedDate`).
 * Keeps `publishedDate` intact for SEO, structured data, and actual publication metadata.
 */
export function getArticleEditionDate(
  article: Pick<ArticleSortCandidate, 'scheduledDate' | 'publishedDate'>
): string {
  const sched = typeof article.scheduledDate === 'string' ? article.scheduledDate.trim() : '';
  if (sched) {
    return toDateOnlyWIB(sched) || sched;
  }
  return typeof article.publishedDate === 'string' ? article.publishedDate.trim() : '';
}

export const JAKARTA_TIMEZONE = 'Asia/Jakarta';

/**
 * Parses ISO date or YYYY-MM-DD in Asia/Jakarta (WIB, UTC+7) into Unix ms.
 */
export function parseDateJakartaMs(dateStr?: string): number {
  if (!dateStr || typeof dateStr !== 'string') return 0;
  const trimmed = dateStr.trim();
  if (!trimmed) return 0;

  // Bare calendar date YYYY-MM-DD -> pin to 00:00:00+07:00 (WIB)
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const ms = Date.parse(`${trimmed}T00:00:00+07:00`);
    return Number.isNaN(ms) ? 0 : ms;
  }

  // ISO datetime without explicit timezone offset -> treat as WIB (+07:00)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
    const ms = Date.parse(`${trimmed}+07:00`);
    return Number.isNaN(ms) ? 0 : ms;
  }

  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Returns today's calendar date (YYYY-MM-DD) in Asia/Jakarta (WIB).
 */
export function getTodayDateWIB(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Returns calendar date YYYY-MM-DD in Asia/Jakarta from any ISO date/timestamp.
 */
export function toDateOnlyWIB(dateStr?: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const ms = parseDateJakartaMs(trimmed);
  if (!ms) return '';
  return getTodayDateWIB(new Date(ms));
}

/**
 * Formats an ISO date string into Indonesian editorial format (Asia/Jakarta timezone).
 */
export function formatDateJakartaID(dateStr?: string): string {
  if (!dateStr) return '';
  const ms = parseDateJakartaMs(dateStr);
  if (!ms) return dateStr;
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: JAKARTA_TIMEZONE,
    }).format(new Date(ms));
  } catch {
    return dateStr;
  }
}

/**
 * Consistently sorts articles from newest to oldest by edition date
 * (`scheduledDate` when available, falling back to `publishedDate`),
 * using actual publishedDate, updatedDate, and id/slug/title as deterministic tie-breakers.
 */
export function sortArticlesDescending<T extends ArticleSortCandidate>(
  articles: readonly T[]
): T[] {
  return [...articles].sort((a, b) => {
    const editionDiff =
      parseDateJakartaMs(getArticleEditionDate(b)) -
      parseDateJakartaMs(getArticleEditionDate(a));
    if (editionDiff !== 0) return editionDiff;

    const pubDiff =
      parseDateJakartaMs(b.publishedDate) - parseDateJakartaMs(a.publishedDate);
    if (pubDiff !== 0) return pubDiff;

    const updDiff =
      parseDateJakartaMs(b.updatedDate) - parseDateJakartaMs(a.updatedDate);
    if (updDiff !== 0) return updDiff;

    const idA = a.id || a.slug || a.title || '';
    const idB = b.id || b.slug || b.title || '';
    return idB.localeCompare(idA, 'id');
  });
}
