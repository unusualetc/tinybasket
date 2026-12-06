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

export interface KeywordCannibalizationMatch {
  id: string;
  title: string;
  slug: string;
  url: string;
  focusKeyword?: string;
  inferredAngle: string;
  jaccardSimilarity: number;
  focusKeywordOverlap: number;
  slugCollision: boolean;
}

export interface KeywordCannibalizationAnalysis {
  hasConflict: boolean;
  severity: 'none' | 'moderate' | 'high';
  primaryMatch?: KeywordCannibalizationMatch;
  matches: KeywordCannibalizationMatch[];
  recommendedAngles: string[];
  suggestedFocusKeyword?: string;
  directiveText: string;
}

const GENERIC_TOPIC_TOKENS = new Set([
  'yang',
  'dan',
  'atau',
  'untuk',
  'pada',
  'dengan',
  'dari',
  'dalam',
  'bagi',
  'agar',
  'cara',
  'tips',
  'panduan',
  'lengkap',
  'sehat',
  'praktis',
  'harian',
  'rumah',
  'bunda',
  'kecil',
  'bayi',
  'anak',
  'usia',
  'bulan',
  'sobatbunda',
]);

function normalizeAllTitleTokens(text: string): Set<string> {
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function normalizeSubstantiveTokens(text: string): Set<string> {
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !GENERIC_TOPIC_TOKENS.has(w))
  );
}

