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
import { getDateSourceLabel } from '../src/lib/liveChroniclePresentation.ts';
import {
  normalizeRawExtraction,
  setExtractorOverrideForTests,
} from '../server/live/extractor.ts';
import {
  extractExifCaptureDate,
  resetUploadRateLimitForTests,
} from '../server/live/imageSecurity.ts';
import {
  convertExifDateTimeToJakarta,
  extractDateFromFilename,
  looksLikeFutureScheduleText,
  parseLocalizedMetricNumber,
  resolveBroadcastDateFallback,
} from '../server/live/numberDateParser.ts';
import { createLiveChronicleRouter } from '../server/live/router.ts';
import {
  buildPresentationSnapshot,
  confirmSessionsBatch,
  processUploadedEvidenceFile,
  updateLiveChronicleConfig,
} from '../server/live/sessionEngine.ts';
import { readLiveStore, setLiveStoreDirForTests } from '../server/live/storage.ts';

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
    `postlive-${tag}-${crypto.createHash('md5').update(String(tag)).digest('hex')}`,
    'ascii'
  );
  const txtLen = Buffer.alloc(4);
  txtLen.writeUInt32BE(payload.length, 0);
  const txtType = Buffer.from('tEXt', 'ascii');
  const txtCrc = Buffer.alloc(4);

  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([signature, ihdrLen, ihdrType, ihdrData, ihdrCrc, txtLen, txtType, payload, txtCrc, iend]);
}

/**
 * Builds a minimal valid TIFF EXIF payload containing ExifIFD DateTimeOriginal
 * and optional OffsetTimeOriginal.
 */
function buildExifTiffPayload(dateTimeOriginal: string, offsetTimeOriginal?: string): Buffer {
  const header = Buffer.from('II*\0\x08\x00\x00\x00', 'binary'); // little-endian, magic 42, IFD0 @ 8
  const ifd0Offset = 8;
  // IFD0 has 1 entry (0x8769 ExifIFD pointer)
  const exifIfdOffset = ifd0Offset + 2 + 12 + 4;
  const ifd0 = Buffer.alloc(2 + 12 + 4);
  ifd0.writeUInt16LE(1, 0);
  ifd0.writeUInt16LE(0x8769, 2); // tag ExifIFD
  ifd0.writeUInt16LE(4, 4); // type LONG
  ifd0.writeUInt32LE(1, 6); // count 1
  ifd0.writeUInt32LE(exifIfdOffset, 10);

  const entryCount = offsetTimeOriginal ? 2 : 1;
  const exifIfd = Buffer.alloc(2 + entryCount * 12 + 4);
  exifIfd.writeUInt16LE(entryCount, 0);

  const dataStartOffset = exifIfdOffset + exifIfd.length;
  const dtBuf = Buffer.from(`${dateTimeOriginal}\0`, 'ascii');
  const offBuf = offsetTimeOriginal ? Buffer.from(`${offsetTimeOriginal}\0`, 'ascii') : Buffer.alloc(0);

  // Entry 0: DateTimeOriginal (0x9003)
  exifIfd.writeUInt16LE(0x9003, 2);
  exifIfd.writeUInt16LE(2, 4); // ASCII
  exifIfd.writeUInt32LE(dtBuf.length, 6);
  exifIfd.writeUInt32LE(dataStartOffset, 10);

  // Entry 1: OffsetTimeOriginal (0x9011)
  if (offsetTimeOriginal) {
    exifIfd.writeUInt16LE(0x9011, 14);
    exifIfd.writeUInt16LE(2, 16); // ASCII
    exifIfd.writeUInt32LE(offBuf.length, 18);
    exifIfd.writeUInt32LE(dataStartOffset + dtBuf.length, 22);
  }

  return Buffer.concat([header, ifd0, exifIfd, dtBuf, offBuf]);
}

