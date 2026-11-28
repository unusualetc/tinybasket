import fs from 'node:fs/promises';
import path from 'node:path';
import { contentProvider, type Article } from '../src/lib/notion.ts';
import { formatDateJakartaID, sortArticlesDescending } from '../src/lib/articleSort.ts';
import { PRODUCTION_BASE_URL, buildSitemapCanonicalUrl } from '../src/lib/sitemapCore.ts';
import { getLocalPublishedArticles } from '../server/editorial/persistenceStore.ts';

function escapeHtmlText(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(str: string): string {
  return escapeHtmlText(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function upsertHeadTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

let cachedAssetManifest: Record<string, string> | null = null;

async function loadAssetManifest(): Promise<Record<string, string>> {
  if (cachedAssetManifest) return cachedAssetManifest;
  try {
    const raw = await fs.readFile(path.join(process.cwd(), 'dist', 'asset-manifest.json'), 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, string>;
    cachedAssetManifest = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cachedAssetManifest = {};
  }
  return cachedAssetManifest;
}

function normalizeLocalAssetSrc(coverImage?: string): string {
  if (!coverImage || typeof coverImage !== 'string') return '';
  const trimmed = coverImage.trim();
  if (!trimmed) return '';
  const matched = trimmed.match(
    /^(?:https?:\/\/[^/]+)?\/?(src\/assets\/images\/[^?#]+)(?:[?#].*)?$/i
  );
  if (matched && matched[1]) {
    return `/${matched[1]}`;
  }
  return trimmed;
}

function resolveAbsoluteCoverUrl(
  coverImage: string | undefined,
  assetManifest: Record<string, string>
): string {
  const fallbackAsset =
    assetManifest['/src/assets/images/paket-bundling-kremesan-abon.jpg'] ||
    '/images/brand/favicon.svg';
  const normalized = normalizeLocalAssetSrc(coverImage);
  if (!normalized) return `${PRODUCTION_BASE_URL}${fallbackAsset}`;

  if (normalized.startsWith('/src/assets/images/')) {
    const mapped = assetManifest[normalized] || fallbackAsset;
    return `${PRODUCTION_BASE_URL}${mapped.startsWith('/') ? mapped : `/${mapped}`}`;
  }

  if (/^https?:\/\//i.test(normalized)) return normalized;
  const clean = normalized.startsWith('/') ? normalized : `/${normalized}`;
  return `${PRODUCTION_BASE_URL}${clean}`;
}

function rewriteSsrHtmlImages(
  html: string,
  assetManifest: Record<string, string>
): string {
  if (!html) return html;
  return html.replace(
    /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'][^>]*>)/gi,
    (_full, prefix: string, rawSrc: string, suffix: string) => {
      const normalized = normalizeLocalAssetSrc(rawSrc);
      if (normalized.startsWith('/src/assets/images/')) {
        const mapped = assetManifest[normalized];
        if (mapped) return `${prefix}${mapped}${suffix}`;
      }
      return `${prefix}${normalized || rawSrc}${suffix}`;
    }
  );
}

function buildBlogPostingJsonLd(
  article: Article,
  assetManifest: Record<string, string>
) {
  const articleUrl = buildSitemapCanonicalUrl(`/artikel/${article.slug}`);
  const coverUrl = resolveAbsoluteCoverUrl(article.coverImage, assetManifest);
  const keywords = Array.from(
    new Set(
      [
        article.focusKeyword,
        ...(article.secondaryKeywords || []),
        ...(article.tags || []),
        article.category,
      ].filter((k): k is string => Boolean(k && k.trim()))
    )
  ).join(', ');

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${PRODUCTION_BASE_URL}/#organization`,
      name: 'SobatBunda',
      url: PRODUCTION_BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${PRODUCTION_BASE_URL}/images/brand/favicon.svg`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${PRODUCTION_BASE_URL}/#website`,
      name: 'SobatBunda',
      url: `${PRODUCTION_BASE_URL}/`,
      inLanguage: 'id-ID',
      publisher: { '@id': `${PRODUCTION_BASE_URL}/#organization` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${PRODUCTION_BASE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog MPASI', item: `${PRODUCTION_BASE_URL}/artikel` },
        { '@type': 'ListItem', position: 3, name: article.title, item: articleUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: article.seoTitle || article.title,
      description: article.seoDescription || article.excerpt,
      image: [
        {
          '@type': 'ImageObject',
          url: coverUrl,
          caption: article.coverImageAlt || article.title,
        },
      ],
      datePublished: article.publishedDate,
      dateModified: article.updatedDate || article.publishedDate,
      inLanguage: 'id-ID',
      articleSection: article.category,
      keywords,
      ...(article.wordCount ? { wordCount: article.wordCount } : {}),
      author: {
        '@type': 'Organization',
        name: article.author || 'Tim Dapur SobatBunda',
        url: PRODUCTION_BASE_URL,
      },
      publisher: {
        '@type': 'Organization',
        '@id': `${PRODUCTION_BASE_URL}/#organization`,
        name: 'SobatBunda',
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': articleUrl,
      },
    },
  ];
}

async function readDistHtmlTemplate(): Promise<string | null> {
  const candidates = [
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html'),
  ];
  for (const candidate of candidates) {
    try {
      const content = await fs.readFile(candidate, 'utf-8');
      if (content.includes('</head>')) return content;
    } catch {
      // try next
    }
  }
  return null;
}

export default async function handler(req: any, res: any) {
  const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const slug = typeof rawSlug === 'string' ? rawSlug.trim().replace(/^\/+|\/+$/g, '') : '';

  try {
    const [cmsArticles, localArticles] = await Promise.all([
      contentProvider.getArticles(),
      getLocalPublishedArticles(),
    ]);
    const mergedMap = new Map<string, Article>();
    for (const a of [...cmsArticles, ...localArticles]) {
      if (a.slug && !mergedMap.has(a.slug)) {
        mergedMap.set(a.slug, a);
      }
    }
    const allArticles = sortArticlesDescending(Array.from(mergedMap.values()));
    const article = allArticles.find((a) => a.slug === slug);

    if (!article) {
      try {
        const notFoundHtml = await fs.readFile(
          path.join(process.cwd(), 'dist', '404.html'),
          'utf-8'
        );
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        return res.status(404).send(notFoundHtml);
      } catch {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(404).send(
          `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Halaman Tidak Ditemukan (404) — SobatBunda</title><meta name="robots" content="noindex, follow"></head><body><h1>Artikel Tidak Ditemukan</h1><p><a href="/artikel">Kembali ke Blog SobatBunda</a></p></body></html>`
        );
      }
    }

    const [templateHtml, assetManifest] = await Promise.all([
      readDistHtmlTemplate(),
      loadAssetManifest(),
    ]);
    const seoTitle = article.seoTitle || `${article.title} — SobatBunda`;
    const seoDesc = article.seoDescription || article.excerpt;
    const canonicalUrl = buildSitemapCanonicalUrl(`/artikel/${article.slug}`);
    const ogImage = resolveAbsoluteCoverUrl(article.coverImage, assetManifest);
    const jsonLd = JSON.stringify(buildBlogPostingJsonLd(article, assetManifest))
      .replace(/</g, '\\u003c')
      .replace(/-->/g, '--\\>');

    const hydratedDataScript = `<script>window.__SOBATBUNDA_SSR_ARTICLES__=${JSON.stringify(
      allArticles
    )
      .replace(/</g, '\\u003c')
      .replace(/-->/g, '--\\>')};</script>`;

    const semanticBody = `<main class="max-w-[1100px] mx-auto px-4 py-10">
  <nav aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="/artikel">Blog</a> / <span>${escapeHtmlText(article.title)}</span></nav>
  <article>
    <header>
      <p>${escapeHtmlText(article.category)} · Oleh ${escapeHtmlText(article.author)} · <time datetime="${escapeHtmlAttr(article.publishedDate)}">${escapeHtmlText(formatDateJakartaID(article.publishedDate))}</time></p>
      <h1>${escapeHtmlText(article.title)}</h1>
      <p>${escapeHtmlText(article.excerpt)}</p>
    </header>
    <img src="${escapeHtmlAttr(ogImage)}" alt="${escapeHtmlAttr(article.coverImageAlt || article.title)}" />
    ${article.highlightedTip ? `<aside><p>${escapeHtmlText(article.highlightedTip)}</p></aside>` : ''}
    <div>${rewriteSsrHtmlImages(article.contentHtml, assetManifest)}</div>
  </article>
</main>`;

    let html =
      templateHtml ||
      `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title></title></head><body><div id="root"></div></body></html>`;

    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(seoTitle)}</title>`);
    html = upsertHeadTag(
      html,
      /<meta\s+name="description"[\s\S]*?\/?>/i,
      `<meta name="description" content="${escapeHtmlAttr(seoDesc)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+name="robots"[\s\S]*?\/?>/i,
      `<meta name="robots" content="index, follow" />`
    );
    html = upsertHeadTag(
      html,
      /<link\s+rel="canonical"[\s\S]*?\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+property="og:title"[\s\S]*?\/?>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(seoTitle)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+property="og:description"[\s\S]*?\/?>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(seoDesc)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+property="og:type"[\s\S]*?\/?>/i,
      `<meta property="og:type" content="article" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+property="og:url"[\s\S]*?\/?>/i,
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+property="og:image"[\s\S]*?\/?>/i,
      `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+name="twitter:title"[\s\S]*?\/?>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(seoTitle)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+name="twitter:description"[\s\S]*?\/?>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(seoDesc)}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+name="twitter:image"[\s\S]*?\/?>/i,
      `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`
    );

    const ldTag = `<script id="sobatbunda-jsonld" type="application/ld+json">${jsonLd}</script>`;
    if (/<script[^>]*id="sobatbunda-jsonld"[^>]*>[\s\S]*?<\/script>/i.test(html)) {
      html = html.replace(
        /<script[^>]*id="sobatbunda-jsonld"[^>]*>[\s\S]*?<\/script>/i,
        ldTag
      );
    } else {
      html = html.replace('</head>', `    ${ldTag}\n  </head>`);
    }

    html = html.replace('</head>', `    ${hydratedDataScript}\n  </head>`);

    const rootMarker = '<div id="root">';
    const rootStart = html.indexOf(rootMarker);
    if (rootStart !== -1) {
      const scriptIdx = html.indexOf('<script type="module"', rootStart);
      const bodyEndIdx = html.indexOf('</body>', rootStart);
      const boundary =
        scriptIdx !== -1 && (bodyEndIdx === -1 || scriptIdx < bodyEndIdx)
          ? scriptIdx
          : bodyEndIdx;
      const closingDivIdx = boundary !== -1 ? html.lastIndexOf('</div>', boundary) : -1;
      if (closingDivIdx !== -1 && closingDivIdx >= rootStart + rootMarker.length) {
        html =
          html.slice(0, rootStart) +
          `<div id="root" data-ssr-dynamic="true">${semanticBody}</div>` +
          html.slice(closingDivIdx + '</div>'.length);
      } else {
        html = html.replace(
          /<div id="root">[\s\S]*?<\/div>/i,
          `<div id="root" data-ssr-dynamic="true">${semanticBody}</div>`
        );
      }
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(html);
  } catch (err) {
    console.error('[Vercel API] Error in /api/article-page:', err);
    return res.status(500).send('Terjadi kendala memuat artikel.');
  }
}
