import crypto from 'node:crypto';
import {
  HISTORICAL_LIVE_BASELINE,
  LIVE_METRIC_DEFINITIONS,
  LIVE_METRIC_KEYS,
  createEmptyMetricValue,
  createEmptyMetricsMap,
  type ExtractedFieldValue,
  type LiveAllowedMimeType,
  type LiveChronicleConfiguration,
  type LiveChronicleStoreData,
  type LiveDataQualityStatus,
  type LiveEvidenceRecord,
  type LiveEvidenceVisibility,
  type LiveExtractionResult,
  type LiveMetricKey,
  type LivePhaseClassification,
  type LivePresentationAggregate,
  type LivePresentationSession,
  type LivePresentationSnapshot,
  type LiveProcessingStage,
  type LiveSessionMetricsMap,
  type LiveSessionRecord,
  type LiveValidationIssue,
} from '../../src/lib/liveChronicleTypes.ts';
import { extractLiveEvidenceWithGemini } from './extractor.ts';
import {
  extractExifCaptureDate,
  hammingDistanceFingerprint,
  sanitizeDisplayFilename,
  validateUploadedImageBuffer,
} from './imageSecurity.ts';
import {
  resolveBroadcastDateFallback,
  timeMinutesDiff,
} from './numberDateParser.ts';
import {
  deleteEvidenceImageBytes,
  getLiveStorageHealth,
  mutateLiveStore,
  readEvidenceImageBytes,
  readLiveStore,
  saveEvidenceImageBytes,
} from './storage.ts';

/**
 * In-flight deduplication map keyed by SHA-256 content hash so concurrent uploads
 * of the exact same screenshot only execute Gemini extraction once.
 */
const inflightByHash = new Map<string, Promise<UploadEvidenceResult>>();

export interface UploadEvidenceResult {
  evidence: LiveEvidenceRecord;
  session: LiveSessionRecord | null;
  status: 'created' | 'duplicate_skipped' | 'unresolved' | 'failed';
  duplicate: boolean;
  nearDuplicateOfEvidenceId?: string | null;
  stageHistory: LiveProcessingStage[];
  message: string;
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
    .map((e) => ({ ev: e, ex: e.extraction! }));

  const issues: LiveValidationIssue[] = [];
  const nextMetrics: LiveSessionMetricsMap = createEmptyMetricsMap();

