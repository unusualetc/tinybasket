import { PRODUCTS_CATALOG_META } from '../../src/data/productsCatalogMeta.ts';
import { PRIVATE_EDITORIAL_STATUSES } from '../../src/lib/articlesData.ts';
import { PRODUCTION_BASE_URL, STATIC_INDEXABLE_ROUTES } from '../../src/lib/sitemapCore.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';
import { isTrustedReferenceUrl } from './qualityControl.ts';

export interface VerifiedProductLinkEntry {
  url: string;
  slug: string;
  name: string;
  category: 'kremesan' | 'abon';
  minAgeMonths: number;
  ageRange: string;
  shortDescription: string;
  keyNutrients: string[];
}

export interface VerifiedArticleLinkEntry {
  url: string;
  slug: string;
  title: string;
  focusKeyword?: string;
  tags: string[];
}

export interface VerifiedStaticLinkEntry {
  url: string;
  label: string;
  isCommercial: boolean;
}

export interface VerifiedInternalLinkCatalog {
  staticRoutes: VerifiedStaticLinkEntry[];
  products: VerifiedProductLinkEntry[];
  articles: VerifiedArticleLinkEntry[];
  verifiedPathSet: Set<string>;
  productByUrl: Map<string, VerifiedProductLinkEntry>;
  articleByUrl: Map<string, VerifiedArticleLinkEntry>;
}

const STATIC_ROUTE_LABELS: Record<string, { label: string; isCommercial: boolean }> = {
  '/': { label: 'Beranda SobatBunda', isCommercial: false },
  '/shop': { label: 'Katalog Lengkap Lauk Tabur MPASI SobatBunda', isCommercial: true },
  '/shop/kremesan': { label: 'Koleksi Kremesan Bayi 8M+ SobatBunda', isCommercial: true },
  '/shop/abon': { label: 'Koleksi Abon Bayi 6M+ SobatBunda', isCommercial: true },
  '/shop/paket': { label: 'Paket Bundling Hemat MPASI SobatBunda', isCommercial: true },
  '/shop/best-seller': { label: 'Produk Terlaris SobatBunda', isCommercial: true },
  '/bandingkan': { label: 'Bandingkan Nutrisi Produk SobatBunda', isCommercial: true },
  '/artikel': { label: 'Blog Panduan MPASI & Nutrisi SobatBunda', isCommercial: false },
  '/filosofi': { label: 'Filosofi Dapur & Komitmen SobatBunda', isCommercial: false },
  '/yang-kami-lakukan': { label: 'Standar Kualitas Bahan & Proses SobatBunda', isCommercial: false },
  '/faq': { label: 'Pertanyaan Umum (FAQ) SobatBunda', isCommercial: false },
  '/kontak': { label: 'Hubungi Tim SobatBunda', isCommercial: false },
  '/kebijakan-privasi': { label: 'Kebijakan Privasi SobatBunda', isCommercial: false },
  '/syarat-ketentuan': { label: 'Syarat & Ketentuan SobatBunda', isCommercial: false },
};

function parseMinAgeMonths(ageRange: string): number {
  const m = ageRange.match(/(\d+)/);
  return m ? Number(m[1]) : 8;
}

function isEligiblePublicArticleLink(summary: ExistingArticleSummary): boolean {
  if (!summary.slug || !summary.title) return false;
  const s = (summary.status || '').trim().toLowerCase();
  if (s !== 'published' && s !== 'done') return false;
  const ed = (summary.editorialStatus || '').trim().toLowerCase();
  if (ed && PRIVATE_EDITORIAL_STATUSES.has(ed)) return false;
  return true;
}