function makeSyntheticJpegWithExif(
  width: number,
  height: number,
  dateTimeOriginal: string,
  offsetTimeOriginal?: string
): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  const tiff = buildExifTiffPayload(dateTimeOriginal, offsetTimeOriginal);
  const exifPrefix = Buffer.from('Exif\0\0', 'ascii');
  const app1Payload = Buffer.concat([exifPrefix, tiff]);
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(app1Payload.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, app1Payload]);

  // Minimal SOF0 segment so dimensions parse validly (e.g. 720x1280)
  const sof0 = Buffer.alloc(11);
  sof0[0] = 0xff;
  sof0[1] = 0xc0;
  sof0.writeUInt16BE(9, 2); // length
  sof0[4] = 8; // precision
  sof0.writeUInt16BE(height, 5);
  sof0.writeUInt16BE(width, 7);
  sof0[9] = 3; // components
  sof0[10] = 1;

  const eoi = Buffer.from([0xff, 0xd9]);
  return Buffer.concat([soi, app1, sof0, eoi]);
}

function makeSyntheticWebpWithExif(
  width: number,
  height: number,
  dateTimeOriginal: string,
  tag = 1
): Buffer {
  const tiff = buildExifTiffPayload(dateTimeOriginal);
  const vp8xPayload = Buffer.alloc(10);
  vp8xPayload[0] = 0x08; // EXIF flag
  const w = width - 1;
  const h = height - 1;
  vp8xPayload[4] = w & 0xff;
  vp8xPayload[5] = (w >> 8) & 0xff;
  vp8xPayload[6] = (w >> 16) & 0xff;
  vp8xPayload[7] = h & 0xff;
  vp8xPayload[8] = (h >> 8) & 0xff;
  vp8xPayload[9] = (h >> 16) & 0xff;

  const vp8xLen = Buffer.alloc(4);
  vp8xLen.writeUInt32LE(vp8xPayload.length, 0);
  const vp8xChunk = Buffer.concat([Buffer.from('VP8X', 'ascii'), vp8xLen, vp8xPayload]);

  const exifData = Buffer.concat([Buffer.from('Exif\0\0', 'ascii'), tiff, Buffer.from(`#${tag}`, 'ascii')]);
  const exifPad = exifData.length % 2 === 1 ? Buffer.from([0]) : Buffer.alloc(0);
  const exifLen = Buffer.alloc(4);
  exifLen.writeUInt32LE(exifData.length, 0);
  const exifChunk = Buffer.concat([Buffer.from('EXIF', 'ascii'), exifLen, exifData, exifPad]);

  const riffBody = Buffer.concat([Buffer.from('WEBP', 'ascii'), vp8xChunk, exifChunk]);
  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(riffBody.length, 0);
  return Buffer.concat([Buffer.from('RIFF', 'ascii'), riffSize, riffBody]);
}

