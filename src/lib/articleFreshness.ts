import type { Article } from './articlesData.ts';
import {
  getArticleEditionDate,
  parseDateJakartaMs,
  sortArticlesDescending,
} from './articleSort.ts';
import { computeRevisionToken } from '../data/articleStockImages.ts';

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

export function getArticleRevisionMs(article: Article): number {
  const candidates = [
    article.lastEditedTime,
    article.updatedDate,
    getArticleEditionDate(article),
    article.publishedDate,
  ];
  let maxMs = 0;
  for (const value of candidates) {
    const ms = parseDateJakartaMs(value);
    if (ms > maxMs) maxMs = ms;
  }
  return maxMs;
}

export function getLatestRevisionMs(articles: readonly Article[]): number {
  let maxMs = 0;
  for (const art of articles) {
    const ms = getArticleRevisionMs(art);
    if (ms > maxMs) maxMs = ms;
  }
  return maxMs;
}

/**
 * Computes a deterministic content revision fingerprint covering images, alt text,
 * body HTML (including inline images), editorial metadata, and full-resolution timestamps.
 */
export function computeArticleContentRevision(article: Partial<Article>): string {
  const tags = Array.isArray(article.tags) ? article.tags.join('\u001f') : '';
  const products = Array.isArray(article.relatedProductSlugs)
    ? article.relatedProductSlugs.join('\u001f')
    : '';
  const raw = [
    article.id || '',
    article.slug || '',
    article.title || '',
    article.excerpt || '',
    article.coverImage || '',
    article.coverImageAlt || '',
    article.coverImageTitle || '',
    article.category || '',
    article.author || '',
    article.publishedDate || '',
    article.updatedDate || '',
    article.lastEditedTime || '',
    article.scheduledDate || '',
    article.status || '',
    article.source || '',
    String(Boolean(article.featured)),
    article.seoTitle || '',
    article.seoDescription || '',
    article.focusKeyword || '',
    article.highlightedTip || '',
    tags,
    products,
    article.contentHtml || '',
  ].join('\u001e');
  return computeRevisionToken(raw);
}

function areStringArraysEqual(
  a?: readonly string[],
  b?: readonly string[]
): boolean {
  const arrA = Array.isArray(a) ? a : [];
  const arrB = Array.isArray(b) ? b : [];
  if (arrA.length !== arrB.length) return false;
  for (let i = 0; i < arrA.length; i++) {
    if (arrA[i] !== arrB[i]) return false;
  }
  return true;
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
      itemA.id !== itemB.id ||
      itemA.slug !== itemB.slug ||
      itemA.title !== itemB.title ||
      itemA.updatedDate !== itemB.updatedDate ||
      itemA.lastEditedTime !== itemB.lastEditedTime ||
      itemA.contentRevision !== itemB.contentRevision ||
      itemA.publishedDate !== itemB.publishedDate ||
      itemA.scheduledDate !== itemB.scheduledDate ||
      itemA.source !== itemB.source ||
      itemA.status !== itemB.status ||
      itemA.featured !== itemB.featured ||
      itemA.category !== itemB.category ||
      itemA.author !== itemB.author ||
      itemA.excerpt !== itemB.excerpt ||
      itemA.coverImage !== itemB.coverImage ||
      itemA.coverImageAlt !== itemB.coverImageAlt ||
      itemA.coverImageTitle !== itemB.coverImageTitle ||
      itemA.highlightedTip !== itemB.highlightedTip ||
      itemA.seoTitle !== itemB.seoTitle ||
      itemA.seoDescription !== itemB.seoDescription ||
      itemA.focusKeyword !== itemB.focusKeyword ||
      itemA.contentHtml !== itemB.contentHtml ||
      !areStringArraysEqual(itemA.tags, itemB.tags) ||
      !areStringArraysEqual(itemA.relatedProductSlugs, itemB.relatedProductSlugs)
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
    const incomingRevisionMs = getLatestRevisionMs(incomingArticles);
    const currentRevisionMs = getLatestRevisionMs(currentArticles);
    if (
      incomingEditionMs <= currentEditionMs &&
      incomingRevisionMs <= currentRevisionMs
    ) {
      return false;
    }
  }

  return true;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getBrowserLocalStorage(): StorageLike | null {
  const g = globalThis as { localStorage?: StorageLike };
  return g && g.localStorage ? g.localStorage : null;
}

export function saveValidatedArticlesToStorage(
  articles: readonly Article[],
  meta?: SsrArticlesMeta
): void {
  const storage = getBrowserLocalStorage();
  if (!storage) return;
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
    storage.setItem(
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
  const storage = getBrowserLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(VALIDATED_ARTICLES_STORAGE_KEY);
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
