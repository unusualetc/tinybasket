import {
  canonicalizeArticleCategory,
  fallbackArticlesData,
  PRIVATE_EDITORIAL_STATUSES,
} from './articlesData.ts';
import type {
  Article,
  ArticleCategory,
  ArticleStatus,
  ContentSource,
  EditorialQCStatus,
  EditorialStatus,
  MedicalRiskLevel,
} from './articlesData.ts';
import { parseDateJakartaMs, sortArticlesDescending, toDateOnlyWIB } from './articleSort.ts';
import { computeArticleContentRevision } from './articleFreshness.ts';
import { htmlToNotionBlocks } from './notionBlocks.ts';
import {
  buildNotionImageProxyUrl,
  computeRevisionToken,
  extractStableNotionFileIdentity,
  getArticleStockFallback,
  isLegacyLocalOrProductImageUrl,
  isNotionImageProxyUrl,
  isStockFallbackCoverUrl,
  resolveArticleCoverImage,
  rewriteArticleHtmlImages,
  selectAuthoritativeCoverCandidate,
} from '../data/articleStockImages.ts';
import {
  buildSeoImageFilenameStem,
  resolveArticleImageTitle,
} from './articleImageMeta.ts';
export { fallbackArticlesData };
export type {
  Article,
  ArticleCategory,
  ArticleStatus,
  ContentSource,
  EditorialQCStatus,
  EditorialStatus,
  MedicalRiskLevel,
};

export interface NotionStatus {
  connected: boolean;
  hasApiKey: boolean;
  hasDatabaseId: boolean;
  databaseTitle?: string;
  articlesCount: number;
  source: 'notion' | 'fallback';
  message: string;
}

export interface NotionSyncResult {
  success: boolean;
  created: number;
  updated?: number;
  skipped: number;
  message: string;
  errors: string[];
}

export interface ContentProvider {
  getArticles(): Promise<Article[]>;
  getArticleBySlug(slug: string): Promise<Article | undefined>;
  getFeaturedArticles(limit?: number): Promise<Article[]>;
  getArticlesByCategory(category: string): Promise<Article[]>;
  getRelatedArticles(article: Article, limit?: number): Promise<Article[]>;
  clearCache(): void;
  clearCacheIfAllowed(minCooldownMs?: number): boolean;
  registerCacheClearHook?(hook: () => void): void;
  getStatus(): Promise<NotionStatus>;
  syncArticlesToNotion(): Promise<NotionSyncResult>;
}

const PRODUCT_LONG_TAIL_KEYWORDS: Array<{ slug: string; keywords: string[] }> = [
  {
    slug: 'kremesan-ikan-kembung',
    keywords: [
      'kremesan ikan kembung',
      'kremesan bayi ikan kembung',
      'kremesan kembung',
      'ikan kembung',
    ],
  },
  {
    slug: 'kremesan-hati-ayam',
    keywords: [
      'kremesan hati ayam',
      'kremesan bayi hati ayam',
      'hati ayam',
    ],
  },
  {
    slug: 'kremesan-daging-sapi',
    keywords: [
      'kremesan daging sapi',
      'kremesan bayi daging sapi',
      'kremesan sapi',
      'daging sapi',
    ],
  },
  {
    slug: 'kremesan-otak-sapi',
    keywords: [
      'kremesan otak sapi',
      'kremesan bayi otak sapi',
      'otak sapi',
    ],
  },
  {
    slug: 'kremesan-bebek',
    keywords: [
      'kremesan bebek',
      'kremesan bayi bebek',
      'kremesan daging bebek',
      'daging bebek',
    ],
  },
  {
    slug: 'kremesan-teri-nasi',
    keywords: [
      'kremesan teri nasi',
      'kremesan bayi teri nasi',
      'kremesan ikan teri',
      'kremesan teri',
      'teri nasi',
      'ikan teri',
    ],
  },
  {
    slug: 'kremesan-ikan-tenggiri',
    keywords: [
      'kremesan ikan tenggiri',
      'kremesan bayi ikan tenggiri',
      'kremesan tenggiri',
      'ikan tenggiri',
    ],
  },
  {
    slug: 'kremesan-ayam-kampung',
    keywords: [
      'kremesan ayam kampung',
      'kremesan bayi ayam kampung',
      'kremesan ayam',
    ],
  },
  {
    slug: 'kremesan-ikan-gabus',
    keywords: [
      'kremesan ikan gabus',
      'kremesan bayi ikan gabus',
      'kremesan gabus',
      'ikan gabus',
    ],
  },
  {
    slug: 'kremesan-ikan-lele',
    keywords: [
      'kremesan ikan lele',
      'kremesan bayi ikan lele',
      'kremesan lele',
    ],
  },
  {
    slug: 'abon-ayam',
    keywords: [
      'abon ayam kampung',
      'abon bayi ayam kampung',
      'abon bayi ayam',
      'abon ayam',
    ],
  },
  {
    slug: 'abon-ikan-lele',
    keywords: [
      'abon ikan lele',
      'abon bayi ikan lele',
      'abon lele',
    ],
  },
];

function hasWholePhrase(plainText: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(plainText);
}

export type MentionedCategoryType = 'kremesan' | 'abon';

export interface ArticleProductDetectionResult {
  productSlugs: string[];
  mentionedCategories: MentionedCategoryType[];
  isDirectMatch: boolean;
}

function findFirstPhraseIndex(plainText: string, phrases: string[]): number {
  let earliest = -1;
  for (const phrase of phrases) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`(?:^|\\s)(${escaped})(?:$|\\s)`, 'i').exec(plainText);
    if (match && (earliest === -1 || match.index < earliest)) {
      earliest = match.index;
    }
  }
  return earliest;
}

/**
 * Automatically detects ONLY specific product variants mentioned in the article text
 * (e.g. "kremesan ikan kembung", "hati ayam", "abon ayam").
 * Generic category mentions like "Abon Bayi SobatBunda" or "Kremesan SobatBunda"
 * do NOT falsely map to an unmentioned flavor SKU.
 */
export function detectMentionedProductSlugs(rawText: string): string[] {
  if (!rawText) return [];
  const plain = rawText
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const matchedSlugs: string[] = [];
  for (const entry of PRODUCT_LONG_TAIL_KEYWORDS) {
    const isMatched = entry.keywords.some((kw) => hasWholePhrase(plain, kw));
    if (isMatched) {
      matchedSlugs.push(entry.slug);
    }
  }

  return Array.from(new Set(matchedSlugs));
}

/**
 * Detects BOTH specific variant slugs AND generic SobatBunda product lines
 * ("Abon Bayi SobatBunda" -> /shop/abon, "Kremesan SobatBunda" -> /shop/kremesan)
 * mentioned in the article text, preserving appearance order.
 */
