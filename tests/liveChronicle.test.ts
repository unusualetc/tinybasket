import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import {
  createEmptyMetricValue,
  createEmptyMetricsMap,
  type LiveExtractionResult,
} from '../src/lib/liveChronicleTypes.ts';
import { setExtractorOverrideForTests } from '../server/live/extractor.ts';
import {
  resetUploadRateLimitForTests,
  sanitizeDisplayFilename,
  validateUploadedImageBuffer,
} from '../server/live/imageSecurity.ts';
import {
  parseDurationToMinutes,
  parseDurationToSeconds,
  parseLocalTimeHHMM,
  parseLocalizedDateIso,
  parseLocalizedMetricNumber,
} from '../server/live/numberDateParser.ts';
import { createLiveChronicleRouter } from '../server/live/router.ts';
import {
  buildPresentationSnapshot,
  processUploadedEvidenceFile,
  retryOrReprocessEvidence,
  updateEvidenceVisibilityOrRedaction,
  updateLiveChronicleConfig,
} from '../server/live/sessionEngine.ts';
import { readLiveStore, setLiveStoreDirForTests } from '../server/live/storage.ts';

/**
 * Generates a minimal valid PNG buffer with controllable dimensions and payload byte tag
 * so tests stay isolated and never rely on external fixtures or public/ images.
 */
function makeSyntheticPng(width: number, height: number, tag: number): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // RGB
  const ihdrLen = Buffer.alloc(4);
  ihdrLen.writeUInt32BE(13, 0);
  const ihdrType = Buffer.from('IHDR', 'ascii');
  const ihdrCrc = Buffer.alloc(4);
  ihdrCrc.writeUInt32BE(tag >>> 0, 0);

  // Add a tiny tEXt chunk to make contentHash unique per tag
  const payload = Buffer.from(`fixture-${tag}-${crypto.createHash('md5').update(String(tag)).digest('hex')}`, 'ascii');
  const txtLen = Buffer.alloc(4);
  txtLen.writeUInt32BE(payload.length, 0);
  const txtType = Buffer.from('tEXt', 'ascii');
  const txtCrc = Buffer.alloc(4);

  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([signature, ihdrLen, ihdrType, ihdrData, ihdrCrc, txtLen, txtType, payload, txtCrc, iend]);
}

