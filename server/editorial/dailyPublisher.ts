import type {
  Article,
  ArticleCategory,
  ArticleReference,
  ContentSource,
  EditorialStatus,
  MedicalRiskLevel,
} from '../../src/lib/articlesData.ts';
import { getTodayDateWIB, toDateOnlyWIB } from '../../src/lib/articleSort.ts';
import { contentProvider, detectMentionedProductSlugs } from '../../src/lib/notion.ts';
import {
  EDITORIAL_MODEL_CANDIDATES,
  FALLBACK_EDITORIAL_MODELS,
  generateArticleWithGemini,
  GeminiEditorialError,
  PRIMARY_EDITORIAL_MODEL,
  prioritizeEditorialModels,
  redactSecrets,
  resolveRuntimeExecutionConfig,
  type GeminiTestHooks,
  type GenerationTelemetry,
  type ModelPerformanceStat,
  type RuntimeExecutionConfig,
} from './articleGenerator.ts';
import {
  processHumanManuscriptWithAI,
  validateCoverImageSafely,
  type EditorialProcessingResult,
  type EditorialProcessorTestHooks,
} from './editorialProcessor.ts';
import {
  buildVerifiedLinkCatalog,
  detectPrimaryTargetAgeMonths,
  validateAndSanitizeInternalLinks,
} from './internalLinkRegistry.ts';
import { selectNextKeywordStrategy } from './keywordStrategy.ts';
import {
  acquireManuscriptProcessingLock,
  fetchHumanManuscripts,
  isManuscriptStaleEditing,
  preserveOriginalManuscript,
  releaseManuscriptProcessingLock,
  updateNotionManuscriptPage,
  type ManuscriptStoreTestHooks,
  type NotionManuscript,
} from './manuscriptStore.ts';
import {
  appendRunLog,
  checkAndAcquireDailyPublishLock,
  getAutomationSettings,
  getModelPerformanceStats,
  getRunLogs,
  getScheduleOccupancy,
  getUsedKeywords,
  isHybridAutoPublishEnabled,
  isHybridEditorialEnabled,
  isSummaryPubliclyPublished,
  markDailyPublishCompleted,
  markKeywordUsed,
  persistArticleToCMS,
  recordModelAttemptStats,
  releaseDailyPublishLock,
  saveLastSuccessfulPublication,
  type AutomationRunLog,
  type CompletedScheduleRecord,
  type ExistingArticleSummary,
  type HeldDraftScheduleRecord,
  type PersistArticleResult,
} from './persistenceStore.ts';
import {
  evaluateHybridEditorialSafetyAndQC,
  runArticleQualityControl,
  sanitizeEditorialHtml,
  type QualityControlResult,
} from './qualityControl.ts';
import { verifyExternalReferencesSafely } from './referenceVerifier.ts';

export const MAX_CATCHUP_PER_RUN = 2;
export const SCHEDULE_RECOVERY_FLOOR_DATE = '2026-12-02';
const DEFAULT_LOOKBACK_DAYS = 5;
const MAX_QC_ATTEMPTS = 2;

export interface DailyPublisherTestHooks {
  gemini?: GeminiTestHooks;
  persistFn?: (
    article: Parameters<typeof persistArticleToCMS>[0],
    targetStatus: 'Published' | 'Draft',
    qcNotes?: string[],
    options?: { existingCatalog?: ExistingArticleSummary[] }
  ) => Promise<PersistArticleResult>;
  nowFn?: () => Date;
  deployHookFn?: () => Promise<boolean>;
  maxDurationOverrideSec?: number;
  hybridEnabledOverride?: boolean;
  manuscriptHooks?: ManuscriptStoreTestHooks;
  editorialHooks?: EditorialProcessorTestHooks;
}

export interface DailyPublishOptions {
  ignoreToggle?: boolean;
  ignoreDailyLock?: boolean;
  dryRun?: boolean;
  forceKeyword?: string;
  skipBacklogRecovery?: boolean;
  _testHooks?: DailyPublisherTestHooks;
}

export interface CatchUpPublishOptions {
  dates?: string[];
  maxArticles?: number;
  dryRun?: boolean;
  ignoreToggle?: boolean;
  ignoreDailyLock?: boolean;
  forceKeywords?: string[];
  _testHooks?: DailyPublisherTestHooks;
}

export interface EditorialWorkflowActionOptions {
  mode: 'editorial-dry-run' | 'process-human-queue';
  pageId?: string;
  dryRun?: boolean;
  _testHooks?: DailyPublisherTestHooks;
}

export interface DailyPublishResponse {
  ok: boolean;
  status: AutomationRunLog['status'];
  message: string;
  dateWIB: string;
  scheduledDate?: string;
  publishedDate?: string;
  pendingEditorialReview?: boolean;
  contentSource?: ContentSource;
  editorialAction?: 'publish_ready_manuscript' | 'process_ready_for_ai_edit' | 'ai_fallback_generate';
  editorialStatus?: EditorialStatus | string;
  medicalRiskLevel?: MedicalRiskLevel;
  aiEditSummary?: string;
  selfCorrectionAttempts?: number;
  repairedIssues?: string[];
  cannibalizationResolved?: boolean;
  reviewNotes?: string[];
  aiFallbackSkippedReason?: string;
  attempts: number;
  executionDurationMs: number;
  telemetry?: GenerationTelemetry;
  article?: {
    title: string;
    slug: string;
    category: string;
    publishedDate: string;
    scheduledDate?: string;
    status: 'Published' | 'Draft';
    wordCount: number;
    focusKeyword?: string;
    notionPageId?: string;
    storageTarget?: string;
    author?: string;
    contentSource?: ContentSource;
    editorialStatus?: EditorialStatus | string;
  };
  qc?: Omit<QualityControlResult, 'sanitizedContentHtml'>;
  deployHookTriggered?: boolean;
  recoveredBacklog?: CatchUpRunSummary;
  log?: AutomationRunLog;
}

export interface CatchUpSkippedDate {
  date: string;
  reason: string;
  pendingEditorialReview?: boolean;
}

export interface CatchUpRunSummary {
  ok: boolean;
  attemptedDates: string[];
  skippedDates?: CatchUpSkippedDate[];
  recoveredCount: number;
  failedCount: number;
  results: DailyPublishResponse[];
  message: string;
  executionDurationMs: number;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function shiftDateWIB(dateWIB: string, deltaDays: number): string {
  const baseMs = Date.parse(`${dateWIB}T00:00:00+07:00`);
  if (Number.isNaN(baseMs)) return dateWIB;
  return getTodayDateWIB(new Date(baseMs + deltaDays * 86_400_000));
}

function getCurrentHourWIB(now: Date): number {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    hour12: false,
  }).format(now);
  return Number(hourStr);
}

export function hasFailedRunForDate(logs: AutomationRunLog[], dateWIB: string): boolean {
  return logs.some((l) => {
    if (l.status !== 'failed') return false;
    const logSched = toDateOnlyWIB(l.scheduledDate || l.dateWIB);
    return logSched === dateWIB;
  });
}

export function hasScheduleCronPassedOrFailed(params: {
  targetDate: string;
  todayWIB: string;
  now?: Date;
  logs?: AutomationRunLog[];
}): boolean {
  const { targetDate, todayWIB, now = new Date(), logs = [] } = params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return false;
  if (targetDate > todayWIB) return false;
  if (targetDate < todayWIB) return true;
  // targetDate === todayWIB: passed if past 08:00 WIB OR today's cron already attempted and failed
  return getCurrentHourWIB(now) >= 8 || hasFailedRunForDate(logs, todayWIB);
}

/**
 * Finds missed daily schedule dates strictly >= SCHEDULE_RECOVERY_FLOOR_DATE ("2026-12-02")
 * that do not yet have a Published article (or active Draft awaiting editorial review)
 * assigned to that `scheduledDate`.
 */
export function findMissedScheduleDates(params: {
  todayWIB: string;
  completedSchedules: Map<string, CompletedScheduleRecord>;
  heldDrafts?: Map<string, HeldDraftScheduleRecord>;
  logs?: AutomationRunLog[];
  lookbackDays?: number;
  includeTodayIfAfter8WIB?: boolean;
  now?: Date;
}): string[] {
  const {
    todayWIB,
    completedSchedules,
    heldDrafts,
    logs = [],
    lookbackDays = DEFAULT_LOOKBACK_DAYS,
    includeTodayIfAfter8WIB = false,
    now = new Date(),
  } = params;

  const lookbackStart = shiftDateWIB(todayWIB, -Math.max(1, lookbackDays));
  const startDate =
    lookbackStart > SCHEDULE_RECOVERY_FLOOR_DATE
      ? lookbackStart
      : SCHEDULE_RECOVERY_FLOOR_DATE;

  const todayCronPassedOrFailed =
    includeTodayIfAfter8WIB &&
    (getCurrentHourWIB(now) >= 8 || hasFailedRunForDate(logs, todayWIB));
  const endOffset = todayCronPassedOrFailed ? 0 : -1;
  const endDate = shiftDateWIB(todayWIB, endOffset);

  if (endDate < startDate) return [];

  const missed: string[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 14) {
    const isCompleted = completedSchedules.has(cursor);
    const isHeldDraft = heldDrafts?.has(cursor) ?? false;
    if (!isCompleted && !isHeldDraft) {
      missed.push(cursor);
    }
    cursor = shiftDateWIB(cursor, 1);
    guard++;
  }

  return missed;
}

async function triggerOptionalDeployHook(
  testHookFn?: () => Promise<boolean>
): Promise<boolean> {
  if (testHookFn) {
    return testHookFn();
  }
  const hookUrl = (process.env.VERCEL_DEPLOY_HOOK_URL || '').trim();
  if (!hookUrl) return false;
  try {
    const parsed = new URL(hookUrl);
    if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('vercel.com')) {
      console.warn('[DailyPublisher] Ignoring VERCEL_DEPLOY_HOOK_URL with non-Vercel host.');
      return false;
    }
    const res = await fetch(parsed.toString(), { method: 'POST' });
    return res.ok;
  } catch (err) {
    console.warn('[DailyPublisher] Deploy hook trigger failed:', err);
    return false;
  }
}

