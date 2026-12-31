import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import { issueAdminSessionToken } from '../server/live/auth.ts';
import {
  detectGeminiQuotaError,
  setExtractorOverrideForTests,
} from '../server/live/extractor.ts';
import { resetUploadRateLimitForTests } from '../server/live/imageSecurity.ts';
import { createLiveChronicleRouter } from '../server/live/router.ts';
import {
  attachEvidenceBatchToSession,
  buildPresentationSnapshot,
  clearAiQuotaState,
  createSessionFromEvidenceBatch,
  importFromBlobInbox,
  processUploadedEvidenceFile,
  retryOrReprocessEvidence,
} from '../server/live/sessionEngine.ts';
import {
  BLOB_INBOX_PREFIX,
  readLiveStore,
  setBlobInboxProviderForTests,
  setLiveStoreDirForTests,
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
    `hybrid-fixture-${tag}-${crypto.createHash('md5').update(String(tag)).digest('hex')}`,
    'ascii'
  );
  const txtLen = Buffer.alloc(4);
  txtLen.writeUInt32BE(payload.length, 0);
  const txtType = Buffer.from('tEXt', 'ascii');
  const txtCrc = Buffer.alloc(4);
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([signature, ihdrLen, ihdrType, ihdrData, ihdrCrc, txtLen, txtType, payload, txtCrc, iend]);
}

