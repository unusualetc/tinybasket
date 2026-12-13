import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Article } from '../src/lib/articlesData.ts';
import {
  areArticleListsEquivalent,
  hasReliableInitialArticles,
  isFallbackArticleList,
  shouldAcceptIncomingArticles,
} from '../src/lib/articleFreshness.ts';
import {
  getPublishedArticlesSnapshot,
  invalidatePublishedArticlesCache,
  persistArticleToCMS,
} from '../server/editorial/persistenceStore.ts';
import { renderSsrPageHtml } from '../server/editorial/ssrRenderer.ts';
import articlesHandler from '../api/articles.ts';
import articlePageHandler from '../api/article-page.ts';

const ISOLATED_STORE_DIR = path.join(
  os.tmpdir(),
  `sobatbunda-ssr-test-${process.pid}-${Date.now()}`
);
const ISOLATED_STORE_PATH = path.join(ISOLATED_STORE_DIR, 'editorial-store.json');
const prevLocalStoreEnv = process.env.EDITORIAL_LOCAL_STORE_PATH;
process.env.EDITORIAL_LOCAL_STORE_PATH = ISOLATED_STORE_PATH;

function makeMockArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: overrides.id || 'mock-dec13-id',
    title:
      overrides.title ||
      'Kaldu Tulang Ayam Kampung untuk MPASI 8 Bulan yang Kaya Kolagen',
    slug:
      overrides.slug ||
      'kaldu-tulang-ayam-kampung-mpasi-8-bulan-kolagen',
    category: overrides.category || 'Resep MPASI',
    excerpt:
      overrides.excerpt ||
      'Panduan lengkap membuat kaldu tulang ayam kampung tinggi kolagen dan mineral untuk menu MPASI harian.',
    coverImage: overrides.coverImage || '/images/articles/kaldu-ayam.jpg',
    coverImageAlt:
      overrides.coverImageAlt ||
      'Semangkuk kaldu tulang ayam kampung hangat untuk MPASI',
    author: overrides.author || 'Tim Dapur SobatBunda',
    publishedDate: overrides.publishedDate || '2026-12-13',
    scheduledDate: overrides.scheduledDate || '2026-12-13',
    updatedDate: overrides.updatedDate || '2026-12-13T08:00:00+07:00',
    readTime: overrides.readTime || '5 menit baca',
    featured: overrides.featured ?? true,
    tags: overrides.tags || ['Kaldu Ayam Kampung', 'MPASI 8 Bulan'],
    highlightedTip:
      overrides.highlightedTip ||
      'Gunakan ceker dan tulang ayam kampung organik tanpa tambahan garam.',
    contentHtml:
      overrides.contentHtml ||
      '<p>Kaldu tulang ayam kampung membantu melengkapi asupan protein dan mineral alami bayi.</p>',
    status: overrides.status || 'Published',
    source: overrides.source || 'notion',
  };
}

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;
  let ended = false;

  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      ended = true;
      return res;
    },
    send(payload: unknown) {
      body = payload;
      ended = true;
      return res;
    },
    end(payload?: unknown) {
      if (payload !== undefined) body = payload;
      ended = true;
      return res;
    },
    get result() {
      return { statusCode, headers, body, ended };
    },
  };

  return res;
}

before(async () => {
  await fs.mkdir(ISOLATED_STORE_DIR, { recursive: true });
  await invalidatePublishedArticlesCache();
});

after(async () => {
  await invalidatePublishedArticlesCache();
  if (prevLocalStoreEnv === undefined) {
    delete process.env.EDITORIAL_LOCAL_STORE_PATH;
  } else {
    process.env.EDITORIAL_LOCAL_STORE_PATH = prevLocalStoreEnv;
  }
  await fs.rm(ISOLATED_STORE_DIR, { recursive: true, force: true }).catch(() => undefined);
});