function makeFixtureExtraction(overrides: {
  evidenceId: string;
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  durationMin?: number | null;
  title?: string | null;
  account?: string | null;
  platformSessionId?: string | null;
  views?: { value: number; rawText: string; precision?: 'exact' | 'approximate' } | null;
  likes?: { value: number; rawText: string; precision?: 'exact' | 'approximate' } | null;
  orders?: { value: number; rawText: string; precision?: 'exact' | 'approximate' } | null;
  gmvIdr?: { value: number; rawText: string; precision?: 'exact' | 'approximate' } | null;
  hasPrivateInfo?: boolean;
  evidenceType?: LiveExtractionResult['evidenceType'];
  legibility?: LiveExtractionResult['screenshotLegibility'];
}): LiveExtractionResult {
  const metrics = createEmptyMetricsMap();
  if (overrides.views) {
    metrics.views = {
      value: overrides.views.value,
      rawText: overrides.views.rawText,
      precision: overrides.views.precision || 'exact',
      unit: 'count',
      sourceEvidenceId: overrides.evidenceId,
      extractionQuality: 'high',
    };
  }
  if (overrides.likes) {
    metrics.likes = {
      value: overrides.likes.value,
      rawText: overrides.likes.rawText,
      precision: overrides.likes.precision || 'exact',
      unit: 'count',
      sourceEvidenceId: overrides.evidenceId,
      extractionQuality: 'high',
    };
  }
  if (overrides.orders) {
    metrics.orders = {
      value: overrides.orders.value,
      rawText: overrides.orders.rawText,
      precision: overrides.orders.precision || 'exact',
      unit: 'count',
      sourceEvidenceId: overrides.evidenceId,
      extractionQuality: 'high',
    };
  }
  if (overrides.gmvIdr) {
    metrics.gmvIdr = {
      value: overrides.gmvIdr.value,
      rawText: overrides.gmvIdr.rawText,
      precision: overrides.gmvIdr.precision || 'exact',
      unit: 'idr',
      sourceEvidenceId: overrides.evidenceId,
      extractionQuality: 'high',
    };
  }
  const strField = (val: string | null | undefined) =>
    val
      ? {
          value: val,
          rawText: val,
          precision: 'exact' as const,
          sourceEvidenceId: overrides.evidenceId,
          extractionQuality: 'high' as const,
        }
      : createEmptyMetricValue<string>();

  return {
    extractorVersion: 'test-1.0',
    modelUsed: 'fixture-extractor',
    extractedAtIso: new Date().toISOString(),
    secondaryPassUsed: false,
    evidenceType: overrides.evidenceType || 'live_center_screenshot',
    languageDetected: 'id',
    screenshotLegibility: overrides.legibility || 'clear',
    containsPrivateAccountInfo: Boolean(overrides.hasPrivateInfo),
    privateInfoNotes: overrides.hasPrivateInfo ? ['email'] : [],
    identity: {
      broadcastDateIso: strField(overrides.date),
      startTimeLocal: strField(overrides.startTime),
      endTimeLocal: strField(overrides.endTime),
      durationMinutes:
        typeof overrides.durationMin === 'number'
          ? {
              value: overrides.durationMin,
              rawText: `${overrides.durationMin} menit`,
              precision: 'exact',
              unit: 'minutes',
              sourceEvidenceId: overrides.evidenceId,
              extractionQuality: 'high',
            }
          : createEmptyMetricValue<number>('minutes'),
      liveTitle: strField(overrides.title),
      accountHandle: strField(overrides.account ?? '@sobatbunda.ofc'),
      platformSessionId: strField(overrides.platformSessionId),
    },
    metrics,
    demographics: null,
    unparsedNotes: [],
    warnings: [],
    rawPromptInjectionDetected: false,
    overallQualityScore: 90,
  };
}

async function withTempStore(fn: (dir: string) => Promise<void>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-live-test-'));
  resetUploadRateLimitForTests();
  setLiveStoreDirForTests(dir);
  const prevSecret = process.env.ADMIN_API_SECRET;
  delete process.env.ADMIN_API_SECRET;
  try {
    await fn(dir);
  } finally {
    setExtractorOverrideForTests(null);
    setLiveStoreDirForTests(null);
    if (prevSecret !== undefined) process.env.ADMIN_API_SECRET = prevSecret;
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('number, currency, abbreviation, date, and duration parser handles ID & EN formats honestly', () => {
  assert.deepEqual(parseLocalizedMetricNumber('30.828'), {
    value: 30828,
    precision: 'exact',
    rawText: '30.828',
  });
  assert.deepEqual(parseLocalizedMetricNumber('30,828'), {
    value: 30828,
    precision: 'exact',
    rawText: '30,828',
  });
  assert.deepEqual(parseLocalizedMetricNumber('1,2 rb'), {
    value: 1200,
    precision: 'approximate',
    rawText: '1,2 rb',
  });
  assert.deepEqual(parseLocalizedMetricNumber('1.5K'), {
    value: 1500,
    precision: 'approximate',
    rawText: '1.5K',
  });
  assert.deepEqual(parseLocalizedMetricNumber('1,5 jt'), {
    value: 1500000,
    precision: 'approximate',
    rawText: '1,5 jt',
  });
  assert.deepEqual(parseLocalizedMetricNumber('Rp 1.250.000', { isCurrency: true }), {
    value: 1250000,
    precision: 'exact',
    rawText: 'Rp 1.250.000',
  });
  assert.deepEqual(parseLocalizedMetricNumber('Rp 450rb', { isCurrency: true }), {
    value: 450000,
    precision: 'approximate',
    rawText: 'Rp 450rb',
  });
  assert.equal(parseLocalizedMetricNumber('-').value, null);
  assert.equal(parseLocalizedMetricNumber('N/A').value, null);

  assert.equal(parseLocalizedDateIso('25 Nov 2026'), '2026-11-25');
  assert.equal(parseLocalizedDateIso('12 Desember 2026'), '2026-12-12');
  assert.equal(parseLocalizedDateIso('Nov 18, 2026'), '2026-11-18');
  assert.equal(parseLocalizedDateIso('05/12/2026'), '2026-12-05');
  assert.equal(parseLocalTimeHHMM('7:30 PM'), '19:30');
  assert.equal(parseLocalTimeHHMM('19.30 WIB'), '19:30');

  assert.equal(parseDurationToSeconds('01:02:15').value, 3735);
  assert.equal(parseDurationToSeconds('1 jam 5 menit').value, 3900);
  assert.equal(parseDurationToMinutes('1h 30m').value, 90);
});

test('image validation rejects spoofed files, tiny images, and sanitizes traversal filenames', () => {
  const valid = validateUploadedImageBuffer(makeSyntheticPng(400, 800, 10));
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.info.mimeType, 'image/png');
    assert.equal(valid.info.widthPx, 400);
    assert.equal(valid.info.heightPx, 800);
  }

  const fakeSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  assert.equal(validateUploadedImageBuffer(fakeSvg).ok, false);

  const tooSmall = validateUploadedImageBuffer(makeSyntheticPng(32, 32, 11));
  assert.equal(tooSmall.ok, false);

  assert.equal(sanitizeDisplayFilename('../../etc/passwd<script>.png'), 'passwd_script_.png');
});