async function withTempStore(fn: (tmpDir: string) => Promise<void>) {
  const prevDir = process.env.LIVE_STORE_DIR;
  const prevSecret = process.env.LIVE_SESSION_SECRET;
  const prevAdminSecret = process.env.ADMIN_API_SECRET;
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'live-hybrid-test-'));
  process.env.LIVE_SESSION_SECRET = 'test-hybrid-secret-at-least-32-chars-long-999';
  process.env.ADMIN_API_SECRET = 'test-admin-api-secret-xyz';
  setLiveStoreDirForTests(tmpDir);
  resetUploadRateLimitForTests();
  try {
    await fn(tmpDir);
  } finally {
    setExtractorOverrideForTests(null);
    setBlobInboxProviderForTests(null);
    setLiveStoreDirForTests(null);
    if (prevDir === undefined) delete process.env.LIVE_STORE_DIR;
    else process.env.LIVE_STORE_DIR = prevDir;
    if (prevSecret === undefined) delete process.env.LIVE_SESSION_SECRET;
    else process.env.LIVE_SESSION_SECRET = prevSecret;
    if (prevAdminSecret === undefined) delete process.env.ADMIN_API_SECRET;
    else process.env.ADMIN_API_SECRET = prevAdminSecret;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('detectGeminiQuotaError identifies HTTP 429 and RESOURCE_EXHAUSTED with friendly Indonesian text', () => {
  const res = detectGeminiQuotaError(
    new Error('429 RESOURCE_EXHAUSTED: Rate limit exceeded for model gemini-helium. Please retry in 14h23m.')
  );
  assert.equal(res.isQuota, true);
  assert.equal(res.retryAfterText, '14h23m');
  assert.match(res.friendlyMessage, /HTTP 429/);
  assert.match(res.friendlyMessage, /manual/i);

  const nonQuota = detectGeminiQuotaError(new Error('Network socket hang up'));
  assert.equal(nonQuota.isQuota, false);
});

test('Hybrid quota handling: HTTP 429 preserves screenshots, records aiQuotaState, and pauses retry/blob import', async () => {
  await withTempStore(async () => {
    const png1 = makeSyntheticPng(300, 500, 101);
    const png2 = makeSyntheticPng(300, 500, 102);

    setExtractorOverrideForTests(async () => {
      const err = new Error('429 Rate limit exceeded (free tier daily quota). Please retry in 6h.') as Error & {
        status?: number;
      };
      err.status = 429;
      throw err;
    });

    const upload1 = await processUploadedEvidenceFile({
      buffer: png1,
      originalFilename: 'ss-quota-1.png',
    });
    assert.equal(upload1.status, 'failed');
    assert.equal(upload1.quotaExhausted, true);
    assert.equal(upload1.session, null);

    let store = await readLiveStore();
    assert.equal(store.evidence.length, 1);
    assert.equal(store.aiQuotaState?.exhausted, true);
    assert.equal(store.aiQuotaState?.code, 'GEMINI_QUOTA_EXHAUSTED');

    // Retry should throw 429 GEMINI_QUOTA_EXHAUSTED and preserve screenshot
    await assert.rejects(
      () => retryOrReprocessEvidence(upload1.evidence.id),
      (err: any) => err?.statusCode === 429 && err?.code === 'GEMINI_QUOTA_EXHAUSTED'
    );

    // Blob inbox import should also return quotaExhausted: true
    const blobPath = `${BLOB_INBOX_PREFIX}quota-file.png`;
    setBlobInboxProviderForTests({
      list: async () => ({
        provider: 'local-dev',
        blobs: [
          {
            pathname: blobPath,
            sizeBytes: png2.length,
            uploadedAtIso: '2026-12-31T01:00:00.000Z',
            etag: 'etag-q1',
          },
        ],
        cursor: null,
        hasMore: false,
      }),
      readBytes: async (pathname: string) =>
        pathname === blobPath
          ? {
              bytes: png2,
              sizeBytes: png2.length,
              uploadedAtIso: '2026-12-31T01:00:00.000Z',
              etag: 'etag-q1',
              contentType: 'image/png',
              provider: 'local-dev',
            }
          : null,
    });

    const blobRes = await importFromBlobInbox({ pathname: blobPath });
    assert.equal(blobRes.outcome, 'failed');
    assert.equal(blobRes.quotaExhausted, true);

    await clearAiQuotaState();
    store = await readLiveStore();
    assert.equal(store.aiQuotaState, null);
    assert.equal(store.evidence.length, 2);
  });
});

test('createSessionFromEvidenceBatch merges multiple screenshots, preserves null vs 0, and syncs chronologically to presentation snapshot', async () => {
  await withTempStore(async () => {
    setExtractorOverrideForTests(async () => {
      throw new Error('429 RESOURCE_EXHAUSTED: quota exceeded');
    });

    const evA = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(320, 520, 201),
      originalFilename: 'late-live-1.png',
    });
    const evB = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(320, 520, 202),
      originalFilename: 'late-live-2.png',
    });
    const evC = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(320, 520, 203),
      originalFilename: 'early-live-1.png',
    });

    // Create a draft session WITHOUT broadcastDateIso — must NEVER fall back to upload date!
    const draftRes = await createSessionFromEvidenceBatch({
      evidenceIds: [evA.evidence.id, evB.evidence.id],
      liveTitle: 'Sesi Draft Tanpa Tanggal',
      metrics: {
        views: 1500,
        gmvIdr: 0, // explicit zero must stay 0
        likes: null, // unknown must stay null
      },
      confirmValidated: false,
    });
    assert.equal(draftRes.session.broadcastDateIso, null);
    assert.equal(draftRes.session.evidenceIds.length, 2);
    assert.equal(draftRes.session.metrics.views.value, 1500);
    assert.equal(draftRes.session.metrics.gmvIdr.value, 0);
    assert.equal(draftRes.session.metrics.likes.value, null);
    assert.equal(draftRes.session.metrics.diamonds.value, null);
    assert.equal(draftRes.session.eligibleForTotals, false);

    // Verified session on an earlier date
    const earlyRes = await createSessionFromEvidenceBatch({
      evidenceIds: [evC.evidence.id],
      liveTitle: 'Sesi Awal November',
      broadcastDateIso: '2026-11-05',
      startTimeLocal: '19:00',
      endTimeLocal: '20:30',
      durationMinutes: 90,
      metrics: {
        views: 800,
        uniqueViewers: 450,
        comments: 32,
        likes: 1200,
        newFollowers: 18,
        diamonds: 0,
        avgWatchSeconds: 54,
        peakConcurrentViewers: 65,
        unitsSold: null,
        gmvIdr: null,
      },
      confirmValidated: true,
    });
    assert.equal(earlyRes.session.dataQualityStatus, 'manually_confirmed');
    assert.equal(earlyRes.session.eligibleForTotals, true);
    assert.equal(earlyRes.session.metrics.diamonds.value, 0);
    assert.equal(earlyRes.session.metrics.unitsSold.value, null);
    assert.equal(earlyRes.session.metrics.gmvIdr.value, null);

    // Attach evB to earlyRes; verify draftRes retains evA and evB moves cleanly
    const attached = await attachEvidenceBatchToSession({
      evidenceIds: [evB.evidence.id],
      targetSessionId: earlyRes.session.id,
    });
    assert.equal(attached.session.evidenceIds.length, 2);
    assert.ok(attached.session.evidenceIds.includes(evB.evidence.id));

    // Attach evA as well — empty draftRes must be removed automatically
    await attachEvidenceBatchToSession({
      evidenceIds: [evA.evidence.id],
      targetSessionId: earlyRes.session.id,
    });
    const store = await readLiveStore();
    assert.equal(store.sessions.length, 1);
    assert.equal(store.sessions[0].evidenceIds.length, 3);

    // Create a second verified session on a later date
    const evD = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(320, 520, 204),
      originalFilename: 'dec-live.png',
    });
    await createSessionFromEvidenceBatch({
      evidenceIds: [evD.evidence.id],
      liveTitle: 'Sesi Desember',
      broadcastDateIso: '2026-12-10',
      metrics: { views: 2200, gmvIdr: 350000 },
      confirmValidated: true,
    });

    const snapshot = await buildPresentationSnapshot();
    assert.equal(snapshot.sessions.length, 2);
    assert.equal(snapshot.sessions[0].broadcastDateIso, '2026-11-05');
    assert.equal(snapshot.sessions[1].broadcastDateIso, '2026-12-10');
  });
});

