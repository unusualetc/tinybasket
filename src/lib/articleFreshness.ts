import type { Article } from './articlesData.ts';
import {
  getArticleEditionDate,
  parseDateJakartaMs,
  sortArticlesDescending,
} from './articleSort.ts';

export interface SsrArticlesMeta {
  generatedAtMs?: number;
  latestEditionDate?: string;
  isFallbackOnly?: boolean;
  cacheSource?: string;
  etag?: string;
  totalCount?: number;
}

export type ArticlesLoadStatus = 'ready' | 'loading' | 'fallback';

export const VALIDATED_ARTICLES_STORAGE_KEY = 'sobatbunda_validated_articles_v1';
const VALIDATED_ARTICLES_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function hasReliableInitialArticles(
  initialArticles?: readonly Article[],
  meta?: SsrArticlesMeta
): boolean {
  return Boolean(
    initialArticles &&
      initialArticles.length > 0 &&
      meta?.isFallbackOnly !== true
  );
}

export function isFallbackArticleList(
  articles: readonly Article[],
  meta?: SsrArticlesMeta
): boolean {
  if (meta?.isFallbackOnly === true) return true;
  if (!Array.isArray(articles) || articles.length === 0) return true;
  return !articles.some((a) => a.source !== 'fallback');
}

export function getLatestEditionMs(articles: readonly Article[]): number {
  let maxMs = 0;
  for (const art of articles) {
    const ms = parseDateJakartaMs(getArticleEditionDate(art));
    if (ms > maxMs) maxMs = ms;
  }
  return maxMs;
}

export function areArticleListsEquivalent(
  a: readonly Article[],
  b: readonly Article[]
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const itemA = a[i];
    const itemB = b[i];
    if (
      itemA.slug !== itemB.slug ||
      itemA.title !== itemB.title ||
      itemA.updatedDate !== itemB.updatedDate ||
      itemA.publishedDate !== itemB.publishedDate ||
      itemA.scheduledDate !== itemB.scheduledDate ||
      itemA.source !== itemB.source ||
      itemA.excerpt !== itemB.excerpt ||
      itemA.coverImage !== itemB.coverImage
    ) {
      return false;
    }
  }
  return true;
}

export function shouldAcceptIncomingArticles(params: {
  currentArticles: readonly Article[];
  currentStatus: ArticlesLoadStatus;
  currentGeneratedAtMs: number;
  incomingArticles: readonly Article[];
  incomingMeta?: SsrArticlesMeta;
}): boolean {
  const {
    currentArticles,
    currentStatus,
    currentGeneratedAtMs,
    incomingArticles,
    incomingMeta,
  } = params;

  if (!Array.isArray(incomingArticles) || incomingArticles.length === 0) {
    return false;
  }

  const incomingIsFallback = isFallbackArticleList(incomingArticles, incomingMeta);
  if (currentStatus === 'ready' && incomingIsFallback) {
    return false;
  }

  if (
    currentStatus === 'ready' &&
    typeof incomingMeta?.generatedAtMs === 'number' &&
    incomingMeta.generatedAtMs > 0 &&
    currentGeneratedAtMs > 0 &&
    incomingMeta.generatedAtMs < currentGeneratedAtMs
  ) {
    const incomingEditionMs = getLatestEditionMs(incomingArticles);
    const currentEditionMs = getLatestEditionMs(currentArticles);
    if (incomingEditionMs <= currentEditionMs) {
      return false;
    }
  }

  return true;
}

export function saveValidatedArticlesToStorage(
  articles: readonly Article[],
  meta?: SsrArticlesMeta
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (!Array.isArray(articles) || articles.length === 0) return;
  if (isFallbackArticleList(articles, meta)) return;

  try {
    const sorted = sortArticlesDescending(articles);
    const payload = {
      articles: sorted,
      meta: {
        generatedAtMs: meta?.generatedAtMs || Date.now(),
        latestEditionDate:
          meta?.latestEditionDate || (sorted[0] ? getArticleEditionDate(sorted[0]) : ''),
        isFallbackOnly: false,
        cacheSource: meta?.cacheSource || 'client-cache',
        etag: meta?.etag,
      } satisfies SsrArticlesMeta,
      savedAtMs: Date.now(),
    };
    window.localStorage.setItem(
      VALIDATED_ARTICLES_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function loadValidatedArticlesFromStorage(): {
  articles: Article[];
  meta: SsrArticlesMeta;
} | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(VALIDATED_ARTICLES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      articles?: Article[];
      meta?: SsrArticlesMeta;
      savedAtMs?: number;
    };
    if (
      !parsed ||
      !Array.isArray(parsed.articles) ||
      parsed.articles.length === 0 ||
      isFallbackArticleList(parsed.articles, parsed.meta)
    ) {
      return null;
    }
    if (
      typeof parsed.savedAtMs === 'number' &&
      Date.now() - parsed.savedAtMs > VALIDATED_ARTICLES_MAX_AGE_MS
    ) {
      return null;
    }
    return {
      articles: sortArticlesDescending(parsed.articles),
      meta: parsed.meta || { isFallbackOnly: false, cacheSource: 'client-cache' },
    };
  } catch {
    return null;
  }
}
