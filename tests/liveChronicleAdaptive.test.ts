import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  HISTORICAL_LIVE_BASELINE,
  LIVE_METRIC_KEYS,
  type LiveMetricKey,
  type LivePresentationSession,
  type LivePresentationSnapshot,
} from '../src/lib/liveChronicleTypes.ts';
import {
  computeAdaptiveJourneyLayout,
  deriveLiveChronicle,
  selectJourneyTier,
} from '../src/portfolio/liveChronicleEngine.ts';

function makeMetricMap(
  overrides: Partial<
    Record<
      LiveMetricKey,
      { value: number | null; precision?: 'exact' | 'approximate' | 'unknown'; conflict?: boolean; eligibleForTotals?: boolean }
    >
  > = {}
): LivePresentationSession['metrics'] {
  const map = {} as LivePresentationSession['metrics'];
  for (const key of LIVE_METRIC_KEYS) {
    const o = overrides[key];
    const value = o?.value ?? null;
    map[key] = {
      value,
      rawText: value !== null ? String(value) : null,
      precision: o?.precision ?? (value !== null ? 'exact' : 'unknown'),
      eligibleForTotals: o?.eligibleForTotals ?? (value !== null && !o?.conflict),
      conflict: o?.conflict ?? false,
    };
  }
  return map;
}

function makeSession(
  id: string,
  dateIso: string,
  opts: Partial<{
    startTime: string;
    duration: number | null;
    uts: boolean;
    status: 'completed' | 'needs_review' | 'draft';
    likes: number | null;
    likesPrecision: 'exact' | 'approximate';
    likesConflict: boolean;
    views: number | null;
    comments: number | null;
    productClicks: number | null;
    newFollowers: number | null;
    peak: number | null;
    avgWatch: number | null;
    orders: number | null;
    gmv: number | null;
    malePercent: number | null;
  }> = {}
): LivePresentationSession {
  const isUts = Boolean(opts.uts);
  return {
    id,
    broadcastDateIso: dateIso,
    startTimeLocal: opts.startTime ?? '19:00',
    endTimeLocal: '20:00',
    durationMinutes: opts.duration === undefined ? 60 : opts.duration,
    liveTitle: `LIVE ${id}`,
    accountHandle: '@sobatbunda.ofc',
    sessionStatus: opts.status ?? 'completed',
    phase: isUts ? 'uts_milestone' : dateIso < '2026-11-20' ? 'before_uts' : 'after_uts',
    isOfficialUtsSession: isUts,
    dataQualityStatus: opts.likesConflict ? 'conflicting_evidence' : 'automatically_processed',
    eligibleForTotals: !opts.likesConflict,
    metrics: makeMetricMap({
      likes: { value: opts.likes ?? null, precision: opts.likesPrecision, conflict: opts.likesConflict },
      views: { value: opts.views ?? null },
      comments: { value: opts.comments ?? null },
      productClicks: { value: opts.productClicks ?? null },
      newFollowers: { value: opts.newFollowers ?? null },
      peakConcurrentViewers: { value: opts.peak ?? null },
      avgWatchSeconds: { value: opts.avgWatch ?? null },
      orders: { value: opts.orders ?? null },
      gmvIdr: { value: opts.gmv ?? null },
    }),
    demographics:
      opts.malePercent !== undefined && opts.malePercent !== null
        ? {
            malePercent: opts.malePercent,
            femalePercent: 100 - opts.malePercent,
            unknownGenderPercent: 0,
            ageGroups: [],
            topLocations: [],
            rawSummary: null,
            sourceEvidenceId: null,
          }
        : null,
    publicThumbnailUrl: null,
    publicEvidence: [],
    evidenceCount: 0,
    updatedAtIso: '2026-12-01T00:00:00.000Z',
  };
}