export function buildVerifiedLinkCatalog(
  existingCatalog: ExistingArticleSummary[] = [],
  excludeSlug?: string
): VerifiedInternalLinkCatalog {
  const cleanExclude = (excludeSlug || '').trim().toLowerCase();

  const staticRoutes: VerifiedStaticLinkEntry[] = STATIC_INDEXABLE_ROUTES.map((r) => {
    const meta = STATIC_ROUTE_LABELS[r.path] || {
      label: r.path,
      isCommercial: r.path.startsWith('/shop') || r.path === '/bandingkan',
    };
    return {
      url: r.path,
      label: meta.label,
      isCommercial: meta.isCommercial,
    };
  });

  const products: VerifiedProductLinkEntry[] = PRODUCTS_CATALOG_META
    .filter((p) => p.available !== false)
    .map((p) => ({
      url: `/product/${p.slug}`,
      slug: p.slug,
      name: p.name,
      category: p.category,
      minAgeMonths: parseMinAgeMonths(p.ageRange),
      ageRange: p.ageRange,
      shortDescription: p.shortDescription,
      keyNutrients: p.keyNutrients,
    }));

  const articles: VerifiedArticleLinkEntry[] = existingCatalog
    .filter(isEligiblePublicArticleLink)
    .filter((a) => a.slug.trim().toLowerCase() !== cleanExclude)
    .map((a) => ({
      url: `/artikel/${a.slug.trim()}`,
      slug: a.slug.trim(),
      title: a.title.trim(),
      focusKeyword: a.focusKeyword,
      tags: a.tags || [],
    }));

  const verifiedPathSet = new Set<string>([
    ...staticRoutes.map((s) => s.url.toLowerCase()),
    ...products.map((p) => p.url.toLowerCase()),
    ...articles.map((a) => a.url.toLowerCase()),
  ]);

  const productByUrl = new Map<string, VerifiedProductLinkEntry>(
    products.map((p) => [p.url.toLowerCase(), p])
  );
  const articleByUrl = new Map<string, VerifiedArticleLinkEntry>(
    articles.map((a) => [a.url.toLowerCase(), a])
  );

  return {
    staticRoutes,
    products,
    articles,
    verifiedPathSet,
    productByUrl,
    articleByUrl,
  };
}

/**
 * Infers primary target infant age in months if the text clearly focuses on 6–7 months
 * without focusing on >= 8 months texture advancement.
 */
export function detectPrimaryTargetAgeMonths(text: string): number | undefined {
  const lower = (text || '').toLowerCase();
  const mentions6to7 = /\b(6\s*bulan|usia\s*6\s*bulan|awal\s*mpasi|pertama\s*mpasi|6m\+|6\s*-\s*7\s*bulan|7\s*bulan)\b/.test(
    lower
  );
  const mentions8Plus = /\b(8\s*bulan|9\s*bulan|10\s*bulan|11\s*bulan|12\s*bulan|1\s*tahun|naik\s*tekstur|8m\+)\b/.test(
    lower
  );
  if (mentions6to7 && !mentions8Plus) return 6;
  if (mentions8Plus) return 8;
  return undefined;
}

function scoreOverlap(queryTokens: Set<string>, candidateText: string): number {
  const tokens = candidateText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  let score = 0;
  for (const tok of tokens) {
    if (queryTokens.has(tok)) score += 1;
  }
  return score;
}

