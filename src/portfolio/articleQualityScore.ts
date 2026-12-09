import {
  fallbackArticlesData,
  type Article,
} from '../lib/articlesData';
import {
  getArticleEditionDate,
  parseDateJakartaMs,
} from '../lib/articleSort';
import {
  isLegacyLocalOrProductImageUrl,
  resolveArticleCoverImage,
} from '../data/articleStockImages';

export interface ArticleScoreBreakdown {
  completeness: number; // max 30
  depth: number; // max 20
  freshness: number; // max 15
  keywordClarity: number; // max 15
  ctaInternalLinks: number; // max 10
  visualQuality: number; // max 10
  analyticsBonus: number; // max 5 (optional real analytics fields if present)
}

export interface ScoredPortfolioArticle {
  article: Article;
  totalScore: number;
  breakdown: ArticleScoreBreakdown;
  derivedFocusKeyword: string;
  metaDescription: string;
  resolvedCover: string;
  wordCountEstimate: number;
  headingCount: number;
  internalLinkCount: number;
  referenceCount: number;
  editionDate: string;
  editionMs: number;
  rankBadge: string;
  queryMatchBoost: number;
}

export const DEFAULT_SEARCH_QUERY = 'artikel mpasi sobatbunda';

const STOPWORDS_ID = new Set([
  'dan',
  'atau',
  'yang',
  'untuk',
  'pada',
  'di',
  'ke',
  'dari',
  'dengan',
  'sesuai',
  'cara',
  'tips',
  'agar',
  'si',
  'kecil',
]);

function stripHtmlTags(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text: string): number {
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

function countHeadings(html: string): number {
  if (!html) return 0;
  const matches = html.match(/<h[23]\b[^>]*>/gi);
  return matches ? matches.length : 0;
}

function countInternalHtmlLinks(html: string): number {
  if (!html) return 0;
  const matches = html.match(
    /href=["'](?:https?:\/\/sobatbunda\.vercel\.app)?\/(?:product|artikel|shop|paket-bundling)[^"']*["']/gi
  );
  return matches ? matches.length : 0;
}

function countCredibleHtmlRefs(html: string): number {
  if (!html) return 0;
  const matches = html.match(
    /(?:idai\.or\.id|who\.int|kemkes\.go\.id|kemenkes|healthychildren\.org|aap\.org|nih\.gov|pubmed)/gi
  );
  return matches ? matches.length : 0;
}

export function deriveFocusKeyword(article: Article): string {
  const explicit =
    typeof article.focusKeyword === 'string' ? article.focusKeyword.trim() : '';
  if (explicit) return explicit;

  const secondaryFirst =
    Array.isArray(article.secondaryKeywords) && article.secondaryKeywords[0]
      ? article.secondaryKeywords[0].trim()
      : '';
  if (secondaryFirst) return secondaryFirst;

  const cleanSlug = (article.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanSlug) {
    const words = cleanSlug.split(' ').slice(0, 6);
    return words.join(' ');
  }

  const tag = Array.isArray(article.tags) && article.tags[0] ? article.tags[0].trim() : '';
  if (tag) return tag.toLowerCase();

  return (article.category || 'mpasi sobatbunda').toLowerCase();
}

function computeKeywordAlignment(
  focusKeyword: string,
  article: Article
): { titleHits: number; totalTokens: number; inSlug: boolean } {
  const tokens = focusKeyword
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS_ID.has(w));

  if (tokens.length === 0) {
    return { titleHits: 0, totalTokens: 0, inSlug: false };
  }

  const titlePool = `${article.title || ''} ${article.seoTitle || ''}`.toLowerCase();
  const slugPool = (article.slug || '').toLowerCase().replace(/-/g, ' ');

  let titleHits = 0;
  let slugHits = 0;
  for (const tok of tokens) {
    if (titlePool.includes(tok)) titleHits += 1;
    if (slugPool.includes(tok)) slugHits += 1;
  }

  return {
    titleHits,
    totalTokens: tokens.length,
    inSlug: slugHits >= Math.max(1, Math.floor(tokens.length * 0.5)),
  };
}