async function publishSingleScheduledArticle(params: {
  scheduledDateWIB: string;
  publishedDateWIB: string;
  mode: 'daily' | 'catch-up' | 'manual' | 'dry-run';
  ignoreDailyLock?: boolean;
  dryRun?: boolean;
  forceKeyword?: string;
  budgetMs: number;
  runtimeCfg: RuntimeExecutionConfig;
  sharedCatalog?: ExistingArticleSummary[];
  sharedUsedKeywords?: string[];
  sharedModelStats?: Record<string, ModelPerformanceStat>;
  skipDeployHook?: boolean;
  _testHooks?: DailyPublisherTestHooks;
}): Promise<DailyPublishResponse> {
  const {
    scheduledDateWIB,
    publishedDateWIB,
    mode,
    ignoreDailyLock,
    dryRun,
    forceKeyword,
    budgetMs,
    runtimeCfg,
    sharedCatalog,
    sharedUsedKeywords,
    sharedModelStats,
    skipDeployHook,
    _testHooks,
  } = params;

  const startedAtMs = Date.now();
  const sleep = _testHooks?.gemini?.sleepFn || defaultSleep;
  let lockAcquired = false;
  let lockOwnerToken: string | undefined;

  try {
    // 1. Acquire schedule lock with runtime-matched TTL & ownership verification
    if (!dryRun) {
      const lock = await checkAndAcquireDailyPublishLock(scheduledDateWIB, {
        ttlSeconds: runtimeCfg.lockTtlSeconds,
      });
      // Never duplicate or bypass an active Draft held for medical/editorial review
      if (lock.pendingEditorialReview) {
        const dur = Date.now() - startedAtMs;
        const log = await appendRunLog({
          mode,
          scheduledDate: scheduledDateWIB,
          publishedDate: publishedDateWIB,
          status: 'skipped_already_published_today',
          slug: lock.existingSlug,
          attempts: 0,
          retryCount: 0,
          primaryModel: PRIMARY_EDITORIAL_MODEL,
          fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
          executionDurationMs: dur,
          message:
            lock.reason ||
            `Artikel untuk jadwal ${scheduledDateWIB} tertahan sebagai Draft untuk review medis/editorial. Duplikasi dicegah.`,
        });
        return {
          ok: true,
          status: 'skipped_already_published_today',
          pendingEditorialReview: true,
          message: log.message,
          dateWIB: publishedDateWIB,
          scheduledDate: scheduledDateWIB,
          publishedDate: publishedDateWIB,
          attempts: 0,
          executionDurationMs: dur,
          log,
        };
      }

      if (!lock.locked && !ignoreDailyLock) {
        const dur = Date.now() - startedAtMs;
        const log = await appendRunLog({
          mode,
          scheduledDate: scheduledDateWIB,
          publishedDate: publishedDateWIB,
          status: 'skipped_already_published_today',
          slug: lock.existingSlug,
          attempts: 0,
          retryCount: 0,
          primaryModel: PRIMARY_EDITORIAL_MODEL,
          fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
          executionDurationMs: dur,
          message:
            lock.reason ||
            `Sudah ada artikel yang terbit untuk jadwal ${scheduledDateWIB} WIB. Publikasi ganda dicegah.`,
        });
        return {
          ok: true,
          status: 'skipped_already_published_today',
          message: log.message,
          dateWIB: publishedDateWIB,
          scheduledDate: scheduledDateWIB,
          publishedDate: publishedDateWIB,
          attempts: 0,
          executionDurationMs: dur,
          log,
        };
      }
      lockAcquired = lock.locked;
      lockOwnerToken = lock.ownerToken;
    }

    // 2. Load schedule-enriched catalog & select non-cannibalizing researched keyword
    const existingCatalog =
      sharedCatalog || (await getScheduleOccupancy()).enrichedCatalog;
    const usedKeywords =
      sharedUsedKeywords || (await getUsedKeywords());
    let modelStats: Record<string, ModelPerformanceStat> =
      _testHooks?.gemini?.modelStats ||
      sharedModelStats ||
      (await getModelPerformanceStats().catch(() => ({})));

    const brief = await selectNextKeywordStrategy(
      existingCatalog,
      usedKeywords,
      forceKeyword
    );

    if (!brief) {
      const dur = Date.now() - startedAtMs;
      const ordered = prioritizeEditorialModels(EDITORIAL_MODEL_CANDIDATES, modelStats).map(
        (c) => c.model
      );
      const log = await appendRunLog({
        mode,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        status: 'skipped_no_unique_keyword',
        attempts: 0,
        retryCount: 0,
        primaryModel: PRIMARY_EDITORIAL_MODEL,
        fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
        prioritizedOrder: ordered,
        executionDurationMs: dur,
        runtimeBudgetMs: budgetMs,
        perModelTimeoutMs: runtimeCfg.defaultPerModelTimeoutMs,
        message:
          'Seluruh keyword pada antrean saat ini sudah tercakup. Tambahkan topik baru ke antrean riset untuk mencegah cannibalization.',
      });
      return {
        ok: true,
        status: 'skipped_no_unique_keyword',
        message: log.message,
        dateWIB: publishedDateWIB,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        attempts: 0,
        executionDurationMs: dur,
        log,
      };
    }

    // 3. Generate + Full Quality Control loop (leaving headroom for QC + Notion persistence)
    let lastError: string | undefined;
    let lastTelemetry: GenerationTelemetry | undefined;
    let qcFeedbackForRetry: string[] | undefined;
    let latestCandidate:
      | {
          article: Awaited<ReturnType<typeof generateArticleWithGemini>>['article'];
          qc: QualityControlResult;
          telemetry: GenerationTelemetry;
        }
      | null = null;

    let qcRounds = 0;
    for (let round = 1; round <= MAX_QC_ATTEMPTS; round++) {
      const elapsed = Date.now() - startedAtMs;
      const remainingBudget = budgetMs - elapsed;
      if (remainingBudget <= 4000) {
        break;
      }

      qcRounds = round;
      try {
        const genRes = await generateArticleWithGemini({
          brief,
          existingArticles: existingCatalog,
          qcRetryFeedback: qcFeedbackForRetry,
          scheduledDate: scheduledDateWIB,
          budgetMs: remainingBudget,
          modelStats,
          _testHooks: _testHooks?.gemini,
        });

        lastTelemetry = genRes.telemetry;
        if (!dryRun && genRes.telemetry.attempts.length > 0) {
          modelStats = await recordModelAttemptStats(genRes.telemetry.attempts).catch(
            () => modelStats
          );
          if (sharedModelStats) {
            Object.assign(sharedModelStats, modelStats);
          }
        }

        const articleWithActualDates = {
          ...genRes.article,
          publishedDate: publishedDateWIB,
          updatedDate: publishedDateWIB,
          scheduledDate: scheduledDateWIB,
        };

        const qc = runArticleQualityControl({
          article: articleWithActualDates,
          references: genRes.references,
          existingCatalog,
        });

        latestCandidate = {
          article: {
            ...articleWithActualDates,
            contentHtml: qc.sanitizedContentHtml,
            wordCount: qc.wordCount,
            qcStatus: qc.passed ? 'passed' : 'draft_review',
            qcNotes: qc.failures.length > 0 ? qc.failures : qc.warnings,
            status: qc.saveAsStatus,
          },
          qc,
          telemetry: genRes.telemetry,
        };

        if (qc.passed) {
          break;
        }

        if (qc.requiresMedicalReview && round === MAX_QC_ATTEMPTS) {
          break;
        }

        qcFeedbackForRetry = qc.failures;
        const afterQcRemaining = budgetMs - (Date.now() - startedAtMs);
        if (round < MAX_QC_ATTEMPTS && afterQcRemaining > 16000) {
          await sleep(300 * round);
        } else {
          break;
        }
      } catch (err: any) {
        lastError = redactSecrets(err?.message || String(err));
        if (err instanceof GeminiEditorialError) {
          lastTelemetry = err.telemetry;
          if (!dryRun && err.telemetry.attempts.length > 0) {
            modelStats = await recordModelAttemptStats(err.telemetry.attempts).catch(
              () => modelStats
            );
            if (sharedModelStats) {
              Object.assign(sharedModelStats, modelStats);
            }
          }
          break;
        }
        const afterErrRemaining = budgetMs - (Date.now() - startedAtMs);
        if (round < MAX_QC_ATTEMPTS && afterErrRemaining > 14000) {
          await sleep(400 * round);
        } else {
          break;
        }
      }
    }

    // 4. Complete generation failure -> NO daily done lock, NO keyword marked used
    if (!latestCandidate) {
      const dur = Date.now() - startedAtMs;
      const lastTried =
        lastTelemetry?.lastAttemptedModel || lastTelemetry?.modelUsed;
      const log = await appendRunLog({
        mode,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        status: 'failed',
        topic: brief.category,
        focusKeyword: brief.focusKeyword,
        keywordSource: brief.researchSource,
        attempts: lastTelemetry?.attemptsOnGeneration ?? qcRounds,
        retryCount: lastTelemetry?.retryCount ?? 0,
        primaryModel: lastTelemetry?.primaryModel || PRIMARY_EDITORIAL_MODEL,
        fallbackModels: lastTelemetry?.fallbackModels || [...FALLBACK_EDITORIAL_MODELS],
        prioritizedOrder: lastTelemetry?.prioritizedOrder,
        modelUsed: lastTelemetry?.modelUsed || lastTried,
        lastAttemptedModel: lastTried,
        fallbackUsed:
          lastTelemetry?.fallbackUsed ??
          Boolean(lastTried && lastTried !== PRIMARY_EDITORIAL_MODEL),
        fallbackReason: lastTelemetry?.fallbackReason || lastError,
        httpStatus: lastTelemetry?.httpStatus,
        executionDurationMs: dur,
        runtimeBudgetMs: lastTelemetry?.runtimeBudgetMs ?? budgetMs,
        perModelTimeoutMs:
          lastTelemetry?.perModelTimeoutMs ?? runtimeCfg.defaultPerModelTimeoutMs,
        modelAttempts: lastTelemetry?.attempts,
        error: lastError || 'Gagal menghasilkan artikel setelah mencoba seluruh model Gemini.',
        message: `Gagal menghasilkan artikel untuk jadwal ${scheduledDateWIB}: ${lastError || 'Unknown error'}`,
      });
      return {
        ok: false,
        status: 'failed',
        message: log.message,
        dateWIB: publishedDateWIB,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        attempts: log.attempts,
        executionDurationMs: dur,
        telemetry: lastTelemetry,
        log,
      };
    }

    const { article, qc, telemetry } = latestCandidate;
    const { sanitizedContentHtml: _omitHtml, ...qcSummary } = qc;

    // 5. Dry Run mode returns complete simulation output without mutating CMS/locks/keywords
    if (dryRun) {
      const dur = Date.now() - startedAtMs;
      return {
        ok: true,
        status: qc.passed ? 'published' : 'saved_as_draft_qc_failed',
        message: qc.passed
          ? `[Dry Run] Artikel (${telemetry.modelUsed}) lolos Quality Control (${qc.wordCount} kata) untuk jadwal ${scheduledDateWIB} dan siap dipublikasikan dengan tanggal aktual ${publishedDateWIB}.`
          : `[Dry Run] Artikel (${telemetry.modelUsed}) tidak lolos Quality Control dan akan disimpan sebagai Draft: ${qc.failures.join('; ')}`,
        dateWIB: publishedDateWIB,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        attempts: telemetry.attemptsOnGeneration,
        executionDurationMs: dur,
        telemetry,
        article: {
          title: article.title,
          slug: article.slug,
          category: article.category,
          publishedDate: article.publishedDate,
          scheduledDate: article.scheduledDate,
          status: qc.saveAsStatus,
          wordCount: qc.wordCount,
          focusKeyword: article.focusKeyword,
        },
        qc: qcSummary,
      };
    }

    // 6. Persist to CMS (with duplicate slug & scheduledDate check)
    const persistFn = _testHooks?.persistFn || persistArticleToCMS;
    const persistRes = await persistFn(
      article,
      qc.saveAsStatus,
      qc.passed ? qc.warnings : qc.failures,
      { existingCatalog }
    );

    if (!persistRes.success) {
      const dur = Date.now() - startedAtMs;
      const log = await appendRunLog({
        mode,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        status: 'failed',
        topic: brief.category,
        focusKeyword: brief.focusKeyword,
        keywordSource: brief.researchSource,
        slug: article.slug,
        wordCount: qc.wordCount,
        attempts: telemetry.attemptsOnGeneration,
        retryCount: telemetry.retryCount,
        primaryModel: telemetry.primaryModel,
        fallbackModels: telemetry.fallbackModels,
        prioritizedOrder: telemetry.prioritizedOrder,
        modelUsed: telemetry.modelUsed,
        lastAttemptedModel: telemetry.lastAttemptedModel,
        fallbackUsed: telemetry.fallbackUsed,
        fallbackReason: telemetry.fallbackReason,
        httpStatus: telemetry.httpStatus,
        executionDurationMs: dur,
        runtimeBudgetMs: telemetry.runtimeBudgetMs,
        perModelTimeoutMs: telemetry.perModelTimeoutMs,
        modelAttempts: telemetry.attempts,
        qcPassed: qc.passed,
        qcFailures: qc.failures,
        qcWarnings: qc.warnings,
        error: persistRes.error,
        message: `Artikel berhasil dibuat (${qc.wordCount} kata) namun gagal disimpan ke CMS: ${persistRes.error}`,
      });
      return {
        ok: false,
        status: 'failed',
        message: log.message,
        dateWIB: publishedDateWIB,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        attempts: telemetry.attemptsOnGeneration,
        executionDurationMs: dur,
        telemetry,
        qc: qcSummary,
        log,
      };
    }

    // 7. Only mark keyword used AFTER article is safely persisted
    await markKeywordUsed(brief.focusKeyword);

    if (sharedCatalog) {
      sharedCatalog.unshift({
        id: persistRes.notionPageId || article.id,
        title: article.title,
        slug: article.slug,
        status: qc.saveAsStatus,
        publishedDate: article.publishedDate,
        scheduledDate: article.scheduledDate,
        focusKeyword: article.focusKeyword,
        tags: article.tags,
        plainExcerpt: article.excerpt,
        source: persistRes.storageTarget === 'notion' ? 'notion' : 'local',
      });
    }
    if (sharedUsedKeywords) {
      sharedUsedKeywords.push(brief.focusKeyword.trim().toLowerCase());
    }

    if (qc.saveAsStatus === 'Published') {
      await markDailyPublishCompleted(scheduledDateWIB, article.slug, {
        publishedDate: article.publishedDate,
        title: article.title,
      });
      await saveLastSuccessfulPublication({
        title: article.title,
        slug: article.slug,
        category: article.category,
        publishedDate: article.publishedDate,
        scheduledDate: article.scheduledDate,
        publishedAtIso: new Date().toISOString(),
        modelUsed: telemetry.modelUsed,
        fallbackUsed: telemetry.fallbackUsed,
        notionPageId: persistRes.notionPageId,
        storageTarget: persistRes.storageTarget,
      });
      contentProvider.clearCache();
      const deployHookTriggered = skipDeployHook
        ? false
        : await triggerOptionalDeployHook(_testHooks?.deployHookFn);
      const dur = Date.now() - startedAtMs;

      const log = await appendRunLog({
        mode,
        scheduledDate: scheduledDateWIB,
        publishedDate: article.publishedDate,
        status: 'published',
        topic: brief.category,
        focusKeyword: brief.focusKeyword,
        keywordSource: brief.researchSource,
        slug: article.slug,
        wordCount: qc.wordCount,
        attempts: telemetry.attemptsOnGeneration,
        retryCount: telemetry.retryCount,
        primaryModel: telemetry.primaryModel,
        fallbackModels: telemetry.fallbackModels,
        prioritizedOrder: telemetry.prioritizedOrder,
        modelUsed: telemetry.modelUsed,
        lastAttemptedModel: telemetry.lastAttemptedModel,
        fallbackUsed: telemetry.fallbackUsed,
        fallbackReason: telemetry.fallbackReason,
        httpStatus: telemetry.httpStatus,
        executionDurationMs: dur,
        runtimeBudgetMs: telemetry.runtimeBudgetMs,
        perModelTimeoutMs: telemetry.perModelTimeoutMs,
        modelAttempts: telemetry.attempts,
        qcPassed: true,
        qcWarnings: qc.warnings,
        notionPageId: persistRes.notionPageId,
        storageTarget: persistRes.storageTarget,
        message: `Berhasil menerbitkan artikel "${article.title}" (${qc.wordCount} kata, model ${telemetry.modelUsed}${telemetry.fallbackUsed ? ' [fallback]' : ''}) ke ${persistRes.storageTarget} (jadwal ${scheduledDateWIB}, terbit ${article.publishedDate}).`,
      });

      return {
        ok: true,
        status: 'published',
        message: log.message,
        dateWIB: publishedDateWIB,
        scheduledDate: scheduledDateWIB,
        publishedDate: article.publishedDate,
        attempts: telemetry.attemptsOnGeneration,
        executionDurationMs: dur,
        telemetry,
        article: {
          title: article.title,
          slug: article.slug,
          category: article.category,
          publishedDate: article.publishedDate,
          scheduledDate: article.scheduledDate,
          status: 'Published',
          wordCount: qc.wordCount,
          focusKeyword: article.focusKeyword,
          notionPageId: persistRes.notionPageId,
          storageTarget: persistRes.storageTarget,
        },
        qc: qcSummary,
        deployHookTriggered,
        log,
      };
    }

    // QC failed -> saved safely as Draft for human medical/editorial review.
    const dur = Date.now() - startedAtMs;
    const log = await appendRunLog({
      mode,
      scheduledDate: scheduledDateWIB,
      publishedDate: article.publishedDate,
      status: 'saved_as_draft_qc_failed',
      topic: brief.category,
      focusKeyword: brief.focusKeyword,
      keywordSource: brief.researchSource,
      slug: article.slug,
      wordCount: qc.wordCount,
      attempts: telemetry.attemptsOnGeneration,
      retryCount: telemetry.retryCount,
      primaryModel: telemetry.primaryModel,
      fallbackModels: telemetry.fallbackModels,
      prioritizedOrder: telemetry.prioritizedOrder,
      modelUsed: telemetry.modelUsed,
      lastAttemptedModel: telemetry.lastAttemptedModel,
      fallbackUsed: telemetry.fallbackUsed,
      fallbackReason: telemetry.fallbackReason,
      httpStatus: telemetry.httpStatus,
      executionDurationMs: dur,
      runtimeBudgetMs: telemetry.runtimeBudgetMs,
      perModelTimeoutMs: telemetry.perModelTimeoutMs,
      modelAttempts: telemetry.attempts,
      qcPassed: false,
      qcFailures: qc.failures,
      qcWarnings: qc.warnings,
      notionPageId: persistRes.notionPageId,
      storageTarget: persistRes.storageTarget,
      message: `Artikel "${article.title}" disimpan sebagai Draft untuk tinjauan karena gagal Quality Control: ${qc.failures.join('; ')}`,
    });

    return {
      ok: true,
      status: 'saved_as_draft_qc_failed',
      pendingEditorialReview: true,
      message: log.message,
      dateWIB: publishedDateWIB,
      scheduledDate: scheduledDateWIB,
      publishedDate: article.publishedDate,
      attempts: telemetry.attemptsOnGeneration,
      executionDurationMs: dur,
      telemetry,
      article: {
        title: article.title,
        slug: article.slug,
        category: article.category,
        publishedDate: article.publishedDate,
        scheduledDate: article.scheduledDate,
        status: 'Draft',
        wordCount: qc.wordCount,
        focusKeyword: article.focusKeyword,
        notionPageId: persistRes.notionPageId,
        storageTarget: persistRes.storageTarget,
      },
      qc: qcSummary,
      log,
    };
  } catch (err: any) {
    const dur = Date.now() - startedAtMs;
    const errMsg = redactSecrets(err?.message || String(err));
    const log = await appendRunLog({
      mode,
      scheduledDate: scheduledDateWIB,
      publishedDate: publishedDateWIB,
      status: 'failed',
      attempts: 1,
      retryCount: 0,
      primaryModel: PRIMARY_EDITORIAL_MODEL,
      fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
      executionDurationMs: dur,
      runtimeBudgetMs: budgetMs,
      perModelTimeoutMs: runtimeCfg.defaultPerModelTimeoutMs,
      error: errMsg,
      message: `Error tak terduga pada pipeline publikasi (${scheduledDateWIB}): ${errMsg}`,
    });
    return {
      ok: false,
      status: 'failed',
      message: log.message,
      dateWIB: publishedDateWIB,
      scheduledDate: scheduledDateWIB,
      publishedDate: publishedDateWIB,
      attempts: 1,
      executionDurationMs: dur,
      log,
    };
  } finally {
    if (lockAcquired) {
      await releaseDailyPublishLock(scheduledDateWIB, lockOwnerToken);
    }
  }
}

