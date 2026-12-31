import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import {
  createEmptyMetricsMap,
  type LiveExtractionResult,
} from '../src/lib/liveChronicleTypes.ts';
import {
  getSessionSecretStatus,
  issueAdminSessionToken,
  verifyAdminSessionToken,
  verifyLiveAdminAuth,
} from '../server/live/auth.ts';
import { setExtractorOverrideForTests } from '../server/live/extractor.ts';
import { resetUploadRateLimitForTests } from '../server/live/imageSecurity.ts';
import { createLiveChronicleRouter } from '../server/live/router.ts';
import {
  buildBlobInboxListing,
  deleteEvidenceRecord,
  importFromBlobInbox,
  processUploadedEvidenceFile,
} from '../server/live/sessionEngine.ts';
import {
  BLOB_INBOX_PREFIX,
  extractStoreIdFromBlobToken,
  isAllowedInboxBlobUrl,
  readLiveStore,
  setBlobInboxProviderForTests,
  setLiveStoreDirForTests,
  validateBlobInboxPathname,
} from '../server/live/storage.ts';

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
    `blob-fixture-${tag}-${crypto.createHash('md5').update(String(tag)).digest('hex')}`,
    'ascii'
  );
  const txtLen = Buffer.alloc(4);
  txtLen.writeUInt32BE(payload.length, 0);
  const txtType = Buffer.from('tEXt', 'ascii');
  const txtCrc = Buffer.alloc(4);
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([signature, ihdrLen, ihdrType, ihdrData, ihdrCrc, txtLen, txtType, payload, txtCrc, iend]);
}

function makeExtraction(params: {
  evidenceId: string;
  date?: string | null;
  views?: number;
}): LiveExtractionResult {
  const metrics = createEmptyMetricsMap();
  if (typeof params.views === 'number') {
    metrics.views = {
      value: params.views,
      rawText: String(params.views),
      precision: 'exact',
      unit: 'count',
      sourceEvidenceId: params.evidenceId,
      extractionQuality: 'high',
    };
  }
  return {
    extractorVersion: 'test-v1',
    modelUsed: 'test-model',
    extractedAtIso: '2026-12-30T10:00:00.000Z',
    secondaryPassUsed: false,
    evidenceType: 'live_analysis_overview',
    languageDetected: 'id',
    screenshotLegibility: 'clear',
    containsPrivateAccountInfo: false,
    privateInfoNotes: [],
    identity: {
      broadcastDateIso: {
        value: params.date ?? null,
        rawText: params.date ?? null,
        precision: params.date ? 'exact' : 'unknown',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: params.date ? 'high' : 'missing',
      },
      startTimeLocal: {
        value: params.date ? '19:00' : null,
        rawText: params.date ? '19:00' : null,
        precision: params.date ? 'exact' : 'unknown',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: params.date ? 'high' : 'missing',
      },
      endTimeLocal: {
        value: null,
        rawText: null,
        precision: 'unknown',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: 'missing',
      },
      durationMinutes: {
        value: 45,
        rawText: '45m',
        precision: 'exact',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: 'high',
      },
      liveTitle: {
        value: 'Live SobatBunda Test',
        rawText: 'Live SobatBunda Test',
        precision: 'exact',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: 'high',
      },
      accountHandle: {
        value: '@sobatbunda',
        rawText: '@sobatbunda',
        precision: 'exact',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: 'high',
      },
      platformSessionId: {
        value: null,
        rawText: null,
        precision: 'unknown',
        sourceEvidenceId: params.evidenceId,
        extractionQuality: 'missing',
      },
    },
    metrics,
    demographics: null,
    unparsedNotes: [],
    warnings: [],
    rawPromptInjectionDetected: false,
    overallQualityScore: 88,
  };
}