test('HTTP routes enforce auth and strict validation for hybrid manual workflow', async () => {
  await withTempStore(async () => {
    setExtractorOverrideForTests(async () => {
      throw new Error('429 rate limit exceeded');
    });

    const ev = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(320, 520, 301),
      originalFilename: 'route-test.png',
    });

    const app = express();
    app.use('/api/live', createLiveChronicleRouter());
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}/api/live`;
    const { token } = issueAdminSessionToken('live-admin');

    try {
      // Unauthenticated requests must be rejected with 401
      const unauthCreate = await fetch(`${base}/sessions/create-from-evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidenceIds: [ev.evidence.id] }),
      });
      assert.equal(unauthCreate.status, 401);

      // Invalid date / negative metric / empty evidenceIds must return 400
      const badDate = await fetch(`${base}/sessions/create-from-evidence`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          evidenceIds: [ev.evidence.id],
          broadcastDateIso: '31-12-2026',
        }),
      });
      assert.equal(badDate.status, 400);

      const negMetric = await fetch(`${base}/sessions/create-from-evidence`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          evidenceIds: [ev.evidence.id],
          broadcastDateIso: '2026-12-20',
          metrics: { views: -10 },
        }),
      });
      assert.equal(negMetric.status, 400);

      // Valid create preserves null vs 0 strictly
      const okCreate = await fetch(`${base}/sessions/create-from-evidence`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          evidenceIds: [ev.evidence.id],
          liveTitle: 'Route Validated Session',
          broadcastDateIso: '2026-12-20',
          startTimeLocal: '18:30',
          endTimeLocal: '19:45',
          durationMinutes: 75,
          metrics: {
            views: 950,
            likes: 0,
            comments: null,
            gmvIdr: null,
          },
          confirmValidated: true,
        }),
      });
      assert.equal(okCreate.status, 201);
      const createdJson = (await okCreate.json()) as any;
      assert.equal(createdJson.session.metrics.views.value, 950);
      assert.equal(createdJson.session.metrics.likes.value, 0);
      assert.equal(createdJson.session.metrics.comments.value, null);
      assert.equal(createdJson.session.metrics.gmvIdr.value, null);

      // /state exposes aiQuotaState and /ai-quota/clear resets it
      const stateBefore = await (
        await fetch(`${base}/state`, { headers: { Authorization: `Bearer ${token}` } })
      ).json();
      assert.equal(stateBefore.aiQuotaState?.exhausted, true);

      const clearRes = await fetch(`${base}/ai-quota/clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(clearRes.status, 200);

      const stateAfter = await (
        await fetch(`${base}/state`, { headers: { Authorization: `Bearer ${token}` } })
      ).json();
      assert.equal(stateAfter.aiQuotaState, null);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