export function selectCandidateLinksForManuscript(params: {
  manuscriptTitle: string;
  manuscriptBody: string;
  catalog: VerifiedInternalLinkCatalog;
  maxArticles?: number;
  maxProducts?: number;
}): {
  targetAgeMonths?: number;
  candidateArticles: VerifiedArticleLinkEntry[];
  candidateProducts: VerifiedProductLinkEntry[];
  candidateHubs: VerifiedStaticLinkEntry[];
} {
  const { manuscriptTitle, manuscriptBody, catalog } = params;
  const maxArticles = params.maxArticles ?? 6;
  const maxProducts = params.maxProducts ?? 5;
  const targetAgeMonths = detectPrimaryTargetAgeMonths(`${manuscriptTitle} ${manuscriptBody}`);

  const queryTokens = new Set(
    `${manuscriptTitle} ${manuscriptBody}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );

  const candidateArticles = [...catalog.articles]
    .sort((a, b) => {
      const sB = scoreOverlap(queryTokens, `${b.title} ${b.focusKeyword || ''} ${b.tags.join(' ')}`);
      const sA = scoreOverlap(queryTokens, `${a.title} ${a.focusKeyword || ''} ${a.tags.join(' ')}`);
      return sB - sA;
    })
    .slice(0, maxArticles);

  const eligibleProducts =
    targetAgeMonths !== undefined && targetAgeMonths < 8
      ? catalog.products.filter((p) => p.minAgeMonths <= targetAgeMonths)
      : catalog.products;

  const candidateProducts = [...(eligibleProducts.length > 0 ? eligibleProducts : catalog.products)]
    .sort((a, b) => {
      const sB = scoreOverlap(queryTokens, `${b.name} ${b.shortDescription} ${b.keyNutrients.join(' ')}`);
      const sA = scoreOverlap(queryTokens, `${a.name} ${a.shortDescription} ${a.keyNutrients.join(' ')}`);
      return sB - sA;
    })
    .slice(0, maxProducts);

  const candidateHubs = catalog.staticRoutes.filter((r) =>
    ['/shop', '/shop/abon', '/shop/kremesan', '/shop/paket', '/bandingkan', '/yang-kami-lakukan'].includes(
      r.url
    )
  );

  return {
    targetAgeMonths,
    candidateArticles,
    candidateProducts,
    candidateHubs,
  };
}

export interface StrippedLinkReason {
  href: string;
  anchorText: string;
  reason: string;
}

export interface InternalLinkValidationResult {
  sanitizedHtml: string;
  keptInternalLinks: string[];
  keptCommercialLinks: string[];
  strippedLinks: StrippedLinkReason[];
  warnings: string[];
}

function normalizeInternalPathCandidate(rawHref: string): {
  isInternal: boolean;
  canonicalPath?: string;
  hadUnverifiedHash: boolean;
} {
  const trimmed = rawHref.trim();
  const prodPrefix = PRODUCTION_BASE_URL.toLowerCase();

  let working = trimmed;
  if (working.toLowerCase().startsWith(prodPrefix)) {
    working = working.slice(prodPrefix.length) || '/';
  }

  if (!working.startsWith('/') || working.startsWith('//')) {
    return { isInternal: false, hadUnverifiedHash: false };
  }

  const hashIdx = working.indexOf('#');
  const hadUnverifiedHash = hashIdx !== -1;
  const withoutHash = hashIdx !== -1 ? working.slice(0, hashIdx) : working;
  const queryIdx = withoutHash.indexOf('?');
  const pathOnly = queryIdx !== -1 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const normalized = pathOnly === '/' ? '/' : pathOnly.replace(/\/+$/, '');

  return {
    isInternal: true,
    canonicalPath: normalized || '/',
    hadUnverifiedHash,
  };
}

function isCommercialPath(canonicalPath: string): boolean {
  return (
    canonicalPath.startsWith('/product/') ||
    canonicalPath === '/shop' ||
    canonicalPath.startsWith('/shop/') ||
    canonicalPath === '/bandingkan'
  );
}

/**
 * Post-generation HTML internal link validator and sanitizer:
 * - Rejects invented routes, draft/medical-hold article slugs, non-existent products, self-links, and unverified hashes
 * - Strips invalid/excess links while cleanly preserving natural Indonesian anchor text
 * - Deduplicates repeated destinations
 * - Enforces total internal link cap (`maxTotalLinks`) and commercial link cap (`maxCommercialLinks`)
 * - Prevents recommending 8M+ Kremesan products in 6M-only articles without explicit age suitability
 */
export function validateAndSanitizeInternalLinks(params: {
  html: string;
  catalog: VerifiedInternalLinkCatalog;
  currentSlug?: string;
  targetAgeMonths?: number;
  maxTotalLinks?: number;
  maxCommercialLinks?: number;
}): InternalLinkValidationResult {
  const {
    html,
    catalog,
    currentSlug = '',
    targetAgeMonths,
    maxTotalLinks = 5,
    maxCommercialLinks = 2,
  } = params;

  const cleanSelfPath = currentSlug
    ? `/artikel/${currentSlug.trim().toLowerCase()}`
    : '';

  const keptInternalLinks: string[] = [];
  const keptCommercialLinks: string[] = [];
  const seenInternalPaths = new Set<string>();
  const strippedLinks: StrippedLinkReason[] = [];
  const warnings: string[] = [];

  const sanitizedHtml = (html || '').replace(
    /<a\b([^>]*?)href=["']([^"']+)["']([^>]*)>([\s\S]*?)<\/a>/gi,
    (_full, preAttr: string, rawHref: string, postAttr: string, innerHtml: string) => {
      const plainAnchor = innerHtml.replace(/<[^>]+>/g, '').trim();
      const href = (rawHref || '').trim();
      const internalCheck = normalizeInternalPathCandidate(href);

      if (!internalCheck.isInternal) {
        if (isTrustedReferenceUrl(href)) {
          const safeHref = href.replace(/"/g, '&quot;');
          return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${innerHtml}</a>`;
        }
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: 'Link eksternal bukan berasal dari domain referensi kesehatan tepercaya.',
        });
        return innerHtml;
      }

      const canonicalPath = internalCheck.canonicalPath!;
      const lowerPath = canonicalPath.toLowerCase();

      if (internalCheck.hadUnverifiedHash) {
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: `Anchor fragment (${href}) tidak diizinkan untuk mencegah broken hash link.`,
        });
        return innerHtml;
      }

      if (cleanSelfPath && lowerPath === cleanSelfPath) {
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: 'Self-link ke artikel yang sedang dibaca dihapus.',
        });
        return innerHtml;
      }

      if (!catalog.verifiedPathSet.has(lowerPath)) {
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: `URL internal "${canonicalPath}" tidak ditemukan di katalog terverifikasi atau belum Published.`,
        });
        return innerHtml;
      }

      if (seenInternalPaths.has(lowerPath)) {
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: `Link duplikat ke destinasi "${canonicalPath}" dihapus.`,
        });
        return innerHtml;
      }

      // Age appropriateness guard for 6–7 month articles
      if (targetAgeMonths !== undefined && targetAgeMonths < 8) {
        const prod = catalog.productByUrl.get(lowerPath);
        if (prod && prod.minAgeMonths > targetAgeMonths) {
          strippedLinks.push({
            href,
            anchorText: plainAnchor,
            reason: `Produk "${prod.name}" (${prod.ageRange}) tidak sesuai usia artikel (<8 bulan).`,
          });
          return innerHtml;
        }
        if (lowerPath === '/shop/kremesan') {
          strippedLinks.push({
            href,
            anchorText: plainAnchor,
            reason: 'Kategori Kremesan (8M+) tidak sesuai usia fokus artikel (<8 bulan).',
          });
          return innerHtml;
        }
      }

      const commercial = isCommercialPath(lowerPath);
      if (commercial && keptCommercialLinks.length >= maxCommercialLinks) {
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: `Melebihi batas maksimum ${maxCommercialLinks} tautan komersial/produk per artikel.`,
        });
        return innerHtml;
      }

      if (keptInternalLinks.length >= maxTotalLinks) {
        strippedLinks.push({
          href,
          anchorText: plainAnchor,
          reason: `Melebihi batas maksimum ${maxTotalLinks} internal link per artikel.`,
        });
        return innerHtml;
      }

      seenInternalPaths.add(lowerPath);
      keptInternalLinks.push(canonicalPath);
      if (commercial) keptCommercialLinks.push(canonicalPath);

      void preAttr;
      void postAttr;
      const safeCanonical = canonicalPath.replace(/"/g, '&quot;');
      return `<a href="${safeCanonical}">${innerHtml}</a>`;
    }
  );

  if (strippedLinks.length > 0) {
    warnings.push(
      `${strippedLinks.length} tautan tidak valid/berlebih dibersihkan secara otomatis tanpa merusak teks.`
    );
  }

  return {
    sanitizedHtml,
    keptInternalLinks,
    keptCommercialLinks,
    strippedLinks,
    warnings,
  };
}
