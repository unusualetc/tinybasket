import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contentProvider, type Article } from '../src/lib/notion.ts';
import {
  enrichArticlesWithScheduleDates,
  getLocalPublishedArticles,
} from '../server/editorial/persistenceStore.ts';
import type { SEOData } from '../src/lib/sitemapCore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const ssrDir = path.join(rootDir, '.ssr-temp');
const ssrRuntimeDir = path.join(rootDir, 'build', 'ssr');

function escapeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/-->/g, '--\\>')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function upsertTag(
  html: string,
  pattern: RegExp,
  replacement: string
): string {
  if (pattern.test(html)) {
    return html.replace(pattern, () => replacement);
  }
  return html.replace('</head>', () => `    ${replacement}\n  </head>`);
}

function injectHeadAndApp(
  templateHtml: string,
  appHtml: string,
  seo: SEOData,
  hydrationPayload?: {
    articles: Article[];
    generatedAtMs: number;
    latestEditionDate: string;
    isFallbackOnly: boolean;
  }
): string {
  let out = templateHtml;

  out = out.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>${escapeHtmlText(seo.title)}</title>`
  );

  out = upsertTag(
    out,
    /<meta\s+name="description"[\s\S]*?\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+name="robots"[\s\S]*?\/?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`
  );
  out = upsertTag(
    out,
    /<link\s+rel="canonical"[\s\S]*?\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+property="og:title"[\s\S]*?\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+property="og:description"[\s\S]*?\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+property="og:type"[\s\S]*?\/?>/i,
    `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+property="og:url"[\s\S]*?\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+property="og:image"[\s\S]*?\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(seo.ogImage)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+name="twitter:title"[\s\S]*?\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+name="twitter:description"[\s\S]*?\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = upsertTag(
    out,
    /<meta\s+name="twitter:image"[\s\S]*?\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(seo.ogImage)}" />`
  );

  const verificationToken = (
    process.env.GOOGLE_SITE_VERIFICATION ||
    process.env.VITE_GOOGLE_SITE_VERIFICATION ||
    ''
  ).trim();
  if (verificationToken && !out.includes('name="google-site-verification"')) {
    out = out.replace(
      '</head>',
      () => `    <meta name="google-site-verification" content="${escapeHtmlAttr(verificationToken)}" />\n  </head>`
    );
  }

  const safeJsonLd = JSON.stringify(seo.jsonLd)
    .replace(/</g, '\\u003c')
    .replace(/-->/g, '--\\>');

  const ldTag = `<script id="sobatbunda-jsonld" type="application/ld+json">${safeJsonLd}</script>`;
  if (/<script[^>]*id="sobatbunda-jsonld"[^>]*>[\s\S]*?<\/script>/i.test(out)) {
    out = out.replace(
      /<script[^>]*id="sobatbunda-jsonld"[^>]*>[\s\S]*?<\/script>/i,
      () => ldTag
    );
  } else {
    out = out.replace('</head>', () => `    ${ldTag}\n  </head>`);
  }

  if (hydrationPayload && hydrationPayload.articles.length > 0 && !hydrationPayload.isFallbackOnly) {
    const hydrationScript = `<script>window.__SOBATBUNDA_SSR_ARTICLES__=${escapeJsonForScript(
      hydrationPayload.articles
    )};window.__SOBATBUNDA_SSR_META__=${escapeJsonForScript({
      generatedAtMs: hydrationPayload.generatedAtMs,
      latestEditionDate: hydrationPayload.latestEditionDate,
      isFallbackOnly: hydrationPayload.isFallbackOnly,
      cacheSource: 'prerender',
    })};</script>`;
    out = out.replace('</head>', () => `    ${hydrationScript}\n  </head>`);
  }

  out = out.replace(
    '<div id="root"></div>',
    () => `<div id="root">${appHtml}</div>`
  );

  return out;
}

async function writeRouteHtml(route: string, html: string) {
  if (route === '/') {
    await fs.writeFile(path.join(distDir, 'index.html'), html, 'utf-8');
    return;
  }

  if (route === '/404') {
    await fs.writeFile(path.join(distDir, '404.html'), html, 'utf-8');
    return;
  }

  const cleanRel = route.replace(/^\/+/, '').replace(/\/+$/, '');
  const htmlFilePath = path.join(distDir, `${cleanRel}.html`);
  const indexFilePath = path.join(distDir, cleanRel, 'index.html');

  await fs.mkdir(path.dirname(htmlFilePath), { recursive: true });
  await fs.writeFile(htmlFilePath, html, 'utf-8');

  await fs.mkdir(path.dirname(indexFilePath), { recursive: true });
  await fs.writeFile(indexFilePath, html, 'utf-8');
}