function makePostLiveExtraction(
  evidenceId: string,
  opts: {
    date?: string | null;
    startTime?: string | null;
    title?: string | null;
    ignoredFutureScheduleText?: string | null;
    liveImpressions?: number | null;
    views?: number | null;
    uniqueViewers?: number | null;
    comments?: number | null;
    newFollowers?: number | null;
    unitsSold?: number | null;
    orders?: number | null;
    gmvIdr?: number | null;
    liveGifts?: number | null;
    likes?: number | null;
  }
): LiveExtractionResult {
  const metrics = createEmptyMetricsMap();
  const setNum = (key: keyof typeof metrics, val: number | null | undefined, unit: 'count' | 'idr' = 'count') => {
    if (typeof val === 'number') {
      metrics[key] = {
        value: val,
        rawText: unit === 'idr' ? `Rp ${val.toLocaleString('id-ID')}` : String(val),
        precision: 'exact',
        unit,
        sourceEvidenceId: evidenceId,
        extractionQuality: 'high',
      };
    }
  };
  setNum('liveImpressions', opts.liveImpressions);
  setNum('views', opts.views);
  setNum('uniqueViewers', opts.uniqueViewers);
  setNum('comments', opts.comments);
  setNum('newFollowers', opts.newFollowers);
  setNum('unitsSold', opts.unitsSold);
  setNum('orders', opts.orders);
  setNum('gmvIdr', opts.gmvIdr, 'idr');
  setNum('liveGifts', opts.liveGifts);
  setNum('likes', opts.likes);

  const strField = (val: string | null | undefined) =>
    val
      ? {
          value: val,
          rawText: val,
          precision: 'exact' as const,
          sourceEvidenceId: evidenceId,
          extractionQuality: 'high' as const,
        }
      : createEmptyMetricValue<string>();

  return {
    extractorVersion: '1.1.0',
    modelUsed: 'fixture-postlive',
    extractedAtIso: new Date().toISOString(),
    secondaryPassUsed: false,
    evidenceType: 'live_center_screenshot',
    languageDetected: 'id',
    screenshotLegibility: 'clear',
    containsPrivateAccountInfo: false,
    privateInfoNotes: [],
    identity: {
      broadcastDateIso: strField(opts.date),
      startTimeLocal: strField(opts.startTime),
      endTimeLocal: createEmptyMetricValue<string>(),
      durationMinutes: createEmptyMetricValue<number>('minutes'),
      liveTitle: strField(opts.title),
      accountHandle: strField('@sobatbunda.ofc'),
      platformSessionId: createEmptyMetricValue<string>(),
    },
    metrics,
    demographics: null,
    unparsedNotes: [],
    warnings: [],
    rawPromptInjectionDetected: false,
    overallQualityScore: 85,
    ignoredFutureScheduleText: opts.ignoredFutureScheduleText ?? null,
  };
}