function isCleanSlug(slug?: string): boolean {
  if (!slug || typeof slug !== 'string') return false;
  const trimmed = slug.trim();
  return (
    trimmed.length >= 12 &&
    trimmed.length <= 95 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(trimmed)
  );
}

function computeQueryMatchScore(
  query: string,
  article: Article,
  focusKeyword: string,
  metaDescription: string
): number {
  const normalized = query.trim().toLowerCase();
  if (
    !normalized ||
    normalized === DEFAULT_SEARCH_QUERY ||
    normalized === 'mpasi sobatbunda'
  ) {
    return 0;
  }

  const terms = normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (terms.length === 0) return 0;

  const titleLower = (article.title || '').toLowerCase();
  const focusLower = focusKeyword.toLowerCase();
  const metaLower = metaDescription.toLowerCase();
  const catTagLower = `${article.category || ''} ${(article.tags || []).join(' ')} ${(article.slug || '').replace(/-/g, ' ')}`.toLowerCase();

  let hits = 0;
  let weighted = 0;
  for (const term of terms) {
    let matched = false;
    if (titleLower.includes(term)) {
      weighted += 4;
      matched = true;
    }
    if (focusLower.includes(term)) {
      weighted += 4;
      matched = true;
    }
    if (metaLower.includes(term)) {
      weighted += 2;
      matched = true;
    }
    if (catTagLower.includes(term)) {
      weighted += 2;
      matched = true;
    }
    if (matched) hits += 1;
  }

  if (hits === 0) return -1;
  return weighted;
}

export function isPublishedPortfolioArticle(article: Article): boolean {
  if (!article || !article.slug || !article.title) return false;
  if (!article.status) return true;
  const st = article.status.trim().toLowerCase();
  return st === 'published' || st === 'done';
}