test('client freshness helpers prevent fallback and stale responses from overwriting newer CMS articles', () => {
  const liveDec13 = [makeMockArticle({ scheduledDate: '2026-12-13', source: 'notion' })];
  const fallbackDec01 = [
    makeMockArticle({
      id: 'fb-1',
      slug: 'panduan-mpasi-desember-1',
      publishedDate: '2026-12-01',
      scheduledDate: '2026-12-01',
      source: 'fallback',
    }),
  ];

  assert.equal(hasReliableInitialArticles(undefined, undefined), false);
  assert.equal(
    hasReliableInitialArticles(fallbackDec01, { isFallbackOnly: true }),
    false
  );
  assert.equal(
    hasReliableInitialArticles(liveDec13, {
      generatedAtMs: 1000,
      isFallbackOnly: false,
    }),
    true
  );

  assert.equal(isFallbackArticleList(fallbackDec01), true);
  assert.equal(isFallbackArticleList(liveDec13), false);

  // Fallback list must NEVER overwrite already-ready live CMS articles
  assert.equal(
    shouldAcceptIncomingArticles({
      currentArticles: liveDec13,
      currentStatus: 'ready',
      currentGeneratedAtMs: 5000,
      incomingArticles: fallbackDec01,
      incomingMeta: { generatedAtMs: 9999, isFallbackOnly: true },
    }),
    false
  );

  // Older generatedAtMs with no newer edition must NOT overwrite newer snapshot
  assert.equal(
    shouldAcceptIncomingArticles({
      currentArticles: liveDec13,
      currentStatus: 'ready',
      currentGeneratedAtMs: 8000,
      incomingArticles: liveDec13,
      incomingMeta: { generatedAtMs: 4000, isFallbackOnly: false },
    }),
    false
  );

  // Newer Dec 14 live article MUST be accepted
  const liveDec14 = [
    makeMockArticle({
      id: 'mock-dec14-id',
      slug: 'menu-mpasi-ikan-kembung-omega-3',
      publishedDate: '2026-12-14',
      scheduledDate: '2026-12-14',
      source: 'notion',
    }),
    ...liveDec13,
  ];
  assert.equal(
    shouldAcceptIncomingArticles({
      currentArticles: liveDec13,
      currentStatus: 'ready',
      currentGeneratedAtMs: 8000,
      incomingArticles: liveDec14,
      incomingMeta: { generatedAtMs: 9000, isFallbackOnly: false },
    }),
    true
  );

  assert.equal(areArticleListsEquivalent(liveDec13, [...liveDec13]), true);
  assert.equal(areArticleListsEquivalent(liveDec13, liveDec14), false);
});

