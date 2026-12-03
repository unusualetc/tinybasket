import { getTodayDateWIB, toDateOnlyWIB } from '../../src/lib/articleSort.ts';
import { contentProvider } from '../../src/lib/notion.ts';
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
import { selectNextKeywordStrategy } from './keywordStrategy.ts';
import {
  appendRunLog,
  checkAndAcquireDailyPublishLock,
  getAutomationSettings,
  getModelPerformanceStats,
  getRunLogs,
  getScheduleOccupancy,
  getUsedKeywords,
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
import { runArticleQualityControl, type QualityControlResult } from './qualityControl.ts';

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

export interface DailyPublishResponse {
  ok: boolean;
  status: AutomationRunLog['status'];
  message: string;
  dateWIB: string;
  scheduledDate?: string;
  publishedDate?: string;
  pendingEditorialReview?: boolean;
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

  const totalGenBudgetMs = runtimeCfg.generationExecutionBudgetMs;
  const primaryBudgetMs =
    anticipatedMissedDates.length > 0
      ? Math.max(15_000, Math.floor(totalGenBudgetMs * 0.55))
      : totalGenBudgetMs;

  const primaryResult = await publishSingleScheduledArticle({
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