test('sessions match multi-screenshot uploads, keep same-date distinct sessions apart, and detect conflicts', async () => {
  await withTempStore(async () => {
    let calls = 0;
    const plan = new Map<number, (id: string) => LiveExtractionResult>([
      [
        1,
        (id) =>
          makeFixtureExtraction({
            evidenceId: id,
            date: '2026-11-15',
            startTime: '19:00',
            endTime: '20:00',
            durationMin: 60,
            title: 'Demo Tekstur UTS',
            views: { value: 1200, rawText: '1.200' },
            likes: { value: 4500, rawText: '4.500' },
          }),
      ],
      [
        2,
        (id) =>
          makeFixtureExtraction({
            evidenceId: id,
            date: '2026-11-15',
            startTime: '19:00',
            endTime: '20:00',
            durationMin: 60,
            title: 'Demo Tekstur UTS',
            orders: { value: 5, rawText: '5' },
            gmvIdr: { value: 565000, rawText: 'Rp 565.000' },
          }),
      ],
      [
        3,
        (id) =>
          makeFixtureExtraction({
            evidenceId: id,
            date: '2026-11-15',
            startTime: '10:00',
            endTime: '10:45',
            durationMin: 45,
            title: 'Sesi Pagi MPASI',
            views: { value: 600, rawText: '600' },
            likes: { value: 900, rawText: '900' },
          }),
      ],
      [
        4,
        (id) =>
          makeFixtureExtraction({
            evidenceId: id,
            date: '2026-11-15',
            startTime: '19:00',
            endTime: '20:00',
            durationMin: 60,
            title: 'Demo Tekstur UTS',
            views: { value: 9999, rawText: '9.999' }, // conflicts with 1.200
          }),
      ],
    ]);

    setExtractorOverrideForTests(async ({ evidenceId }) => {
      calls += 1;
      const fn = plan.get(calls);
      assert.ok(fn, `Unexpected extractor call #${calls}`);
      return fn(evidenceId);
    });

    const buf1 = makeSyntheticPng(500, 900, 1);
    const buf2 = makeSyntheticPng(500, 900, 2);
    const buf3 = makeSyntheticPng(500, 900, 3);

    // Screenshot 1 & 2 share session (arbitrary filenames!)
    const r1 = await processUploadedEvidenceFile({ buffer: buf1, originalFilename: 'IMG_9991.png' });
    const r2 = await processUploadedEvidenceFile({ buffer: buf2, originalFilename: 'random_shot_b.png' });
    assert.equal(r1.session?.id, r2.session?.id);
    assert.equal(r2.session?.evidenceIds.length, 2);
    assert.equal(r2.session?.metrics.views.value, 1200);
    assert.equal(r2.session?.metrics.orders.value, 5);
    assert.equal(r2.session?.metrics.comments.value, null); // missing stays null

    // Screenshot 3 on the SAME DATE but different time/title creates a DISTINCT session
    const r3 = await processUploadedEvidenceFile({ buffer: buf3, originalFilename: 'pagi.png' });
    assert.notEqual(r3.session?.id, r1.session?.id);

    // Exact duplicate upload across a different filename skips Gemini completely
    const callsBeforeDup = calls;
    const dupRes = await processUploadedEvidenceFile({
      buffer: buf1,
      originalFilename: 'RENAMED_COPY_OF_1.png',
    });
    assert.equal(dupRes.duplicate, true);
    assert.equal(dupRes.status, 'duplicate_skipped');
    assert.equal(calls, callsBeforeDup);

    // Configure official UTS session -> classifies same-date morning session as before_uts
    await updateLiveChronicleConfig({ officialUtsSessionId: r1.session!.id });
    const storeAfterConfig = await readLiveStore();
    assert.equal(storeAfterConfig.sessions.length, 2);
    const uts = storeAfterConfig.sessions.find((s) => s.id === r1.session!.id)!;
    const morning = storeAfterConfig.sessions.find((s) => s.id === r3.session!.id)!;
    assert.equal(uts.phase, 'uts_milestone');
    assert.equal(uts.isOfficialUtsSession, true);
    assert.equal(morning.phase, 'before_uts');
    assert.equal(morning.isOfficialUtsSession, false);

    // Screenshot 4 introduces a conflicting exact Views metric -> flagged & excluded from totals
    const buf4 = makeSyntheticPng(500, 900, 4);
    const r4 = await processUploadedEvidenceFile({ buffer: buf4, originalFilename: 'conflict.png' });
    assert.equal(r4.session?.dataQualityStatus, 'conflicting_evidence');
    assert.equal(r4.session?.eligibleForTotals, false);

    const snapshot = await buildPresentationSnapshot();
    assert.equal(snapshot.totals.sessionCount, 2);
    assert.equal(snapshot.totals.validatedSessionCount, 1); // only morning session eligible now
    assert.equal(snapshot.totals.metrics.views.total, 600);
  });
});

