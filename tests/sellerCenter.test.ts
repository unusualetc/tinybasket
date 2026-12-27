import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import {
  computeSellerCenterComparison,
  createEmptySellerCenterPeriod,
  createEmptySellerCenterSnapshot,
  type SellerCenterEvidenceRecord,
  type SellerCenterReportType,
} from '../src/lib/sellerCenterTypes.ts';
import {
  buildReviewFlags,
  computeSellerCenterSnapshot,
  dateRangesOverlap,
  extractPackageSize,
  matchCatalogProduct,
} from '../server/live/sellerCenterEngine.ts';
import {
  setSellerCenterExtractorOverrideForTests,
  type RawNormalizedSellerCenterExtraction,
} from '../server/live/sellerCenterExtractor.ts';
import { setSellerCenterStoreDirForTests } from '../server/live/sellerCenterStorage.ts';
import { resetUploadRateLimitForTests } from '../server/live/imageSecurity.ts';
import { createLiveChronicleRouter } from '../server/live/router.ts';
import { setLiveStoreDirForTests } from '../server/live/storage.ts';

function makeSyntheticPng(width: number, height: number, tag: number): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 2;
  const ihdrLen = Buffer.alloc(4);
  ihdrLen.writeUInt32BE(13, 0);
  const ihdrType = Buffer.from('IHDR', 'ascii');
  const ihdrCrc = Buffer.alloc(4);
  ihdrCrc.writeUInt32BE(tag >>> 0, 0);

  const payload = Buffer.from(
    `sc-fixture-${tag}-${crypto.createHash('md5').update(String(tag)).digest('hex')}`,
    'ascii'
  );
  const txtLen = Buffer.alloc(4);
  txtLen.writeUInt32BE(payload.length, 0);
  const txtType = Buffer.from('tEXt', 'ascii');
  const txtCrc = Buffer.alloc(4);

  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([
    signature,
    ihdrLen,
    ihdrType,
    ihdrData,
    ihdrCrc,
    txtLen,
    txtType,
    payload,
    txtCrc,
    iend,
  ]);
}

function makeEvidence(
  id: string,
  overrides: Partial<SellerCenterEvidenceRecord> = {}
): SellerCenterEvidenceRecord {
  const now = '2026-12-20T10:00:00.000Z';
  return {
    id,
    originalFilename: `${id}.png`,
    mimeType: 'image/png',
    sizeBytes: 1200,
    widthPx: 800,
    heightPx: 600,
    contentHash: crypto.createHash('sha256').update(id).digest('hex'),
    perceptualHash: '0'.repeat(16),
    storageProvider: 'local-dev',
    storageKey: `${id}.png`,
    redactedStorageKey: null,
    redactedMimeType: null,
    reportType: 'pra_uts',
    approvalStatus: 'approved',
    visibility: 'public_safe',
    hasPrivateInfo: false,
    period: createEmptySellerCenterPeriod(),
    products: [],
    storeHealth: null,
    extraction: null,
    reviewFlags: [],
    duplicateOfEvidenceId: null,
    nearDuplicateOfEvidenceId: null,
    notes: null,
    uploadedAtIso: now,
    updatedAtIso: now,
    approvedAtIso: now,
    ...overrides,
  };
}

