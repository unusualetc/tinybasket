import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { register } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const assetLoaderSource = `
export async function load(url, context, nextLoad) {
  if (/\\.(jpg|jpeg|png|webp|gif|svg)(?:\\?.*)?$/i.test(url)) {
    return {
      format: 'module',
      shortCircuit: true,
      source: 'export default ' + JSON.stringify(url) + ';',
    };
  }
  if (url.endsWith('/src/data/sectionImages.ts')) {
    return {
      format: 'module',
      shortCircuit: true,
      source: \`
        export const sectionImages = {
          heroBaby: '/assets/hero-ibu.jpg',
          heroBanner: '/assets/hero-banner.jpg',
          ogImage: '/assets/hero-banner.jpg',
          editorialKitchen: '/assets/kitchen.jpg',
          ugcCollage: '/assets/ugc.jpg',
          ugcMain: '/assets/ugc-main.jpg',
          bikinWaktuMakanSeru: '/assets/bayi.jpg',
          kategoriKremesan: '/assets/kat-kremesan.jpg',
          kategoriAbon: '/assets/kat-abon.jpg',
          paketBundling: '/assets/paket.jpg',
          paketBundlingShowcase: '/assets/paket-2.jpg',
          semuaProduk: '/assets/paket-2.jpg',
          kremesanPack: '/assets/kremesan-pack.jpg',
          abonPack: '/assets/abon-pack.jpg',
          momenKecil: ['/assets/momen-1.jpg', '/assets/momen-2.jpg', '/assets/momen-3.jpg', '/assets/momen-4.jpg'],
          gizi: { omega3: '/assets/g1.jpg', zatBesi: '/assets/g2.jpg', bbBooster: '/assets/g3.jpg', kalsium: '/assets/g4.jpg', albumin: '/assets/g5.jpg', seratHalus: '/assets/g6.jpg' },
          testimoni: { arka: '/assets/t1.jpg', kiana: '/assets/t2.jpg', kenzo: '/assets/t3.jpg', saka: '/assets/t4.jpg' },
          artikel: { suasanaMakanTenang: '/assets/a1.jpg', idePaduPadan: '/assets/a2.jpg', pilihPilihMakanan: '/assets/a3.jpg', caraSimpanStok: '/assets/a4.jpg' },
        };
        export function normalizeLocalSectionAssetPath(src) { return src || ''; }
        export function getArticleFallbackCover() { return 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=1200&h=800&q=80'; }
        export function resolveSectionImage(src) { return src || getArticleFallbackCover(); }
        export function rewriteHtmlImages(html) { return html || ''; }
        export function getSectionAssetManifest() { return {}; }
      \`,
    };
  }
  if (url.endsWith('/src/data/productImages.ts')) {
    return {
      format: 'module',
      shortCircuit: true,
      source: \`
        export const productImages = new Proxy({}, {
          get(_target, prop) {
            return ['/assets/' + String(prop) + '-1.jpg', '/assets/' + String(prop) + '-2.jpg'];
          }
        });
        export function getProductMainImage(slug) { return '/assets/' + slug + '-1.jpg'; }
      \`,
    };
  }
  return nextLoad(url, context);
}
`;
register(`data:text/javascript;base64,${Buffer.from(assetLoaderSource).toString('base64')}`, import.meta.url);

const {
  getArticleStockFallback,
  isLegacyLocalOrProductImageUrl,
  isStockFallbackCoverUrl,
  resolveArticleCoverImage,
  selectAuthoritativeCoverCandidate,
} = await import('../src/data/articleStockImages.ts');
const { contentProvider, NotionContentProvider } = await import('../src/lib/notion.ts');
type Article = import('../src/lib/notion.ts').Article;
const { resolveRouteSEO } = await import('../src/lib/seo.ts');
const { scorePublishedArticle } = await import('../src/portfolio/articleQualityScore.ts');
const {
  createResilientImageState,
  ResilientArticleImage,
  resolveResilientImageTransition,
} = await import('../src/components/ui/ResilientArticleImage.tsx');
const { ArticleCard } = await import('../src/components/ui/ArticleCard.tsx');
const { ArticleDetailView } = await import('../src/components/views/ArticleDetailView.tsx');
const { Slide16LiveBlogSearch } = await import('../src/portfolio/slides/Slide16LiveBlogSearch.tsx');
const { Slide12BlogShowcase } = await import('../src/portfolio/slides/Chapter3Slides.tsx');
const { BlogEditorialPreview } = await import('../src/portfolio/slides/Slide04DigitalEcosystem.tsx');
const { DIGITAL_ECOSYSTEM_CHANNELS } = await import('../src/portfolio/portfolioData.ts');
const { productsData } = await import('../src/data/products.ts');
const { default: articlesApiHandler } = await import('../api/articles.ts');
const { default: articlePageHandler } = await import('../api/article-page.ts');
const { default: statusApiHandler } = await import('../api/automation/status.ts');
const { fallbackArticlesData } = await import('../src/lib/articlesData.ts');
const {
  MAX_ALTERNATIVE_TOPIC_ATTEMPTS,
  runBacklogCatchUp,
  runDailyAutoPublish,
} = await import('../server/editorial/dailyPublisher.ts');
const {
  ADDITIONAL_PROBLEM_SOLVING_QUEUE,
  computeCategoryDiversityAdjustment,
  CURATED_KEYWORD_QUEUE,
  ensureKeywordSupplyReplenished,
  getCombinedKeywordQueue,
  getKeywordQueuePreview,
  HUMAN_REVIEW_KEYWORD_QUEUE,
  isLowClinicalRiskTopic,
  KEYWORD_REPLENISH_THRESHOLD,
  selectNextKeywordStrategy,
  VALIDATED_SIMULATION_NEW_QUEUE,
} = await import('../server/editorial/keywordStrategy.ts');
const {
  processHumanManuscriptWithAI,
  validateCoverImageSafely,
} = await import('../server/editorial/editorialProcessor.ts');
const {
  assessPediatricMedicalRisk,
  evaluateAutopublishQualityGate,
} = await import('../server/editorial/qualityControl.ts');
const {
  auditExistingArticleInventory,
  auditKeywordCandidates,
  detectHumanReviewRequirements,
  detectUnnaturalKeywordPhrasing,
  isHomepageOnlyReferenceUrl,
  isWithinSobatBundaPositioning,
} = await import('../server/editorial/seoAuditor.ts');
const { PRODUCTS_CATALOG_META } = await import('../src/data/productsCatalogMeta.ts');
const {
  acquireManuscriptProcessingLock,
  assessManuscriptInfraRecoveryEligibility,
  parseNotionPageToManuscript,
  PRIORITY_INFRA_RECOVERY_PAGE_IDS,
  releaseManuscriptProcessingLock,
  updateNotionManuscriptPage,
} = await import('../server/editorial/manuscriptStore.ts');
type AutomationRunLog = import('../server/editorial/persistenceStore.ts').AutomationRunLog;
type ExistingArticleSummary = import('../server/editorial/persistenceStore.ts').ExistingArticleSummary;

const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.data', 'editorial-store.json');
let localStoreBackup: string | null = null;
let hadLocalStore = false;

await fs
  .readFile(LOCAL_STORE_PATH, 'utf-8')
  .then((raw) => {
    hadLocalStore = true;
    localStoreBackup = raw;
  })
  .catch(() => {
    hadLocalStore = false;
  });

after(async () => {
  if (hadLocalStore && localStoreBackup !== null) {
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(LOCAL_STORE_PATH, localStoreBackup, 'utf-8');
  } else {
    await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: any = null;
  const res = {
    setHeader(name: string, val: string) {
      headers[name.toLowerCase()] = val;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: any) {
      body = payload;
      return res;
    },
    send(payload: any) {
      body = payload;
      return res;
    },
  };
  return {
    res,
    getStatus: () => statusCode,
    getHeaders: () => headers,
    getBody: () => body,
  };
}

function makeHttpsMock(
  handler: (opts: { method: string; url: string; headers: Record<string, string> }) => {
    error?: string;
    statusCode?: number;
    headers?: Record<string, string>;
    body?: string;
  }
) {
  const calls: Array<{ method: string; url: string; headers: Record<string, string> }> = [];
  const httpsRequestFn = ((urlObj: URL, options: any, cb: (res: any) => void) => {
    const method = String(options?.method || 'GET').toUpperCase();
    const rawHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(options?.headers || {})) {
      rawHeaders[k.toLowerCase()] = String(v);
    }
    const entry = { method, url: urlObj.toString(), headers: rawHeaders };
    calls.push(entry);

    const reqEmitter = new EventEmitter() as any;
    reqEmitter.destroy = () => undefined;
    reqEmitter.end = () => {
      queueMicrotask(() => {
        const outcome = handler(entry);
        if (outcome.error) {
          reqEmitter.emit('error', new Error(outcome.error));
          return;
        }
        const stream = new PassThrough() as any;
        stream.statusCode = outcome.statusCode ?? 200;
        stream.headers = outcome.headers ?? {};
        cb(stream);
        if (outcome.body) stream.write(outcome.body);
        stream.end();
      });
    };
    return reqEmitter;
  }) as any;

  return { httpsRequestFn, calls };
}

function makeParagraphs(wordTarget: number, extraSentence = ''): string[] {
  const base =
    'Pemberian MPASI bergizi seimbang membantu memenuhi kebutuhan zat besi, protein hewani, asam lemak esensial DHA, dan kalsium bayi usia enam bulan ke atas sesuai anjuran IDAI dan WHO.';
  const chunks: string[] = [];
  let words = 0;
  while (words < wordTarget) {
    const next = extraSentence && chunks.length === 0 ? `${extraSentence} ${base} ${base}` : `${base} ${base}`;
    chunks.push(next);
    words += next.split(/\s+/).length;
  }
  return chunks;
}

test('P1. Postimg external cover URLs with product/asset substrings are preserved while internal/expiring URLs are flagged legacy', () => {
  const postimg1 = 'https://i.postimg.cc/8z9xabcd/ikan-laut-mpasi-bayi.png';
  const postimg2 = 'https://i.postimg.cc/1a2b3c4d/kremesan-mpasi-momen-makan.png';
  const postimg3 = 'https://i.postimg.cc/5e6f7g8h/assets/cover-abon-ikan.jpg';

  assert.equal(isLegacyLocalOrProductImageUrl(postimg1), false);
  assert.equal(isLegacyLocalOrProductImageUrl(postimg2), false);
  assert.equal(isLegacyLocalOrProductImageUrl(postimg3), false);

  assert.equal(resolveArticleCoverImage(postimg1, 'Nutrisi Bayi', 'ikan-laut'), postimg1);
  assert.equal(resolveArticleCoverImage(postimg2, 'Resep MPASI', 'kremesan-fish'), postimg2);
  assert.equal(resolveArticleCoverImage(postimg3, 'Tips Bunda', 'abon-fish'), postimg3);

  // Genuine legacy/internal/expiring URLs remain mapped to stock fallback
  assert.equal(isLegacyLocalOrProductImageUrl('https://sobatbunda.id/images/cover.png'), true);
  assert.equal(isLegacyLocalOrProductImageUrl('/src/assets/images/kremesan-kembung.png'), true);
  assert.equal(isLegacyLocalOrProductImageUrl('https://sobatbunda.vercel.app/assets/kremesan-hero.png'), true);

  const expiringS3 =
    'https://prod-files-secure.s3.us-west-2.amazonaws.com/abc/cover.png?X-Amz-Signature=deadbeef';
  const fallback = getArticleStockFallback('Nutrisi Bayi', 'ikan-laut');
  assert.equal(resolveArticleCoverImage(expiringS3, 'Nutrisi Bayi', 'ikan-laut'), fallback);
});

test('P2. Authoritative Notion cover selection prefers custom Postimg URLs across fields, survives syncArticlesToNotion, and refreshes via /api/articles?refresh=1', async () => {
  const postimgCustom = 'https://i.postimg.cc/9k12m3n4/ikan-laut-cover.png';
  const autoStock = getArticleStockFallback('Nutrisi Bayi', 'panduan-ikan-laut-bayi');
  assert.equal(isStockFallbackCoverUrl(autoStock), true);
  assert.equal(isStockFallbackCoverUrl(postimgCustom), false);

  // Stock fallback in Cover Image + custom Postimg in page.cover -> picks Postimg
  const chosenFromMixed = selectAuthoritativeCoverCandidate([
    autoStock,
    'https://prod-files-secure.s3.us-west-2.amazonaws.com/x/y.png?X-Amz-Credential=abc',
    postimgCustom,
  ]);
  assert.equal(chosenFromMixed.selectedUrl, postimgCustom);
  assert.equal(chosenFromMixed.hadOnlyExpiring, false);

  const patchedPayloads: any[] = [];
  const prevKey = process.env.NOTION_API_KEY;
  const prevDb = process.env.NOTION_DATABASE_ID;
  const origFetch = globalThis.fetch;

  process.env.NOTION_API_KEY = 'secret_test_notion';
  process.env.NOTION_DATABASE_ID = 'db_test_notion';

  let activeNotionCover = postimgCustom;

  globalThis.fetch = (async (input: any, init?: any) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.endsWith('/databases/db_test_notion')) {
      return new Response(
        JSON.stringify({
          title: [{ plain_text: 'Editorial DB' }],
          properties: {
            Title: { type: 'title' },
            Slug: { type: 'rich_text' },
            'Cover Image': { type: 'url' },
            Status: { type: 'select' },
            Category: { type: 'select' },
          },
        }),
        { status: 200 }
      );
    }
    if (url.endsWith('/databases/db_test_notion/query')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 'page-postimg-sync-1',
              created_time: '2026-12-12T01:00:00.000Z',
              last_edited_time: '2026-12-12T02:00:00.000Z',
              cover: { type: 'external', external: { url: activeNotionCover } },
              properties: {
                Title: { title: [{ plain_text: 'Manfaat Ikan Laut untuk MPASI Bayi' }] },
                Slug: { rich_text: [{ plain_text: 'omega-3-dha-ikan-kembung-nutrisi-otak-bayi' }] },
                Category: { select: { name: 'Nutrisi Bayi' } },
                Status: { select: { name: 'Published' } },
                'Editorial Status': { select: { name: 'Published' } },
                'Cover Image': { url: autoStock },
                'Published Date': { date: { start: '2026-12-12' } },
                Excerpt: { rich_text: [{ plain_text: 'Panduan lengkap ikan laut aman untuk MPASI.' }] },
              },
            },
          ],
          has_more: false,
        }),
        { status: 200 }
      );
    }
    if (url.includes('/blocks/') && url.includes('/children')) {
      return new Response(JSON.stringify({ results: [], has_more: false }), { status: 200 });
    }
    if (url.includes('/pages/page-postimg-sync-1') && init?.method === 'PATCH') {
      patchedPayloads.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ id: 'page-postimg-sync-1' }), { status: 200 });
    }
    return new Response(JSON.stringify({ id: 'created-id' }), { status: 200 });
  }) as any;

  try {
    const provider = new NotionContentProvider();
    const list1 = await provider.getArticles();
    assert.equal(list1.length, 1);
    assert.equal(list1[0].coverImage, postimgCustom);

    // syncArticlesToNotion mirrors existing custom Postimg banner instead of overwriting with stock
    await provider.syncArticlesToNotion({ backfillExisting: true });
    const coverPatch = patchedPayloads.find((p) => p?.properties?.['Cover Image']?.url || p?.cover?.external?.url);
    assert.ok(coverPatch, 'Should align Cover Image URL property when page.cover holds custom Postimg');
    assert.equal(coverPatch.properties['Cover Image'].url, postimgCustom);

    // /api/articles?refresh=1 clears cache when authenticated and reads updated Postimg URL without redeploy
    const prevCron = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'test_cron_refresh_secret';
    try {
      contentProvider.clearCache();
      const mock1 = createMockRes();
      await articlesApiHandler(
        { query: { refresh: '1' }, headers: { authorization: 'Bearer test_cron_refresh_secret' } },
        mock1.res
      );
      assert.equal(mock1.getBody().articles[0].coverImage, postimgCustom);

      const updatedPostimg = 'https://i.postimg.cc/new12345/updated-ikan-laut-cover.png';
      activeNotionCover = updatedPostimg;

      // Without cooldown bypass (test reset), authenticated refresh immediately switches to updated cover
      contentProvider.clearCache();
      const mock2 = createMockRes();
      await articlesApiHandler(
        { query: { refresh: '1' }, headers: { authorization: 'Bearer test_cron_refresh_secret' } },
        mock2.res
      );
      assert.equal(mock2.getBody().articles[0].coverImage, updatedPostimg);
    } finally {
      if (prevCron !== undefined) process.env.CRON_SECRET = prevCron;
      else delete process.env.CRON_SECRET;
    }
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey !== undefined) process.env.NOTION_API_KEY = prevKey;
    else delete process.env.NOTION_API_KEY;
    if (prevDb !== undefined) process.env.NOTION_DATABASE_ID = prevDb;
    else delete process.env.NOTION_DATABASE_ID;
    contentProvider.clearCache();
  }
});

