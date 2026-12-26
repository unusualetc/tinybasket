import type { Article } from './articlesData.ts';
import { sortArticlesDescending, toDateOnlyWIB } from './articleSort.ts';

export const PRODUCTION_BASE_URL = 'https://sobatbunda.vercel.app';

export function getSitemapBaseUrl(): string {
  const envUrl =
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_PUBLIC_SITE_URL) ||
    (typeof process !== 'undefined' && process.env?.PUBLIC_SITE_URL) ||
    '';
  return (envUrl || PRODUCTION_BASE_URL).replace(/\/$/, '');
}

export function buildSitemapCanonicalUrl(pathname: string): string {
  const base = getSitemapBaseUrl();
  if (!pathname || pathname === '/') return `${base}/`;
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${cleanPath.replace(/\/+$/, '') || '/'}`;
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

export interface BreadcrumbEntry {
  name: string;
  href: string;
}

export interface SEOData {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  ogImageAlt?: string;
  ogType: 'website' | 'article' | 'product';
  robots: string;
  isNotFound: boolean;
  breadcrumbs: BreadcrumbEntry[];
  jsonLd: Record<string, unknown> | Record<string, unknown>[];
}

export const STATIC_INDEXABLE_ROUTES: Array<{
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/shop', changefreq: 'weekly', priority: '0.9' },
  { path: '/shop/kremesan', changefreq: 'weekly', priority: '0.8' },
  { path: '/shop/abon', changefreq: 'weekly', priority: '0.8' },
  { path: '/shop/paket', changefreq: 'weekly', priority: '0.8' },
  { path: '/shop/best-seller', changefreq: 'weekly', priority: '0.8' },
  { path: '/bandingkan', changefreq: 'weekly', priority: '0.8' },
  { path: '/artikel', changefreq: 'weekly', priority: '0.8' },
  { path: '/filosofi', changefreq: 'monthly', priority: '0.7' },
  { path: '/yang-kami-lakukan', changefreq: 'monthly', priority: '0.7' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/kontak', changefreq: 'monthly', priority: '0.6' },
  { path: '/kebijakan-privasi', changefreq: 'monthly', priority: '0.4' },
  { path: '/syarat-ketentuan', changefreq: 'monthly', priority: '0.4' },
];

export const PRODUCT_INDEXABLE_SLUGS: string[] = [
  'kremesan-ikan-kembung',
  'kremesan-hati-ayam',
  'kremesan-daging-sapi',
  'kremesan-otak-sapi',
  'kremesan-bebek',
  'kremesan-teri-nasi',
  'kremesan-ikan-tenggiri',
  'kremesan-ayam-kampung',
  'kremesan-ikan-gabus',
  'kremesan-ikan-lele',
  'abon-ayam',
  'abon-ikan-lele',
];

const VALID_SHOP_CATEGORIES = new Set([
  'semua',
  'kremesan',
  'abon',
  'paket',
  'best-seller',
]);

const KNOWN_STATIC_PATHS = new Set([
  '/',
  '/shop',
  '/bandingkan',
  '/artikel',
  '/filosofi',
  '/tentang-kami',
  '/yang-kami-lakukan',
  '/standar-kualitas',
  '/faq',
  '/kontak',
  '/kebijakan-privasi',
  '/syarat-ketentuan',
  '/portfolio',
  '/admin/live-sessions',
]);

export function isKnownNotFoundRoute(
  pathname: string,
  articles: Article[] = [],
  productSlugs: string[] = PRODUCT_INDEXABLE_SLUGS
): boolean {
  const cleanPathname = pathname.replace(/\/+$/, '') || '/';
  if (KNOWN_STATIC_PATHS.has(cleanPathname)) return false;

  if (cleanPathname.startsWith('/shop/')) {
    const catSegment = cleanPathname.replace('/shop/', '');
    return !VALID_SHOP_CATEGORIES.has(catSegment);
  }

  if (cleanPathname.startsWith('/product/')) {
    const slug = cleanPathname.replace('/product/', '');
    return !productSlugs.includes(slug);
  }

  if (cleanPathname.startsWith('/artikel/')) {
    const slug = cleanPathname.replace('/artikel/', '');
    return !articles.some((a) => a.slug === slug);
  }

  return true;
}

export function collectSitemapEntriesFromSlugs(
  articles: Article[],
  productSlugs: string[] = PRODUCT_INDEXABLE_SLUGS
): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  const defaultDate = '2026-10-15';

  for (const r of STATIC_INDEXABLE_ROUTES) {
    entries.push({
      loc: buildSitemapCanonicalUrl(r.path),
      lastmod: defaultDate,
      changefreq: r.changefreq,
      priority: r.priority,
    });
  }

  for (const slug of productSlugs) {
    entries.push({
      loc: buildSitemapCanonicalUrl(`/product/${slug}`),
      lastmod: defaultDate,
      changefreq: 'weekly',
      priority: '0.9',
    });
  }

  const sortedArticles = sortArticlesDescending(articles);
  for (const art of sortedArticles) {
    if (art.slug) {
      const lastmodWib =
        toDateOnlyWIB(art.updatedDate) ||
        toDateOnlyWIB(art.publishedDate) ||
        defaultDate;
      entries.push({
        loc: buildSitemapCanonicalUrl(`/artikel/${art.slug}`),
        lastmod: lastmodWib,
        changefreq: 'monthly',
        priority: '0.8',
      });
    }
  }

  return entries;
}

export function buildSitemapXmlFromSlugs(
  articles: Article[],
  productSlugs: string[] = PRODUCT_INDEXABLE_SLUGS
): string {
  const entries = collectSitemapEntriesFromSlugs(articles, productSlugs);
  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
${entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n` : ''}    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
}