function makeExtractionFixture(
  reportType: SellerCenterReportType,
  opts: Partial<{
    startDate: string | null;
    endDate: string | null;
    visitors: number | null;
    productViews: number | null;
    conversionRatePct: number | null;
    ordersShipped: number | null;
    gmvIdr: number | null;
    containsPrivateInfo: boolean;
    rawProducts: RawNormalizedSellerCenterExtraction['rawProducts'];
    rating: number | null;
    returnRatePct: number | null;
  }> = {}
): RawNormalizedSellerCenterExtraction {
  return {
    payload: {
      extractorVersion: '1.0.0-test',
      modelUsed: 'mock-test',
      extractedAtIso: new Date().toISOString(),
      secondaryPassUsed: false,
      detectedReportType: reportType,
      screenshotLegibility: 'clear',
      containsPrivateInfo: Boolean(opts.containsPrivateInfo),
      privateInfoNotes: opts.containsPrivateInfo ? ['Nomor telepon pembeli terlihat'] : [],
      rawPromptInjectionDetected: false,
      period: {
        startDate: opts.startDate ?? null,
        endDate: opts.endDate ?? null,
        visitors: opts.visitors ?? null,
        productViews: opts.productViews ?? null,
        conversionRatePct: opts.conversionRatePct ?? null,
        ordersShipped: opts.ordersShipped ?? null,
        gmvIdr: opts.gmvIdr ?? null,
      },
      products: [],
      storeHealth:
        opts.rating !== undefined || opts.returnRatePct !== undefined
          ? {
              rating: opts.rating ?? null,
              ratingScale: 5,
              reviewCount: null,
              returnRatePct: opts.returnRatePct ?? null,
              returnCount: null,
              totalOrdersForReturn: null,
            }
          : null,
      warnings: [],
      unparsedNotes: [],
    },
    rawProducts: opts.rawProducts ?? [],
  };
}

