import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { Article } from '../src/lib/articlesData.ts';
import {
  buildNotionImageProxyUrl,
  getArticleStockFallback,
  isLegacyLocalOrProductImageUrl,
  isStockFallbackCoverUrl,
  resolveArticleCoverImage,
  rewriteArticleHtmlImages,
  selectAuthoritativeCoverCandidate,
} from '../src/data/articleStockImages.ts';
import {
  areArticleListsEquivalent,
  computeArticleContentRevision,
  shouldAcceptIncomingArticles,
} from '../src/lib/articleFreshness.ts';
import { convertNotionBlocksToHtml } from '../src/lib/notion.ts';
import {
  buildInlineContentDisposition,
  buildSeoImageFilename,
  resolveArticleImageTitle,
} from '../src/lib/articleImageMeta.ts';
import {
  createResilientImageState,
  resolveResilientImageTransition,
} from '../src/components/ui/ResilientArticleImage.tsx';
import {
  clearNotionImageProxyCache,
  notionImageHandler,
  validateSafeImageUpstreamUrl,
  _notionImageProxyTestHooks,
} from '../server/editorial/notionImageProxy.ts';
import { notionWebhookHandler } from '../server/editorial/notionWebhook.ts';
import {
  computeArticlesEtag,
  getPublishedArticlesSnapshot,
  invalidatePublishedArticlesCache,
} from '../server/editorial/persistenceStore.ts';
import { renderSsrPageHtml } from '../server/editorial/ssrRenderer.ts';
import articlesHandler from '../api/articles.ts';

function makeMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: any;
  let ended = false;
  return {
    headers,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    get ended() {
      return ended;
    },
    setHeader(name: string, value: string | number) {
      headers[name.toLowerCase()] = String(value);
      return this;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: any) {
      body = payload;
      ended = true;
      return this;
    },
    send(payload: any) {
      body = payload;
      ended = true;
      return this;
    },
    end(payload?: any) {
      if (payload !== undefined) body = payload;
      ended = true;
      return this;
    },
  };
}

function makeArticle(overrides: Partial<Article> = {}): Article {
  const base: Article = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Panduan Tekstur MPASI 8 Bulan',
    slug: 'panduan-tekstur-mpasi-8-bulan',
    category: 'Tips MPASI',
    excerpt: 'Tips praktis menaikkan tekstur MPASI di usia 8 bulan tanpa drama.',
    coverImage: buildNotionImageProxyUrl({
      kind: 'page',
      id: '11111111-1111-4111-8111-111111111111',
      field: 'cover_image',
      version: 'abc12345',
    }),
    coverImageAlt: 'Foto mangkuk MPASI tekstur cincang halus',
    author: 'Tim Dapur SobatBunda',
    publishedDate: '2026-12-10',
    scheduledDate: '2026-12-10',
    updatedDate: '2026-12-15T09:00:00.000Z',
    lastEditedTime: '2026-12-15T09:00:00.000Z',
    readTime: '4 menit baca',
    featured: true,
    tags: ['MPASI 8 Bulan', 'Tekstur'],
    highlightedTip: 'Naikkan tekstur bertahap sesuai kesiapan oromotor bayi.',
    contentHtml: '<p>Paragraf awal artikel MPASI 8 bulan.</p>',
    status: 'Published',
    source: 'notion',
    seoTitle: 'Panduan Tekstur MPASI 8 Bulan — SobatBunda',
    seoDescription: 'Cara naik tekstur MPASI usia 8 bulan dengan aman.',
    focusKeyword: 'tekstur mpasi 8 bulan',
    relatedProductSlugs: ['kremesan-ikan-kembung'],
    ...overrides,
  };
  return {
    ...base,
    contentRevision: overrides.contentRevision ?? computeArticleContentRevision(base),
  };
}

const VALID_PAGE_ID = '11111111-1111-4111-8111-111111111111';
const VALID_BLOCK_ID = '22222222-2222-4222-8222-222222222222';
const SIGNED_NOTION_URL =
  'https://prod-files-secure.s3.us-west-2.amazonaws.com/ws-1/asset-1/cover.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=secret123';
const SIGNED_NOTION_URL_UPDATED =
  'https://prod-files-secure.s3.us-west-2.amazonaws.com/ws-1/asset-2/cover-new.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=secret456';

