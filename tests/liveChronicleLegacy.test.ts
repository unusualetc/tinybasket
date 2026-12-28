import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createDefaultConfiguration, createEmptyMetricsMap } from '../src/lib/liveChronicleTypes.ts';
import { normalizePresentationSnapshot } from '../src/lib/liveChroniclePresentation.ts';
import { deriveLiveChronicle } from '../src/portfolio/liveChronicleEngine.ts';
import { readLiveStore, setLiveStoreDirForTests } from '../server/live/storage.ts';
import { buildPresentationSnapshot } from '../server/live/sessionEngine.ts';

test('normalizePresentationSnapshot & deriveLiveChronicle handle legacy snapshots missing diamonds', () => {
  const legacyMetrics: Record<string, any> = {
    views: { value: 420, rawText: '420', precision: 'exact', eligibleForTotals: true, conflict: false },
    likes: { value: 1200, rawText: '1.2K', precision: 'approximate', eligibleForTotals: true, conflict: false },
    comments: { value: 18, rawText: '18', precision: 'exact', eligibleForTotals: true, conflict: false },
  };
  // Intentionally omit `diamonds` and other newer keys from session.metrics and totals.metrics
  const rawLegacySnapshot = {
    source: 'backend_live',
    storageMode: 'vercel-kv+blob',
    config: {
      journeyStartMonth: '2026-11',
      journeyEndMonth: '2027-01',
      officialUtsSessionId: 'legacy-1',
      defaultRankingMetric: 'views',
    },
    sessions: [
      {
        id: 'legacy-1',
        broadcastDateIso: '2026-11-28',
        startTimeLocal: '19:00',
        endTimeLocal: '20:05',
        durationMinutes: 65,
        liveTitle: 'Sesi UTS Legacy',
        accountHandle: '@sobatbunda.ofc',
        phase: 'uts_milestone',
        isOfficialUtsSession: true,
        dataQualityStatus: 'automatically_processed',
        eligibleForTotals: true,
        metrics: legacyMetrics,
        demographics: null,
        publicThumbnailUrl: null,
        publicEvidence: [],
        evidenceCount: 1,
        updatedAtIso: '2026-11-28T13:05:00.000Z',
      },
    ],
    utsSession: null,
    totals: {
      sessionCount: 1,
      validatedSessionCount: 1,
      metrics: {
        views: { total: 420, includedSessions: 1, approximateIncluded: false },
      },
      phases: {},
    },
    generatedAtIso: '2026-11-28T13:10:00.000Z',
  };

  // Even before normalization, deriveLiveChronicle must not crash
  const directDerived = deriveLiveChronicle(rawLegacySnapshot as any);
  assert.equal(directDerived.completedSessions.length, 1);
  assert.equal(directDerived.totals.views.total, 420);
  assert.equal(directDerived.totals.diamonds.total, null);

  // Normalization backfills missing metric keys like `diamonds`
  const normalized = normalizePresentationSnapshot(rawLegacySnapshot);
  assert.ok(normalized);
  assert.equal(normalized!.sessions[0].metrics.diamonds.value, null);
  assert.equal(normalized!.sessions[0].metrics.diamonds.conflict, false);
  assert.equal(normalized!.totals.metrics.diamonds.total, null);
  assert.equal(normalized!.sessions[0].sessionCategory, 'official');
});

test('readLiveStore & buildPresentationSnapshot backfill legacy sessions missing diamonds without 500 error', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-live-legacy-'));
  setLiveStoreDirForTests(tmpDir);
  try {
    const legacyMetrics = { ...createEmptyMetricsMap() } as Record<string, any>;
    delete legacyMetrics.diamonds;
    legacyMetrics.views = {
      value: 310,
      rawText: '310',
      precision: 'exact',
      unit: 'count',
      sourceEvidenceId: 'ev-1',
      extractionQuality: 'high',
    };

    const legacyStore = {
      version: 1,
      sessions: [
        {
          id: 'sess-legacy',
          broadcastDateIso: '2026-11-28',
          startTimeLocal: '19:00',
          endTimeLocal: '20:00',
          durationMinutes: 60,
          liveTitle: 'UTS Legacy',
          accountHandle: '@sobatbunda.ofc',
          platformSessionId: null,
          sessionStatus: 'completed',
          phase: 'uts_milestone',
          isOfficialUtsSession: true,
          metrics: legacyMetrics,
          demographics: null,
          evidenceIds: ['ev-1'],
          thumbnailEvidenceId: null,
          dataQualityStatus: 'automatically_processed',
          validationIssues: [],
          eligibleForTotals: true,
          summaryNote: null,
          manualOverrides: {},
          createdAtIso: '2026-11-28T13:00:00.000Z',
          updatedAtIso: '2026-11-28T13:00:00.000Z',
        },
      ],
      evidence: [],
      config: createDefaultConfiguration('2026-11-28T13:00:00.000Z'),
      authCredential: null,
      updatedAtIso: '2026-11-28T13:00:00.000Z',
    };

    await fs.writeFile(path.join(tmpDir, 'store.json'), JSON.stringify(legacyStore), 'utf8');

    const store = await readLiveStore();
    assert.ok(store.sessions[0].metrics.diamonds);
    assert.equal(store.sessions[0].metrics.diamonds.value, null);
    assert.equal(store.sessions[0].sessionCategory, 'official');

    const snapshot = await buildPresentationSnapshot();
    assert.equal(snapshot.sessions.length, 1);
    assert.equal(snapshot.sessions[0].metrics.views.value, 310);
    assert.equal(snapshot.sessions[0].metrics.diamonds.value, null);
    assert.equal(snapshot.totals.metrics.diamonds.total, null);
  } finally {
    setLiveStoreDirForTests(null);
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