export function scorePublishedArticle(
  article: Article,
  options?: { newestMs?: number; query?: string }
): ScoredPortfolioArticle {
  const metaDescription = (
    article.seoDescription ||
    article.excerpt ||
    ''
  ).trim();
  const derivedFocusKeyword = deriveFocusKeyword(article);
  const resolvedCover = resolveArticleCoverImage(
    article.coverImage,
    article.category,
    article.slug
  );
  const hasExplicitCover = Boolean(article.coverImage?.trim());
  const isCleanExternalCover =
    hasExplicitCover && !isLegacyLocalOrProductImageUrl(article.coverImage);

  const plainBody = stripHtmlTags(article.contentHtml || '');
  const computedWords = countWords(plainBody);
  const wordCountEstimate =
    typeof article.wordCount === 'number' && article.wordCount > 0
      ? article.wordCount
      : computedWords;
  const headingCount = countHeadings(article.contentHtml || '');
  const htmlInternalCount = countInternalHtmlLinks(article.contentHtml || '');
  const relatedCount = Array.isArray(article.relatedProductSlugs)
    ? article.relatedProductSlugs.length
    : 0;
  const internalLinkCount = relatedCount + htmlInternalCount;

  const refListCount = Array.isArray(article.references)
    ? article.references.length
    : 0;
  const htmlCredibleCount = countCredibleHtmlRefs(article.contentHtml || '');
  const referenceCount = refListCount > 0 ? refListCount : htmlCredibleCount;

  // 1. Editorial Completeness (max 30)
  let completeness = 0;
  if ((article.title || '').trim().length >= 15) completeness += 6;
  else if ((article.title || '').trim().length > 0) completeness += 3;

  if (metaDescription.length >= 90 && metaDescription.length <= 185) {
    completeness += 8;
  } else if (metaDescription.length >= 35) {
    completeness += 5;
  } else if (metaDescription.length > 0) {
    completeness += 2;
  }

  if (isCleanExternalCover) completeness += 5;
  else if (hasExplicitCover) completeness += 3;

  if (article.focusKeyword?.trim()) completeness += 6;
  else if (derivedFocusKeyword) completeness += 4;

  if (isCleanSlug(article.slug)) completeness += 5;
  else if (article.slug?.trim()) completeness += 2;

  // 2. Content Depth & Editorial Quality (max 20)
  let depth = 0;
  if (wordCountEstimate >= 700) depth += 10;
  else if (wordCountEstimate >= 500) depth += 8;
  else if (wordCountEstimate >= 320) depth += 6;
  else if (wordCountEstimate >= 160) depth += 4;
  else if (wordCountEstimate > 0) depth += 2;

  if (headingCount >= 4) depth += 4;
  else if (headingCount >= 2) depth += 3;
  else if (headingCount >= 1) depth += 1;

  if ((article.highlightedTip || '').trim().length >= 20) depth += 3;
  if (referenceCount >= 2) depth += 3;
  else if (referenceCount >= 1) depth += 2;

  // 3. Freshness / Recency (max 15)
  const editionDate =
    getArticleEditionDate(article) ||
    article.updatedDate ||
    article.publishedDate ||
    '';
  const editionMs = parseDateJakartaMs(editionDate);
  const newestMs = options?.newestMs || editionMs;
  let freshness = 4;
  if (editionMs > 0 && newestMs > 0) {
    const daysBehind = Math.max(0, (newestMs - editionMs) / (1000 * 60 * 60 * 24));
    if (daysBehind <= 3) freshness = 15;
    else if (daysBehind <= 7) freshness = 13;
    else if (daysBehind <= 14) freshness = 11;
    else if (daysBehind <= 30) freshness = 8;
    else if (daysBehind <= 60) freshness = 6;
    else freshness = 4;
  } else if (!editionMs) {
    freshness = 2;
  }

  // 4. Keyword Clarity & Intent Alignment (max 15)
  let keywordClarity = 0;
  if (article.focusKeyword?.trim()) keywordClarity += 6;
  else if (derivedFocusKeyword) keywordClarity += 3;

  const secondaryCount = Array.isArray(article.secondaryKeywords)
    ? article.secondaryKeywords.filter(Boolean).length
    : 0;
  if (secondaryCount >= 2) keywordClarity += 3;
  else if (secondaryCount === 1 || (article.tags?.length || 0) >= 2) {
    keywordClarity += 2;
  } else if ((article.tags?.length || 0) === 1) {
    keywordClarity += 1;
  }

  const align = computeKeywordAlignment(derivedFocusKeyword, article);
  if (align.totalTokens > 0) {
    const ratio = align.titleHits / align.totalTokens;
    if (ratio >= 0.75) keywordClarity += 4;
    else if (ratio >= 0.45) keywordClarity += 3;
    else if (ratio > 0) keywordClarity += 1;
  }
  if (align.inSlug) keywordClarity += 2;

  // 5. CTA / Internal Linking Readiness (max 10)
  let ctaInternalLinks = 0;
  if (relatedCount >= 2) ctaInternalLinks += 5;
  else if (relatedCount === 1) ctaInternalLinks += 3;

  if (htmlInternalCount >= 3) ctaInternalLinks += 5;
  else if (htmlInternalCount >= 1) ctaInternalLinks += 3;

  // 6. Visual Quality & Thumbnail Alt Hygiene (max 10)
  let visualQuality = 0;
  if (isCleanExternalCover) visualQuality += 7;
  else if (resolvedCover) visualQuality += 4;

  if ((article.coverImageAlt || '').trim().length >= 15) visualQuality += 3;
  else if ((article.coverImageAlt || '').trim().length > 0) visualQuality += 1;

  // Optional analytics bonus only if real metrics are attached on live objects
  const optionalMetrics = article as Article & {
    views?: number;
    clicks?: number;
    ctr?: number;
  };
  let analyticsBonus = 0;
  if (
    (typeof optionalMetrics.clicks === 'number' && optionalMetrics.clicks > 0) ||
    (typeof optionalMetrics.views === 'number' && optionalMetrics.views > 0) ||
    (typeof optionalMetrics.ctr === 'number' && optionalMetrics.ctr > 0)
  ) {
    analyticsBonus = 5;
  }

  const rawScore =
    completeness +
    depth +
    freshness +
    keywordClarity +
    ctaInternalLinks +
    visualQuality +
    analyticsBonus;

  const totalScore = Math.max(0, Math.min(100, Math.round(rawScore)));
  const queryMatchBoost = options?.query
    ? computeQueryMatchScore(
        options.query,
        article,
        derivedFocusKeyword,
        metaDescription
      )
    : 0;

  return {
    article,
    totalScore,
    breakdown: {
      completeness,
      depth,
      freshness,
      keywordClarity,
      ctaInternalLinks,
      visualQuality,
      analyticsBonus,
    },
    derivedFocusKeyword,
    metaDescription,
    resolvedCover,
    wordCountEstimate,
    headingCount,
    internalLinkCount,
    referenceCount,
    editionDate,
    editionMs,
    rankBadge: 'Auto-ranked by content quality',
    queryMatchBoost,
  };
}