function makeSnapshot(sessions: LivePresentationSession[], officialUtsSessionId?: string | null): LivePresentationSnapshot {
  const emptyTotal = { total: null, includedSessions: 0, approximateIncluded: false };
  const metrics = {} as LivePresentationSnapshot['totals']['metrics'];
  for (const k of LIVE_METRIC_KEYS) metrics[k] = { ...emptyTotal };
  return {
    source: sessions.length > 0 ? 'backend_live' : 'empty',
    storageMode: 'local-dev',
    config: {
      journeyStartMonth: '2026-11',
      journeyEndMonth: '2027-01',
      officialUtsSessionId: officialUtsSessionId ?? sessions.find((s) => s.isOfficialUtsSession)?.id ?? null,
      defaultRankingMetric: 'likes',
    },
    sessions,
    utsSession: sessions.find((s) => s.isOfficialUtsSession) ?? null,
    totals: {
      sessionCount: sessions.length,
      validatedSessionCount: sessions.filter((s) => s.eligibleForTotals).length,
      metrics,
      phases: {
        before_uts: { sessionCount: 0, views: null, likes: null, orders: null },
        uts_milestone: { sessionCount: 0, views: null, likes: null, orders: null },
        after_uts: { sessionCount: 0, views: null, likes: null, orders: null },
        pending_uts_config: { sessionCount: 0, views: null, likes: null, orders: null },
      },
    },
    historicalBaseline: HISTORICAL_LIVE_BASELINE,
    generatedAtIso: new Date().toISOString(),
  };
}