test('proxy cover URL is prioritized over stock fallback and never classified as legacy', () => {
  const proxyUrl = buildNotionImageProxyUrl({
    kind: 'page',
    id: VALID_PAGE_ID,
    field: 'cover_image',
    version: 'rev001',
  });
  const stockUrl = getArticleStockFallback('Tips MPASI');

  assert.equal(isStockFallbackCoverUrl(stockUrl), true);
  assert.equal(isStockFallbackCoverUrl(proxyUrl), false);
  assert.equal(isLegacyLocalOrProductImageUrl(proxyUrl), false);

  const selection = selectAuthoritativeCoverCandidate([stockUrl, proxyUrl, SIGNED_NOTION_URL]);
  assert.equal(selection.selectedUrl, proxyUrl);

  const resolved = resolveArticleCoverImage(proxyUrl, 'Tips MPASI', 'some-slug');
  assert.equal(resolved, proxyUrl);

  const html = rewriteArticleHtmlImages(
    `<figure><img src="${proxyUrl}" alt="Inline upload" /></figure>`,
    'Tips MPASI',
    'some-slug'
  );
  assert.ok(html.includes(proxyUrl));
});

test('convertNotionBlocksToHtml renders both external and uploaded Notion file inline images including nested layout containers', () => {
  const externalImg = 'https://cdn.example.com/mpasi/bubur.jpg';
  const html = convertNotionBlocksToHtml(
    [
      {
        id: '33333333-3333-4333-8333-333333333333',
        type: 'image',
        image: {
          type: 'external',
          external: { url: externalImg },
          caption: [{ plain_text: 'Bubur hangat' }],
        },
      },
      {
        id: VALID_BLOCK_ID,
        type: 'column_list',
        column_list: {},
        _children: [
          {
            id: '44444444-4444-4444-8444-444444444444',
            type: 'column',
            column: {},
            _children: [
              {
                id: '55555555-5555-4555-8555-555555555555',
                type: 'image',
                last_edited_time: '2026-12-20T10:00:00.000Z',
                image: {
                  type: 'file',
                  file: { url: SIGNED_NOTION_URL },
                  caption: [{ plain_text: 'Foto upload langsung' }],
                },
              },
            ],
          },
        ],
      },
    ],
    { pageLastEditedTime: '2026-12-20T10:00:00.000Z' }
  );

  assert.ok(html.includes(externalImg), 'Should include external inline image');
  assert.ok(
    html.includes('/api/notion-image?kind=block&amp;id=55555555-5555-4555-8555-555555555555') ||
      html.includes('/api/notion-image?kind=block&id=55555555-5555-4555-8555-555555555555'),
    'Should emit proxy URL for nested uploaded Notion image'
  );
  assert.equal(html.includes('X-Amz-Signature'), false, 'Must never expose signed S3 URL');
  assert.equal(html.includes('prod-files-secure.s3'), false, 'Must never expose raw Notion S3 host');
});