/**
 * Recovers up to MAX_CATCHUP_PER_RUN (2) missed schedule dates per execution,
 * keyed strictly by `scheduledDate` (never conflating catch-up `publishedDate` with today's schedule).
 */
export async function runBacklogCatchUp(
  options: CatchUpPublishOptions = {}
): Promise<CatchUpRunSummary> {
  const startedAtMs = Date.now();
  const runtimeCfg = resolveRuntimeExecutionConfig(
    options._testHooks?.maxDurationOverrideSec
  );
  const now = options._testHooks?.nowFn ? options._testHooks.nowFn() : new Date();
  const todayWIB = getTodayDateWIB(now);
  const maxAllowed = Math.max(
    1,
    Math.min(MAX_CATCHUP_PER_RUN, options.maxArticles ?? MAX_CATCHUP_PER_RUN)
  );

  const settings = await getAutomationSettings();
  if (!settings.enabled && !options.ignoreToggle) {
    return {
      ok: true,
      attemptedDates: [],
      skippedDates: [],
      recoveredCount: 0,
      failedCount: 0,
      results: [],
      message: 'Publikasi otomatis sedang dinonaktifkan melalui pengaturan.',
      executionDurationMs: Date.now() - startedAtMs,
    };
  }

  const [occupancy, usedKeywords, logs, initialModelStats] = await Promise.all([
    getScheduleOccupancy(),
    getUsedKeywords(),
    getRunLogs(50).catch(() => []),
    getModelPerformanceStats().catch(() => ({})),
  ]);

  const skippedDates: CatchUpSkippedDate[] = [];
  let targetDates: string[] = [];

  if (Array.isArray(options.dates) && options.dates.length > 0) {
    const requested = Array.from(
      new Set(
        options.dates
          .map((d) => String(d).trim())
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      )
    ).sort();

    for (const d of requested) {
      if (occupancy.completed.has(d)) {
        const rec = occupancy.completed.get(d)!;
        skippedDates.push({
          date: d,
          reason: `Jadwal ${d} sudah memiliki artikel Published ("${rec.title || rec.slug}").`,
        });
        continue;
      }

      if (occupancy.heldDrafts.has(d)) {
        const draftRec = occupancy.heldDrafts.get(d)!;
        skippedDates.push({
          date: d,
          pendingEditorialReview: true,
          reason: draftRec.reason,
        });
        continue;
      }

      if (!hasScheduleCronPassedOrFailed({ targetDate: d, todayWIB, now, logs })) {
        skippedDates.push({
          date: d,
          reason: `Jadwal publikasi untuk tanggal ${d} belum melewati waktu cron (08.00 WIB).`,
        });
        continue;
      }

      targetDates.push(d);
    }

    targetDates = targetDates.slice(0, maxAllowed);
  } else {
    targetDates = findMissedScheduleDates({
      todayWIB,
      completedSchedules: occupancy.completed,
      heldDrafts: occupancy.heldDrafts,
      logs,
      includeTodayIfAfter8WIB: true,
      now,
    }).slice(0, maxAllowed);
  }

  if (targetDates.length === 0) {
    const skipMsg =
      skippedDates.length > 0
        ? skippedDates.map((s) => `${s.date}: ${s.reason}`).join(' | ')
        : 'Tidak ada jadwal publikasi terlewat yang perlu dipulihkan.';
    return {
      ok: true,
      attemptedDates: [],
      skippedDates,
      recoveredCount: 0,
      failedCount: 0,
      results: [],
      message: skipMsg,
      executionDurationMs: Date.now() - startedAtMs,
    };
  }

  const mutableCatalog = [...occupancy.enrichedCatalog];
  const mutableUsedKeywords = [...usedKeywords];
  const mutableModelStats = { ...initialModelStats };
  const results: DailyPublishResponse[] = [];
  let recoveredCount = 0;
  let failedCount = 0;

  for (let i = 0; i < targetDates.length; i++) {
    // Remaining generation budget always excludes `postGenerationReserveMs`
    const remainingGenerationBudget =
      runtimeCfg.generationExecutionBudgetMs - (Date.now() - startedAtMs);
    if (remainingGenerationBudget < 10_000) {
      break;
    }

    const remainingArticles = targetDates.length - i;
    const perArticleBudget = Math.max(
      10_000,
      Math.floor(remainingGenerationBudget / remainingArticles)
    );
    const scheduleDate = targetDates[i];
    const forcedKw =
      Array.isArray(options.forceKeywords) && options.forceKeywords[i]
        ? options.forceKeywords[i]
        : undefined;

    const res = await publishSingleScheduledArticle({
      scheduledDateWIB: scheduleDate,
      publishedDateWIB: todayWIB,
      mode: options.dryRun ? 'dry-run' : 'catch-up',
      ignoreDailyLock: options.ignoreDailyLock,
      dryRun: options.dryRun,
      forceKeyword: forcedKw,
      budgetMs: perArticleBudget,
      runtimeCfg,
      sharedCatalog: mutableCatalog,
      sharedUsedKeywords: mutableUsedKeywords,
      sharedModelStats: mutableModelStats,
      skipDeployHook: true,
      _testHooks: options._testHooks,
    });

    results.push(res);
    if (res.status === 'published') {
      recoveredCount++;
    } else if (!res.ok || res.status === 'failed') {
      failedCount++;
    }
  }

  if (recoveredCount > 0 && !options.dryRun) {
    contentProvider.clearCache();
    await triggerOptionalDeployHook(options._testHooks?.deployHookFn);
  }

  return {
    ok: failedCount === 0,
    attemptedDates: targetDates,
    ...(skippedDates.length > 0 ? { skippedDates } : {}),
    recoveredCount,
    failedCount,
    results,
    message:
      recoveredCount > 0
        ? `Berhasil memulihkan ${recoveredCount} artikel susulan untuk jadwal ${targetDates.join(', ')} dengan tanggal terbit aktual ${todayWIB}.`
        : failedCount > 0
        ? `Pemulihan jadwal (${targetDates.join(', ')}) belum berhasil (${failedCount} gagal).`
        : `Eksekusi jadwal ${targetDates.join(', ')} selesai tanpa artikel baru (status: ${results.map((r) => r.status).join(', ')}).`,
    executionDurationMs: Date.now() - startedAtMs,
  };
}