function jaccardSimilaritySets(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const item of a) if (b.has(item)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function inferArticleAngle(title: string, focusKeyword?: string): string {
  const lower = `${title} ${focusKeyword || ''}`.toLowerCase();
  if (/\b(resep|cara\s+membuat|bikin|menu|olahan|kreasi)\b/.test(lower)) {
    return 'resep & ide penyajian menu';
  }
  if (/\b(gtm|susah\s+makan|picky|menolak\s+makan|mengatasi)\b/.test(lower)) {
    return 'penanganan masalah makan & GTM';
  }
  if (/\b(bahaya|risiko|tersedak|hindari|larangan|aman|botulisme)\b/.test(lower)) {
    return 'keamanan pangan & mitigasi risiko';
  }
  if (/\b(jadwal|porsi|takaran|usia|bulan|tahapan|tekstur)\b/.test(lower)) {
    return 'jadwal, porsi & tahapan usia';
  }
  if (/\b(kesalahan|mitos|fakta|jangan\s+lakukan)\b/.test(lower)) {
    return 'evaluasi kesalahan umum & fakta gizi';
  }
  return 'panduan nutrisi umum';
}

const COMPLEMENTARY_ANGLE_OPTIONS: Array<{ label: string; suffix: string }> = [
  { label: 'menu praktis harian & kombinasi bahan', suffix: 'menu praktis harian' },
  { label: 'kesalahan umum yang perlu dihindari & solusinya', suffix: 'kesalahan umum dan solusi' },
  { label: 'keamanan pengolahan, tekstur, dan porsi sesuai usia', suffix: 'panduan porsi dan tekstur aman' },
  { label: 'jadwal makan dan variasi penyajian anti bosan', suffix: 'jadwal dan variasi penyajian' },
];

export function analyzeKeywordCannibalizationRisk(params: {
  title: string;
  focusKeyword?: string;
  slug?: string;
  existingCatalog: ExistingArticleSummary[];
  excludePageId?: string;
}): KeywordCannibalizationAnalysis {
  const { title, focusKeyword = '', slug = '', existingCatalog, excludePageId } = params;

  const effectiveCatalog = (existingCatalog || []).filter((item) => {
    if (excludePageId && item.id === excludePageId) return false;
    const ed = (item.editorialStatus || '').trim().toLowerCase();
    if (ed === 'archived / rejected') return false;
    return Boolean(item.slug && item.title);
  });

  const cleanSlug = (slug || '').trim().toLowerCase();
  const currentTitleTokens = normalizeAllTitleTokens(`${title} ${focusKeyword}`);
  const currentSubstantiveTokens = normalizeSubstantiveTokens(`${title} ${focusKeyword}`);
  const currentFkTokens = normalizeSubstantiveTokens(focusKeyword);

  const matches: KeywordCannibalizationMatch[] = [];

  for (const existing of effectiveCatalog) {
    const slugCollision = Boolean(cleanSlug && existing.slug.trim().toLowerCase() === cleanSlug);
    const existingTitleTokens = normalizeAllTitleTokens(
      `${existing.title} ${existing.focusKeyword || ''}`
    );
    const existingSubstantive = normalizeSubstantiveTokens(
      `${existing.title} ${existing.focusKeyword || ''}`
    );
    const existingFkTokens = normalizeSubstantiveTokens(existing.focusKeyword || existing.title);

    const jaccardAll = jaccardSimilaritySets(currentTitleTokens, existingTitleTokens);
    const jaccardSub = jaccardSimilaritySets(currentSubstantiveTokens, existingSubstantive);
    const maxJaccard = Math.max(jaccardAll, jaccardSub);
    const fkOverlap =
      currentFkTokens.size > 0 && existingFkTokens.size > 0
        ? jaccardSimilaritySets(currentFkTokens, existingFkTokens)
        : 0;

    if (slugCollision || maxJaccard >= 0.4 || fkOverlap >= 0.6) {
      matches.push({
        id: existing.id,
        title: existing.title,
        slug: existing.slug,
        url: `/artikel/${existing.slug}`,
        focusKeyword: existing.focusKeyword,
        inferredAngle: inferArticleAngle(existing.title, existing.focusKeyword),
        jaccardSimilarity: Number(maxJaccard.toFixed(2)),
        focusKeywordOverlap: Number(fkOverlap.toFixed(2)),
        slugCollision,
      });
    }
  }

  matches.sort((a, b) => {
    if (a.slugCollision !== b.slugCollision) return a.slugCollision ? -1 : 1;
    return b.jaccardSimilarity + b.focusKeywordOverlap - (a.jaccardSimilarity + a.focusKeywordOverlap);
  });

  if (matches.length === 0) {
    return {
      hasConflict: false,
      severity: 'none',
      matches: [],
      recommendedAngles: [],
      directiveText: '',
    };
  }

  const primary = matches[0];
  const isHigh =
    primary.slugCollision ||
    primary.jaccardSimilarity >= 0.58 ||
    primary.focusKeywordOverlap >= 0.85;
  const severity: 'moderate' | 'high' = isHigh ? 'high' : 'moderate';

  const recommendedOptions = COMPLEMENTARY_ANGLE_OPTIONS.filter(
    (opt) => !primary.inferredAngle.includes(opt.label.split(' ')[0])
  ).slice(0, 3);
  const recommendedAngles = recommendedOptions.map((o) => o.label);

  const baseKw = (focusKeyword || title).trim().toLowerCase().slice(0, 48).trim();
  const suggestedSuffix = recommendedOptions[0]?.suffix || 'panduan praktis rumah';
  const suggestedFocusKeyword = baseKw
    ? `${baseKw} ${suggestedSuffix}`.replace(/\s+/g, ' ').trim().slice(0, 72)
    : undefined;

  const directiveLines = [
    `PERINGATAN KEYWORD CANNIBALIZATION (${severity.toUpperCase()}):`,
    `- Artikel eksisting terdeteksi sangat mirip: "${primary.title}" (URL: ${primary.url}, Focus Keyword: "${primary.focusKeyword || '-'}", Sudut bahasan eksisting: ${primary.inferredAngle}, kemiripan ${Math.round(primary.jaccardSimilarity * 100)}%).`,
    `- WAJIB diferensiasikan agar tidak saling bersaing di hasil pencarian Google:`,
    `  1. Ubah judul, URL slug (unik & deskriptif), focusKeyword, serta heading H2 agar menyasar search intent yang BERBEDA namun tetap menjaga kontribusi inti dan maksud penulis asli.`,
    `  2. Pilih sudut pandang pelengkap seperti: ${recommendedAngles.join('; ')}.`,
    `  3. Sertakan tautan internal kontekstual ke <a href="${primary.url}">${primary.title}</a> agar pembaca dapat menavigasi kedua panduan dengan jelas.`,
  ];

  return {
    hasConflict: true,
    severity,
    primaryMatch: primary,
    matches: matches.slice(0, 3),
    recommendedAngles,
    suggestedFocusKeyword,
    directiveText: directiveLines.join('\n'),
  };
}

export interface CatalogTerminologyAuditResult {
  passed: boolean;
  issues: string[];
  correctionHints: string[];
}

const NON_EXISTENT_PRODUCT_PATTERNS: Array<{ pattern: RegExp; hint: string }> = [
  {
    pattern: /\babon\s+(?:bayi\s+)?(?:daging\s+)?sapi\s+sobatbunda\b/i,
    hint: 'SobatBunda TIDAK memiliki Abon Sapi; untuk varian Abon Bayi (6M+) hanya tersedia "Abon Bayi Ayam Kampung" dan "Abon Bayi Ikan Lele", sedangkan daging sapi tersedia pada "Kremesan Bayi Daging Sapi (8M+)".',
  },
  {
    pattern: /\babon\s+(?:bayi\s+)?(?:ikan\s+)?(?:salmon|tuna|hati\s+ayam|ati\s+ayam)\s+sobatbunda\b/i,
    hint: 'Gunakan hanya 2 varian resmi Abon Bayi SobatBunda (6M+): "Abon Bayi Ayam Kampung" dan "Abon Bayi Ikan Lele".',
  },
  {
    pattern: /\bkremesan\s+(?:bayi\s+)?(?:salmon|tuna|udang|keju|sosis)\s+sobatbunda\b/i,
    hint: 'Gunakan hanya varian resmi Kremesan Bayi SobatBunda (8M+): Ikan Kembung, Hati Ayam, Daging Sapi, Otak Sapi, Bebek, Teri Nasi, Ikan Tenggiri, Ayam Kampung, Ikan Gabus, atau Ikan Lele.',
  },
];

export function auditCatalogProductTerminology(text: string): CatalogTerminologyAuditResult {
  const issues: string[] = [];
  const correctionHints: string[] = [];
  const plain = (text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  for (const rule of NON_EXISTENT_PRODUCT_PATTERNS) {
    if (rule.pattern.test(plain)) {
      issues.push(`Penyebutan nama produk SobatBunda tidak sesuai katalog resmi (${rule.hint})`);
      correctionHints.push(rule.hint);
    }
  }

  // Detect recommending Kremesan (8M+) for 6-7 month babies without noting age 8M+ restriction
  const sentences = plain.split(/[.!?]+/);
  for (const s of sentences) {
    const lowerS = s.toLowerCase();
    if (!/\bkremesan\b/.test(lowerS)) continue;
    const mentions67 = /\b(6\s*bulan|7\s*bulan|awal\s*mpasi\s*6|usia\s*6-7)\b/.test(lowerS);
    if (!mentions67) continue;

    const properlyClarifiesAge =
      /\b(mulai\s*(usia\s*)?(8|9)\s*bulan|8m\+|khusus\s*8\s*bulan|belum\s*cocok|tidak\s*disarankan|hindari\s*kremesan|gunakan\s+abon\s+bayi)\b/.test(
        lowerS
      );
    if (!properlyClarifiesAge) {
      const msg =
        'Produk Kremesan Bayi SobatBunda ditujukan mulai usia 8 bulan+ (8M+), bukan untuk bayi 6-7 bulan. Untuk usia 6 bulan+, arahkan ke Abon Bayi Ayam Kampung atau Abon Bayi Ikan Lele (6M+).';
      issues.push(msg);
      correctionHints.push(msg);
      break;
    }
  }

  return {
    passed: issues.length === 0,
    issues: Array.from(new Set(issues)),
    correctionHints: Array.from(new Set(correctionHints)),
  };
}

export function formatOfficialCatalogGuideForPrompt(): string {
  const abons = PRODUCTS_CATALOG_META.filter((p) => p.category === 'abon')
    .map((p) => `${p.name} (${p.ageRange}) [/product/${p.slug}]`)
    .join('; ');
  const kremesans = PRODUCTS_CATALOG_META.filter((p) => p.category === 'kremesan')
    .map((p) => `${p.name} (${p.ageRange}) [/product/${p.slug}]`)
    .join('; ');
  return `KATALOG RESMI PRODUK SOBATBUNDA (WAJIB AKURAT NAMA & USIA):\n- Kategori Abon Bayi (mulai 6 bulan+ / 6M+): ${abons}\n- Kategori Kremesan Bayi (mulai 8 bulan+ / 8M+): ${kremesans}`;
}