test('P3. Notion API failure gracefully falls back without poisoning cache, and recovers on next healthy fetch', async () => {
  const customCover = 'https://i.postimg.cc/p3recov/ikan-laut-recovered.png';
  const prevKey = process.env.NOTION_API_KEY;
  const prevDb = process.env.NOTION_DATABASE_ID;
  const origFetch = globalThis.fetch;

  process.env.NOTION_API_KEY = 'secret_test_notion';
  process.env.NOTION_DATABASE_ID = 'db_test_notion';
  let failNotion = true;

  globalThis.fetch = (async (input: any) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.endsWith('/databases/db_test_notion/query')) {
      if (failNotion) {
        return new Response('Upstream error', { status: 500 });
      }
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 'page-recovered-1',
              created_time: '2026-12-12T01:00:00.000Z',
              last_edited_time: '2026-12-12T02:00:00.000Z',
              cover: { type: 'external', external: { url: customCover } },
              properties: {
                Title: { title: [{ plain_text: 'Panduan Ikan Laut Recovered' }] },
                Slug: { rich_text: [{ plain_text: 'panduan-ikan-laut-recovered' }] },
                Category: { select: { name: 'Nutrisi Bayi' } },
                Status: { select: { name: 'Published' } },
                'Editorial Status': { select: { name: 'Published' } },
                'Cover Image': { url: customCover },
                'Published Date': { date: { start: '2026-12-12' } },
              },
            },
          ],
          has_more: false,
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ results: [], has_more: false }), { status: 200 });
  }) as any;

  try {
    const provider = new NotionContentProvider();
    const fallbackArts = await provider.getArticles();
    assert.ok(fallbackArts.length > 0);
    assert.equal(fallbackArts.every((a) => a.source !== 'notion'), true);

    failNotion = false;
    const recoveredArts = await provider.getArticles();
    assert.equal(recoveredArts.length, 1);
    assert.equal(recoveredArts[0].source, 'notion');
    assert.equal(recoveredArts[0].coverImage, customCover);
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey !== undefined) process.env.NOTION_API_KEY = prevKey;
    else delete process.env.NOTION_API_KEY;
    if (prevDb !== undefined) process.env.NOTION_DATABASE_ID = prevDb;
    else delete process.env.NOTION_DATABASE_ID;
  }
});

test('P4. validateCoverImageSafely handles Postimg HEAD timeouts via Range GET 206 image/png, preserves transient timeouts, and rejects 404/text-html', async () => {
  const postimgUrl = 'https://i.postimg.cc/qq88zz11/mpasi-ikan-laut.png';

  // Case A: HEAD times out (ETIMEDOUT), Range GET succeeds with HTTP 206 image/png
  const headTimeoutThenRange206 = makeHttpsMock(({ method, headers }) => {
    if (method === 'HEAD') {
      return { error: 'ETIMEDOUT: HEAD request timed out' };
    }
    assert.equal(method, 'GET');
    assert.equal(headers.range, 'bytes=0-1023');
    return {
      statusCode: 206,
      headers: { 'content-type': 'image/png' },
      body: 'PNG',
    };
  });

  const res206 = await validateCoverImageSafely({
    rawUrl: postimgUrl,
    title: 'MPASI Ikan Laut',
    category: 'Nutrisi Bayi',
    slug: 'mpasi-ikan-laut',
    _testHooks: {
      referenceVerifier: {
        dnsLookupFn: async () => ['104.22.10.5'],
        httpsRequestFn: headTimeoutThenRange206.httpsRequestFn,
      },
    },
  });
  assert.equal(res206.preservedOriginal, true);
  assert.equal(res206.fallbackUsed, false);
  assert.equal(res206.url, postimgUrl);
  assert.deepEqual(
    headTimeoutThenRange206.calls.map((c) => c.method),
    ['HEAD', 'GET']
  );

  // Case B: Both HEAD and GET suffer transient ETIMEDOUT -> preserve valid non-expiring URL
  const bothTimeout = makeHttpsMock(() => ({ error: 'ETIMEDOUT: network stall' }));
  const resTransient = await validateCoverImageSafely({
    rawUrl: postimgUrl,
    title: 'MPASI Ikan Laut',
    category: 'Nutrisi Bayi',
    slug: 'mpasi-ikan-laut',
    _testHooks: {
      referenceVerifier: {
        dnsLookupFn: async () => ['104.22.10.5'],
        httpsRequestFn: bothTimeout.httpsRequestFn,
      },
    },
  });
  assert.equal(resTransient.preservedOriginal, true);
  assert.equal(resTransient.fallbackUsed, false);
  assert.equal(resTransient.url, postimgUrl);

  // Case C: Real 404 text/html triggers fallback cleanly
  const hard404 = makeHttpsMock(() => ({
    statusCode: 404,
    headers: { 'content-type': 'text/html' },
    body: '<html>Not Found</html>',
  }));
  const res404 = await validateCoverImageSafely({
    rawUrl: postimgUrl,
    title: 'MPASI Ikan Laut',
    category: 'Nutrisi Bayi',
    slug: 'mpasi-ikan-laut',
    _testHooks: {
      referenceVerifier: {
        dnsLookupFn: async () => ['104.22.10.5'],
        httpsRequestFn: hard404.httpsRequestFn,
      },
    },
  });
  assert.equal(res404.preservedOriginal, false);
  assert.equal(res404.fallbackUsed, true);
  assert.notEqual(res404.url, postimgUrl);
});

test('P5. ResilientArticleImage SSR preserves Postimg src and state machine retries once, falls back, and resets on cover prop update', () => {
  const initialCover = 'https://i.postimg.cc/first99/cover-v1.png';
  const nextCover = 'https://i.postimg.cc/second88/cover-v2.png';

  const html = renderToStaticMarkup(
    React.createElement(ResilientArticleImage, {
      coverImage: initialCover,
      category: 'Nutrisi Bayi',
      slug: 'ikan-laut-mpasi',
      alt: 'Cover Ikan Laut',
    })
  );
  assert.ok(html.includes(`src="${initialCover}"`), 'SSR img src must exactly equal Postimg URL without extra params');

  const s0 = createResilientImageState(initialCover, 'Nutrisi Bayi', 'ikan-laut-mpasi');
  assert.equal(s0.activeSrc, initialCover);
  assert.equal(s0.retryCount, 0);

  // First transient load error triggers retry
  const t1 = resolveResilientImageTransition(s0, {
    type: 'load_error',
    maxRetries: 1,
    category: 'Nutrisi Bayi',
    slug: 'ikan-laut-mpasi',
  });
  assert.equal(t1.action, 'retry');
  assert.equal(t1.nextState.activeSrc, initialCover);
  assert.equal(t1.nextState.retryCount, 1);

  // Second consecutive failure temporarily falls back to stock image
  const t2 = resolveResilientImageTransition(t1.nextState, {
    type: 'load_error',
    maxRetries: 1,
    category: 'Nutrisi Bayi',
    slug: 'ikan-laut-mpasi',
  });
  assert.equal(t2.action, 'fallback');
  assert.equal(t2.nextState.usingFallback, true);
  assert.equal(t2.nextState.activeSrc, getArticleStockFallback('Nutrisi Bayi', 'ikan-laut-mpasi'));

  // Updated cover prop resets state cleanly back to the new Postimg URL
  const t3 = resolveResilientImageTransition(t2.nextState, {
    type: 'props_changed',
    coverImage: nextCover,
    category: 'Nutrisi Bayi',
    slug: 'ikan-laut-mpasi',
  });
  assert.equal(t3.action, 'reset');
  assert.equal(t3.nextState.activeSrc, nextCover);
  assert.equal(t3.nextState.retryCount, 0);
  assert.equal(t3.nextState.usingFallback, false);
});

test('P6. Custom Postimg cover propagates consistently across ArticleCard, ArticleDetailView, SEO OG/JSON-LD, /api/article-page, and Portfolio slides', async () => {
  const postimgUrl = 'https://i.postimg.cc/consist77/ikan-laut-konsisten.png';
  const article: Article = {
    id: 'page-consist-1',
    title: 'Mengenalkan Ikan Laut untuk MPASI Bayi dengan Aman',
    slug: 'mengenalkan-ikan-laut-untuk-mpasi-bayi',
    excerpt: 'Panduan memilih ikan laut kaya omega-3 dan rendah merkuri untuk MPASI.',
    coverImage: postimgUrl,
    coverImageAlt: 'Hidangan MPASI ikan laut sehat untuk bayi',
    category: 'Nutrisi Bayi',
    author: 'Cindy',
    publishedDate: '2026-12-12',
    updatedDate: '2026-12-12',
    scheduledDate: '2026-12-12',
    status: 'Published',
    featured: true,
    seoTitle: 'Mengenalkan Ikan Laut untuk MPASI Bayi — SobatBunda',
    seoDescription: 'Panduan lengkap mengenalkan ikan laut rendah merkuri untuk MPASI si kecil.',
    focusKeyword: 'ikan laut untuk mpasi bayi',
    tags: ['MPASI', 'Ikan Laut'],
    contentHtml: '<h2>Pilihan Ikan Laut Aman</h2><p>Ikan kembung dan teri nasi kaya DHA untuk perkembangan otak bayi.</p>',
    source: 'notion',
    wordCount: 700,
    references: [
      {
        organization: 'IDAI',
        title: 'Pemberian MPASI',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
  };

  // ArticleCard featured & standard
  const cardMarkup = renderToStaticMarkup(
    React.createElement(ArticleCard, { article, featuredLayout: true, onNavigate: () => undefined })
  );
  assert.ok(cardMarkup.includes(postimgUrl), 'ArticleCard must render Postimg cover');

  // ArticleDetailView hero + related
  const detailMarkup = renderToStaticMarkup(
    React.createElement(ArticleDetailView, {
      article,
      allArticles: [article],
      allProducts: productsData,
      onNavigate: () => undefined,
      onAddToCart: () => undefined,
    })
  );
  assert.ok(detailMarkup.includes(postimgUrl), 'ArticleDetailView must render Postimg cover');

  // SEO OG & JSON-LD
  const seo = resolveRouteSEO({
    pathname: `/artikel/${article.slug}`,
    articles: [article],
  });
  assert.equal(seo.ogImage, postimgUrl);
  const blogPosting = seo.jsonLd.find((node: any) => node?.['@type'] === 'BlogPosting') as any;
  assert.equal(blogPosting?.image?.[0]?.url, postimgUrl);

  // Portfolio quality scorer + Slide16 + Slide12 + Slide04
  const scored = scorePublishedArticle(article);
  assert.equal(scored.resolvedCover, postimgUrl);

  const slide16Markup = renderToStaticMarkup(
    React.createElement(Slide16LiveBlogSearch, {
      isActive: true,
      visitEpoch: 1,
      liveArticles: [article],
      onOpenLightbox: () => undefined,
    })
  );
  assert.ok(slide16Markup.includes(postimgUrl), 'Slide16LiveBlogSearch must display Postimg cover');

  const slide12Markup = renderToStaticMarkup(
    React.createElement(Slide12BlogShowcase, {
      isActive: true,
      visitEpoch: 1,
      liveArticles: [article],
      onOpenLightbox: () => undefined,
    })
  );
  assert.ok(slide12Markup.includes(postimgUrl), 'Slide12BlogShowcase must display Postimg cover');

  const blogChannel =
    DIGITAL_ECOSYSTEM_CHANNELS.find((c) => c.id === 'blog') || DIGITAL_ECOSYSTEM_CHANNELS[0];
  const slide04Markup = renderToStaticMarkup(
    React.createElement(BlogEditorialPreview, {
      liveArticles: [article],
      channel: blogChannel,
      onOpenLightbox: () => undefined,
    })
  );
  assert.ok(slide04Markup.includes(postimgUrl), 'Slide04DigitalEcosystem must display Postimg cover');

  // /api/article-page SSR HTML
  const prevKey = process.env.NOTION_API_KEY;
  const prevDb = process.env.NOTION_DATABASE_ID;
  const origFetch = globalThis.fetch;
  process.env.NOTION_API_KEY = 'secret_test_notion';
  process.env.NOTION_DATABASE_ID = 'db_test_notion';
  contentProvider.clearCache();

  globalThis.fetch = (async (input: any) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.endsWith('/databases/db_test_notion/query')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 'page-consist-1',
              created_time: '2026-12-12T01:00:00.000Z',
              last_edited_time: '2026-12-12T02:00:00.000Z',
              cover: { type: 'external', external: { url: postimgUrl } },
              properties: {
                Title: { title: [{ plain_text: article.title }] },
                Slug: { rich_text: [{ plain_text: article.slug }] },
                Category: { select: { name: article.category } },
                Status: { select: { name: 'Published' } },
                'Editorial Status': { select: { name: 'Published' } },
                'Cover Image': { url: postimgUrl },
                'Published Date': { date: { start: '2026-12-12' } },
                Excerpt: { rich_text: [{ plain_text: article.excerpt }] },
              },
            },
          ],
          has_more: false,
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ results: [], has_more: false }), { status: 200 });
  }) as any;

  const prevCronP6 = process.env.CRON_SECRET;
  process.env.CRON_SECRET = 'test_cron_p6';
  try {
    const mockPage = createMockRes();
    await articlePageHandler(
      { query: { slug: article.slug, refresh: '1' }, headers: { authorization: 'Bearer test_cron_p6' } },
      mockPage.res
    );
    assert.equal(mockPage.getStatus(), 200);
    const ssrHtml = String(mockPage.getBody() || '');
    assert.ok(ssrHtml.includes(`<meta property="og:image" content="${postimgUrl}"`));
    assert.ok(ssrHtml.includes(`"url":"${postimgUrl}"`));
    assert.ok(mockPage.getHeaders()['cache-control']?.includes('s-maxage=30'));
  } finally {
    if (prevCronP6 !== undefined) process.env.CRON_SECRET = prevCronP6;
    else delete process.env.CRON_SECRET;
    globalThis.fetch = origFetch;
    if (prevKey !== undefined) process.env.NOTION_API_KEY = prevKey;
    else delete process.env.NOTION_API_KEY;
    if (prevDb !== undefined) process.env.NOTION_DATABASE_ID = prevDb;
    else delete process.env.NOTION_DATABASE_ID;
    contentProvider.clearCache();
  }
});