function extractReferencesFromHtml(html: string, fallbackText = ''): ArticleReference[] {
  const refs: ArticleReference[] = [];
  const seen = new Set<string>();
  const refSectionMatch = html.match(
    /<section\b[^>]*class=["'][^"']*article-references[^"']*["'][^>]*>([\s\S]*?)<\/section>/i
  );
  const scope = refSectionMatch ? refSectionMatch[1] : html;
  const anchorRe = /<a\b[^>]*href=["'](https:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRe.exec(scope)) !== null) {
    const url = match[1].trim();
    if (seen.has(url)) continue;
    seen.add(url);
    const title = match[2].replace(/<[^>]+>/g, '').trim() || 'Referensi Kesehatan Resmi';
    let org = 'Sumber Resmi';
    try {
      org = new URL(url).hostname.replace(/^www\./i, '');
    } catch {
      // ignore
    }
    refs.push({ title, organization: org, url });
  }
  void fallbackText;
  return refs;
}

function findPublishSlotOrSlugConflict(params: {
  catalog: ExistingArticleSummary[];
  excludePageId: string;
  slug: string;
  scheduledDateWIB: string;
  ignoreDailyLock?: boolean;
}): { kind: 'slug' | 'schedule'; reason: string } | null {
  const normSlug = (params.slug || '').trim().toLowerCase();
  for (const item of params.catalog) {
    if (item.id === params.excludePageId) continue;
    if (!isSummaryPubliclyPublished(item)) continue;
    if (normSlug && (item.slug || '').trim().toLowerCase() === normSlug) {
      return {
        kind: 'slug',
        reason: `Slug "/artikel/${params.slug}" sudah dipakai oleh artikel terbit "${item.title}".`,
      };
    }
    if (!params.ignoreDailyLock) {
      const itemSched = toDateOnlyWIB(item.scheduledDate || item.publishedDate || '');
      if (itemSched && itemSched === params.scheduledDateWIB) {
        return {
          kind: 'schedule',
          reason: `Slot tanggal edisi ${params.scheduledDateWIB} sudah diisi oleh artikel terbit "${item.title}".`,
        };
      }
    }
  }
  return null;
}

async function evaluateReadyToPublishManuscript(params: {
  manuscript: NotionManuscript;
  existingCatalog: ExistingArticleSummary[];
  scheduledDateWIB: string;
  publishedDateWIB: string;
  dryRun?: boolean;
  _testHooks?: DailyPublisherTestHooks;
}): Promise<EditorialProcessingResult> {
  const { manuscript, existingCatalog, scheduledDateWIB, publishedDateWIB, dryRun = false, _testHooks } = params;
  const baseSlug = manuscript.slug || manuscript.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const linkCatalog = buildVerifiedLinkCatalog(existingCatalog, baseSlug);
  const targetAgeMonths = detectPrimaryTargetAgeMonths(`${manuscript.title} ${manuscript.bodyPlain}`);
  const sanitizedHtml = sanitizeEditorialHtml(
    manuscript.bodyHtml || `<p>${manuscript.bodyPlain}</p>`
  );
  const linkValidation = validateAndSanitizeInternalLinks({
    html: sanitizedHtml,
    catalog: linkCatalog,
    currentSlug: baseSlug,
    targetAgeMonths,
    maxTotalLinks: 5,
    maxCommercialLinks: 2,
  });

  const coverResolution = await validateCoverImageSafely({
    rawUrl: manuscript.coverImageRaw,
    isExpiringNotionUrl: manuscript.coverImageIsExpiringNotionUrl,
    suggestedAltText: manuscript.coverImageAlt,
    title: manuscript.title,
    category: manuscript.category,
    slug: baseSlug,
    skipLiveFetch: Boolean(dryRun || _testHooks?.editorialHooks?.skipLiveNetworkChecks),
    _testHooks: _testHooks?.editorialHooks,
  });

  const extractedRefs = extractReferencesFromHtml(linkValidation.sanitizedHtml, manuscript.bodyPlain);
  const referenceVerification = await verifyExternalReferencesSafely({
    references: extractedRefs,
    manuscriptText: `${manuscript.title} ${manuscript.bodyPlain}`,
    skipLiveFetch: Boolean(dryRun || _testHooks?.editorialHooks?.skipLiveNetworkChecks),
    _testHooks: _testHooks?.editorialHooks?.referenceVerifier,
  });

  const seoTitle = manuscript.seoTitle || `${manuscript.title} — SobatBunda`;
  const seoDesc =
    manuscript.seoDescription ||
    manuscript.excerpt ||
    manuscript.bodyPlain.slice(0, 155);

  const candidateArticle: Article = {
    id: manuscript.pageId,
    title: manuscript.title,
    slug: baseSlug,
    excerpt: manuscript.excerpt || seoDesc,
    coverImage: coverResolution.url,
    coverImageAlt: coverResolution.altText,
    category: (manuscript.category || 'Tips Bunda') as ArticleCategory,
    author: manuscript.author,
    publishedDate: publishedDateWIB,
    updatedDate: publishedDateWIB,
    scheduledDate: scheduledDateWIB,
    status: 'Draft',
    featured: true,
    seoTitle: seoTitle.slice(0, 72),
    seoDescription: seoDesc.slice(0, 165),
    focusKeyword: manuscript.focusKeyword || manuscript.title.toLowerCase(),
    tags: manuscript.tags.length > 0 ? manuscript.tags : [manuscript.category || 'Tips Bunda'],
    contentHtml: linkValidation.sanitizedHtml,
    relatedProductSlugs: detectMentionedProductSlugs(`${manuscript.title} ${linkValidation.sanitizedHtml}`),
    references: extractedRefs,
    source: 'notion',
  };

  // Explicit human status `Ready to Publish` represents manual editorial sign-off
  const qcOutput = evaluateHybridEditorialSafetyAndQC({
    article: candidateArticle,
    references: extractedRefs,
    existingCatalog,
    excludePageId: manuscript.pageId,
    linkValidation,
    referenceVerification,
    hasFutureTargetDate: Boolean(manuscript.targetPublishDate && manuscript.targetPublishDate > publishedDateWIB),
    allowAutoPublish: true,
  });

  const contentSource: ContentSource =
    manuscript.contentSource === 'Human + AI Edited' ? 'Human + AI Edited' : 'Human Written';

  let outcome: EditorialProcessingResult['outcome'] = 'published';
  if (qcOutput.targetEditorialStatus === 'Medical Hold') outcome = 'medical_hold';
  else if (qcOutput.targetEditorialStatus === 'QC Failed / Revision Needed') outcome = 'qc_failed_revision_needed';
  else if (qcOutput.targetEditorialStatus === 'Pending Editorial Review') outcome = 'pending_editorial_review';
  else if (qcOutput.targetEditorialStatus === 'Ready to Publish') outcome = 'ready_to_publish';

  const legacyStatus: 'Published' | 'Draft' = outcome === 'published' ? 'Published' : 'Draft';

  return {
    outcome,
    targetEditorialStatus: qcOutput.targetEditorialStatus,
    legacyStatus,
    contentSource,
    qcStatus: qcOutput.qcStatus,
    medicalRiskLevel: qcOutput.medicalRisk.level,
    geminiCalled: false,
    aiEditSummary: manuscript.aiEditSummary || 'Pemeriksaan prasyarat publikasi Ready to Publish selesai.',
    reviewNotes: qcOutput.reviewNotes,
    article: {
      ...candidateArticle,
      status: legacyStatus,
      wordCount: qcOutput.qc.wordCount,
      scheduledDate: legacyStatus === 'Published' ? scheduledDateWIB : undefined,
      qcStatus: legacyStatus === 'Published' ? 'passed' : 'draft_review',
      qcNotes: qcOutput.reviewNotes,
    },
    references: extractedRefs,
    replacementBlocks: [],
    coverResolution,
    linkValidation,
    referenceVerification,
    qcOutput,
  };
}

function mapOutcomeToRunStatus(
  outcome: EditorialProcessingResult['outcome']
): AutomationRunLog['status'] {
  if (outcome === 'published' || outcome === 'ready_to_publish') return 'published';
  if (outcome === 'medical_hold') return 'medical_hold';
  if (outcome === 'pending_editorial_review') return 'pending_editorial_review';
  return 'qc_failed_revision_needed';
}

async function processSingleReadyToPublishCandidate(params: {
  manuscript: NotionManuscript;
  todayWIB: string;
  mode: 'daily' | 'editorial' | 'editorial-dry-run';
  dryRun?: boolean;
  ignoreDailyLock?: boolean;
  runtimeCfg: RuntimeExecutionConfig;
  mutableCatalog: ExistingArticleSummary[];
  _testHooks?: DailyPublisherTestHooks;
}): Promise<{ filledTodaySlot: boolean; response: DailyPublishResponse }> {
  const {
    manuscript,
    todayWIB,
    mode,
    dryRun = false,
    ignoreDailyLock = false,
    runtimeCfg,
    mutableCatalog,
    _testHooks,
  } = params;
  const startedAtMs = Date.now();
  let pageLockOwner: string | undefined;
  let dailyLockOwner: string | undefined;

  try {
    if (!dryRun) {
      const pageLock = await acquireManuscriptProcessingLock(manuscript.pageId, {
        ttlSeconds: runtimeCfg.lockTtlSeconds,
        _testHooks: _testHooks?.manuscriptHooks,
      });
      if (!pageLock.locked) {
        return {
          filledTodaySlot: false,
          response: {
            ok: true,
            status: 'skipped_already_published_today',
            message: pageLock.reason || `Naskah ${manuscript.title} sedang dikunci worker lain.`,
            dateWIB: todayWIB,
            attempts: 0,
            executionDurationMs: Date.now() - startedAtMs,
          },
        };
      }
      pageLockOwner = pageLock.ownerToken;
    }

    const evalRes = await evaluateReadyToPublishManuscript({
      manuscript,
      existingCatalog: mutableCatalog,
      scheduledDateWIB: todayWIB,
      publishedDateWIB: todayWIB,
      dryRun,
      _testHooks,
    });

    if (dryRun) {
      const { sanitizedContentHtml: _omit, ...qcSummary } = evalRes.qcOutput.qc;
      return {
        filledTodaySlot: evalRes.outcome === 'published',
        response: {
          ok: true,
          status: mapOutcomeToRunStatus(evalRes.outcome),
          message: `[Dry Run] Evaluasi Ready to Publish "${evalRes.article.title}": ${evalRes.targetEditorialStatus}.`,
          dateWIB: todayWIB,
          scheduledDate: evalRes.outcome === 'published' ? todayWIB : undefined,
          publishedDate: evalRes.outcome === 'published' ? todayWIB : undefined,
          pendingEditorialReview: evalRes.outcome !== 'published',
          contentSource: evalRes.contentSource,
          editorialAction: 'publish_ready_manuscript',
          editorialStatus: evalRes.targetEditorialStatus,
          medicalRiskLevel: evalRes.medicalRiskLevel,
          aiEditSummary: evalRes.aiEditSummary,
          reviewNotes: evalRes.reviewNotes,
          attempts: 0,
          executionDurationMs: Date.now() - startedAtMs,
          article: {
            title: evalRes.article.title,
            slug: evalRes.article.slug,
            category: evalRes.article.category,
            publishedDate: evalRes.article.publishedDate,
            scheduledDate: evalRes.article.scheduledDate,
            status: evalRes.legacyStatus,
            wordCount: evalRes.qcOutput.qc.wordCount,
            focusKeyword: evalRes.article.focusKeyword,
            notionPageId: manuscript.pageId,
            storageTarget: 'notion',
            author: evalRes.article.author,
            contentSource: evalRes.contentSource,
            editorialStatus: evalRes.targetEditorialStatus,
          },
          qc: qcSummary,
        },
      };
    }

    // If evaluation flagged Medical Hold / QC Failed / Pending Review, demote safely from Ready to Publish
    if (evalRes.outcome !== 'published') {
      await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: evalRes.targetEditorialStatus,
        legacyStatus: 'Draft',
        contentSource: evalRes.contentSource,
        qcStatus: evalRes.qcStatus,
        qcNotes: evalRes.reviewNotes,
        medicalRiskLevel: evalRes.medicalRiskLevel,
        reviewNotes: evalRes.reviewNotes,
        coverImageUrl: evalRes.coverResolution.url,
        coverImageAlt: evalRes.coverResolution.altText,
        author: evalRes.article.author,
        _testHooks: _testHooks?.manuscriptHooks,
      });

      const log = await appendRunLog({
        mode,
        status: mapOutcomeToRunStatus(evalRes.outcome),
        contentSource: evalRes.contentSource,
        editorialAction: 'publish_ready_manuscript',
        manuscriptPageId: manuscript.pageId,
        editorialStatus: evalRes.targetEditorialStatus,
        medicalRiskLevel: evalRes.medicalRiskLevel,
        slug: evalRes.article.slug,
        wordCount: evalRes.qcOutput.qc.wordCount,
        attempts: 0,
        qcPassed: false,
        qcFailures: evalRes.reviewNotes,
        notionPageId: manuscript.pageId,
        storageTarget: 'notion',
        message: `Naskah "${evalRes.article.title}" ditahan ke status ${evalRes.targetEditorialStatus}: ${evalRes.reviewNotes.join('; ')}`,
      });

      const { sanitizedContentHtml: _omit, ...qcSummary } = evalRes.qcOutput.qc;
      return {
        filledTodaySlot: false,
        response: {
          ok: true,
          status: log.status,
          pendingEditorialReview: true,
          message: log.message,
          dateWIB: todayWIB,
          contentSource: evalRes.contentSource,
          editorialAction: 'publish_ready_manuscript',
          editorialStatus: evalRes.targetEditorialStatus,
          medicalRiskLevel: evalRes.medicalRiskLevel,
          reviewNotes: evalRes.reviewNotes,
          attempts: 0,
          executionDurationMs: Date.now() - startedAtMs,
          qc: qcSummary,
          log,
        },
      };
    }

    // Enforce catalog-level duplicate slug & scheduledDate collision guard before acquiring lock / publishing
    const p1Conflict = findPublishSlotOrSlugConflict({
      catalog: mutableCatalog,
      excludePageId: manuscript.pageId,
      slug: evalRes.article.slug,
      scheduledDateWIB: todayWIB,
      ignoreDailyLock,
    });
    if (p1Conflict?.kind === 'slug') {
      await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: 'QC Failed / Revision Needed',
        legacyStatus: 'Draft',
        contentSource: evalRes.contentSource,
        qcStatus: 'Failed',
        reviewNotes: [p1Conflict.reason],
        _testHooks: _testHooks?.manuscriptHooks,
      });
      return {
        filledTodaySlot: false,
        response: {
          ok: true,
          status: 'qc_failed_revision_needed',
          pendingEditorialReview: true,
          message: p1Conflict.reason,
          dateWIB: todayWIB,
          editorialAction: 'publish_ready_manuscript',
          editorialStatus: 'QC Failed / Revision Needed',
          reviewNotes: [p1Conflict.reason],
          attempts: 0,
          executionDurationMs: Date.now() - startedAtMs,
        },
      };
    }
    if (p1Conflict?.kind === 'schedule') {
      return {
        filledTodaySlot: false,
        response: {
          ok: true,
          status: 'skipped_already_published_today',
          message: p1Conflict.reason,
          dateWIB: todayWIB,
          scheduledDate: todayWIB,
          attempts: 0,
          executionDurationMs: Date.now() - startedAtMs,
        },
      };
    }

    // Acquire daily schedule lock before publishing today
    if (!ignoreDailyLock) {
      const dailyLock = await checkAndAcquireDailyPublishLock(todayWIB, {
        ttlSeconds: runtimeCfg.lockTtlSeconds,
      });
      if (!dailyLock.locked) {
        return {
          filledTodaySlot: false,
          response: {
            ok: true,
            status: 'skipped_already_published_today',
            message: dailyLock.reason || `Slot publikasi ${todayWIB} sudah terisi.`,
            dateWIB: todayWIB,
            scheduledDate: todayWIB,
            attempts: 0,
            executionDurationMs: Date.now() - startedAtMs,
          },
        };
      }
      dailyLockOwner = dailyLock.ownerToken;
    }

    const snap = await preserveOriginalManuscript(manuscript, {
      dryRun: false,
      _testHooks: _testHooks?.manuscriptHooks,
    });
    if (!snap.checksumVerified) {
      throw new Error('Verifikasi checksum arsip naskah asli gagal sebelum menerbitkan Ready to Publish.');
    }

    const upd = await updateNotionManuscriptPage({
      manuscript,
      editorialStatus: 'Published',
      legacyStatus: 'Published',
      contentSource: evalRes.contentSource,
      slug: evalRes.article.slug,
      seoTitle: evalRes.article.seoTitle,
      seoDescription: evalRes.article.seoDescription,
      focusKeyword: evalRes.article.focusKeyword,
      coverImageUrl: evalRes.coverResolution.url,
      coverImageAlt: evalRes.coverResolution.altText,
      author: evalRes.article.author,
      publishedDate: todayWIB,
      scheduledDate: todayWIB,
      qcStatus: 'Passed',
      qcNotes: evalRes.reviewNotes,
      medicalRiskLevel: evalRes.medicalRiskLevel,
      reviewNotes: evalRes.reviewNotes,
      expectedLastEditedTime: manuscript.lastEditedTime,
      preserveSnapshot: snap.snapshot,
      _testHooks: _testHooks?.manuscriptHooks,
    });

    if (!upd.ok) {
      throw new Error(upd.error || 'Gagal memperbarui halaman Notion untuk Ready to Publish.');
    }

    await markDailyPublishCompleted(todayWIB, evalRes.article.slug, {
      publishedDate: todayWIB,
      title: evalRes.article.title,
    });
    await saveLastSuccessfulPublication({
      title: evalRes.article.title,
      slug: evalRes.article.slug,
      category: evalRes.article.category,
      publishedDate: todayWIB,
      scheduledDate: todayWIB,
      publishedAtIso: new Date().toISOString(),
      contentSource: evalRes.contentSource,
      notionPageId: manuscript.pageId,
      storageTarget: 'notion',
    });
    mutableCatalog.unshift({
      id: manuscript.pageId,
      title: evalRes.article.title,
      slug: evalRes.article.slug,
      status: 'Published',
      editorialStatus: 'Published',
      contentSource: evalRes.contentSource,
      author: evalRes.article.author,
      publishedDate: todayWIB,
      scheduledDate: todayWIB,
      focusKeyword: evalRes.article.focusKeyword,
      tags: evalRes.article.tags,
      plainExcerpt: evalRes.article.excerpt,
      source: 'notion',
    });
    contentProvider.clearCache();
    const deployHookTriggered = await triggerOptionalDeployHook(_testHooks?.deployHookFn);

    const log = await appendRunLog({
      mode,
      scheduledDate: todayWIB,
      publishedDate: todayWIB,
      status: 'published',
      contentSource: evalRes.contentSource,
      editorialAction: 'publish_ready_manuscript',
      manuscriptPageId: manuscript.pageId,
      editorialStatus: 'Published',
      medicalRiskLevel: evalRes.medicalRiskLevel,
      slug: evalRes.article.slug,
      wordCount: evalRes.qcOutput.qc.wordCount,
      attempts: 0,
      executionDurationMs: Date.now() - startedAtMs,
      qcPassed: true,
      qcWarnings: evalRes.qcOutput.qc.warnings,
      notionPageId: manuscript.pageId,
      storageTarget: 'notion',
      message: `Berhasil menerbitkan naskah tim "${evalRes.article.title}" (penulis: ${evalRes.article.author}, sumber: ${evalRes.contentSource}) untuk edisi ${todayWIB}.`,
    });

    const { sanitizedContentHtml: _omit, ...qcSummary } = evalRes.qcOutput.qc;
    return {
      filledTodaySlot: true,
      response: {
        ok: true,
        status: 'published',
        message: log.message,
        dateWIB: todayWIB,
        scheduledDate: todayWIB,
        publishedDate: todayWIB,
        contentSource: evalRes.contentSource,
        editorialAction: 'publish_ready_manuscript',
        editorialStatus: 'Published',
        medicalRiskLevel: evalRes.medicalRiskLevel,
        reviewNotes: evalRes.reviewNotes,
        aiFallbackSkippedReason:
          'Slot edisi harian telah diisi oleh naskah tim berstatus Ready to Publish.',
        attempts: 0,
        executionDurationMs: Date.now() - startedAtMs,
        article: {
          title: evalRes.article.title,
          slug: evalRes.article.slug,
          category: evalRes.article.category,
          publishedDate: todayWIB,
          scheduledDate: todayWIB,
          status: 'Published',
          wordCount: evalRes.qcOutput.qc.wordCount,
          focusKeyword: evalRes.article.focusKeyword,
          notionPageId: manuscript.pageId,
          storageTarget: 'notion',
          author: evalRes.article.author,
          contentSource: evalRes.contentSource,
          editorialStatus: 'Published',
        },
        qc: qcSummary,
        deployHookTriggered,
        log,
      },
    };
  } finally {
    if (dailyLockOwner) await releaseDailyPublishLock(todayWIB, dailyLockOwner);
    if (pageLockOwner) {
      await releaseManuscriptProcessingLock(manuscript.pageId, pageLockOwner, {
        _testHooks: _testHooks?.manuscriptHooks,
      });
    }
  }
}