test('notionImageHandler enforces validation, eligibility, MIME checks, caching, and retry on expired URLs', async () => {
  const prevKey = process.env.NOTION_API_KEY;
  process.env.NOTION_API_KEY = 'secret_test_token';
  clearNotionImageProxyCache();

  // 1. Reject arbitrary URL query param
  {
    const res = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'page', id: VALID_PAGE_ID, url: 'https://evil.example/x.png' } },
      res
    );
    assert.equal(res.statusCode, 400);
    assert.ok(res.headers['cache-control'].includes('no-store'));
  }

  // 2. Reject invalid UUID & invalid kind
  {
    const res = makeMockRes();
    await notionImageHandler({ method: 'GET', query: { kind: 'page', id: '../etc/passwd' } }, res);
    assert.equal(res.statusCode, 400);

    const res2 = makeMockRes();
    await notionImageHandler({ method: 'GET', query: { kind: 'secret', id: VALID_PAGE_ID } }, res2);
    assert.equal(res2.statusCode, 400);
  }

  // 3. Reject private/metadata IP addresses
  {
    _notionImageProxyTestHooks.dnsLookupFn = async () => [{ address: '169.254.169.254', family: 4 }];
    const blocked = await validateSafeImageUpstreamUrl('https://metadata.example.com/latest');
    assert.equal(blocked.ok, false);
    const literalBlocked = await validateSafeImageUpstreamUrl('http://127.0.0.1:8080/admin.png');
    assert.equal(literalBlocked.ok, false);
    const localhostBlocked = await validateSafeImageUpstreamUrl('http://localhost/image.png');
    assert.equal(localhostBlocked.ok, false);
  }

  // Mock public DNS & upstream Notion + S3
  let activeCoverUrl = SIGNED_NOTION_URL;
  let activeMime = 'image/png';
  let activeBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  let activePageStatus = 'Published';
  let s3CallCount = 0;
  let expireFirstS3Attempt = false;

  _notionImageProxyTestHooks.dnsLookupFn = async () => [{ address: '52.218.192.10', family: 4 }];
  _notionImageProxyTestHooks.fetchFn = async (url) => {
    if (url.includes(`api.notion.com/v1/pages/${VALID_PAGE_ID}`)) {
      return new Response(
        JSON.stringify({
          id: VALID_PAGE_ID,
          properties: {
            Title: { title: [{ plain_text: 'Panduan MPASI Terbit' }] },
            Status: { select: { name: activePageStatus } },
            'Cover Image': {
              files: [{ type: 'file', file: { url: activeCoverUrl } }],
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes(`api.notion.com/v1/blocks/${VALID_BLOCK_ID}`)) {
      return new Response(
        JSON.stringify({
          id: VALID_BLOCK_ID,
          type: 'image',
          parent: { type: 'page_id', page_id: VALID_PAGE_ID },
          image: { type: 'file', file: { url: activeCoverUrl } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('prod-files-secure.s3')) {
      s3CallCount += 1;
      if (expireFirstS3Attempt) {
        expireFirstS3Attempt = false;
        activeCoverUrl = SIGNED_NOTION_URL_UPDATED;
        return new Response('Expired', { status: 403 });
      }
      return new Response(activeBytes, {
        status: 200,
        headers: { 'Content-Type': activeMime },
      });
    }
    return new Response('Not found', { status: 404 });
  };

  try {
    // 4. Draft page image returns 404
    activePageStatus = 'Draft';
    const draftRes = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'page', id: VALID_PAGE_ID, field: 'cover_image', v: 'v1' } },
      draftRes
    );
    assert.equal(draftRes.statusCode, 404);

    // Block under draft page also returns 404
    const draftBlockRes = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'block', id: VALID_BLOCK_ID, v: 'v1' } },
      draftBlockRes
    );
    assert.equal(draftBlockRes.statusCode, 404);

    // 5. Reject SVG / HTML MIME types
    activePageStatus = 'Published';
    activeMime = 'image/svg+xml';
    const svgRes = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'page', id: VALID_PAGE_ID, field: 'cover_image', v: 'v2' } },
      svgRes
    );
    assert.equal(svgRes.statusCode, 415);

    // 6. Stream valid raster image with safe headers & no leaked signed URL
    activeMime = 'image/png';
    const okRes = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'page', id: VALID_PAGE_ID, field: 'cover_image', v: 'v3' } },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.headers['content-type'], 'image/png');
    assert.equal(okRes.headers['x-content-type-options'], 'nosniff');
    assert.ok(okRes.headers['cache-control'].includes('public'));
    assert.equal(okRes.headers['location'], undefined);
    assert.ok(Buffer.isBuffer(okRes.body));
    assert.deepEqual(okRes.body, activeBytes);

    // 7. After cache clear, returns updated bytes
    const updatedBytes = Buffer.from([137, 80, 78, 71, 0, 0, 0, 1]);
    activeBytes = updatedBytes;
    activeCoverUrl = SIGNED_NOTION_URL_UPDATED;
    clearNotionImageProxyCache();
    const okRes2 = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'page', id: VALID_PAGE_ID, field: 'cover_image', v: 'v3' } },
      okRes2
    );
    assert.equal(okRes2.statusCode, 200);
    assert.deepEqual(okRes2.body, updatedBytes);

    // 8. Expired cached signed URL retries once and succeeds
    const callsBeforeRetry = s3CallCount;
    expireFirstS3Attempt = true;
    const retryRes = makeMockRes();
    await notionImageHandler(
      { method: 'GET', query: { kind: 'page', id: VALID_PAGE_ID, field: 'cover_image', v: 'v3' } },
      retryRes
    );
    assert.equal(retryRes.statusCode, 200);
    assert.ok(s3CallCount >= callsBeforeRetry + 2, 'Expected automatic retry with fresh signed URL');
  } finally {
    _notionImageProxyTestHooks.fetchFn = null;
    _notionImageProxyTestHooks.dnsLookupFn = null;
    clearNotionImageProxyCache();
    if (prevKey === undefined) delete process.env.NOTION_API_KEY;
    else process.env.NOTION_API_KEY = prevKey;
  }
});