export function rankTopPublishedArticles(
  articles?: Article[],
  limit = 5,
  query = DEFAULT_SEARCH_QUERY
): {
  topResults: ScoredPortfolioArticle[];
  totalPublishedCount: number;
  matchedCount: number;
  isFilteredQuery: boolean;
} {
  const pool =
    articles && articles.length > 0 ? articles : fallbackArticlesData;
  const published = pool.filter(isPublishedPortfolioArticle);

  const newestMs = published.reduce((max, item) => {
    const ms = parseDateJakartaMs(
      getArticleEditionDate(item) || item.updatedDate || item.publishedDate
    );
    return ms > max ? ms : max;
  }, 0);

  const normalizedQuery = query.trim().toLowerCase();
  const isFilteredQuery =
    Boolean(normalizedQuery) &&
    normalizedQuery !== DEFAULT_SEARCH_QUERY &&
    normalizedQuery !== 'mpasi sobatbunda';

  const scoredAll = published.map((art) =>
    scorePublishedArticle(art, { newestMs, query })
  );

  const candidatePool = isFilteredQuery
    ? scoredAll.filter((item) => item.queryMatchBoost > 0)
    : scoredAll;

  const sorted = [...candidatePool].sort((a, b) => {
    if (isFilteredQuery && b.queryMatchBoost !== a.queryMatchBoost) {
      return b.queryMatchBoost - a.queryMatchBoost;
    }
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    if (b.editionMs !== a.editionMs) {
      return b.editionMs - a.editionMs;
    }
    if (b.wordCountEstimate !== a.wordCountEstimate) {
      return b.wordCountEstimate - a.wordCountEstimate;
    }
    return a.article.slug.localeCompare(b.article.slug, 'id');
  });

  const topResults = sorted.slice(0, limit).map((item, idx) => {
    let rankBadge = 'Auto-ranked by content quality';
    if (idx === 0) {
      rankBadge = isFilteredQuery ? 'Most Relevant' : 'Top Quality';
    } else if (item.breakdown.freshness >= 13 && item.totalScore >= 82) {
      rankBadge = 'Newest Strong Article';
    } else if (item.totalScore >= 86) {
      rankBadge = 'Most Relevant';
    } else if (item.breakdown.ctaInternalLinks >= 8) {
      rankBadge = 'Conversion Ready';
    }
    return {
      ...item,
      rankBadge,
    };
  });

  return {
    topResults,
    totalPublishedCount: published.length,
    matchedCount: candidatePool.length,
    isFilteredQuery,
  };
}
