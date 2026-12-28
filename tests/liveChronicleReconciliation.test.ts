import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  createEmptyMetricValue,
  createEmptyMetricsMap,
  type LiveExtractionResult,
  type LiveHistorySessionRow,
  type LivePresentationSession,
  type LivePresentationSnapshot,
} from '../src/lib/liveChronicleTypes.ts';
import { deriveLiveChronicle } from '../src/portfolio/liveChronicleEngine.ts';
import { setExtractorOverrideForTests } from '../server/live/extractor.ts';
import { resetUploadRateLimitForTests } from '../server/live/imageSecurity.ts';
import {
  parsePartialMonthDay,
  resolvePartialDateAgainstHistory,
} from '../server/live/numberDateParser.ts';
import {
  applyReconciliationActions,
  buildPresentationSnapshot,
  buildReconciliationPreview,
  bulkApproveSafeEvidence,
  bulkSetSessionCategory,
  confirmSessionsBatch,
  processUploadedEvidenceFile,
  updateLiveChronicleConfig,
  updateSessionManually,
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
    `recon-${tag}-${crypto.createHash('md5').update(String(tag)).digest('hex')}`,
    'ascii'
  );
  const txtLen = Buffer.alloc(4);
  txtLen.writeUInt32BE(payload.length, 0);
  const txtType = Buffer.from('tEXt', 'ascii');
  const txtCrc = Buffer.alloc(4);

  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([signature, ihdrLen, ihdrType, ihdrData, ihdrCrc, txtLen, txtType, payload, txtCrc, iend]);
}

function numField(evidenceId: string, val: number | null | undefined, unit: 'count' | 'idr' = 'count') {
  if (typeof val !== 'number') return createEmptyMetricValue<number>(unit);
  return {
    value: val,
    rawText: unit === 'idr' ? `Rp ${val.toLocaleString('id-ID')}` : String(val),
    precision: 'exact' as const,
    unit,
    sourceEvidenceId: evidenceId,
    extractionQuality: 'high' as const,
  };
}

function strField(evidenceId: string, val: string | null | undefined) {
  if (!val) return createEmptyMetricValue<string>();
  return {
    value: val,
    rawText: val,
    precision: 'exact' as const,
    sourceEvidenceId: evidenceId,
    extractionQuality: 'high' as const,
  };
}

function makeHistoryRow(
  evidenceId: string,
  rowIndex: number,
  opts: {
    broadcastDateIso?: string | null;
    broadcastDateRaw?: string | null;
    partialDateMonthDay?: string | null;
    startTimeLocal?: string | null;
    endTimeLocal?: string | null;
    durationMinutes?: number | null;
    liveTitle?: string | null;
    views?: number | null;
    diamonds?: number | null;
    liveGifts?: number | null;
    likes?: number | null;
    comments?: number | null;
    newFollowers?: number | null;
    orders?: number | null;
    unitsSold?: number | null;
    gmvIdr?: number | null;
    isCompleteRow?: boolean;
  }
): LiveHistorySessionRow {
  return {
    rowIndex,
    broadcastDateRaw: opts.broadcastDateRaw ?? opts.broadcastDateIso ?? null,
    broadcastDateIso: opts.broadcastDateIso ?? null,
    partialDateMonthDay: opts.partialDateMonthDay ?? null,
    startTimeLocal: opts.startTimeLocal ?? null,
    endTimeLocal: opts.endTimeLocal ?? null,
    durationRaw: typeof opts.durationMinutes === 'number' ? `${opts.durationMinutes} min` : null,
    durationMinutes: opts.durationMinutes ?? null,
    liveTitle: opts.liveTitle ?? null,
    platformSessionId: null,
    views: numField(evidenceId, opts.views),
    diamonds: numField(evidenceId, opts.diamonds),
    liveGifts: numField(evidenceId, opts.liveGifts),
    likes: numField(evidenceId, opts.likes),
    comments: numField(evidenceId, opts.comments),
    newFollowers: numField(evidenceId, opts.newFollowers),
    orders: numField(evidenceId, opts.orders),
    unitsSold: numField(evidenceId, opts.unitsSold),
    gmvIdr: numField(evidenceId, opts.gmvIdr, 'idr'),
    isCompleteRow: opts.isCompleteRow ?? true,
    incompleteReason: opts.isCompleteRow === false ? 'Header tanggal terpotong tanpa detail sesi' : null,
  };
}