test('ETag, contentRevision, equivalence, SEO, and SSR react to cover, alt text, inline image, and body edits', async () => {
  const v1 = makeArticle();
  const v2Cover = makeArticle({
    coverImage: buildNotionImageProxyUrl({
      kind: 'page',
      id: VALID_PAGE_ID,
      field: 'cover_image',
      version: 'newcover99',
    }),
    coverImageAlt: 'Foto baru mangkuk MPASI ayam kampung',
  });
  const v3InlineImg = makeArticle({
    contentHtml:
      '<p>Paragraf awal artikel MPASI 8 bulan.</p><figure><img src="/api/notion-image?kind=block&id=55555555-5555-4555-8555-555555555555&v=inline1" alt="Tekstur cincang" /></figure>',
  });
  const v4AltOnly = makeArticle({
    coverImageAlt: 'Alt text diperbarui',
  });
  const v5SameDayEdit = makeArticle({
    updatedDate: '2026-12-15T14:30:00.000Z',
    lastEditedTime: '2026-12-15T14:30:00.000Z',
  });

  // Equivalence checks
  assert.equal(areArticleListsEquivalent([v1], [v2Cover]), false);
  assert.equal(areArticleListsEquivalent([v1], [v3InlineImg]), false);
  assert.equal(areArticleListsEquivalent([v1], [v4AltOnly]), false);
  assert.equal(areArticleListsEquivalent([v1], [v5SameDayEdit]), false);

  // Content revision & ETag checks
  const etag1 = computeArticlesEtag([v1]);
  assert.notEqual(etag1, computeArticlesEtag([v2Cover]));
  assert.notEqual(etag1, computeArticlesEtag([v3InlineImg]));
  assert.notEqual(etag1, computeArticlesEtag([v4AltOnly]));
  assert.notEqual(etag1, computeArticlesEtag([v5SameDayEdit]));

  // Full-resolution same-day timestamp accepted even when generatedAtMs is equal
  assert.equal(
    shouldAcceptIncomingArticles({
      currentArticles: [v1],
      currentStatus: 'ready',
      currentGeneratedAtMs: 1000,
      incomingArticles: [v5SameDayEdit],
      incomingMeta: { generatedAtMs: 1000, isFallbackOnly: false },
    }),
    true
  );

  // SSR HTML emits og:image, og:image:alt, twitter:image, twitter:image:alt, and updated JSON-LD caption
  const ssr = await renderSsrPageHtml({
    routeUrl: `/artikel/${v2Cover.slug}`,
    snapshot: {
      articles: [v2Cover],
      generatedAtMs: Date.now(),
      generatedAtIso: new Date().toISOString(),
      latestEditionDate: '2026-12-10',
      etag: computeArticlesEtag([v2Cover]),
      cacheSource: 'notion',
      isFallbackOnly: false,
    },
  });
  assert.equal(ssr.statusCode, 200);
  assert.ok(ssr.html.includes('newcover99'));
  assert.ok(ssr.html.includes('og:image:alt'));
  assert.ok(ssr.html.includes('twitter:image:alt'));
  assert.ok(ssr.html.includes('Foto baru mangkuk MPASI ayam kampung'));
  assert.ok(ssr.seo?.ogImage.includes('newcover99'));
  assert.equal(ssr.seo?.ogImageAlt, 'Foto baru mangkuk MPASI ayam kampung');

  // ResilientArticleImage resets cleanly when coverImage changes to a newer proxy token
  const initialState = createResilientImageState(v1.coverImage, v1.category, v1.slug);
  const failedState = resolveResilientImageTransition(initialState, {
    type: 'load_error',
    maxRetries: 0,
    category: v1.category,
    slug: v1.slug,
  }).nextState;
  assert.equal(failedState.usingFallback, true);
  const recovered = resolveResilientImageTransition(failedState, {
    type: 'props_changed',
    coverImage: v2Cover.coverImage,
    category: v2Cover.category,
    slug: v2Cover.slug,
  });
  assert.equal(recovered.action, 'reset');
  assert.equal(recovered.nextState.activeSrc, v2Cover.coverImage);
  assert.equal(recovered.nextState.usingFallback, false);
});

