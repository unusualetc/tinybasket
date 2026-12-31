import crypto from 'node:crypto';
import {
  HISTORICAL_LIVE_BASELINE,
  LIVE_METRIC_DEFINITIONS,
  LIVE_METRIC_KEYS,
  createEmptyMetricValue,
  createEmptyMetricsMap,
  type ExtractedFieldValue,
  type LiveAiQuotaState,
  type LiveAllowedMimeType,
  type LiveBlobInboxImportRecord,
  type LiveBlobInboxItem,
  type LiveBlobInboxStatus,
  type LiveChronicleConfiguration,
  type LiveChronicleStoreData,
  type LiveDataQualityStatus,
  type LiveEvidenceRecord,
  type LiveEvidenceType,
  type LiveEvidenceVisibility,
  type LiveExtractionResult,
  type LiveHistorySessionRow,
  type LiveMetricKey,
  type LiveMetricProvenanceEntry,
  type LivePhaseClassification,
  type LivePresentationAggregate,
  type LivePresentationSession,
  type LivePresentationSnapshot,
  type LiveProcessingStage,
  type LiveReconciliationPreview,
  type LiveReconciliationProposal,
  type LiveSessionCategory,
  type LiveSessionMetricsMap,
  type LiveSessionRecord,
  type LiveValidationIssue,
} from '../../src/lib/liveChronicleTypes.ts';
import { detectGeminiQuotaError, extractLiveEvidenceWithGemini } from './extractor.ts';
import {
  extractExifCaptureDate,
  hammingDistanceFingerprint,
  sanitizeDisplayFilename,
  validateUploadedImageBuffer,
} from './imageSecurity.ts';
import {
  resolveBroadcastDateFallback,
  resolvePartialDateAgainstHistory,
  timeMinutesDiff,
} from './numberDateParser.ts';
import {
  BLOB_INBOX_PREFIX,
  deleteEvidenceImageBytes,
  getLiveStorageHealth,
  listBlobInboxObjects,
  mutateLiveStore,
  readBlobInboxObjectBytes,
  readEvidenceImageBytes,
  readLiveStore,
  saveEvidenceImageBytes,
  validateBlobInboxPathname,
} from './storage.ts';

/**
 * In-flight deduplication map keyed by SHA-256 content hash so concurrent uploads
 * of the exact same screenshot only execute Gemini extraction once.
 */
const inflightByHash = new Map<string, Promise<UploadEvidenceResult>>();

export interface UploadEvidenceResult {
  evidence: LiveEvidenceRecord;
  session: LiveSessionRecord | null;
  sessions?: LiveSessionRecord[];
  historySummary?: {
    totalRowsExtracted: number;
    completeRowsProcessed: number;
    incompleteRowsSkipped: number;
    createdSessionsCount: number;
    matchedExistingCount: number;
    ambiguousRowsCount: number;
  };
  status: 'created' | 'duplicate_skipped' | 'unresolved' | 'failed';
  duplicate: boolean;
  nearDuplicateOfEvidenceId?: string | null;
  stageHistory: LiveProcessingStage[];
  quotaExhausted?: boolean;
  message: string;
}

function getEvidenceSourceRank(type: LiveEvidenceType): number {
  switch (type) {
    case 'live_analysis_overview':
    case 'key_metrics_viewership':
    case 'key_metrics_engagement':
    case 'key_metrics_diamonds':
    case 'live_analytics_commerce':
      return 4; // Official individual LIVE Analytics reports
    case 'live_streams_history':
      return 3; // Official LIVE Analytics historical session list
    case 'live_center_screenshot':
      return 2; // Post-LIVE summary ("LIVE luar biasa!")
    default:
      return 1;
  }
}

function ensureStoreStats(store: LiveChronicleStoreData): { duplicateSkippedCount: number } {
  if (!store.stats) {
    store.stats = { duplicateSkippedCount: 0 };
  }
  return store.stats;
}

/**
 * Matches a single history row against existing sessions using strict identity signals.
 * Never merges solely on date or title.
 */
function buildRowSyntheticExtraction(
  row: LiveHistorySessionRow,
  parentExtraction: LiveExtractionResult,
  evidenceId: string
): LiveExtractionResult {
  const metrics = createEmptyMetricsMap();
  metrics.views = row.views;
  metrics.diamonds = row.diamonds;
  metrics.liveGifts = row.liveGifts;
  metrics.likes = row.likes;
  metrics.comments = row.comments;
  metrics.newFollowers = row.newFollowers;
  metrics.orders = row.orders;
  metrics.unitsSold = row.unitsSold;
  metrics.gmvIdr = row.gmvIdr;

  return {
    ...parentExtraction,
    historyRows: undefined,
    identity: {
      broadcastDateIso: row.broadcastDateIso
        ? {
            value: row.broadcastDateIso,
            rawText: row.broadcastDateRaw || row.broadcastDateIso,
            precision: 'exact',
            sourceEvidenceId: evidenceId,
            extractionQuality: 'high',
          }
        : createEmptyMetricValue<string>(),
      startTimeLocal: row.startTimeLocal
        ? {
            value: row.startTimeLocal,
            rawText: row.startTimeLocal,
            precision: 'exact',
            sourceEvidenceId: evidenceId,
            extractionQuality: 'high',
          }
        : createEmptyMetricValue<string>(),
      endTimeLocal: row.endTimeLocal
        ? {
            value: row.endTimeLocal,
            rawText: row.endTimeLocal,
            precision: 'exact',
            sourceEvidenceId: evidenceId,
            extractionQuality: 'high',
          }
        : createEmptyMetricValue<string>(),
      durationMinutes:
        row.durationMinutes !== null
          ? {
              value: row.durationMinutes,
              rawText: row.durationRaw || String(row.durationMinutes),
              precision: 'exact',
              unit: 'minutes',
              sourceEvidenceId: evidenceId,
              extractionQuality: 'high',
            }
          : createEmptyMetricValue<number>('minutes'),
      liveTitle: row.liveTitle
        ? {
            value: row.liveTitle,
            rawText: row.liveTitle,
            precision: 'exact',
            sourceEvidenceId: evidenceId,
            extractionQuality: 'high',
          }
        : createEmptyMetricValue<string>(),
      accountHandle: parentExtraction.identity.accountHandle,
      platformSessionId: row.platformSessionId
        ? {
            value: row.platformSessionId,
            rawText: row.platformSessionId,
            precision: 'exact',
            sourceEvidenceId: evidenceId,
            extractionQuality: 'high',
          }
        : createEmptyMetricValue<string>(),
    },
    metrics,
    dateSource: row.broadcastDateIso ? 'report_explicit' : 'missing',
    dateConfidence: row.broadcastDateIso ? 'high' : 'missing',
    dateRawEvidence: row.broadcastDateRaw || row.broadcastDateIso || null,
  };
}

/**
 * Picks the history row matching a specific session (when one history screenshot links to many sessions).
 */
function findBestHistoryRowForSession(
  ev: LiveEvidenceRecord,
  session: LiveSessionRecord
): LiveHistorySessionRow | null {
  const rows = ev.extraction?.historyRows;
  if (!rows || rows.length === 0) return null;
  const completeRows = rows.filter((r) => r.isCompleteRow);
  if (completeRows.length === 0) return null;

  if (session.platformSessionId) {
    const exactId = completeRows.find(
      (r) => r.platformSessionId && r.platformSessionId.trim() === session.platformSessionId!.trim()
    );
    if (exactId) return exactId;
  }

  let best: { row: LiveHistorySessionRow; score: number } | null = null;
  for (const r of completeRows) {
    let score = 0;
    if (session.broadcastDateIso && r.broadcastDateIso === session.broadcastDateIso) {
      score += 5;
    } else if (session.broadcastDateIso && r.broadcastDateIso && r.broadcastDateIso !== session.broadcastDateIso) {
      continue;
    }
    if (session.startTimeLocal && r.startTimeLocal) {
      const diff = Math.abs(
        Number(session.startTimeLocal.slice(0, 2)) * 60 +
          Number(session.startTimeLocal.slice(3, 5)) -
          (Number(r.startTimeLocal.slice(0, 2)) * 60 + Number(r.startTimeLocal.slice(3, 5)))
      );
      if (diff <= 5) score += 5;
      else if (diff >= 20) continue;
    }
    if (session.durationMinutes !== null && r.durationMinutes !== null) {
      if (Math.abs(session.durationMinutes - r.durationMinutes) <= 2) score += 3;
      else if (Math.abs(session.durationMinutes - r.durationMinutes) >= 15) continue;
    }
    const sim = titleSimilarity(session.liveTitle, r.liveTitle);
    if (sim >= 0.7) score += 3;

    if (score >= 5 && (!best || score > best.score)) {
      best = { row: r, score };
    }
  }
  return best?.row ?? null;
}

function normalizeHandle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().replace(/^@+/, '');
  return cleaned || null;
}

function normalizeTitle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || null;
}