export function detectArticleProductMentions(rawText: string): ArticleProductDetectionResult {
  if (!rawText) {
    return { productSlugs: [], mentionedCategories: [], isDirectMatch: false };
  }

  const plain = rawText
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const productSlugs = detectMentionedProductSlugs(plain);
  const hasSpecificKremesan = productSlugs.some((slug) => slug.startsWith('kremesan-'));
  const hasSpecificAbon = productSlugs.some((slug) => slug.startsWith('abon-'));

  const kremesanIdx = findFirstPhraseIndex(plain, [
    'kremesan sobatbunda',
    'kremesan bayi sobatbunda',
    'kremesan bayi',
    'taburan kremesan',
    'kremesan',
  ]);

  const abonIdx = findFirstPhraseIndex(plain, [
    'abon bayi sobatbunda',
    'abon sobatbunda',
    'abon bayi',
    'taburan abon',
    'abon',
  ]);

  const categoryMatches: Array<{ category: MentionedCategoryType; index: number }> = [];
  if (!hasSpecificAbon && abonIdx !== -1) {
    categoryMatches.push({ category: 'abon', index: abonIdx });
  }
  if (!hasSpecificKremesan && kremesanIdx !== -1) {
    categoryMatches.push({ category: 'kremesan', index: kremesanIdx });
  }

  categoryMatches.sort((a, b) => a.index - b.index);
  const mentionedCategories = categoryMatches.map((item) => item.category);

  return {
    productSlugs,
    mentionedCategories,
    isDirectMatch: productSlugs.length > 0 || mentionedCategories.length > 0,
  };
}

/**
 * Suggests relevant SobatBunda product categories when an article discusses
 * parenting, responsive feeding, or MPASI without mentioning any product or line.
 */
export function suggestContextualCategories(params: {
  title?: string;
  excerpt?: string;
  category?: string;
  contentHtml?: string;
}): MentionedCategoryType[] {
  const plain = `${params.title || ''} ${params.excerpt || ''} ${params.category || ''} ${params.contentHtml || ''}`
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase();

  if (/\b(6\s*bulan|awal\s*mpasi|pertama\s*mpasi|bubur\s*saring|puree|siap\s*mpasi)\b/.test(plain)) {
    return ['abon', 'kremesan'];
  }

  if (/\b(gtm|pilih-pilih|picky\s*eat|naik\s*tekstur|8\s*bulan|renyah|nasi\s*tim)\b/.test(plain)) {
    return ['kremesan', 'abon'];
  }

  return ['abon', 'kremesan'];
}

export function suggestContextualProductSlugs(params: {
  title?: string;
  excerpt?: string;
  category?: string;
  contentHtml?: string;
}): string[] {
  const plain = `${params.title || ''} ${params.excerpt || ''} ${params.category || ''} ${params.contentHtml || ''}`
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase();

  if (/\b(6\s*bulan|awal\s*mpasi|pertama\s*mpasi|bubur\s*saring|puree|siap\s*mpasi)\b/.test(plain)) {
    return ['abon-ayam', 'abon-ikan-lele'];
  }

  if (/\b(gtm|pilih-pilih|picky\s*eat|naik\s*tekstur|8\s*bulan|renyah|nasi\s*tim)\b/.test(plain)) {
    return ['kremesan-ikan-kembung', 'kremesan-ayam-kampung'];
  }

  return ['kremesan-ikan-kembung', 'abon-ayam'];
}