test('P7 & P8. Dec 12 marine-fish draft with high-mercury avoidance warning recovers & publishes in-place without duplicates, preserving Postimg cover & concurrency locks', async () => {
  const prevEdFlag = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAutoFlag = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'true';

  const dec12PageId = '12121212-aaaa-bbbb-cccc-121212121212';
  const postimgDec12 = 'https://i.postimg.cc/dec12ok/ikan-laut-mpasi.png';

  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(
      {
        logs: [],
        usedKeywords: [],
        localArticles: [],
        completedSchedules: {},
        manuscriptSnapshots: {},
      },
      null,
      2
    ),
    'utf-8'
  );

  try {
    const pages = new Map<string, any>([
      [
        dec12PageId,
        {
          id: dec12PageId,
          created_time: '2026-12-11T10:00:00.000Z',
          last_edited_time: '2026-12-12T00:30:00.000Z',
          cover: { type: 'external', external: { url: postimgDec12 } },
          properties: {
            Title: { title: [{ plain_text: 'Kapan Bayi Boleh Makan Ikan Laut Saat MPASI?' }] },
            Slug: { rich_text: [{ plain_text: 'kapan-bayi-boleh-makan-ikan-laut-mpasi' }] },
            Category: { select: { name: 'Nutrisi Bayi' } },
            Tags: { multi_select: [{ name: 'MPASI' }, { name: 'Ikan Laut' }] },
            Status: { select: { name: 'Draft' } },
            'Editorial Status': { select: { name: 'Ready for AI Edit' } },
            Author: { rich_text: [{ plain_text: 'Cindy' }] },
            'Cover Image': { url: postimgDec12 },
            'Target Publish Date': { date: { start: '2026-12-12' } },
            'Focus Keyword': { rich_text: [{ plain_text: 'ikan laut untuk mpasi bayi' }] },
          },
        },
      ],
    ]);

    const blocks = new Map<string, Array<Record<string, any>>>([
      [
        dec12PageId,
        makeParagraphs(
          420,
          'Ikan laut seperti ikan kembung dan ikan teri dapat mulai dikenalkan sejak bayi berusia 6 bulan. Pastikan Bunda menghindari ikan hiu, ikan marlin, dan makarel raja karena tinggi merkuri.'
        ).map((text, idx) => ({
          id: `dec12-blk-${idx}`,
          type: 'paragraph',
          paragraph: { rich_text: [{ type: 'text', plain_text: text }] },
        })),
      ],
    ]);

    const combinedHttps = makeHttpsMock(({ method, url }) => {
      if (url.includes('postimg.cc')) {
        if (method === 'HEAD') return { error: 'ETIMEDOUT' };
        return {
          statusCode: 206,
          headers: { 'content-type': 'image/png' },
          body: 'PNG',
        };
      }
      if (method === 'HEAD') return { error: 'ETIMEDOUT' };
      return {
        statusCode: 200,
        headers: { 'content-type': 'text/html' },
        body: '<html><head><title>IDAI MPASI & WHO Infant Feeding</title></head><body><p>Panduan MPASI WHO dan IDAI tentang pemberian ikan laut rendah merkuri, omega-3 DHA, dan protein hewani bayi 6 bulan ke atas.</p></body></html>',
      };
    });

    let tick = 10;
    const dec12Run = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-12T01:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async () => ({
            text: JSON.stringify({
              title: 'Kapan Bayi Boleh Makan Ikan Laut Saat MPASI dan Cara Memilihnya',
              slug: 'kapan-bayi-boleh-makan-ikan-laut-mpasi',
              category: 'Nutrisi Bayi',
              tags: ['MPASI', 'Ikan Laut', 'Omega-3'],
              focusKeyword: 'ikan laut untuk mpasi bayi',
              seoTitle: 'Kapan Bayi Boleh Makan Ikan Laut Saat MPASI — SobatBunda',
              seoDescription:
                'Panduan aman mengenalkan ikan laut untuk MPASI bayi sejak 6 bulan, memilih ikan kembung rendah merkuri, dan menghindari ikan predator tinggi merkuri.',
              excerpt:
                'Ikan laut kaya omega-3 baik dikenalkan sejak awal MPASI selama memilih jenis rendah merkuri.',
              coverImageKey: 'omega_kembung',
              coverImageAlt: 'Ilustrasi menu MPASI ikan laut sehat rendah merkuri untuk bayi',
              highlightedTip:
                'Pilih ikan kembung atau teri nasi segar dan hindari ikan hiu, ikan marlin, maupun makarel raja karena kadar merkuri tinggi.',
              sections: [
                {
                  headingH2: 'Usia Aman Mengenalkan Ikan Laut pada MPASI',
                  paragraphs: makeParagraphs(
                    360,
                    'Ikan laut rendah merkuri seperti ikan kembung dapat dikenalkan sejak awal MPASI usia 6 bulan.'
                  ),
                },
                {
                  headingH2: 'Daftar Ikan Tinggi Merkuri yang Perlu Dihindari',
                  paragraphs: [
                    ...makeParagraphs(
                      350,
                      'Menurut panduan keamanan pangan bayi, Bunda wajib menghindari ikan hiu, ikan marlin, dan makarel raja karena mengandung merkuri tinggi. Masak selalu ikan laut hingga matang sempurna dan lengkapi variasi lauk halus mulai usia 6 bulan bersama <a href="/product/abon-ikan-lele">Abon Bayi — Ikan Lele</a>.'
                    ),
                  ],
                },
              ],
              closingQuote: 'Mengenalkan ikan laut rendah merkuri membantu asupan DHA harian si kecil.',
              references: [
                {
                  organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
                  title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
                  url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
                },
                {
                  organization: 'World Health Organization (WHO)',
                  title: 'Infant and Young Child Feeding',
                  url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
                },
              ],
              aiEditSummary: 'Penyuntingan struktur H2, verifikasi rujukan ikan laut, dan optimasi SEO.',
              medicalRiskLevel: 'Low',
            }),
          }),
        },
        editorialHooks: {
          referenceVerifier: {
            dnsLookupFn: async () => ['104.18.12.34'],
            httpsRequestFn: combinedHttps.httpsRequestFn,
            sleepFn: async () => undefined,
          },
        },
        manuscriptHooks: {
          fetchNotionPagesFn: async () => Array.from(pages.values()),
          fetchNotionPageFn: async (pid) => pages.get(pid) || null,
          fetchNotionBlocksFn: async (pid) => blocks.get(pid) || [],
          fetchSchemaFn: async () => ({}),
          appendNotionBlocksFn: async (pid, children) => {
            blocks.set(
              pid,
              [
                ...(blocks.get(pid) || []),
                ...children.map((c: any, idx: number) => ({
                  ...c,
                  id: `app-${tick}-${idx}`,
                })),
              ]
            );
            const p = pages.get(pid);
            if (p) pages.set(pid, { ...p, last_edited_time: `2026-12-12T01:00:${tick++}.000Z` });
            return { ok: true, status: 200 };
          },
          deleteNotionBlockFn: async (bid) => {
            for (const [pid, blks] of blocks.entries()) {
              blocks.set(
                pid,
                blks.filter((b) => b.id !== bid)
              );
            }
            return { ok: true, status: 200 };
          },
          updateNotionPageFn: async ({ pageId, properties, cover }) => {
            const p = pages.get(pageId);
            const nextTs = `2026-12-12T01:00:${tick++}.000Z`;
            if (p) {
              pages.set(pageId, {
                ...p,
                ...(cover ? { cover } : {}),
                last_edited_time: nextTs,
                properties: { ...p.properties, ...properties },
              });
            }
            return { ok: true, status: 200, lastEditedTime: nextTs };
          },
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
      },
    });

    assert.equal(dec12Run.ok, true);
    assert.equal(dec12Run.status, 'published');
    assert.equal(dec12Run.scheduledDate, '2026-12-12');
    assert.equal(dec12Run.publishedDate, '2026-12-12');
    assert.equal(dec12Run.article?.notionPageId, dec12PageId);
    assert.equal(dec12Run.article?.author, 'Cindy');
    assert.equal(pages.get(dec12PageId)?.properties?.['Cover Image']?.url, postimgDec12);
    assert.equal(pages.get(dec12PageId)?.cover?.external?.url, postimgDec12);
    assert.equal(pages.size, 1, 'Must update Dec 12 article in-place without creating duplicate pages');
    assert.ok(
      combinedHttps.calls.some((c) => c.url.includes('postimg.cc') && c.method === 'GET' && c.headers.range === 'bytes=0-1023')
    );

    // Concurrency locks (Dec 7 fix) + stale optimistic check remain intact
    const lockStore = new Map<string, { ownerToken: string; expiresAt: number }>();
    const lock1 = await acquireManuscriptProcessingLock(dec12PageId, {
      _testHooks: { lockStore },
    });
    const lock2 = await acquireManuscriptProcessingLock(dec12PageId, {
      _testHooks: { lockStore },
    });
    assert.equal(lock1.locked, true);
    assert.equal(lock2.locked, false);
    await releaseManuscriptProcessingLock(dec12PageId, lock1.ownerToken!, {
      _testHooks: { lockStore },
    });

    const parsedConflictMs = parseNotionPageToManuscript(pages.get(dec12PageId), []);
    const conflictRes = await updateNotionManuscriptPage({
      manuscript: parsedConflictMs,
      editorialStatus: 'Published',
      expectedLastEditedTime: '2026-12-11T00:00:00.000Z',
      _testHooks: {
        fetchNotionPageFn: async () => pages.get(dec12PageId),
        fetchSchemaFn: async () => ({}),
        updateNotionPageFn: async () => ({ ok: true }),
      },
    });
    assert.equal(conflictRes.ok, false);
    assert.equal(conflictRes.conflictDetected, true);

    // Bounded recovery eligibility supports Dec 8 ref verifier error AND transient Gemini/cover timeout
    const eligibleTransient = assessManuscriptInfraRecoveryEligibility(
      {
        pageId: dec12PageId,
        editorialStatus: 'QC Failed / Revision Needed',
        contentSource: 'Human + AI Edited',
        medicalRiskLevel: 'Low',
        reviewNotes: 'Gemini upstream HTTP 503 timeout saat runtime budget mepet',
        lastEditedTime: '2026-12-12T01:02:00.000Z',
      },
      []
    );
    assert.equal(eligibleTransient.eligible, true);
    assert.equal(eligibleTransient.reason, 'eligible_reference_verifier_infra_recovery');

    // Genuine attempt limit still respected
    const exhausted: AutomationRunLog[] = [
      {
        id: 'a1',
        timestampIso: '2026-12-12T01:01:00.000Z',
        dateWIB: '2026-12-12',
        timeWIB: '08.01.00',
        status: 'qc_failed_revision_needed',
        manuscriptPageId: dec12PageId,
        infraRecoveryAttempt: true,
        attempts: 1,
        message: 'retry 1',
      },
      {
        id: 'a2',
        timestampIso: '2026-12-12T01:10:00.000Z',
        dateWIB: '2026-12-12',
        timeWIB: '08.10.00',
        status: 'qc_failed_revision_needed',
        manuscriptPageId: dec12PageId,
        infraRecoveryAttempt: true,
        attempts: 1,
        message: 'retry 2',
      },
    ];
    const cappedRes = assessManuscriptInfraRecoveryEligibility(
      {
        pageId: dec12PageId,
        editorialStatus: 'QC Failed / Revision Needed',
        contentSource: 'Human + AI Edited',
        medicalRiskLevel: 'Low',
        reviewNotes: 'HTTP 503 timeout',
        lastEditedTime: '2026-12-12T01:10:00.000Z',
      },
      exhausted,
      Date.parse('2026-12-12T02:00:00.000Z')
    );
    assert.equal(cappedRes.eligible, false);
    assert.equal(cappedRes.reason, 'max_recovery_attempts_reached');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
    if (prevEdFlag !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevEdFlag;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAutoFlag !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAutoFlag;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  }
});

test('P9. Genuine high-risk content (serving shark/raw eggs, mixed unsafe clause, honey <12m) and Draft - Manual Input remain strictly blocked', () => {
  // Warning sentence passes
  const safeWarning = assessPediatricMedicalRisk({
    title: 'Memilih Ikan Laut MPASI',
    excerpt: 'Pilih ikan kembung kaya omega-3.',
    contentHtml:
      '<p>Pastikan Bunda menghindari ikan hiu, ikan marlin, dan makarel raja karena mengandung merkuri tinggi.</p>',
    category: 'Nutrisi Bayi',
    references: [
      {
        organization: 'IDAI',
        title: 'MPASI IDAI',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
  });
  assert.equal(safeWarning.matchedRules.includes('raw_or_high_mercury_food'), false);
  assert.equal(safeWarning.requiresMedicalHold, false);

  // Mixed clause: warning on telur mentah, but second sentence serves ikan hiu -> STRICT Medical Hold!
  const mixedUnsafe = assessPediatricMedicalRisk({
    title: 'Resep MPASI Ikan Laut',
    excerpt: 'Variasi menu bayi.',
    contentHtml:
      '<p>Hindari telur mentah untuk bayi. Untuk makan siang, kukus potongan daging ikan hiu lembut lalu sajikan hangat.</p>',
    category: 'Resep MPASI',
    references: [
      {
        organization: 'WHO',
        title: 'WHO IYCF',
        url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
      },
    ],
  });
  assert.equal(mixedUnsafe.matchedRules.includes('raw_or_high_mercury_food'), true);
  assert.equal(mixedUnsafe.requiresMedicalHold, true);
  assert.equal(mixedUnsafe.level, 'High');

  // Honey < 12 months without prohibition -> STRICT Medical Hold
  const honeyUnsafe = assessPediatricMedicalRisk({
    title: 'Menu Pagi Bayi 8 Bulan',
    excerpt: 'Bubur gurih',
    contentHtml: '<p>Tambahkan satu sendok madu murni untuk bayi usia 8 bulan setiap pagi.</p>',
    category: 'Resep MPASI',
    references: [],
  });
  assert.equal(honeyUnsafe.requiresMedicalHold, true);
  assert.equal(honeyUnsafe.level, 'High');

  // Medical Hold is never eligible for infra recovery even if logs mention timeout
  const blockedHold = assessManuscriptInfraRecoveryEligibility({
    pageId: 'hold-manual-1',
    editorialStatus: 'Medical Hold',
    contentSource: 'Human + AI Edited',
    medicalRiskLevel: 'High',
    reviewNotes: 'HTTP 504 timeout',
    lastEditedTime: '2026-12-12T01:00:00.000Z',
  });
  assert.equal(blockedHold.eligible, false);
  assert.equal(blockedHold.reason, 'medical_hold_preserved');

  // Draft - Manual Input stays ignored by recovery eligibility
  const blockedManual = assessManuscriptInfraRecoveryEligibility({
    pageId: 'manual-draft-1',
    editorialStatus: 'Draft - Manual Input',
    contentSource: 'Human + AI Edited',
    medicalRiskLevel: 'Low',
    reviewNotes: 'Invalid IP address: undefined',
    lastEditedTime: '2026-12-12T01:00:00.000Z',
  });
  assert.equal(blockedManual.eligible, false);
  assert.equal(blockedManual.reason, 'not_recoverable_status');
});

function buildSafeTopicArticleJson(params: {
  title: string;
  slug: string;
  focusKeyword: string;
  includeAllergyWarning?: boolean;
}) {
  const safeFiller = makeParagraphs(
    680,
    `${params.focusKeyword} merupakan langkah praktis bagi Bunda menyiapkan MPASI padat gizi untuk mendukung kebutuhan harian bayi.`
  );
  const allergySnippet = params.includeAllergyWarning
    ? 'Apabila bayi menunjukkan tanda alergi makanan atau reaksi alergi susu sapi setelah mencoba menu baru, segera konsultasikan ke dokter.'
    : '';
  return JSON.stringify({
    title: params.title,
    slug: params.slug,
    category: 'Resep MPASI',
    tags: ['MPASI', 'Gizi Bayi'],
    focusKeyword: params.focusKeyword,
    seoTitle: `${params.title} — SobatBunda`.slice(0, 68),
    seoDescription: `${params.title}. Panduan praktis dan aman untuk mendukung asupan gizi harian si kecil di rumah bersama SobatBunda.`.slice(
      0,
      155
    ),
    excerpt: `${params.title} disiapkan secara higienis untuk kebutuhan nutrisi si kecil.`,
    coverImageKey: 'mpasi_puree',
    coverImageAlt: `Ilustrasi menu ${params.title} yang bergizi untuk bayi`,
    highlightedTip: 'Sajikan makanan dalam keadaan hangat dan perhatikan sinyal kenyang si kecil.',
    sections: [
      {
        headingH2: `Panduan ${params.focusKeyword}`,
        paragraphs: [safeFiller[0], ...(allergySnippet ? [allergySnippet] : [])],
      },
      {
        headingH2: 'Tips Penyajian Praktis di Rumah',
        paragraphs: [
          ...safeFiller.slice(1),
          'Lengkapi variasi lauk halus dengan <a href="/product/abon-ayam">Abon Bayi Ayam Kampung</a> sesuai tahap usia si kecil.',
        ],
      },
    ],
    closingQuote: 'Menu seimbang membantu tumbuh kembang si kecil secara optimal.',
    references: [
      {
        organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
        title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
        url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
      },
    ],
  });
}

test('P10. ?refresh=1 requires authorized credentials + cooldown and NotionContentProvider deduplicates concurrent cache-miss fetches', async () => {
  const prevKey = process.env.NOTION_API_KEY;
  const prevDb = process.env.NOTION_DATABASE_ID;
  const prevCron = process.env.CRON_SECRET;
  const origFetch = globalThis.fetch;

  process.env.NOTION_API_KEY = 'secret_test_notion';
  process.env.NOTION_DATABASE_ID = 'db_test_notion';
  process.env.CRON_SECRET = 'sec_refresh_only';
  contentProvider.clearCache();

  let notionQueryCalls = 0;
  let activeCover = 'https://i.postimg.cc/v1aaa/cover-initial.png';

  globalThis.fetch = (async (input: any) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.endsWith('/databases/db_test_notion/query')) {
      notionQueryCalls++;
      await new Promise((r) => setTimeout(r, 25));
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 'page-sec-1',
              created_time: '2026-12-12T01:00:00.000Z',
              last_edited_time: '2026-12-12T02:00:00.000Z',
              cover: { type: 'external', external: { url: activeCover } },
              properties: {
                Title: { title: [{ plain_text: 'Panduan MPASI Segar' }] },
                Slug: { rich_text: [{ plain_text: 'panduan-mpasi-segar' }] },
                Category: { select: { name: 'Nutrisi Bayi' } },
                Status: { select: { name: 'Published' } },
                'Editorial Status': { select: { name: 'Published' } },
                'Cover Image': { url: activeCover },
                'Published Date': { date: { start: '2026-12-12' } },
                Excerpt: { rich_text: [{ plain_text: 'Ringkasan panduan MPASI segar.' }] },
              },
            },
          ],
          has_more: false,
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ results: [], has_more: false }), { status: 200 });
  }) as any;

  try {
    // 1. Concurrent cache-miss calls share a single Notion query (single-flight deduplication)
    const provider = new NotionContentProvider();
    const concurrent = await Promise.all([
      provider.getArticles(),
      provider.getArticles(),
      provider.getArticles(),
      provider.getArticles(),
    ]);
    assert.equal(notionQueryCalls, 1, 'Concurrent cache misses must deduplicate to 1 Notion fetch');
    assert.equal(concurrent[0][0].coverImage, activeCover);

    // 2. Warm contentProvider cache, then switch upstream cover
    contentProvider.clearCache();
    notionQueryCalls = 0;
    const warmRes = createMockRes();
    await articlesApiHandler({ query: {} }, warmRes.res);
    assert.equal(notionQueryCalls, 1);
    assert.equal(warmRes.getBody().articles[0].coverImage, activeCover);

    const updatedCover = 'https://i.postimg.cc/v2bbb/cover-updated.png';
    activeCover = updatedCover;

    // 3. Unauthenticated ?refresh=1 on both endpoints CANNOT clear cache
    const unauthArticles = createMockRes();
    await articlesApiHandler({ query: { refresh: '1' } }, unauthArticles.res);
    assert.equal(notionQueryCalls, 1, 'Unauthenticated ?refresh=1 must NOT clear cache or re-query Notion');
    assert.equal(unauthArticles.getBody().articles[0].coverImage, 'https://i.postimg.cc/v1aaa/cover-initial.png');

    const unauthPage = createMockRes();
    await articlePageHandler({ query: { slug: 'panduan-mpasi-segar', refresh: '1' } }, unauthPage.res);
    assert.equal(notionQueryCalls, 1, 'Unauthenticated /api/article-page?refresh=1 must NOT clear cache');

    // 4. Authenticated ?refresh=1 clears cache once and respects cooldown throttling
    const authArticles = createMockRes();
    await articlesApiHandler(
      { query: { refresh: '1' }, headers: { authorization: 'Bearer sec_refresh_only' } },
      authArticles.res
    );
    assert.equal(notionQueryCalls, 2);
    assert.equal(authArticles.getBody().articles[0].coverImage, updatedCover);

    // Immediate second authenticated ?refresh=1 within 15s cooldown does NOT hammer Notion
    const throttledArticles = createMockRes();
    await articlesApiHandler(
      { query: { refresh: '1' }, headers: { authorization: 'Bearer sec_refresh_only' } },
      throttledArticles.res
    );
    assert.equal(notionQueryCalls, 2, 'Cooldown must throttle rapid repeated ?refresh=1 calls');
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey !== undefined) process.env.NOTION_API_KEY = prevKey;
    else delete process.env.NOTION_API_KEY;
    if (prevDb !== undefined) process.env.NOTION_DATABASE_ID = prevDb;
    else delete process.env.NOTION_DATABASE_ID;
    if (prevCron !== undefined) process.env.CRON_SECRET = prevCron;
    else delete process.env.CRON_SECRET;
    contentProvider.clearCache();
  }
});

