import { getTodayDateWIB } from '../../src/lib/articleSort.ts';
import { contentProvider } from '../../src/lib/notion.ts';
import {
  FALLBACK_EDITORIAL_MODELS,
  generateArticleWithGemini,
  GeminiEditorialError,
  PRIMARY_EDITORIAL_MODEL,
  redactSecrets,
  type GeminiTestHooks,
  type GenerationTelemetry,
} from './articleGenerator.ts';
import { selectNextKeywordStrategy } from './keywordStrategy.ts';
import {
  appendRunLog,
  checkAndAcquireDailyPublishLock,
  getAutomationSettings,
  getCompletedScheduleDates,
  getExistingCatalogSummaries,
  getUsedKeywords,
  markDailyPublishCompleted,
  markKeywordUsed,
  persistArticleToCMS,
  releaseDailyPublishLock,
  saveLastSuccessfulPublication,
  type AutomationRunLog,
  type CompletedScheduleRecord,
  type ExistingArticleSummary,
  type PersistArticleResult,
} from './persistenceStore.ts';
import { runArticleQualityControl, type QualityControlResult } from './qualityControl.ts';

export const MAX_CATCHUP_PER_RUN = 2;
export const SCHEDULE_RECOVERY_FLOOR_DATE = '2026-12-02';
const DEFAULT_LOOKBACK_DAYS = 5;
const MAX_QC_ATTEMPTS = 2;
const VERCEL_SAFE_EXECUTION_BUDGET_MS = 52000;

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