async function runPrerender() {
  try {
    const templateHtml = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');
    const [cmsArticles, localArticles] = await Promise.all([
      contentProvider.getArticles(),
      getLocalPublishedArticles(),
    ]);
    const mergedMap = new Map<string, Article>();
    for (const art of [...localArticles, ...cmsArticles]) {
      if (art.slug && !mergedMap.has(art.slug)) {
        mergedMap.set(art.slug, art);
      }
    }
    const articles = await enrichArticlesWithScheduleDates(
      Array.from(mergedMap.values())
    );
    const hasReliableArticles = articles.some((a) => a.source !== 'fallback');

    await fs.mkdir(ssrRuntimeDir, { recursive: true });
    await fs.writeFile(path.join(ssrRuntimeDir, 'app-shell.html'), templateHtml, 'utf-8');
    await fs.copyFile(
      path.join(ssrDir, 'entry-server.js'),
      path.join(ssrRuntimeDir, 'entry-server.mjs')
    );

    const ssrEntryUrl = pathToFileURL(path.join(ssrDir, 'entry-server.js')).href;
    const {
      render,
      productsData,
      STATIC_INDEXABLE_ROUTES,
      buildSitemapXml,
      collectSitemapEntries,
      getSectionAssetManifest,
    } = (await import(ssrEntryUrl)) as {
      render: (
        url: string,
        initialArticles?: typeof articles,
        initialArticlesMeta?: {
          generatedAtMs?: number;
          latestEditionDate?: string;
          isFallbackOnly?: boolean;
          cacheSource?: string;
        }
      ) => { html: string; seo: SEOData };
      productsData: Array<{ slug: string; available: boolean }>;
      STATIC_INDEXABLE_ROUTES: Array<{ path: string }>;
      buildSitemapXml: (arts: typeof articles, prods: typeof productsData) => string;
      collectSitemapEntries: (arts: typeof articles, prods: typeof productsData) => Array<{ loc: string }>;
      getSectionAssetManifest: () => Record<string, string>;
    };

    const assetManifest = getSectionAssetManifest();
    await fs.writeFile(
      path.join(distDir, 'asset-manifest.json'),
      JSON.stringify(assetManifest, null, 2),
      'utf-8'
    );

    const routesToRender = Array.from(
      new Set<string>([
        ...STATIC_INDEXABLE_ROUTES.map((r) => r.path),
        ...productsData.filter((p) => p.available).map((p) => `/product/${p.slug}`),
        ...articles.filter((a) => Boolean(a.slug)).map((a) => `/artikel/${a.slug}`),
        '/tentang-kami',
        '/standar-kualitas',
        '/portfolio',
        '/404',
      ])
    );

    const generatedAtMs = Date.now();
    const hydrationPayload = hasReliableArticles
      ? {
          articles,
          generatedAtMs,
          latestEditionDate: articles[0]?.scheduledDate || articles[0]?.publishedDate || '',
          isFallbackOnly: false,
        }
      : undefined;

    const prerenderMeta = hasReliableArticles
      ? {
          generatedAtMs,
          latestEditionDate: articles[0]?.scheduledDate || articles[0]?.publishedDate || '',
          isFallbackOnly: false,
          cacheSource: 'prerender',
        }
      : undefined;

    for (const route of routesToRender) {
      const { html: appHtml, seo } = render(route, articles, prerenderMeta);
      const fullHtml = injectHeadAndApp(templateHtml, appHtml, seo, hydrationPayload);
      await writeRouteHtml(route, fullHtml);
    }

    await fs
      .copyFile(path.join(distDir, '404.html'), path.join(ssrRuntimeDir, '404.html'))
      .catch(() => undefined);

    const sitemapXml = buildSitemapXml(articles, productsData);
    const sitemapEntries = collectSitemapEntries(articles, productsData);
    const isVercelBuild = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);

    await fs.writeFile(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');
    if (isVercelBuild) {
      // Remove static overrides so Vercel rewrites route /, /artikel, /artikel/:slug, and /sitemap.xml dynamically to fresh CMS SSR
      await Promise.all([
        fs.rm(path.join(distDir, 'sitemap.xml'), { force: true }),
        fs.rm(path.join(distDir, 'index.html'), { force: true }),
        fs.rm(path.join(distDir, 'artikel.html'), { force: true }),
        fs.rm(path.join(distDir, 'artikel'), { recursive: true, force: true }),
      ]);
    } else {
      await fs.writeFile(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
    }

    console.log(
      `[Prerender] Selesai merender ${routesToRender.length} rute HTML dan membuat sitemap.xml (${sitemapEntries.length} URL kanonikal${isVercelBuild ? ', dynamic CMS SSR & /api/sitemap aktif di Vercel' : ''}).`
    );
  } finally {
    await fs.rm(ssrDir, { recursive: true, force: true });
  }
}

runPrerender().catch((err) => {
  console.error('[Prerender] Gagal menjalankan pre-rendering:', err);
  process.exit(1);
});