  for (const key of LIVE_METRIC_KEYS) {
    // Preserve explicit admin override
    if (session.manualOverrides?.[key] && session.metrics[key]?.manuallyEdited) {
      nextMetrics[key] = session.metrics[key];
      continue;
    }

    const candidates = extractedList
      .map(({ ev, ex }) => ({
        evId: ev.id,
        field: { ...ex.metrics[key], sourceEvidenceId: ev.id },
      }))
      .filter((item) => item.field.value !== null);

    if (candidates.length === 0) {
      nextMetrics[key] = createEmptyMetricValue<number>(LIVE_METRIC_DEFINITIONS[key].unit);
      continue;
    }

    const preferred = choosePreferredField(candidates.map((c) => c.field));
    let hasConflict = false;
    const conflictValues: NonNullable<ExtractedFieldValue<number>['conflictValues']> = [];

    for (let i = 0; i < candidates.length; i += 1) {
      for (let j = i + 1; j < candidates.length; j += 1) {
        if (areMetricValuesConflicting(candidates[i].field, candidates[j].field)) {
          hasConflict = true;
        }
      }
    }

    if (hasConflict) {
      for (const c of candidates) {
        conflictValues.push({
          evidenceId: c.evId,
          rawText: c.field.rawText,
          value: c.field.value,
          precision: c.field.precision,
        });
      }
      issues.push({
        code: 'METRIC_CONFLICT',
        severity: 'error',
        field: key,
        message: `Konflik nilai ${LIVE_METRIC_DEFINITIONS[key].label} antar screenshot: ${candidates
          .map((c) => c.field.rawText || String(c.field.value))
          .join(' vs ')}.`,
        evidenceIds: candidates.map((c) => c.evId),
      });
    }

    nextMetrics[key] = {
      ...preferred,
      conflict: hasConflict,
      conflictValues: hasConflict ? conflictValues : undefined,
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

  if (!broadcastDateIso) {
    dateSource = 'missing';
    dateConfidence = 'missing';
    dateRawEvidence = null;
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
  }

  let durationMinutes: number | null = session.manualOverrides?.durationMinutes
    ? session.durationMinutes
    : choosePreferredField(extractedList.map(({ ex }) => ex.identity.durationMinutes)).value;

  // Validate date & duration consistency
  if (startTimeLocal && endTimeLocal) {
    const computedDiff = timeMinutesDiff(startTimeLocal, endTimeLocal);
    if (computedDiff !== null && computedDiff > 0) {
      if (durationMinutes === null) {
        durationMinutes = computedDiff;
      } else if (Math.abs(durationMinutes - computedDiff) > 5) {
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
    phase: 'pending_uts_config',
    isOfficialUtsSession: false,
    metrics: createEmptyMetricsMap(),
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
    const savedBlob = await saveEvidenceImageBytes({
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
    try {
      extraction = await extractLiveEvidenceWithGemini({
        evidenceId,
        imageBytes: params.buffer,
        mimeType: info.mimeType,
        hintBroadcastPhoto: params.hintBroadcastPhoto,
      });
    } catch (err: any) {
      extractError = err?.message || 'Ekstraksi Gemini gagal.';
    }

    // Apply 4-tier date priority fallback (1. report date, 2. filename, 3. EXIF, 4. missing)
    const dateResolution = extraction
      ? resolveBroadcastDateFallback({
          explicitDateIso: extraction.identity.broadcastDateIso.value,
          explicitRawText: extraction.identity.broadcastDateIso.rawText,
          originalFilename: safeFilename,
          exifDateIso: exifCapture.dateIso,
          exifRawText: exifCapture.rawText,
          exifSourceTag: exifCapture.sourceTag,
          ignoredFutureScheduleText: extraction.ignoredFutureScheduleText,
        })
      : null;

    if (extraction && dateResolution) {
      extraction.dateSource = dateResolution.source;
      extraction.dateConfidence = dateResolution.confidence;
      extraction.dateRawEvidence = dateResolution.rawEvidence;
      if (dateResolution.source === 'report_explicit') {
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
        message: `Screenshot tersimpan tetapi ekstraksi gagal: ${extractError}. Anda dapat mencoba ulang.`,
      };
    }

    // 6) Identify session, validate, and persist atomically under lock
    emit('identifying');
    emit('validating');
    emit('saving');

    const persisted = await mutateLiveStore<{
      evidence: LiveEvidenceRecord;
      session: LiveSessionRecord | null;
      status: UploadEvidenceResult['status'];
      duplicate: boolean;
      message: string;
    }>((store) => {
      const raceDup = store.evidence.find(
        (e) => e.contentHash === info.contentHash && e.extraction !== null
      );
      if (raceDup) {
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

      store.evidence.push(evidenceRecord);

      const decision = matchEvidenceToSession(extraction!, store.sessions);
      let linkedSession: LiveSessionRecord | null = null;
      let outcome: UploadEvidenceResult['status'] = 'created';
      let msg = '';

      if (decision.kind === 'matched') {
        const idx = store.sessions.findIndex((s) => s.id === decision.sessionId);
        if (idx !== -1) {
          evidenceRecord.sessionId = decision.sessionId;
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
  });
  if (!bytes) {
    const err = new Error('File gambar asli tidak ditemukan di penyimpanan.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 404;
    throw err;
  }

  const exifCapture = extractExifCaptureDate(bytes, target.mimeType);
  const extraction = await extractLiveEvidenceWithGemini({
    evidenceId: target.id,
    imageBytes: bytes,
    mimeType: target.mimeType,
    hintBroadcastPhoto: target.evidenceType === 'broadcast_photo',
  });

  const dateResolution = resolveBroadcastDateFallback({
    explicitDateIso: extraction.identity.broadcastDateIso.value,
    explicitRawText: extraction.identity.broadcastDateIso.rawText,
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
        s.broadcastDateIso = item.broadcastDateIso;
        s.manualOverrides = { ...s.manualOverrides, broadcastDateIso: true };
        s.dateSource = 'manual';
        s.dateRawEvidence = 'Confirmed manually by admin';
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

export async function deleteEvidenceRecord(evidenceId: string): Promise<void> {
  const removed = await mutateLiveStore((store) => {
    const idx = store.evidence.findIndex((e) => e.id === evidenceId);
    if (idx === -1) {
      const err = new Error('Bukti tidak ditemukan.') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    const [ev] = store.evidence.splice(idx, 1);
    if (ev.sessionId) {
      const sIdx = store.sessions.findIndex((s) => s.id === ev.sessionId);
      if (sIdx !== -1) {
        store.sessions[sIdx].evidenceIds = store.sessions[sIdx].evidenceIds.filter(
          (id) => id !== ev.id
        );
        if (store.sessions[sIdx].evidenceIds.length === 0) {
          if (store.config.officialUtsSessionId === ev.sessionId) {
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
      if (session.evidenceIds.includes(e.id) || e.sessionId === session.id) {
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
  const completedSessions = store.sessions.filter(
    (s) => s.sessionStatus !== 'draft' && !isUnconfirmedProvisional(s)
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
      const m = s.metrics[key];
      const showValue =
        m.value !== null &&
        (!m.conflict && (s.eligibleForTotals || store.config.showUnverifiedMetricsOnPublic));
      metricsSummary[key] = {
        value: showValue ? m.value : null,
        rawText: showValue ? m.rawText : null,
        precision: m.precision,
        eligibleForTotals: s.eligibleForTotals && !m.conflict && m.value !== null,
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
      phase: s.phase,
      isOfficialUtsSession: s.isOfficialUtsSession,
      dataQualityStatus: s.dataQualityStatus,
      eligibleForTotals: s.eligibleForTotals,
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
  // Never sum peakConcurrentViewers or unweighted-average avgWatchSeconds.
  const NON_ADDITIVE_KEYS = new Set<LiveMetricKey>(['peakConcurrentViewers', 'avgWatchSeconds']);
  const metricTotals = {} as LivePresentationAggregate['metrics'];
  for (const key of LIVE_METRIC_KEYS) {
    const eligibleValues = completedSessions
      .filter((s) => s.eligibleForTotals && !s.metrics[key].conflict && s.metrics[key].value !== null)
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
        .filter((s) => s.eligibleForTotals && !s.metrics[k].conflict && s.metrics[k].value !== null)
        .map((s) => s.metrics[k].value!);
      return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) : null;
    };
    phases[phase].views = sumEligible('views');
    phases[phase].likes = sumEligible('likes');
    phases[phase].orders = sumEligible('orders');
  }

  const utsSession = publicSessions.find((s) => s.isOfficialUtsSession) || null;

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
      sessionCount: publicSessions.length,
      validatedSessionCount: publicSessions.filter((s) => s.eligibleForTotals).length,
      metrics: metricTotals,
      phases,
    },
    historicalBaseline: HISTORICAL_LIVE_BASELINE,
    generatedAtIso: new Date().toISOString(),
  };
}