test('webhook enforces HMAC signature, handles verification handshake safely, and /api/articles returns 200 on inline edit', async () => {
  const prevSecret = process.env.NOTION_WEBHOOK_SECRET;
  const prevVercel = process.env.VERCEL;
  const prevCron = process.env.CRON_SECRET;
  const prevAdmin = process.env.ADMIN_API_SECRET;

  try {
    // 1. Unsupported method rejected (PUT -> 405)
    const methodRes = makeMockRes();
    await notionWebhookHandler({ method: 'PUT', headers: {} }, methodRes);
    assert.equal(methodRes.statusCode, 405);
    assert.equal(methodRes.headers['allow'], 'GET, POST, DELETE');

    // 2. Verification handshake without secret acknowledges safely without echoing token,
    //    and stores token for authenticated GET retrieval only
    delete process.env.NOTION_WEBHOOK_SECRET;
    process.env.VERCEL = '1';
    process.env.ADMIN_API_SECRET = 'admin_test_secret_xyz';
    delete process.env.CRON_SECRET;

    const handshakePayload = JSON.stringify({ verification_token: 'super-secret-verify-token' });
    const handshakeRes = makeMockRes();
    await notionWebhookHandler(
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: Buffer.from(handshakePayload) },
      handshakeRes
    );
    assert.equal(handshakeRes.statusCode, 200);
    assert.equal(handshakeRes.body?.verificationReceived, true);
    assert.equal(handshakeRes.body?.invalidated, false);
    assert.equal(JSON.stringify(handshakeRes.body).includes('super-secret-verify-token'), false);

    // 2b. Unauthenticated GET cannot retrieve the verification token
    const unauthGetRes = makeMockRes();
    await notionWebhookHandler({ method: 'GET', headers: {} }, unauthGetRes);
    assert.equal(unauthGetRes.statusCode, 401);

    // 2c. Authenticated GET retrieves the pending verification token and ?consume=1 clears it
    const authGetRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'GET',
        query: { consume: '1' },
        headers: { authorization: 'Bearer admin_test_secret_xyz' },
      },
      authGetRes
    );
    assert.equal(authGetRes.statusCode, 200);
    assert.equal(authGetRes.body?.verificationTokenAvailable, true);
    assert.equal(authGetRes.body?.verificationToken, 'super-secret-verify-token');
    assert.equal(authGetRes.body?.consumed, true);

    // After consume, token is gone
    const authGetAfterConsume = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'GET',
        headers: { authorization: 'Bearer admin_test_secret_xyz' },
      },
      authGetAfterConsume
    );
    assert.equal(authGetAfterConsume.statusCode, 200);
    assert.equal(authGetAfterConsume.body?.verificationTokenAvailable, false);

    // Pre-parsed object body (if platform parsed JSON before handler) also works cleanly
    const parsedHandshakeRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { verification_token: 'parsed-verify-token-2' },
        rawBody: Buffer.alloc(0),
      },
      parsedHandshakeRes
    );
    assert.equal(parsedHandshakeRes.statusCode, 200);
    assert.equal(parsedHandshakeRes.body?.verificationReceived, true);
    assert.equal(JSON.stringify(parsedHandshakeRes.body).includes('parsed-verify-token-2'), false);

    // Authenticated DELETE clears pending token
    const deleteRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'DELETE',
        headers: { authorization: 'Bearer admin_test_secret_xyz' },
      },
      deleteRes
    );
    assert.equal(deleteRes.statusCode, 200);
    assert.equal(deleteRes.body?.cleared, true);

    // 3. Fails closed in production/Vercel when secrets are missing
    process.env.VERCEL = '1';
    delete process.env.CRON_SECRET;
    delete process.env.ADMIN_API_SECRET;
    const unauthProdRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: Buffer.from(JSON.stringify({ type: 'page.content_updated' })),
      },
      unauthProdRes
    );
    assert.equal(unauthProdRes.statusCode, 401);

    // 4. With NOTION_WEBHOOK_SECRET, invalid signature is rejected and valid HMAC invalidates cache
    process.env.NOTION_WEBHOOK_SECRET = 'whsec_test_12345';
    process.env.ADMIN_API_SECRET = 'admin_test_secret_xyz';

    // When secret is configured, GET reports configured=true and never returns a verification token
    const configuredGetRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'GET',
        headers: { authorization: 'Bearer admin_test_secret_xyz' },
      },
      configuredGetRes
    );
    assert.equal(configuredGetRes.statusCode, 200);
    assert.equal(configuredGetRes.body?.configured, true);
    assert.equal(configuredGetRes.body?.verificationTokenAvailable, false);
    assert.equal(configuredGetRes.body?.verificationToken, undefined);

    const eventBody = Buffer.from(JSON.stringify({ type: 'page.content_updated', entity: { id: VALID_PAGE_ID } }));

    const badSigRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-notion-signature': 'sha256=deadbeef',
        },
        body: eventBody,
      },
      badSigRes
    );
    assert.equal(badSigRes.statusCode, 401);

    const validSig = `sha256=${crypto
      .createHmac('sha256', 'whsec_test_12345')
      .update(eventBody)
      .digest('hex')}`;
    const goodSigRes = makeMockRes();
    await notionWebhookHandler(
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-notion-signature': validSig,
        },
        body: eventBody,
      },
      goodSigRes
    );
    assert.equal(goodSigRes.statusCode, 200);
    assert.equal(goodSigRes.body?.invalidated, true);

    // 5. /api/articles returns 200 (not stale 304) when client passes old ETag after inline edit
    await invalidatePublishedArticlesCache();
    const snap = await getPublishedArticlesSnapshot();
    const oldEtag = 'W/"articles-stale-old-etag"';
    const apiRes = makeMockRes();
    await articlesHandler(
      {
        method: 'GET',
        query: {},
        headers: { 'if-none-match': oldEtag },
      },
      apiRes
    );
    assert.equal(apiRes.statusCode, 200);
    assert.equal(apiRes.headers['etag'], snap.etag);
  } finally {
    if (prevSecret === undefined) delete process.env.NOTION_WEBHOOK_SECRET;
    else process.env.NOTION_WEBHOOK_SECRET = prevSecret;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevCron === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prevCron;
    if (prevAdmin === undefined) delete process.env.ADMIN_API_SECRET;
    else process.env.ADMIN_API_SECRET = prevAdmin;
  }
});