export interface CatchUpRunSummary {
  ok: boolean;
  attemptedDates: string[];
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

/**
 * Finds missed daily schedule dates strictly >= SCHEDULE_RECOVERY_FLOOR_DATE ("2026-12-02")
 * that do not yet have a Published article assigned to that schedule date.
 */
export function findMissedScheduleDates(params: {
  todayWIB: string;
  completedSchedules: Map<string, CompletedScheduleRecord>;
  lookbackDays?: number;
  includeTodayIfAfter8WIB?: boolean;
  now?: Date;
}): string[] {
  const {
    todayWIB,
    completedSchedules,
    lookbackDays = DEFAULT_LOOKBACK_DAYS,
    includeTodayIfAfter8WIB = false,
    now = new Date(),
  } = params;

  const lookbackStart = shiftDateWIB(todayWIB, -Math.max(1, lookbackDays));
  const startDate =
    lookbackStart > SCHEDULE_RECOVERY_FLOOR_DATE
      ? lookbackStart
      : SCHEDULE_RECOVERY_FLOOR_DATE;

  const currentHour = getCurrentHourWIB(now);
  const endOffset = includeTodayIfAfter8WIB && currentHour >= 8 ? 0 : -1;
  const endDate = shiftDateWIB(todayWIB, endOffset);

  if (endDate < startDate) return [];

  const missed: string[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 14) {
    if (!completedSchedules.has(cursor)) {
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
  sharedCatalog?: ExistingArticleSummary[];
  sharedUsedKeywords?: string[];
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
    sharedCatalog,
    sharedUsedKeywords,
    skipDeployHook,
    _testHooks,
  } = params;

  const startedAtMs = Date.now();
  const sleep = _testHooks?.gemini?.sleepFn || defaultSleep;
  let lockAcquired = false;

  try {
    // 1. Acquire schedule lock unless dry-run / explicitly ignored
    if (!ignoreDailyLock && !dryRun) {
      const lock = await checkAndAcquireDailyPublishLock(scheduledDateWIB);
      if (!lock.locked) {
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
      lockAcquired = true;
    }

    // 2. Load catalog & select non-cannibalizing researched keyword
    const existingCatalog =
      sharedCatalog || (await getExistingCatalogSummaries());
    const usedKeywords =
      sharedUsedKeywords || (await getUsedKeywords());

    const brief = await selectNextKeywordStrategy(
      existingCatalog,
      usedKeywords,
      forceKeyword
    );

    if (!brief) {
      const dur = Date.now() - startedAtMs;
      const log = await appendRunLog({
        mode,
        scheduledDate: scheduledDateWIB,
        publishedDate: publishedDateWIB,
        status: 'skipped_no_unique_keyword',
        attempts: 0,
        retryCount: 0,
        primaryModel: PRIMARY_EDITORIAL_MODEL,
        fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
        executionDurationMs: dur,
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

    // 3. Generate + Full Quality Control loop (no QC downgrade on fallback models)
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
          _testHooks: _testHooks?.gemini,
        });

        lastTelemetry = genRes.telemetry;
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

        // Unverified medical claims / references remain Draft after QC retry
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
          // Auth error or full multi-model fallback exhaustion inside generateArticleWithGemini
          // should NOT trigger a duplicate outer retry loop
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
        modelUsed: lastTelemetry?.modelUsed,
        fallbackUsed: lastTelemetry?.fallbackUsed ?? false,
        fallbackReason: lastTelemetry?.fallbackReason || lastError,
        httpStatus: lastTelemetry?.httpStatus,
        executionDurationMs: dur,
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

    // 6. Persist to CMS (with duplicate slug & schedule check)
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
        modelUsed: telemetry.modelUsed,
        fallbackUsed: telemetry.fallbackUsed,
        fallbackReason: telemetry.fallbackReason,
        httpStatus: telemetry.httpStatus,
        executionDurationMs: dur,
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
        modelUsed: telemetry.modelUsed,
        fallbackUsed: telemetry.fallbackUsed,
        fallbackReason: telemetry.fallbackReason,
        httpStatus: telemetry.httpStatus,
        executionDurationMs: dur,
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

    // QC failed -> saved safely as Draft (does NOT lock scheduledDate as published, allowing manual retry)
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
      modelUsed: telemetry.modelUsed,
      fallbackUsed: telemetry.fallbackUsed,
      fallbackReason: telemetry.fallbackReason,
      httpStatus: telemetry.httpStatus,
      executionDurationMs: dur,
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
      await releaseDailyPublishLock(scheduledDateWIB);
    }
  }
}

/**
 * Recovers up to MAX_CATCHUP_PER_RUN (2) missed schedule dates per execution,
 * publishing to Notion with actual `publishedDate` (today WIB) and storing original schedule
 * separately as `scheduledDate`. Never bypasses Quality Control and never blocks regular schedules.
 */
export async function runBacklogCatchUp(
  options: CatchUpPublishOptions = {}
): Promise<CatchUpRunSummary> {
  const startedAtMs = Date.now();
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
      recoveredCount: 0,
      failedCount: 0,
      results: [],
      message: 'Publikasi otomatis sedang dinonaktifkan melalui pengaturan.',
      executionDurationMs: Date.now() - startedAtMs,
    };
  }

  const [existingCatalog, usedKeywords] = await Promise.all([
    getExistingCatalogSummaries(),
    getUsedKeywords(),
  ]);
  const completedSchedules = await getCompletedScheduleDates(existingCatalog);

  let targetDates: string[];
  if (Array.isArray(options.dates) && options.dates.length > 0) {
    targetDates = Array.from(
      new Set(
        options.dates
          .map((d) => String(d).trim())
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !completedSchedules.has(d))
      )
    )
      .sort()
      .slice(0, maxAllowed);
  } else {
    targetDates = findMissedScheduleDates({
      todayWIB,
      completedSchedules,
      includeTodayIfAfter8WIB: true,
      now,
    }).slice(0, maxAllowed);
  }

  if (targetDates.length === 0) {
    return {
      ok: true,
      attemptedDates: [],
      recoveredCount: 0,
      failedCount: 0,
      results: [],
      message: 'Tidak ada jadwal publikasi terlewat yang perlu dipulihkan.',
      executionDurationMs: Date.now() - startedAtMs,
    };
  }