test('P11. Pediatric allergy draft stays safely held in Pending Editorial Review while alternative low-risk fallback publishes 1 edition article (max 2 alternatives)', async () => {
  assert.equal(MAX_ALTERNATIVE_TOPIC_ATTEMPTS, 2);
  const prevCron = process.env.CRON_SECRET;
  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(
      {
        logs: [],
        usedKeywords: [],
        localArticles: [],
        completedSchedules: {},
        manuscriptSnapshots: {},
      },
      null,
      2
    ),
    'utf-8'
  );

  const persistedCalls: Array<{
    slug: string;
    status: string;
    scheduledDate?: string;
    editorialStatus?: string;
    skipScheduleAssignment?: boolean;
  }> = [];

  try {
    let callIdx = 0;
    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        hybridEnabledOverride: false,
        nowFn: () => new Date('2026-12-12T01:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            callIdx++;
            const kwMatch = String(contents || '').match(/- Focus Keyword:\s*"([^"]+)"/i);
            const selectedKw = kwMatch?.[1] || 'menu mpasi bergizi untuk bayi';
            if (callIdx === 1) {
              // Primary topic triggers pediatric allergy clinical hold -> must NEVER be auto-published!
              return {
                text: buildSafeTopicArticleJson({
                  title: `Panduan ${selectedKw} dan Menangani Alergi Makanan pada Bayi`,
                  slug: `allergy-held-topic-${callIdx}`,
                  focusKeyword: selectedKw,
                  includeAllergyWarning: true,
                }),
              };
            }
            // Alternative low-risk topic passes QC cleanly using the selected queue keyword
            const cleanSlug = `alt-${selectedKw
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 40)}-${callIdx}`;
            return {
              text: buildSafeTopicArticleJson({
                title: `Panduan Praktis ${selectedKw}`,
                slug: cleanSlug,
                focusKeyword: selectedKw,
              }),
            };
          },
        },
        persistFn: async (article, targetStatus, _qcNotes, options) => {
          persistedCalls.push({
            slug: article.slug,
            status: targetStatus,
            scheduledDate: article.scheduledDate,
            editorialStatus: options?.editorialStatus,
            skipScheduleAssignment: options?.skipScheduleAssignment,
          });
          return {
            success: true,
            storageTarget: 'local-dev',
            notionPageId: `mock-${article.slug}`,
          };
        },
      },
    });

    assert.equal(res.ok, true);
    assert.equal(res.status, 'published');
    assert.equal(res.alternativeTopicFallbackUsed, true);
    assert.equal(res.alternativeAttempts, 1);
    assert.equal(res.heldDraftsCount, 1);
    assert.equal(res.scheduledDate, '2026-12-12');
    assert.equal(res.article?.status, 'Published');

    const heldRecord = persistedCalls.find((c) => c.status === 'Draft');
    const publishedRecords = persistedCalls.filter((c) => c.status === 'Published');
    assert.ok(heldRecord, 'Failed allergy draft must still be persisted safely');
    assert.equal(heldRecord.editorialStatus, 'Pending Editorial Review');
    assert.equal(heldRecord.scheduledDate, undefined, 'Held draft must NOT claim scheduledDate 2026-12-12');
    assert.equal(heldRecord.skipScheduleAssignment, true);
    assert.equal(publishedRecords.length, 1, 'Strictly <= 1 Published article per scheduled edition');
    assert.equal(publishedRecords[0].scheduledDate, '2026-12-12');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
    if (prevCron !== undefined) process.env.CRON_SECRET = prevCron;
    else delete process.env.CRON_SECRET;
  }
});

test('P12. Automated Dec 12 catch-up on Dec 13 publishes missed 2026-12-12 without touching held allergy draft or Dec 13 edition', async () => {
  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(
      {
        logs: [],
        usedKeywords: ['cara mengenalkan ikan laut dan mengenali tanda alergi makanan pada bayi'],
        localArticles: [
          {
            id: 'dec12-allergy-held',
            title: 'Cara Mengenalkan Ikan Laut dan Mengenali Tanda Alergi Makanan pada Bayi',
            slug: 'ikan-laut-dan-alergi-makanan-bayi-held',
            excerpt: 'Ringkasan pengenalan ikan laut.',
            coverImage: 'https://i.postimg.cc/dec12allergy/cover.png',
            category: 'Nutrisi Bayi',
            author: 'Tim Editorial SobatBunda',
            publishedDate: '2026-12-12',
            updatedDate: '2026-12-12',
            status: 'Draft',
            editorialStatus: 'Pending Editorial Review',
            contentSource: 'AI Generated',
            medicalRiskLevel: 'Medium',
            featured: false,
            seoTitle: 'Pengenalan Ikan Laut dan Alergi — SobatBunda',
            seoDescription: 'Panduan pengenalan ikan laut dan memantau gejala alergi pada bayi.',
            tags: ['Nutrisi Bayi'],
            contentHtml: '<p>Draft menunggu review editorial.</p>',
            relatedProductSlugs: [],
            source: 'local',
          },
        ],
        completedSchedules: {
          '2026-12-08': { scheduleDate: '2026-12-08', slug: 'ok-08', publishedDate: '2026-12-08', completedAtIso: '2026-12-08T01:00:00Z' },
          '2026-12-09': { scheduleDate: '2026-12-09', slug: 'ok-09', publishedDate: '2026-12-09', completedAtIso: '2026-12-09T01:00:00Z' },
          '2026-12-10': { scheduleDate: '2026-12-10', slug: 'ok-10', publishedDate: '2026-12-10', completedAtIso: '2026-12-10T01:00:00Z' },
          '2026-12-11': { scheduleDate: '2026-12-11', slug: 'ok-11', publishedDate: '2026-12-11', completedAtIso: '2026-12-11T01:00:00Z' },
        },
        manuscriptSnapshots: {},
      },
      null,
      2
    ),
    'utf-8'
  );

  try {
    let genCounter = 0;
    const runDec13 = await runDailyAutoPublish({
      ignoreToggle: true,
      _testHooks: {
        hybridEnabledOverride: false,
        nowFn: () => new Date('2026-12-13T01:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            genCounter++;
            const kwMatch = String(contents || '').match(/- Focus Keyword:\s*"([^"]+)"/i);
            const selectedKw = kwMatch?.[1] || `topik mpasi aman ${genCounter}`;
            const slugSuffix = genCounter === 1 ? 'dec13' : 'catchup-dec12';
            const cleanSlug = `${selectedKw
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 36)}-${slugSuffix}-${genCounter}`;
            return {
              text: buildSafeTopicArticleJson({
                title: `Panduan Lengkap ${selectedKw}`,
                slug: cleanSlug,
                focusKeyword: selectedKw,
              }),
            };
          },
        },
      },
    });

    assert.equal(runDec13.ok, true);
    assert.equal(runDec13.status, 'published');
    assert.equal(runDec13.scheduledDate, '2026-12-13');
    assert.equal(runDec13.publishedDate, '2026-12-13');

    assert.ok(runDec13.recoveredBacklog, 'Dec 13 run must automatically recover missed Dec 12 slot');
    assert.deepEqual(runDec13.recoveredBacklog.attemptedDates, ['2026-12-12']);
    assert.equal(runDec13.recoveredBacklog.recoveredCount, 1);
    const catchupDec12 = runDec13.recoveredBacklog.results[0];
    assert.equal(catchupDec12.scheduledDate, '2026-12-12', 'Catch-up edition date must stay 2026-12-12');
    assert.equal(catchupDec12.publishedDate, '2026-12-13', 'Actual publishedDate reflects Dec 13 execution');

    const stored = JSON.parse(await fs.readFile(LOCAL_STORE_PATH, 'utf-8'));
    const preservedDraft = stored.localArticles.find((a: any) => a.id === 'dec12-allergy-held');
    assert.ok(preservedDraft, 'Original Dec 12 allergy draft must remain preserved');
    assert.equal(preservedDraft.status, 'Draft');
    assert.equal(preservedDraft.editorialStatus, 'Pending Editorial Review');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

test('P13. Remaining Cindy manuscript (42e34334-c650-8037-be94-c08c7109e517) recovers cleanly even when older logs rolled off or source stayed Human Written', () => {
  const cindyId = PRIORITY_INFRA_RECOVERY_PAGE_IDS[0];
  assert.equal(cindyId, '42e34334-c650-8037-be94-c08c7109e517');

  const eligibleFromTruncatedWordCountAndEmptyLogs = assessManuscriptInfraRecoveryEligibility(
    {
      pageId: cindyId,
      editorialStatus: 'QC Failed / Revision Needed',
      contentSource: 'Human Written',
      medicalRiskLevel: 'Low',
      reviewNotes: 'Jumlah kata artikel terlalu pendek (488 kata; minimal wajib 500 kata).',
      lastEditedTime: '2026-12-08T01:02:00.000Z',
    },
    []
  );
  assert.equal(eligibleFromTruncatedWordCountAndEmptyLogs.isPriorityIncidentPage, true);
  assert.equal(eligibleFromTruncatedWordCountAndEmptyLogs.eligible, true);
  assert.equal(eligibleFromTruncatedWordCountAndEmptyLogs.reason, 'eligible_reference_verifier_infra_recovery');

  // Human newer revision protection still strictly enforced
  const newerHumanEdit = assessManuscriptInfraRecoveryEligibility(
    {
      pageId: cindyId,
      editorialStatus: 'QC Failed / Revision Needed',
      contentSource: 'Human + AI Edited',
      medicalRiskLevel: 'Low',
      reviewNotes: 'Jumlah kata artikel terlalu pendek (488 kata).',
      lastEditedTime: '2026-12-12T04:00:00.000Z',
    },
    [
      {
        id: 'old-cindy-fail',
        timestampIso: '2026-12-08T01:02:00.000Z',
        dateWIB: '2026-12-08',
        timeWIB: '08.02.00',
        status: 'qc_failed_revision_needed',
        manuscriptPageId: cindyId,
        attempts: 1,
        message: 'failed earlier',
      },
    ]
  );
  assert.equal(newerHumanEdit.eligible, false);
  assert.equal(newerHumanEdit.reason, 'newer_human_revision_detected');
});