test('Redis cache self-heals when stored snapshot lacks contentRevision or contains expiring Notion URLs', async () => {
  const prevKvUrl = process.env.KV_REST_API_URL;
  const prevKvToken = process.env.KV_REST_API_TOKEN;
  const prevNotionKey = process.env.NOTION_API_KEY;
  const prevNotionDb = process.env.NOTION_DATABASE_ID;
  const originalFetch = globalThis.fetch;

  const freshProxyUrl = buildNotionImageProxyUrl({
    kind: 'page',
    id: VALID_PAGE_ID,
    field: 'cover_image',
    version: 'freshrev',
  });

  const legacyArticleWithoutRevision = {
    ...makeArticle({ coverImage: SIGNED_NOTION_URL }),
    contentRevision: undefined,
  };

  let kvDelCalled = false;
  let notionQueryCalled = false;

  try {
    process.env.KV_REST_API_URL = 'https://kv.example.test';
    process.env.KV_REST_API_TOKEN = 'kv_token';
    process.env.NOTION_API_KEY = 'notion_token';
    process.env.NOTION_DATABASE_ID = 'db_123';

    globalThis.fetch = (async (input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (url.startsWith('https://kv.example.test')) {
        const cmd = JSON.parse(String(init?.body || '[]'));
        if (cmd[0] === 'GET') {
          if (String(cmd[1]).includes('published_articles')) {
            return new Response(
              JSON.stringify({
                result: JSON.stringify({
                  articles: [legacyArticleWithoutRevision],
                  generatedAtMs: Date.now(), // brand-new timestamp, yet stale format!
                  generatedAtIso: new Date().toISOString(),
                  latestEditionDate: '2026-12-10',
                  etag: 'W/"old-legacy-etag"',
                  cacheSource: 'redis',
                  isFallbackOnly: false,
                }),
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          return new Response(JSON.stringify({ result: null }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (cmd[0] === 'DEL') {
          kvDelCalled = true;
        }
        return new Response(JSON.stringify({ result: 'OK' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('api.notion.com/v1/databases/db_123/query')) {
        notionQueryCalled = true;
        return new Response(
          JSON.stringify({
            results: [
              {
                id: VALID_PAGE_ID,
                created_time: '2026-12-10T01:00:00.000Z',
                last_edited_time: '2026-12-20T12:00:00.000Z',
                properties: {
                  Title: { title: [{ plain_text: 'Panduan Tekstur MPASI 8 Bulan' }] },
                  Slug: { rich_text: [{ plain_text: 'panduan-tekstur-mpasi-8-bulan' }] },
                  Status: { select: { name: 'Published' } },
                  Category: { select: { name: 'Tips MPASI' } },
                  Excerpt: { rich_text: [{ plain_text: 'Tips praktis menaikkan tekstur MPASI.' }] },
                  'Published Date': { date: { start: '2026-12-10' } },
                  'Cover Image': {
                    files: [{ type: 'file', file: { url: SIGNED_NOTION_URL_UPDATED } }],
                  },
                },
              },
            ],
            has_more: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes(`api.notion.com/v1/blocks/${VALID_PAGE_ID}/children`)) {
        return new Response(
          JSON.stringify({
            results: [
              {
                id: '66666666-6666-4666-8666-666666666666',
                type: 'paragraph',
                paragraph: {
                  rich_text: [{ plain_text: 'Isi artikel yang sudah diperbarui dari Notion.' }],
                },
              },
            ],
            has_more: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    }) as typeof fetch;

    await invalidatePublishedArticlesCache();
    assert.equal(kvDelCalled, true);

    const snapshot = await getPublishedArticlesSnapshot();
    assert.equal(notionQueryCalled, true, 'Stale-format Redis entry must trigger live Notion refresh');
    assert.equal(snapshot.cacheSource, 'notion');
    assert.equal(
      snapshot.articles[0].coverImage.startsWith('/api/notion-image?'),
      true,
      `Expected proxy cover URL instead of ${snapshot.articles[0].coverImage}`
    );
    assert.equal(Boolean(snapshot.articles[0].contentRevision), true);
    assert.equal(snapshot.articles[0].coverImage.includes('X-Amz-Signature'), false);
    assert.notEqual(snapshot.etag, 'W/"old-legacy-etag"');
    void freshProxyUrl;
  } finally {
    globalThis.fetch = originalFetch;
    await invalidatePublishedArticlesCache();
    if (prevKvUrl === undefined) delete process.env.KV_REST_API_URL;
    else process.env.KV_REST_API_URL = prevKvUrl;
    if (prevKvToken === undefined) delete process.env.KV_REST_API_TOKEN;
    else process.env.KV_REST_API_TOKEN = prevKvToken;
    if (prevNotionKey === undefined) delete process.env.NOTION_API_KEY;
    else process.env.NOTION_API_KEY = prevNotionKey;
    if (prevNotionDb === undefined) delete process.env.NOTION_DATABASE_ID;
    else process.env.NOTION_DATABASE_ID = prevNotionDb;
  }
});

test('blog image metadata: SEO filenames, inline Content-Disposition, hover titles, and blog-scoped SSR body class', async () => {
  // 1. SEO-friendly filename generation matching actual MIME type
  assert.equal(
    buildSeoImageFilename({
      slug: 'cara-mengatasi-bayi-susah-makan',
      mimeType: 'image/webp',
      preferSlug: true,
    }),
    'cara-mengatasi-bayi-susah-makan-sobatbunda.webp'
  );
  assert.equal(
    buildSeoImageFilename({
      imageMeta: 'Bubur Hangat Ikan Kembung!',
      mimeType: 'image/png',
    }),
    'bubur-hangat-ikan-kembung-sobatbunda.png'
  );
  assert.equal(
    buildSeoImageFilename({
      imageMeta: 'Foto/Bayi..MPASI.webp',
      mimeType: 'image/jpeg',
    }),
    'foto-bayi-mpasi-sobatbunda.jpg'
  );
  assert.equal(
    buildInlineContentDisposition('evil"\r\nX-Injected: 1.exe'),
    'inline; filename="artikel-sobatbunda.jpg"; filename*=UTF-8\'\'artikel-sobatbunda.jpg'
  );

  // 2. Separate native HTML title resolution (metadata -> caption -> article title)
  assert.equal(
    resolveArticleImageTitle({
      imageTitle: 'Judul Khusus Gambar',
      caption: 'Caption Gambar',
      articleTitle: 'Judul Artikel',
    }),
    'Judul Khusus Gambar'
  );
  assert.equal(
    resolveArticleImageTitle({
      caption: 'Tekstur bubur halus 6 bulan',
      articleTitle: 'Panduan MPASI',
    }),
    'Tekstur bubur halus 6 bulan'
  );
  assert.equal(
    resolveArticleImageTitle({
      caption: 'Ilustrasi Artikel SobatBunda',
      articleTitle: 'Panduan MPASI 6 Bulan',
    }),
    'Panduan MPASI 6 Bulan'
  );

  // 3. Notion inline image emits title, alt, lazy loading, and SEO filename query param
  const notionHtml = convertNotionBlocksToHtml(
    [
      {
        id: VALID_BLOCK_ID,
        type: 'image',
        last_edited_time: '2026-12-27T04:00:00.000Z',
        image: {
          type: 'file',
          file: { url: SIGNED_NOTION_URL },
          caption: [{ plain_text: 'Cara Mengatasi Bayi Susah Makan' }],
        },
      },
      {
        id: '66666666-6666-4666-8666-666666666666',
        type: 'image',
        image: {
          type: 'external',
          external: { url: 'https://cdn.example.com/mpasi/mangkuk.webp' },
          caption: [],
        },
      },
    ],
    {
      articleSlug: 'cara-mengatasi-bayi-susah-makan',
      articleTitle: 'Cara Mengatasi Bayi Susah Makan dengan Tenang',
    }
  );
  assert.ok(notionHtml.includes('title="Cara Mengatasi Bayi Susah Makan"'));
  assert.ok(notionHtml.includes('alt="Cara Mengatasi Bayi Susah Makan"'));
  assert.ok(notionHtml.includes('title="Cara Mengatasi Bayi Susah Makan dengan Tenang"'));
  assert.ok(notionHtml.includes('loading="lazy"'));
  assert.ok(notionHtml.includes('decoding="async"'));
  assert.ok(notionHtml.includes('filename=cara-mengatasi-bayi-susah-makan-sobatbunda'));

  // 4. Legacy HTML rewrite injects title from figcaption or articleTitle while preserving alt
  const rewritten = rewriteArticleHtmlImages(
    '<figure><img src="https://cdn.example.com/a.webp" alt="Alt A" loading="lazy" /><figcaption>Caption A</figcaption></figure>' +
      '<p><img src="/api/notion-image?kind=block&amp;id=55555555-5555-4555-8555-555555555555&amp;v=1" alt="Alt B" /></p>',
    'Tips Bunda',
    'cara-mengatasi-bayi-susah-makan',
    'Judul Fallback Artikel'
  );
  assert.ok(rewritten.includes('alt="Alt A"'));
  assert.ok(rewritten.includes('title="Caption A"'));
  assert.ok(rewritten.includes('alt="Alt B"'));
  assert.ok(rewritten.includes('title="Judul Fallback Artikel"'));
  assert.ok(rewritten.includes('/api/notion-image?kind=block&amp;id=55555555-5555-4555-8555-555555555555'));

  // 5. Proxy serves MIME-matched inline Content-Disposition and ignores unsafe filename params
  const prevKey = process.env.NOTION_API_KEY;
  process.env.NOTION_API_KEY = 'secret_test_token';
  clearNotionImageProxyCache();
  _notionImageProxyTestHooks.dnsLookupFn = async () => [{ address: '52.218.192.10', family: 4 }];
  _notionImageProxyTestHooks.fetchFn = async (url) => {
    if (url.includes(`api.notion.com/v1/pages/${VALID_PAGE_ID}`)) {
      return new Response(
        JSON.stringify({
          id: VALID_PAGE_ID,
          properties: {
            Title: { title: [{ plain_text: 'Cara Mengatasi Bayi Susah Makan' }] },
            Slug: { rich_text: [{ plain_text: 'cara-mengatasi-bayi-susah-makan' }] },
            Status: { select: { name: 'Published' } },
            'Cover Image': {
              files: [{ type: 'file', file: { url: SIGNED_NOTION_URL } }],
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('prod-files-secure.s3')) {
      return new Response(Buffer.from([0x52, 0x49, 0x46, 0x46]), {
        status: 200,
        headers: { 'Content-Type': 'image/webp' },
      });
    }
    return new Response('Not found', { status: 404 });
  };

  try {
    const proxyRes = makeMockRes();
    await notionImageHandler(
      {
        method: 'GET',
        query: {
          kind: 'page',
          id: VALID_PAGE_ID,
          field: 'cover_image',
          v: 'seo1',
        },
      },
      proxyRes
    );
    assert.equal(proxyRes.statusCode, 200);
    assert.equal(proxyRes.headers['content-type'], 'image/webp');
    assert.equal(
      proxyRes.headers['content-disposition'],
      'inline; filename="cara-mengatasi-bayi-susah-makan-sobatbunda.webp"; filename*=UTF-8\'\'cara-mengatasi-bayi-susah-makan-sobatbunda.webp'
    );

    // Unsafe filename param is ignored in favor of safe Notion-derived stem
    const unsafeRes = makeMockRes();
    await notionImageHandler(
      {
        method: 'GET',
        query: {
          kind: 'page',
          id: VALID_PAGE_ID,
          field: 'cover_image',
          v: 'seo1',
          filename: '../evil\r\nheader',
        },
      },
      unsafeRes
    );
    assert.equal(unsafeRes.statusCode, 200);
    assert.equal(
      unsafeRes.headers['content-disposition'],
      'inline; filename="cara-mengatasi-bayi-susah-makan-sobatbunda.webp"; filename*=UTF-8\'\'cara-mengatasi-bayi-susah-makan-sobatbunda.webp'
    );
  } finally {
    _notionImageProxyTestHooks.fetchFn = null;
    _notionImageProxyTestHooks.dnsLookupFn = null;
    clearNotionImageProxyCache();
    if (prevKey === undefined) delete process.env.NOTION_API_KEY;
    else process.env.NOTION_API_KEY = prevKey;
  }

  // 6. SSR adds blog-native-access body class strictly on /artikel and /artikel/* routes
  const sampleArticle = makeArticle({
    slug: 'cara-mengatasi-bayi-susah-makan',
    title: 'Cara Mengatasi Bayi Susah Makan',
    coverImageAlt: 'Deskripsi alt gambar terpisah',
    coverImageTitle: 'Judul hover khusus dari Notion',
  });
  const snapshot = {
    articles: [sampleArticle],
    etag: computeArticlesEtag([sampleArticle]),
    generatedAtMs: Date.now(),
    latestEditionDate: sampleArticle.publishedDate,
    isFallbackOnly: false,
    cacheSource: 'notion' as const,
  };

  const blogListSsr = await renderSsrPageHtml({ routeUrl: '/artikel', snapshot });
  assert.ok(/<body[^>]*blog-native-access/.test(blogListSsr.html));

  const blogDetailSsr = await renderSsrPageHtml({
    routeUrl: '/artikel/cara-mengatasi-bayi-susah-makan',
    snapshot,
  });
  assert.ok(/<body[^>]*blog-native-access/.test(blogDetailSsr.html));
  assert.ok(blogDetailSsr.html.includes('title="Judul hover khusus dari Notion"'));
  assert.ok(blogDetailSsr.html.includes('alt="Deskripsi alt gambar terpisah"'));

  const homeSsr = await renderSsrPageHtml({ routeUrl: '/', snapshot });
  assert.equal(/<body[^>]*blog-native-access/.test(homeSsr.html), false);
});