async function processSingleReadyForAIEditCandidate(params: {
  manuscript: NotionManuscript;
  todayWIB: string;
  mode: 'daily' | 'editorial' | 'editorial-dry-run';
  dryRun?: boolean;
  ignoreDailyLock?: boolean;
  budgetMs: number;
  runtimeCfg: RuntimeExecutionConfig;
  mutableCatalog: ExistingArticleSummary[];
  mutableModelStats: Record<string, ModelPerformanceStat>;
  _testHooks?: DailyPublisherTestHooks;
}): Promise<{ filledTodaySlot: boolean; response: DailyPublishResponse }> {
  const {
    manuscript,
    todayWIB,
    mode,
    dryRun = false,
    ignoreDailyLock = false,
    budgetMs,
    runtimeCfg,
    mutableCatalog,
    mutableModelStats,
    _testHooks,
  } = params;

  const startedAtMs = Date.now();
  let pageLockOwner: string | undefined;
  let dailyLockOwner: string | undefined;
  let markedEditingInProgress = false;

  try {
    if (!dryRun) {
      const pageLock = await acquireManuscriptProcessingLock(manuscript.pageId, {
        ttlSeconds: runtimeCfg.lockTtlSeconds,
        _testHooks: _testHooks?.manuscriptHooks,
      });
      if (!pageLock.locked) {
        return {
          filledTodaySlot: false,
          response: {
            ok: true,
            status: 'skipped_already_published_today',
            message: pageLock.reason || `Naskah "${manuscript.title}" sedang dikunci worker lain.`,
            dateWIB: todayWIB,
            attempts: 0,
            executionDurationMs: Date.now() - startedAtMs,
          },
        };
      }
      pageLockOwner = pageLock.ownerToken;
    }

    // 1. Always preserve immutable original manuscript BEFORE touching Notion page
    const snapshotResult = await preserveOriginalManuscript(manuscript, {
      dryRun,
      _testHooks: _testHooks?.manuscriptHooks,
    });
    if (!dryRun && !snapshotResult.checksumVerified) {
      throw new Error('Verifikasi checksum backup naskah asli gagal sebelum penyuntingan AI.');
    }

    let expectedLastEditedTime = manuscript.lastEditedTime;

    // Mark Editing in Progress cleanly before calling Gemini
    if (!dryRun) {
      const editingUpd = await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: 'Editing in Progress',
        contentSource: 'Human Written',
        expectedLastEditedTime,
        preserveSnapshot: snapshotResult.snapshot,
        _testHooks: _testHooks?.manuscriptHooks,
      });
      if (!editingUpd.ok) {
        throw new Error(
          editingUpd.error || 'Gagal mengunci status Editing in Progress di Notion.'
        );
      }
      if (editingUpd.updatedLastEditedTime) {
        expectedLastEditedTime = editingUpd.updatedLastEditedTime;
      }
      markedEditingInProgress = true;
    }

    const canAutoPublishHuman =
      _testHooks?.editorialHooks?.allowAutoPublishOverride ?? isHybridAutoPublishEnabled();

    // 2. Run Autonomous Hybrid AI Editorial Engine + Bounded Self-Correction + Safety & QC
    const editRes = await processHumanManuscriptWithAI({
      manuscript,
      existingCatalog: mutableCatalog,
      scheduledDateWIB: todayWIB,
      publishedDateWIB: todayWIB,
      budgetMs,
      modelStats: mutableModelStats,
      dryRun,
      allowAutoPublish: canAutoPublishHuman,
      _testHooks: {
        ..._testHooks?.editorialHooks,
        ...(_testHooks?.gemini ? { gemini: _testHooks.gemini } : {}),
      },
    });

    if (!dryRun && editRes.telemetry?.attempts?.length) {
      const updatedStats = await recordModelAttemptStats(editRes.telemetry.attempts).catch(
        () => mutableModelStats
      );
      Object.assign(mutableModelStats, updatedStats);
    }

    const { sanitizedContentHtml: _omitHtml, ...qcSummary } = editRes.qcOutput.qc;

    if (dryRun) {
      return {
        filledTodaySlot: editRes.outcome === 'published',
        response: {
          ok: true,
          status: mapOutcomeToRunStatus(editRes.outcome),
          message: `[Dry Run] Penyuntingan naskah "${editRes.article.title}" menghasilkan status ${editRes.targetEditorialStatus} (Risiko: ${editRes.medicalRiskLevel}).`,
          dateWIB: todayWIB,
          scheduledDate: editRes.outcome === 'published' ? todayWIB : undefined,
          publishedDate: editRes.outcome === 'published' ? todayWIB : undefined,
          pendingEditorialReview: editRes.outcome !== 'published',
          contentSource: editRes.contentSource,
          editorialAction: 'process_ready_for_ai_edit',
          editorialStatus: editRes.targetEditorialStatus,
          medicalRiskLevel: editRes.medicalRiskLevel,
          aiEditSummary: editRes.aiEditSummary,
          selfCorrectionAttempts: editRes.selfCorrectionAttempts,
          repairedIssues: editRes.repairedIssues,
          cannibalizationResolved: Boolean(
            editRes.cannibalizationAnalysis?.hasConflict && editRes.outcome === 'published'
          ),
          reviewNotes: editRes.reviewNotes,
          attempts: editRes.telemetry?.attemptsOnGeneration ?? 0,
          executionDurationMs: Date.now() - startedAtMs,
          telemetry: editRes.telemetry,
          article: {
            title: editRes.article.title,
            slug: editRes.article.slug,
            category: editRes.article.category,
            publishedDate: editRes.article.publishedDate,
            scheduledDate: editRes.article.scheduledDate,
            status: editRes.legacyStatus,
            wordCount: editRes.qcOutput.qc.wordCount,
            focusKeyword: editRes.article.focusKeyword,
            notionPageId: manuscript.pageId,
            storageTarget: 'notion',
            author: editRes.article.author,
            contentSource: editRes.contentSource,
            editorialStatus: editRes.targetEditorialStatus,
          },
          qc: qcSummary,
        },
      };
    }

    // 3. Determine whether today's slot is actually available if outcome is auto-publish
    let finalEditorialStatus = editRes.targetEditorialStatus;
    let finalLegacyStatus = editRes.legacyStatus;
    let finalOutcome = editRes.outcome;
    let assignTodaySchedule = false;

    if (finalOutcome === 'published') {
      const p2Conflict = findPublishSlotOrSlugConflict({
        catalog: mutableCatalog,
        excludePageId: manuscript.pageId,
        slug: editRes.article.slug,
        scheduledDateWIB: todayWIB,
        ignoreDailyLock,
      });

      if (p2Conflict?.kind === 'slug') {
        finalEditorialStatus = 'QC Failed / Revision Needed';
        finalLegacyStatus = 'Draft';
        finalOutcome = 'qc_failed_revision_needed';
        editRes.reviewNotes.push(p2Conflict.reason);
      } else if (p2Conflict?.kind === 'schedule') {
        finalEditorialStatus = canAutoPublishHuman
          ? 'Ready to Publish'
          : 'Pending Editorial Review';
        finalLegacyStatus = 'Draft';
        finalOutcome = canAutoPublishHuman ? 'ready_to_publish' : 'pending_editorial_review';
      } else if (!ignoreDailyLock) {
        const dailyLock = await checkAndAcquireDailyPublishLock(todayWIB, {
          ttlSeconds: runtimeCfg.lockTtlSeconds,
        });
        if (!dailyLock.locked) {
          finalEditorialStatus = canAutoPublishHuman
            ? 'Ready to Publish'
            : 'Pending Editorial Review';
          finalLegacyStatus = 'Draft';
          finalOutcome = canAutoPublishHuman ? 'ready_to_publish' : 'pending_editorial_review';
        } else {
          dailyLockOwner = dailyLock.ownerToken;
          assignTodaySchedule = true;
        }
      } else {
        assignTodaySchedule = true;
      }
    }

    const upd = await updateNotionManuscriptPage({
      manuscript,
      editorialStatus: finalEditorialStatus,
      legacyStatus: finalLegacyStatus,
      contentSource: editRes.contentSource,
      title: editRes.article.title,
      slug: editRes.article.slug,
      category: editRes.article.category,
      tags: editRes.article.tags,
      excerpt: editRes.article.excerpt,
      seoTitle: editRes.article.seoTitle,
      seoDescription: editRes.article.seoDescription,
      focusKeyword: editRes.article.focusKeyword,
      coverImageUrl: editRes.coverResolution.url,
      coverImageAlt: editRes.coverResolution.altText,
      author: editRes.article.author,
      publishedDate: assignTodaySchedule ? todayWIB : undefined,
      scheduledDate: assignTodaySchedule ? todayWIB : undefined,
      qcStatus: finalOutcome === 'qc_failed_revision_needed' ? 'Failed' : editRes.qcStatus,
      qcNotes: editRes.reviewNotes,
      medicalRiskLevel: editRes.medicalRiskLevel,
      reviewNotes: editRes.reviewNotes,
      aiEditSummary: editRes.aiEditSummary,
      expectedLastEditedTime,
      preserveSnapshot: snapshotResult.snapshot,
      replacementBlocks:
        editRes.replacementBlocks.length > 0 ? editRes.replacementBlocks : undefined,
      _testHooks: _testHooks?.manuscriptHooks,
    });

    if (!upd.ok) {
      if (upd.partialDeleteFailure) {
        // Hold manuscript cleanly for human cleanup rather than overwriting partial blocks or publishing duplicates
        markedEditingInProgress = false;
        await updateNotionManuscriptPage({
          manuscript,
          editorialStatus: 'Pending Editorial Review',
          legacyStatus: 'Draft',
          reviewNotes: [
            `Stage 2 penghapusan blok lama tidak lengkap: ${upd.error}. Harap periksa blok duplikat di Notion sebelum menerbitkan ulang.`,
          ],
          _testHooks: _testHooks?.manuscriptHooks,
        }).catch(() => undefined);
      } else if (upd.conflictDetected) {
        // Do not clobber concurrent manual edits on Notion
        markedEditingInProgress = false;
      }
      throw new Error(upd.error || 'Gagal menyimpan hasil suntingan ke Notion.');
    }

    if (assignTodaySchedule) {
      await markDailyPublishCompleted(todayWIB, editRes.article.slug, {
        publishedDate: todayWIB,
        title: editRes.article.title,
      });
      await saveLastSuccessfulPublication({
        title: editRes.article.title,
        slug: editRes.article.slug,
        category: editRes.article.category,
        publishedDate: todayWIB,
        scheduledDate: todayWIB,
        publishedAtIso: new Date().toISOString(),
        modelUsed: editRes.telemetry?.modelUsed,
        fallbackUsed: editRes.telemetry?.fallbackUsed,
        contentSource: editRes.contentSource,
        notionPageId: manuscript.pageId,
        storageTarget: 'notion',
      });
      mutableCatalog.unshift({
        id: manuscript.pageId,
        title: editRes.article.title,
        slug: editRes.article.slug,
        status: 'Published',
        editorialStatus: 'Published',
        contentSource: editRes.contentSource,
        author: editRes.article.author,
        publishedDate: todayWIB,
        scheduledDate: todayWIB,
        focusKeyword: editRes.article.focusKeyword,
        tags: editRes.article.tags,
        plainExcerpt: editRes.article.excerpt,
        source: 'notion',
      });
      contentProvider.clearCache();
    }

    const deployHookTriggered = assignTodaySchedule
      ? await triggerOptionalDeployHook(_testHooks?.deployHookFn)
      : false;

    const runStatus = mapOutcomeToRunStatus(finalOutcome);
    const log = await appendRunLog({
      mode,
      scheduledDate: assignTodaySchedule ? todayWIB : undefined,
      publishedDate: assignTodaySchedule ? todayWIB : undefined,
      status: runStatus,
      contentSource: editRes.contentSource,
      editorialAction: 'process_ready_for_ai_edit',
      manuscriptPageId: manuscript.pageId,
      editorialStatus: finalEditorialStatus,
      medicalRiskLevel: editRes.medicalRiskLevel,
      aiEditSummary: editRes.aiEditSummary,
      selfCorrectionAttempts: editRes.selfCorrectionAttempts,
      repairedIssues: editRes.repairedIssues,
      cannibalizationResolved: Boolean(
        editRes.cannibalizationAnalysis?.hasConflict && assignTodaySchedule
      ),
      slug: editRes.article.slug,
      wordCount: editRes.qcOutput.qc.wordCount,
      attempts: editRes.telemetry?.attemptsOnGeneration ?? 0,
      retryCount: editRes.telemetry?.retryCount ?? 0,
      primaryModel: editRes.telemetry?.primaryModel || PRIMARY_EDITORIAL_MODEL,
      fallbackModels: editRes.telemetry?.fallbackModels || [...FALLBACK_EDITORIAL_MODELS],
      prioritizedOrder: editRes.telemetry?.prioritizedOrder,
      modelUsed: editRes.telemetry?.modelUsed,
      lastAttemptedModel: editRes.telemetry?.lastAttemptedModel,
      fallbackUsed: editRes.telemetry?.fallbackUsed,
      fallbackReason: editRes.telemetry?.fallbackReason,
      httpStatus: editRes.telemetry?.httpStatus,
      executionDurationMs: Date.now() - startedAtMs,
      runtimeBudgetMs: editRes.telemetry?.runtimeBudgetMs,
      perModelTimeoutMs: editRes.telemetry?.perModelTimeoutMs,
      modelAttempts: editRes.telemetry?.attempts,
      qcPassed: finalLegacyStatus === 'Published' || finalEditorialStatus === 'Ready to Publish',
      qcFailures: finalLegacyStatus === 'Published' ? undefined : editRes.reviewNotes,
      qcWarnings: editRes.qcOutput.qc.warnings,
      notionPageId: manuscript.pageId,
      storageTarget: 'notion',
      message: assignTodaySchedule
        ? `Naskah "${editRes.article.title}" (${editRes.article.author}) disunting AI, lolos QC & keamanan anak (Low Risk), dan diterbitkan untuk edisi ${todayWIB}.`
        : `Naskah "${editRes.article.title}" (${editRes.article.author}) selesai diproses dengan status ${finalEditorialStatus} (Risiko: ${editRes.medicalRiskLevel}).`,
    });

    return {
      filledTodaySlot: assignTodaySchedule,
      response: {
        ok: true,
        status: runStatus,
        message: log.message,
        dateWIB: todayWIB,
        scheduledDate: assignTodaySchedule ? todayWIB : undefined,
        publishedDate: assignTodaySchedule ? todayWIB : undefined,
        pendingEditorialReview: !assignTodaySchedule,
        contentSource: editRes.contentSource,
        editorialAction: 'process_ready_for_ai_edit',
        editorialStatus: finalEditorialStatus,
        medicalRiskLevel: editRes.medicalRiskLevel,
        aiEditSummary: editRes.aiEditSummary,
        selfCorrectionAttempts: editRes.selfCorrectionAttempts,
        repairedIssues: editRes.repairedIssues,
        cannibalizationResolved: Boolean(
          editRes.cannibalizationAnalysis?.hasConflict && assignTodaySchedule
        ),
        reviewNotes: editRes.reviewNotes,
        ...(assignTodaySchedule
          ? {
              aiFallbackSkippedReason:
                'Slot edisi harian telah diisi oleh naskah tim yang lolos suntingan AI & QC.',
            }
          : {}),
        attempts: editRes.telemetry?.attemptsOnGeneration ?? 0,
        executionDurationMs: Date.now() - startedAtMs,
        telemetry: editRes.telemetry,
        article: {
          title: editRes.article.title,
          slug: editRes.article.slug,
          category: editRes.article.category,
          publishedDate: assignTodaySchedule ? todayWIB : editRes.article.publishedDate,
          scheduledDate: assignTodaySchedule ? todayWIB : undefined,
          status: finalLegacyStatus,
          wordCount: editRes.qcOutput.qc.wordCount,
          focusKeyword: editRes.article.focusKeyword,
          notionPageId: manuscript.pageId,
          storageTarget: 'notion',
          author: editRes.article.author,
          contentSource: editRes.contentSource,
          editorialStatus: finalEditorialStatus,
        },
        qc: qcSummary,
        deployHookTriggered,
        log,
      },
    };
  } catch (err: any) {
    const errMsg = redactSecrets(err?.message || String(err));
    if (!dryRun && markedEditingInProgress) {
      await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: 'Ready for AI Edit',
        legacyStatus: 'Draft',
        reviewNotes: [`Penyuntingan AI tertunda karena gangguan sementara: ${errMsg}`],
        _testHooks: _testHooks?.manuscriptHooks,
      }).catch(() => undefined);
    }

    const log = !dryRun
      ? await appendRunLog({
          mode,
          status: 'failed',
          contentSource: 'Human Written',
          editorialAction: 'process_ready_for_ai_edit',
          manuscriptPageId: manuscript.pageId,
          editorialStatus: 'Ready for AI Edit',
          slug: manuscript.slug,
          attempts: err instanceof GeminiEditorialError ? err.telemetry.attemptsOnGeneration : 1,
          executionDurationMs: Date.now() - startedAtMs,
          error: errMsg,
          notionPageId: manuscript.pageId,
          storageTarget: 'notion',
          message: `Gagal memproses naskah "${manuscript.title}" (status dikembalikan ke Ready for AI Edit agar fallback AI tidak terblokir): ${errMsg}`,
        })
      : undefined;

    return {
      filledTodaySlot: false,
      response: {
        ok: false,
        status: 'failed',
        message: log?.message || `Gagal memproses naskah "${manuscript.title}": ${errMsg}`,
        dateWIB: todayWIB,
        contentSource: 'Human Written',
        editorialAction: 'process_ready_for_ai_edit',
        editorialStatus: 'Ready for AI Edit',
        attempts: err instanceof GeminiEditorialError ? err.telemetry.attemptsOnGeneration : 1,
        executionDurationMs: Date.now() - startedAtMs,
        telemetry: err instanceof GeminiEditorialError ? err.telemetry : undefined,
        log,
      },
    };
  } finally {
    if (dailyLockOwner) await releaseDailyPublishLock(todayWIB, dailyLockOwner);
    if (pageLockOwner) {
      await releaseManuscriptProcessingLock(manuscript.pageId, pageLockOwner, {
        _testHooks: _testHooks?.manuscriptHooks,
      });
    }
  }
}