test('P14. /api/automation/status reports consistent Pending Editorial Review counts, dates, and missed schedules', async () => {
  const prevKey = process.env.NOTION_API_KEY;
  const prevDb = process.env.NOTION_DATABASE_ID;
  const prevCron = process.env.CRON_SECRET;
  const origFetch = globalThis.fetch;

  process.env.NOTION_API_KEY = 'secret_test_notion';
  process.env.NOTION_DATABASE_ID = 'db_test_notion';
  process.env.CRON_SECRET = 'sec_status_test';

  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify({
      logs: [],
      usedKeywords: [],
      localArticles: [],
      completedSchedules: {},
      manuscriptSnapshots: {},
    }),
    'utf-8'
  );

  globalThis.fetch = (async (input: any) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.endsWith('/databases/db_test_notion/query')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 'stat-pub-11',
              created_time: '2026-12-11T01:00:00Z',
              last_edited_time: '2026-12-11T01:00:00Z',
              properties: {
                Title: { title: [{ plain_text: 'Artikel Terbit 11 Des' }] },
                Slug: { rich_text: [{ plain_text: 'artikel-terbit-11-des' }] },
                Status: { select: { name: 'Published' } },
                'Editorial Status': { select: { name: 'Published' } },
                'Published Date': { date: { start: '2026-12-11' } },
                'Scheduled Date': { date: { start: '2026-12-11' } },
              },
            },
            {
              id: 'stat-pend-allergy',
              created_time: '2026-12-12T01:00:00Z',
              last_edited_time: '2026-12-12T01:00:00Z',
              properties: {
                Title: { title: [{ plain_text: 'Draft Alergi Susu Sapi' }] },
                Slug: { rich_text: [{ plain_text: 'draft-alergi-susu-sapi' }] },
                Status: { select: { name: 'Draft' } },
                'Editorial Status': { select: { name: 'Pending Editorial Review' } },
                'Content Source': { select: { name: 'AI Generated' } },
                'Medical Risk Level': { select: { name: 'Medium' } },
              },
            },
            {
              id: 'stat-pend-human',
              created_time: '2026-12-10T01:00:00Z',
              last_edited_time: '2026-12-10T01:00:00Z',
              properties: {
                Title: { title: [{ plain_text: 'Draft Human Pending Review' }] },
                Slug: { rich_text: [{ plain_text: 'draft-human-pending-review' }] },
                Status: { select: { name: 'Draft' } },
                'Editorial Status': { select: { name: 'Pending Editorial Review' } },
                'Content Source': { select: { name: 'Human + AI Edited' } },
              },
            },
          ],
          has_more: false,
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ results: [], has_more: false }), { status: 200 });
  }) as any;

  try {
    const mockRes = createMockRes();
    await statusApiHandler(
      { method: 'GET', headers: { authorization: 'Bearer sec_status_test' } },
      mockRes.res
    );
    assert.equal(mockRes.getStatus(), 200);
    const body = mockRes.getBody();
    assert.equal(body.hybridEditorial.queueCounts['Pending Editorial Review'], 2);
    assert.equal(body.stats.pendingEditorialReviewCount, 2);
    assert.equal(body.pendingEditorialReviewDates.length, 2);
    assert.equal(body.scheduleStatus.pendingEditorialReviewCount, 2);
    assert.equal(body.scheduleStatus.heldDraftsBlockSchedules, false);
    assert.equal(body.stats.missedSchedulesCount, body.missedScheduleDates.length);
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey !== undefined) process.env.NOTION_API_KEY = prevKey;
    else delete process.env.NOTION_API_KEY;
    if (prevDb !== undefined) process.env.NOTION_DATABASE_ID = prevDb;
    else delete process.env.NOTION_DATABASE_ID;
    if (prevCron !== undefined) process.env.CRON_SECRET = prevCron;
    else delete process.env.CRON_SECRET;
  }
});

test('P15. Expanded editorial keyword queue contains >= 55 unique topics (>= 30 new non-cannibalizing practical topics)', () => {
  const existingSummaries: ExistingArticleSummary[] = fallbackArticlesData.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    status: a.status,
    publishedDate: a.publishedDate,
    scheduledDate: a.scheduledDate,
    focusKeyword: a.focusKeyword,
    tags: a.tags,
    plainExcerpt: a.excerpt,
    source: 'fallback',
  }));

  const queue = getKeywordQueuePreview(existingSummaries, []);
  assert.ok(queue.length >= 55, `Expected >= 55 total curated topics, got ${queue.length}`);

  const uniqueLower = new Set(queue.map((q) => q.focusKeyword.trim().toLowerCase()));
  assert.equal(uniqueLower.size, queue.length, 'All curated focus keywords must be unique');

  const available = queue.filter((q) => q.available);
  assert.ok(
    available.length >= 30,
    `Expected >= 30 non-cannibalizing new topics available against existing catalog, got ${available.length}`
  );
});

test('P16. Alternative-topic fallback strictly caps at MAX_ALTERNATIVE_TOPIC_ATTEMPTS (2) when all attempts hold/fail QC', async () => {
  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(
      {
        logs: [],
        usedKeywords: [],
        localArticles: [],
        completedSchedules: {},
        manuscriptSnapshots: {},
      },
      null,
      2
    ),
    'utf-8'
  );

  try {
    let callIdx = 0;
    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        hybridEnabledOverride: false,
        nowFn: () => new Date('2026-12-12T01:00:00.000Z'),
        deployHookFn: async () => false,
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async ({ contents }) => {
            callIdx++;
            const kwMatch = String(contents || '').match(/- Focus Keyword:\s*"([^"]+)"/i);
            const selectedKw = kwMatch?.[1] || `topik-${callIdx}`;
            return {
              text: buildSafeTopicArticleJson({
                title: `Panduan ${selectedKw} dan Menangani Alergi Makanan pada Bayi`,
                slug: `capped-allergy-${callIdx}`,
                focusKeyword: selectedKw,
                includeAllergyWarning: true,
              }),
            };
          },
        },
      },
    });

    assert.equal(res.status, 'saved_as_draft_qc_failed');
    assert.equal(callIdx, 1 + MAX_ALTERNATIVE_TOPIC_ATTEMPTS, 'Must run strictly 1 primary + 2 alternative topics max');
    assert.equal(res.alternativeAttempts, MAX_ALTERNATIVE_TOPIC_ATTEMPTS);
    assert.equal(res.heldDraftsCount, 3);

    const stored = JSON.parse(await fs.readFile(LOCAL_STORE_PATH, 'utf-8'));
    const publishedCount = stored.localArticles.filter((a: any) => a.status === 'Published').length;
    assert.equal(publishedCount, 0, 'No held draft may ever be auto-published');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