  const mutableCatalog = [...existingCatalog];
  const mutableUsedKeywords = [...usedKeywords];
  const results: DailyPublishResponse[] = [];
  let recoveredCount = 0;
  let failedCount = 0;

  for (let i = 0; i < targetDates.length; i++) {
    const remainingTotalBudget = VERCEL_SAFE_EXECUTION_BUDGET_MS - (Date.now() - startedAtMs);
    if (remainingTotalBudget < 12000) {
      break;
    }

    const remainingArticles = targetDates.length - i;
    const perArticleBudget = Math.max(
      12000,
      Math.floor(remainingTotalBudget / remainingArticles)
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
      sharedCatalog: mutableCatalog,
      sharedUsedKeywords: mutableUsedKeywords,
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
    recoveredCount,
    failedCount,
    results,
    message:
      recoveredCount > 0
        ? `Berhasil memulihkan ${recoveredCount} artikel susulan untuk jadwal ${targetDates.join(', ')} dengan tanggal terbit aktual ${todayWIB}.`
        : failedCount > 0
        ? `Pemulihan jadwal (${targetDates.join(', ')}) belum berhasil (${failedCount} gagal).`
        : `Tidak ada artikel baru yang diterbitkan untuk jadwal ${targetDates.join(', ')}.`,
    executionDurationMs: Date.now() - startedAtMs,
  };
}

export async function runDailyAutoPublish(
  options: DailyPublishOptions = {}
): Promise<DailyPublishResponse> {
  const overallStartedAt = Date.now();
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

  const [existingCatalog, usedKeywords] = await Promise.all([
    getExistingCatalogSummaries(),
    getUsedKeywords(),
  ]);
  const mutableCatalog = [...existingCatalog];
  const mutableUsedKeywords = [...usedKeywords];

  const primaryResult = await publishSingleScheduledArticle({
    scheduledDateWIB: todayWIB,
    publishedDateWIB: todayWIB,
    mode: options.dryRun ? 'dry-run' : options.forceKeyword ? 'manual' : 'daily',
    ignoreDailyLock: options.ignoreDailyLock,
    dryRun: options.dryRun,
    forceKeyword: options.forceKeyword,
    budgetMs: 36000,
    sharedCatalog: mutableCatalog,
    sharedUsedKeywords: mutableUsedKeywords,
    _testHooks: options._testHooks,
  });

  // Automatic missed-schedule recovery (max 2 per execution) when time budget permits
  const shouldAutoRecoverBacklog =
    !options.dryRun &&
    !options.forceKeyword &&
    !options.skipBacklogRecovery;

  if (shouldAutoRecoverBacklog) {
    const elapsed = Date.now() - overallStartedAt;
    const remainingBudget = VERCEL_SAFE_EXECUTION_BUDGET_MS - elapsed;
    if (remainingBudget >= 15000) {
      const completedSchedules = await getCompletedScheduleDates(mutableCatalog);
      const missedDates = findMissedScheduleDates({
        todayWIB,
        completedSchedules,
        includeTodayIfAfter8WIB: false,
        now,
      }).slice(0, MAX_CATCHUP_PER_RUN);

      if (missedDates.length > 0) {
        const catchUpResults: DailyPublishResponse[] = [];
        let recoveredCount = 0;
        let failedCount = 0;

        for (let i = 0; i < missedDates.length; i++) {
          const iterRemaining = VERCEL_SAFE_EXECUTION_BUDGET_MS - (Date.now() - overallStartedAt);
          if (iterRemaining < 13000) break;

          const perArticleBudget = Math.max(
            13000,
            Math.floor(iterRemaining / (missedDates.length - i))
          );
          const catchRes = await publishSingleScheduledArticle({
            scheduledDateWIB: missedDates[i],
            publishedDateWIB: todayWIB,
            mode: 'catch-up',
            dryRun: false,
            budgetMs: perArticleBudget,
            sharedCatalog: mutableCatalog,
            sharedUsedKeywords: mutableUsedKeywords,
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