async function withTempStore(fn: (dir: string) => Promise<void>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-postlive-test-'));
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

test('filename date extraction supports WhatsApp, Screenshot, IMG, and ISO patterns (Asia/Jakarta)', () => {
  assert.equal(
    extractDateFromFilename('WhatsApp Image 2026-12-23 at 17.25.44.webp').dateIso,
    '2026-12-23'
  );
  assert.equal(
    extractDateFromFilename('WhatsApp Image 2026-12-23 at 17.25.44.jpeg').dateIso,
    '2026-12-23'
  );
  assert.equal(
    extractDateFromFilename('Screenshot_20261223_172544.png').dateIso,
    '2026-12-23'
  );
  assert.equal(
    extractDateFromFilename('IMG_20261223_172544.jpg').dateIso,
    '2026-12-23'
  );
  assert.equal(extractDateFromFilename('2026-12-23.png').dateIso, '2026-12-23');
  assert.equal(extractDateFromFilename('random_screenshot.png').dateIso, null);
  assert.equal(extractDateFromFilename('no-date-here.webp').dateIso, null);
});

test('EXIF capture metadata extracts DateTimeOriginal from JPEG & WebP and converts offsets to WIB', () => {
  const jpeg = makeSyntheticJpegWithExif(720, 1280, '2026:12:22 18:30:00', '+00:00');
  const jpegExif = extractExifCaptureDate(jpeg, 'image/jpeg');
  // 2026-12-22 18:30:00 UTC === 2026-12-23 01:30 WIB (Asia/Jakarta)
  assert.equal(jpegExif.dateIso, '2026-12-23');
  assert.equal(jpegExif.timeLocal, '01:30');
  assert.equal(jpegExif.sourceTag, 'DateTimeOriginal');

  const webp = makeSyntheticWebpWithExif(720, 1280, '2026:12:23 17:25:44');
  const webpExif = extractExifCaptureDate(webp, 'image/webp');
  assert.equal(webpExif.dateIso, '2026-12-23');
  assert.equal(webpExif.timeLocal, '17:25');
  assert.equal(webpExif.sourceTag, 'DateTimeOriginal');

  assert.deepEqual(convertExifDateTimeToJakarta('2026:12:23 17:25:44', '+07:00'), {
    dateIso: '2026-12-23',
    timeLocal: '17:25',
  });
});

test('normalizeRawExtraction preserves explicit zeros, distinct post-LIVE metrics, and excludes future scheduled LIVE date', () => {
  assert.deepEqual(parseLocalizedMetricNumber('0'), {
    value: 0,
    precision: 'exact',
    rawText: '0',
  });
  assert.deepEqual(parseLocalizedMetricNumber('Rp 0', { isCurrency: true }), {
    value: 0,
    precision: 'exact',
    rawText: 'Rp 0',
  });
  assert.equal(
    looksLikeFutureScheduleText('Otomatis jadwalkan LIVE-mu berikutnya: 24 December, 17:16'),
    true
  );

  const normalized = normalizeRawExtraction(
    {
      evidenceType: 'live_center_screenshot',
      languageDetected: 'id',
      screenshotLegibility: 'clear',
      identity: {
        broadcastDate: { rawText: '24 December, 17:16', precision: 'exact', quality: 'high' },
        scheduledNextLive: { rawText: '24 December, 17:16', precision: 'exact', quality: 'high' },
        startTime: { rawText: null, precision: 'unknown', quality: 'missing' },
        endTime: { rawText: null, precision: 'unknown', quality: 'missing' },
        duration: { rawText: null, precision: 'unknown', quality: 'missing' },
        liveTitle: { rawText: 'LIVE luar biasa!', precision: 'exact', quality: 'high' },
        accountHandle: { rawText: '@sobatbunda.ofc', precision: 'exact', quality: 'high' },
        platformSessionId: { rawText: null, precision: 'unknown', quality: 'missing' },
      },
      metrics: {
        gmv: { rawText: 'Rp 0', precision: 'exact', quality: 'high' },
        unitsSold: { rawText: '0', precision: 'exact', quality: 'high' },
        orders: { rawText: null, precision: 'unknown', quality: 'missing' },
        newFollowers: { rawText: '0', precision: 'exact', quality: 'high' },
        comments: { rawText: '14', precision: 'exact', quality: 'high' },
        liveImpressions: { rawText: '1.250', precision: 'exact', quality: 'high' },
        views: { rawText: '320', precision: 'exact', quality: 'high' },
        uniqueViewers: { rawText: null, precision: 'unknown', quality: 'missing' },
        productImpressions: { rawText: null, precision: 'unknown', quality: 'missing' },
        liveGifts: { rawText: '0', precision: 'exact', quality: 'high' },
      },
    },
    { evidenceId: 'ev-test-1', modelUsed: 'test-model', secondaryPassUsed: false }
  );

  // Future schedule date MUST be excluded from broadcastDateIso
  assert.equal(normalized.identity.broadcastDateIso.value, null);
  assert.equal(normalized.ignoredFutureScheduleText, '24 December, 17:16');

  // Explicit 0 values MUST stay 0 (NOT null); missing values MUST stay null (NOT 0)
  assert.equal(normalized.metrics.gmvIdr.value, 0);
  assert.equal(normalized.metrics.unitsSold.value, 0);
  assert.equal(normalized.metrics.newFollowers.value, 0);
  assert.equal(normalized.metrics.liveGifts.value, 0);
  assert.equal(normalized.metrics.orders.value, null);
  assert.equal(normalized.metrics.uniqueViewers.value, null);
  assert.equal(normalized.metrics.productImpressions.value, null);

  // Distinct metric mappings preserved
  assert.equal(normalized.metrics.liveImpressions.value, 1250);
  assert.equal(normalized.metrics.views.value, 320);
  assert.equal(normalized.metrics.comments.value, 14);
});

test('4-tier date priority: report_explicit > filename > exif_metadata > missing', () => {
  const fromReport = resolveBroadcastDateFallback({
    explicitDateIso: '2026-12-20',
    explicitRawText: '20 Des 2026',
    originalFilename: 'WhatsApp Image 2026-12-23 at 17.25.44.webp',
    exifDateIso: '2026-12-21',
  });
  assert.equal(fromReport.source, 'report_explicit');
  assert.equal(fromReport.dateIso, '2026-12-20');
  assert.equal(fromReport.needsConfirmation, false);

  const fromFilename = resolveBroadcastDateFallback({
    explicitDateIso: '2026-12-24',
    explicitRawText: '24 December, 17:16',
    ignoredFutureScheduleText: '24 December, 17:16',
    originalFilename: 'WhatsApp Image 2026-12-23 at 17.25.44.webp',
    exifDateIso: '2026-12-21',
  });
  assert.equal(fromFilename.source, 'filename');
  assert.equal(fromFilename.dateIso, '2026-12-23');
  assert.equal(fromFilename.confidence, 'provisional');
  assert.equal(fromFilename.needsConfirmation, true);
  assert.equal(
    getDateSourceLabel(fromFilename.source, fromFilename.confidence),
    'Filename — awaiting confirmation'
  );

  const fromExif = resolveBroadcastDateFallback({
    explicitDateIso: null,
    originalFilename: 'untitled_shot.jpg',
    exifDateIso: '2026-12-22',
    exifRawText: '2026:12:22 19:00:00',
    exifSourceTag: 'DateTimeOriginal',
  });
  assert.equal(fromExif.source, 'exif_metadata');
  assert.equal(fromExif.dateIso, '2026-12-22');
  assert.equal(fromExif.confidence, 'provisional');
  assert.equal(fromExif.needsConfirmation, true);

  const missing = resolveBroadcastDateFallback({
    explicitDateIso: null,
    originalFilename: 'random_file.png',
    exifDateIso: null,
  });
  assert.equal(missing.source, 'missing');
  assert.equal(missing.dateIso, null);
  assert.equal(missing.confidence, 'missing');
  assert.equal(missing.needsConfirmation, true);
});

test('end-to-end post-LIVE uploads: provisional exclusion, dedup before Gemini, distinct same-date sessions, batch confirm & portfolio sync', async () => {
  await withTempStore(async () => {
    let geminiCalls = 0;
    const plan = new Map<number, (id: string) => LiveExtractionResult>([
      // 1) Explicit report date session (official UTS anchor)
      [
        1,
        (id) =>
          makePostLiveExtraction(id, {
            date: '2026-11-20',
            startTime: '19:00',
            title: 'UTS Official LIVE',
            views: 1000,
            likes: 4000,
            liveImpressions: 3000,
            comments: 50,
            newFollowers: 10,
            unitsSold: 4,
            gmvIdr: 450000,
            liveGifts: 20,
          }),
      ],
      // 2) WhatsApp post-LIVE summary with NO report date & future schedule 24 Dec 17:16
      [
        2,
        (id) =>
          makePostLiveExtraction(id, {
            date: null,
            ignoredFutureScheduleText: '24 December, 17:16',
            liveImpressions: 800,
            views: 250,
            comments: 12,
            newFollowers: 0,
            unitsSold: 0,
            gmvIdr: 0,
            liveGifts: 0,
          }),
      ],
      // 3) Second DISTINCT post-LIVE summary on the SAME date (2026-12-23)
      [
        3,
        (id) =>
          makePostLiveExtraction(id, {
            date: null,
            liveImpressions: 600,
            views: 180,
            comments: 9,
            newFollowers: 3,
            unitsSold: 2,
            gmvIdr: 220000,
            liveGifts: 5,
          }),
      ],
      // 4) EXIF-only screenshot with no filename date & no report date
      [
        4,
        (id) =>
          makePostLiveExtraction(id, {
            date: null,
            liveImpressions: 400,
            views: 150,
            comments: 4,
            newFollowers: 1,
            unitsSold: 0,
            gmvIdr: 0,
            liveGifts: 0,
          }),
      ],
      // 5) No usable date anywhere
      [
        5,
        (id) =>
          makePostLiveExtraction(id, {
            date: null,
            views: 99,
          }),
      ],
    ]);

    setExtractorOverrideForTests(async ({ evidenceId }) => {
      geminiCalls += 1;
      const fn = plan.get(geminiCalls);
      assert.ok(fn, `Unexpected Gemini call #${geminiCalls}`);
      return fn(evidenceId);
    });

    // Upload 1: explicit UTS session
    const r1 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 1001),
      originalFilename: 'uts_report.png',
    });
    assert.equal(r1.session?.dateSource, 'report_explicit');
    assert.equal(r1.session?.eligibleForTotals, true);
    await updateLiveChronicleConfig({ officialUtsSessionId: r1.session!.id });

    // Upload 2: WhatsApp filename date + ignored future schedule
    const bufWa1 = makeSyntheticPng(720, 1280, 1002);
    const r2 = await processUploadedEvidenceFile({
      buffer: bufWa1,
      originalFilename: 'WhatsApp Image 2026-12-23 at 17.25.44.webp',
    });
    assert.equal(r2.session?.broadcastDateIso, '2026-12-23');
    assert.equal(r2.session?.dateSource, 'filename');
    assert.equal(r2.session?.dateConfidence, 'provisional');
    assert.equal(r2.session?.dateNeedsConfirmation, true);
    assert.equal(r2.session?.eligibleForTotals, false);
    assert.equal(r2.session?.ignoredFutureScheduleText, '24 December, 17:16');
    assert.equal(r2.session?.metrics.gmvIdr.value, 0);
    assert.equal(r2.session?.metrics.unitsSold.value, 0);
    assert.equal(r2.session?.metrics.newFollowers.value, 0);
    assert.equal(r2.session?.metrics.orders.value, null);

    // Duplicate upload with RENAMED file skips Gemini completely
    const callsBeforeDup = geminiCalls;
    const dup = await processUploadedEvidenceFile({
      buffer: bufWa1,
      originalFilename: 'RENAMED_DIFFERENT_DATE_2026-12-30.png',
    });
    assert.equal(dup.duplicate, true);
    assert.equal(dup.status, 'duplicate_skipped');
    assert.equal(geminiCalls, callsBeforeDup);

    // Upload 3: Distinct second session on SAME provisional date 2026-12-23 stays separate!
    const r3 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 1003),
      originalFilename: 'WhatsApp Image 2026-12-23 at 20.15.00.jpeg',
    });
    assert.equal(r3.session?.broadcastDateIso, '2026-12-23');
    assert.notEqual(r3.session?.id, r2.session?.id);

    // Upload 4: EXIF capture date fallback
    const jpegWithExif = makeSyntheticJpegWithExif(720, 1280, '2026:12:18 19:10:00');
    const r4 = await processUploadedEvidenceFile({
      buffer: jpegWithExif,
      originalFilename: 'post_live_summary.jpg',
    });
    assert.equal(r4.session?.broadcastDateIso, '2026-12-18');
    assert.equal(r4.session?.dateSource, 'exif_metadata');
    assert.equal(r4.session?.dateConfidence, 'provisional');
    assert.equal(r4.session?.eligibleForTotals, false);

    // Upload 5: No usable date anywhere stays unresolved
    const r5 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 1005),
      originalFilename: 'mystery_shot.png',
    });
    assert.equal(r5.status, 'unresolved');
    assert.equal(r5.session, null);

    // BEFORE confirmation: provisional sessions MUST NOT inflate public session count or totals
    const beforeSnap = await buildPresentationSnapshot();
    assert.equal(beforeSnap.totals.sessionCount, 1);
    assert.equal(beforeSnap.totals.validatedSessionCount, 1);
    assert.equal(beforeSnap.totals.metrics.views.total, 1000);
    assert.equal(beforeSnap.totals.metrics.liveImpressions.total, 3000);
    assert.equal(beforeSnap.totals.metrics.gmvIdr.total, 450000);

    // Batch confirm r2, r3, and r4 (editing r4's date to 2026-11-15 so it classifies as before_uts)
    const batch = await confirmSessionsBatch([
      { sessionId: r2.session!.id },
      { sessionId: r3.session!.id },
      { sessionId: r4.session!.id, broadcastDateIso: '2026-11-15' },
    ]);
    assert.equal(batch.confirmed.length, 3);
    assert.equal(batch.skipped.length, 0);

    // AFTER confirmation: all 4 confirmed sessions appear chronologically & update cumulative totals
    const afterSnap = await buildPresentationSnapshot();
    assert.equal(afterSnap.totals.sessionCount, 4);
    assert.equal(afterSnap.totals.validatedSessionCount, 4);
    assert.equal(afterSnap.totals.metrics.views.total, 1000 + 250 + 180 + 150);
    assert.equal(afterSnap.totals.metrics.liveImpressions.total, 3000 + 800 + 600 + 400);
    assert.equal(afterSnap.totals.metrics.gmvIdr.total, 450000 + 0 + 220000 + 0);
    assert.equal(afterSnap.totals.metrics.liveGifts.total, 20 + 0 + 5 + 0);
    assert.equal(afterSnap.totals.phases.before_uts.sessionCount, 1);
    assert.equal(afterSnap.totals.phases.uts_milestone.sessionCount, 1);
    assert.equal(afterSnap.totals.phases.after_uts.sessionCount, 2);

    // Verify chronological order: 2026-11-15 -> 2026-11-20 -> 2026-12-23 -> 2026-12-23
    assert.deepEqual(
      afterSnap.sessions.map((s) => s.broadcastDateIso),
      ['2026-11-15', '2026-11-20', '2026-12-23', '2026-12-23']
    );

    const store = await readLiveStore();
    assert.equal(store.evidence.length, 5); // duplicate was NOT stored twice
  });
});