test('P17. Concurrent daily cron and backlog catch-up on the same date prevent duplicate publications', async () => {
  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(
      {
        logs: [],
        usedKeywords: [],
        localArticles: [],
        completedSchedules: {
          '2026-12-08': { scheduleDate: '2026-12-08', slug: 'ok-08', publishedDate: '2026-12-08', completedAtIso: '2026-12-08T01:00:00Z' },
          '2026-12-09': { scheduleDate: '2026-12-09', slug: 'ok-09', publishedDate: '2026-12-09', completedAtIso: '2026-12-09T01:00:00Z' },
          '2026-12-10': { scheduleDate: '2026-12-10', slug: 'ok-10', publishedDate: '2026-12-10', completedAtIso: '2026-12-10T01:00:00Z' },
          '2026-12-11': { scheduleDate: '2026-12-11', slug: 'ok-11', publishedDate: '2026-12-11', completedAtIso: '2026-12-11T01:00:00Z' },
          '2026-12-12': { scheduleDate: '2026-12-12', slug: 'ok-12', publishedDate: '2026-12-12', completedAtIso: '2026-12-12T01:00:00Z' },
        },
        manuscriptSnapshots: {},
      },
      null,
      2
    ),
    'utf-8'
  );

  try {
    let genCalls = 0;
    const sharedHooks = {
      hybridEnabledOverride: false,
      nowFn: () => new Date('2026-12-13T02:00:00.000Z'), // 09:00 WIB (> 08:00 WIB)
      deployHookFn: async () => false,
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async ({ contents }: { contents: string }) => {
          const callNum = ++genCalls;
          await new Promise((r) => setTimeout(r, 60));
          const kwMatch = String(contents || '').match(/- Focus Keyword:\s*"([^"]+)"/i);
          const selectedKw = kwMatch?.[1] || `concurrent-kw-${callNum}`;
          return {
            text: buildSafeTopicArticleJson({
              title: `Panduan ${selectedKw} untuk Bayi`,
              slug: `concurrent-pub-${callNum}-${selectedKw.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
              focusKeyword: selectedKw,
            }),
          };
        },
      },
    };

    const [dailyRes, catchUpRes] = await Promise.all([
      runDailyAutoPublish({
        ignoreToggle: true,
        skipBacklogRecovery: true,
        _testHooks: sharedHooks,
      }),
      runBacklogCatchUp({
        dates: ['2026-12-13'],
        ignoreToggle: true,
        _testHooks: sharedHooks,
      }),
    ]);

    const publishedStatuses = [
      dailyRes.status,
      ...(catchUpRes.results || []).map((r) => r.status),
    ].filter((s) => s === 'published');
    assert.equal(publishedStatuses.length, 1, 'Exactly one worker may publish 2026-12-13');

    const stored = JSON.parse(await fs.readFile(LOCAL_STORE_PATH, 'utf-8'));
    const publishedDec13 = stored.localArticles.filter((a: any) => a.status === 'Published');
    assert.equal(publishedDec13.length, 1, 'Concurrent daily cron and catch-up must never create duplicate publications');
  } finally {
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

test('P18. Cindy priority manuscript recovery handles transient rollback notes, archived originalContent fallback, and repaired SEO precedence', async () => {
  const cindyPageId = '42e34334-c650-8037-be94-c08c7109e517';
  const baseBodyWords = Array.from({ length: 280 }, (_v, i) => `mpasi${i}`).join(' ');

  const cindyTransientRollback = {
    pageId: cindyPageId,
    title: 'Cara Mengatur Tekstur MPASI 8 Bulan agar Bayi Lahap',
    slug: 'cara-mengatur-tekstur-mpasi-8-bulan-bayi-lahap',
    status: 'Draft',
    editorialStatus: 'QC Failed / Revision Needed' as const,
    contentSource: 'Human + AI Edited' as const,
    medicalRiskLevel: 'Low' as const,
    category: 'Tips Bunda' as const,
    author: 'Cindy',
    publishedDate: '2026-12-11',
    excerpt: 'Panduan naik tekstur MPASI usia 8 bulan untuk melatih mengunyah bayi dengan aman.',
    seoTitle: 'Judul SEO Lama',
    seoDescription: 'Deskripsi pendek lama.',
    focusKeyword: 'keyword lama',
    coverImageRaw: 'https://sobatbunda.vercel.app/assets/article-tekstur.jpg',
    coverImageAlt: 'Bayi usia 8 bulan belajar makan nasi tim tekstur lumat kasar',
    coverImageIsExpiringNotionUrl: false,
    bodyHtml: '<p>Ringkasan singkat.</p>',
    bodyPlain: 'Ringkasan singkat saja di blok Notion yang sempat terpotong.',
    wordCount: 9,
    originalContent: `${baseBodyWords} panduan naik tekstur bertahap untuk bayi delapan bulan dengan protein hewani segar.`,
    originalChecksum: 'abc1234567890001',
    hasOriginalArchive: true,
    reviewNotes: 'Penyuntingan AI tertunda karena gangguan sementara: Seluruh model Gemini gagal (timeout).',
    qcNotes: '',
    tags: ['mpasi 8 bulan'],
    lastEditedTime: '2026-12-11T04:00:00.000Z',
    sourceBlocks: [],
  };

  const eligTransient = assessManuscriptInfraRecoveryEligibility(
    cindyTransientRollback,
    [],
    Date.parse('2026-12-12T03:00:00.000Z')
  );
  assert.equal(eligTransient.eligible, true, `Expected eligible=true, got: ${JSON.stringify(eligTransient)}`);
  assert.equal(eligTransient.isPriorityIncidentPage, true);

  // Respects manual editor block and Medical Hold even for priority incident pages
  const medicalHoldBlocked = assessManuscriptInfraRecoveryEligibility(
    { ...cindyTransientRollback, editorialStatus: 'Medical Hold', medicalRiskLevel: 'High' },
    [],
    Date.parse('2026-12-12T03:00:00.000Z')
  );
  assert.equal(medicalHoldBlocked.eligible, false);
  assert.equal(medicalHoldBlocked.reason, 'medical_hold_preserved');

  const newerHumanBlocked = assessManuscriptInfraRecoveryEligibility(
    { ...cindyTransientRollback, lastEditedTime: '2026-12-12T02:00:00.000Z' },
    [
      {
        id: 'log-cindy-1',
        timestampIso: '2026-12-12T01:00:00.000Z',
        dateWIB: '2026-12-12',
        timeWIB: '08.00.00',
        status: 'qc_failed_revision_needed',
        manuscriptPageId: cindyPageId,
        attempts: 1,
        message: 'QC gagal',
      },
    ],
    Date.parse('2026-12-12T03:00:00.000Z')
  );
  assert.equal(newerHumanBlocked.eligible, false);
  assert.equal(newerHumanBlocked.reason, 'newer_human_revision_detected');

  const res = await processHumanManuscriptWithAI({
    manuscript: cindyTransientRollback,
    existingCatalog: [],
    publishedDateWIB: '2026-12-12',
    allowAutoPublish: true,
    _testHooks: {
      skipLiveNetworkChecks: true,
      editorialModel: 'gemini-3.5-flash-lite',
      gemini: {
        skipLiveVerification: true,
        generateContentFn: async () => ({
          text: buildSafeTopicArticleJson({
            title: 'Panduan Naik Tekstur MPASI 8 Bulan agar Bayi Terampil Mengunyah',
            slug: 'panduan-naik-tekstur-mpasi-8-bulan-bayi',
            focusKeyword: 'naik tekstur mpasi delapan bulan',
          }),
        }),
      },
    },
  });

  assert.equal(res.qcOutput.qc.passed, true, `Expected Cindy recovery QC pass, got failures: ${res.qcOutput.qc.failures.join('; ')}`);
  assert.equal(res.targetEditorialStatus, 'Published');
  assert.equal(res.article.focusKeyword, 'naik tekstur mpasi delapan bulan');
  assert.ok(
    (res.article.seoTitle || '').includes('naik tekstur mpasi') || (res.article.seoTitle || '').includes('Panduan Naik Tekstur'),
    'Repaired seoTitle from Gemini must take precedence over stale Notion property during recovery'
  );
});

test('P19. All 57 curated keywords remain unique, all 40 refined unused topics are crisp <= 6 words, and runtime selection enforces age-safe product slugs', async () => {
  const validSlugs = new Set(PRODUCTS_CATALOG_META.map((p) => p.slug));
  assert.equal(CURATED_KEYWORD_QUEUE.length, 57);

  const seen = new Set<string>();
  for (const item of CURATED_KEYWORD_QUEUE) {
    const key = item.focusKeyword.trim().toLowerCase();
    assert.ok(!seen.has(key), `Duplicate curated keyword: ${key}`);
    seen.add(key);

    for (const prod of item.suggestedProducts) {
      assert.ok(validSlugs.has(prod), `Invalid product slug "${prod}" on keyword "${key}"`);
    }
  }

  // Verify the 40 refined unused curated keywords (indices 15..24 and 27..56)
  const refinedItems = [
    ...CURATED_KEYWORD_QUEUE.slice(15, 25),
    ...CURATED_KEYWORD_QUEUE.slice(27),
  ];
  assert.equal(refinedItems.length, 40);

  for (const item of refinedItems) {
    const wc = item.focusKeyword.trim().split(/\s+/).filter(Boolean).length;
    assert.ok(wc >= 4 && wc <= 6, `Expected refined keyword "${item.focusKeyword}" to be 4-6 words, got ${wc}`);
    const ageMatches = (item.targetAge || '').match(/\d+/g);
    const minAge = ageMatches && ageMatches.length > 0 ? Math.min(...ageMatches.map(Number)) : 6;
    if (minAge < 8) {
      const hasKremesan = item.suggestedProducts.some((p) => p.startsWith('kremesan-'));
      assert.equal(
        hasKremesan,
        false,
        `Refined keyword "${item.focusKeyword}" (targetAge ${item.targetAge}) must NOT suggest kremesan-* (<8M safety rule)`
      );
    }
  }

  // Runtime selection also strips kremesan-* if a legacy <8M keyword is selected
  const forcedLegacyUnder8 = await selectNextKeywordStrategy(
    [],
    [],
    'cara mengatasi bayi gtm saat tumbuh gigi secara lembut'
  );
  assert.ok(forcedLegacyUnder8);
  assert.equal(
    forcedLegacyUnder8.suggestedProducts.some((p) => p.startsWith('kremesan-')),
    false,
    'Runtime keyword brief for 6-18M must strip kremesan-* products'
  );
});

test('P20. Self-replenishing keyword engine triggers at <= 15 remaining topics, enforces safety/anti-cannibalization filters, persists to store, and surfaces in /api/automation/status', async () => {
  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  const prevCron = process.env.CRON_SECRET;
  const prevKey = process.env.NOTION_API_KEY;
  const prevDb = process.env.NOTION_DATABASE_ID;
  process.env.CRON_SECRET = 'sec_kw_replenish_test';
  delete process.env.NOTION_API_KEY;
  delete process.env.NOTION_DATABASE_ID;

  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify(
      {
        logs: [],
        usedKeywords: [],
        discoveredKeywords: [],
        keywordReplenishMeta: {},
        localArticles: [],
        completedSchedules: {},
        manuscriptSnapshots: {},
      },
      null,
      2
    ),
    'utf-8'
  );

  try {
    // 1. Supply > 15 -> does NOT trigger Gemini
    let geminiCalls = 0;
    const sufficientRes = await ensureKeywordSupplyReplenished({
      existingArticles: [],
      usedKeywords: [],
      _testHooks: {
        skipTrendsFetch: true,
        generateContentFn: async () => {
          geminiCalls++;
          return { text: '{"topics":[]}' };
        },
      },
    });
    assert.equal(sufficientRes.triggered, false);
    assert.equal(sufficientRes.reason, 'supply_sufficient');
    assert.equal(geminiCalls, 0);

    // 2. Reduce remaining supply to 10 (<= 15 threshold) -> triggers Gemini & validates output
    const usedToLeave10 = [
      ...CURATED_KEYWORD_QUEUE.slice(0, CURATED_KEYWORD_QUEUE.length - 10).map((k) => k.focusKeyword),
      ...ADDITIONAL_PROBLEM_SOLVING_QUEUE.map((k) => k.focusKeyword),
      ...VALIDATED_SIMULATION_NEW_QUEUE.map((k) => k.focusKeyword),
    ];

    const selected = await selectNextKeywordStrategy([], usedToLeave10, undefined, {
      replenishThreshold: KEYWORD_REPLENISH_THRESHOLD,
      replenishHooks: {
        skipTrendsFetch: true,
        nowMs: Date.parse('2026-12-13T05:00:00.000Z'),
        generateContentFn: async () => {
          geminiCalls++;
          return {
            text: JSON.stringify({
              topics: [
                // Valid 6M+ topic, should strip kremesan-ikan-kembung & keep/fallback abon-*
                {
                  focusKeyword: 'resep sup oyong bihun ayam bayi',
                  secondaryKeywords: ['sup oyong mpasi 6 bulan', 'menu mpasi ringan bayi'],
                  category: 'Resep MPASI',
                  searchIntent: 'recipe',
                  targetAge: '6M+',
                  suggestedProducts: ['kremesan-ikan-kembung', 'abon-ayam'],
                  priority: 82,
                },
                // Rejected: high clinical risk (stunting)
                {
                  focusKeyword: 'cara mengatasi stunting anak usia dini',
                  secondaryKeywords: ['pencegahan stunting bayi'],
                  category: 'Nutrisi Bayi',
                  searchIntent: 'informational',
                  targetAge: '8M+',
                  suggestedProducts: ['kremesan-ikan-gabus'],
                  priority: 80,
                },
                // Rejected: disallowed word (madu)
                {
                  focusKeyword: 'bahaya madu untuk bayi enam bulan',
                  secondaryKeywords: ['keamanan madu bayi'],
                  category: 'Tips Bunda',
                  searchIntent: 'informational',
                  targetAge: '6M+',
                  suggestedProducts: ['abon-ayam'],
                  priority: 79,
                },
                // Valid 8M+ topic
                {
                  focusKeyword: 'cara mengolah brokoli kukus mpasi lembut',
                  secondaryKeywords: ['sayur hijau mpasi bayi', 'vitamin brokoli kukus'],
                  category: 'Resep MPASI',
                  searchIntent: 'how-to',
                  targetAge: '8M+',
                  suggestedProducts: ['kremesan-ikan-tenggiri', 'kremesan-teri-nasi'],
                  priority: 85,
                },
              ],
            }),
          };
        },
      },
    });

    assert.ok(selected, 'Must return a valid selected keyword brief');
    assert.equal(geminiCalls, 1, 'Must call Gemini once when remaining supply <= 15');

    const stored = JSON.parse(await fs.readFile(LOCAL_STORE_PATH, 'utf-8'));
    const savedDiscovered = stored.discoveredKeywords || [];
    assert.equal(savedDiscovered.length, 2, 'Only the 2 safe/non-clinical discovered keywords should persist');

    const labuItem = savedDiscovered.find((d: any) =>
      d.focusKeyword.includes('oyong bihun')
    );
    assert.ok(labuItem);
    assert.deepEqual(
      labuItem.suggestedProducts,
      ['abon-ayam'],
      'kremesan-* must be stripped from <8M discovered keywords'
    );

    // 3. Cooldown prevents immediate re-trigger on next check
    const cooldownRes = await ensureKeywordSupplyReplenished({
      existingArticles: [],
      usedKeywords: usedToLeave10,
      _testHooks: {
        skipTrendsFetch: true,
        nowMs: Date.parse('2026-12-13T05:30:00.000Z'), // 30 mins later (< 6h cooldown)
        generateContentFn: async () => {
          geminiCalls++;
          return { text: '{"topics":[]}' };
        },
      },
    });
    assert.equal(cooldownRes.triggered, false);
    assert.equal(cooldownRes.reason, 'cooldown_active');
    assert.equal(geminiCalls, 1, 'Cooldown must skip redundant Gemini discovery call');

    // 4. Tight budget reserves runtime for article generation instead of calling Gemini
    const budgetReservedRes = await ensureKeywordSupplyReplenished({
      existingArticles: [],
      usedKeywords: usedToLeave10,
      budgetMs: 5_000,
      _testHooks: {
        skipTrendsFetch: true,
        bypassCooldown: true,
        generateContentFn: async () => {
          geminiCalls++;
          return { text: '{"topics":[]}' };
        },
      },
    });
    assert.equal(budgetReservedRes.triggered, false);
    assert.equal(budgetReservedRes.reason, 'budget_reserved');
    assert.equal(geminiCalls, 1);

    // 5. Concurrent replenishment calls only trigger Gemini once (lock serializes stampede)
    let concurrentGeminiCalls = 0;
    let caller2GeminiCalls = 0;
    const [c1, c2] = await Promise.all([
      ensureKeywordSupplyReplenished({
        existingArticles: [],
        usedKeywords: usedToLeave10,
        _testHooks: {
          skipTrendsFetch: true,
          bypassCooldown: true,
          generateContentFn: async () => {
            concurrentGeminiCalls++;
            await new Promise((r) => setTimeout(r, 40));
            return {
              text: JSON.stringify({
                topics: [
                  {
                    focusKeyword: 'resep tim buncis daging giling bayi',
                    secondaryKeywords: ['tim buncis bayi', 'menu mpasi protein harian'],
                    category: 'Resep MPASI',
                    searchIntent: 'recipe',
                    targetAge: '6M+',
                    suggestedProducts: ['abon-ayam'],
                    priority: 81,
                  },
                ],
              }),
            };
          },
        },
      }),
      ensureKeywordSupplyReplenished({
        existingArticles: [],
        usedKeywords: usedToLeave10,
        _testHooks: {
          skipTrendsFetch: true,
          bypassCooldown: true,
          generateContentFn: async () => {
            concurrentGeminiCalls++;
            caller2GeminiCalls++;
            return { text: '{"topics":[]}' };
          },
        },
      }),
    ]);
    assert.equal(concurrentGeminiCalls, 1, 'Lock must prevent concurrent Gemini replenishment calls');
    assert.equal(caller2GeminiCalls, 0, 'Locked concurrent caller must make 0 Gemini calls');
    assert.ok(
      c1.reason === 'replenish_locked' || c2.reason === 'replenish_locked',
      'Second concurrent caller must receive replenish_locked'
    );

    // 6. Status endpoint reflects discovered keywords & keywordSupply metadata
    const mockRes = createMockRes();
    await statusApiHandler(
      { method: 'GET', headers: { authorization: 'Bearer sec_kw_replenish_test' } },
      mockRes.res
    );
    assert.equal(mockRes.getStatus(), 200);
    const statusBody = mockRes.getBody();
    assert.equal(statusBody.keywordSupply.threshold, 15);
    assert.equal(statusBody.keywordSupply.curatedCount, 57);
    assert.equal(statusBody.keywordSupply.discoveredCount, 3);
    assert.ok(
      statusBody.keywordQueue.some(
        (k: any) =>
          k.focusKeyword === 'cara mengolah brokoli kukus mpasi lembut' &&
          k.researchSource === 'gemini_keyword_discovery'
      )
    );
    assert.ok(
      statusBody.keywordQueue.some(
        (k: any) =>
          k.focusKeyword === 'resep tim buncis daging giling bayi' &&
          k.researchSource === 'gemini_keyword_discovery'
      )
    );
  } finally {
    if (prevCron !== undefined) process.env.CRON_SECRET = prevCron;
    else delete process.env.CRON_SECRET;
    if (prevKey !== undefined) process.env.NOTION_API_KEY = prevKey;
    else delete process.env.NOTION_API_KEY;
    if (prevDb !== undefined) process.env.NOTION_DATABASE_ID = prevDb;
    else delete process.env.NOTION_DATABASE_ID;
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

test('P21. Category diversity balancing rotates pillars, avoids consecutive Resep MPASI streaks, and boosts underrepresented Parenting / Produk SobatBunda', async () => {
  const recentSkewed: ExistingArticleSummary[] = [
    {
      id: 'a1',
      title: 'Resep Mie Kuah Bayam Telur Balita',
      slug: 'resep-mie-kuah-bayam-telur-balita',
      status: 'Published',
      publishedDate: '2026-12-21',
      scheduledDate: '2026-12-21',
      category: 'Resep MPASI',
      tags: ['Resep'],
      plainExcerpt: '',
      source: 'notion',
    },
    {
      id: 'a2',
      title: 'Mengenal Karbohidrat Lokal Pengganti Nasi MPASI',
      slug: 'karbohidrat-lokal-pengganti-nasi-mpasi',
      status: 'Published',
      publishedDate: '2026-12-20',
      scheduledDate: '2026-12-20',
      category: 'Nutrisi Bayi',
      tags: ['Nutrisi'],
      plainExcerpt: '',
      source: 'notion',
    },
    {
      id: 'a3',
      title: 'Batas Aman Lama Simpan MPASI Matang di Kulkas',
      slug: 'lama-simpan-mpasi-matang-kulkas',
      status: 'Published',
      publishedDate: '2026-12-19',
      scheduledDate: '2026-12-19',
      category: 'Tips Bunda',
      tags: ['Tips'],
      plainExcerpt: '',
      source: 'notion',
    },
    {
      id: 'a4',
      title: 'Resep Perkedel Tahu Panggang MPASI 9 Bulan',
      slug: 'perkedel-tahu-panggang-mpasi',
      status: 'Published',
      publishedDate: '2026-12-18',
      scheduledDate: '2026-12-18',
      category: 'Resep MPASI',
      tags: ['Resep'],
      plainExcerpt: '',
      source: 'notion',
    },
    {
      id: 'a5',
      title: 'Menu Sarapan Cepat MPASI Abon Bayi',
      slug: 'menu-sarapan-cepat-mpasi-abon-bayi',
      status: 'Published',
      publishedDate: '2026-12-17',
      scheduledDate: '2026-12-17',
      category: 'Tips Bunda',
      tags: ['Tips'],
      plainExcerpt: '',
      source: 'notion',
    },
    {
      id: 'a6',
      title: 'Panduan Praktis Cara Mengukus Brokoli Wortel',
      slug: 'cara-mengukus-brokoli-wortel',
      status: 'Published',
      publishedDate: '2026-12-16',
      scheduledDate: '2026-12-16',
      category: 'Tips Bunda',
      tags: ['Tips'],
      plainExcerpt: '',
      source: 'notion',
    },
    {
      id: 'a7',
      title: 'Resep Bubur Jagung Manis Tahu Bayi',
      slug: 'resep-bubur-jagung-manis-tahu',
      status: 'Published',
      publishedDate: '2026-12-15',
      scheduledDate: '2026-12-15',
      category: 'Resep MPASI',
      tags: ['Resep'],
      plainExcerpt: '',
      source: 'notion',
    },
  ];

  // Empty/no-category catalogs must return 0 adjustment so existing priority order is untouched
  assert.equal(
    computeCategoryDiversityAdjustment(
      { category: 'Resep MPASI', focusKeyword: 'resep bubur ayam', searchIntent: 'recipe' },
      []
    ),
    0
  );

  // Back-to-back Resep MPASI should be strongly penalized while absent Parenting is boosted
  const resepAdj = computeCategoryDiversityAdjustment(
    { category: 'Resep MPASI', focusKeyword: 'resep tim daging kambing', searchIntent: 'recipe' },
    recentSkewed
  );
  const parentingAdj = computeCategoryDiversityAdjustment(
    { category: 'Parenting', focusKeyword: 'mengatasi picky eater balita 1 tahun', searchIntent: 'informational' },
    recentSkewed
  );
  const produkAdj = computeCategoryDiversityAdjustment(
    { category: 'Produk SobatBunda', focusKeyword: 'rotasi protein hewani menu mpasi bayi', searchIntent: 'how-to' },
    recentSkewed
  );
  assert.ok(resepAdj < -30, `Expected strong anti-streak penalty for Resep MPASI, got ${resepAdj}`);
  assert.ok(parentingAdj > 0, `Expected positive diversity boost for Parenting, got ${parentingAdj}`);
  assert.ok(produkAdj > 0, `Expected positive diversity boost for Produk SobatBunda, got ${produkAdj}`);

  // Drafts must not distort published category rotation
  const withDraftParenting: ExistingArticleSummary[] = [
    {
      id: 'draft-1',
      title: 'Draft Parenting Hold',
      slug: 'draft-parenting-hold',
      status: 'Draft',
      editorialStatus: 'Pending Editorial Review',
      publishedDate: '2026-12-22',
      category: 'Parenting',
      tags: [],
      plainExcerpt: '',
      source: 'notion',
    },
    ...recentSkewed,
  ];
  assert.equal(
    computeCategoryDiversityAdjustment(
      { category: 'Parenting', focusKeyword: 'rutinitas makan tenang', searchIntent: 'informational' },
      withDraftParenting
    ),
    parentingAdj
  );

  // Sequential selections must rotate across pillars without consecutive identical categories
  const simCatalog = [...recentSkewed];
  const used: string[] = [];
  const chosenCategories: string[] = [];
  for (let i = 0; i < 6; i++) {
    const picked = await selectNextKeywordStrategy(simCatalog, used, undefined, {
      skipReplenish: true,
      preferLowRisk: true,
      replenishHooks: { skipTrendsFetch: true },
    });
    assert.ok(picked, `Expected selection #${i + 1}`);
    chosenCategories.push(picked.category);
    used.push(picked.focusKeyword);
    simCatalog.unshift({
      id: `sim-${i}`,
      title: picked.focusKeyword,
      slug: picked.focusKeyword.replace(/\s+/g, '-'),
      status: 'Published',
      publishedDate: `2026-12-${22 + i}`,
      scheduledDate: `2026-12-${22 + i}`,
      category: picked.category,
      focusKeyword: picked.focusKeyword,
      tags: picked.secondaryKeywords,
      plainExcerpt: '',
      source: 'notion',
    });
  }

  assert.ok(
    chosenCategories[0] === 'Produk SobatBunda' || chosenCategories[0] === 'Parenting',
    `First pick after skew should rebalance to an absent pillar, got ${chosenCategories[0]}`
  );
  assert.ok(chosenCategories.slice(0, 3).includes('Parenting'), 'Rotation should surface Parenting early');
  assert.ok(chosenCategories.slice(0, 3).includes('Produk SobatBunda'), 'Rotation should surface Produk SobatBunda early');
  for (let i = 1; i < chosenCategories.length; i++) {
    assert.notEqual(
      chosenCategories[i],
      chosenCategories[i - 1],
      `Must not pick same category consecutively: ${chosenCategories.join(' -> ')}`
    );
  }
});

test('P22. Cindy infra recovery passing QC while deferred by occupied slot or disabled auto-publish does not consume retry attempts', async () => {
  const priorStore = await fs.readFile(LOCAL_STORE_PATH, 'utf-8').catch(() => null);
  const prevHybrid = process.env.HYBRID_EDITORIAL_ENABLED;
  const prevAuto = process.env.HYBRID_AUTO_PUBLISH_ENABLED;
  const cindyId = PRIORITY_INFRA_RECOVERY_PAGE_IDS[0];

  process.env.HYBRID_EDITORIAL_ENABLED = 'true';
  process.env.HYBRID_AUTO_PUBLISH_ENABLED = 'false';

  const healthyBody = makeParagraphs(620).join('\n\n');

  const mockPage = {
    id: cindyId,
    created_time: '2026-12-06T02:00:00.000Z',
    last_edited_time: '2026-12-08T01:02:00.000Z',
    properties: {
      Title: { title: [{ plain_text: 'Panduan Naik Tekstur MPASI 8 Bulan untuk Si Kecil' }] },
      Slug: { rich_text: [{ plain_text: 'panduan-naik-tekstur-mpasi-8-bulan' }] },
      Category: { select: { name: 'Tips Bunda' } },
      Status: { select: { name: 'Draft' } },
      'Editorial Status': { select: { name: 'QC Failed / Revision Needed' } },
      'Content Source': { select: { name: 'Human + AI Edited' } },
      'Medical Risk Level': { select: { name: 'Low' } },
      Author: { rich_text: [{ plain_text: 'Cindy' }] },
      'Focus Keyword': { rich_text: [{ plain_text: 'cara naik tekstur mpasi 8 bulan' }] },
      'Review Notes': { rich_text: [{ plain_text: 'Timeout pada model gemini sebelumnya.' }] },
    },
  };
  const mockBlocks = [
    {
      id: 'b-h2-1',
      type: 'heading_2',
      heading_2: { rich_text: [{ type: 'text', plain_text: 'Tahapan Naik Tekstur MPASI' }] },
    },
    {
      id: 'b-p-1',
      type: 'paragraph',
      paragraph: { rich_text: [{ type: 'text', plain_text: healthyBody }] },
    },
  ];

  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify({ logs: [], usedKeywords: [], localArticles: [], completedSchedules: {}, manuscriptSnapshots: {} }),
    'utf-8'
  );

  try {
    const res = await runDailyAutoPublish({
      ignoreToggle: true,
      skipBacklogRecovery: true,
      _testHooks: {
        nowFn: () => new Date('2026-12-21T02:00:00.000Z'),
        hybridEnabledOverride: true,
        manuscriptHooks: {
          fetchNotionPagesFn: async () => [mockPage],
          fetchNotionBlocksFn: async () => mockBlocks,
          fetchSchemaFn: async () => ({}),
          updateNotionPageFn: async ({ properties }) => {
            if (properties['Editorial Status']) {
              mockPage.properties['Editorial Status'] = properties['Editorial Status'];
            }
            return { ok: true, status: 200, lastEditedTime: '2026-12-21T02:00:05.000Z' };
          },
          appendNotionBlocksFn: async () => ({ ok: true, status: 200 }),
          deleteNotionBlockFn: async () => ({ ok: true, status: 200 }),
          snapshotStore: new Map(),
          lockStore: new Map(),
        },
        editorialHooks: {
          allowAutoPublishOverride: false,
          skipLiveNetworkChecks: true,
        },
        persistFn: async (_article, _status, _notes, _opts) => ({
          success: true,
          storageTarget: 'local-dev',
          notionPageId: 'ai-fallback-dec21',
        }),
        gemini: {
          skipLiveVerification: true,
          generateContentFn: async () => ({
            text: buildSafeTopicArticleJson({
              title: 'Panduan Naik Tekstur MPASI 8 Bulan agar Bayi Terampil Mengunyah',
              slug: 'panduan-naik-tekstur-mpasi-8-bulan-bayi',
              focusKeyword: 'naik tekstur mpasi delapan bulan',
            }),
          }),
        },
      },
    });

    assert.equal(res.ok, true);
    const stored = JSON.parse(await fs.readFile(LOCAL_STORE_PATH, 'utf-8'));
    const cindyLog = (stored.logs || []).find((l: any) => l.manuscriptPageId === cindyId);
    assert.ok(cindyLog, 'Expected run log for Cindy recovery attempt');
    assert.equal(cindyLog.medicalRiskLevel, 'Low');
    assert.equal(cindyLog.editorialStatus, 'Pending Editorial Review');
    assert.ok(
      (cindyLog.qcFailures || []).some((m: string) => m.includes('Lolos QC editorial (Low Risk)')),
      `Expected passing-QC supervised-mode note, got: ${(cindyLog.qcFailures || []).join('; ')}`
    );
    assert.equal(
      cindyLog.infraRecoveryAttempt,
      undefined,
      'Passing-QC manuscript deferred solely by HYBRID_AUTO_PUBLISH_ENABLED=false must NOT burn an infraRecoveryAttempt retry slot'
    );
  } finally {
    if (prevHybrid !== undefined) process.env.HYBRID_EDITORIAL_ENABLED = prevHybrid;
    else delete process.env.HYBRID_EDITORIAL_ENABLED;
    if (prevAuto !== undefined) process.env.HYBRID_AUTO_PUBLISH_ENABLED = prevAuto;
    else delete process.env.HYBRID_AUTO_PUBLISH_ENABLED;
    if (priorStore !== null) await fs.writeFile(LOCAL_STORE_PATH, priorStore, 'utf-8');
    else await fs.rm(LOCAL_STORE_PATH, { force: true }).catch(() => undefined);
  }
});

test('P23. Additional 50-item keyword bank uses natural Indonesian Google queries, stays within MPASI positioning, covers all 5 categories, is low clinical risk, age-safe, unique, and wired into getCombinedKeywordQueue()', () => {
  assert.equal(CURATED_KEYWORD_QUEUE.length, 57, 'Existing CURATED_KEYWORD_QUEUE count must remain 57');
  assert.equal(
    ADDITIONAL_PROBLEM_SOLVING_QUEUE.length,
    50,
    'ADDITIONAL_PROBLEM_SOLVING_QUEUE must contain exactly 50 topics'
  );
  assert.equal(
    VALIDATED_SIMULATION_NEW_QUEUE.length,
    26,
    'VALIDATED_SIMULATION_NEW_QUEUE must contain exactly 26 unique non-sensitive NEW simulation keywords'
  );
  assert.equal(
    HUMAN_REVIEW_KEYWORD_QUEUE.length,
    2,
    'HUMAN_REVIEW_KEYWORD_QUEUE must isolate the 2 sensitive NEW simulation keywords outside autopublish'
  );
  assert.equal(
    getCombinedKeywordQueue().length,
    133,
    'getCombinedKeywordQueue() must combine 57 curated + 50 additional + 26 validated simulation NEW topics'
  );
  const combinedSet = new Set(getCombinedKeywordQueue().map((k) => k.focusKeyword.trim().toLowerCase()));
  for (const hr of HUMAN_REVIEW_KEYWORD_QUEUE) {
    assert.equal(hr.requiresHumanReview, true);
    assert.equal(hr.reviewStatus, 'pending_human_review');
    assert.equal(
      combinedSet.has(hr.focusKeyword.trim().toLowerCase()),
      false,
      `Sensitive human-review keyword must NOT enter active autopublish pool: "${hr.focusKeyword}"`
    );
  }

  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const curatedNormalized = new Set(CURATED_KEYWORD_QUEUE.map((k) => norm(k.focusKeyword)));
  const seenAdditional = new Set<string>();
  const validSlugs = new Set(PRODUCTS_CATALOG_META.map((p) => p.slug));
  const categoryCounts = new Map<string, number>();

  for (const item of ADDITIONAL_PROBLEM_SOLVING_QUEUE) {
    const wc = item.focusKeyword.trim().split(/\s+/).length;
    assert.ok(wc >= 3 && wc <= 12, `Focus keyword should be a natural long-tail query (got ${wc} words): "${item.focusKeyword}"`);

    const nfk = norm(item.focusKeyword);
    assert.ok(!seenAdditional.has(nfk), `Duplicate focusKeyword in additional queue: "${item.focusKeyword}"`);
    seenAdditional.add(nfk);

    assert.ok(
      !curatedNormalized.has(nfk),
      `Additional keyword must not duplicate curated queue: "${item.focusKeyword}"`
    );

    const unnatural = detectUnnaturalKeywordPhrasing(item.focusKeyword);
    assert.equal(
      unnatural.filter((msg) => msg.includes('ringkasan topik buatan AI') || msg.includes('frasa kaku')).length,
      0,
      `Focus keyword must sound natural, not robotic AI summary: "${item.focusKeyword}" (${unnatural.join('; ')})`
    );

    assert.equal(
      isWithinSobatBundaPositioning(`${item.focusKeyword} ${item.secondaryKeywords.join(' ')}`),
      true,
      `Keyword must stay within SobatBunda MPASI/feeding positioning: "${item.focusKeyword}"`
    );

    assert.equal(
      isLowClinicalRiskTopic(`${item.focusKeyword} ${item.secondaryKeywords.join(' ')}`),
      true,
      `Additional keyword must be low clinical risk: "${item.focusKeyword}"`
    );

    const allowsUnder8m = /(^|\b)(6|7)(M|\s*bulan|-)/i.test(item.targetAge || '');
    for (const slug of item.suggestedProducts) {
      assert.ok(validSlugs.has(slug), `Unknown product slug "${slug}" on "${item.focusKeyword}"`);
      if (allowsUnder8m) {
        assert.ok(
          !slug.startsWith('kremesan-'),
          `Age-unsafe product "${slug}" for targetAge "${item.targetAge}" on "${item.focusKeyword}"`
        );
      }
    }

    categoryCounts.set(item.category, (categoryCounts.get(item.category) || 0) + 1);
  }

  for (const requiredCat of ['Parenting', 'Produk SobatBunda', 'Resep MPASI', 'Tips Bunda', 'Nutrisi Bayi']) {
    assert.ok(
      (categoryCounts.get(requiredCat) || 0) >= 3,
      `Additional queue must maintain balanced coverage for ${requiredCat} (got ${categoryCounts.get(requiredCat) || 0})`
    );
  }
});

test('P24. Semantic SEO Auditor & 12-check Autopublish Quality Gate enforce dynamic audit, cannibalization decisions, zero-fabrication metrics, and safety routing', () => {
  const existingCatalog: ExistingArticleSummary[] = [
    {
      id: 'ex-1',
      title: 'Cara Mengatasi Bayi GTM Saat Tumbuh Gigi Secara Lembut',
      slug: 'cara-mengatasi-bayi-gtm-saat-tumbuh-gigi',
      status: 'Published',
      category: 'Tips Bunda',
      focusKeyword: 'bayi gtm saat tumbuh gigi',
      tags: ['gtm', 'susah makan'],
      plainExcerpt: 'Panduan lembut menghadapi bayi GTM.',
      source: 'notion',
    },
    {
      id: 'ex-2',
      title: 'Cara Menaikkan Tekstur MPASI 8 Bulan agar Tidak Tersedak',
      slug: 'cara-menaikkan-tekstur-mpasi-8-bulan',
      status: 'Published',
      category: 'Tips Bunda',
      focusKeyword: 'cara menaikkan tekstur mpasi 8 bulan',
      tags: ['tekstur mpasi'],
      plainExcerpt: 'Tahapan naik tekstur MPASI.',
      source: 'notion',
    },
    {
      id: 'ex-3',
      title: 'Batas Aman Lama Simpan MPASI Matang di Kulkas',
      slug: 'lama-simpan-mpasi-matang-di-kulkas',
      status: 'Published',
      category: 'Tips Bunda',
      focusKeyword: 'lama simpan mpasi di kulkas',
      tags: ['penyimpanan mpasi'],
      plainExcerpt: 'Aturan suhu dan lama simpan MPASI.',
      source: 'notion',
    },
  ];

  const inv = auditExistingArticleInventory(existingCatalog);
  assert.equal(inv.totalPublishedArticles, 3, 'Inventory count must be computed dynamically, never hardcoded');
  assert.ok(inv.protectedClustersCovered.includes('GTM dan picky eater'));
  assert.ok(inv.protectedClustersCovered.includes('Naik tekstur MPASI'));
  assert.ok(inv.protectedClustersCovered.includes('Penyimpanan MPASI'));

  assert.equal(isHomepageOnlyReferenceUrl('https://www.who.int/'), true);
  assert.equal(isHomepageOnlyReferenceUrl('https://www.kemkes.go.id/id'), true);
  assert.equal(
    isHomepageOnlyReferenceUrl('https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi'),
    false
  );

  const batch = auditKeywordCandidates(
    [
      { primaryKeyword: 'cara agar anak mau makan tanpa hp', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 90 },
      { primaryKeyword: 'tips supaya anak mau makan tanpa nonton gadget', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 76 },
      { primaryKeyword: 'cara menaikkan tekstur mpasi bayi 9 bulan', category: 'Tips Bunda', targetAge: '9-12M', basePriorityScore: 80 },
      { primaryKeyword: 'beli abon bayi ayam kampung official store', category: 'Produk SobatBunda', targetAge: '6M+' },
      { primaryKeyword: 'cara mengatasi bayi bangun malam terus saat tidur', category: 'Parenting', targetAge: '6-18M' },
      { primaryKeyword: 'lepas ketergantungan gadget makan', category: 'Parenting', targetAge: '12-36M' },
      { primaryKeyword: 'cara mengenalkan alergen makanan saat mpasi', category: 'Nutrisi Bayi', targetAge: '6-12M' },
      {
        primaryKeyword: 'perbedaan abon bayi dengan abon biasa untuk dewasa',
        category: 'Produk SobatBunda',
        targetAge: '6-24M',
        advertiserCompetition: 'MEDIUM',
      },
    ],
    existingCatalog
  );

  const byKw = new Map(batch.recommendations.map((r) => [r.primaryKeyword, r]));

  // Zero-fabrication + separation of advertiserCompetition vs organic keywordDifficulty
  const diffRec = byKw.get('perbedaan abon bayi dengan abon biasa untuk dewasa')!;
  assert.equal(diffRec.contentDecision, 'NEW');
  assert.equal(diffRec.dataValidationStatus, 'Belum Tervalidasi');
  assert.equal(diffRec.monthlySearchVolume, null);
  assert.equal(diffRec.keywordDifficulty, null);
  assert.equal(diffRec.advertiserCompetition, 'MEDIUM');
  assert.equal(diffRec.searchIntent, 'Commercial Investigation');
  assert.ok(diffRec.recommendedInternalLinks.includes('/bandingkan'));

  // MERGE duplicate intent
  assert.equal(byKw.get('tips supaya anak mau makan tanpa nonton gadget')!.contentDecision, 'MERGE');
  // UPDATE age-swap protected cluster
  assert.equal(byKw.get('cara menaikkan tekstur mpasi bayi 9 bulan')!.contentDecision, 'UPDATE');
  // HOLD transactional / off-brand / AI-summary phrasing
  assert.equal(byKw.get('beli abon bayi ayam kampung official store')!.contentDecision, 'HOLD');
  assert.equal(byKw.get('beli abon bayi ayam kampung official store')!.recommendedDestinationUrl, '/shop/abon');
  assert.equal(byKw.get('cara mengatasi bayi bangun malam terus saat tidur')!.contentDecision, 'HOLD');
  assert.equal(byKw.get('lepas ketergantungan gadget makan')!.contentDecision, 'HOLD');
  // Sensitive allergy topic flagged for human review
  assert.equal(byKw.get('cara mengenalkan alergen makanan saat mpasi')!.requiresHumanReview, true);

  // Quality Gate checks
  const body = (kw: string) =>
    `<h2>Memahami ${kw}</h2>` +
    `<p>${`Saat mendampingi anak belajar makan, Bunda perlu membangun rutinitas tenang terkait ${kw} tanpa tekanan. Perhatikan kesiapan tekstur, variasi bahan segar, serta potensi reaksi alergi sesuai usia anak. `.repeat(6)}</p>` +
    `<p>${`Pendekatan konsisten di meja makan membantu si kecil merasa nyaman mencoba makanan baru setiap hari dengan pengawasan orang tua. Hindari memaksa anak menghabiskan porsi agar hubungan dengan makanan tetap positif dalam jangka panjang. `.repeat(6)}</p>` +
    `<h2>Langkah Praktis di Rumah</h2>` +
    `<p>${`Jadwal makan teratur dan porsi bertahap sesuai tanda lapar dan kenyang mendukung pengalaman makan yang sehat di rumah. Libatkan anak memilih warna alat makan sederhana agar suasana meja makan terasa menyenangkan. `.repeat(6)}</p>` +
    `<ul><li>Duduk konsisten tanpa distraksi layar HP.</li><li>Tawarkan porsi bertahap sesuai respons lapar dan kenyang.</li><li>Sesuaikan tekstur makanan dengan kesiapan mengunyah si kecil.</li></ul>` +
    `<h2>Panduan Lanjutan</h2>` +
    `<p>${`Untuk perbandingan varian lauk tabur, Bunda dapat mengecek halaman <a href="/bandingkan">perbandingan produk SobatBunda</a> dan <a href="/shop">katalog produk</a> sebagai referensi praktis di rumah. `.repeat(4)}</p>` +
    `<section class="article-references"><h2>Referensi</h2><ul><li><a href="https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi">IDAI</a></li></ul></section>`;

  const cleanArticle: Article = {
    id: 'qg-1',
    title: 'Cara Agar Anak Mau Makan Tanpa HP: Panduan Praktis untuk Bunda',
    slug: 'cara-agar-anak-mau-makan-tanpa-hp-panduan',
    category: 'Parenting',
    excerpt: 'Panduan hangat dan bertahap untuk membantu anak makan tenang tanpa layar HP.',
    publishedDate: '2026-12-21',
    status: 'Published',
    focusKeyword: 'cara agar anak mau makan tanpa hp',
    seoTitle: 'Cara Agar Anak Mau Makan Tanpa HP — SobatBunda',
    seoDescription: 'Panduan praktis cara agar anak mau makan tanpa HP secara bertahap dan tanpa drama di meja makan untuk Bunda di rumah.',
    coverImage: '/images/artikel-sample.jpg',
    coverImageAlt: 'Suasana meja makan keluarga yang tenang tanpa layar HP bersama anak',
    tags: ['makan tanpa hp', 'parenting'],
    contentHtml: body('cara agar anak mau makan tanpa hp'),
    author: 'Tim Editorial SobatBunda',
    readTime: '4 menit',
  };
  const specificRef = [
    {
      title: 'Pemberian MPASI',
      organization: 'IDAI',
      url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
    },
  ];

  assert.equal(
    evaluateAutopublishQualityGate({
      article: cleanArticle,
      references: specificRef,
      existingCatalog,
      contentDecision: 'NEW',
      searchIntent: 'Informational',
    }).routingQueue,
    'autopublish_queue'
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: cleanArticle,
      references: specificRef,
      existingCatalog,
      contentDecision: 'UPDATE',
      searchIntent: 'Informational',
    }).routingQueue,
    'update_existing_queue'
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: cleanArticle,
      references: specificRef,
      existingCatalog,
      contentDecision: 'MERGE',
      searchIntent: 'Informational',
    }).routingQueue,
    'merge_planning_queue'
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: cleanArticle,
      references: specificRef,
      existingCatalog,
      contentDecision: 'HOLD',
      searchIntent: 'Informational',
    }).routingQueue,
    'hold_manual_review'
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: {
        ...cleanArticle,
        category: 'Nutrisi Bayi',
        contentHtml: cleanArticle.contentHtml.replace(
          'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
          'https://www.who.int/'
        ),
      },
      references: [{ title: 'WHO', organization: 'WHO', url: 'https://www.who.int/' }],
      existingCatalog,
      contentDecision: 'NEW',
      searchIntent: 'Informational',
    }).canEnterAutopublishQueue,
    false
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: {
        ...cleanArticle,
        contentHtml: cleanArticle.contentHtml.replace(
          '<h2>Langkah Praktis',
          '<p>Produk SobatBunda pasti mencegah stunting dan menaikkan berat badan instan.</p><h2>Langkah Praktis'
        ),
      },
      references: specificRef,
      existingCatalog,
      contentDecision: 'NEW',
      searchIntent: 'Informational',
    }).routingQueue,
    'human_review_queue'
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: {
        ...cleanArticle,
        contentHtml: cleanArticle.contentHtml.replace('<h2>Langkah Praktis', '<p>TBD [isi di sini]</p><h2>Langkah Praktis'),
      },
      references: specificRef,
      existingCatalog,
      contentDecision: 'NEW',
      searchIntent: 'Informational',
    }).routingQueue,
    'revision_needed_queue'
  );
  assert.equal(
    evaluateAutopublishQualityGate({
      article: {
        ...cleanArticle,
        title: 'Rahasia Dokter yang Disembunyikan!! 100% Ampuh Agar Anak Makan',
      },
      references: specificRef,
      existingCatalog,
      contentDecision: 'NEW',
      searchIntent: 'Informational',
    }).routingQueue,
    'revision_needed_queue'
  );
});