async function requestJson(
  serverUrl: string,
  method: string,
  routePath: string,
  opts?: { body?: unknown; token?: string }
): Promise<{ status: number; json: any; headers: http.IncomingHttpHeaders }> {
  const url = new URL(routePath, serverUrl);
  const bodyStr = opts?.body !== undefined ? JSON.stringify(opts.body) : undefined;
  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      {
        method,
        headers: {
          ...(bodyStr ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
          ...(opts?.token ? { Authorization: `Bearer ${opts.token}` } : {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let parsed: any = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            // keep text/binary indicator
          }
          resolve({ status: res.statusCode ?? 0, json: parsed, headers: res.headers });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

test('empty snapshot defaults to strictly null/empty state with zero fabricated numbers', () => {
  const snap = createEmptySellerCenterSnapshot();
  assert.equal(snap.hasApprovedData, false);
  assert.equal(snap.totalGmvIdr, null);
  assert.equal(snap.totalGmvSource, 'none');
  assert.equal(snap.praUts, null);
  assert.equal(snap.pascaUts, null);
  assert.equal(snap.fullSemester, null);
  assert.deepEqual(snap.bestsellers, []);
  assert.equal(snap.storeHealth, null);
  assert.deepEqual(snap.publicEvidence, []);
  for (const delta of Object.values(snap.comparisons)) {
    assert.equal(delta.direction, 'na');
    assert.equal(delta.label, 'N/A');
  }
});

test('computeSellerCenterComparison handles up, down, flat, zero baseline, missing values, and pp deltas', () => {
  const up = computeSellerCenterComparison(100, 150);
  assert.equal(up.direction, 'up');
  assert.equal(up.percentDelta, 50);
  assert.equal(up.label, '+50,0%');

  const down = computeSellerCenterComparison(200, 150);
  assert.equal(down.direction, 'down');
  assert.equal(down.percentDelta, -25);
  assert.equal(down.label, '-25,0%');

  const flat = computeSellerCenterComparison(100, 100);
  assert.equal(flat.direction, 'flat');
  assert.equal(flat.label, '0%');

  const zeroBase = computeSellerCenterComparison(0, 50);
  assert.equal(zeroBase.direction, 'na');
  assert.equal(zeroBase.percentDelta, null);

  const missing = computeSellerCenterComparison(null, 100);
  assert.equal(missing.direction, 'na');

  const ppUp = computeSellerCenterComparison(2.0, 3.5, { isPercentagePoint: true });
  assert.equal(ppUp.direction, 'up');
  assert.equal(ppUp.absoluteDelta, 1.5);
  assert.equal(ppUp.label, '+1,5 pp');

  const ppDown = computeSellerCenterComparison(4.0, 2.5, { isPercentagePoint: true });
  assert.equal(ppDown.direction, 'down');
  assert.equal(ppDown.label, '-1,5 pp');
});

test('extractPackageSize and matchCatalogProduct match valid MOMACY SKUs and flag unmatched items', () => {
  assert.equal(extractPackageSize('80 gr', 'Kremesan Ikan Kembung'), '80g');
  assert.equal(extractPackageSize(null, 'Abon Ayam Kampung 100g MPASI'), '100g');
  assert.equal(extractPackageSize('80g / 125g', 'Kremesan Bebek'), null);

  const exactKremesan = matchCatalogProduct('Kremesan Ikan Kembung MPASI Bayi', '125g');
  assert.equal(exactKremesan.matchedSlug, 'kremesan-ikan-kembung');
  assert.equal(exactKremesan.matchedSize, '125g');
  assert.equal(exactKremesan.matchConfidence, 'exact');

  const exactAbon = matchCatalogProduct('Abon Ikan Lele 50 gr', null);
  assert.equal(exactAbon.matchedSlug, 'abon-ikan-lele');
  assert.equal(exactAbon.matchedSize, '50g');
  assert.equal(exactAbon.matchConfidence, 'exact');

  const noSize = matchCatalogProduct('Kremesan Hati Ayam', null);
  assert.equal(noSize.matchedSlug, 'kremesan-hati-ayam');
  assert.equal(noSize.matchedSize, null);
  assert.equal(noSize.matchConfidence, 'high');

  const unmatched = matchCatalogProduct('Mainan Kayu Edukasi Balita', '200g');
  assert.equal(unmatched.matchedSlug, null);
  assert.equal(unmatched.matchConfidence, 'unmatched');
});

test('dateRangesOverlap and buildReviewFlags detect duplicates, overlaps, privacy, missing dates, and invalid ratios', () => {
  assert.equal(dateRangesOverlap('2026-10-01', '2026-10-15', '2026-10-15', '2026-10-30'), true);
  assert.equal(dateRangesOverlap('2026-10-01', '2026-10-14', '2026-10-15', '2026-10-30'), false);
  assert.equal(dateRangesOverlap('2026-10-01', null, '2026-10-01', '2026-10-30'), false);

  const existing = makeEvidence('sc-000000000001', {
    reportType: 'pra_uts',
    period: {
      ...createEmptySellerCenterPeriod(),
      startDate: '2026-10-01',
      endDate: '2026-10-20',
    },
  });

  const flags = buildReviewFlags({
    record: {
      id: 'sc-000000000002',
      reportType: 'pasca_uts',
      period: {
        ...createEmptySellerCenterPeriod(),
        startDate: '2026-10-15',
        endDate: '2026-11-10',
        visitors: 10,
        ordersShipped: 25,
      },
      products: [
        {
          id: 'sp-1',
          rawName: 'Barang Asing',
          rawSize: null,
          matchedSlug: null,
          matchedName: null,
          matchedSize: null,
          matchConfidence: 'unmatched',
          unitsSold: 3,
          gmvIdr: 50000,
          sourceEvidenceId: 'sc-000000000002',
        },
      ],
      hasPrivateInfo: true,
      redactedStorageKey: null,
      duplicateOfEvidenceId: 'sc-000000000001',
      promptInjection: true,
      legibility: 'partial',
    },
    existingRecords: [existing],
  });

  const codes = new Set(flags.map((f) => f.code));
  assert.ok(codes.has('duplicate_exact'));
  assert.ok(codes.has('overlap_period'));
  assert.ok(codes.has('private_info_unredacted'));
  assert.ok(codes.has('invalid_ratio'));
  assert.ok(codes.has('unmatched_product'));
  assert.ok(codes.has('prompt_injection'));
  assert.ok(codes.has('low_legibility'));

  const missingDateFlags = buildReviewFlags({
    record: {
      id: 'sc-000000000003',
      reportType: 'pra_uts',
      period: createEmptySellerCenterPeriod(),
      products: [],
      hasPrivateInfo: false,
    },
    existingRecords: [],
  });
  assert.ok(missingDateFlags.some((f) => f.code === 'missing_dates'));
});

test('computeSellerCenterSnapshot enforces anti-double-counting, bestseller ranking, and privacy filtering', () => {
  // Overlapping Pra-UTS and Pasca-UTS MUST refuse auto-summing Total GMV
  const overlapping = computeSellerCenterSnapshot([
    makeEvidence('sc-aaaaaaaaaaa1', {
      reportType: 'pra_uts',
      period: {
        startDate: '2026-10-01',
        endDate: '2026-10-25',
        visitors: 100,
        productViews: 400,
        conversionRatePct: 2.0,
        ordersShipped: 2,
        gmvIdr: 100000,
      },
    }),
    makeEvidence('sc-aaaaaaaaaaa2', {
      reportType: 'pasca_uts',
      period: {
        startDate: '2026-10-20',
        endDate: '2026-11-15',
        visitors: 200,
        productViews: 900,
        conversionRatePct: 3.5,
        ordersShipped: 7,
        gmvIdr: 350000,
      },
    }),
  ]);
  assert.equal(overlapping.totalGmvIdr, null);
  assert.equal(overlapping.totalGmvSource, 'none');
  assert.ok(overlapping.notes.length > 0);

  // Non-overlapping periods sum GMV accurately without summing visitors or averaging conversion
  const valid = computeSellerCenterSnapshot([
    makeEvidence('sc-bbbbbbbbbbb1', {
      reportType: 'pra_uts',
      approvedAtIso: '2026-11-01T10:00:00.000Z',
      period: {
        startDate: '2026-10-01',
        endDate: '2026-10-31',
        visitors: 200,
        productViews: 600,
        conversionRatePct: 2.5,
        ordersShipped: 5,
        gmvIdr: 250000,
      },
    }),
    makeEvidence('sc-bbbbbbbbbbb2', {
      reportType: 'pasca_uts',
      approvedAtIso: '2026-12-01T10:00:00.000Z',
      period: {
        startDate: '2026-11-01',
        endDate: '2026-11-30',
        visitors: 300,
        productViews: 1200,
        conversionRatePct: 4.0,
        ordersShipped: 12,
        gmvIdr: 750000,
      },
    }),
    makeEvidence('sc-bbbbbbbbbbb3', {
      reportType: 'product_performance',
      hasPrivateInfo: true,
      redactedStorageKey: null, // MUST NOT appear in publicEvidence!
      products: [
        {
          id: 'sp-1',
          rawName: 'Kremesan Ikan Kembung 80g',
          rawSize: '80g',
          matchedSlug: 'kremesan-ikan-kembung',
          matchedName: 'Kremesan Ikan Kembung',
          matchedSize: '80g',
          matchConfidence: 'exact',
          unitsSold: 8,
          gmvIdr: 400000,
          sourceEvidenceId: 'sc-bbbbbbbbbbb3',
        },
        {
          id: 'sp-2',
          rawName: 'Abon Ayam Kampung 50g',
          rawSize: '50g',
          matchedSlug: 'abon-ayam',
          matchedName: 'Abon Ayam Kampung',
          matchedSize: '50g',
          matchConfidence: 'exact',
          unitsSold: 12,
          gmvIdr: 500000,
          sourceEvidenceId: 'sc-bbbbbbbbbbb3',
        },
      ],
    }),
    makeEvidence('sc-bbbbbbbbbbb4', {
      reportType: 'store_health',
      approvalStatus: 'pending_review', // MUST NOT affect public snapshot!
      storeHealth: {
        rating: 4.9,
        ratingScale: 5,
        reviewCount: 50,
        returnRatePct: 0.5,
        returnCount: 1,
        totalOrdersForReturn: 200,
      },
    }),
  ]);

  assert.equal(valid.totalGmvIdr, 1000000);
  assert.equal(valid.totalGmvSource, 'sum_non_overlapping');
  assert.equal(valid.comparisons.visitors.percentDelta, 50);
  assert.equal(valid.comparisons.conversionRatePct.label, '+1,5 pp');
  assert.equal(valid.bestsellers.length, 2);
  assert.equal(valid.bestsellers[0].slug, 'abon-ayam');
  assert.equal(valid.bestsellers[0].rank, 1);
  assert.equal(valid.bestsellers[0].gmvSharePct, 50);
  assert.equal(valid.bestsellers[1].slug, 'kremesan-ikan-kembung');
  assert.equal(valid.bestsellers[1].rank, 2);
  assert.equal(valid.bestsellers[1].gmvSharePct, 40);
  assert.equal(valid.storeHealth, null);
  assert.equal(valid.publicEvidence.some((e) => e.id === 'sc-bbbbbbbbbbb3'), false);

  // Full semester takes precedence over Pra+Pasca sum
  const withFull = computeSellerCenterSnapshot([
    makeEvidence('sc-ccccccccccc1', {
      reportType: 'pra_uts',
      period: { ...createEmptySellerCenterPeriod(), startDate: '2026-10-01', endDate: '2026-10-31', gmvIdr: 250000 },
    }),
    makeEvidence('sc-ccccccccccc2', {
      reportType: 'full_semester',
      period: { ...createEmptySellerCenterPeriod(), startDate: '2026-10-01', endDate: '2026-12-15', gmvIdr: 1200000 },
    }),
  ]);
  assert.equal(withFull.totalGmvIdr, 1200000);
  assert.equal(withFull.totalGmvSource, 'full_semester');
});

test('Seller Center Express router enforces auth, redaction gate, approval lifecycle, and live projection updates', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-seller-center-test-'));
  const prevSecret = process.env.ADMIN_API_SECRET;
  process.env.ADMIN_API_SECRET = 'test-seller-center-secret-12345';
  setLiveStoreDirForTests(tmpDir);
  setSellerCenterStoreDirForTests(tmpDir);
  resetUploadRateLimitForTests();

  setSellerCenterExtractorOverrideForTests(async ({ reportTypeHint }) => {
    if (reportTypeHint === 'product_performance') {
      return makeExtractionFixture('product_performance', {
        containsPrivateInfo: true,
        rawProducts: [
          { rawName: 'Kremesan Teri Nasi 80g', rawSize: '80g', unitsSold: 15, gmvIdr: 450000 },
        ],
      });
    }
    return makeExtractionFixture('pra_uts', {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      visitors: 180,
      productViews: 520,
      conversionRatePct: 3.33,
      ordersShipped: 6,
      gmvIdr: 450000,
    });
  });

  const app = express();
  app.use('/api/live', createLiveChronicleRouter());
  const server = await new Promise<http.Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;
    const token = process.env.ADMIN_API_SECRET!;

    // 1. Public presentation starts strictly empty
    const initPub = await requestJson(baseUrl, 'GET', '/api/live/seller-center/presentation');
    assert.equal(initPub.status, 200);
    assert.equal(initPub.json.hasApprovedData, false);
    assert.equal(initPub.json.totalGmvIdr, null);

    // 2. Unauthenticated access to admin endpoints is rejected
    assert.equal((await requestJson(baseUrl, 'GET', '/api/live/seller-center/state')).status, 401);
    assert.equal(
      (
        await requestJson(baseUrl, 'POST', '/api/live/seller-center/upload', {
          body: { filename: 'x.png', dataBase64: makeSyntheticPng(800, 600, 1).toString('base64') },
        })
      ).status,
      401
    );

    // 3. Upload Pra-UTS screenshot as authenticated admin
    const praPng = makeSyntheticPng(800, 600, 101).toString('base64');
    const up1 = await requestJson(baseUrl, 'POST', '/api/live/seller-center/upload', {
      token,
      body: { filename: 'pra-uts.png', dataBase64: praPng, reportTypeHint: 'pra_uts' },
    });
    assert.equal(up1.status, 200);
    assert.equal(up1.json.results[0].ok, true);
    const praId: string = up1.json.results[0].evidence.id;

    // Duplicate exact upload returns duplicate: true
    const dup = await requestJson(baseUrl, 'POST', '/api/live/seller-center/upload', {
      token,
      body: { filename: 'pra-uts-copy.png', dataBase64: praPng, reportTypeHint: 'pra_uts' },
    });
    assert.equal(dup.status, 200);
    assert.equal(dup.json.results[0].duplicate, true);
    assert.equal(dup.json.results[0].evidence.id, praId);

    // Unapproved record must NOT leak into public presentation
    const stillEmpty = await requestJson(baseUrl, 'GET', '/api/live/seller-center/presentation');
    assert.equal(stillEmpty.json.hasApprovedData, false);

    // Approve + publish Pra-UTS
    const approve1 = await requestJson(baseUrl, 'PATCH', `/api/live/seller-center/evidence/${praId}`, {
      token,
      body: { approvalStatus: 'approved', visibility: 'public_safe' },
    });
    assert.equal(approve1.status, 200);

    const livePub1 = await requestJson(baseUrl, 'GET', '/api/live/seller-center/presentation');
    assert.equal(livePub1.json.hasApprovedData, true);
    assert.equal(livePub1.json.totalGmvIdr, 450000);
    assert.equal(livePub1.json.publicEvidence.length, 1);

    // 4. Upload sensitive product_performance screenshot — MUST block unredacted public exposure
    const prodPng = makeSyntheticPng(900, 700, 202).toString('base64');
    const up2 = await requestJson(baseUrl, 'POST', '/api/live/seller-center/upload', {
      token,
      body: { filename: 'produk.png', dataBase64: prodPng, reportTypeHint: 'product_performance' },
    });
    assert.equal(up2.status, 200);
    const prodId: string = up2.json.results[0].evidence.id;

    const blockedPublic = await requestJson(baseUrl, 'PATCH', `/api/live/seller-center/evidence/${prodId}`, {
      token,
      body: { visibility: 'public_safe' },
    });
    assert.equal(blockedPublic.status, 400);

    // Upload redacted image and approve
    const redactedPng = makeSyntheticPng(900, 700, 303).toString('base64');
    const publishRedacted = await requestJson(baseUrl, 'PATCH', `/api/live/seller-center/evidence/${prodId}`, {
      token,
      body: {
        approvalStatus: 'approved',
        visibility: 'public_safe',
        redactedDataBase64: redactedPng,
      },
    });
    assert.equal(publishRedacted.status, 200);

    const livePub2 = await requestJson(baseUrl, 'GET', '/api/live/seller-center/presentation');
    assert.equal(livePub2.json.bestsellers.length, 1);
    assert.equal(livePub2.json.bestsellers[0].slug, 'kremesan-teri-nasi');
    assert.equal(livePub2.json.bestsellers[0].gmvSharePct, 100);
    assert.equal(livePub2.json.publicEvidence.length, 2);

    const pubImgRes = await requestJson(baseUrl, 'GET', `/api/live/seller-center/public-image/${prodId}`);
    assert.equal(pubImgRes.status, 200);
    assert.equal(pubImgRes.headers['content-type'], 'image/png');

    // Delete cleans up record and removes from public snapshot
    const delRes = await requestJson(baseUrl, 'DELETE', `/api/live/seller-center/evidence/${prodId}`, {
      token,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.snapshot.bestsellers.length, 0);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    setSellerCenterExtractorOverrideForTests(null);
    setSellerCenterStoreDirForTests(null);
    setLiveStoreDirForTests(null);
    resetUploadRateLimitForTests();
    if (prevSecret === undefined) delete process.env.ADMIN_API_SECRET;
    else process.env.ADMIN_API_SECRET = prevSecret;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