test('POST /api/live/sessions/confirm-batch enforces admin auth and validates dates', async () => {
  await withTempStore(async () => {
    setExtractorOverrideForTests(async ({ evidenceId }) =>
      makePostLiveExtraction(evidenceId, { date: null, views: 120, gmvIdr: 0 })
    );

    const app = express();
    app.use('/api/live', createLiveChronicleRouter());
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}/api/live`;

    try {
      const setup = await fetch(`${base}/auth/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'PostLiveAdminPassword1!' }),
      });
      const { token } = (await setup.json()) as { token: string };

      const up = await processUploadedEvidenceFile({
        buffer: makeSyntheticPng(720, 1280, 2001),
        originalFilename: 'WhatsApp Image 2026-12-23 at 17.25.44.webp',
      });
      assert.ok(up.session);

      // Unauthenticated confirm-batch rejected
      const unauth = await fetch(`${base}/sessions/confirm-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ sessionId: up.session!.id }] }),
      });
      assert.equal(unauth.status, 401);

      // Authenticated confirm-batch succeeds
      const okRes = await fetch(`${base}/sessions/confirm-batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: [{ sessionId: up.session!.id }] }),
      });
      assert.equal(okRes.status, 200);
      const data = (await okRes.json()) as { ok: boolean; confirmed: Array<{ id: string }> };
      assert.equal(data.ok, true);
      assert.equal(data.confirmed.length, 1);
      assert.equal(data.confirmed[0].id, up.session!.id);

      // Invalid date format rejected on PATCH
      const badDate = await fetch(`${base}/sessions/${up.session!.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ broadcastDateIso: '23-12-2026' }),
      });
      assert.equal(badDate.status, 400);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