test('concurrent duplicate uploads invoke extraction once and persist cleanly across reload', async () => {
  await withTempStore(async () => {
    let calls = 0;
    setExtractorOverrideForTests(async ({ evidenceId }) => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 40));
      return makeFixtureExtraction({
        evidenceId,
        date: '2026-12-03',
        startTime: '20:00',
        durationMin: 45,
        title: 'Evaluasi Bundling',
        views: { value: 2100, rawText: '2,1 rb', precision: 'approximate' },
      });
    });

    const sameBuffer = makeSyntheticPng(600, 1000, 77);
    const [a, b, c] = await Promise.all([
      processUploadedEvidenceFile({ buffer: sameBuffer, originalFilename: 'fileA.png' }),
      processUploadedEvidenceFile({ buffer: sameBuffer, originalFilename: 'fileB.png' }),
      processUploadedEvidenceFile({ buffer: sameBuffer, originalFilename: 'fileC.png' }),
    ]);

    assert.equal(calls, 1);
    const dupCount = [a, b, c].filter((r) => r.duplicate).length;
    assert.equal(dupCount, 2);

    const reloaded = await readLiveStore();
    assert.equal(reloaded.sessions.length, 1);
    assert.equal(reloaded.evidence.length, 1);
    assert.equal(reloaded.sessions[0].metrics.views.precision, 'approximate');
  });
});

