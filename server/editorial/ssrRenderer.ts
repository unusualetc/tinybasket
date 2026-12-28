import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Article } from '../../src/lib/articlesData.ts';
import {
  formatDateJakartaID,
  getArticleEditionDate,
  sortArticlesDescending,
  toDateOnlyWIB,
} from '../../src/lib/articleSort.ts';
import { BLOG_ARTICLES_PER_PAGE } from '../../src/lib/articlePagination.ts';
import {
  PRODUCTION_BASE_URL,
  buildSitemapCanonicalUrl,
  type SEOData,
} from '../../src/lib/sitemapCore.ts';
import {
  resolveArticleCoverImage,
  rewriteArticleHtmlImages,
} from '../../src/data/articleStockImages.ts';
import { resolveArticleImageTitle } from '../../src/lib/articleImageMeta.ts';
import type { PublishedArticlesSnapshot } from './persistenceStore.ts';

interface SsrArticlesMeta {
  generatedAtMs?: number;
  latestEditionDate?: string;
  isFallbackOnly?: boolean;
  cacheSource?: string;
}

interface SsrEntryModule {
  render: (
    url: string,
    initialArticles?: Article[],
    initialArticlesMeta?: SsrArticlesMeta
  ) => { html: string; seo: SEOData };
}

let cachedSsrModule: SsrEntryModule | null | undefined;
let cachedAppShellTemplate: string | null = null;

function escapeHtmlText(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(str: string): string {
  return escapeHtmlText(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escapeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/-->/g, '--\\>')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function upsertHeadTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, () => replacement);
  }
  return html.replace('</head>', () => `    ${replacement}\n  </head>`);
}