function makeExtraction(
  evidenceId: string,
  opts: {
    evidenceType: LiveExtractionResult['evidenceType'];
    date?: string | null;
    partialDateRaw?: string | null;
    startTime?: string | null;
    endTime?: string | null;
    durationMinutes?: number | null;
    title?: string | null;
    containsPrivateAccountInfo?: boolean;
    views?: number | null;
    uniqueViewers?: number | null;
    comments?: number | null;
    likes?: number | null;
    unitsSold?: number | null;
    orders?: number | null;
    gmvIdr?: number | null;
    diamonds?: number | null;
    liveGifts?: number | null;
    historyRows?: LiveHistorySessionRow[];
  }
): LiveExtractionResult {
  const metrics = createEmptyMetricsMap();
  if (typeof opts.views === 'number') metrics.views = numField(evidenceId, opts.views);
  if (typeof opts.uniqueViewers === 'number') metrics.uniqueViewers = numField(evidenceId, opts.uniqueViewers);
  if (typeof opts.comments === 'number') metrics.comments = numField(evidenceId, opts.comments);
  if (typeof opts.likes === 'number') metrics.likes = numField(evidenceId, opts.likes);
  if (typeof opts.unitsSold === 'number') metrics.unitsSold = numField(evidenceId, opts.unitsSold);
  if (typeof opts.orders === 'number') metrics.orders = numField(evidenceId, opts.orders);
  if (typeof opts.gmvIdr === 'number') metrics.gmvIdr = numField(evidenceId, opts.gmvIdr, 'idr');
  if (typeof opts.diamonds === 'number') metrics.diamonds = numField(evidenceId, opts.diamonds);
  if (typeof opts.liveGifts === 'number') metrics.liveGifts = numField(evidenceId, opts.liveGifts);

  return {
    extractorVersion: '1.2.0',
    modelUsed: 'fixture-recon',
    extractedAtIso: new Date().toISOString(),
    secondaryPassUsed: false,
    evidenceType: opts.evidenceType,
    languageDetected: 'id',
    screenshotLegibility: 'clear',
    containsPrivateAccountInfo: Boolean(opts.containsPrivateAccountInfo),
    privateInfoNotes: opts.containsPrivateAccountInfo ? ['Username dan avatar penonton terdeteksi'] : [],
    identity: {
      broadcastDateIso: strField(evidenceId, opts.date),
      startTimeLocal: strField(evidenceId, opts.startTime),
      endTimeLocal: strField(evidenceId, opts.endTime),
      durationMinutes:
        typeof opts.durationMinutes === 'number'
          ? {
              value: opts.durationMinutes,
              rawText: `${opts.durationMinutes} min`,
              precision: 'exact',
              unit: 'minutes',
              sourceEvidenceId: evidenceId,
              extractionQuality: 'high',
            }
          : createEmptyMetricValue<number>('minutes'),
      liveTitle: strField(evidenceId, opts.title),
      accountHandle: strField(evidenceId, '@sobatbunda.ofc'),
      platformSessionId: createEmptyMetricValue<string>(),
    },
    metrics,
    demographics: null,
    historyRows: opts.historyRows,
    partialDateRaw: opts.partialDateRaw ?? null,
    unparsedNotes: [],
    warnings: [],
    rawPromptInjectionDetected: false,
    overallQualityScore: 90,
  };
}