test('failed extraction preserves screenshot for retry and ambiguous evidence queues safely', async () => {
  await withTempStore(async () => {
    let shouldFail = true;
    setExtractorOverrideForTests(async ({ evidenceId }) => {
      if (shouldFail) throw new Error('Simulated transient API error');
      return makeFixtureExtraction({
        evidenceId,
        date: '2026-12-10',
        startTime: '19:30',
        durationMin: 60,
        title: 'Q&A Alergi',
        views: { value: 850, rawText: '850' },
      });
    });

    const buf = makeSyntheticPng(500, 800, 99);
    const failed = await processUploadedEvidenceFile({ buffer: buf, originalFilename: 'flaky.png' });
    assert.equal(failed.status, 'failed');
    assert.equal(failed.session, null);

    // Retry succeeds using preserved durable image bytes
    shouldFail = false;
    const retried = await retryOrReprocessEvidence(failed.evidence.id);
    assert.equal(retried.session?.metrics.views.value, 850);
    assert.equal(retried.evidence.attemptCount, 2);

    // Ambiguous screenshot without date stays in unresolved queue
    setExtractorOverrideForTests(async ({ evidenceId }) =>
      makeFixtureExtraction({ evidenceId, date: null, views: { value: 120, rawText: '120' } })
    );
    const amb = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(500, 800, 100),
      originalFilename: 'no_date.png',
    });
    assert.equal(amb.status, 'unresolved');
    assert.equal(amb.session, null);
  });
});

test('HTTP API enforces auth, first-run setup lock, private evidence protection, and redacted public serving', async () => {
  await withTempStore(async () => {
    setExtractorOverrideForTests(async ({ evidenceId }) =>
      makeFixtureExtraction({
        evidenceId,
        date: '2026-11-20',
        startTime: '19:00',
        durationMin: 60,
        title: 'Private Info Shot',
        views: { value: 1000, rawText: '1.000' },
        hasPrivateInfo: true,
      })
    );

    const app = express();
    app.use('/api/live', createLiveChronicleRouter());
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}/api/live`;

    try {
      // Unauthenticated upload rejected
      const unauthRes = await fetch(`${base}/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: 'x.png',
          dataBase64: makeSyntheticPng(300, 600, 200).toString('base64'),
        }),
      });
      assert.equal(unauthRes.status, 401);

      // First-run setup claims admin password once
      const setup1 = await fetch(`${base}/auth/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'StrongAdminPassword123!' }),
      });
      assert.equal(setup1.status, 201);
      const { token } = (await setup1.json()) as { token: string };
      assert.ok(token);

      // Second setup attempt locked
      const setup2 = await fetch(`${base}/auth/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'AnotherPassword123!' }),
      });
      assert.equal(setup2.status, 409);

      // Authenticated upload succeeds
      const upRes = await fetch(`${base}/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          filename: 'secret_live_center.png',
          dataBase64: makeSyntheticPng(300, 600, 201).toString('base64'),
        }),
      });
      assert.equal(upRes.status, 200);
      const upData = (await upRes.json()) as any;
      const evId = upData.results[0].evidence.id;

      // Private evidence CANNOT be fetched publicly
      const pubBlocked = await fetch(`${base}/public-image/${evId}`);
      assert.equal(pubBlocked.status, 404);

      // Attempting to flip private screenshot with personal info to public_safe without redaction fails
      await assert.rejects(() =>
        updateEvidenceVisibilityOrRedaction(evId, { visibility: 'public_safe' })
      );

      // Attaching redacted copy unlocks public-safe endpoint
      await updateEvidenceVisibilityOrRedaction(evId, {
        visibility: 'public_safe',
        redactedImageBuffer: makeSyntheticPng(300, 600, 202),
      });
      const pubOk = await fetch(`${base}/public-image/${evId}`);
      assert.equal(pubOk.status, 200);

      // Presentation endpoint returns sanitized DTO with zero internal storage keys
      const presRes = await fetch(`${base}/presentation`);
      assert.equal(presRes.status, 200);
      const presText = await presRes.text();
      assert.equal(presText.includes('storageKey'), false);
      assert.equal(presText.includes('authCredential'), false);
      assert.equal(presText.includes('GEMINI_API_KEY'), false);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