interface NotionRichTextItem {
  plain_text?: string;
  href?: string | null;
  annotations?: {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    code?: boolean;
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function richTextToPlain(richText?: NotionRichTextItem[]): string {
  if (!Array.isArray(richText)) return '';
  return richText.map((t) => t.plain_text || '').join('');
}

function normalizeAssetImageUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  const matched = trimmed.match(
    /^(?:https?:\/\/[^/]+)?\/?(src\/assets\/images\/[^?#]+)(?:[?#].*)?$/i
  );
  if (matched && matched[1]) {
    return `/${matched[1]}`;
  }
  return trimmed;
}

function sanitizeSafeHref(href?: string | null): string | null {
  if (!href || typeof href !== 'string') return null;
  const trimmed = href.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function buildNotionFileProxyCandidate(params: {
  kind: 'page' | 'block';
  id?: string | null;
  field?: 'auto' | 'cover' | 'cover_image' | 'cover_prop';
  fileObj?: { file?: { url?: string | null }; type?: string | null } | null;
  lastEditedTime?: string | null;
  filename?: string | null;
}): string {
  const rawFileUrl = params.fileObj?.file?.url;
  if (!params.id || !rawFileUrl) return '';
  const stableFilePath = extractStableNotionFileIdentity(rawFileUrl);
  const version = computeRevisionToken(
    `${params.kind}|${params.id}|${params.field || 'auto'}|${params.lastEditedTime || ''}|${stableFilePath}`
  );
  return buildNotionImageProxyUrl({
    kind: params.kind,
    id: params.id,
    field: params.field,
    version,
    ...(params.filename ? { filename: params.filename } : {}),
  });
}

function resolveUpdatedDateWithPrecision(
  propUpdatedDate?: string | null,
  lastEditedTime?: string | null,
  publishedDate?: string | null
): string {
  const propVal = (propUpdatedDate || '').trim();
  const editedVal = (lastEditedTime || '').trim();
  if (propVal && propVal.includes('T')) {
    return propVal;
  }
  if (propVal && editedVal) {
    const propDay = toDateOnlyWIB(propVal);
    const editedDay = toDateOnlyWIB(editedVal);
    // Keep full-resolution Notion timestamp when the edit occurred on or after the date-only property
    if (editedDay && propDay && editedDay >= propDay) {
      return editedVal;
    }
    if (parseDateJakartaMs(propVal) > parseDateJakartaMs(editedVal)) {
      return propVal;
    }
  }
  if (editedVal) {
    return editedVal;
  }
  return propVal || (publishedDate || '').trim();
}

function richTextToHtml(richText?: NotionRichTextItem[]): string {
  if (!Array.isArray(richText)) return '';
  return richText
    .map((item) => {
      let text = escapeHtml(item.plain_text || '');
      if (item.annotations?.bold) text = `<strong>${text}</strong>`;
      if (item.annotations?.italic) text = `<em>${text}</em>`;
      if (item.annotations?.underline) text = `<u>${text}</u>`;
      if (item.annotations?.code) text = `<code>${text}</code>`;
      const safeHref = sanitizeSafeHref(item.href);
      if (safeHref) {
        const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
        text = isExternal
          ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${text}</a>`
          : `<a href="${escapeHtml(safeHref)}">${text}</a>`;
      }
      return text;
    })
    .join('');
}

const PRIVATE_BLOCK_PREFIXES = [
  '[arsip naskah asli',
  '[draft review',
  '[editorial archive',
  '[original manuscript archive',
];

export function isPrivateNotionBlock(block: Record<string, any>): boolean {
  const type = block?.type;
  const data = type ? block[type] : undefined;
  const plain = richTextToPlain(data?.rich_text).trim().toLowerCase();
  if (!plain) return false;
  return PRIVATE_BLOCK_PREFIXES.some((prefix) => plain.startsWith(prefix));
}

export function isExpiringNotionFileUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const lower = rawUrl.trim().toLowerCase();
  if (!lower) return false;
  return (
    lower.includes('prod-files-secure.s3') ||
    lower.includes('secure.notion-static.com') ||
    lower.includes('file.notion.so') ||
    (lower.includes('amazonaws.com') &&
      (lower.includes('x-amz-signature=') || lower.includes('x-amz-credential=')))
  );
}

/**
 * Fail-closed public eligibility check for Notion database pages.
 * - Requires non-empty Title/Name
 * - Requires explicit Status === 'Published' or 'Done' (empty Status returns FALSE)
 * - If Editorial Status is present, it MUST be 'Published' (never Draft, Ready to Publish, Medical Hold, QC Failed, etc.)
 */
export function isNotionPagePubliclyEligible(page: Record<string, any>): boolean {
  if (!page || typeof page !== 'object') return false;
  const props = page.properties || {};
  const rawTitle =
    richTextToPlain(props['Title']?.title) ||
    richTextToPlain(props['Name']?.title) ||
    '';
  if (!rawTitle.trim()) return false;

  const statusName = (
    props['Status']?.select?.name ||
    props['Status']?.status?.name ||
    richTextToPlain(props['Status']?.rich_text) ||
    ''
  )
    .trim()
    .toLowerCase();

  // Fail-closed: empty or unknown Status MUST NOT auto-publish
  if (statusName !== 'published' && statusName !== 'done') {
    return false;
  }

  const editorialStatus = (
    props['Editorial Status']?.select?.name ||
    props['Editorial Status']?.status?.name ||
    richTextToPlain(props['Editorial Status']?.rich_text) ||
    ''
  )
    .trim()
    .toLowerCase();

  if (editorialStatus) {
    if (PRIVATE_EDITORIAL_STATUSES.has(editorialStatus)) {
      return false;
    }
    return editorialStatus === 'published' || editorialStatus === 'done';
  }

  return true;
}

/**
 * Converts Notion blocks into semantic HTML for the editorial article view,
 * grouping consecutive list items cleanly into single <ul> / <ol> elements
 * and stripping internal/private editorial review or manuscript archive blocks.
 */
export function convertNotionBlocksToHtml(
  blocks: Array<Record<string, any>>,
  options?: {
    pageLastEditedTime?: string | null;
    articleTitle?: string | null;
    articleSlug?: string | null;
  }
): string {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';

  const htmlParts: string[] = [];
  let activeListType: 'ul' | 'ol' | null = null;

  const closeActiveList = () => {
    if (activeListType) {
      htmlParts.push(`</${activeListType}>`);
      activeListType = null;
    }
  };

  for (const block of blocks) {
    if (isPrivateNotionBlock(block)) continue;
    const type = block.type;
    const data = block[type];
    if (!data) continue;

    if (type === 'bulleted_list_item') {
      if (activeListType !== 'ul') {
        closeActiveList();
        htmlParts.push('<ul>');
        activeListType = 'ul';
      }
      htmlParts.push(`<li>${richTextToHtml(data.rich_text)}</li>`);
      continue;
    }

    if (type === 'numbered_list_item') {
      if (activeListType !== 'ol') {
        closeActiveList();
        htmlParts.push('<ol>');
        activeListType = 'ol';
      }
      htmlParts.push(`<li>${richTextToHtml(data.rich_text)}</li>`);
      continue;
    }

    closeActiveList();

    switch (type) {
      case 'paragraph': {
        const content = richTextToHtml(data.rich_text);
        if (content.trim()) {
          htmlParts.push(`<p>${content}</p>`);
        }
        break;
      }
      case 'heading_1':
      case 'heading_2':
        htmlParts.push(`<h2>${richTextToHtml(data.rich_text)}</h2>`);
        break;
      case 'heading_3':
        htmlParts.push(`<h3>${richTextToHtml(data.rich_text)}</h3>`);
        break;
      case 'quote':
        htmlParts.push(`<blockquote>${richTextToHtml(data.rich_text)}</blockquote>`);
        break;
      case 'callout':
        htmlParts.push(
          `<aside class="notion-callout">${richTextToHtml(data.rich_text)}</aside>`
        );
        break;
      case 'to_do': {
        const todoText = richTextToHtml(data.rich_text);
        if (todoText.trim()) {
          htmlParts.push(`<p>${data.checked ? '☑ ' : '☐ '}${todoText}</p>`);
        }
        break;
      }
      case 'toggle': {
        const toggleText = richTextToHtml(data.rich_text);
        if (toggleText.trim()) {
          htmlParts.push(`<h3>${toggleText}</h3>`);
        }
        if (Array.isArray(block._children) && block._children.length > 0) {
          const childHtml = convertNotionBlocksToHtml(block._children, options);
          if (childHtml) htmlParts.push(childHtml);
        }
        break;
      }
      case 'column_list':
      case 'column':
      case 'synced_block': {
        if (Array.isArray(block._children) && block._children.length > 0) {
          const childHtml = convertNotionBlocksToHtml(block._children, options);
          if (childHtml) htmlParts.push(childHtml);
        }
        break;
      }
      case 'divider':
        htmlParts.push('<hr />');
        break;
      case 'table': {
        const rows = Array.isArray(block._children)
          ? block._children.filter((r: any) => r?.type === 'table_row' && Array.isArray(r.table_row?.cells))
          : [];
        if (rows.length > 0) {
          const hasColHeader = Boolean(data.has_column_header);
          const hasRowHeader = Boolean(data.has_row_header);
          const renderRow = (row: any, isHeaderRow: boolean) => {
            const cells: any[][] = Array.isArray(row.table_row?.cells) ? row.table_row.cells : [];
            const cellsHtml = cells
              .map((cell, cellIdx) => {
                const useTh = isHeaderRow || (hasRowHeader && cellIdx === 0);
                const tag = useTh ? 'th' : 'td';
                const scope = isHeaderRow ? ' scope="col"' : useTh ? ' scope="row"' : '';
                return `<${tag}${scope}>${richTextToHtml(cell)}</${tag}>`;
              })
              .join('');
            return `<tr>${cellsHtml}</tr>`;
          };
          const theadHtml = hasColHeader ? `<thead>${renderRow(rows[0], true)}</thead>` : '';
          const bodyRows = hasColHeader ? rows.slice(1) : rows;
          const tbodyHtml =
            bodyRows.length > 0
              ? `<tbody>${bodyRows.map((row: any) => renderRow(row, false)).join('')}</tbody>`
              : '';
          htmlParts.push(`<div class="article-table-wrap"><table>${theadHtml}${tbodyHtml}</table></div>`);
        }
        break;
      }
      case 'image': {
        const rawExternalUrl = data.external?.url
          ? String(data.external.url).trim()
          : '';
        const externalImgUrl =
          rawExternalUrl && !isExpiringNotionFileUrl(rawExternalUrl)
            ? normalizeAssetImageUrl(rawExternalUrl)
            : '';
        const caption = richTextToPlain(data.caption);
        const seoStem = buildSeoImageFilenameStem({
          imageMeta: caption,
          slug: options?.articleSlug,
          title: options?.articleTitle,
        });
        const notionFileProxyUrl = data.file?.url
          ? buildNotionFileProxyCandidate({
              kind: 'block',
              id: block.id,
              fileObj: data,
              lastEditedTime: block.last_edited_time || options?.pageLastEditedTime || '',
              filename: seoStem,
            })
          : '';
        const imgUrl = externalImgUrl || notionFileProxyUrl;
        const imgAlt = caption || options?.articleTitle || 'Ilustrasi Artikel SobatBunda';
        const imgTitle = resolveArticleImageTitle({
          caption,
          articleTitle: options?.articleTitle,
          slug: options?.articleSlug,
        });
        if (
          imgUrl &&
          (isNotionImageProxyUrl(imgUrl) || Boolean(sanitizeSafeHref(imgUrl)))
        ) {
          htmlParts.push(
            `<figure><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(
              imgAlt
            )}" title="${escapeHtml(
              imgTitle
            )}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />${
              caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''
            }</figure>`
          );
        }
        break;
      }
      default:
        break;
    }
  }

  closeActiveList();
  return htmlParts.join('\n');
}

/**
 * Centralized Notion Content Provider
 * - Server-side only when using NOTION_API_KEY
 * - In-memory TTL cache to avoid repeated Notion API calls across components
 * - Graceful fallback to normalized editorial articles when Notion env vars are unset
 */
export class NotionContentProvider implements ContentProvider {
  private cache: { articles: Article[]; expiresAt: number } | null = null;
  private inflightArticlesPromise: Promise<Article[]> | null = null;
  private lastForcedRefreshAt = 0;
  private readonly ttlMs = 1000 * 30; // 30 seconds cache for fast Notion updates
  private readonly cacheClearHooks = new Set<() => void>();

  registerCacheClearHook(hook: () => void): void {
    this.cacheClearHooks.add(hook);
  }

  private getServerCredentials(): { apiKey: string; databaseId: string } {
    const env = typeof process !== 'undefined' && process.env ? process.env : ({} as Record<string, string | undefined>);
    return {
      apiKey: (env.NOTION_API_KEY || '').trim(),
      databaseId: (env.NOTION_DATABASE_ID || '').trim(),
    };
  }

  async getArticles(): Promise<Article[]> {
    if (this.cache && Date.now() < this.cache.expiresAt) {
      return this.cache.articles;
    }

    const { apiKey, databaseId } = this.getServerCredentials();

    if (!apiKey || !databaseId) {
      return sortArticlesDescending(
        fallbackArticlesData.filter((a) => a.status === 'Published')
      );
    }

    if (this.inflightArticlesPromise) {
      return this.inflightArticlesPromise;
    }

    const promise = this.fetchArticlesFromNotion(apiKey, databaseId).finally(() => {
      if (this.inflightArticlesPromise === promise) {
        this.inflightArticlesPromise = null;
      }
    });
    this.inflightArticlesPromise = promise;
    return promise;
  }

  private async fetchArticlesFromNotion(
    apiKey: string,
    databaseId: string
  ): Promise<Article[]> {

    try {
      const rawResults: Array<Record<string, any>> = [];
      let nextCursor: string | undefined;

      do {
        const response = await fetch(
          `https://api.notion.com/v1/databases/${databaseId}/query`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Notion-Version': '2022-06-28',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              page_size: 100,
              ...(nextCursor ? { start_cursor: nextCursor } : {}),
              sorts: [
                {
                  property: 'Published Date',
                  direction: 'descending',
                },
              ],
            }),
          }
        );

        if (!response.ok) {
          console.error(`[SobatBunda NotionCMS] Notion query returned status ${response.status}`);
          return sortArticlesDescending(
            fallbackArticlesData.filter((a) => a.status === 'Published')
          );
        }

        const payload = (await response.json()) as {
          results?: Array<Record<string, any>>;
          has_more?: boolean;
          next_cursor?: string | null;
        };
        if (Array.isArray(payload.results)) {
          rawResults.push(...payload.results);
        }
        nextCursor = payload.has_more && payload.next_cursor ? payload.next_cursor : undefined;
      } while (nextCursor);

      // Fail-closed filter: non-empty Title AND explicit Published/Done status (never empty status or private workflow states)
      const validPages = rawResults.filter((page) => isNotionPagePubliclyEligible(page));

      if (validPages.length === 0) {
        return sortArticlesDescending(
          fallbackArticlesData.filter((a) => a.status === 'Published')
        );
      }

      const fallbackBySlug = new Map(
        fallbackArticlesData.map((item) => [item.slug.toLowerCase(), item])
      );

      const mappedArticles: Article[] = await Promise.all(
        validPages.map(async (page, idx) => {
          const props = page.properties || {};
          const title =
            richTextToPlain(props['Title']?.title) ||
            richTextToPlain(props['Name']?.title) ||
            'Artikel SobatBunda';
          const slug =
            richTextToPlain(props['Slug']?.rich_text) ||
            title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '');
          const metaDesc = richTextToPlain(props['Meta Description']?.rich_text);
          const excerpt =
            richTextToPlain(props['Excerpt']?.rich_text) ||
            metaDesc ||
            'Catatan dan tips hangat dari dapur SobatBunda untuk menemani perjalanan MPASI si kecil.';
          const category = canonicalizeArticleCategory(
            props['Category']?.select?.name || 'Tips Bunda'
          );
          const tags = Array.isArray(props['Tags']?.multi_select)
            ? props['Tags'].multi_select.map((t: { name: string }) => t.name)
            : [category];
          const author = richTextToPlain(props['Author']?.rich_text) || 'Tim Dapur SobatBunda';
          const lastEditedTime =
            typeof page.last_edited_time === 'string' && page.last_edited_time.trim()
              ? page.last_edited_time.trim()
              : undefined;
          const coverImageTitle =
            richTextToPlain(props['Cover Title']?.rich_text) ||
            richTextToPlain(props['Image Title']?.rich_text) ||
            richTextToPlain(props['Cover Caption']?.rich_text) ||
            richTextToPlain(props['Image Caption']?.rich_text) ||
            undefined;
          const coverSeoFilename = buildSeoImageFilenameStem({
            imageMeta: coverImageTitle,
            slug,
            title,
            preferSlug: true,
          });
          const coverImageFileProxy = buildNotionFileProxyCandidate({
            kind: 'page',
            id: page.id,
            field: 'cover_image',
            fileObj: props['Cover Image']?.files?.[0],
            lastEditedTime,
            filename: coverSeoFilename,
          });
          const coverPropFileProxy = buildNotionFileProxyCandidate({
            kind: 'page',
            id: page.id,
            field: 'cover_prop',
            fileObj: props['Cover']?.files?.[0],
            lastEditedTime,
            filename: coverSeoFilename,
          });
          const pageBannerFileProxy = buildNotionFileProxyCandidate({
            kind: 'page',
            id: page.id,
            field: 'cover',
            fileObj: page.cover,
            lastEditedTime,
            filename: coverSeoFilename,
          });
          const { selectedUrl: rawCoverImage } = selectAuthoritativeCoverCandidate([
            props['Cover Image']?.url,
            props['Cover']?.url,
            props['Cover Image']?.files?.[0]?.external?.url,
            coverImageFileProxy,
            props['Cover']?.files?.[0]?.external?.url,
            coverPropFileProxy,
            richTextToPlain(props['Cover Image']?.rich_text),
            richTextToPlain(props['Cover']?.rich_text),
            page.cover?.external?.url,
            pageBannerFileProxy,
          ]);
          const coverImage = resolveArticleCoverImage(rawCoverImage, category, slug);
          const coverImageAlt =
            richTextToPlain(props['Alt Text']?.rich_text) ||
            richTextToPlain(props['Cover Alt']?.rich_text) ||
            title;
          const publishedDate =
            props['Published Date']?.date?.start ||
            page.created_time?.slice(0, 10) ||
            '2026-10-01';
          const updatedDate = resolveUpdatedDateWithPrecision(
            props['Updated Date']?.date?.start,
            lastEditedTime,
            publishedDate
          );
          const featured =
            props['Featured']?.checkbox !== undefined
              ? Boolean(props['Featured']?.checkbox)
              : idx < 2;
          const seoTitle = richTextToPlain(props['SEO Title']?.rich_text) || `${title} — SobatBunda`;
          const seoDescription =
            richTextToPlain(props['SEO Description']?.rich_text) || metaDesc || excerpt;
          const focusKeyword =
            richTextToPlain(props['Focus Keyword']?.rich_text) || undefined;
          const qcNotesText = richTextToPlain(props['QC Notes']?.rich_text);
          const scheduledTagMatch = qcNotesText.match(/\[Scheduled Date:\s*(\d{4}-\d{2}-\d{2})\]/i);
          const rawScheduledDate =
            props['Scheduled Date']?.date?.start ||
            richTextToPlain(props['Scheduled Date']?.rich_text) ||
            scheduledTagMatch?.[1] ||
            '';
          const scheduledDate = rawScheduledDate ? toDateOnlyWIB(rawScheduledDate) || undefined : undefined;

          const fetchChildBlocks = async (
            blockId: string,
            depth = 0
          ): Promise<Array<Record<string, any>>> => {
            const collected: Array<Record<string, any>> = [];
            let blockCursor: string | undefined;
            do {
              const cursorParam = blockCursor
                ? `&start_cursor=${encodeURIComponent(blockCursor)}`
                : '';
              const blocksRes = await fetch(
                `https://api.notion.com/v1/blocks/${blockId}/children?page_size=100${cursorParam}`,
                {
                  headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Notion-Version': '2022-06-28',
                  },
                }
              );
              if (!blocksRes.ok) break;
              const blocksData = (await blocksRes.json()) as {
                results?: Array<Record<string, any>>;
                has_more?: boolean;
                next_cursor?: string | null;
              };
              if (Array.isArray(blocksData.results)) {
                collected.push(...blocksData.results);
              }
              blockCursor =
                blocksData.has_more && blocksData.next_cursor
                  ? blocksData.next_cursor
                  : undefined;
            } while (blockCursor);

            if (depth < 2) {
              for (const blk of collected) {
                if (
                  blk?.has_children &&
                  blk.id &&
                  (blk.type === 'column_list' ||
                    blk.type === 'column' ||
                    blk.type === 'synced_block' ||
                    blk.type === 'table')
                ) {
                  try {
                    blk._children = await fetchChildBlocks(blk.id, depth + 1);
                  } catch {
                    // ignore nested container read errors without dropping article
                  }
                }
              }
            }
            return collected;
          };

          let contentHtml = '';
          let highlightedTip: string | undefined;
          try {
            const allBlocks = await fetchChildBlocks(page.id, 0);

            const visibleBlocks = allBlocks.filter((blk) => !isPrivateNotionBlock(blk));
            if (visibleBlocks.length > 0) {
              const firstBlock = visibleBlocks[0];
              if (firstBlock?.type === 'callout' && firstBlock.callout?.rich_text) {
                const calloutText = richTextToPlain(firstBlock.callout.rich_text).trim();
                if (calloutText && visibleBlocks.length > 1) {
                  highlightedTip = calloutText;
                  contentHtml = convertNotionBlocksToHtml(visibleBlocks.slice(1), {
                    pageLastEditedTime: lastEditedTime,
                    articleTitle: title,
                    articleSlug: slug,
                  });
                } else {
                  contentHtml = convertNotionBlocksToHtml(visibleBlocks, {
                    pageLastEditedTime: lastEditedTime,
                    articleTitle: title,
                    articleSlug: slug,
                  });
                }
              } else {
                contentHtml = convertNotionBlocksToHtml(visibleBlocks, {
                  pageLastEditedTime: lastEditedTime,
                  articleTitle: title,
                  articleSlug: slug,
                });
              }
            }
          } catch (blockErr) {
            console.error('[SobatBunda NotionCMS] Failed fetching page blocks:', blockErr);
          }

          const fallbackMatch = fallbackBySlug.get(slug.toLowerCase());
          const plainNotionBody = contentHtml
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          const hasInlineImage = /<img\b/i.test(contentHtml);
          const notionWordCount = plainNotionBody
            ? plainNotionBody.split(' ').filter(Boolean).length
            : 0;
          const plainExcerpt = excerpt.replace(/\s+/g, ' ').trim();
          const fallbackWordCount = fallbackMatch
            ? fallbackMatch.contentHtml
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .split(' ')
                .filter(Boolean).length
            : 0;

          const isExcerptOnlyStub =
            Boolean(fallbackMatch) &&
            !hasInlineImage &&
            fallbackWordCount >= 250 &&
            (notionWordCount === 0 ||
              plainNotionBody === plainExcerpt ||
              notionWordCount < 120);

          const finalContentHtml = isExcerptOnlyStub && fallbackMatch
            ? fallbackMatch.contentHtml
            : contentHtml || fallbackMatch?.contentHtml || `<p>${escapeHtml(excerpt)}</p>`;

          const finalHighlightedTip =
            highlightedTip ||
            (isExcerptOnlyStub ? fallbackMatch?.highlightedTip : undefined) ||
            fallbackMatch?.highlightedTip;

          const cleanContentHtml = rewriteArticleHtmlImages(
            finalContentHtml,
            category,
            slug,
            title
          );

          const detectedSlugs = detectMentionedProductSlugs(
            `${title} ${excerpt} ${cleanContentHtml} ${finalHighlightedTip || ''}`
          );

          const mappedArticle: Article = {
            id: page.id,
            title,
            slug,
            excerpt,
            coverImage,
            coverImageAlt,
            ...(coverImageTitle ? { coverImageTitle } : {}),
            category,
            author,
            publishedDate,
            updatedDate,
            ...(lastEditedTime ? { lastEditedTime } : {}),
            ...(scheduledDate ? { scheduledDate } : {}),
            status: 'Published',
            featured,
            seoTitle,
            seoDescription,
            focusKeyword,
            tags,
            contentHtml: cleanContentHtml,
            ...(finalHighlightedTip ? { highlightedTip: finalHighlightedTip } : {}),
            relatedProductSlugs: detectedSlugs,
            source: 'notion',
          };
          mappedArticle.contentRevision = computeArticleContentRevision(mappedArticle);
          return mappedArticle;
        })
      );

      const sortedArticles = sortArticlesDescending(mappedArticles);

      this.cache = {
        articles: sortedArticles,
        expiresAt: Date.now() + this.ttlMs,
      };

      return sortedArticles;
    } catch (error) {
      console.error('[SobatBunda NotionCMS] Fallback activated due to error:', error);
      return sortArticlesDescending(
        fallbackArticlesData.filter((a) => a.status === 'Published')
      );
    }
  }

  clearCache(): void {
    this.cache = null;
    this.inflightArticlesPromise = null;
    this.lastForcedRefreshAt = 0;
    for (const hook of this.cacheClearHooks) {
      try {
        hook();
      } catch {
        // ignore cache clear listener errors
      }
    }
  }

  clearCacheIfAllowed(minCooldownMs = 15_000): boolean {
    const now = Date.now();
    if (this.lastForcedRefreshAt > 0 && now - this.lastForcedRefreshAt < minCooldownMs) {
      return false;
    }
    this.lastForcedRefreshAt = now;
    this.cache = null;
    this.inflightArticlesPromise = null;
    for (const hook of this.cacheClearHooks) {
      try {
        hook();
      } catch {
        // ignore cache clear listener errors
      }
    }
    return true;
  }

  async getStatus(): Promise<NotionStatus> {
    const { apiKey, databaseId } = this.getServerCredentials();
    const hasApiKey = Boolean(apiKey);
    const hasDatabaseId = Boolean(databaseId);

    if (!hasApiKey || !hasDatabaseId) {
      return {
        connected: false,
        hasApiKey,
        hasDatabaseId,
        articlesCount: fallbackArticlesData.filter((a) => a.status === 'Published').length,
        source: 'fallback',
        message:
          'Kredensial Notion (NOTION_API_KEY & NOTION_DATABASE_ID) belum dikonfigurasi di file .env. Sistem otomatis menampilkan 13 artikel editorial bawaan.',
      };
    }

    try {
      const dbRes = await fetch(`https://api.notion.com/v1/databases/${databaseId}`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Notion-Version': '2022-06-28',
        },
      });

      if (!dbRes.ok) {
        return {
          connected: false,
          hasApiKey,
          hasDatabaseId,
          articlesCount: fallbackArticlesData.filter((a) => a.status === 'Published').length,
          source: 'fallback',
          message: `Koneksi ke database Notion gagal (HTTP ${dbRes.status}). Pastikan Notion Integration sudah dihubungkan ke database melalui menu Connection Notion.`,
        };
      }

      const dbData = (await dbRes.json()) as any;
      const title = richTextToPlain(dbData.title) || 'Notion Database';
      const articles = await this.getArticles();
      const isNotionSource = articles.some((a) => a.source === 'notion');

      return {
        connected: true,
        hasApiKey,
        hasDatabaseId,
        databaseTitle: title,
        articlesCount: articles.length,
        source: isNotionSource ? 'notion' : 'fallback',
        message: isNotionSource
          ? `Terhubung aktif dengan database Notion "${title}". ${articles.length} artikel terdeteksi langsung.`
          : `Terhubung dengan database Notion "${title}", namun database masih kosong sehingga menggunakan artikel bawaan. Bunda bisa klik "Sinkronkan Artikel ke Notion" untuk mengisinya secara otomatis.`,
      };
    } catch (err: any) {
      return {
        connected: false,
        hasApiKey,
        hasDatabaseId,
        articlesCount: fallbackArticlesData.filter((a) => a.status === 'Published').length,
        source: 'fallback',
        message: `Gagal memverifikasi database Notion: ${err?.message || err}`,
      };
    }
  }

  async syncArticlesToNotion(options?: { backfillExisting?: boolean }): Promise<NotionSyncResult> {
    const backfillExisting = options?.backfillExisting !== false;
    const { apiKey, databaseId } = this.getServerCredentials();
    if (!apiKey || !databaseId) {
      return {
        success: false,
        created: 0,
        updated: 0,
        skipped: 0,
        message: 'NOTION_API_KEY atau NOTION_DATABASE_ID belum diatur di .env',
        errors: ['NOTION_API_KEY atau NOTION_DATABASE_ID kosong di .env'],
      };
    }

    try {
      // 1. Fetch database schema to detect supported properties
      const dbRes = await fetch(`https://api.notion.com/v1/databases/${databaseId}`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Notion-Version': '2022-06-28',
        },
      });

      if (!dbRes.ok) {
        const errorText = await dbRes.text();
        return {
          success: false,
          created: 0,
          updated: 0,
          skipped: 0,
          message: `Gagal mengakses database Notion (${dbRes.status}): ${errorText}`,
          errors: [errorText],
        };
      }

      const dbData = (await dbRes.json()) as { properties: Record<string, any> };
      const schemaProps = dbData.properties || {};

      // Identify title property key
      let titleKey = 'Title';
      for (const [key, prop] of Object.entries(schemaProps)) {
        if (prop.type === 'title') {
          titleKey = key;
          break;
        }
      }

      const hasSlug = Boolean(schemaProps['Slug']);
      const hasExcerpt = Boolean(schemaProps['Excerpt']);
      const hasMetaDesc = Boolean(schemaProps['Meta Description']);
      const descPropName = hasExcerpt ? 'Excerpt' : hasMetaDesc ? 'Meta Description' : null;
      const hasCategory = Boolean(schemaProps['Category']);
      const hasTags = Boolean(schemaProps['Tags']);
      const hasAuthor = Boolean(schemaProps['Author']);
      const hasPublishedDate = Boolean(schemaProps['Published Date']);
      const hasStatus = Boolean(schemaProps['Status']);
      const hasFeatured = Boolean(schemaProps['Featured']);
      const coverPropName = schemaProps['Cover Image']
        ? 'Cover Image'
        : schemaProps['Cover']
        ? 'Cover'
        : null;

      // 2. Fetch existing pages (paginated)
      const existingPages: any[] = [];
      let nextPageCursor: string | undefined;
      do {
        const queryRes = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            page_size: 100,
            ...(nextPageCursor ? { start_cursor: nextPageCursor } : {}),
          }),
        });
        if (!queryRes.ok) break;
        const queryData = (await queryRes.json()) as {
          results?: any[];
          has_more?: boolean;
          next_cursor?: string | null;
        };
        if (Array.isArray(queryData.results)) {
          existingPages.push(...queryData.results);
        }
        nextPageCursor =
          queryData.has_more && queryData.next_cursor ? queryData.next_cursor : undefined;
      } while (nextPageCursor);

      const existingBySlug = new Map<string, any>();
      const existingByTitle = new Map<string, any>();

      for (const page of existingPages) {
        const props = page.properties || {};
        const titleVal = richTextToPlain(props[titleKey]?.title);
        const slugVal = richTextToPlain(props['Slug']?.rich_text);
        if (titleVal) existingByTitle.set(titleVal.trim().toLowerCase(), page);
        if (slugVal) existingBySlug.set(slugVal.trim().toLowerCase(), page);
      }

      let created = 0;
      let updated = 0;
      let skipped = 0;
      const errors: string[] = [];
      const updatedCoverPageIds = new Set<string>();

      const notionFetch = async (url: string, init: RequestInit): Promise<Response> => {
        for (let attempt = 0; attempt < 3; attempt++) {
          const res = await fetch(url, init);
          if (res.status !== 429 || attempt === 2) return res;
          const retryAfterSec = Number(res.headers.get('retry-after') || '1');
          await new Promise((r) => setTimeout(r, Math.min(Math.max(retryAfterSec, 1), 3) * 1000));
        }
        return fetch(url, init);
      };

      const appendBlocksInChunks = async (pageId: string, blocks: Array<Record<string, any>>) => {
        for (let i = 0; i < blocks.length; i += 95) {
          const chunk = blocks.slice(i, i + 95);
          const patchRes = await notionFetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Notion-Version': '2022-06-28',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ children: chunk }),
          });
          if (!patchRes.ok) {
            const errTxt = await patchRes.text();
            throw new Error(`Append blocks gagal (${patchRes.status}): ${errTxt}`);
          }
        }
      };

      const syncOneArticle = async (article: Article) => {
        const existingPage =
          existingBySlug.get(article.slug.toLowerCase()) ||
          existingByTitle.get(article.title.toLowerCase());

        if (existingPage) {
          if (!backfillExisting) {
            skipped++;
            return;
          }

          let pageUpdated = false;
          try {
            // 2A. Preserve custom Notion cover URLs; only update missing/legacy/expiring covers
            const fallbackDesiredCoverUrl = resolveArticleCoverImage(
              article.coverImage,
              article.category,
              article.slug
            );
            const currentCoverUrl = coverPropName
              ? existingPage.properties?.[coverPropName]?.url || ''
              : '';
            const currentBannerUrl = existingPage.cover?.external?.url || '';
            const { selectedUrl: existingAuthoritativeCover } = selectAuthoritativeCoverCandidate([
              currentCoverUrl,
              existingPage.properties?.['Cover Image']?.files?.[0]?.external?.url,
              existingPage.properties?.['Cover']?.files?.[0]?.external?.url,
              currentBannerUrl,
            ]);
            const hasUploadedNotionCover = Boolean(
              existingPage.cover?.type === 'file' ||
                existingPage.properties?.['Cover Image']?.files?.[0]?.type === 'file' ||
                existingPage.properties?.['Cover']?.files?.[0]?.type === 'file'
            );
            const hasExistingCustomNonStockCover = Boolean(
              hasUploadedNotionCover ||
                (existingAuthoritativeCover &&
                  !isStockFallbackCoverUrl(existingAuthoritativeCover))
            );
            const desiredCoverUrl = hasExistingCustomNonStockCover
              ? existingAuthoritativeCover
              : fallbackDesiredCoverUrl;

            const needsCoverPropUpdate = Boolean(
              !hasUploadedNotionCover &&
                coverPropName &&
                schemaProps[coverPropName]?.type === 'url' &&
                (!currentCoverUrl ||
                  isExpiringNotionFileUrl(currentCoverUrl) ||
                  isLegacyLocalOrProductImageUrl(currentCoverUrl) ||
                  (hasExistingCustomNonStockCover && currentCoverUrl !== desiredCoverUrl))
            );
            const needsPageBannerUpdate =
              !hasUploadedNotionCover &&
              (!existingPage.cover ||
                (existingPage.cover?.type === 'external' &&
                  (isExpiringNotionFileUrl(currentBannerUrl) ||
                    isLegacyLocalOrProductImageUrl(currentBannerUrl) ||
                    (hasExistingCustomNonStockCover && currentBannerUrl !== desiredCoverUrl))));

            if (needsCoverPropUpdate || needsPageBannerUpdate) {
              const patchPayload: Record<string, any> = {};
              if (needsCoverPropUpdate && coverPropName) {
                patchPayload.properties = {
                  [coverPropName]: { url: desiredCoverUrl },
                };
              }
              if (needsPageBannerUpdate) {
                patchPayload.cover = {
                  type: 'external',
                  external: { url: desiredCoverUrl },
                };
              }

              const patchPageRes = await notionFetch(
                `https://api.notion.com/v1/pages/${existingPage.id}`,
                {
                  method: 'PATCH',
                  headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Notion-Version': '2022-06-28',
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(patchPayload),
                }
              );
              if (patchPageRes.ok) {
                pageUpdated = true;
                updatedCoverPageIds.add(existingPage.id);
              }
            }

            // 2B. Check existing blocks — backfill if only stub/excerpt (< 120 words)
            const blocksCheckRes = await notionFetch(
              `https://api.notion.com/v1/blocks/${existingPage.id}/children?page_size=50`,
              {
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Notion-Version': '2022-06-28',
                },
              }
            );
            if (blocksCheckRes.ok) {
              const blocksCheckData = (await blocksCheckRes.json()) as {
                results?: Array<Record<string, any>>;
                has_more?: boolean;
              };
              const existingBlocks = blocksCheckData.results || [];
              const existingPlain = convertNotionBlocksToHtml(existingBlocks)
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
              const existingWords = existingPlain
                ? existingPlain.split(' ').filter(Boolean).length
                : 0;

              if (!blocksCheckData.has_more && existingWords < 120) {
                const blockIds = existingBlocks
                  .map((blk) => blk.id)
                  .filter((id): id is string => Boolean(id));
                for (let b = 0; b < blockIds.length; b += 3) {
                  await Promise.all(
                    blockIds.slice(b, b + 3).map((oldId) =>
                      notionFetch(`https://api.notion.com/v1/blocks/${oldId}`, {
                        method: 'DELETE',
                        headers: {
                          Authorization: `Bearer ${apiKey}`,
                          'Notion-Version': '2022-06-28',
                        },
                      })
                    )
                  );
                }
                const fullBlocks = htmlToNotionBlocks(
                  article.contentHtml,
                  article.highlightedTip
                );
                if (fullBlocks.length > 0) {
                  await appendBlocksInChunks(existingPage.id, fullBlocks);
                  pageUpdated = true;
                }
              }
            }

            if (pageUpdated) {
              updated++;
            } else {
              skipped++;
            }
          } catch (updErr: any) {
            errors.push(`Update "${article.title}": ${updErr?.message || updErr}`);
          }
          return;
        }

        const properties: Record<string, any> = {
          [titleKey]: {
            title: [{ type: 'text', text: { content: article.title } }],
          },
        };

        if (hasSlug) {
          properties['Slug'] = {
            rich_text: [{ type: 'text', text: { content: article.slug } }],
          };
        }

        if (descPropName) {
          properties[descPropName] = {
            rich_text: [{ type: 'text', text: { content: article.excerpt } }],
          };
        }

        if (hasCategory && schemaProps['Category']?.type === 'select') {
          const validOptions: string[] =
            schemaProps['Category']?.select?.options?.map((o: any) => o.name) || [];
          let targetCat: string = article.category;
          if (validOptions.length > 0 && !validOptions.includes(targetCat)) {
            if (targetCat === 'Tips Bunda' && validOptions.includes('Tips Bunda')) {
              targetCat = 'Tips Bunda';
            } else {
              const matched = validOptions.find(
                (v) => v.toLowerCase() === targetCat.toLowerCase()
              );
              if (matched) targetCat = matched;
            }
          }
          properties['Category'] = {
            select: { name: targetCat },
          };
        }

        const resolvedNewCover = resolveArticleCoverImage(
          article.coverImage,
          article.category,
          article.slug
        );
        if (coverPropName && schemaProps[coverPropName]?.type === 'url') {
          properties[coverPropName] = {
            url: resolvedNewCover,
          };
        }

        if (hasTags && schemaProps['Tags']?.type === 'multi_select') {
          properties['Tags'] = {
            multi_select: article.tags.map((t) => ({ name: t })),
          };
        }

        if (hasAuthor && schemaProps['Author']?.type === 'rich_text') {
          properties['Author'] = {
            rich_text: [{ type: 'text', text: { content: article.author } }],
          };
        }

        if (hasPublishedDate && schemaProps['Published Date']?.type === 'date') {
          properties['Published Date'] = {
            date: { start: article.publishedDate },
          };
        }

        if (hasStatus) {
          if (schemaProps['Status']?.type === 'select') {
            properties['Status'] = { select: { name: 'Published' } };
          } else if (schemaProps['Status']?.type === 'status') {
            properties['Status'] = { status: { name: 'Done' } };
          }
        }

        if (hasFeatured && schemaProps['Featured']?.type === 'checkbox') {
          properties['Featured'] = {
            checkbox: Boolean(article.featured),
          };
        }

        const allBlocks = htmlToNotionBlocks(
          article.contentHtml,
          article.highlightedTip
        );
        const initialChildren =
          allBlocks.length > 0
            ? allBlocks.slice(0, 95)
            : [
                {
                  object: 'block',
                  type: 'paragraph',
                  paragraph: {
                    rich_text: [
                      {
                        type: 'text',
                        text: { content: article.excerpt },
                      },
                    ],
                  },
                },
              ];
        const remainingChildren = allBlocks.slice(95);

        try {
          const createRes = await notionFetch('https://api.notion.com/v1/pages', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Notion-Version': '2022-06-28',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              parent: { database_id: databaseId },
              cover: {
                type: 'external',
                external: { url: resolvedNewCover },
              },
              properties,
              children: initialChildren,
            }),
          });

          if (createRes.ok) {
            const createdPage = (await createRes.json()) as { id?: string };
            if (createdPage.id && remainingChildren.length > 0) {
              await appendBlocksInChunks(createdPage.id, remainingChildren);
            }
            created++;
            existingBySlug.set(article.slug.toLowerCase(), createdPage);
            existingByTitle.set(article.title.toLowerCase(), createdPage);
          } else {
            const errBody = await createRes.text();
            console.warn(`[SobatBunda NotionCMS] Failed creating page "${article.title}":`, errBody);
            errors.push(`"${article.title}": ${errBody}`);
          }
        } catch (itemErr: any) {
          errors.push(`"${article.title}": ${itemErr?.message || itemErr}`);
        }
      };

      for (let i = 0; i < fallbackArticlesData.length; i += 3) {
        await Promise.all(fallbackArticlesData.slice(i, i + 3).map(syncOneArticle));
      }

      // 3. Migrate any remaining Notion pages still using sobatbunda.id / local / product Cover Image URLs
      if (backfillExisting && coverPropName && schemaProps[coverPropName]?.type === 'url') {
        for (const page of existingPages) {
          if (updatedCoverPageIds.has(page.id)) continue;
          const props = page.properties || {};
          const currentUrl = props[coverPropName]?.url || '';
          const bannerUrl = page.cover?.external?.url || '';
          const pageCategory = props['Category']?.select?.name || 'Tips Bunda';
          const pageSlug = richTextToPlain(props['Slug']?.rich_text);
          const { selectedUrl: preservedCover } = selectAuthoritativeCoverCandidate([
            currentUrl,
            props[coverPropName]?.files?.[0]?.external?.url,
            bannerUrl,
          ]);
          const hasUploadedNotionCover = Boolean(
            page.cover?.type === 'file' ||
              props[coverPropName]?.files?.[0]?.type === 'file'
          );
          if (hasUploadedNotionCover) continue;
          const targetUrl = preservedCover || getArticleStockFallback(pageCategory, pageSlug);
          const currentIsInvalid =
            !currentUrl ||
            isExpiringNotionFileUrl(currentUrl) ||
            isLegacyLocalOrProductImageUrl(currentUrl);
          const bannerIsInvalid =
            !page.cover ||
            (page.cover?.type === 'external' &&
              (isExpiringNotionFileUrl(bannerUrl) || isLegacyLocalOrProductImageUrl(bannerUrl)));

          if (currentIsInvalid || bannerIsInvalid) {
            try {
              const resFix = await notionFetch(`https://api.notion.com/v1/pages/${page.id}`, {
                method: 'PATCH',
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Notion-Version': '2022-06-28',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  ...(bannerIsInvalid
                    ? {
                        cover: {
                          type: 'external',
                          external: { url: targetUrl },
                        },
                      }
                    : {}),
                  ...(currentIsInvalid
                    ? {
                        properties: {
                          [coverPropName]: { url: targetUrl },
                        },
                      }
                    : {}),
                }),
              });
              if (resFix.ok) updated++;
            } catch {
              // ignore non-fatal cover URL cleanup failure
            }
          }
        }
      }

      this.clearCache();

      return {
        success: errors.length === 0 || created > 0 || updated > 0,
        created,
        updated,
        skipped,
        message: `Sinkronisasi Notion selesai: ${created} artikel baru dibuat, ${updated} artikel lama dilengkapi/diperbarui, ${skipped} artikel sudah lengkap.`,
        errors,
      };
    } catch (err: any) {
      return {
        success: false,
        created: 0,
        updated: 0,
        skipped: 0,
        message: `Terjadi kendala sinkronisasi ke Notion: ${err?.message || err}`,
        errors: [err?.message || String(err)],
      };
    }
  }

  async getArticleBySlug(slug: string): Promise<Article | undefined> {
    const all = await this.getArticles();
    return all.find((a) => a.slug === slug);
  }

  async getFeaturedArticles(limit = 4): Promise<Article[]> {
    const all = await this.getArticles();
    return sortArticlesDescending(all).slice(0, limit);
  }

  async getArticlesByCategory(category: string): Promise<Article[]> {
    const all = await this.getArticles();
    if (!category || category.toLowerCase() === 'semua') return sortArticlesDescending(all);
    const target = canonicalizeArticleCategory(category).toLowerCase();
    return sortArticlesDescending(
      all.filter((a) => canonicalizeArticleCategory(a.category).toLowerCase() === target)
    );
  }

  async getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
    const all = sortArticlesDescending(await this.getArticles());
    const currentCat = canonicalizeArticleCategory(article.category);
    const sameCat = all.filter(
      (a) => a.slug !== article.slug && canonicalizeArticleCategory(a.category) === currentCat
    );
    const diffCat = all.filter(
      (a) => a.slug !== article.slug && canonicalizeArticleCategory(a.category) !== currentCat
    );
    return sortArticlesDescending([...sameCat, ...diffCat].slice(0, limit));
  }
}

export const contentProvider: ContentProvider = new NotionContentProvider();