test('P25. Direct slug/title/focusKeyword match never returns NEW, substance matching catches all 7 flagged overlaps, and human review flags cover muntah, mengemut, kesulitan menelan, sembelit, alergi, and tersedak', () => {
  const existing = [
    {
      id: 'l-1',
      title: 'Panduan Memilih Abon Bayi MPASI yang Aman Sejak Usia 6 Bulan',
      slug: 'panduan-memilih-abon-bayi-mpasi-yang-aman-sejak-usia-6-bulan',
      status: 'Published',
      category: 'Produk SobatBunda',
      focusKeyword: '', // Intentionally missing to verify slug/title fallback guard
      tags: ['abon bayi'],
      plainExcerpt: 'Ketahui ciri abon bayi berkualitas dan aman tanpa pengawet sebagai taburan MPASI 6 bulan.',
      contentHtml: '<h2>Pentingnya Memilih Taburan MPASI yang Tepat Sejak Usia 6 Bulan</h2><p>Tips memilih abon bayi aman.</p>',
      source: 'notion' as const,
    },
    {
      id: 'l-2',
      title: 'Panduan Lengkap Takaran Porsi Gizi MPASI 7 Bulan Sesuai Standar WHO',
      slug: 'takaran-porsi-gizi-mpasi-7-bulan',
      status: 'Published',
      category: 'Nutrisi Bayi',
      focusKeyword: '',
      tags: ['porsi mpasi'],
      plainExcerpt: 'Ketahui takaran porsi gizi mpasi 7 bulan yang tepat sesuai panduan WHO.',
      contentHtml: '<h2>Panduan WHO Porsi Bayi dan Konsistensi Tekstur Makanan</h2><p>Takaran porsi harian.</p>',
      source: 'notion' as const,
    },
    {
      id: 'l-3',
      title: 'Membangun Suasana Meja Makan Hangat Tanpa Layar Gadget: Kunci Si Kecil Menikmati Makanan',
      slug: 'suasana-meja-makan-hangat-tanpa-gadget-dan-layar',
      status: 'Published',
      category: 'Parenting',
      focusKeyword: '',
      tags: ['makan tanpa gadget'],
      plainExcerpt: 'Tips membangun suasana meja makan hangat tanpa layar gadget.',
      contentHtml:
        '<h2>Apa yang Terjadi pada Otak Anak Saat Makan Sambil Menatap Layar</h2>' +
        '<h2>Langkah Bertahap Transisi Menuju Meja Makan Bebas Layar</h2>' +
        '<p>Hindari layar, gadget, dan ponsel saat makan bersama si kecil di rumah.</p>',
      source: 'notion' as const,
    },
    {
      id: 'l-4',
      title: 'Menyiapkan Suasana Makan yang Tenang & Menyenangkan di Rumah',
      slug: 'menyiapkan-suasana-makan-yang-tenang-di-rumah',
      status: 'Published',
      category: 'Parenting',
      focusKeyword: '',
      tags: ['rutinitas makan'],
      plainExcerpt: 'Simak langkah-langkah sederhana membangun rutinitas meja makan yang hangat bagi keluarga.',
      contentHtml: '<h2>Fokus pada Kebersamaan, Bukan Kesempurnaan</h2><p>Rutinitas makan tenang bersama keluarga.</p>',
      source: 'notion' as const,
    },
    {
      id: 'l-5',
      title: 'Pentingnya Protein Hewani & Cara Menyimpan Taburan MPASI Agar Tetap Terjaga',
      slug: 'cara-menyimpan-stok-taburan-mpasi-di-rumah',
      status: 'Published',
      category: 'Tips Bunda',
      focusKeyword: '',
      tags: ['penyimpanan'],
      plainExcerpt: 'Panduan cara menyimpan Kremesan Bayi dan Abon agar kualitas dan kerenyahannya tetap terjaga.',
      contentHtml: '<h2>Rapatkan Kembali Penutup Kemasan</h2><p>Gunakan sendok bersih dan kering untuk mengambil abon bayi.</p>',
      source: 'notion' as const,
    },
    {
      id: 'l-6',
      title: 'Cara Menaikkan Tekstur MPASI 8 Bulan agar Bayi Tidak Tersedak',
      slug: 'cara-menaikkan-tekstur-mpasi-8-bulan-agar-tidak-tersedak',
      status: 'Published',
      category: 'Tips Bunda',
      focusKeyword: '',
      tags: ['tekstur mpasi'],
      plainExcerpt: 'Pahami transisi lumat ke cincang, cara melatih mengunyah, dan beda gagging vs tersedak.',
      contentHtml: '<h2>Memahami Perbedaan Gagging vs Tersedak Saat Bayi Belajar Mengunyah</h2><p>Tahap perkembangan mengunyah bayi.</p>',
      source: 'notion' as const,
    },
    {
      id: 'l-7',
      title: 'Ketika Si Kecil Mulai Pilih-Pilih Makanan: Catatan Hangat untuk Bunda',
      slug: 'ketika-si-kecil-mulai-pilih-pilih-makanan',
      status: 'Published',
      category: 'Parenting',
      focusKeyword: '',
      tags: ['picky eater'],
      plainExcerpt: 'Fase gerakan tutup mulut atau pilih-pilih menu sering membuat Bunda khawatir.',
      contentHtml: '<h2>Mengapa Anak Mulai Pilih-Pilih Makanan?</h2><h2>Kenalkan Kembali Makanan yang Ditolak</h2><p>Tips balita picky eater.</p>',
      source: 'notion' as const,
    },
  ];

  const batch = auditKeywordCandidates(
    [
      {
        primaryKeyword: 'panduan memilih abon bayi mpasi yang aman sejak usia 6 bulan',
        secondaryKeywords: ['ciri abon bayi berkualitas', 'abon tanpa pengawet', 'taburan mpasi 6 bulan'],
        category: 'Produk SobatBunda',
      },
      {
        primaryKeyword: 'takaran porsi gizi mpasi 7 bulan',
        secondaryKeywords: ['komposisi empat kuadran mpasi', 'panduan who porsi bayi'],
        category: 'Nutrisi Bayi',
      },
      {
        primaryKeyword: 'cara agar anak mau makan tanpa hp',
        secondaryKeywords: ['tips makan fokus tanpa gadget'],
        category: 'Parenting',
      },
      {
        primaryKeyword: 'rutinitas makan tenang bersama keluarga',
        secondaryKeywords: ['suasana makan nyaman'],
        category: 'Parenting',
      },
      {
        primaryKeyword: 'cara menyimpan abon bayi setelah kemasan dibuka',
        secondaryKeywords: ['simpan abon bayi tahan lama'],
        category: 'Produk SobatBunda',
      },
      {
        primaryKeyword: 'cara melatih bayi mengunyah makanan sesuai tahap perkembangan',
        secondaryKeywords: ['stimulasi oromotor bayi'],
        category: 'Tips Bunda',
      },
      {
        primaryKeyword: 'cara mengenalkan makanan baru untuk balita pemilih makanan',
        secondaryKeywords: ['strategi porsi kecil menu baru'],
        category: 'Parenting',
      },
    ],
    existing
  );

  const expectedTargets = new Map<string, string>([
    ['panduan memilih abon bayi mpasi yang aman sejak usia 6 bulan', '/artikel/panduan-memilih-abon-bayi-mpasi-yang-aman-sejak-usia-6-bulan'],
    ['takaran porsi gizi mpasi 7 bulan', '/artikel/takaran-porsi-gizi-mpasi-7-bulan'],
    ['cara agar anak mau makan tanpa hp', '/artikel/suasana-meja-makan-hangat-tanpa-gadget-dan-layar'],
    ['rutinitas makan tenang bersama keluarga', '/artikel/menyiapkan-suasana-makan-yang-tenang-di-rumah'],
    ['cara menyimpan abon bayi setelah kemasan dibuka', '/artikel/cara-menyimpan-stok-taburan-mpasi-di-rumah'],
    ['cara melatih bayi mengunyah makanan sesuai tahap perkembangan', '/artikel/cara-menaikkan-tekstur-mpasi-8-bulan-agar-tidak-tersedak'],
    ['cara mengenalkan makanan baru untuk balita pemilih makanan', '/artikel/ketika-si-kecil-mulai-pilih-pilih-makanan'],
  ]);

  for (const [kw, expectedUrl] of expectedTargets.entries()) {
    const rec = batch.recommendations.find((r) => r.primaryKeyword === kw);
    assert.ok(rec, `Missing recommendation for "${kw}"`);
    assert.notEqual(rec!.contentDecision, 'NEW', `Keyword "${kw}" must NEVER be classified as NEW`);
    assert.equal(rec!.contentDecision, 'UPDATE', `Keyword "${kw}" should route to UPDATE`);
    assert.equal(rec!.recommendedDestinationUrl, expectedUrl, `Wrong target URL for "${kw}"`);
  }

  // Verify all 6 clinical/safety human review categories trigger reliably
  const hrCases = [
    'penyebab bayi muntah saat mencoba makanan bertekstur',
    'penyebab anak mengemut makanan lama di mulut',
    'tanda bayi mengalami kesulitan menelan saat mpasi',
    'cara mengatasi sembelit awal mpasi bayi',
    'cara mengenalkan alergen makanan saat mpasi dengan aman',
    'cara mengenali bahaya tersedak saat bayi belajar finger food',
  ];
  for (const kw of hrCases) {
    assert.ok(
      detectHumanReviewRequirements(kw).length > 0,
      `Human review must be required for "${kw}"`
    );
  }

  // Distinct search intents must NOT be falsely MERGEd inside the active pool
  const distinctBatch = auditKeywordCandidates(
    [
      { primaryKeyword: 'cara menyiapkan mpasi saat menginap di hotel tanpa dapur', category: 'Tips Bunda', basePriorityScore: 86 },
      { primaryKeyword: 'ajak balita menyiapkan makan di dapur', category: 'Parenting', basePriorityScore: 70 },
      { primaryKeyword: 'cara mengatasi bayi menolak sendok saat awal makan', category: 'Parenting', basePriorityScore: 85 },
      { primaryKeyword: 'cara mengatasi sembelit awal mpasi bayi', category: 'Tips Bunda', basePriorityScore: 70 },
      { primaryKeyword: 'cara memilih wadah penyimpanan makanan bayi bebas bpa', category: 'Tips Bunda', basePriorityScore: 80 },
      { primaryKeyword: 'tips memilih wadah makan silikon bayi', category: 'Tips Bunda', basePriorityScore: 70 },
    ],
    []
  );
  for (const rec of distinctBatch.recommendations) {
    assert.equal(
      rec.contentDecision,
      'NEW',
      `Distinct-intent keyword "${rec.primaryKeyword}" must be NEW, got ${rec.contentDecision} (${rec.reasonForDecision})`
    );
  }
  const sembelitRec = distinctBatch.recommendations.find((r) => r.primaryKeyword === 'cara mengatasi sembelit awal mpasi bayi');
  assert.equal(sembelitRec?.requiresHumanReview, true, 'Sembelit topic must keep requiresHumanReview: true');
});