function titleSimilarity(a: string | null, b: string | null): number {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const setA = new Set(na.split(' ').filter((w) => w.length > 1));
  const setB = new Set(nb.split(' ').filter((w) => w.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;
  let overlap = 0;
  for (const w of setA) {
    if (setB.has(w)) overlap += 1;
  }
  return overlap / Math.max(setA.size, setB.size);
}

/**
 * Compares extracted identity signals against an existing session WITHOUT ever
 * merging solely on identical dates or filenames.
 */
export function matchEvidenceToSession(
  extraction: LiveExtractionResult,
  sessions: LiveSessionRecord[]
): { kind: 'matched'; sessionId: string; reason: string } | { kind: 'new' } | { kind: 'ambiguous'; candidateIds: string[]; reason: string } {
  const id = extraction.identity;
  const exPlatformId = id.platformSessionId.value?.trim() || null;
  const exDate = id.broadcastDateIso.value;
  const exStart = id.startTimeLocal.value;
  const exEnd = id.endTimeLocal.value;
  const exDuration = id.durationMinutes.value;
  const exHandle = normalizeHandle(id.accountHandle.value);
  const exTitle = id.liveTitle.value;

  // 1) Strongest signal: exact platform session ID match
  if (exPlatformId) {
    const exactMatch = sessions.find(
      (s) => s.platformSessionId && s.platformSessionId.trim() === exPlatformId
    );
    if (exactMatch) {
      return { kind: 'matched', sessionId: exactMatch.id, reason: 'Platform session ID cocok persis.' };
    }
  }

  // If no broadcast date AND no platform session ID, cannot reliably identify a session
  if (!exDate) {
    if (extraction.evidenceType === 'broadcast_photo' && !exTitle && !exStart) {
      return { kind: 'ambiguous', candidateIds: [], reason: 'Foto siaran tanpa tanggal atau identitas sesi.' };
    }
    return {
      kind: 'ambiguous',
      candidateIds: [],
      reason: 'Tanggal siaran tidak terbaca dari screenshot. Disimpan di antrean belum teridentifikasi.',
    };
  }

  // Filter sessions on the exact same broadcast date
  const sameDate = sessions.filter((s) => {
    if (s.broadcastDateIso !== exDate) return false;
    // Different account handles never merge
    const sHandle = normalizeHandle(s.accountHandle);
    if (exHandle && sHandle && exHandle !== sHandle) return false;
    return true;
  });

  if (sameDate.length === 0) {
    return { kind: 'new' };
  }

  // Score each same-date candidate carefully
  const strongMatches: Array<{ id: string; score: number; reason: string }> = [];
  const conflictingOnDate: string[] = [];

  for (const s of sameDate) {
    let score = 0;
    const reasons: string[] = [];

    // Different platform IDs mean definitely separate sessions on same day
    if (exPlatformId && s.platformSessionId && exPlatformId !== s.platformSessionId) {
      conflictingOnDate.push(s.id);
      continue;
    }

    // Start time comparison
    if (exStart && s.startTimeLocal) {
      const diff = Math.abs(
        (Number(exStart.slice(0, 2)) * 60 + Number(exStart.slice(3, 5))) -
          (Number(s.startTimeLocal.slice(0, 2)) * 60 + Number(s.startTimeLocal.slice(3, 5)))
      );
      if (diff <= 5) {
        score += 5;
        reasons.push('waktu mulai cocok');
      } else if (diff >= 20) {
        // Clearly different session times on the same day!
        conflictingOnDate.push(s.id);
        continue;
      }
    }

    // End time comparison
    if (exEnd && s.endTimeLocal) {
      const diff = Math.abs(
        (Number(exEnd.slice(0, 2)) * 60 + Number(exEnd.slice(3, 5))) -
          (Number(s.endTimeLocal.slice(0, 2)) * 60 + Number(s.endTimeLocal.slice(3, 5)))
      );
      if (diff <= 5) {
        score += 4;
        reasons.push('waktu selesai cocok');
      } else if (diff >= 20) {
        conflictingOnDate.push(s.id);
        continue;
      }
    }

    // Duration comparison (secondary corroboration)
    if (exDuration !== null && s.durationMinutes !== null) {
      const durDiff = Math.abs(exDuration - s.durationMinutes);
      if (durDiff <= 2) {
        score += 3;
        reasons.push('durasi cocok');
      } else if (durDiff >= 15) {
        conflictingOnDate.push(s.id);
        continue;
      }
    }

    // Title similarity
    const sim = titleSimilarity(exTitle, s.liveTitle);
    if (sim >= 0.7) {
      score += 4;
      reasons.push('judul siaran cocok');
    } else if (exTitle && s.liveTitle && sim < 0.2) {
      // Very different titles on same date without matching time
      if (score < 4) {
        conflictingOnDate.push(s.id);
        continue;
      }
    }

    if (score >= 4) {
      strongMatches.push({ id: s.id, score, reason: reasons.join(', ') });
    }
  }

  if (strongMatches.length === 1) {
    return {
      kind: 'matched',
      sessionId: strongMatches[0].id,
      reason: `Cocok pada tanggal ${exDate}: ${strongMatches[0].reason}.`,
    };
  }

  if (strongMatches.length > 1) {
    strongMatches.sort((a, b) => b.score - a.score);
    if (strongMatches[0].score >= strongMatches[1].score + 3) {
      return {
        kind: 'matched',
        sessionId: strongMatches[0].id,
        reason: `Cocok terbaik pada tanggal ${exDate}: ${strongMatches[0].reason}.`,
      };
    }
    return {
      kind: 'ambiguous',
      candidateIds: strongMatches.map((m) => m.id),
      reason: `Lebih dari satu sesi pada ${exDate} memiliki identitas mirip.`,
    };
  }

  // If the new screenshot has explicit differentiating identity (start time, end time, platform ID, or title)
  // AND conflicted with every same-date session, it is a DISTINCT second session on the same date!
  const hasStrongDistinguishingInfo = Boolean(exPlatformId || exStart || exEnd || exTitle);
  if (hasStrongDistinguishingInfo && conflictingOnDate.length === sameDate.length) {
    return { kind: 'new' };
  }

  // Date-only match with no start/end/duration/title corroboration -> DO NOT blindly merge!
  if (!exStart && !exEnd && !exTitle && !exPlatformId) {
    // Provisional dates (filename/EXIF) must never merge solely by date or filename;
    // keep distinct same-date provisional uploads as separate pending cards for confirmation.
    if (
      extraction.dateSource === 'filename' ||
      extraction.dateSource === 'exif_metadata'
    ) {
      return { kind: 'new' };
    }
    return {
      kind: 'ambiguous',
      candidateIds: sameDate.map((s) => s.id),
      reason: `Screenshot hanya mencantumkan tanggal ${exDate} tanpa waktu/judul untuk memastikan sesi mana di antara ${sameDate.length} sesi.`,
    };
  }

  return { kind: 'new' };
}

function areMetricValuesConflicting(
  a: ExtractedFieldValue<number>,
  b: ExtractedFieldValue<number>
): boolean {
  if (a.value === null || b.value === null) return false;
  if (a.value === b.value) return false;

  // Approximate vs exact: allow rounding tolerance (e.g., 1.2K vs 1234 -> 1200 within 10%)
  const minVal = Math.min(a.value, b.value);
  const maxVal = Math.max(a.value, b.value);
  const diff = maxVal - minVal;
  if (a.precision === 'approximate' || b.precision === 'approximate') {
    const tol = Math.max(10, maxVal * 0.12);
    return diff > tol;
  }

  // Two exact figures that disagree
  return diff > 0;
}

function qualityRank(q: ExtractedFieldValue<any>['extractionQuality']): number {
  if (q === 'high') return 3;
  if (q === 'medium') return 2;
  if (q === 'low') return 1;
  return 0;
}

function choosePreferredField<T>(
  candidates: Array<ExtractedFieldValue<T>>
): ExtractedFieldValue<T> {
  const present = candidates.filter((c) => c.value !== null);
  if (present.length === 0) return createEmptyMetricValue<T>();
  present.sort((a, b) => {
    // Prefer exact over approximate
    if (a.precision === 'exact' && b.precision !== 'exact') return -1;
    if (b.precision === 'exact' && a.precision !== 'exact') return 1;
    // Prefer higher extraction quality
    return qualityRank(b.extractionQuality) - qualityRank(a.extractionQuality);
  });
  return { ...present[0] };
}

/**
 * Aggregates and cross-validates all evidence attached to a session,
 * preserving manual overrides when explicitly edited by an admin.
 */
export function recomputeSessionFromEvidence(
  session: LiveSessionRecord,
  allEvidence: LiveEvidenceRecord[]
): LiveSessionRecord {
  const attached = allEvidence.filter((e) => session.evidenceIds.includes(e.id));
  const extractedList = attached
    .filter((e) => e.extraction !== null)
    .map((e) => {
      const ev = e;
      const rawEx = e.extraction!;
      if (ev.evidenceType === 'live_streams_history' && rawEx.historyRows && rawEx.historyRows.length > 0) {
        const matchedRow = findBestHistoryRowForSession(ev, session);
        if (matchedRow) {
          return { ev, ex: buildRowSyntheticExtraction(matchedRow, rawEx, ev.id) };
        }
      }
      return { ev, ex: rawEx };
    });

  const issues: LiveValidationIssue[] = [];
  const nextMetrics: LiveSessionMetricsMap = createEmptyMetricsMap();
  const metricProvenance: Partial<Record<LiveMetricKey, LiveMetricProvenanceEntry[]>> = {};

  for (const key of LIVE_METRIC_KEYS) {
    const candidates = extractedList
      .map(({ ev, ex }) => {
        const rawField = ex.metrics?.[key];
        if (!rawField || typeof rawField !== 'object') return null;
        return {
          evId: ev.id,
          evType: ev.evidenceType,
          sourceRank: getEvidenceSourceRank(ev.evidenceType),
          recordedAtIso: ev.uploadedAtIso,
          field: { ...rawField, sourceEvidenceId: ev.id },
        };
      })
      .filter(
        (item): item is NonNullable<typeof item> =>
          item !== null && typeof item.field.value === 'number' && Number.isFinite(item.field.value)
      );

    // Preserve explicit admin override while keeping evidence provenance history
    if (session.manualOverrides?.[key] && session.metrics[key]?.manuallyEdited) {
      nextMetrics[key] = session.metrics[key];
      if (candidates.length > 0) {
        metricProvenance[key] = candidates.map((c) => ({
          evidenceId: c.evId,
          evidenceType: c.evType,
          value: c.field.value,
          rawText: c.field.rawText,
          precision: c.field.precision,
          recordedAtIso: c.recordedAtIso,
          sourceRank: c.sourceRank,
          selected: false,
        }));
      }
      continue;
    }

    if (candidates.length === 0) {
      nextMetrics[key] = createEmptyMetricValue<number>(LIVE_METRIC_DEFINITIONS[key].unit);
      continue;
    }

    // Rank candidates: prefer official report rank -> exact over approximate -> higher quality -> latest recorded
    const sorted = [...candidates].sort((a, b) => {
      if (b.sourceRank !== a.sourceRank) return b.sourceRank - a.sourceRank;
      if (a.field.precision === 'exact' && b.field.precision !== 'exact') return -1;
      if (b.field.precision === 'exact' && a.field.precision !== 'exact') return 1;
      const qDiff = qualityRank(b.field.extractionQuality) - qualityRank(a.field.extractionQuality);
      if (qDiff !== 0) return qDiff;
      return b.recordedAtIso.localeCompare(a.recordedAtIso);
    });

    const winner = sorted[0];
    const preferred = { ...winner.field };

    // Record provenance for ALL source reports (never discard post-LIVE vs official differences)
    metricProvenance[key] = sorted.map((c, idx) => ({
      evidenceId: c.evId,
      evidenceType: c.evType,
      value: c.field.value,
      rawText: c.field.rawText,
      precision: c.field.precision,
      recordedAtIso: c.recordedAtIso,
      sourceRank: c.sourceRank,
      selected: idx === 0,
    }));

    // Conflict check:
    // - If two SAME-rank official sources disagree, raise a blocking METRIC_CONFLICT error.
    // - If a lower-rank post-LIVE summary differs from a higher-rank official report, preserve both in
    //   provenance and prefer the latest official value with an informational note instead of blocking!
    let hasHardConflict = false;
    let hasSupersededDifference = false;
    const conflictValues: NonNullable<ExtractedFieldValue<number>['conflictValues']> = [];

    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        if (areMetricValuesConflicting(sorted[i].field, sorted[j].field)) {
          if (sorted[i].sourceRank === sorted[j].sourceRank) {
            hasHardConflict = true;
          } else {
            hasSupersededDifference = true;
          }
        }
      }
    }

    if (hasHardConflict || hasSupersededDifference) {
      for (const c of sorted) {
        conflictValues.push({
          evidenceId: c.evId,
          rawText: c.field.rawText,
          value: c.field.value,
          precision: c.field.precision,
        });
      }
    }

    if (hasHardConflict) {
      issues.push({
        code: 'METRIC_CONFLICT',
        severity: 'error',
        field: key,
        message: `Konflik nilai ${LIVE_METRIC_DEFINITIONS[key].label} antar laporan setara: ${sorted
          .map((c) => c.field.rawText || String(c.field.value))
          .join(' vs ')}.`,
        evidenceIds: sorted.map((c) => c.evId),
      });
    } else if (hasSupersededDifference) {
      issues.push({
        code: 'METRIC_PROVENANCE_NOTE',
        severity: 'info',
        field: key,
        message: `Nilai ${LIVE_METRIC_DEFINITIONS[key].label} memakai laporan resmi terbaru (${winner.field.rawText || winner.field.value}); angka sumber sebelumnya tetap disimpan.`,
        evidenceIds: sorted.map((c) => c.evId),
      });
    }

    nextMetrics[key] = {
      ...preferred,
      conflict: hasHardConflict,
      conflictValues: hasHardConflict || hasSupersededDifference ? conflictValues : undefined,
    };
  }

  // Identity fields
  const pickStr = (
    field: 'broadcastDateIso' | 'startTimeLocal' | 'endTimeLocal' | 'liveTitle' | 'accountHandle' | 'platformSessionId'
  ): string | null => {
    if (field !== 'platformSessionId' && session.manualOverrides?.[field]) {
      return session[field];
    }
    const chosen = choosePreferredField(
      extractedList.map(({ ex }) => ex.identity[field])
    );
    return chosen.value;
  };

  const broadcastDateIso = pickStr('broadcastDateIso');
  const startTimeLocal = pickStr('startTimeLocal');
  const endTimeLocal = pickStr('endTimeLocal');
  const liveTitle = pickStr('liveTitle');
  const accountHandle = pickStr('accountHandle');
  const platformSessionId = pickStr('platformSessionId');

  // Determine date provenance & confirmation requirement
  const evidenceDateSources = attached
    .map((e) => ({
      source: e.dateSource || e.extraction?.dateSource,
      confidence: e.dateConfidence || e.extraction?.dateConfidence,
      rawEvidence: e.dateRawEvidence ?? e.extraction?.dateRawEvidence ?? null,
    }))
    .filter((d) => d.source && d.source !== 'missing');

  const sourcePriority = ['report_explicit', 'filename', 'exif_metadata'];
  evidenceDateSources.sort(
    (a, b) => sourcePriority.indexOf(a.source!) - sourcePriority.indexOf(b.source!)
  );
  const bestEvDate = evidenceDateSources[0];
  const wasDateConfirmed =
    session.dateConfidence === 'confirmed' || Boolean(session.manualOverrides?.broadcastDateIso);

  let dateSource = session.dateSource;
  let dateConfidence = session.dateConfidence;
  let dateRawEvidence: string | null = session.dateRawEvidence ?? null;
  let dateNeedsConfirmation = false;

  const partialDateFromEvidence =
    attached.map((e) => e.extraction?.partialDateRaw).find((p): p is string => Boolean(p && p.trim())) ||
    null;

  if (!broadcastDateIso) {
    dateSource = 'missing';
    dateConfidence = 'missing';
    dateRawEvidence = partialDateFromEvidence || null;
    dateNeedsConfirmation = true;
  } else if (session.manualOverrides?.broadcastDateIso) {
    dateSource = 'manual';
    dateConfidence = 'confirmed';
    dateRawEvidence = session.dateRawEvidence ?? broadcastDateIso;
    dateNeedsConfirmation = false;
  } else if (wasDateConfirmed) {
    dateSource = session.dateSource || bestEvDate?.source || 'manual';
    dateConfidence = 'confirmed';
    dateRawEvidence = session.dateRawEvidence ?? bestEvDate?.rawEvidence ?? broadcastDateIso;
    dateNeedsConfirmation = false;
  } else if (bestEvDate?.source === 'report_explicit') {
    dateSource = 'report_explicit';
    dateConfidence = 'high';
    dateRawEvidence = bestEvDate.rawEvidence;
    dateNeedsConfirmation = false;
  } else if (bestEvDate?.source === 'filename' || bestEvDate?.source === 'exif_metadata') {
    dateSource = bestEvDate.source;
    dateConfidence = 'provisional';
    dateRawEvidence = bestEvDate.rawEvidence;
    dateNeedsConfirmation = true;
  } else {
    dateSource = session.dateSource || 'report_explicit';
    dateConfidence = session.dateConfidence || 'high';
    dateRawEvidence = session.dateRawEvidence ?? broadcastDateIso;
    dateNeedsConfirmation = false;
  }

  const ignoredFutureScheduleText =
    attached
      .map((e) => e.ignoredFutureScheduleText || e.extraction?.ignoredFutureScheduleText)
      .find((t): t is string => Boolean(t)) ||
    session.ignoredFutureScheduleText ||
    null;

  if (dateNeedsConfirmation && (dateSource === 'filename' || dateSource === 'exif_metadata')) {
    const label =
      dateSource === 'filename'
        ? 'nama file (awaiting confirmation)'
        : 'metadata EXIF gambar (awaiting confirmation)';
    issues.push({
      code: 'PROVISIONAL_DATE_CONFIRMATION',
      severity: 'warning',
      field: 'broadcastDateIso',
      message: `Tanggal siaran (${broadcastDateIso}) dideteksi dari ${label}. Mohon konfirmasi atau perbaiki tanggal sebelum masuk ke total performa.`,
    });
  } else if (!broadcastDateIso && partialDateFromEvidence) {
    issues.push({
      code: 'PROVISIONAL_DATE_CONFIRMATION',
      severity: 'warning',
      field: 'broadcastDateIso',
      message: `Tanggal parsial "${partialDateFromEvidence}" terlihat di gambar tanpa tahun. Mohon lengkapi tanggal & tahun siaran sebelum dikonfirmasi.`,
    });
  }

  let durationMinutes: number | null = session.manualOverrides?.durationMinutes
    ? session.durationMinutes
    : choosePreferredField(extractedList.map(({ ex }) => ex.identity.durationMinutes)).value;

  // Validate date & duration consistency
  if (startTimeLocal && endTimeLocal) {
    const computedDiff = timeMinutesDiff(startTimeLocal, endTimeLocal);
    if (computedDiff !== null && computedDiff > 0) {
      if (durationMinutes === null && !session.manualOverrides?.durationMinutes) {
        durationMinutes = computedDiff;
      } else if (durationMinutes !== null && Math.abs(durationMinutes - computedDiff) > 5) {
        issues.push({
          code: 'DURATION_MISMATCH',
          severity: 'warning',
          field: 'durationMinutes',
          message: `Durasi terekstrak (${durationMinutes} mnt) berbeda dari selisih waktu mulai–selesai (${computedDiff} mnt).`,
        });
      }
    }
  }

  // Numeric consistency checks
  const views = nextMetrics.views.value;
  const uniqueViewers = nextMetrics.uniqueViewers.value;
  if (views !== null && uniqueViewers !== null && uniqueViewers > views) {
    issues.push({
      code: 'UNIQUE_EXCEEDS_VIEWS',
      severity: 'error',
      field: 'uniqueViewers',
      message: `Unique Viewers (${uniqueViewers}) tidak boleh melebihi Total Views (${views}).`,
    });
  }

  const orders = nextMetrics.orders.value;
  const unitsSold = nextMetrics.unitsSold.value;
  if (orders !== null && unitsSold !== null && unitsSold < orders) {
    issues.push({
      code: 'UNITS_LESS_THAN_ORDERS',
      severity: 'warning',
      field: 'unitsSold',
      message: `Units Sold (${unitsSold}) lebih kecil dari Orders (${orders}). Mohon cek ulang screenshot.`,
    });
  }

  const prodImp = nextMetrics.productImpressions.value;
  const prodClicks = nextMetrics.productClicks.value;
  if (prodImp !== null && prodClicks !== null && prodClicks > prodImp) {
    issues.push({
      code: 'CLICKS_EXCEED_IMPRESSIONS',
      severity: 'warning',
      field: 'productClicks',
      message: `Product Clicks (${prodClicks}) melebihi Product Impressions (${prodImp}).`,
    });
  }

  // Propagate screenshot legibility / prompt-injection warnings
  const hasUnreadable = attached.some((e) => e.extraction?.screenshotLegibility === 'unreadable');
  if (hasUnreadable) {
    issues.push({
      code: 'UNREADABLE_EVIDENCE',
      severity: 'warning',
      message: 'Salah satu screenshot kurang terbaca; metrik yang tidak jelas dibiarkan kosong.',
    });
  }
  const hasInjection = attached.some((e) => e.extraction?.rawPromptInjectionDetected);
  if (hasInjection) {
    issues.push({
      code: 'PROMPT_INJECTION_IGNORED',
      severity: 'warning',
      message: 'Teks mirip instruksi ditemukan di screenshot dan telah diabaikan.',
    });
  }

  const demographics =
    extractedList.map(({ ex }) => ex.demographics).find((d) => d !== null) || session.demographics;

  const presentMetricCount = LIVE_METRIC_KEYS.filter((k) => nextMetrics[k].value !== null).length;
  const hasErrorIssue = issues.some((i) => i.severity === 'error');
  const hasConflict = issues.some((i) => i.code === 'METRIC_CONFLICT');
  const wasManuallyConfirmed =
    session.dataQualityStatus === 'manually_confirmed' &&
    !hasConflict &&
    !hasErrorIssue &&
    !dateNeedsConfirmation;

  let dataQualityStatus: LiveDataQualityStatus;
  if (wasManuallyConfirmed) {
    dataQualityStatus = 'manually_confirmed';
  } else if (hasConflict) {
    dataQualityStatus = 'conflicting_evidence';
  } else if (hasErrorIssue || hasUnreadable) {
    dataQualityStatus = 'needs_attention';
  } else if (!broadcastDateIso || presentMetricCount === 0) {
    dataQualityStatus = 'incomplete_evidence';
  } else if (dateNeedsConfirmation) {
    dataQualityStatus = 'needs_attention';
  } else {
    dataQualityStatus = 'automatically_processed';
  }

  // Pick best thumbnail (prefer broadcast photo, then public_safe, then first screenshot)
  const validThumb =
    attached.find((e) => e.id === session.thumbnailEvidenceId) ||
    attached.find((e) => e.evidenceType === 'broadcast_photo' && e.visibility === 'public_safe') ||
    attached.find((e) => e.evidenceType === 'broadcast_photo') ||
    attached.find((e) => e.visibility === 'public_safe') ||
    attached[0] ||
    null;

  const eligibleForTotals =
    !dateNeedsConfirmation &&
    (dataQualityStatus === 'automatically_processed' ||
      dataQualityStatus === 'manually_confirmed');

  return {
    ...session,
    broadcastDateIso,
    startTimeLocal,
    endTimeLocal,
    durationMinutes,
    liveTitle,
    accountHandle,
    platformSessionId,
    metrics: nextMetrics,
    metricProvenance,
    demographics,
    thumbnailEvidenceId: validThumb?.id || null,
    dataQualityStatus,
    validationIssues: issues,
    eligibleForTotals,
    dateSource,
    dateConfidence,
    dateRawEvidence,
    dateNeedsConfirmation,
    ignoredFutureScheduleText,
    sessionStatus:
      dateNeedsConfirmation ||
      dataQualityStatus === 'conflicting_evidence' ||
      dataQualityStatus === 'needs_attention'
        ? 'needs_review'
        : 'completed',
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Automatically classifies all sessions relative to the configured official UTS session.
 * Never invents the UTS date and never marks every session on the UTS date as the exam session.
 */
export function classifyAllSessionsByUts(store: LiveChronicleStoreData): void {
  const utsId = store.config.officialUtsSessionId;
  const utsSession = utsId ? store.sessions.find((s) => s.id === utsId) || null : null;
  const utsDate = utsSession?.broadcastDateIso || store.config.officialUtsDateIso || null;
  const utsStart = utsSession?.startTimeLocal || null;

  for (const s of store.sessions) {
    if (!utsSession && !utsDate) {
      s.phase = 'pending_uts_config';
      s.isOfficialUtsSession = false;
      continue;
    }

    if (utsSession && s.id === utsSession.id) {
      s.phase = 'uts_milestone';
      s.isOfficialUtsSession = true;
      continue;
    }

    s.isOfficialUtsSession = false;
    if (!s.broadcastDateIso || !utsDate) {
      s.phase = 'pending_uts_config';
      continue;
    }

    if (s.broadcastDateIso < utsDate) {
      s.phase = 'before_uts';
    } else if (s.broadcastDateIso > utsDate) {
      s.phase = 'after_uts';
    } else {
      // Same calendar date as UTS — compare start time only, never mark as official UTS!
      if (utsStart && s.startTimeLocal) {
        s.phase = s.startTimeLocal < utsStart ? 'before_uts' : 'after_uts';
      } else {
        s.phase = 'pending_uts_config';
      }
    }
  }
}

/**
 * Attempts to automatically match any previously unresolved evidence whenever
 * new sessions or updated evidence become available.
 */
function tryAutoResolveUnresolved(store: LiveChronicleStoreData): void {
  const unresolved = store.evidence.filter(
    (e) => e.sessionId === null && e.extraction !== null && e.processingStatus !== 'duplicate_skipped'
  );
  for (const ev of unresolved) {
    const decision = matchEvidenceToSession(ev.extraction!, store.sessions);
    if (decision.kind === 'matched') {
      const target = store.sessions.find((s) => s.id === decision.sessionId);
      if (target) {
        ev.sessionId = target.id;
        ev.processingStatus = 'completed';
        if (!target.evidenceIds.includes(ev.id)) {
          target.evidenceIds.push(ev.id);
        }
        const idx = store.sessions.findIndex((s) => s.id === target.id);
        store.sessions[idx] = recomputeSessionFromEvidence(target, store.evidence);
        ev.validationStatus = store.sessions[idx].dataQualityStatus;
        ev.updatedAtIso = new Date().toISOString();
      }
    }
  }
}

function deriveSessionSortKey(s: LiveSessionRecord): string {
  const date = s.broadcastDateIso || '9999-99-99';
  const time = s.startTimeLocal || '99:99';
  return `${date}T${time}:${s.createdAtIso}`;
}

function sortSessionsChronologically(sessions: LiveSessionRecord[]): void {
  sessions.sort((a, b) => deriveSessionSortKey(a).localeCompare(deriveSessionSortKey(b)));
}

function createNewSessionFromEvidence(
  ev: LiveEvidenceRecord,
  allEvidence: LiveEvidenceRecord[]
): LiveSessionRecord {
  const nowIso = new Date().toISOString();
  const base: LiveSessionRecord = {
    id: `live-${crypto.randomBytes(6).toString('hex')}`,
    broadcastDateIso: null,
    startTimeLocal: null,
    endTimeLocal: null,
    durationMinutes: null,
    liveTitle: null,
    accountHandle: null,
    platformSessionId: null,
    sessionStatus: 'completed',
    sessionCategory: 'official',
    possibleDuplicateOfSessionId: null,
    phase: 'pending_uts_config',
    isOfficialUtsSession: false,
    metrics: createEmptyMetricsMap(),
    metricProvenance: {},
    demographics: null,
    evidenceIds: [ev.id],
    thumbnailEvidenceId: ev.id,
    dataQualityStatus: 'incomplete_evidence',
    validationIssues: [],
    eligibleForTotals: false,
    summaryNote: null,
    manualOverrides: {},
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  return recomputeSessionFromEvidence(base, allEvidence);
}

/**
 * Full automated pipeline:
 * Upload -> Validate File -> Content Hash Dedup -> Store Image ->
 * Gemini Extract -> Identify Session -> Validate -> Persist -> Auto-Resolve Unresolved -> Classify UTS
 */
export async function processUploadedEvidenceFile(params: {
  buffer: Buffer;
  originalFilename: string;
  hintBroadcastPhoto?: boolean;
  visibility?: LiveEvidenceVisibility;
  sourceBlobPathname?: string | null;
  sourceBlobProvider?: 'vercel-blob' | 'local-dev';
  onStage?: (stage: LiveProcessingStage) => void;
}): Promise<UploadEvidenceResult> {
  const stageHistory: LiveProcessingStage[] = ['uploading'];
  const emit = (stage: LiveProcessingStage) => {
    stageHistory.push(stage);
    params.onStage?.(stage);
  };

  // 1) Validate magic bytes, size, dimensions, safe filename
  const validation = validateUploadedImageBuffer(params.buffer);
  if (!validation.ok) {
    const err = new Error(validation.error) as Error & { statusCode?: number; code?: string };
    err.statusCode = 400;
    err.code = validation.code;
    throw err;
  }
  const info = validation.info;
  const safeFilename = sanitizeDisplayFilename(params.originalFilename);

  // 2) Coalesce concurrent duplicate uploads by contentHash so Gemini is only called once
  const existingInflight = inflightByHash.get(info.contentHash);
  if (existingInflight) {
    const res = await existingInflight;
    return {
      ...res,
      status: 'duplicate_skipped',
      duplicate: true,
      stageHistory: ['uploading', 'duplicate_skipped'],
      message: 'File duplikat yang sedang diproses secara bersamaan — tidak membuat sesi ganda.',
    };
  }

  const runPipeline = async (): Promise<UploadEvidenceResult> => {
    // 3) Check durable store for existing identical contentHash BEFORE calling Gemini (cost control + dedup)
    const snapshot = await readLiveStore();
    const existingByHash = snapshot.evidence.find(
      (e) => e.contentHash === info.contentHash && e.extraction !== null
    );
    if (existingByHash) {
      await mutateLiveStore((store) => {
        ensureStoreStats(store).duplicateSkippedCount += 1;
      });
      const linkedSession = existingByHash.sessionId
        ? snapshot.sessions.find((s) => s.id === existingByHash.sessionId) || null
        : null;
      emit('duplicate_skipped');
      return {
        evidence: existingByHash,
        session: linkedSession,
        status: 'duplicate_skipped',
        duplicate: true,
        nearDuplicateOfEvidenceId: existingByHash.nearDuplicateOfEvidenceId,
        stageHistory,
        message: 'Screenshot identik sudah pernah diproses — dilewati tanpa duplikasi atau pemanggilan AI ulang.',
      };
    }

    // Detect near-duplicate warning (never auto-merges unrelated sessions)
    let nearDuplicateId: string | null = null;
    for (const ev of snapshot.evidence) {
      const dist = hammingDistanceFingerprint(info.perceptualHash, ev.perceptualHash);
      if (dist <= 4) {
        nearDuplicateId = ev.id;
        break;
      }
    }

    const storageKey = `${info.contentHash}.${info.extension}`;
    const validatedSourceBlobPath = params.sourceBlobPathname
      ? validateBlobInboxPathname(params.sourceBlobPathname, { requireImageExtension: true })
      : null;

    // Avoid creating unnecessary Blob copies when importing directly from live-chronicle/evidence/
    const savedBlob = validatedSourceBlobPath
      ? {
          provider: (params.sourceBlobProvider || 'vercel-blob') as 'local-dev' | 'vercel-blob',
          key: storageKey,
        }
      : await saveEvidenceImageBytes({
          storageKey,
          bytes: params.buffer,
          mimeType: info.mimeType,
        });

    const evidenceId = `ev-${crypto.randomBytes(6).toString('hex')}`;
    const nowIso = new Date().toISOString();

    // 4) Run Gemini multimodal extraction
    emit('extracting');
    const exifCapture = extractExifCaptureDate(params.buffer, info.mimeType);
    let extraction: LiveExtractionResult | null = null;
    let extractError: string | null = null;
    let quotaStateUpdate: LiveAiQuotaState | null = null;
    let quotaExhausted = false;
    try {
      extraction = await extractLiveEvidenceWithGemini({
        evidenceId,
        imageBytes: params.buffer,
        mimeType: info.mimeType,
        hintBroadcastPhoto: params.hintBroadcastPhoto,
      });
    } catch (err: any) {
      const quota = detectGeminiQuotaError(err);
      extractError = quota.friendlyMessage;
      if (quota.isQuota) {
        quotaExhausted = true;
        quotaStateUpdate = {
          exhausted: true,
          code: 'GEMINI_QUOTA_EXHAUSTED',
          message: quota.friendlyMessage,
          retryAfterText: quota.retryAfterText,
          detectedAtIso: nowIso,
        };
      }
    }

    // Apply 4-tier date priority + partial date matching against verified historical sessions
    const verifiedHistoryDates = snapshot.sessions
      .filter((s) => s.broadcastDateIso && !s.dateNeedsConfirmation && s.dateConfidence !== 'provisional')
      .map((s) => s.broadcastDateIso);
    let partialResolvedIso: string | null = null;
    if (extraction && !extraction.identity.broadcastDateIso.value && extraction.partialDateRaw) {
      const partialMatch = resolvePartialDateAgainstHistory(
        extraction.partialDateRaw,
        verifiedHistoryDates
      );
      if (partialMatch.resolvedDateIso) {
        partialResolvedIso = partialMatch.resolvedDateIso;
        extraction.warnings.push(
          `Tanggal parsial "${extraction.partialDateRaw}" dicocokkan ke riwayat terverifikasi: ${partialResolvedIso}.`
        );
      } else if (partialMatch.ambiguousMatches.length > 1) {
        extraction.warnings.push(
          `Tanggal parsial "${extraction.partialDateRaw}" cocok ke lebih dari satu tahun (${partialMatch.ambiguousMatches.join(', ')}) — perlu konfirmasi manual.`
        );
      }
    }

    const dateResolution = extraction
      ? resolveBroadcastDateFallback({
          explicitDateIso: extraction.identity.broadcastDateIso.value || partialResolvedIso,
          explicitRawText:
            extraction.identity.broadcastDateIso.rawText ||
            (partialResolvedIso ? `${extraction.partialDateRaw} → ${partialResolvedIso}` : null),
          partialDateRaw: partialResolvedIso ? null : extraction.partialDateRaw,
          originalFilename: safeFilename,
          exifDateIso: exifCapture.dateIso,
          exifRawText: exifCapture.rawText,
          exifSourceTag: exifCapture.sourceTag,
          ignoredFutureScheduleText: extraction.ignoredFutureScheduleText,
        })
      : null;

    if (extraction && dateResolution) {
      extraction.dateSource = dateResolution.source;
      extraction.dateConfidence = partialResolvedIso ? 'provisional' : dateResolution.confidence;
      extraction.dateRawEvidence = dateResolution.rawEvidence;
      if (partialResolvedIso) {
        extraction.identity.broadcastDateIso = {
          value: partialResolvedIso,
          rawText: extraction.partialDateRaw || partialResolvedIso,
          precision: 'exact',
          sourceEvidenceId: evidenceId,
          extractionQuality: 'medium',
        };
      } else if (dateResolution.source === 'report_explicit') {
        // Already populated with high-confidence report date
      } else if (dateResolution.dateIso) {
        extraction.identity.broadcastDateIso = {
          value: dateResolution.dateIso,
          rawText: dateResolution.rawEvidence,
          precision: 'exact',
          sourceEvidenceId: evidenceId,
          extractionQuality: 'low',
        };
      } else {
        extraction.identity.broadcastDateIso = createEmptyMetricValue<string>();
      }
    }

    // 5) Build evidence record
    const initialVisibility: LiveEvidenceVisibility =
      extraction?.containsPrivateAccountInfo
        ? 'private'
        : params.visibility === 'public_safe'
        ? 'public_safe'
        : 'private';

    const evidenceRecord: LiveEvidenceRecord = {
      id: evidenceId,
      originalFilename: safeFilename,
      mimeType: info.mimeType,
      sizeBytes: info.sizeBytes,
      widthPx: info.widthPx,
      heightPx: info.heightPx,
      contentHash: info.contentHash,
      perceptualHash: info.perceptualHash,
      storageProvider: savedBlob.provider,
      storageKey: savedBlob.key,
      sourceBlobPathname: validatedSourceBlobPath,
      redactedStorageKey: null,
      redactedMimeType: null,
      visibility: initialVisibility,
      hasPrivateInfo: Boolean(extraction?.containsPrivateAccountInfo),
      sessionId: null,
      evidenceType: extraction?.evidenceType || (params.hintBroadcastPhoto ? 'broadcast_photo' : 'unknown'),
      processingStatus: extraction ? 'identifying' : 'failed',
      validationStatus: extraction ? 'incomplete_evidence' : 'needs_attention',
      extraction,
      validationIssues: nearDuplicateId
        ? [
            {
              code: 'NEAR_DUPLICATE_WARNING',
              severity: 'warning',
              message: 'Tampilan gambar sangat mirip dengan unggahan sebelumnya; diperiksa terpisah agar tidak salah gabung.',
              evidenceIds: [nearDuplicateId],
            },
          ]
        : [],
      duplicateOfEvidenceId: null,
      nearDuplicateOfEvidenceId: nearDuplicateId,
      lastError: extractError,
      attemptCount: 1,
      dateSource: dateResolution?.source ?? 'missing',
      dateConfidence: dateResolution?.confidence ?? 'missing',
      dateRawEvidence: dateResolution?.rawEvidence ?? null,
      dateNeedsConfirmation: dateResolution?.needsConfirmation ?? true,
      ignoredFutureScheduleText: extraction?.ignoredFutureScheduleText ?? null,
      uploadedAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    if (!extraction) {
      // Preserve the original uploaded screenshot even if extraction failed so retry works later
      emit('failed');
      await mutateLiveStore((store) => {
        if (quotaStateUpdate) {
          store.aiQuotaState = quotaStateUpdate;
        }
        // Re-check hash inside lock for strict concurrency safety
        const raceDup = store.evidence.find((e) => e.contentHash === info.contentHash);
        if (raceDup) return;
        store.evidence.push(evidenceRecord);
      });
      return {
        evidence: evidenceRecord,
        session: null,
        status: 'failed',
        duplicate: false,
        nearDuplicateOfEvidenceId: nearDuplicateId,
        stageHistory,
        quotaExhausted,
        message: quotaExhausted
          ? extractError || 'Kuota Gemini sedang habis (HTTP 429). Screenshot tetap tersimpan untuk dikelola secara manual.'
          : `Screenshot tersimpan tetapi ekstraksi gagal: ${extractError}. Anda dapat mencoba ulang atau mengisi data secara manual.`,
      };
    }

    // 6) Identify session, validate, and persist atomically under lock
    emit('identifying');
    emit('validating');
    emit('saving');

    const persisted = await mutateLiveStore<{
      evidence: LiveEvidenceRecord;
      session: LiveSessionRecord | null;
      sessions?: LiveSessionRecord[];
      historySummary?: UploadEvidenceResult['historySummary'];
      status: UploadEvidenceResult['status'];
      duplicate: boolean;
      message: string;
    }>((store) => {
      const raceDup = store.evidence.find(
        (e) => e.contentHash === info.contentHash && e.extraction !== null
      );
      if (raceDup) {
        ensureStoreStats(store).duplicateSkippedCount += 1;
        return {
          evidence: raceDup,
          session: raceDup.sessionId
            ? store.sessions.find((s) => s.id === raceDup.sessionId) || null
            : null,
          status: 'duplicate_skipped',
          duplicate: true,
          message: 'Screenshot identik baru saja selesai diproses oleh permintaan paralel.',
        };
      }

      store.aiQuotaState = null;
      store.evidence.push(evidenceRecord);

      // Multi-session LIVE streams history handler (store ONE image once, link via sessionIds[])
      if (
        extraction!.evidenceType === 'live_streams_history' &&
        extraction!.historyRows &&
        extraction!.historyRows.length > 0
      ) {
        const allRows = extraction!.historyRows;
        const completeRows = allRows.filter((r) => r.isCompleteRow);
        const incompleteRowsSkipped = allRows.length - completeRows.length;
        const touchedSessions: LiveSessionRecord[] = [];
        const linkedIds: string[] = [];
        let createdSessionsCount = 0;
        let matchedExistingCount = 0;
        let ambiguousRowsCount = 0;

        for (const row of completeRows) {
          // Resolve partial date on row if needed against verified dates
          if (!row.broadcastDateIso && row.partialDateMonthDay) {
            const verifiedDates = store.sessions
              .filter((s) => s.broadcastDateIso && !s.dateNeedsConfirmation)
              .map((s) => s.broadcastDateIso);
            const matched = resolvePartialDateAgainstHistory(row.partialDateMonthDay, verifiedDates);
            if (matched.resolvedDateIso) {
              row.broadcastDateIso = matched.resolvedDateIso;
            }
          }

          const synthetic = buildRowSyntheticExtraction(row, extraction!, evidenceRecord.id);
          const decision = matchEvidenceToSession(synthetic, store.sessions);

          if (decision.kind === 'matched') {
            const idx = store.sessions.findIndex((s) => s.id === decision.sessionId);
            if (idx !== -1) {
              if (!store.sessions[idx].evidenceIds.includes(evidenceRecord.id)) {
                store.sessions[idx].evidenceIds.push(evidenceRecord.id);
              }
              // Allow row recompute to find this row cleanly
              if (row.broadcastDateIso && !store.sessions[idx].broadcastDateIso) {
                store.sessions[idx].broadcastDateIso = row.broadcastDateIso;
              }
              if (row.startTimeLocal && !store.sessions[idx].startTimeLocal) {
                store.sessions[idx].startTimeLocal = row.startTimeLocal;
              }
              if (row.durationMinutes !== null && store.sessions[idx].durationMinutes === null) {
                store.sessions[idx].durationMinutes = row.durationMinutes;
              }
              const updated = recomputeSessionFromEvidence(store.sessions[idx], store.evidence);
              store.sessions[idx] = updated;
              if (!linkedIds.includes(updated.id)) {
                linkedIds.push(updated.id);
                touchedSessions.push(updated);
              }
              matchedExistingCount += 1;
            }
          } else if (decision.kind === 'new' && row.broadcastDateIso) {
            const nowRow = new Date().toISOString();
            const newSeed: LiveSessionRecord = {
              id: `live-${crypto.randomBytes(6).toString('hex')}`,
              broadcastDateIso: row.broadcastDateIso,
              startTimeLocal: row.startTimeLocal,
              endTimeLocal: row.endTimeLocal,
              durationMinutes: row.durationMinutes,
              liveTitle: row.liveTitle,
              accountHandle: extraction!.identity.accountHandle.value,
              platformSessionId: row.platformSessionId,
              sessionStatus: 'completed',
              sessionCategory: 'official',
              possibleDuplicateOfSessionId: null,
              phase: 'pending_uts_config',
              isOfficialUtsSession: false,
              metrics: createEmptyMetricsMap(),
              metricProvenance: {},
              demographics: null,
              evidenceIds: [evidenceRecord.id],
              thumbnailEvidenceId: evidenceRecord.id,
              dataQualityStatus: 'automatically_processed',
              validationIssues: [],
              eligibleForTotals: true,
              summaryNote: null,
              dateSource: 'report_explicit',
              dateConfidence: 'high',
              dateRawEvidence: row.broadcastDateRaw || row.broadcastDateIso,
              dateNeedsConfirmation: false,
              manualOverrides: {},
              createdAtIso: nowRow,
              updatedAtIso: nowRow,
            };
            const computed = recomputeSessionFromEvidence(newSeed, store.evidence);
            store.sessions.push(computed);
            linkedIds.push(computed.id);
            touchedSessions.push(computed);
            createdSessionsCount += 1;
          } else {
            ambiguousRowsCount += 1;
            evidenceRecord.validationIssues.push({
              code: 'AMBIGUOUS_HISTORY_ROW',
              severity: 'warning',
              message:
                decision.kind === 'ambiguous'
                  ? `Baris riwayat #${row.rowIndex + 1}: ${decision.reason}`
                  : `Baris riwayat #${row.rowIndex + 1} belum memiliki tahun tanggal yang lengkap (${row.partialDateMonthDay || row.broadcastDateRaw || 'tanpa tanggal'}).`,
            });
          }
        }

        evidenceRecord.sessionIds = linkedIds;
        evidenceRecord.sessionId = linkedIds[0] || null;
        evidenceRecord.validationStatus =
          ambiguousRowsCount > 0 ? 'needs_attention' : 'automatically_processed';
        evidenceRecord.processingStatus =
          ambiguousRowsCount > 0 || linkedIds.length === 0 ? 'needs_attention' : 'completed';
        evidenceRecord.dateSource = linkedIds.length > 0 ? 'report_explicit' : evidenceRecord.dateSource;
        evidenceRecord.dateConfidence = linkedIds.length > 0 ? 'high' : evidenceRecord.dateConfidence;
        evidenceRecord.dateNeedsConfirmation = linkedIds.length === 0;
        evidenceRecord.updatedAtIso = new Date().toISOString();

        tryAutoResolveUnresolved(store);
        classifyAllSessionsByUts(store);
        sortSessionsChronologically(store.sessions);

        return {
          evidence: evidenceRecord,
          session: touchedSessions[0] || null,
          sessions: touchedSessions,
          historySummary: {
            totalRowsExtracted: allRows.length,
            completeRowsProcessed: completeRows.length,
            incompleteRowsSkipped,
            createdSessionsCount,
            matchedExistingCount,
            ambiguousRowsCount,
          },
          status: linkedIds.length > 0 ? 'created' : 'unresolved',
          duplicate: false,
          message: `Riwayat LIVE Analytics diproses: ${createdSessionsCount} sesi baru, ${matchedExistingCount} cocok dengan sesi yang ada${incompleteRowsSkipped > 0 ? `, ${incompleteRowsSkipped} judul tanggal tidak lengkap dilewati` : ''}.`,
        };
      }

      const decision = matchEvidenceToSession(extraction!, store.sessions);
      let linkedSession: LiveSessionRecord | null = null;
      let outcome: UploadEvidenceResult['status'] = 'created';
      let msg = '';

      if (decision.kind === 'matched') {
        const idx = store.sessions.findIndex((s) => s.id === decision.sessionId);
        if (idx !== -1) {
          evidenceRecord.sessionId = decision.sessionId;
          evidenceRecord.sessionIds = [decision.sessionId];
          if (!store.sessions[idx].evidenceIds.includes(evidenceRecord.id)) {
            store.sessions[idx].evidenceIds.push(evidenceRecord.id);
          }
          linkedSession = recomputeSessionFromEvidence(store.sessions[idx], store.evidence);
          store.sessions[idx] = linkedSession;
          evidenceRecord.validationStatus = linkedSession.dataQualityStatus;
          evidenceRecord.processingStatus =
            linkedSession.dataQualityStatus === 'conflicting_evidence' ||
            linkedSession.dataQualityStatus === 'needs_attention'
              ? 'needs_attention'
              : 'completed';
          msg = `Dipasangkan ke sesi yang ada (${decision.reason})`;
        }
      } else if (decision.kind === 'new') {
        linkedSession = createNewSessionFromEvidence(evidenceRecord, store.evidence);
        evidenceRecord.sessionId = linkedSession.id;
        evidenceRecord.sessionIds = [linkedSession.id];
        evidenceRecord.validationStatus = linkedSession.dataQualityStatus;
        evidenceRecord.processingStatus =
          linkedSession.dataQualityStatus === 'conflicting_evidence' ||
          linkedSession.dataQualityStatus === 'needs_attention'
            ? 'needs_attention'
            : 'completed';
        store.sessions.push(linkedSession);
        tryAutoResolveUnresolved(store);
        msg = 'Sesi LIVE baru berhasil dibuat dari informasi screenshot.';
      } else {
        outcome = 'unresolved';
        evidenceRecord.processingStatus = 'needs_attention';
        evidenceRecord.validationStatus = 'needs_attention';
        evidenceRecord.validationIssues.push({
          code: 'AMBIGUOUS_IDENTITY',
          severity: 'warning',
          message: decision.reason,
          evidenceIds: decision.candidateIds,
        });
        msg = decision.reason;
      }

      classifyAllSessionsByUts(store);
      sortSessionsChronologically(store.sessions);
      evidenceRecord.updatedAtIso = new Date().toISOString();

      return {
        evidence: evidenceRecord,
        session: linkedSession,
        status: outcome,
        duplicate: false,
        message: msg,
      };
    });

    emit(persisted.evidence.processingStatus === 'needs_attention' ? 'needs_attention' : 'completed');

    return {
      ...persisted,
      nearDuplicateOfEvidenceId: nearDuplicateId,
      stageHistory,
    };
  };

  const promise = runPipeline();
  inflightByHash.set(info.contentHash, promise);
  try {
    return await promise;
  } finally {
    if (inflightByHash.get(info.contentHash) === promise) {
      inflightByHash.delete(info.contentHash);
    }
  }
}

export async function retryOrReprocessEvidence(evidenceId: string): Promise<{
  evidence: LiveEvidenceRecord;
  session: LiveSessionRecord | null;
}> {
  const storeSnapshot = await readLiveStore();
  const target = storeSnapshot.evidence.find((e) => e.id === evidenceId);
  if (!target) {
    const err = new Error('Bukti screenshot tidak ditemukan.') as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }
  const bytes = await readEvidenceImageBytes({
    storageKey: target.storageKey,
    storageProvider: target.storageProvider,
    sourceBlobPathname: target.sourceBlobPathname,
  });
  if (!bytes) {
    const err = new Error('File gambar asli tidak ditemukan di penyimpanan.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 404;
    throw err;
  }

  const exifCapture = extractExifCaptureDate(bytes, target.mimeType);
  let extraction: LiveExtractionResult;
  try {
    extraction = await extractLiveEvidenceWithGemini({
      evidenceId: target.id,
      imageBytes: bytes,
      mimeType: target.mimeType,
      hintBroadcastPhoto: target.evidenceType === 'broadcast_photo',
    });
  } catch (err: any) {
    const quota = detectGeminiQuotaError(err);
    const nowIso = new Date().toISOString();
    await mutateLiveStore((store) => {
      const ev = store.evidence.find((e) => e.id === evidenceId);
      if (ev) {
        ev.lastError = quota.friendlyMessage;
        ev.attemptCount += 1;
        ev.updatedAtIso = nowIso;
      }
      if (quota.isQuota) {
        store.aiQuotaState = {
          exhausted: true,
          code: 'GEMINI_QUOTA_EXHAUSTED',
          message: quota.friendlyMessage,
          retryAfterText: quota.retryAfterText,
          detectedAtIso: nowIso,
        };
      }
    });
    if (quota.isQuota) {
      const quotaErr = new Error(quota.friendlyMessage) as Error & {
        statusCode?: number;
        code?: string;
        retryAfterText?: string | null;
      };
      quotaErr.statusCode = 429;
      quotaErr.code = 'GEMINI_QUOTA_EXHAUSTED';
      quotaErr.retryAfterText = quota.retryAfterText;
      throw quotaErr;
    }
    throw err;
  }

  const dateResolution = resolveBroadcastDateFallback({
    explicitDateIso: extraction.identity.broadcastDateIso.value,
    explicitRawText: extraction.identity.broadcastDateIso.rawText,
    partialDateRaw: extraction.partialDateRaw,
    originalFilename: target.originalFilename,
    exifDateIso: exifCapture.dateIso,
    exifRawText: exifCapture.rawText,
    exifSourceTag: exifCapture.sourceTag,
    ignoredFutureScheduleText: extraction.ignoredFutureScheduleText,
  });
  extraction.dateSource = dateResolution.source;
  extraction.dateConfidence = dateResolution.confidence;
  extraction.dateRawEvidence = dateResolution.rawEvidence;
  if (dateResolution.source !== 'report_explicit') {
    if (dateResolution.dateIso) {
      extraction.identity.broadcastDateIso = {
        value: dateResolution.dateIso,
        rawText: dateResolution.rawEvidence,
        precision: 'exact',
        sourceEvidenceId: target.id,
        extractionQuality: 'low',
      };
    } else {
      extraction.identity.broadcastDateIso = createEmptyMetricValue<string>();
    }
  }

  return mutateLiveStore((store) => {
    const ev = store.evidence.find((e) => e.id === evidenceId);
    if (!ev) throw new Error('Bukti tidak ditemukan.');
    store.aiQuotaState = null;
    ev.extraction = extraction;
    ev.evidenceType = extraction.evidenceType;
    ev.hasPrivateInfo = extraction.containsPrivateAccountInfo;
    if (extraction.containsPrivateAccountInfo) {
      ev.visibility = 'private';
    }
    ev.dateSource = dateResolution.source;
    ev.dateConfidence = dateResolution.confidence;
    ev.dateRawEvidence = dateResolution.rawEvidence;
    ev.dateNeedsConfirmation = dateResolution.needsConfirmation;
    ev.ignoredFutureScheduleText = extraction.ignoredFutureScheduleText ?? null;
    ev.lastError = null;
    ev.attemptCount += 1;
    ev.validationIssues = ev.validationIssues.filter((i) => i.code !== 'AMBIGUOUS_IDENTITY');

    let linkedSession: LiveSessionRecord | null = null;
    if (ev.sessionId) {
      const idx = store.sessions.findIndex((s) => s.id === ev.sessionId);
      if (idx !== -1) {
        linkedSession = recomputeSessionFromEvidence(store.sessions[idx], store.evidence);
        store.sessions[idx] = linkedSession;
        ev.validationStatus = linkedSession.dataQualityStatus;
      }
    } else {
      const decision = matchEvidenceToSession(extraction, store.sessions);
      if (decision.kind === 'matched') {
        const idx = store.sessions.findIndex((s) => s.id === decision.sessionId);
        if (idx !== -1) {
          ev.sessionId = decision.sessionId;
          if (!store.sessions[idx].evidenceIds.includes(ev.id)) {
            store.sessions[idx].evidenceIds.push(ev.id);
          }
          linkedSession = recomputeSessionFromEvidence(store.sessions[idx], store.evidence);
          store.sessions[idx] = linkedSession;
          ev.validationStatus = linkedSession.dataQualityStatus;
        }
      } else if (decision.kind === 'new') {
        linkedSession = createNewSessionFromEvidence(ev, store.evidence);
        ev.sessionId = linkedSession.id;
        ev.validationStatus = linkedSession.dataQualityStatus;
        store.sessions.push(linkedSession);
        tryAutoResolveUnresolved(store);
      } else {
        ev.validationStatus = 'needs_attention';
        ev.validationIssues.push({
          code: 'AMBIGUOUS_IDENTITY',
          severity: 'warning',
          message: decision.reason,
          evidenceIds: decision.candidateIds,
        });
      }
    }

    ev.processingStatus =
      ev.validationStatus === 'conflicting_evidence' || ev.validationStatus === 'needs_attention'
        ? 'needs_attention'
        : 'completed';
    ev.updatedAtIso = new Date().toISOString();

    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    return { evidence: ev, session: linkedSession };
  });
}

export async function updateSessionManually(
  sessionId: string,
  patch: {
    broadcastDateIso?: string | null;
    startTimeLocal?: string | null;
    endTimeLocal?: string | null;
    durationMinutes?: number | null;
    liveTitle?: string | null;
    accountHandle?: string | null;
    summaryNote?: string | null;
    thumbnailEvidenceId?: string | null;
    sessionCategory?: LiveSessionCategory;
    metrics?: Partial<Record<LiveMetricKey, number | null>>;
    confirmValidated?: boolean;
  }
): Promise<LiveSessionRecord> {
  return mutateLiveStore((store) => {
    const idx = store.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) {
      const err = new Error('Sesi LIVE tidak ditemukan.') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    const s = store.sessions[idx];
    const overrides = { ...s.manualOverrides };

    if ('broadcastDateIso' in patch) {
      s.broadcastDateIso = patch.broadcastDateIso || null;
      overrides.broadcastDateIso = Boolean(patch.broadcastDateIso);
      s.dateSource = patch.broadcastDateIso ? 'manual' : 'missing';
      s.dateConfidence = patch.broadcastDateIso ? 'confirmed' : 'missing';
      s.dateRawEvidence = patch.broadcastDateIso ? 'Confirmed manually by admin' : null;
      s.dateNeedsConfirmation = !patch.broadcastDateIso;
    }
    if ('startTimeLocal' in patch) {
      s.startTimeLocal = patch.startTimeLocal || null;
      overrides.startTimeLocal = true;
    }
    if ('endTimeLocal' in patch) {
      s.endTimeLocal = patch.endTimeLocal || null;
      overrides.endTimeLocal = true;
    }
    if ('durationMinutes' in patch) {
      s.durationMinutes = typeof patch.durationMinutes === 'number' ? patch.durationMinutes : null;
      overrides.durationMinutes = true;
    }
    if ('liveTitle' in patch) {
      s.liveTitle = patch.liveTitle ? patch.liveTitle.trim().slice(0, 180) : null;
      overrides.liveTitle = true;
    }
    if ('accountHandle' in patch) {
      s.accountHandle = patch.accountHandle ? patch.accountHandle.trim().slice(0, 80) : null;
      overrides.accountHandle = true;
    }
    if ('summaryNote' in patch) {
      s.summaryNote = patch.summaryNote ? patch.summaryNote.trim().slice(0, 600) : null;
    }
    if ('thumbnailEvidenceId' in patch) {
      s.thumbnailEvidenceId = patch.thumbnailEvidenceId || null;
    }
    if (patch.sessionCategory === 'official' || patch.sessionCategory === 'test') {
      s.sessionCategory = patch.sessionCategory;
    }
    if (patch.metrics) {
      for (const key of LIVE_METRIC_KEYS) {
        if (key in patch.metrics) {
          const val = patch.metrics[key];
          s.metrics[key] = {
            value: typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : null,
            rawText: typeof val === 'number' ? String(val) : null,
            precision: typeof val === 'number' ? 'exact' : 'unknown',
            unit: LIVE_METRIC_DEFINITIONS[key].unit,
            sourceEvidenceId: s.metrics[key]?.sourceEvidenceId || null,
            extractionQuality: typeof val === 'number' ? 'high' : 'missing',
            manuallyEdited: true,
            conflict: false,
          };
          overrides[key] = true;
        }
      }
    }

    s.manualOverrides = overrides;
    if (patch.confirmValidated) {
      if (!s.broadcastDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(s.broadcastDateIso)) {
        const err = new Error(
          'Tetapkan tanggal siaran yang valid (YYYY-MM-DD) sebelum mengonfirmasi sesi.'
        ) as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      }
      s.dateConfidence = 'confirmed';
      s.dateNeedsConfirmation = false;
      if (!s.dateSource || s.dateSource === 'missing') s.dateSource = 'manual';
      for (const evId of s.evidenceIds) {
        const ev = store.evidence.find((e) => e.id === evId);
        if (ev) {
          ev.dateConfidence = 'confirmed';
          ev.dateNeedsConfirmation = false;
          ev.updatedAtIso = new Date().toISOString();
        }
      }
    }
    const recomputed = recomputeSessionFromEvidence(s, store.evidence);
    if (patch.confirmValidated) {
      recomputed.dataQualityStatus = 'manually_confirmed';
      recomputed.eligibleForTotals = true;
      recomputed.sessionStatus = 'completed';
      recomputed.dateConfidence = 'confirmed';
      recomputed.dateNeedsConfirmation = false;
    }
    store.sessions[idx] = recomputed;
    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    return store.sessions.find((item) => item.id === sessionId)!;
  });
}

/**
 * Confirms one or more extracted/provisional sessions atomically so they enter
 * the chronological LIVE Journey and cumulative totals immediately without manual metric entry.
 */
export async function confirmSessionsBatch(
  items: Array<{ sessionId: string; broadcastDateIso?: string | null }>
): Promise<{
  confirmed: LiveSessionRecord[];
  skipped: Array<{ sessionId: string; reason: string }>;
}> {
  return mutateLiveStore((store) => {
    const confirmedIds: string[] = [];
    const skipped: Array<{ sessionId: string; reason: string }> = [];

    for (const item of items) {
      const idx = store.sessions.findIndex((s) => s.id === item.sessionId);
      if (idx === -1) {
        skipped.push({ sessionId: item.sessionId, reason: 'Sesi tidak ditemukan.' });
        continue;
      }
      const s = store.sessions[idx];
      if (item.broadcastDateIso !== undefined && item.broadcastDateIso !== null && item.broadcastDateIso !== '') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.broadcastDateIso)) {
          skipped.push({ sessionId: item.sessionId, reason: 'Format tanggal tidak valid (gunakan YYYY-MM-DD).' });
          continue;
        }
        // Only mark dateSource as 'manual' if the admin actually changed the date value
        if (item.broadcastDateIso !== s.broadcastDateIso) {
          s.broadcastDateIso = item.broadcastDateIso;
          s.manualOverrides = { ...s.manualOverrides, broadcastDateIso: true };
          s.dateSource = 'manual';
          s.dateRawEvidence = 'Confirmed manually by admin';
        }
      }

      if (!s.broadcastDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(s.broadcastDateIso)) {
        skipped.push({
          sessionId: item.sessionId,
          reason: 'Tanggal siaran belum tersedia. Edit tanggal terlebih dahulu.',
        });
        continue;
      }

      s.dateConfidence = 'confirmed';
      s.dateNeedsConfirmation = false;
      if (!s.dateSource || s.dateSource === 'missing') s.dateSource = 'manual';

      for (const evId of s.evidenceIds) {
        const ev = store.evidence.find((e) => e.id === evId);
        if (ev) {
          ev.dateConfidence = 'confirmed';
          ev.dateNeedsConfirmation = false;
          ev.updatedAtIso = new Date().toISOString();
        }
      }

      const recomputed = recomputeSessionFromEvidence(s, store.evidence);
      const hasConflict = recomputed.validationIssues.some((i) => i.code === 'METRIC_CONFLICT');
      const hasError = recomputed.validationIssues.some((i) => i.severity === 'error');
      if (hasConflict || hasError) {
        skipped.push({
          sessionId: item.sessionId,
          reason: 'Sesi memiliki konflik atau error validasi yang perlu ditinjau.',
        });
        store.sessions[idx] = recomputed;
        continue;
      }

      recomputed.dataQualityStatus = 'manually_confirmed';
      recomputed.eligibleForTotals = true;
      recomputed.sessionStatus = 'completed';
      recomputed.dateConfidence = 'confirmed';
      recomputed.dateNeedsConfirmation = false;
      store.sessions[idx] = recomputed;
      confirmedIds.push(recomputed.id);
    }

    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);

    return {
      confirmed: confirmedIds
        .map((id) => store.sessions.find((s) => s.id === id))
        .filter((s): s is LiveSessionRecord => Boolean(s)),
      skipped,
    };
  });
}

export async function mergeTwoSessions(
  sourceSessionId: string,
  targetSessionId: string
): Promise<LiveSessionRecord> {
  if (sourceSessionId === targetSessionId) {
    throw new Error('Tidak dapat menggabungkan sesi dengan dirinya sendiri.');
  }
  return mutateLiveStore((store) => {
    const srcIdx = store.sessions.findIndex((s) => s.id === sourceSessionId);
    const dstIdx = store.sessions.findIndex((s) => s.id === targetSessionId);
    if (srcIdx === -1 || dstIdx === -1) {
      const err = new Error('Sesi sumber atau tujuan tidak ditemukan.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 404;
      throw err;
    }
    const src = store.sessions[srcIdx];
    const dst = store.sessions[dstIdx];

    for (const evId of src.evidenceIds) {
      if (!dst.evidenceIds.includes(evId)) dst.evidenceIds.push(evId);
      const ev = store.evidence.find((e) => e.id === evId);
      if (ev) {
        ev.sessionId = dst.id;
        ev.updatedAtIso = new Date().toISOString();
      }
    }

    if (store.config.officialUtsSessionId === src.id) {
      store.config.officialUtsSessionId = dst.id;
    }

    store.sessions[dstIdx] = recomputeSessionFromEvidence(dst, store.evidence);
    store.sessions.splice(srcIdx, 1);
    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    return store.sessions.find((s) => s.id === dst.id)!;
  });
}

export async function splitEvidenceToSession(
  evidenceId: string,
  targetSessionId?: string | null
): Promise<{ evidence: LiveEvidenceRecord; session: LiveSessionRecord; previousSessionId: string | null }> {
  return mutateLiveStore((store) => {
    const ev = store.evidence.find((e) => e.id === evidenceId);
    if (!ev) {
      const err = new Error('Bukti tidak ditemukan.') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    const previousSessionId = ev.sessionId;
    if (previousSessionId) {
      const prevIdx = store.sessions.findIndex((s) => s.id === previousSessionId);
      if (prevIdx !== -1) {
        store.sessions[prevIdx].evidenceIds = store.sessions[prevIdx].evidenceIds.filter(
          (id) => id !== evidenceId
        );
        if (store.sessions[prevIdx].evidenceIds.length === 0) {
          if (store.config.officialUtsSessionId === previousSessionId) {
            store.config.officialUtsSessionId = null;
          }
          store.sessions.splice(prevIdx, 1);
        } else {
          store.sessions[prevIdx] = recomputeSessionFromEvidence(
            store.sessions[prevIdx],
            store.evidence
          );
        }
      }
    }

    let nextSession: LiveSessionRecord;
    if (targetSessionId) {
      const dstIdx = store.sessions.findIndex((s) => s.id === targetSessionId);
      if (dstIdx === -1) {
        const err = new Error('Sesi tujuan tidak ditemukan.') as Error & { statusCode?: number };
        err.statusCode = 404;
        throw err;
      }
      ev.sessionId = targetSessionId;
      if (!store.sessions[dstIdx].evidenceIds.includes(ev.id)) {
        store.sessions[dstIdx].evidenceIds.push(ev.id);
      }
      nextSession = recomputeSessionFromEvidence(store.sessions[dstIdx], store.evidence);
      store.sessions[dstIdx] = nextSession;
    } else {
      nextSession = createNewSessionFromEvidence(ev, store.evidence);
      ev.sessionId = nextSession.id;
      store.sessions.push(nextSession);
    }

    ev.validationIssues = ev.validationIssues.filter((i) => i.code !== 'AMBIGUOUS_IDENTITY');
    ev.processingStatus =
      nextSession.dataQualityStatus === 'conflicting_evidence' ||
      nextSession.dataQualityStatus === 'needs_attention'
        ? 'needs_attention'
        : 'completed';
    ev.validationStatus = nextSession.dataQualityStatus;
    ev.updatedAtIso = new Date().toISOString();

    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    return { evidence: ev, session: nextSession, previousSessionId };
  });
}

export async function clearAiQuotaState(): Promise<void> {
  await mutateLiveStore((store) => {
    store.aiQuotaState = null;
  });
}

export interface CreateManualSessionFromEvidenceParams {
  evidenceIds: string[];
  broadcastDateIso?: string | null;
  startTimeLocal?: string | null;
  endTimeLocal?: string | null;
  durationMinutes?: number | null;
  liveTitle?: string | null;
  accountHandle?: string | null;
  summaryNote?: string | null;
  thumbnailEvidenceId?: string | null;
  sessionCategory?: LiveSessionCategory;
  metrics?: Partial<Record<LiveMetricKey, number | null>>;
  confirmValidated?: boolean;
}

function normalizeUniqueEvidenceIds(rawIds: string[]): string[] {
  const unique = Array.from(
    new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))
  );
  if (unique.length === 0) {
    const err = new Error('Pilih minimal 1 screenshot terlebih dahulu.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }
  if (unique.length > 30) {
    const err = new Error('Maksimal 30 screenshot dapat diproses sekaligus.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }
  return unique;
}

function detachEvidenceFromPreviousSessions(
  store: LiveChronicleStoreData,
  evidenceId: string,
  keepSessionId?: string | null
): void {
  const toRemoveIds: string[] = [];
  for (const s of store.sessions) {
    if (keepSessionId && s.id === keepSessionId) continue;
    if (s.evidenceIds.includes(evidenceId)) {
      s.evidenceIds = s.evidenceIds.filter((id) => id !== evidenceId);
      if (s.evidenceIds.length === 0) {
        toRemoveIds.push(s.id);
      } else {
        const idx = store.sessions.findIndex((item) => item.id === s.id);
        if (idx !== -1) {
          store.sessions[idx] = recomputeSessionFromEvidence(s, store.evidence);
        }
      }
    }
  }
  for (const rmId of toRemoveIds) {
    if (store.config.officialUtsSessionId === rmId) {
      store.config.officialUtsSessionId = null;
    }
    const rmIdx = store.sessions.findIndex((item) => item.id === rmId);
    if (rmIdx !== -1) {
      store.sessions.splice(rmIdx, 1);
    }
  }
}

function applyManualPatchToSession(
  session: LiveSessionRecord,
  patch: Omit<CreateManualSessionFromEvidenceParams, 'evidenceIds'>
): void {
  const overrides = { ...session.manualOverrides };

  if ('broadcastDateIso' in patch) {
    const cleanDate =
      typeof patch.broadcastDateIso === 'string' && patch.broadcastDateIso.trim()
        ? patch.broadcastDateIso.trim()
        : null;
    if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      const err = new Error('Format tanggal LIVE harus YYYY-MM-DD.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 400;
      throw err;
    }
    session.broadcastDateIso = cleanDate;
    overrides.broadcastDateIso = Boolean(cleanDate);
    session.dateSource = cleanDate ? 'manual' : 'missing';
    session.dateConfidence = cleanDate ? 'confirmed' : 'missing';
    session.dateRawEvidence = cleanDate ? 'Diisi manual oleh admin' : null;
    session.dateNeedsConfirmation = !cleanDate;
  }

  if ('startTimeLocal' in patch) {
    const clean =
      typeof patch.startTimeLocal === 'string' && patch.startTimeLocal.trim()
        ? patch.startTimeLocal.trim()
        : null;
    session.startTimeLocal = clean;
    overrides.startTimeLocal = true;
  }
  if ('endTimeLocal' in patch) {
    const clean =
      typeof patch.endTimeLocal === 'string' && patch.endTimeLocal.trim()
        ? patch.endTimeLocal.trim()
        : null;
    session.endTimeLocal = clean;
    overrides.endTimeLocal = true;
  }
  if ('durationMinutes' in patch) {
    session.durationMinutes =
      typeof patch.durationMinutes === 'number' &&
      Number.isFinite(patch.durationMinutes) &&
      patch.durationMinutes >= 0
        ? patch.durationMinutes
        : null;
    overrides.durationMinutes = true;
  }
  if ('liveTitle' in patch) {
    session.liveTitle =
      typeof patch.liveTitle === 'string' && patch.liveTitle.trim()
        ? patch.liveTitle.trim().slice(0, 180)
        : null;
    overrides.liveTitle = true;
  }
  if ('accountHandle' in patch) {
    session.accountHandle =
      typeof patch.accountHandle === 'string' && patch.accountHandle.trim()
        ? patch.accountHandle.trim().slice(0, 80)
        : null;
    overrides.accountHandle = true;
  }
  if ('summaryNote' in patch) {
    session.summaryNote =
      typeof patch.summaryNote === 'string' && patch.summaryNote.trim()
        ? patch.summaryNote.trim().slice(0, 600)
        : null;
  }
  if ('thumbnailEvidenceId' in patch && patch.thumbnailEvidenceId) {
    if (session.evidenceIds.includes(patch.thumbnailEvidenceId)) {
      session.thumbnailEvidenceId = patch.thumbnailEvidenceId;
    }
  }
  if (patch.sessionCategory === 'official' || patch.sessionCategory === 'test') {
    session.sessionCategory = patch.sessionCategory;
  }

  if (patch.metrics) {
    for (const key of LIVE_METRIC_KEYS) {
      if (key in patch.metrics) {
        const raw = patch.metrics[key];
        const validNumber = typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : null;
        session.metrics[key] = {
          value: validNumber,
          rawText: validNumber !== null ? String(validNumber) : null,
          precision: validNumber !== null ? 'exact' : 'unknown',
          unit: LIVE_METRIC_DEFINITIONS[key].unit,
          sourceEvidenceId: session.metrics[key]?.sourceEvidenceId || null,
          extractionQuality: validNumber !== null ? 'high' : 'missing',
          manuallyEdited: true,
          conflict: false,
        };
        overrides[key] = true;
      }
    }
  }

  session.manualOverrides = overrides;
}

/**
 * Creates ONE LIVE session manually from 1..30 selected evidence screenshots.
 * Unknown/omitted fields remain strictly `null` (never coerced to 0), and upload
 * timestamps are NEVER used as the LIVE broadcast date.
 */
export async function createSessionFromEvidenceBatch(
  params: CreateManualSessionFromEvidenceParams
): Promise<{ session: LiveSessionRecord; evidence: LiveEvidenceRecord[] }> {
  const uniqueIds = normalizeUniqueEvidenceIds(params.evidenceIds);

  return mutateLiveStore((store) => {
    const matchedEvidence: LiveEvidenceRecord[] = [];
    for (const id of uniqueIds) {
      const ev = store.evidence.find((item) => item.id === id);
      if (!ev) {
        const err = new Error(`Screenshot bukti (${id}) tidak ditemukan.`) as Error & {
          statusCode?: number;
        };
        err.statusCode = 404;
        throw err;
      }
      matchedEvidence.push(ev);
    }

    if (params.confirmValidated) {
      const cleanDate =
        typeof params.broadcastDateIso === 'string' ? params.broadcastDateIso.trim() : '';
      if (!cleanDate || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
        const err = new Error(
          'Isi Tanggal LIVE yang valid (YYYY-MM-DD) sebelum memverifikasi & menyinkronkan ke Live Chronicle.'
        ) as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      }
    }

    const nowIso = new Date().toISOString();
    const newSessionId = `live-${crypto.randomBytes(6).toString('hex')}`;

    for (const ev of matchedEvidence) {
      detachEvidenceFromPreviousSessions(store, ev.id, null);
    }

    const chosenThumb =
      params.thumbnailEvidenceId && uniqueIds.includes(params.thumbnailEvidenceId)
        ? params.thumbnailEvidenceId
        : uniqueIds[0];

    const seed: LiveSessionRecord = {
      id: newSessionId,
      broadcastDateIso: null,
      startTimeLocal: null,
      endTimeLocal: null,
      durationMinutes: null,
      liveTitle: null,
      accountHandle: null,
      platformSessionId: null,
      sessionStatus: 'completed',
      sessionCategory: params.sessionCategory === 'test' ? 'test' : 'official',
      possibleDuplicateOfSessionId: null,
      phase: 'pending_uts_config',
      isOfficialUtsSession: false,
      metrics: createEmptyMetricsMap(),
      metricProvenance: {},
      demographics: null,
      evidenceIds: [...uniqueIds],
      thumbnailEvidenceId: chosenThumb,
      dataQualityStatus: 'needs_attention',
      validationIssues: [],
      eligibleForTotals: false,
      summaryNote: null,
      dateSource: 'missing',
      dateConfidence: 'missing',
      dateRawEvidence: null,
      dateNeedsConfirmation: true,
      manualOverrides: {},
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    for (const ev of matchedEvidence) {
      ev.sessionId = newSessionId;
      ev.sessionIds = [newSessionId];
    }

    let computed = recomputeSessionFromEvidence(seed, store.evidence);
    applyManualPatchToSession(computed, params);
    computed = recomputeSessionFromEvidence(computed, store.evidence);

    if (params.confirmValidated) {
      computed.dataQualityStatus = 'manually_confirmed';
      computed.eligibleForTotals = true;
      computed.sessionStatus = 'completed';
      computed.dateConfidence = 'confirmed';
      computed.dateNeedsConfirmation = false;
      computed.dateSource = computed.dateSource && computed.dateSource !== 'missing' ? computed.dateSource : 'manual';
    } else if (computed.broadcastDateIso && !computed.dateNeedsConfirmation) {
      computed.dataQualityStatus = 'incomplete_evidence';
      computed.eligibleForTotals = false;
    } else {
      computed.dataQualityStatus = 'needs_attention';
      computed.eligibleForTotals = false;
    }

    computed.updatedAtIso = nowIso;
    store.sessions.push(computed);

    for (const ev of matchedEvidence) {
      ev.validationIssues = ev.validationIssues.filter((i) => i.code !== 'AMBIGUOUS_IDENTITY');
      ev.lastError = null;
      ev.validationStatus = computed.dataQualityStatus;
      ev.processingStatus = params.confirmValidated
        ? 'completed'
        : computed.dateNeedsConfirmation
        ? 'needs_attention'
        : 'completed';
      if (params.confirmValidated) {
        ev.dateConfidence = 'confirmed';
        ev.dateNeedsConfirmation = false;
      } else if (computed.broadcastDateIso) {
        ev.dateConfidence = computed.dateConfidence;
        ev.dateNeedsConfirmation = computed.dateNeedsConfirmation;
      }
      ev.updatedAtIso = nowIso;
    }

    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    const saved = store.sessions.find((s) => s.id === newSessionId)!;
    return { session: saved, evidence: matchedEvidence };
  });
}

/**
 * Attaches 1..30 selected evidence screenshots to an existing LIVE session,
 * preserving manual overrides and removing any empty orphaned source sessions.
 */
export async function attachEvidenceBatchToSession(params: {
  evidenceIds: string[];
  targetSessionId: string;
}): Promise<{ session: LiveSessionRecord; evidence: LiveEvidenceRecord[] }> {
  const uniqueIds = normalizeUniqueEvidenceIds(params.evidenceIds);
  const targetId = String(params.targetSessionId || '').trim();
  if (!targetId) {
    const err = new Error('Pilih sesi LIVE tujuan.') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  return mutateLiveStore((store) => {
    const targetSession = store.sessions.find((s) => s.id === targetId);
    if (!targetSession) {
      const err = new Error('Sesi LIVE tujuan tidak ditemukan.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 404;
      throw err;
    }

    const matchedEvidence: LiveEvidenceRecord[] = [];
    for (const id of uniqueIds) {
      const ev = store.evidence.find((item) => item.id === id);
      if (!ev) {
        const err = new Error(`Screenshot bukti (${id}) tidak ditemukan.`) as Error & {
          statusCode?: number;
        };
        err.statusCode = 404;
        throw err;
      }
      matchedEvidence.push(ev);
    }

    const nowIso = new Date().toISOString();
    for (const ev of matchedEvidence) {
      detachEvidenceFromPreviousSessions(store, ev.id, targetId);
      ev.sessionId = targetId;
      ev.sessionIds = [targetId];
      if (!targetSession.evidenceIds.includes(ev.id)) {
        targetSession.evidenceIds.push(ev.id);
      }
      ev.validationIssues = ev.validationIssues.filter((i) => i.code !== 'AMBIGUOUS_IDENTITY');
      ev.lastError = null;
    }

    const dstIdx = store.sessions.findIndex((s) => s.id === targetId);
    const wasManuallyConfirmed = targetSession.dataQualityStatus === 'manually_confirmed';
    const recomputed = recomputeSessionFromEvidence(targetSession, store.evidence);
    if (wasManuallyConfirmed && recomputed.broadcastDateIso) {
      recomputed.dataQualityStatus = 'manually_confirmed';
      recomputed.eligibleForTotals = true;
      recomputed.dateConfidence = 'confirmed';
      recomputed.dateNeedsConfirmation = false;
    }
    if (!recomputed.thumbnailEvidenceId && uniqueIds[0]) {
      recomputed.thumbnailEvidenceId = uniqueIds[0];
    }
    recomputed.updatedAtIso = nowIso;
    store.sessions[dstIdx] = recomputed;

    for (const ev of matchedEvidence) {
      ev.validationStatus = recomputed.dataQualityStatus;
      ev.processingStatus =
        recomputed.dataQualityStatus === 'conflicting_evidence' ||
        recomputed.dataQualityStatus === 'needs_attention'
          ? 'needs_attention'
          : 'completed';
      if (recomputed.dateConfidence === 'confirmed' && recomputed.broadcastDateIso) {
        ev.dateConfidence = 'confirmed';
        ev.dateNeedsConfirmation = false;
      }
      ev.updatedAtIso = nowIso;
    }

    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    return {
      session: store.sessions.find((s) => s.id === targetId)!,
      evidence: matchedEvidence,
    };
  });
}

export async function deleteEvidenceRecord(evidenceId: string): Promise<void> {
  const removed = await mutateLiveStore((store) => {
    const idx = store.evidence.findIndex((e) => e.id === evidenceId);
    if (idx === -1) {
      const err = new Error('Bukti tidak ditemukan.') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    const [ev] = store.evidence.splice(idx, 1);
    const affectedSessionIds = new Set<string>([
      ...(ev.sessionId ? [ev.sessionId] : []),
      ...(ev.sessionIds || []),
    ]);
    for (const sId of affectedSessionIds) {
      const sIdx = store.sessions.findIndex((s) => s.id === sId);
      if (sIdx !== -1) {
        store.sessions[sIdx].evidenceIds = store.sessions[sIdx].evidenceIds.filter(
          (id) => id !== ev.id
        );
        if (store.sessions[sIdx].evidenceIds.length === 0) {
          if (store.config.officialUtsSessionId === sId) {
            store.config.officialUtsSessionId = null;
          }
          store.sessions.splice(sIdx, 1);
        } else {
          store.sessions[sIdx] = recomputeSessionFromEvidence(store.sessions[sIdx], store.evidence);
        }
      }
    }
    classifyAllSessionsByUts(store);
    return ev;
  });

  await deleteEvidenceImageBytes({
    storageKey: removed.storageKey,
    storageProvider: removed.storageProvider,
    sourceBlobPathname: removed.sourceBlobPathname,
  });
  if (removed.redactedStorageKey) {
    await deleteEvidenceImageBytes({
      storageKey: removed.redactedStorageKey,
      storageProvider: removed.storageProvider,
    });
  }
}

export async function deleteSessionRecord(sessionId: string): Promise<void> {
  const removedEv = await mutateLiveStore((store) => {
    const sIdx = store.sessions.findIndex((s) => s.id === sessionId);
    if (sIdx === -1) {
      const err = new Error('Sesi LIVE tidak ditemukan.') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    const [session] = store.sessions.splice(sIdx, 1);
    if (store.config.officialUtsSessionId === session.id) {
      store.config.officialUtsSessionId = null;
    }
    const deleted: LiveEvidenceRecord[] = [];
    store.evidence = store.evidence.filter((e) => {
      const stillReferencedElsewhere = store.sessions.some((other) =>
        other.evidenceIds.includes(e.id)
      );
      const belongsToDeleted = session.evidenceIds.includes(e.id) || e.sessionId === session.id;
      if (belongsToDeleted && stillReferencedElsewhere) {
        // Shared history screenshot: detach deleted session ID instead of destroying image bytes!
        if (e.sessionIds) {
          e.sessionIds = e.sessionIds.filter((id) => id !== session.id);
        }
        if (e.sessionId === session.id) {
          e.sessionId = e.sessionIds?.[0] || store.sessions.find((o) => o.evidenceIds.includes(e.id))?.id || null;
        }
        return true;
      }
      if (belongsToDeleted) {
        deleted.push(e);
        return false;
      }
      return true;
    });
    classifyAllSessionsByUts(store);
    return deleted;
  });

  for (const ev of removedEv) {
    await deleteEvidenceImageBytes({
      storageKey: ev.storageKey,
      storageProvider: ev.storageProvider,
    });
    if (ev.redactedStorageKey) {
      await deleteEvidenceImageBytes({
        storageKey: ev.redactedStorageKey,
        storageProvider: ev.storageProvider,
      });
    }
  }
}

/**
 * Non-destructive reconciliation preview comparing provisional sessions, verified official
 * history sessions, overlapping candidates, and ambiguous screenshots.
 * Never deletes, overwrites, or merges anything automatically.
 */
export function buildReconciliationPreview(store: LiveChronicleStoreData): LiveReconciliationPreview {
  const dismissed = new Set(store.reconciliationDismissedIds || []);
  const nowIso = new Date().toISOString();

  const newSessionsDetected: LiveReconciliationProposal[] = [];
  const matchedExisting: LiveReconciliationProposal[] = [];
  const suggestedDateCorrections: LiveReconciliationProposal[] = [];
  const potentialDuplicates: LiveReconciliationProposal[] = [];
  const ambiguousEvidence: LiveReconciliationProposal[] = [];

  const isProvisional = (s: LiveSessionRecord) =>
    Boolean(s.dateNeedsConfirmation) ||
    s.dateConfidence === 'provisional' ||
    s.dateConfidence === 'missing';

  const officialSessions = store.sessions.filter((s) => !isProvisional(s));
  const provisionalSessions = store.sessions.filter((s) => isProvisional(s));

  // 1) New / provisional sessions awaiting confirmation
  for (const s of provisionalSessions) {
    const id = `new:${s.id}`;
    if (!dismissed.has(id)) {
      newSessionsDetected.push({
        id,
        type: 'new_session',
        sourceSessionId: s.id,
        proposedDateIso: s.broadcastDateIso,
        proposedStartTimeLocal: s.startTimeLocal,
        proposedDurationMinutes: s.durationMinutes,
        confidence: s.broadcastDateIso ? 'medium' : 'low',
        reason: s.broadcastDateIso
          ? `Sesi terdeteksi dengan tanggal sementara (${s.broadcastDateIso}) dari ${s.dateSource === 'filename' ? 'nama file' : s.dateSource === 'exif_metadata' ? 'info foto' : 'parsial'}.`
          : 'Sesi baru belum memiliki tanggal siaran yang terverifikasi.',
        status: 'pending',
        createdAtIso: nowIso,
      });
    }
  }

  // 2) Matched sessions backed by multiple screenshots
  for (const s of store.sessions) {
    if (s.evidenceIds.length >= 2) {
      const id = `matched:${s.id}:${s.evidenceIds.length}`;
      if (!dismissed.has(id)) {
        const metricConflicts = LIVE_METRIC_KEYS.filter(
          (k) => s.metrics?.[k]?.conflictValues && s.metrics[k].conflictValues!.length >= 2
        ).map((k) => {
          const vals = s.metrics[k]?.conflictValues || [];
          return {
            metric: k,
            existingValue: vals[0]?.value ?? null,
            incomingValue: vals[1]?.value ?? null,
            existingSource: vals[0]?.evidenceId || 'sumber-1',
            incomingSource: vals[1]?.evidenceId || 'sumber-2',
          };
        });
        matchedExisting.push({
          id,
          type: 'match_existing',
          targetSessionId: s.id,
          proposedDateIso: s.broadcastDateIso,
          confidence: 'high',
          reason: `Sesi ${s.broadcastDateIso || s.id} memiliki ${s.evidenceIds.length} bukti tergabung.`,
          metricConflicts: metricConflicts.length > 0 ? metricConflicts : undefined,
          status: 'pending',
          createdAtIso: nowIso,
        });
      }
    }
  }

  // 3) Suggested date corrections: compare provisional session metrics/title/duration vs official history
  for (const prov of provisionalSessions) {
    for (const off of officialSessions) {
      let score = 0;
      const reasons: string[] = [];
      if (prov.durationMinutes !== null && off.durationMinutes !== null && Math.abs(prov.durationMinutes - off.durationMinutes) <= 2) {
        score += 3;
        reasons.push('durasi sama');
      }
      if (prov.metrics?.views?.value !== null && prov.metrics?.views?.value !== undefined && off.metrics?.views?.value !== null && off.metrics?.views?.value !== undefined) {
        const maxV = Math.max(prov.metrics.views.value, off.metrics.views.value, 1);
        if (Math.abs(prov.metrics.views.value - off.metrics.views.value) / maxV <= 0.08) {
          score += 4;
          reasons.push('tayangan hampir sama');
        }
      }
      if (prov.metrics?.comments?.value !== null && prov.metrics?.comments?.value !== undefined && off.metrics?.comments?.value !== null && off.metrics?.comments?.value !== undefined && prov.metrics.comments.value === off.metrics.comments.value) {
        score += 3;
        reasons.push('komentar sama');
      }
      if (titleSimilarity(prov.liveTitle, off.liveTitle) >= 0.65) {
        score += 3;
        reasons.push('judul mirip');
      }
      if (prov.broadcastDateIso && off.broadcastDateIso && prov.broadcastDateIso !== off.broadcastDateIso && score >= 4) {
        const id = `correct_date:${prov.id}:${off.id}`;
        if (!dismissed.has(id)) {
          suggestedDateCorrections.push({
            id,
            type: 'correct_date',
            sourceSessionId: prov.id,
            targetSessionId: off.id,
            proposedDateIso: off.broadcastDateIso,
            proposedStartTimeLocal: off.startTimeLocal,
            proposedDurationMinutes: off.durationMinutes,
            confidence: score >= 7 ? 'high' : 'medium',
            reason: `Sesi sementara (${prov.broadcastDateIso}) diduga sama dengan sesi resmi (${off.broadcastDateIso}): ${reasons.join(', ')}.`,
            status: 'pending',
            createdAtIso: nowIso,
          });
        }
      }
    }
  }

  // 4) Potential duplicates between distinct sessions (never auto-merged!)
  for (let i = 0; i < store.sessions.length; i += 1) {
    for (let j = i + 1; j < store.sessions.length; j += 1) {
      const a = store.sessions[i];
      const b = store.sessions[j];
      if (!a.broadcastDateIso || !b.broadcastDateIso || a.broadcastDateIso !== b.broadcastDateIso) continue;
      let dupScore = 0;
      const dupReasons: string[] = [];
      if (a.startTimeLocal && b.startTimeLocal) {
        const diff = Math.abs(
          Number(a.startTimeLocal.slice(0, 2)) * 60 +
            Number(a.startTimeLocal.slice(3, 5)) -
            (Number(b.startTimeLocal.slice(0, 2)) * 60 + Number(b.startTimeLocal.slice(3, 5)))
        );
        if (diff <= 5) {
          dupScore += 4;
          dupReasons.push('waktu mulai sama');
        } else if (diff >= 20) {
          continue; // Definitely two separate broadcasts same day!
        }
      }
      if (a.durationMinutes !== null && b.durationMinutes !== null && Math.abs(a.durationMinutes - b.durationMinutes) <= 2) {
        dupScore += 3;
        dupReasons.push('durasi sama');
      }
      if (a.metrics?.views?.value !== null && a.metrics?.views?.value !== undefined && b.metrics?.views?.value !== null && b.metrics?.views?.value !== undefined && a.metrics.views.value === b.metrics.views.value) {
        dupScore += 3;
        dupReasons.push('tayangan sama persis');
      }
      if (titleSimilarity(a.liveTitle, b.liveTitle) >= 0.8) {
        dupScore += 2;
        dupReasons.push('judul sama');
      }
      if (dupScore >= 4) {
        const id = `dup:${a.id}:${b.id}`;
        if (!dismissed.has(id)) {
          potentialDuplicates.push({
            id,
            type: 'potential_duplicate',
            sourceSessionId: b.id,
            targetSessionId: a.id,
            proposedDateIso: a.broadcastDateIso,
            confidence: dupScore >= 7 ? 'high' : 'medium',
            reason: `Dua catatan pada ${a.broadcastDateIso} sangat mirip (${dupReasons.join(', ')}). Tinjau sebelum digabung.`,
            status: 'pending',
            createdAtIso: nowIso,
          });
        }
      }
    }
  }

  // 5) Ambiguous / unresolved evidence
  for (const ev of store.evidence) {
    if (
      ev.sessionId === null &&
      (!ev.sessionIds || ev.sessionIds.length === 0) &&
      ev.processingStatus !== 'duplicate_skipped'
    ) {
      const id = `amb:${ev.id}`;
      if (!dismissed.has(id)) {
        ambiguousEvidence.push({
          id,
          type: 'ambiguous_evidence',
          evidenceId: ev.id,
          confidence: 'low',
          reason:
            ev.validationIssues.find((i) => i.code === 'AMBIGUOUS_IDENTITY' || i.code === 'AMBIGUOUS_HISTORY_ROW')
              ?.message || `Screenshot "${ev.originalFilename}" belum dapat dipasangkan ke sesi tertentu.`,
          status: 'pending',
          createdAtIso: nowIso,
        });
      }
    }
  }

  const totalPending =
    newSessionsDetected.length +
    suggestedDateCorrections.length +
    potentialDuplicates.length +
    ambiguousEvidence.length;

  return {
    newSessionsDetected,
    matchedExisting,
    suggestedDateCorrections,
    potentialDuplicates,
    ambiguousEvidence,
    totalPending,
    generatedAtIso: nowIso,
  };
}

export async function getReconciliationPreview(): Promise<LiveReconciliationPreview> {
  const store = await readLiveStore();
  return buildReconciliationPreview(store);
}

/**
 * Applies explicit admin-confirmed reconciliation decisions.
 * Never runs destructive deletes/merges without an explicit action decision.
 */
export async function applyReconciliationActions(
  actions: Array<{
    proposalId: string;
    action: 'merge' | 'apply_date' | 'confirm_new' | 'dismiss';
    sourceSessionId?: string | null;
    targetSessionId?: string | null;
    proposedDateIso?: string | null;
  }>
): Promise<{ appliedCount: number; dismissedCount: number; preview: LiveReconciliationPreview }> {
  return mutateLiveStore((store) => {
    if (!store.reconciliationDismissedIds) store.reconciliationDismissedIds = [];
    let appliedCount = 0;
    let dismissedCount = 0;

    for (const act of actions) {
      if (act.action === 'dismiss') {
        if (!store.reconciliationDismissedIds.includes(act.proposalId)) {
          store.reconciliationDismissedIds.push(act.proposalId);
        }
        dismissedCount += 1;
        continue;
      }

      if (act.action === 'apply_date' && act.sourceSessionId && act.proposedDateIso) {
        const s = store.sessions.find((item) => item.id === act.sourceSessionId);
        if (s && /^\d{4}-\d{2}-\d{2}$/.test(act.proposedDateIso)) {
          s.broadcastDateIso = act.proposedDateIso;
          s.dateSource = 'manual';
          s.dateConfidence = 'confirmed';
          s.dateNeedsConfirmation = false;
          s.manualOverrides = { ...s.manualOverrides, broadcastDateIso: true };
          const idx = store.sessions.findIndex((item) => item.id === s.id);
          store.sessions[idx] = recomputeSessionFromEvidence(s, store.evidence);
          appliedCount += 1;
        }
        continue;
      }

      if (act.action === 'confirm_new' && act.sourceSessionId) {
        const s = store.sessions.find((item) => item.id === act.sourceSessionId);
        if (s && s.broadcastDateIso && /^\d{4}-\d{2}-\d{2}$/.test(s.broadcastDateIso)) {
          s.dateConfidence = 'confirmed';
          s.dateNeedsConfirmation = false;
          const idx = store.sessions.findIndex((item) => item.id === s.id);
          const rec = recomputeSessionFromEvidence(s, store.evidence);
          rec.dataQualityStatus = 'manually_confirmed';
          rec.eligibleForTotals = true;
          rec.sessionStatus = 'completed';
          store.sessions[idx] = rec;
          appliedCount += 1;
        }
        continue;
      }

      if (
        act.action === 'merge' &&
        act.sourceSessionId &&
        act.targetSessionId &&
        act.sourceSessionId !== act.targetSessionId
      ) {
        const srcIdx = store.sessions.findIndex((s) => s.id === act.sourceSessionId);
        const dstIdx = store.sessions.findIndex((s) => s.id === act.targetSessionId);
        if (srcIdx !== -1 && dstIdx !== -1) {
          const src = store.sessions[srcIdx];
          const dst = store.sessions[dstIdx];
          for (const evId of src.evidenceIds) {
            if (!dst.evidenceIds.includes(evId)) dst.evidenceIds.push(evId);
            const ev = store.evidence.find((e) => e.id === evId);
            if (ev) {
              if (ev.sessionIds) {
                const mapped = ev.sessionIds.map((id) => (id === src.id ? dst.id : id));
                ev.sessionIds = Array.from(new Set(mapped));
              }
              if (ev.sessionId === src.id) ev.sessionId = dst.id;
            }
          }
          if (store.config.officialUtsSessionId === src.id) {
            store.config.officialUtsSessionId = dst.id;
          }
          store.sessions[dstIdx] = recomputeSessionFromEvidence(dst, store.evidence);
          store.sessions.splice(srcIdx, 1);
          appliedCount += 1;
        }
      }
    }

    classifyAllSessionsByUts(store);
    sortSessionsChronologically(store.sessions);
    return {
      appliedCount,
      dismissedCount,
      preview: buildReconciliationPreview(store),
    };
  });
}

/**
 * Bulk session confirmation, category update, or safe evidence publication approval.
 * Strictly blocks unredacted sensitive screenshots from being approved for public display.
 */
export async function bulkApproveSafeEvidence(evidenceIds: string[]): Promise<{
  approvedIds: string[];
  blocked: Array<{ evidenceId: string; reason: string }>;
}> {
  return mutateLiveStore((store) => {
    const approvedIds: string[] = [];
    const blocked: Array<{ evidenceId: string; reason: string }> = [];

    for (const id of evidenceIds) {
      const ev = store.evidence.find((e) => e.id === id);
      if (!ev) {
        blocked.push({ evidenceId: id, reason: 'Bukti tidak ditemukan.' });
        continue;
      }
      if (ev.hasPrivateInfo && !ev.redactedStorageKey) {
        blocked.push({
          evidenceId: id,
          reason: 'Mengandung info pribadi; buat salinan aman (crop/sensor) terlebih dahulu.',
        });
        continue;
      }
      ev.visibility = 'public_safe';
      ev.updatedAtIso = new Date().toISOString();
      approvedIds.push(ev.id);
    }

    return { approvedIds, blocked };
  });
}

export async function bulkSetSessionCategory(
  sessionIds: string[],
  category: LiveSessionCategory
): Promise<{ updatedCount: number }> {
  return mutateLiveStore((store) => {
    let updatedCount = 0;
    for (const id of sessionIds) {
      const s = store.sessions.find((item) => item.id === id);
      if (s) {
        s.sessionCategory = category;
        s.updatedAtIso = new Date().toISOString();
        updatedCount += 1;
      }
    }
    return { updatedCount };
  });
}

export async function updateEvidenceVisibilityOrRedaction(
  evidenceId: string,
  params: {
    visibility?: LiveEvidenceVisibility;
    redactedImageBuffer?: Buffer;
  }
): Promise<LiveEvidenceRecord> {
  let newRedactedKey: string | null = null;
  let newRedactedMime: LiveAllowedMimeType | null = null;

  if (params.redactedImageBuffer) {
    const validated = validateUploadedImageBuffer(params.redactedImageBuffer);
    if (!validated.ok) {
      const err = new Error(validated.error) as Error & { statusCode?: number };
      err.statusCode = 400;
      throw err;
    }
    const key = `${validated.info.contentHash}-redacted.${validated.info.extension}`;
    await saveEvidenceImageBytes({
      storageKey: key,
      bytes: params.redactedImageBuffer,
      mimeType: validated.info.mimeType,
    });
    newRedactedKey = key;
    newRedactedMime = validated.info.mimeType;
  }

  return mutateLiveStore((store) => {
    const ev = store.evidence.find((e) => e.id === evidenceId);
    if (!ev) {
      const err = new Error('Bukti tidak ditemukan.') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    if (newRedactedKey) {
      ev.redactedStorageKey = newRedactedKey;
      ev.redactedMimeType = newRedactedMime;
    }
    if (params.visibility) {
      // If original contains private info and no redacted copy exists, block public exposure of unredacted original
      if (params.visibility === 'public_safe' && ev.hasPrivateInfo && !ev.redactedStorageKey) {
        const err = new Error(
          'Screenshot asli mengandung informasi akun pribadi. Unggah salinan ter-redaksi terlebih dahulu sebelum mempublikasikannya.'
        ) as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      }
      ev.visibility = params.visibility;
    }
    ev.updatedAtIso = new Date().toISOString();
    return ev;
  });
}

export async function updateLiveChronicleConfig(
  patch: Partial<
    Pick<
      LiveChronicleConfiguration,
      | 'journeyStartMonth'
      | 'journeyEndMonth'
      | 'officialUtsSessionId'
      | 'officialUtsDateIso'
      | 'defaultRankingMetric'
      | 'showUnverifiedMetricsOnPublic'
      | 'showPendingSessionsOnPublic'
    >
  >
): Promise<LiveChronicleConfiguration> {
  return mutateLiveStore((store) => {
    if (patch.journeyStartMonth && /^\d{4}-\d{2}$/.test(patch.journeyStartMonth)) {
      store.config.journeyStartMonth = patch.journeyStartMonth;
    }
    if (patch.journeyEndMonth && /^\d{4}-\d{2}$/.test(patch.journeyEndMonth)) {
      store.config.journeyEndMonth = patch.journeyEndMonth;
    }
    if ('officialUtsSessionId' in patch) {
      if (!patch.officialUtsSessionId) {
        store.config.officialUtsSessionId = null;
      } else {
        const exists = store.sessions.some((s) => s.id === patch.officialUtsSessionId);
        if (!exists) {
          const err = new Error('ID sesi UTS yang dipilih tidak ditemukan.') as Error & {
            statusCode?: number;
          };
          err.statusCode = 400;
          throw err;
        }
        store.config.officialUtsSessionId = patch.officialUtsSessionId;
      }
    }
    if ('officialUtsDateIso' in patch) {
      store.config.officialUtsDateIso =
        patch.officialUtsDateIso && /^\d{4}-\d{2}-\d{2}$/.test(patch.officialUtsDateIso)
          ? patch.officialUtsDateIso
          : null;
    }
    if (patch.defaultRankingMetric && patch.defaultRankingMetric in LIVE_METRIC_DEFINITIONS) {
      store.config.defaultRankingMetric = patch.defaultRankingMetric;
    }
    if (typeof patch.showUnverifiedMetricsOnPublic === 'boolean') {
      store.config.showUnverifiedMetricsOnPublic = patch.showUnverifiedMetricsOnPublic;
    }
    if (typeof patch.showPendingSessionsOnPublic === 'boolean') {
      store.config.showPendingSessionsOnPublic = patch.showPendingSessionsOnPublic;
    }
    store.config.updatedAtIso = new Date().toISOString();
    classifyAllSessionsByUts(store);
    return store.config;
  });
}

/**
 * Builds the read-only presentation-safe snapshot for Batch 02 (Slides 13–15).
 * Strictly strips private originals, internal storage keys, and admin credentials.
 */
export async function buildPresentationSnapshot(): Promise<LivePresentationSnapshot> {
  const health = getLiveStorageHealth();
  const store = await readLiveStore();

  const isUnconfirmedProvisional = (s: LiveSessionRecord) =>
    Boolean(s.dateNeedsConfirmation) ||
    s.dateConfidence === 'provisional' ||
    s.dateConfidence === 'missing';

  // Unconfirmed provisional-date sessions and drafts MUST NOT inflate public session counts or totals.
  const visibleSessions = store.sessions.filter(
    (s) =>
      (s.sessionStatus !== 'draft' && !isUnconfirmedProvisional(s)) ||
      store.config.showPendingSessionsOnPublic
  );
  // Official totals strictly exclude drafts, unconfirmed provisional dates, unresolved duplicates, and confirmed test broadcasts.
  const preview = buildReconciliationPreview(store);
  const potentialDupSourceIds = new Set(
    preview.potentialDuplicates.map((p) => p.sourceSessionId).filter((id): id is string => Boolean(id))
  );
  const completedSessions = store.sessions.filter(
    (s) =>
      s.sessionStatus !== 'draft' &&
      !isUnconfirmedProvisional(s) &&
      s.sessionCategory !== 'test' &&
      !potentialDupSourceIds.has(s.id)
  );

  const publicSessions: LivePresentationSession[] = visibleSessions.map((s) => {
    const publicEv = store.evidence
      .filter(
        (e) =>
          s.evidenceIds.includes(e.id) &&
          e.visibility === 'public_safe' &&
          (!e.hasPrivateInfo || Boolean(e.redactedStorageKey))
      )
      .map((e) => ({
        id: e.id,
        evidenceType: e.evidenceType,
        publicImageUrl: `/api/live/public-image/${e.id}`,
        isRedacted: Boolean(e.redactedStorageKey),
      }));

    const thumbMatch =
      publicEv.find((e) => e.id === s.thumbnailEvidenceId) ||
      publicEv.find((e) => e.evidenceType === 'broadcast_photo') ||
      publicEv[0] ||
      null;

    const metricsSummary = {} as LivePresentationSession['metrics'];
    for (const key of LIVE_METRIC_KEYS) {
      const m = s.metrics?.[key] ?? createEmptyMetricValue<number>(LIVE_METRIC_DEFINITIONS[key].unit);
      const hasNumericValue = typeof m.value === 'number' && Number.isFinite(m.value);
      const showValue =
        hasNumericValue &&
        !m.conflict &&
        (s.eligibleForTotals || store.config.showUnverifiedMetricsOnPublic);
      metricsSummary[key] = {
        value: showValue ? m.value : null,
        rawText: showValue ? m.rawText : null,
        precision: m.precision || 'unknown',
        eligibleForTotals:
          s.eligibleForTotals &&
          s.sessionCategory !== 'test' &&
          !potentialDupSourceIds.has(s.id) &&
          !m.conflict &&
          hasNumericValue,
        conflict: Boolean(m.conflict),
      };
    }

    return {
      id: s.id,
      broadcastDateIso: s.broadcastDateIso,
      startTimeLocal: s.startTimeLocal,
      endTimeLocal: s.endTimeLocal,
      durationMinutes: s.durationMinutes,
      liveTitle: s.liveTitle,
      accountHandle: s.accountHandle,
      sessionStatus: s.sessionStatus,
      sessionCategory: s.sessionCategory || 'official',
      possibleDuplicateOfSessionId: potentialDupSourceIds.has(s.id)
        ? preview.potentialDuplicates.find((p) => p.sourceSessionId === s.id)?.targetSessionId || null
        : null,
      phase: s.phase,
      isOfficialUtsSession: s.isOfficialUtsSession,
      dataQualityStatus: s.dataQualityStatus,
      eligibleForTotals:
        s.eligibleForTotals && s.sessionCategory !== 'test' && !potentialDupSourceIds.has(s.id),
      metrics: metricsSummary,
      demographics: s.demographics,
      publicThumbnailUrl: thumbMatch?.publicImageUrl || null,
      publicEvidence: publicEv,
      evidenceCount: s.evidenceIds.length,
      dateSource: s.dateSource,
      dateConfidence: s.dateConfidence,
      updatedAtIso: s.updatedAtIso,
    };
  });

  // Aggregate strictly completed, eligible, non-conflicting additive values.
  // Never sum peakConcurrentViewers, uniqueViewers, or unweighted-average avgWatchSeconds.
  const NON_ADDITIVE_KEYS = new Set<LiveMetricKey>([
    'uniqueViewers',
    'peakConcurrentViewers',
    'avgWatchSeconds',
  ]);
  const metricTotals = {} as LivePresentationAggregate['metrics'];
  for (const key of LIVE_METRIC_KEYS) {
    const eligibleValues = completedSessions
      .filter((s) => {
        const m = s.metrics?.[key];
        return Boolean(s.eligibleForTotals && m && !m.conflict && typeof m.value === 'number' && Number.isFinite(m.value));
      })
      .map((s) => s.metrics[key]);
    if (NON_ADDITIVE_KEYS.has(key)) {
      metricTotals[key] = {
        total: null,
        includedSessions: eligibleValues.length,
        approximateIncluded: eligibleValues.some((m) => m.precision === 'approximate'),
        nonAdditive: true,
      };
    } else if (eligibleValues.length === 0) {
      metricTotals[key] = { total: null, includedSessions: 0, approximateIncluded: false };
    } else {
      metricTotals[key] = {
        total: Math.round(eligibleValues.reduce((acc, m) => acc + (m.value || 0), 0) * 100) / 100,
        includedSessions: eligibleValues.length,
        approximateIncluded: eligibleValues.some((m) => m.precision === 'approximate'),
      };
    }
  }

  const phases: LivePresentationAggregate['phases'] = {
    before_uts: { sessionCount: 0, views: null, likes: null, orders: null },
    uts_milestone: { sessionCount: 0, views: null, likes: null, orders: null },
    after_uts: { sessionCount: 0, views: null, likes: null, orders: null },
    pending_uts_config: { sessionCount: 0, views: null, likes: null, orders: null },
  };
  for (const phase of Object.keys(phases) as LivePhaseClassification[]) {
    const bucket = completedSessions.filter((s) => s.phase === phase);
    phases[phase].sessionCount = bucket.length;
    const sumEligible = (k: 'views' | 'likes' | 'orders') => {
      const vals = bucket
        .filter((s) => {
          const m = s.metrics?.[k];
          return Boolean(s.eligibleForTotals && m && !m.conflict && typeof m.value === 'number' && Number.isFinite(m.value));
        })
        .map((s) => s.metrics[k].value!);
      return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) : null;
    };
    phases[phase].views = sumEligible('views');
    phases[phase].likes = sumEligible('likes');
    phases[phase].orders = sumEligible('orders');
  }

  const utsSession =
    publicSessions.find((s) => s.isOfficialUtsSession && s.sessionCategory !== 'test') || null;

  return {
    source: !health.ready ? 'unconfigured' : publicSessions.length > 0 ? 'backend_live' : 'empty',
    storageMode: health.mode,
    config: {
      journeyStartMonth: store.config.journeyStartMonth,
      journeyEndMonth: store.config.journeyEndMonth,
      officialUtsSessionId: store.config.officialUtsSessionId,
      defaultRankingMetric: store.config.defaultRankingMetric,
    },
    sessions: publicSessions,
    utsSession,
    totals: {
      sessionCount: completedSessions.length,
      validatedSessionCount: completedSessions.filter((s) => s.eligibleForTotals).length,
      metrics: metricTotals,
      phases,
    },
    historicalBaseline: HISTORICAL_LIVE_BASELINE,
    generatedAtIso: new Date().toISOString(),
  };
}

// ---------------- Vercel Blob Inbox Listing & Automated Import ----------------

function ensureBlobInboxRecords(
  store: LiveChronicleStoreData
): Record<string, LiveBlobInboxImportRecord> {
  if (!store.blobInboxRecords || typeof store.blobInboxRecords !== 'object') {
    store.blobInboxRecords = {};
  }
  return store.blobInboxRecords;
}

function buildInboxThumbnailUrl(pathname: string): string {
  return `/api/live/blob-inbox/thumbnail?pathname=${encodeURIComponent(pathname)}`;
}

function deriveInboxStatusItem(params: {
  pathname: string;
  sizeBytes: number;
  uploadedAtIso: string | null;
  etag: string | null;
  store: LiveChronicleStoreData;
}): LiveBlobInboxItem {
  const filename = sanitizeDisplayFilename(params.pathname.split('/').pop());
  const records = params.store.blobInboxRecords || {};
  const rec = records[params.pathname];

  let status: LiveBlobInboxStatus = 'new';
  let evidenceId: string | null = rec?.evidenceId ?? null;
  let sessionId: string | null = rec?.sessionId ?? null;
  let sessionIds: string[] = Array.isArray(rec?.sessionIds) ? rec.sessionIds : [];
  let needsAttention = Boolean(rec?.needsAttention);
  let lastError: string | null = rec?.lastError ?? null;
  const attemptCount = rec?.attemptCount ?? 0;
  const lastAttemptAtIso = rec?.lastAttemptAtIso ?? null;
  const importedAtIso = rec?.importedAtIso ?? null;

  if (rec) {
    // If file metadata changed (different etag or size), treat as new so updated replacement can be imported
    const etagChanged = Boolean(rec.etag && params.etag && rec.etag !== params.etag);
    const sizeChanged = rec.sizeBytes > 0 && params.sizeBytes > 0 && rec.sizeBytes !== params.sizeBytes;
    if (etagChanged || sizeChanged) {
      status = 'new';
      lastError = null;
      needsAttention = false;
    } else if (rec.status === 'imported') {
      const ev = evidenceId ? params.store.evidence.find((e) => e.id === evidenceId) : null;
      if (ev) {
        status = 'imported';
        sessionId = ev.sessionId;
        sessionIds = ev.sessionIds || (ev.sessionId ? [ev.sessionId] : []);
        needsAttention = ev.processingStatus === 'needs_attention' || Boolean(ev.dateNeedsConfirmation);
      } else {
        // Evidence record was deleted from studio — keep historical status or mark new?
        // Mark 'new' so admin can safely re-import if they removed it.
        status = 'new';
        evidenceId = null;
        sessionId = null;
        sessionIds = [];
        needsAttention = false;
      }
    } else if (rec.status === 'duplicate') {
      status = 'duplicate';
    } else if (rec.status === 'failed') {
      status = 'failed';
    }
  } else {
    // Also detect already-linked evidence referencing this exact pathname or system storageKey
    const basename = params.pathname.slice(BLOB_INBOX_PREFIX.length);
    const existingByPathOrKey = params.store.evidence.find(
      (e) =>
        e.sourceBlobPathname === params.pathname ||
        (!basename.includes('/') && e.storageKey === basename)
    );
    if (existingByPathOrKey) {
      status = existingByPathOrKey.extraction ? 'imported' : 'failed';
      evidenceId = existingByPathOrKey.id;
      sessionId = existingByPathOrKey.sessionId;
      sessionIds =
        existingByPathOrKey.sessionIds ||
        (existingByPathOrKey.sessionId ? [existingByPathOrKey.sessionId] : []);
      needsAttention =
        existingByPathOrKey.processingStatus === 'needs_attention' ||
        Boolean(existingByPathOrKey.dateNeedsConfirmation);
      lastError = existingByPathOrKey.lastError ?? null;
    }
  }

  return {
    pathname: params.pathname,
    filename,
    sizeBytes: params.sizeBytes,
    uploadedAtIso: params.uploadedAtIso,
    status,
    evidenceId,
    sessionId,
    sessionIds,
    needsAttention,
    lastError,
    attemptCount,
    lastAttemptAtIso,
    importedAtIso,
    thumbnailUrl: buildInboxThumbnailUrl(params.pathname),
  };
}

export async function buildBlobInboxListing(params: {
  cursor?: string | null;
  limit?: number;
}): Promise<{
  prefix: string;
  provider: 'vercel-blob' | 'local-dev';
  items: LiveBlobInboxItem[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const [listed, store] = await Promise.all([
    listBlobInboxObjects({ cursor: params.cursor, limit: params.limit }),
    readLiveStore(),
  ]);

  const items = listed.objects.map((obj) =>
    deriveInboxStatusItem({
      pathname: obj.pathname,
      sizeBytes: obj.sizeBytes,
      uploadedAtIso: obj.uploadedAtIso,
      etag: obj.etag,
      store,
    })
  );

  return {
    prefix: BLOB_INBOX_PREFIX,
    provider: listed.provider,
    items,
    nextCursor: listed.cursor,
    hasMore: listed.hasMore,
  };
}

export interface BlobInboxImportResult {
  outcome: 'imported' | 'duplicate' | 'failed';
  item: LiveBlobInboxItem;
  evidence: LiveEvidenceRecord | null;
  session: LiveSessionRecord | null;
  quotaExhausted?: boolean;
  message: string;
}

/**
 * Imports ONE validated screenshot from `live-chronicle/evidence/` by reusing the
 * exact `processUploadedEvidenceFile` pipeline (or `retryOrReprocessEvidence` on
 * an existing failed stub from the same Blob file).
 * Never moves, deletes, or overwrites the source Blob object and never uses Blob
 * upload timestamp as the LIVE broadcast date.
 */
export async function importFromBlobInbox(params: {
  pathname: string;
  hintBroadcastPhoto?: boolean;
  visibility?: LiveEvidenceVisibility;
}): Promise<BlobInboxImportResult> {
  const safePath = validateBlobInboxPathname(params.pathname, { requireImageExtension: true });
  const filename = sanitizeDisplayFilename(safePath.split('/').pop());
  const nowIso = new Date().toISOString();

  const fetched = await readBlobInboxObjectBytes(safePath);
  if (!fetched) {
    const err = new Error('File tidak ditemukan di folder live-chronicle/evidence/.') as Error & {
      statusCode?: number;
      code?: string;
    };
    err.statusCode = 404;
    err.code = 'BLOB_NOT_FOUND';
    throw err;
  }

  // Validate image bytes before calling Gemini or recording evidence
  const validation = validateUploadedImageBuffer(fetched.bytes);
  if (!validation.ok) {
    const store = await mutateLiveStore((s) => {
      const records = ensureBlobInboxRecords(s);
      const prev = records[safePath];
      records[safePath] = {
        pathname: safePath,
        filename,
        sizeBytes: fetched.sizeBytes,
        etag: fetched.etag,
        status: 'failed',
        contentHash: null,
        evidenceId: prev?.evidenceId ?? null,
        sessionId: prev?.sessionId ?? null,
        sessionIds: prev?.sessionIds ?? [],
        needsAttention: false,
        lastError: validation.error,
        attemptCount: (prev?.attemptCount ?? 0) + 1,
        lastAttemptAtIso: nowIso,
        importedAtIso: prev?.importedAtIso ?? null,
      };
      return s;
    });

    return {
      outcome: 'failed',
      item: deriveInboxStatusItem({
        pathname: safePath,
        sizeBytes: fetched.sizeBytes,
        uploadedAtIso: fetched.uploadedAtIso,
        etag: fetched.etag,
        store,
      }),
      evidence: null,
      session: null,
      message: validation.error,
    };
  }

  const contentHash = validation.info.contentHash;
  const snapshot = await readLiveStore();
  const prevRec = snapshot.blobInboxRecords?.[safePath];

  // If retrying a previously failed extraction stub created for this exact file,
  // reuse retryOrReprocessEvidence so no orphan duplicate evidence record is left behind.
  const retryableEvidence =
    prevRec?.status === 'failed' && prevRec.evidenceId
      ? snapshot.evidence.find((e) => e.id === prevRec.evidenceId && e.extraction === null)
      : snapshot.evidence.find(
          (e) => e.sourceBlobPathname === safePath && e.contentHash === contentHash && e.extraction === null
        );

  if (retryableEvidence) {
    try {
      const retried = await retryOrReprocessEvidence(retryableEvidence.id);
      const needsAttention =
        retried.evidence.processingStatus === 'needs_attention' ||
        Boolean(retried.evidence.dateNeedsConfirmation);
      const updatedStore = await mutateLiveStore((s) => {
        const records = ensureBlobInboxRecords(s);
        const prev = records[safePath];
        records[safePath] = {
          pathname: safePath,
          filename,
          sizeBytes: fetched.sizeBytes,
          etag: fetched.etag,
          status: 'imported',
          contentHash,
          evidenceId: retried.evidence.id,
          sessionId: retried.session?.id ?? retried.evidence.sessionId ?? null,
          sessionIds: retried.evidence.sessionIds || (retried.session ? [retried.session.id] : []),
          needsAttention,
          lastError: null,
          attemptCount: (prev?.attemptCount ?? 0) + 1,
          lastAttemptAtIso: nowIso,
          importedAtIso: nowIso,
        };
        return s;
      });
      return {
        outcome: 'imported',
        item: deriveInboxStatusItem({
          pathname: safePath,
          sizeBytes: fetched.sizeBytes,
          uploadedAtIso: fetched.uploadedAtIso,
          etag: fetched.etag,
          store: updatedStore,
        }),
        evidence: retried.evidence,
        session: retried.session,
        message: needsAttention
          ? 'Berhasil diproses ulang — tanggal LIVE perlu konfirmasi manual (Needs Attention).'
          : 'Screenshot berhasil diproses ulang dari Vercel Blob.',
      };
    } catch (err: any) {
      const quota = detectGeminiQuotaError(err);
      const errMsg = quota.isQuota ? quota.friendlyMessage : err?.message || 'Gagal memproses ulang screenshot dari Blob.';
      const updatedStore = await mutateLiveStore((s) => {
        const records = ensureBlobInboxRecords(s);
        const prev = records[safePath];
        records[safePath] = {
          pathname: safePath,
          filename,
          sizeBytes: fetched.sizeBytes,
          etag: fetched.etag,
          status: 'failed',
          contentHash,
          evidenceId: retryableEvidence.id,
          sessionId: null,
          sessionIds: [],
          needsAttention: false,
          lastError: errMsg,
          attemptCount: (prev?.attemptCount ?? 0) + 1,
          lastAttemptAtIso: nowIso,
          importedAtIso: null,
        };
        return s;
      });
      return {
        outcome: 'failed',
        item: deriveInboxStatusItem({
          pathname: safePath,
          sizeBytes: fetched.sizeBytes,
          uploadedAtIso: fetched.uploadedAtIso,
          etag: fetched.etag,
          store: updatedStore,
        }),
        evidence: retryableEvidence,
        session: null,
        quotaExhausted: quota.isQuota,
        message: errMsg,
      };
    }
  }

  // Reuse the standard upload & extraction pipeline directly without duplicating Blob bytes
  const result = await processUploadedEvidenceFile({
    buffer: fetched.bytes,
    originalFilename: filename,
    hintBroadcastPhoto: Boolean(params.hintBroadcastPhoto),
    visibility: params.visibility === 'public_safe' ? 'public_safe' : 'private',
    sourceBlobPathname: safePath,
    sourceBlobProvider: fetched.provider,
  });

  const outcome: 'imported' | 'duplicate' | 'failed' = result.duplicate
    ? 'duplicate'
    : result.status === 'failed'
    ? 'failed'
    : 'imported';

  const needsAttention =
    outcome === 'imported' &&
    (result.evidence.processingStatus === 'needs_attention' ||
      Boolean(result.evidence.dateNeedsConfirmation));

  const updatedStore = await mutateLiveStore((s) => {
    const records = ensureBlobInboxRecords(s);
    const prev = records[safePath];
    records[safePath] = {
      pathname: safePath,
      filename,
      sizeBytes: fetched.sizeBytes,
      etag: fetched.etag,
      status: outcome,
      contentHash,
      evidenceId: result.evidence.id,
      sessionId: result.session?.id ?? result.evidence.sessionId ?? null,
      sessionIds:
        result.evidence.sessionIds ||
        (result.session ? [result.session.id] : []),
      needsAttention,
      lastError: outcome === 'failed' ? result.evidence.lastError || result.message : null,
      attemptCount: (prev?.attemptCount ?? 0) + 1,
      lastAttemptAtIso: nowIso,
      importedAtIso: outcome === 'imported' ? nowIso : prev?.importedAtIso ?? null,
    };
    return s;
  });

  return {
    outcome,
    item: deriveInboxStatusItem({
      pathname: safePath,
      sizeBytes: fetched.sizeBytes,
      uploadedAtIso: fetched.uploadedAtIso,
      etag: fetched.etag,
      store: updatedStore,
    }),
    evidence: result.evidence,
    session: result.session,
    quotaExhausted: Boolean(result.quotaExhausted),
    message: result.message,
  };
}