async function withTempStore(fn: (dir: string) => Promise<void>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-recon-test-'));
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

test('partial month-day resolves strictly against verified history and stays unresolved when ambiguous', () => {
  const parsed = parsePartialMonthDay('Oct 29');
  assert.deepEqual(parsed, { month: 10, day: 29, rawText: 'Oct 29' });

  const unique = resolvePartialDateAgainstHistory(parsed, ['2026-10-29', '2026-11-12', '2026-12-03']);
  assert.equal(unique.resolvedDateIso, '2026-10-29');
  assert.deepEqual(unique.ambiguousMatches, []);

  const ambiguous = resolvePartialDateAgainstHistory('Oct 29', ['2025-10-29', '2026-10-29']);
  assert.equal(ambiguous.resolvedDateIso, null);
  assert.deepEqual(ambiguous.ambiguousMatches, ['2025-10-29', '2026-10-29']);

  const none = resolvePartialDateAgainstHistory('Oct 29', ['2026-11-12']);
  assert.equal(none.resolvedDateIso, null);
  assert.deepEqual(none.ambiguousMatches, []);
});

test('multi-row live_streams_history extracts 4 sessions from ONE image, skips incomplete rows, dedups overlapping history, and tracks duplicateSkippedCount', async () => {
  await withTempStore(async () => {
    let callNum = 0;
    setExtractorOverrideForTests(async ({ evidenceId }) => {
      callNum += 1;
      if (callNum === 1) {
        return makeExtraction(evidenceId, {
          evidenceType: 'live_streams_history',
          historyRows: [
            makeHistoryRow(evidenceId, 0, {
              broadcastDateIso: '2026-10-12',
              startTimeLocal: '10:00',
              endTimeLocal: '11:00',
              durationMinutes: 60,
              liveTitle: 'Sesi Oktober 1',
              views: 310,
              diamonds: 45,
            }),
            makeHistoryRow(evidenceId, 1, {
              broadcastDateIso: '2026-10-29',
              startTimeLocal: '19:00',
              endTimeLocal: '20:15',
              durationMinutes: 75,
              liveTitle: 'Sesi Oktober 2',
              views: 840,
              diamonds: 120,
            }),
            makeHistoryRow(evidenceId, 2, {
              broadcastDateIso: '2026-11-18',
              startTimeLocal: '18:30',
              endTimeLocal: '19:30',
              durationMinutes: 60,
              liveTitle: 'UTS SobatBunda',
              views: 1520,
              diamonds: 210,
            }),
            makeHistoryRow(evidenceId, 3, {
              broadcastDateIso: '2026-12-05',
              startTimeLocal: '14:00',
              endTimeLocal: '15:00',
              durationMinutes: 60,
              liveTitle: 'Sesi Desember 1',
              views: 500,
              diamonds: 60,
            }),
            // Partially visible date heading without session details — MUST be skipped
            makeHistoryRow(evidenceId, 4, {
              partialDateMonthDay: 'Dec 2',
              isCompleteRow: false,
            }),
          ],
        });
      }
      if (callNum === 2) {
        // Overlapping history screenshot: shares 2026-11-18 and 2026-12-05 + adds 2026-12-19
        return makeExtraction(evidenceId, {
          evidenceType: 'live_streams_history',
          historyRows: [
            makeHistoryRow(evidenceId, 0, {
              broadcastDateIso: '2026-11-18',
              startTimeLocal: '18:30',
              endTimeLocal: '19:30',
              durationMinutes: 60,
              liveTitle: 'UTS SobatBunda',
              views: 1520,
              diamonds: 210,
            }),
            makeHistoryRow(evidenceId, 1, {
              broadcastDateIso: '2026-12-05',
              startTimeLocal: '14:00',
              endTimeLocal: '15:00',
              durationMinutes: 60,
              liveTitle: 'Sesi Desember 1',
              views: 500,
              diamonds: 60,
            }),
            makeHistoryRow(evidenceId, 2, {
              broadcastDateIso: '2026-12-19',
              startTimeLocal: '16:00',
              endTimeLocal: '17:00',
              durationMinutes: 60,
              liveTitle: 'Sesi Desember 2',
              views: 610,
              diamonds: 85,
            }),
          ],
        });
      }
      // Call 3: Individual official overview enriching Oct 29 (with higher-rank source)
      return makeExtraction(evidenceId, {
        evidenceType: 'live_analysis_overview',
        partialDateRaw: 'Oct 29',
        startTime: '19:00',
        durationMinutes: 75,
        title: 'Sesi Oktober 2',
        views: 845,
        comments: 92,
        unitsSold: 7,
        gmvIdr: 560000,
        diamonds: 120,
      });
    });

    const img1 = makeSyntheticPng(720, 1280, 3001);
    const res1 = await processUploadedEvidenceFile({ buffer: img1, originalFilename: 'history_part1.png' });
    assert.equal(res1.status, 'created');

    let store = await readLiveStore();
    assert.equal(store.sessions.length, 4, 'Should create 4 sessions and skip incomplete row');
    assert.equal(store.evidence.length, 1, 'ONE image file stored for all 4 sessions');
    assert.equal(store.evidence[0].sessionIds?.length, 4, 'Single evidence links to all 4 session IDs');

    // Identical file renamed -> skipped & duplicateSkippedCount incremented
    const dupRes = await processUploadedEvidenceFile({ buffer: img1, originalFilename: 'history_copy_renamed.png' });
    assert.equal(dupRes.duplicate, true);
    assert.equal(dupRes.status, 'duplicate_skipped');
    assert.equal(callNum, 1, 'Gemini must not be called for SHA-256 duplicates');

    store = await readLiveStore();
    assert.equal(store.stats?.duplicateSkippedCount, 1);

    // Overlapping history screenshot -> only 1 new session (Dec 19), NO duplicates
    const img2 = makeSyntheticPng(720, 1280, 3002);
    await processUploadedEvidenceFile({ buffer: img2, originalFilename: 'history_part2.png' });
    store = await readLiveStore();
    assert.equal(store.sessions.length, 5);

    // Individual official screenshot with partial date "Oct 29" enriches existing 2026-10-29 without summing views!
    const img3 = makeSyntheticPng(720, 1280, 3003);
    await processUploadedEvidenceFile({ buffer: img3, originalFilename: 'oct29_analysis.png' });
    store = await readLiveStore();
    assert.equal(store.sessions.length, 5, 'Should match existing Oct 29 session');
    const oct29 = store.sessions.find((s) => s.broadcastDateIso === '2026-10-29');
    assert.ok(oct29);
    assert.equal(oct29!.metrics.views.value, 845, 'Official individual overview supersedes history view count without summing');
    assert.equal(oct29!.metrics.comments.value, 92);
    assert.equal(oct29!.metrics.unitsSold.value, 7);
    assert.ok(
      (oct29!.metricProvenance?.views?.length || 0) >= 2,
      'Metric provenance keeps both history and official overview values'
    );
  });
});

test('reconciliation preview, privacy redaction gate, test broadcast exclusion, dynamic Oct–Jan periodLabel, and independent highlights', async () => {
  await withTempStore(async () => {
    let idx = 0;
    setExtractorOverrideForTests(async ({ evidenceId }) => {
      idx += 1;
      if (idx === 1) {
        // Contains private viewer info -> bulk approve MUST block it
        return makeExtraction(evidenceId, {
          evidenceType: 'key_metrics_viewership',
          date: '2026-10-15',
          startTime: '19:00',
          durationMinutes: 60,
          title: 'Most Viewed October',
          containsPrivateAccountInfo: true,
          views: 2500,
          uniqueViewers: 1800,
          comments: 12,
          unitsSold: 2,
          gmvIdr: 180000,
          diamonds: 40,
        });
      }
      if (idx === 2) {
        return makeExtraction(evidenceId, {
          evidenceType: 'live_center_screenshot',
          date: '2026-11-20',
          startTime: '19:00',
          durationMinutes: 90,
          title: 'UTS Milestone Live',
          views: 1100,
          comments: 185,
          unitsSold: 14,
          gmvIdr: 950000,
          diamonds: 200,
        });
      }
      if (idx === 3) {
        return makeExtraction(evidenceId, {
          evidenceType: 'live_analysis_overview',
          date: '2026-12-03',
          startTime: '20:00',
          durationMinutes: 60,
          title: 'December Regular Live',
          views: 700,
          comments: 45,
          unitsSold: 4,
          gmvIdr: 320000,
          diamonds: 60,
        });
      }
      if (idx === 4) {
        // Unverified filename date session -> appears in reconciliation preview
        return makeExtraction(evidenceId, {
          evidenceType: 'live_center_screenshot',
          date: null,
          views: 9999,
          comments: 999,
          unitsSold: 99,
          gmvIdr: 5000000,
        });
      }
      // Confirmed test broadcast
      return makeExtraction(evidenceId, {
        evidenceType: 'live_analysis_overview',
        date: '2027-01-10',
        startTime: '15:00',
        durationMinutes: 20,
        title: 'Tes Audio Mikrofon',
        views: 15000,
        comments: 500,
        unitsSold: 50,
        gmvIdr: 9000000,
      });
    });

    const r1 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 4001),
      originalFilename: 'oct_viewership.png',
    });
    const r2 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 4002),
      originalFilename: 'uts_live.png',
    });
    const r2b = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 4005),
      originalFilename: 'dec_regular.png',
    });
    const r3 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 4003),
      originalFilename: 'WhatsApp Image 2026-12-10 at 18.00.00.png',
    });
    const r4 = await processUploadedEvidenceFile({
      buffer: makeSyntheticPng(720, 1280, 4004),
      originalFilename: 'test_mic.png',
    });

    await updateLiveChronicleConfig({ officialUtsSessionId: r2.session!.id });
    await bulkSetSessionCategory([r4.session!.id], 'test');

    // Privacy gate: r1 has private info without redacted copy -> MUST be blocked
    const approveRes = await bulkApproveSafeEvidence([r1.evidence.id, r2.evidence.id]);
    assert.deepEqual(approveRes.approvedIds, [r2.evidence.id]);
    assert.equal(approveRes.blocked.length, 1);
    assert.equal(approveRes.blocked[0].evidenceId, r1.evidence.id);

    // Reconciliation preview detects unconfirmed session r3 without silently deleting/merging
    const storeBefore = await readLiveStore();
    const preview = buildReconciliationPreview(storeBefore);
    assert.ok(preview.newSessionsDetected.some((p) => p.sourceSessionId === r3.session!.id));

    // Dismiss proposal explicitly via applyReconciliationActions
    const dismissAction = preview.newSessionsDetected.find((p) => p.sourceSessionId === r3.session!.id)!;
    const afterDismiss = await applyReconciliationActions([{ proposalId: dismissAction.id, action: 'dismiss' }]);
    assert.equal(afterDismiss.dismissedCount, 1);
    assert.ok(
      !afterDismiss.preview.newSessionsDetected.some((p) => p.id === dismissAction.id),
      'Dismissed proposal should not reappear'
    );

    // Verify official snapshot excludes provisional r3 AND test broadcast r4 from official totals
    await updateSessionManually(r1.session!.id, { confirmValidated: true });
    await confirmSessionsBatch([{ sessionId: r2.session!.id }, { sessionId: r2b.session!.id }]);
    const snap = await buildPresentationSnapshot();
    assert.equal(snap.totals.sessionCount, 3, 'Only r1, r2, r2b count in official totals');
    assert.equal(snap.totals.metrics.views.total, 4300);
    assert.equal(snap.totals.metrics.diamonds.total, 300);
    assert.equal(snap.totals.metrics.uniqueViewers.nonAdditive, true);

    // Derive portfolio slide data — check dynamic Oct–Dec periodLabel, testSessions separation, & highlights
    const derived = deriveLiveChronicle(snap as LivePresentationSnapshot);
    assert.equal(derived.completedSessions.length, 3);
    assert.equal(derived.testSessions.length, 1);
    assert.match(derived.periodLabel, /Okt/i);

    const hasAward = (sessionId: string, awardId: string) =>
      (derived.achievementsBySessionId[sessionId] || []).some((a) => a.id === awardId);

    assert.equal(hasAward(r1.session!.id, 'most_watched'), true);
    assert.equal(hasAward(r2.session!.id, 'conversation_starter'), true);
    assert.equal(hasAward(r2.session!.id, 'best_selling'), true);
    assert.equal(hasAward(r2.session!.id, 'highest_gmv'), true);

    // Tie handling sanity check: two equal views sessions should both earn most_watched with isTied = true
    const cloneSession: LivePresentationSession = {
      ...snap.sessions[0],
      id: 'sess-tie-copy',
      broadcastDateIso: '2026-10-16',
    };
    const tiedDerived = deriveLiveChronicle({
      ...snap,
      sessions: [...snap.sessions, cloneSession],
    });
    const r1TieAward = (tiedDerived.achievementsBySessionId[r1.session!.id] || []).find(
      (a) => a.id === 'most_watched'
    );
    const cloneTieAward = (tiedDerived.achievementsBySessionId['sess-tie-copy'] || []).find(
      (a) => a.id === 'most_watched'
    );
    assert.equal(Boolean(r1TieAward?.isTied), true);
    assert.equal(Boolean(cloneTieAward?.isTied), true);
  });
});