export async function runEditorialWorkflowAction(
  options: EditorialWorkflowActionOptions
): Promise<DailyPublishResponse> {
  const startedAtMs = Date.now();
  const runtimeCfg = resolveRuntimeExecutionConfig(
    options._testHooks?.maxDurationOverrideSec
  );
  const now = options._testHooks?.nowFn ? options._testHooks.nowFn() : new Date();
  const todayWIB = getTodayDateWIB(now);
  const dryRun = options.mode === 'editorial-dry-run' ? true : Boolean(options.dryRun);
  const hybridActive =
    options._testHooks?.hybridEnabledOverride ?? isHybridEditorialEnabled();

  if (!hybridActive && !dryRun) {
    return {
      ok: true,
      status: 'skipped_disabled',
      message: 'Hybrid Editorial System nonaktif (HYBRID_EDITORIAL_ENABLED=false).',
      dateWIB: todayWIB,
      attempts: 0,
      executionDurationMs: Date.now() - startedAtMs,
    };
  }

  const [occupancy, modelStats, allManuscripts] = await Promise.all([
    getScheduleOccupancy(),
    getModelPerformanceStats().catch(() => ({})),
    fetchHumanManuscripts({
      includeStatuses: dryRun
        ? ['Ready to Publish', 'Ready for AI Edit', 'Editing in Progress', 'Draft - Manual Input']
        : ['Ready to Publish', 'Ready for AI Edit', 'Editing in Progress'],
      _testHooks: options._testHooks?.manuscriptHooks,
    }),
  ]);

  const mutableCatalog = [...occupancy.enrichedCatalog];
  const mutableModelStats = { ...modelStats };

  let target: NotionManuscript | undefined;
  if (options.pageId) {
    target = allManuscripts.find((m) => m.pageId === options.pageId);
  } else {
    target =
      allManuscripts.find(
        (m) =>
          m.editorialStatus === 'Ready to Publish' &&
          (!m.targetPublishDate || m.targetPublishDate <= todayWIB)
      ) ||
      allManuscripts.find(
        (m) =>
          m.editorialStatus === 'Ready for AI Edit' ||
          isManuscriptStaleEditing(m, now.getTime())
      ) ||
      (dryRun ? allManuscripts[0] : undefined);
  }

  if (!target) {
    return {
      ok: true,
      status: 'skipped_no_unique_keyword',
      message: 'Tidak ada naskah manual yang memenuhi syarat antrean editorial saat ini.',
      dateWIB: todayWIB,
      attempts: 0,
      executionDurationMs: Date.now() - startedAtMs,
    };
  }

  const mode = dryRun ? 'editorial-dry-run' : 'editorial';
  if (target.editorialStatus === 'Ready to Publish') {
    const res = await processSingleReadyToPublishCandidate({
      manuscript: target,
      todayWIB,
      mode,
      dryRun,
      runtimeCfg,
      mutableCatalog,
      _testHooks: options._testHooks,
    });
    return res.response;
  }

  const res = await processSingleReadyForAIEditCandidate({
    manuscript: target,
    todayWIB,
    mode,
    dryRun,
    budgetMs: runtimeCfg.generationExecutionBudgetMs,
    runtimeCfg,
    mutableCatalog,
    mutableModelStats,
    _testHooks: options._testHooks,
  });
  return res.response;
}