async function withTempLiveEnv(fn: (dir: string) => Promise<void>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-blob-inbox-'));
  setLiveStoreDirForTests(dir);
  resetUploadRateLimitForTests();
  try {
    await fn(dir);
  } finally {
    setBlobInboxProviderForTests(null);
    setExtractorOverrideForTests(null);
    setLiveStoreDirForTests(null);
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('LIVE_SESSION_SECRET fails cleanly in production when missing and stays stable when set', () => {
  const prevLive = process.env.LIVE_SESSION_SECRET;
  const prevAdmin = process.env.ADMIN_API_SECRET;
  const prevVercel = process.env.VERCEL;
  const prevNodeEnv = process.env.NODE_ENV;

  try {
    delete process.env.LIVE_SESSION_SECRET;
    delete process.env.ADMIN_API_SECRET;
    process.env.VERCEL = '1';
    process.env.NODE_ENV = 'production';

    const status = getSessionSecretStatus();
    assert.equal(status.configured, false);
    assert.equal(status.source, 'missing');
    assert.match(status.message || '', /LIVE_SESSION_SECRET/);

    assert.throws(
      () => issueAdminSessionToken('live-admin'),
      (err: any) => err?.statusCode === 503 && err?.code === 'SESSION_SECRET_MISSING'
    );

    const authCheck = verifyLiveAdminAuth(
      { headers: { authorization: 'Bearer abc.def' } },
      null
    );
    assert.equal(authCheck.authorized, false);
    assert.equal(authCheck.statusCode, 503);
    assert.equal(authCheck.code, 'SESSION_SECRET_MISSING');

    // Now set stable LIVE_SESSION_SECRET
    process.env.LIVE_SESSION_SECRET = 'stable-prod-secret-for-test-123456';
    const configuredStatus = getSessionSecretStatus();
    assert.equal(configuredStatus.configured, true);
    assert.equal(configuredStatus.source, 'LIVE_SESSION_SECRET');

    const issued = issueAdminSessionToken('live-admin');
    assert.equal(verifyAdminSessionToken(issued.token), true);

    // Changing secret invalidates token deterministically
    process.env.LIVE_SESSION_SECRET = 'different-secret-abcdef';
    assert.equal(verifyAdminSessionToken(issued.token), false);
  } finally {
    if (prevLive === undefined) delete process.env.LIVE_SESSION_SECRET;
    else process.env.LIVE_SESSION_SECRET = prevLive;
    if (prevAdmin === undefined) delete process.env.ADMIN_API_SECRET;
    else process.env.ADMIN_API_SECRET = prevAdmin;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }
});

test('Blob folder pathname and URL validation strictly confine reads to configured store and live-chronicle/evidence/ prefix', () => {
  assert.equal(
    validateBlobInboxPathname('live-chronicle/evidence/WhatsApp Image 2026-12-31 at 09.22.59 (1).webp'),
    'live-chronicle/evidence/WhatsApp Image 2026-12-31 at 09.22.59 (1).webp'
  );
  assert.equal(
    validateBlobInboxPathname('live-chronicle/evidence/batch-1/shot.png'),
    'live-chronicle/evidence/batch-1/shot.png'
  );

  // Reject wrong prefixes, traversal, URLs, and non-images
  assert.throws(() => validateBlobInboxPathname('live-chronicle/inbox/abc.png'));
  assert.throws(() => validateBlobInboxPathname('live-chronicle/evidence/../other/abc.png'));
  assert.throws(() => validateBlobInboxPathname('live-chronicle/evidence/%2e%2e/secret.png'));
  assert.throws(() => validateBlobInboxPathname('https://evil.example/live-chronicle/evidence/a.png'));
  assert.throws(() => validateBlobInboxPathname('live-chronicle/evidence/'));
  assert.throws(() => validateBlobInboxPathname('live-chronicle/evidence/notes.txt'));

  const fakeToken = 'vercel_blob_rw_AbC123Store_secretValue';
  assert.equal(extractStoreIdFromBlobToken(fakeToken), 'abc123store');
  assert.equal(
    isAllowedInboxBlobUrl(
      'https://abc123store.private.blob.vercel-storage.com/live-chronicle/evidence/WhatsApp%20Image%202026-12-31%20at%2009.22.59%20(1).webp',
      fakeToken
    ),
    true
  );
  assert.equal(
    isAllowedInboxBlobUrl(
      'https://otherstore.private.blob.vercel-storage.com/live-chronicle/evidence/shot.png',
      fakeToken
    ),
    false
  );
  assert.equal(
    isAllowedInboxBlobUrl(
      'https://abc123store.private.blob.vercel-storage.com/live-chronicle/inbox/shot.png',
      fakeToken
    ),
    false
  );
  assert.equal(
    isAllowedInboxBlobUrl(
      'https://evil.example/live-chronicle/evidence/shot.png',
      fakeToken
    ),
    false
  );
});

test('Blob folder import reuses processUploadedEvidenceFile, skips redacted copies, detects existing storageKeys, deduplicates, avoids upload date fallback, and retries cleanly', async () => {
  await withTempLiveEnv(async () => {
    const imgWithDate = makeSyntheticPng(720, 1280, 101);
    const imgNoDate = makeSyntheticPng(720, 1280, 102);
    const imgFailThenRetry = makeSyntheticPng(720, 1280, 103);
    const redactedHex = 'a'.repeat(64);
    const directHash = crypto.createHash('sha256').update(imgWithDate).digest('hex');

    const files = new Map<string, { bytes: Buffer; uploadedAtIso: string; etag: string }>([
      [
        `${BLOB_INBOX_PREFIX}WhatsApp Image 2026-12-31 at 09.22.58.png`,
        { bytes: imgWithDate, uploadedAtIso: '2026-12-30T23:59:59.000Z', etag: 'e1' },
      ],
      [
        `${BLOB_INBOX_PREFIX}IMG_0001.png`,
        { bytes: imgNoDate, uploadedAtIso: '2026-12-30T23:59:59.000Z', etag: 'e2' },
      ],
      [
        `${BLOB_INBOX_PREFIX}flaky.png`,
        { bytes: imgFailThenRetry, uploadedAtIso: '2026-12-30T23:59:59.000Z', etag: 'e3' },
      ],
      [
        `${BLOB_INBOX_PREFIX}${redactedHex}-redacted.png`,
        { bytes: imgNoDate, uploadedAtIso: '2026-12-30T23:59:59.000Z', etag: 'e4' },
      ],
    ]);

    setBlobInboxProviderForTests({
      list: async ({ cursor, limit }) => {
        const all = Array.from(files.entries()).map(([pathname, info]) => ({
          pathname,
          sizeBytes: info.bytes.length,
          uploadedAtIso: info.uploadedAtIso,
          etag: info.etag,
        }));
        const start = cursor ? Number(cursor) : 0;
        const page = all.slice(start, start + limit);
        const next = start + page.length;
        return {
          objects: page,
          cursor: next < all.length ? String(next) : null,
          hasMore: next < all.length,
        };
      },
      readBytes: async (pathname) => {
        const found = files.get(pathname);
        if (!found) return null;
        return {
          bytes: found.bytes,
          contentType: 'image/png',
          sizeBytes: found.bytes.length,
          uploadedAtIso: found.uploadedAtIso,
          etag: found.etag,
        };
      },
    });

    let extractCalls = 0;
    let flakyShouldFail = true;
    setExtractorOverrideForTests(async ({ evidenceId, imageBytes }) => {
      extractCalls += 1;
      if (imageBytes.equals(imgWithDate)) {
        return makeExtraction({ evidenceId, date: '2026-12-16', views: 520 });
      }
      if (imageBytes.equals(imgNoDate)) {
        return makeExtraction({ evidenceId, date: null, views: 210 });
      }
      if (imageBytes.equals(imgFailThenRetry)) {
        if (flakyShouldFail) {
          throw new Error('Gemini timeout sementara');
        }
        return makeExtraction({ evidenceId, date: '2026-12-17', views: 340 });
      }
      return makeExtraction({ evidenceId, date: null });
    });

    // 1) Pagination check + redacted derivative MUST be skipped
    const page1 = await buildBlobInboxListing({ limit: 2 });
    assert.equal(page1.items.length, 2);
    assert.equal(page1.hasMore, true);
    assert.equal(page1.items[0].status, 'new');
    assert.equal(page1.prefix, 'live-chronicle/evidence/');

    const page2 = await buildBlobInboxListing({ cursor: page1.nextCursor, limit: 2 });
    assert.equal(page2.items.length, 1); // -redacted.png filtered out
    assert.equal(page2.hasMore, false);

    // 2) Pre-upload exact same image directly — system storageKey file shows as 'imported',
    // and WhatsApp-named duplicate MUST mark 'duplicate' without calling Gemini!
    await processUploadedEvidenceFile({ buffer: imgWithDate, originalFilename: 'direct-upload.png' });
    files.set(`${BLOB_INBOX_PREFIX}${directHash}.png`, {
      bytes: imgWithDate,
      uploadedAtIso: '2026-12-30T23:59:59.000Z',
      etag: 'e-direct',
    });
    const listWithExisting = await buildBlobInboxListing({ limit: 20 });
    const existingSysItem = listWithExisting.items.find((i) => i.pathname.endsWith(`${directHash}.png`));
    assert.equal(existingSysItem?.status, 'imported');

    const callsBeforeDup = extractCalls;
    const dupImport = await importFromBlobInbox({
      pathname: `${BLOB_INBOX_PREFIX}WhatsApp Image 2026-12-31 at 09.22.58.png`,
    });
    assert.equal(dupImport.outcome, 'duplicate');
    assert.equal(dupImport.item.status, 'duplicate');
    assert.equal(extractCalls, callsBeforeDup);

    // 3) Screenshot without internal date MUST NOT use Blob upload date (2026-12-30) and MUST be Needs Attention
    const noDateImport = await importFromBlobInbox({ pathname: `${BLOB_INBOX_PREFIX}IMG_0001.png` });
    assert.equal(noDateImport.outcome, 'imported');
    assert.equal(noDateImport.item.status, 'imported');
    assert.equal(noDateImport.item.needsAttention, true);
    assert.equal(noDateImport.evidence?.processingStatus, 'needs_attention');
    assert.equal(noDateImport.evidence?.dateNeedsConfirmation, true);
    assert.equal(noDateImport.session, null);
    assert.equal(noDateImport.evidence?.sourceBlobPathname, `${BLOB_INBOX_PREFIX}IMG_0001.png`);

    // 4) Failed extraction -> Failed status -> Retry -> Imported without orphan duplicate evidence
    const failedImport = await importFromBlobInbox({ pathname: `${BLOB_INBOX_PREFIX}flaky.png` });
    assert.equal(failedImport.outcome, 'failed');
    assert.equal(failedImport.item.status, 'failed');
    const failedEvidenceId = failedImport.evidence?.id;
    assert.ok(failedEvidenceId);

    flakyShouldFail = false;
    const retriedImport = await importFromBlobInbox({ pathname: `${BLOB_INBOX_PREFIX}flaky.png` });
    assert.equal(retriedImport.outcome, 'imported');
    assert.equal(retriedImport.item.status, 'imported');
    assert.equal(retriedImport.evidence?.id, failedEvidenceId);
    assert.equal(retriedImport.session?.broadcastDateIso, '2026-12-17');

    // 5) Deleting evidence MUST NOT delete the source Blob object
    await deleteEvidenceRecord(noDateImport.evidence!.id);
    assert.equal(files.has(`${BLOB_INBOX_PREFIX}IMG_0001.png`), true);

    const storeAfter = await readLiveStore();
    assert.equal(
      storeAfter.evidence.filter((e) => e.id === failedEvidenceId).length,
      1
    );
  });
});

test('Blob folder HTTP endpoints enforce admin auth, block external URLs, and strip sensitive paths', async () => {
  const prevSecret = process.env.LIVE_SESSION_SECRET;
  process.env.LIVE_SESSION_SECRET = 'http-test-stable-secret-98765';

  await withTempLiveEnv(async () => {
    const png = makeSyntheticPng(400, 700, 202);
    const targetPath = `${BLOB_INBOX_PREFIX}WhatsApp Image 2026-12-31 at 09.22.59 (1).png`;
    setBlobInboxProviderForTests({
      list: async () => ({
        objects: [
          {
            pathname: targetPath,
            sizeBytes: png.length,
            uploadedAtIso: '2026-12-30T12:00:00.000Z',
            etag: 'etag-ok',
          },
        ],
        cursor: null,
        hasMore: false,
      }),
      readBytes: async (p) =>
        p === targetPath
          ? {
              bytes: png,
              contentType: 'image/png',
              sizeBytes: png.length,
              uploadedAtIso: '2026-12-30T12:00:00.000Z',
              etag: 'etag-ok',
            }
          : null,
    });
    setExtractorOverrideForTests(async ({ evidenceId }) =>
      makeExtraction({ evidenceId, date: '2026-12-18', views: 888 })
    );

    const app = express();
    app.use('/api/live', createLiveChronicleRouter());
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}/api/live`;

    try {
      // Unauthenticated requests MUST fail with 401
      const unauthList = await fetch(`${base}/blob-inbox`);
      assert.equal(unauthList.status, 401);
      const unauthThumb = await fetch(
        `${base}/blob-inbox/thumbnail?pathname=${encodeURIComponent(targetPath)}`
      );
      assert.equal(unauthThumb.status, 401);
      const unauthImport = await fetch(`${base}/blob-inbox/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pathname: targetPath }),
      });
      assert.equal(unauthImport.status, 401);

      const { token } = issueAdminSessionToken('live-admin');
      const authHeaders = { Authorization: `Bearer ${token}` };

      // External URL / prefix overrides MUST fail with 400
      const badPrefix = await fetch(`${base}/blob-inbox?prefix=other/`, { headers: authHeaders });
      assert.equal(badPrefix.status, 400);
      const badThumb = await fetch(
        `${base}/blob-inbox/thumbnail?url=${encodeURIComponent('https://evil.example/x.png')}`,
        { headers: authHeaders }
      );
      assert.equal(badThumb.status, 400);
      const badImportUrl = await fetch(`${base}/blob-inbox/import`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://evil.example/x.png', pathname: targetPath }),
      });
      assert.equal(badImportUrl.status, 400);

      // Authenticated list succeeds
      const listRes = await fetch(`${base}/blob-inbox`, { headers: authHeaders });
      assert.equal(listRes.status, 200);
      const listJson = await listRes.json();
      assert.equal(listJson.items.length, 1);
      assert.equal(listJson.prefix, 'live-chronicle/evidence/');

      // Authenticated thumbnail serves private image bytes
      const thumbRes = await fetch(`${base}/blob-inbox/thumbnail?pathname=${encodeURIComponent(targetPath)}`, {
        headers: authHeaders,
      });
      assert.equal(thumbRes.status, 200);
      assert.match(thumbRes.headers.get('cache-control') || '', /private/);
      assert.equal(thumbRes.headers.get('content-type'), 'image/png');

      // Authenticated import succeeds and strips internal storage keys
      const importRes = await fetch(`${base}/blob-inbox/import`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ pathname: targetPath }),
      });
      assert.equal(importRes.status, 200);
      const importJson = await importRes.json();
      assert.equal(importJson.outcome, 'imported');
      assert.equal(importJson.evidence.storageKey, undefined);
      assert.equal(importJson.evidence.sourceBlobPathname, undefined);
      assert.equal(importJson.session.broadcastDateIso, '2026-12-18');
    } finally {
      server.close();
      if (prevSecret === undefined) delete process.env.LIVE_SESSION_SECRET;
      else process.env.LIVE_SESSION_SECRET = prevSecret;
    }
  });
});