test('published article snapshot updates immediately after publish/invalidation and preserves stale cache on transient Notion outage', async () => {
  const dec13Article = makeMockArticle({
    id: 'local-dec13',
    slug: 'kaldu-tulang-ayam-kampung-dec-13',
    publishedDate: '2026-12-13',
    scheduledDate: '2026-12-13',
    source: 'local',
  });

  const persistRes = await persistArticleToCMS(dec13Article, 'Published', ['OK']);
  assert.equal(persistRes.success, true);

  const snap1 = await getPublishedArticlesSnapshot();
  assert.equal(snap1.isFallbackOnly, false);
  assert.equal(snap1.latestEditionDate, '2026-12-13');
  assert.equal(snap1.articles[0]?.slug, 'kaldu-tulang-ayam-kampung-dec-13');
  assert.ok(snap1.etag.startsWith('W/"articles-'));

  // /api/articles returns 200 with ETag + meta, and 304 when If-None-Match matches
  const res200 = createMockRes();
  await articlesHandler({ query: {}, headers: {} }, res200);
  assert.equal(res200.result.statusCode, 200);
  assert.equal(res200.result.headers['etag'], snap1.etag);
  const body200 = res200.result.body as {
    articles: Article[];
    meta: { latestEditionDate: string; isFallbackOnly: boolean };
  };
  assert.equal(body200.meta.latestEditionDate, '2026-12-13');
  assert.equal(body200.meta.isFallbackOnly, false);

  const res304 = createMockRes();
  await articlesHandler(
    { query: {}, headers: { 'if-none-match': snap1.etag } },
    res304
  );
  assert.equal(res304.result.statusCode, 304);
  assert.equal(res304.result.ended, true);

  // Publishing a Dec 14 article immediately invalidates cache and changes ETag
  const dec14Article = makeMockArticle({
    id: 'local-dec14',
    title: 'Bubur Ikan Tenggiri MPASI 9 Bulan Sumber DHA Alami',
    slug: 'bubur-ikan-tenggiri-mpasi-dec-14',
    publishedDate: '2026-12-14',
    scheduledDate: '2026-12-14',
    source: 'local',
  });
  const persistDec14 = await persistArticleToCMS(dec14Article, 'Published', ['OK']);
  assert.equal(persistDec14.success, true);

  const snap2 = await getPublishedArticlesSnapshot();
  assert.equal(snap2.latestEditionDate, '2026-12-14');
  assert.equal(snap2.articles[0]?.slug, 'bubur-ikan-tenggiri-mpasi-dec-14');
  assert.notEqual(snap2.etag, snap1.etag);

  // Verify stale-memory preservation when Notion is configured & fails temporarily (without wiping valid snapshot)
  const prevVercel = process.env.VERCEL;
  const prevNotionKey = process.env.NOTION_API_KEY;
  const prevNotionDb = process.env.NOTION_DATABASE_ID;
  const prevFetch = globalThis.fetch;

  try {
    // Seed memory cache under Vercel-style mode while fetch returns Notion mock
    process.env.VERCEL = '1';
    process.env.NOTION_API_KEY = 'secret_test_key_for_ssr_cache';
    process.env.NOTION_DATABASE_ID = '1234567890abcdef1234567890abcdef';
    await invalidatePublishedArticlesCache();

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const urlStr = String(input);
      if (urlStr.includes('/query')) {
        return new Response(
          JSON.stringify({
            results: [
              {
                id: 'notion-page-dec13',
                created_time: '2026-12-13T01:00:00.000Z',
                last_edited_time: '2026-12-13T01:00:00.000Z',
                properties: {
                  Title: {
                    type: 'title',
                    title: [{ plain_text: 'Kaldu Tulang Ayam Kampung' }],
                  },
                  Slug: {
                    type: 'rich_text',
                    rich_text: [{ plain_text: 'kaldu-tulang-ayam-kampung' }],
                  },
                  Status: { type: 'select', select: { name: 'Published' } },
                  'Published Date': { type: 'date', date: { start: '2026-12-13' } },
                  Category: { type: 'select', select: { name: 'Resep MPASI' } },
                  Excerpt: {
                    type: 'rich_text',
                    rich_text: [{ plain_text: 'Kaldu tulang ayam kampung gurih alami.' }],
                  },
                },
              },
            ],
            has_more: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      // Blocks call
      return new Response(JSON.stringify({ results: [], has_more: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const liveNotionSnap = await getPublishedArticlesSnapshot();
    assert.equal(liveNotionSnap.cacheSource, 'notion');
    assert.equal(liveNotionSnap.articles[0]?.slug, 'kaldu-tulang-ayam-kampung');

    // Now force Notion outage AND simulate expired memory TTL without wiping memory backup via force-outage
    // Re-test by mocking Date.now beyond memory TTL (30s) while keeping failed fetch
    globalThis.fetch = (async () => {
      return new Response('Notion 502 Bad Gateway', { status: 502 });
    }) as typeof fetch;

    const origNow = Date.now;
    Date.now = () => origNow() + 45_000;
    try {
      const staleSnap = await getPublishedArticlesSnapshot();
      assert.equal(staleSnap.cacheSource, 'stale-memory');
      assert.equal(staleSnap.isFallbackOnly, false);
      assert.equal(staleSnap.articles[0]?.slug, 'kaldu-tulang-ayam-kampung');
    } finally {
      Date.now = origNow;
    }
  } finally {
    globalThis.fetch = prevFetch;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevNotionKey === undefined) delete process.env.NOTION_API_KEY;
    else process.env.NOTION_API_KEY = prevNotionKey;
    if (prevNotionDb === undefined) delete process.env.NOTION_DATABASE_ID;
    else process.env.NOTION_DATABASE_ID = prevNotionDb;
    await invalidatePublishedArticlesCache();
  }
});

test('renderSsrPageHtml and /api/article-page render fresh CMS SSR HTML with escaped payload and zero Dec 1 flash', async (t) => {
  const entryPath = path.resolve(process.cwd(), 'build', 'ssr', 'entry-server.mjs');
  const hasBuiltSsr = await fs
    .access(entryPath)
    .then(() => true)
    .catch(() => false);

  const mockArticles = [
    makeMockArticle({
      id: 'dec-13',
      title: 'Kaldu Tulang Ayam Kampung untuk MPASI 8 Bulan </script><script>alert(1)</script>',
      slug: 'kaldu-tulang-ayam-kampung-dec-13',
      publishedDate: '2026-12-13',
      scheduledDate: '2026-12-13',
      contentHtml:
        '<p>Hemat belanja MPASI tanpa perlu trik $&amp; $& $\' $$100 yang membingungkan.</p>',
    }),
    ...Array.from({ length: 7 }, (_, i) =>
      makeMockArticle({
        id: `dec-${12 - i}`,
        title: `Menu MPASI Harian Edisi ${12 - i} Desember`,
        slug: `menu-mpasi-harian-${12 - i}-desember`,
        publishedDate: `2026-12-${String(12 - i).padStart(2, '0')}`,
        scheduledDate: `2026-12-${String(12 - i).padStart(2, '0')}`,
      })
    ),
  ];

  const snapshot = {
    articles: mockArticles,
    generatedAtMs: Date.now(),
    generatedAtIso: new Date().toISOString(),
    latestEditionDate: '2026-12-13',
    etag: 'W/"articles-8-test"',
    cacheSource: 'notion' as const,
    isFallbackOnly: false,
  };

  // Render /artikel SSR
  const artikelSsr = await renderSsrPageHtml({
    routeUrl: '/artikel',
    snapshot,
  });
  assert.equal(artikelSsr.statusCode, 200);
  assert.ok(artikelSsr.html.includes('window.__SOBATBUNDA_SSR_ARTICLES__='));
  assert.ok(artikelSsr.html.includes('window.__SOBATBUNDA_SSR_META__='));
  assert.ok(artikelSsr.html.includes('"etag":"W/\\"articles-8-test\\""'));
  // Security: raw </script> in article title must be escaped inside inline script payload
  assert.equal(artikelSsr.html.includes('</script><script>alert(1)</script>'), false);
  assert.ok(artikelSsr.html.includes('\\u003c/script\\u003e'));
  // $' / $& in article content must never duplicate </body></html> inside #root
  assert.equal((artikelSsr.html.match(/<\/html>/gi) || []).length, 1);
  assert.equal((artikelSsr.html.match(/<\/head>/gi) || []).length, 1);

  // Featured article on /artikel must be the Dec 13 title, and if full SSR bundle is built, page 1 shows 7 <article> elements
  assert.ok(artikelSsr.html.includes('Kaldu Tulang Ayam Kampung untuk MPASI 8 Bulan'));
  if (hasBuiltSsr) {
    const articleTags = artikelSsr.html.match(/<article\b/g) || [];
    assert.equal(
      articleTags.length,
      7,
      `Expected 7 <article> elements (1 featured + 6 grid cards) on SSR /artikel, got ${articleTags.length}`
    );
  }

  // Render article detail SSR with $' in body to verify no HTML template corruption
  const detailSsr = await renderSsrPageHtml({
    routeUrl: '/artikel/kaldu-tulang-ayam-kampung-dec-13',
    snapshot,
  });
  assert.equal(detailSsr.statusCode, 200);
  assert.equal((detailSsr.html.match(/<\/html>/gi) || []).length, 1);
  assert.equal((detailSsr.html.match(/<\/head>/gi) || []).length, 1);

  // Render / (home) SSR
  const homeSsr = await renderSsrPageHtml({
    routeUrl: '/',
    snapshot,
  });
  assert.equal(homeSsr.statusCode, 200);
  assert.ok(homeSsr.html.includes('Kaldu Tulang Ayam Kampung untuk MPASI 8 Bulan'));

  // Render unknown slug -> 404
  const notFoundSsr = await renderSsrPageHtml({
    routeUrl: '/artikel/artikel-yang-tidak-ada-sama-sekali',
    snapshot,
  });
  assert.equal(notFoundSsr.statusCode, 404);

  // Test /api/article-page handler directly for /artikel rewrite with public category param
  const mockLocalArt = makeMockArticle({
    id: 'local-handler-dec15',
    title: 'Panduan MPASI Desember 15 Terupdate',
    slug: 'panduan-mpasi-desember-15-terupdate',
    category: 'Nutrisi Bayi',
    publishedDate: '2026-12-15',
    scheduledDate: '2026-12-15',
    source: 'local',
  });
  const savedLocal = await persistArticleToCMS(mockLocalArt, 'Published', ['OK']);
  assert.equal(savedLocal.success, true);

  const pageRes = createMockRes();
  await articlePageHandler(
    { query: { route: 'artikel', kategori: 'Nutrisi Bayi' }, headers: {} },
    pageRes
  );
  assert.equal(pageRes.result.statusCode, 200);
  const pageHtml = String(pageRes.result.body || '');
  assert.ok(pageHtml.includes('Panduan MPASI Desember 15 Terupdate'));
  assert.ok(
    pageRes.result.headers['cache-control']?.includes('s-maxage=30')
  );

  // Unknown article via /api/article-page?slug=missing -> 404 with no-store
  const missingRes = createMockRes();
  await articlePageHandler(
    { query: { slug: 'slug-tidak-terdaftar-sama-sekali' }, headers: {} },
    missingRes
  );
  assert.equal(missingRes.result.statusCode, 404);
  assert.ok(
    missingRes.result.headers['cache-control']?.includes('no-store')
  );

  // Fallback-only outage response must NOT be edge-cached (s-maxage)
  const prevVercelEnv = process.env.VERCEL;
  const prevNotionKeyEnv = process.env.NOTION_API_KEY;
  const prevNotionDbEnv = process.env.NOTION_DATABASE_ID;
  try {
    process.env.VERCEL = '1';
    delete process.env.NOTION_API_KEY;
    delete process.env.NOTION_DATABASE_ID;
    await invalidatePublishedArticlesCache();

    const fallbackRes = createMockRes();
    await articlePageHandler({ query: { route: 'artikel' }, headers: {} }, fallbackRes);
    assert.equal(fallbackRes.result.statusCode, 200);
    assert.ok(
      fallbackRes.result.headers['cache-control']?.includes('no-store'),
      `Expected no-store Cache-Control on fallback-only SSR response, got ${fallbackRes.result.headers['cache-control']}`
    );
  } finally {
    if (prevVercelEnv === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercelEnv;
    if (prevNotionKeyEnv !== undefined) process.env.NOTION_API_KEY = prevNotionKeyEnv;
    if (prevNotionDbEnv !== undefined) process.env.NOTION_DATABASE_ID = prevNotionDbEnv;
    await invalidatePublishedArticlesCache();
  }

  if (!hasBuiltSsr) {
    t.diagnostic('build/ssr/entry-server.mjs not built yet during pre-build test run');
  }
});