export async function runDailyAutoPublish(
  options: DailyPublishOptions = {}
): Promise<DailyPublishResponse> {
  const overallStartedAt = Date.now();
  const runtimeCfg = resolveRuntimeExecutionConfig(
    options._testHooks?.maxDurationOverrideSec
  );
  const now = options._testHooks?.nowFn ? options._testHooks.nowFn() : new Date();
  const todayWIB = getTodayDateWIB(now);

  const settings = await getAutomationSettings();
  if (!settings.enabled && !options.ignoreToggle) {
    const dur = Date.now() - overallStartedAt;
    const log = await appendRunLog({
      mode: 'daily',
      scheduledDate: todayWIB,
      publishedDate: todayWIB,
      status: 'skipped_disabled',
      attempts: 0,
      retryCount: 0,
      primaryModel: PRIMARY_EDITORIAL_MODEL,
      fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
      executionDurationMs: dur,
      runtimeBudgetMs: runtimeCfg.generationExecutionBudgetMs,
      perModelTimeoutMs: runtimeCfg.defaultPerModelTimeoutMs,
      message: 'Publikasi otomatis sedang dinonaktifkan melalui pengaturan.',
    });
    return {
      ok: true,
      status: 'skipped_disabled',
      message: log.message,
      dateWIB: todayWIB,
      scheduledDate: todayWIB,
      publishedDate: todayWIB,
      attempts: 0,
      executionDurationMs: dur,
      log,
    };
  }

  const [occupancy, usedKeywords, logs, initialModelStats] = await Promise.all([
    getScheduleOccupancy(),
    getUsedKeywords(),
    getRunLogs(50).catch(() => []),
    getModelPerformanceStats().catch(() => ({})),
  ]);
  const mutableCatalog = [...occupancy.enrichedCatalog];
  const mutableUsedKeywords = [...usedKeywords];
  const mutableModelStats = { ...initialModelStats };

  const hybridEnabled = options._testHooks?.hybridEnabledOverride ?? isHybridEditorialEnabled();
  const totalGenBudgetMs = runtimeCfg.generationExecutionBudgetMs;

  let primaryResult: DailyPublishResponse | null = null;
  let editorialOutcomeNotes: string | undefined;

  // Hybrid Phase 2 Priority Queue (ONLY active when feature flag HYBRID_EDITORIAL_ENABLED === 'true')
  const todaySlotOpen =
    Boolean(options.ignoreDailyLock) ||
    (!occupancy.completed.has(todayWIB) && !occupancy.heldDrafts.has(todayWIB));

  if (hybridEnabled && !options.forceKeyword && todaySlotOpen) {
    try {
      const candidates = await fetchHumanManuscripts({
        includeStatuses: ['Ready to Publish', 'Ready for AI Edit', 'Editing in Progress'],
        _testHooks: options._testHooks?.manuscriptHooks,
      });

      // Priority 1: Ready to Publish human-written/edited articles eligible for today
      const readyToPublishCandidate = candidates.find(
        (m) =>
          m.editorialStatus === 'Ready to Publish' &&
          (!m.targetPublishDate || m.targetPublishDate <= todayWIB)
      );

      if (readyToPublishCandidate) {
        const p1 = await processSingleReadyToPublishCandidate({
          manuscript: readyToPublishCandidate,
          todayWIB,
          mode: options.dryRun ? 'editorial-dry-run' : 'daily',
          dryRun: options.dryRun,
          ignoreDailyLock: options.ignoreDailyLock,
          runtimeCfg,
          mutableCatalog,
          _testHooks: options._testHooks,
        });
        if (p1.filledTodaySlot) {
          primaryResult = p1.response;
        } else {
          editorialOutcomeNotes = p1.response.message;
        }
      }

      // Priority 2: Process up to 1 Ready for AI Edit manuscript if today's slot is still open
      if (!primaryResult) {
        const minEditBudget = options._testHooks?.gemini?.generateContentFn ? 5_000 : 35_000;
        const remainingForEdit = totalGenBudgetMs - (Date.now() - overallStartedAt);
        const readyForEditCandidate = candidates.find(
          (m) =>
            m.editorialStatus === 'Ready for AI Edit' ||
            isManuscriptStaleEditing(m, now.getTime())
        );

        if (readyForEditCandidate && remainingForEdit >= minEditBudget) {
          const p2Budget = Math.min(
            remainingForEdit,
            Math.max(15_000, Math.floor(totalGenBudgetMs * 0.45))
          );
          const p2 = await processSingleReadyForAIEditCandidate({
            manuscript: readyForEditCandidate,
            todayWIB,
            mode: options.dryRun ? 'editorial-dry-run' : 'daily',
            dryRun: options.dryRun,
            ignoreDailyLock: options.ignoreDailyLock,
            budgetMs: p2Budget,
            runtimeCfg,
            mutableCatalog,
            mutableModelStats,
            _testHooks: options._testHooks,
          });
          if (p2.filledTodaySlot) {
            primaryResult = p2.response;
          } else {
            editorialOutcomeNotes = p2.response.message;
          }
        }
      }
    } catch (hybridErr: any) {
      // Strict error isolation: Hybrid human manuscript failure MUST NOT block Priority 3 AI fallback
      editorialOutcomeNotes = `Isolasi error antrean naskah manual: ${redactSecrets(
        hybridErr?.message || String(hybridErr)
      )}`;
    }
  }

  // Priority 3: Standard Automated AI Generation for today (when not filled by human priority)
  const shouldAutoRecoverBacklog =
    !options.dryRun &&
    !options.forceKeyword &&
    !options.skipBacklogRecovery;

  const anticipatedMissedDates = shouldAutoRecoverBacklog
    ? findMissedScheduleDates({
        todayWIB,
        completedSchedules: occupancy.completed,
        heldDrafts: occupancy.heldDrafts,
        logs,
        includeTodayIfAfter8WIB: false,
        now,
      }).slice(0, MAX_CATCHUP_PER_RUN)
    : [];

  if (!primaryResult) {
    const remainingBudget = Math.max(8_000, totalGenBudgetMs - (Date.now() - overallStartedAt));
    const primaryBudgetMs =
      anticipatedMissedDates.length > 0
        ? Math.max(15_000, Math.floor(remainingBudget * 0.55))
        : remainingBudget;

    primaryResult = await publishSingleScheduledArticle({
      scheduledDateWIB: todayWIB,
      publishedDateWIB: todayWIB,
      mode: options.dryRun ? 'dry-run' : options.forceKeyword ? 'manual' : 'daily',
      ignoreDailyLock: options.ignoreDailyLock,
      dryRun: options.dryRun,
      forceKeyword: options.forceKeyword,
      budgetMs: primaryBudgetMs,
      runtimeCfg,
      sharedCatalog: mutableCatalog,
      sharedUsedKeywords: mutableUsedKeywords,
      sharedModelStats: mutableModelStats,
      _testHooks: options._testHooks,
    });
    primaryResult.contentSource = primaryResult.contentSource || 'AI Generated';
    primaryResult.editorialAction = primaryResult.editorialAction || 'ai_fallback_generate';
    if (editorialOutcomeNotes && !primaryResult.reviewNotes) {
      primaryResult.reviewNotes = [editorialOutcomeNotes];
    }
  }

  // Automatic missed-schedule recovery (max 2 per execution) when dynamic budget permits
  if (shouldAutoRecoverBacklog) {
    const elapsed = Date.now() - overallStartedAt;
    const remainingBudget = totalGenBudgetMs - elapsed;
    if (remainingBudget >= 15_000) {
      const updatedOccupancy = await getScheduleOccupancy({
        catalog: mutableCatalog,
        logs,
      });
      const missedDates = findMissedScheduleDates({
        todayWIB,
        completedSchedules: updatedOccupancy.completed,
        heldDrafts: updatedOccupancy.heldDrafts,
        logs,
        includeTodayIfAfter8WIB: false,
        now,
      }).slice(0, MAX_CATCHUP_PER_RUN);

      if (missedDates.length > 0) {
        const catchUpResults: DailyPublishResponse[] = [];
        let recoveredCount = 0;
        let failedCount = 0;

        for (let i = 0; i < missedDates.length; i++) {
          const iterRemaining = totalGenBudgetMs - (Date.now() - overallStartedAt);
          if (iterRemaining < 12_000) break;

          const perArticleBudget = Math.max(
            12_000,
            Math.floor(iterRemaining / (missedDates.length - i))
          );
          const catchRes = await publishSingleScheduledArticle({
            scheduledDateWIB: missedDates[i],
            publishedDateWIB: todayWIB,
            mode: 'catch-up',
            dryRun: false,
            budgetMs: perArticleBudget,
            runtimeCfg,
            sharedCatalog: mutableCatalog,
            sharedUsedKeywords: mutableUsedKeywords,
            sharedModelStats: mutableModelStats,
            skipDeployHook: true,
            _testHooks: options._testHooks,
          });
          catchUpResults.push(catchRes);
          if (catchRes.status === 'published') recoveredCount++;
          else if (!catchRes.ok || catchRes.status === 'failed') failedCount++;
        }

        if (recoveredCount > 0) {
          contentProvider.clearCache();
          await triggerOptionalDeployHook(options._testHooks?.deployHookFn);
        }

        primaryResult.recoveredBacklog = {
          ok: failedCount === 0,
          attemptedDates: missedDates,
          recoveredCount,
          failedCount,
          results: catchUpResults,
          message: `Pemulihan otomatis jadwal terlewat (${missedDates.join(', ')}): ${recoveredCount} berhasil diterbitkan.`,
          executionDurationMs: Date.now() - overallStartedAt - elapsed,
        };
      }
    }
  }

  return {
    ...primaryResult,
    executionDurationMs: Date.now() - overallStartedAt,
  };
}