function generateFixtureSessions(count: number): LivePresentationSession[] {
  const dates: string[] = [];
  const start = new Date(Date.UTC(2026, 10, 1)); // 2026-11-01
  for (let i = 0; i < count; i++) {
    const d = new Date(start.getTime() + Math.floor(i * (80 / Math.max(1, count))) * 86_400_000);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates.map((d, i) =>
    makeSession(`s-${String(i + 1).padStart(2, '0')}`, d, {
      startTime: i % 2 === 0 ? '13:00' : '19:30',
      duration: 45 + (i % 5) * 15,
      uts: i === Math.min(2, count - 1), // non-centered chronological position
      likes: (i + 1) * 100,
      views: (i + 1) * 50,
      comments: (i + 1) * 10,
      productClicks: (i + 1) * 4,
      newFollowers: i + 1,
      peak: 15 + i,
      avgWatch: 120 + i * 5,
      malePercent: 60,
    })
  );
}

test('Adaptive layouts handle 3, 7, 10, 15, 20, and 30 sessions cleanly', () => {
  const expectations: Array<[number, string, boolean]> = [
    [3, 'spacious', false],
    [7, 'spacious', false],
    [10, 'serpentine-2', false],
    [15, 'serpentine-3', true],
    [20, 'serpentine-3', true],
    [30, 'month-sections', true],
  ];

  for (const [count, expectedTier, expectedCompact] of expectations) {
    // Shuffle input to verify chronological sorting
    const raw = generateFixtureSessions(count).reverse();
    const derived = deriveLiveChronicle(makeSnapshot(raw));
    const layout = computeAdaptiveJourneyLayout(derived.completedSessions);

    assert.equal(derived.completedSessions.length, count, `count=${count}`);
    assert.equal(selectJourneyTier(count), expectedTier, `tier=${count}`);
    assert.equal(layout.tier, expectedTier);
    assert.equal(layout.compactMode, expectedCompact);
    assert.equal(layout.checkpoints.length, count);

    const uniqueIds = new Set(layout.checkpoints.map((c) => c.sessionId));
    assert.equal(uniqueIds.size, count);

    // Every checkpoint stays inside safe map bounds
    for (const cp of layout.checkpoints) {
      assert.ok(cp.leftPct > 0 && cp.leftPct < 100, `leftPct out of bounds for ${count}: ${cp.leftPct}`);
      assert.ok(cp.topPct > 0 && cp.topPct < 100, `topPct out of bounds for ${count}: ${cp.topPct}`);
    }

    // Strict chronological ordering
    for (let i = 1; i < derived.completedSessions.length; i++) {
      const prev = derived.completedSessions[i - 1].session.broadcastDateIso!;
      const curr = derived.completedSessions[i].session.broadcastDateIso!;
      assert.ok(prev <= curr, `Chronology violated at ${i} for count=${count}`);
    }
  }
});

test('Same-date sessions remain distinct and UTS stays unique at its real date', () => {
  const sessions = [
    makeSession('morning', '2026-11-20', { startTime: '10:00', likes: 300, uts: true }),
    makeSession('evening', '2026-11-20', { startTime: '19:30', likes: 500, uts: true }), // duplicate uts flag
    makeSession('later-1', '2026-12-05', { likes: 900 }),
    makeSession('later-2', '2026-12-10', { likes: 400 }),
  ];

  const derived = deriveLiveChronicle(makeSnapshot(sessions, 'morning'));
  assert.equal(derived.completedSessions.length, 4);
  assert.equal(derived.completedSessions[0].displayLabel, '20 Nov · 10:00');
  assert.equal(derived.completedSessions[1].displayLabel, '20 Nov · 19:30');
  assert.equal(derived.completedSessions[0].sameDateCount, 2);
  assert.equal(derived.completedSessions[1].sameDateCount, 2);

  // UTS counted strictly once at chronological index 0 (not arbitrarily centered!)
  const utsMatches = derived.completedSessions.filter((cs) => cs.session.isOfficialUtsSession);
  assert.equal(utsMatches.length, 1);
  assert.equal(utsMatches[0].session.id, 'morning');
  assert.equal(utsMatches[0].orderIndex, 0);
});

test('Record holder transfers dynamically, UTS can hold record, and <3 comparable disables ranking', () => {
  // Only 2 comparable sessions -> ranking disabled
  const twoSessions = [
    makeSession('a', '2026-11-10', { likes: 500 }),
    makeSession('b', '2026-11-12', { likes: 1200 }),
    makeSession('c-missing', '2026-11-14', { likes: null }),
  ];
  const dTwo = deriveLiveChronicle(makeSnapshot(twoSessions));
  assert.equal(dTwo.rankingActive, false);
  assert.equal(dTwo.recordHolderIds.length, 0);
  assert.equal(dTwo.completedSessions[2].classification.tier, 'regular');

  // 3 comparable sessions where UTS is highest
  const threeSessions = [
    makeSession('uts-top', '2026-11-15', { likes: 1500, uts: true }),
    makeSession('s2', '2026-11-20', { likes: 800 }),
    makeSession('s3', '2026-11-25', { likes: 600 }),
  ];
  const dThree = deriveLiveChronicle(makeSnapshot(threeSessions));
  assert.equal(dThree.rankingActive, true);
  assert.deepEqual(dThree.recordHolderIds, ['uts-top']);
  assert.equal(dThree.utsSession?.classification.tier, 'record_holder');
  assert.equal(dThree.utsSession?.session.isOfficialUtsSession, true);

  // Adding a higher session transfers the golden crown cleanly
  const fourSessions = [
    ...threeSessions,
    makeSession('new-king', '2026-12-01', { likes: 2400 }),
  ];
  const dFour = deriveLiveChronicle(makeSnapshot(fourSessions));
  assert.deepEqual(dFour.recordHolderIds, ['new-king']);
  assert.equal(dFour.utsSession?.classification.tier, 'regular');
});

test('Approximate uncertainty and exact ties safeguard rankings & achievements', () => {
  const approxSessions = [
    makeSession('exact-1', '2026-11-10', { likes: 1000, views: 500 }),
    makeSession('approx-top', '2026-11-15', { likes: 1020, likesPrecision: 'approximate', views: 500 }),
    makeSession('exact-low', '2026-11-20', { likes: 300, views: 500 }),
  ];
  const dApprox = deriveLiveChronicle(makeSnapshot(approxSessions));
  assert.equal(dApprox.recordUncertain, true);
  assert.equal(dApprox.recordHolderIds.length, 0);
  // Views are an exact 3-way tie -> flagged as tied
  const mostWatched = dApprox.activeAchievementSummary.find((a) => a.id === 'most_watched');
  assert.equal(mostWatched?.isTied, true);
  assert.equal(mostWatched?.sessionIds.length, 3);
});

test('Aggregation excludes duplicates, draft sessions, non-additive metrics, and multi-session demographics', () => {
  const base = makeSession('s1', '2026-11-10', {
    likes: 400,
    views: 200,
    comments: 0, // genuine zero!
    productClicks: 15,
    newFollowers: 5,
    peak: 30,
    avgWatch: 90,
    orders: 2,
    gmv: 78000,
    malePercent: 60,
  });
  const duplicateRef = { ...base }; // exact duplicate session ID
  const planned = makeSession('planned-x', '2026-12-20', {
    status: 'draft',
    likes: 99999,
    views: 99999,
  });
  const conflicting = makeSession('conflict-y', '2026-11-22', {
    likes: 5000,
    likesConflict: true,
    malePercent: 70,
  });
  const s2 = makeSession('s2', '2026-11-25', {
    likes: 600,
    views: 300,
    comments: 20,
    productClicks: 10,
    newFollowers: 8,
    peak: 50,
    avgWatch: 180,
    orders: 3,
    gmv: 120000,
    malePercent: 80,
  });

  const derived = deriveLiveChronicle(makeSnapshot([base, duplicateRef, planned, conflicting, s2]));
  assert.equal(derived.totals.sessionCount, 3); // s1, conflict-y, s2 (duplicate & draft excluded)
  assert.equal(derived.totals.likes.total, 1000); // conflict-y excluded
  assert.equal(derived.totals.views.total, 500);
  assert.equal(derived.totals.comments.total, 20); // genuine 0 + 20 = 20
  assert.equal(derived.totals.orders.total, 5);
  assert.equal(derived.totals.gmvIdr.total, 198000);

  // Non-additive metrics strictly stay null
  assert.equal(derived.totals.peakConcurrentViewers.total, null);
  assert.equal(derived.totals.peakConcurrentViewers.nonAdditive, true);
  assert.equal(derived.totals.avgWatchSeconds.total, null);
  assert.equal(derived.totals.avgWatchSeconds.nonAdditive, true);

  // Cumulative demographics disabled across multiple sessions
  assert.equal(derived.cumulativeDemographicsAllowed, false);
  assert.equal(derived.singleSessionDemographics, null);
});

test('32-slide, 5-chapter portfolio structure matches narrative order with zero duplicates or gaps', () => {
  const source = fs.readFileSync(
    path.resolve(process.cwd(), 'src/portfolio/portfolioData.ts'),
    'utf8'
  );
  const blockMatch = source.match(/export const PORTFOLIO_SLIDES[\s\S]*?\n\];/);
  assert.ok(blockMatch, 'PORTFOLIO_SLIDES export must exist');
  const ids = [...blockMatch[0].matchAll(/^\s*id:\s*'([^']+)'/gm)].map((m) => m[1]);
  const numbers = [...blockMatch[0].matchAll(/^\s*number:\s*(\d+),/gm)].map((m) => Number(m[1]));

  const expectedIds = [
    // Chapter I (01–07)
    'slide-01',
    'chapter-01-cover',
    'slide-02',
    'slide-03-obj',
    'slide-why-sobatbunda',
    'slide-brand-dna',
    'slide-03',
    // Chapter II (08–13)
    'chapter-02-cover',
    'slide-04',
    'slide-05',
    'slide-06',
    'slide-07',
    'slide-15',
    // Chapter III (14–17)
    'chapter-03-cover',
    'slide-08',
    'slide-09',
    'slide-10',
    // Chapter IV (18–24)
    'chapter-04-cover',
    'slide-12',
    'slide-live-journey',
    'slide-13',
    'slide-14',
    'slide-analytics-room',
    'slide-store-numbers',
    // Chapter V (25–32)
    'chapter-05-cover',
    'slide-16',
    'slide-18-eval',
    'slide-17',
    'slide-19-rec',
    'slide-20-synth',
    'slide-03-bts',
    'slide-18',
  ];

  assert.equal(ids.length, 32);
  assert.equal(new Set(ids).size, 32, 'All slide IDs must be unique');
  assert.deepEqual(ids, expectedIds);
  assert.deepEqual(
    numbers,
    Array.from({ length: 32 }, (_, i) => i + 1),
    'Slide numbers must be contiguous 1..32 with zero gaps'
  );
  assert.equal(ids.includes('slide-11'), false);
  assert.ok(blockMatch[0].includes("headline: 'TikTok Ads Performance'"));
});

test('Zero static liveSessions imports remain inside active LIVE Chronicle slides', () => {
  const files = [
    'src/portfolio/slides/Slide18TikTokLiveExecution.tsx',
    'src/portfolio/slides/SlideLiveJourney.tsx',
    'src/portfolio/slides/LivePerformancePassport.tsx',
    'src/portfolio/slides/Chapter4Slides.tsx',
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      content.includes("from '../liveSessions'") || content.includes('from "../liveSessions"'),
      false,
      `${rel} must not import static liveSessions.ts`
    );
  }
});