async function readAppShellTemplate(): Promise<string | null> {
  if (cachedAppShellTemplate) {
    return cachedAppShellTemplate;
  }
  const candidates = [
    path.join(process.cwd(), 'build', 'ssr', 'app-shell.html'),
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html'),
  ];
  for (const candidate of candidates) {
    try {
      const content = await fs.readFile(candidate, 'utf-8');
      if (content.includes('</head>') && content.includes('<div id="root">')) {
        if (candidate.endsWith('app-shell.html')) {
          cachedAppShellTemplate = content;
        }
        return content;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

async function loadSsrEntryModule(): Promise<SsrEntryModule | null> {
  if (cachedSsrModule !== undefined) {
    return cachedSsrModule;
  }
  const candidates = [
    path.join(process.cwd(), 'build', 'ssr', 'entry-server.mjs'),
    path.join(process.cwd(), '.ssr-temp', 'entry-server.js'),
  ];
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      const mod = (await import(pathToFileURL(candidate).href)) as SsrEntryModule;
      if (typeof mod?.render === 'function') {
        cachedSsrModule = mod;
        return mod;
      }
    } catch {
      // try next candidate
    }
  }
  cachedSsrModule = null;
  return null;
}

export async function read404Html(): Promise<string> {
  const candidates = [
    path.join(process.cwd(), 'dist', '404.html'),
    path.join(process.cwd(), 'build', 'ssr', '404.html'),
  ];
  for (const candidate of candidates) {
    try {
      return await fs.readFile(candidate, 'utf-8');
    } catch {
      // try next
    }
  }
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Halaman Tidak Ditemukan (404) — SobatBunda</title><meta name="robots" content="noindex, follow"></head><body><h1>Artikel Tidak Ditemukan</h1><p><a href="/artikel">Kembali ke Blog SobatBunda</a></p></body></html>`;
}

function injectHeadMetadata(html: string, seo: SEOData): string {
  let out = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>${escapeHtmlText(seo.title)}</title>`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="description"[\s\S]*?\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="robots"[\s\S]*?\/?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`
  );
  out = upsertHeadTag(
    out,
    /<link\s+rel="canonical"[\s\S]*?\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:title"[\s\S]*?\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:description"[\s\S]*?\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:type"[\s\S]*?\/?>/i,
    `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:url"[\s\S]*?\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:image"[\s\S]*?\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(seo.ogImage)}" />`
  );
  if (seo.ogImageAlt) {
    out = upsertHeadTag(
      out,
      /<meta\s+property="og:image:alt"[\s\S]*?\/?>/i,
      `<meta property="og:image:alt" content="${escapeHtmlAttr(seo.ogImageAlt)}" />`
    );
  }
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:title"[\s\S]*?\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:description"[\s\S]*?\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:image"[\s\S]*?\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(seo.ogImage)}" />`
  );
  if (seo.ogImageAlt) {
    out = upsertHeadTag(
      out,
      /<meta\s+name="twitter:image:alt"[\s\S]*?\/?>/i,
      `<meta name="twitter:image:alt" content="${escapeHtmlAttr(seo.ogImageAlt)}" />`
    );
  }

  const safeJsonLd = escapeJsonForScript(seo.jsonLd);
  const ldTag = `<script id="sobatbunda-jsonld" type="application/ld+json">${safeJsonLd}</script>`;
  if (/<script[^>]*id="sobatbunda-jsonld"[^>]*>[\s\S]*?<\/script>/i.test(out)) {
    out = out.replace(
      /<script[^>]*id="sobatbunda-jsonld"[^>]*>[\s\S]*?<\/script>/i,
      () => ldTag
    );
  } else {
    out = out.replace('</head>', () => `    ${ldTag}\n  </head>`);
  }

  return out;
}

function buildFallbackSeoAndBody(
  routeUrl: string,
  articles: Article[]
): { seo: SEOData; bodyHtml: string } | null {
  const [pathAndQuery = '/'] = routeUrl.split('#');
  const [rawPath = '/', rawSearch = ''] = pathAndQuery.split('?');
  const cleanPathname = rawPath.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(rawSearch);
  const sorted = sortArticlesDescending(articles);

  if (cleanPathname.startsWith('/artikel/')) {
    const slug = cleanPathname.replace('/artikel/', '');
    const article = sorted.find((a) => a.slug === slug);
    if (!article) return null;

    const canonicalUrl = buildSitemapCanonicalUrl(`/artikel/${article.slug}`);
    const coverUrl = resolveArticleCoverImage(article.coverImage, article.category, article.slug);
    const editionDate = getArticleEditionDate(article);
    const hasSeparateEdition = Boolean(
      article.scheduledDate &&
        toDateOnlyWIB(article.scheduledDate) !== toDateOnlyWIB(article.publishedDate)
    );
    const dateMetaHtml = hasSeparateEdition
      ? `Edisi ${escapeHtmlText(formatDateJakartaID(editionDate))} · Diterbitkan <time datetime="${escapeHtmlAttr(article.publishedDate)}">${escapeHtmlText(formatDateJakartaID(article.publishedDate))}</time>`
      : `<time datetime="${escapeHtmlAttr(article.publishedDate)}">${escapeHtmlText(formatDateJakartaID(article.publishedDate))}</time>`;

    const heroImageTitle = resolveArticleImageTitle({
      imageTitle: article.coverImageTitle,
      articleTitle: article.title,
      slug: article.slug,
    });

    return {
      seo: {
        title: article.seoTitle || `${article.title} — SobatBunda`,
        description: article.seoDescription || article.excerpt,
        canonicalUrl,
        ogImage: coverUrl,
        ogImageAlt: article.coverImageAlt || article.title,
        ogType: 'article',
        robots: 'index, follow',
        isNotFound: false,
        breadcrumbs: [
          { name: 'Beranda', href: '/' },
          { name: 'Blog MPASI', href: '/artikel' },
          { name: article.title, href: `/artikel/${article.slug}` },
        ],
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: article.seoTitle || article.title,
            description: article.seoDescription || article.excerpt,
            image: [{ '@type': 'ImageObject', url: coverUrl, caption: article.coverImageAlt || article.title }],
            datePublished: article.publishedDate,
            dateModified: article.updatedDate || article.publishedDate,
            inLanguage: 'id-ID',
            mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
          },
        ],
      },
      bodyHtml: `<main class="max-w-[1100px] mx-auto px-4 py-10"><nav aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="/artikel">Blog</a> / <span>${escapeHtmlText(article.title)}</span></nav><article><header><p>${escapeHtmlText(article.category)} · Oleh ${escapeHtmlText(article.author)} · ${dateMetaHtml}</p><h1>${escapeHtmlText(article.title)}</h1><p>${escapeHtmlText(article.excerpt)}</p></header><img src="${escapeHtmlAttr(coverUrl)}" alt="${escapeHtmlAttr(article.coverImageAlt || article.title)}" title="${escapeHtmlAttr(heroImageTitle)}" />${article.highlightedTip ? `<aside><p>${escapeHtmlText(article.highlightedTip)}</p></aside>` : ''}<div class="article-editorial-body">${rewriteArticleHtmlImages(article.contentHtml, article.category, article.slug, article.title)}</div></article></main>`,
    };
  }

  const isBlogIndex = cleanPathname === '/artikel';
  const hasCat = Boolean(searchParams.get('kategori'));
  const linksHtml = sorted
    .slice(0, BLOG_ARTICLES_PER_PAGE)
    .map(
      (art) =>
        `<article><h2><a href="/artikel/${escapeHtmlAttr(art.slug)}">${escapeHtmlText(art.title)}</a></h2><p>${escapeHtmlText(art.excerpt)}</p></article>`
    )
    .join('');

  return {
    seo: {
      title: isBlogIndex
        ? 'Blog MPASI: Resep, Tips GTM & Nutrisi Bayi — SobatBunda'
        : 'SobatBunda — Lauk Tabur MPASI Anak & Bayi (6M+ & 8M+)',
      description: isBlogIndex
        ? 'Kumpulan artikel panduan gizi bayi, resep MPASI BB booster, cara mengatasi anak GTM tanpa drama, dan standar dapur higienis dari tim SobatBunda.'
        : 'Teman perjalanan MPASI Bunda: Abon lembut (6M+) & Kremesan renyah lumer (8M+) dari 100% protein hewani asli tanpa MSG sintetis.',
      canonicalUrl: buildSitemapCanonicalUrl(isBlogIndex ? '/artikel' : '/'),
      ogImage: `${PRODUCTION_BASE_URL}/images/hero-banner.jpg`,
      ogType: 'website',
      robots: isBlogIndex && hasCat ? 'noindex, follow' : 'index, follow',
      isNotFound: false,
      breadcrumbs: [],
      jsonLd: [],
    },
    bodyHtml: `<main class="max-w-[1240px] mx-auto px-4 py-10"><h1>${isBlogIndex ? 'cerita, tips, dan teman perjalanan MPASI' : 'cerita dari dapur SobatBunda'}</h1>${linksHtml}</main>`,
  };
}

export async function renderSsrPageHtml(params: {
  routeUrl: string;
  snapshot: PublishedArticlesSnapshot;
}): Promise<{ statusCode: number; html: string; seo?: SEOData }> {
  const { routeUrl, snapshot } = params;
  const templateHtml = await readAppShellTemplate();
  const baseHtml =
    templateHtml ||
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title></title></head><body><div id="root"></div></body></html>`;

  const hydrationMeta = {
    generatedAtMs: snapshot.generatedAtMs,
    latestEditionDate: snapshot.latestEditionDate,
    isFallbackOnly: snapshot.isFallbackOnly,
    cacheSource: snapshot.cacheSource,
    ...(snapshot.isFallbackOnly ? {} : { etag: snapshot.etag }),
  };
  const hydratedDataScript = `<script>window.__SOBATBUNDA_SSR_ARTICLES__=${escapeJsonForScript(
    snapshot.articles
  )};window.__SOBATBUNDA_SSR_META__=${escapeJsonForScript(hydrationMeta)};</script>`;

  const [routePathAndQuery = '/'] = routeUrl.split('#');
  const [rawRoutePath = '/'] = routePathAndQuery.split('?');
  const cleanRoutePath = rawRoutePath.replace(/\/+$/, '') || '/';
  const isBlogSsrRoute =
    cleanRoutePath === '/artikel' || cleanRoutePath.startsWith('/artikel/');
  const applyBlogBodyClass = (docHtml: string): string => {
    if (!isBlogSsrRoute) return docHtml;
    return docHtml.replace(/<body\b([^>]*)>/i, (_match, attrs: string) => {
      if (/\bclass\s*=\s*["'][^"']*blog-native-access/i.test(attrs)) {
        return `<body${attrs}>`;
      }
      if (/\bclass\s*=\s*(["'])([^"']*)\1/i.test(attrs)) {
        const updatedAttrs = attrs.replace(
          /\bclass\s*=\s*(["'])([^"']*)\1/i,
          (_cm, q: string, existing: string) => `class=${q}${existing} blog-native-access${q}`
        );
        return `<body${updatedAttrs}>`;
      }
      return `<body${attrs} class="blog-native-access">`;
    });
  };

  const ssrMod = await loadSsrEntryModule();
  if (ssrMod) {
    const { html: appHtml, seo } = ssrMod.render(routeUrl, snapshot.articles, hydrationMeta);
    if (seo.isNotFound) {
      return {
        statusCode: 404,
        html: await read404Html(),
        seo,
      };
    }

    let html = injectHeadMetadata(baseHtml, seo);
    html = applyBlogBodyClass(html);
    html = html.replace('</head>', () => `    ${hydratedDataScript}\n  </head>`);
    html = html.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
    return { statusCode: 200, html, seo };
  }

  // Fallback semantic SSR (used only if prebuilt SSR module isn't present)
  const fallback = buildFallbackSeoAndBody(routeUrl, snapshot.articles);
  if (!fallback) {
    return {
      statusCode: 404,
      html: await read404Html(),
    };
  }

  let html = injectHeadMetadata(baseHtml, fallback.seo);
  html = applyBlogBodyClass(html);
  html = html.replace('</head>', () => `    ${hydratedDataScript}\n  </head>`);
  html = html.replace(
    '<div id="root"></div>',
    () => `<div id="root" data-ssr-dynamic="true">${fallback.bodyHtml}</div>`
  );
  return { statusCode: 200, html, seo: fallback.seo };
}
