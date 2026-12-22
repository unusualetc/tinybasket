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
import {
  selectNextKeywordStrategy,
  type KeywordReplenishmentTestHooks,
} from './keywordStrategy.ts';
import {
  acquireManuscriptProcessingLock,
  assessManuscriptInfraRecoveryEligibility,
  fetchHumanManuscripts,
  isManuscriptStaleEditing,
  isPriorityIncidentRecoveryPage,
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
  type EditorialFailureCategory,
  type EditorialFailureStage,
  type EditorialQueueAttemptRecord,
  type ExistingArticleSummary,
  type HeldDraftScheduleRecord,
  type PersistArticleResult,
} from './persistenceStore.ts';
import {
  assessPediatricMedicalRisk,
  evaluateHybridEditorialSafetyAndQC,
  runArticleQualityControl,
  sanitizeEditorialHtml,
  type QualityControlResult,
} from './qualityControl.ts';
import { verifyExternalReferencesSafely } from './referenceVerifier.ts';

export const MAX_CATCHUP_PER_RUN = 2;
export const MAX_ALTERNATIVE_TOPIC_ATTEMPTS = 2;
export const SCHEDULE_RECOVERY_FLOOR_DATE = '2026-12-02';
const DEFAULT_LOOKBACK_DAYS = 5;
const MAX_QC_ATTEMPTS = 2;

export interface DailyPublisherTestHooks {
  gemini?: GeminiTestHooks;
  persistFn?: (
    article: Parameters<typeof persistArticleToCMS>[0],
    targetStatus: 'Published' | 'Draft',
    qcNotes?: string[],
    options?: Parameters<typeof persistArticleToCMS>[3]
  ) => Promise<PersistArticleResult>;
  nowFn?: () => Date;
  deployHookFn?: () => Promise<boolean>;
  maxDurationOverrideSec?: number;
  hybridEnabledOverride?: boolean;
  manuscriptHooks?: ManuscriptStoreTestHooks;
  editorialHooks?: EditorialProcessorTestHooks;
  keywordReplenish?: KeywordReplenishmentTestHooks;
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
  failureCategory?: EditorialFailureCategory;
  failureStage?: EditorialFailureStage;
  recoverableError?: boolean;
  recoveryAttempts?: number;
  alternativeTopicFallbackUsed?: boolean;
  alternativeAttempts?: number;
  heldDraftsCount?: number;
  heldDraftSlugs?: string[];
  queueAttempts?: EditorialQueueAttemptRecord[];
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
      sharedCatalog ? sharedCatalog : [...(await getScheduleOccupancy()).enrichedCatalog];
    const usedKeywords =
      sharedUsedKeywords ? sharedUsedKeywords : [...(await getUsedKeywords())];
    let modelStats: Record<string, ModelPerformanceStat> =
      _testHooks?.gemini?.modelStats ||
      sharedModelStats ||
      (await getModelPerformanceStats().catch(() => ({})));

    const maxTopicRuns = forceKeyword ? 1 : 1 + MAX_ALTERNATIVE_TOPIC_ATTEMPTS;
    const triedKeywords: string[] = [];
    const heldDraftSlugs: string[] = [];
    let lastHeldDraftResponse: DailyPublishResponse | null = null;
    let totalTopicAttempts = 0;

    for (let topicIdx = 0; topicIdx < maxTopicRuns; topicIdx++) {
      if (topicIdx > 0) {
        const remainingForFallback = budgetMs - (Date.now() - startedAtMs);
        if (remainingForFallback <= 6_000) {
          break;
        }
      }

      const remainingForTopic = budgetMs - (Date.now() - startedAtMs);
      const replenishBudgetMs = Math.max(0, Math.min(15_000, remainingForTopic - 25_000));

      const brief = await selectNextKeywordStrategy(
        existingCatalog,
        usedKeywords,
        topicIdx === 0 ? forceKeyword : undefined,
        {
          ...(topicIdx > 0 ? { preferLowRisk: true } : {}),
          ...(triedKeywords.length > 0 ? { excludeKeywords: triedKeywords } : {}),
          ...(dryRun ? { skipReplenish: true } : {}),
          replenishBudgetMs,
          ...(_testHooks?.keywordReplenish
            ? { replenishHooks: _testHooks.keywordReplenish }
            : {}),
        }
      );

      if (!brief) {
        if (topicIdx === 0) {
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
        break;
      }

      triedKeywords.push(brief.focusKeyword.trim().toLowerCase());
      totalTopicAttempts = topicIdx + 1;

      // 3. Generate + Full Quality Control loop (leaving headroom for QC + Notion persistence)
      let lastError: string | undefined;
      let lastTelemetry: GenerationTelemetry | undefined;
      let qcFeedbackForRetry: string[] | undefined;
      let latestCandidate:
        | {
            article: Awaited<ReturnType<typeof generateArticleWithGemini>>['article'];
            qc: QualityControlResult;
            telemetry: GenerationTelemetry;
            references: ArticleReference[];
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

          const rawQc = runArticleQualityControl({
            article: articleWithActualDates,
            references: genRes.references,
            existingCatalog,
          });
          const gateExtraFailures: string[] = [];
          if (brief.contentDecision && brief.contentDecision !== 'NEW') {
            gateExtraFailures.push(
              `Keputusan SEO adalah ${brief.contentDecision} (bukan NEW): tidak diizinkan masuk antrean autopublish.`
            );
          }
          if (brief.requiresHumanReview && !rawQc.requiresMedicalReview) {
            gateExtraFailures.push(
              'Topik ini ditandai membutuhkan human review (alergi/tersedak/pertumbuhan/kondisi medis/gangguan makan) sebelum dipublikasikan.'
            );
          }
          const qc: QualityControlResult =
            gateExtraFailures.length > 0
              ? {
                  ...rawQc,
                  passed: false,
                  saveAsStatus: 'Draft',
                  requiresMedicalReview: true,
                  failures: Array.from(new Set([...rawQc.failures, ...gateExtraFailures])),
                }
              : rawQc;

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
            references: genRes.references,
          };

          if (qc.passed) {
            break;
          }

          if (qc.requiresMedicalReview) {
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
        if (lastHeldDraftResponse) {
          break;
        }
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

      const { article, qc, telemetry, references } = latestCandidate;
      const { sanitizedContentHtml: _omitHtml, ...qcSummary } = qc;
      const safetyAssessment = assessPediatricMedicalRisk({
        title: article.title,
        excerpt: article.excerpt,
        contentHtml: article.contentHtml,
        category: article.category,
        references,
      });

      const heldEditorialStatus: EditorialStatus = safetyAssessment.requiresMedicalHold
        ? 'Medical Hold'
        : qc.requiresMedicalReview || safetyAssessment.requiresEditorialReview
        ? 'Pending Editorial Review'
        : 'QC Failed / Revision Needed';

      // 5. Dry Run mode returns complete simulation output without mutating CMS/locks/keywords
      if (dryRun) {
        if (qc.passed) {
          const dur = Date.now() - startedAtMs;
          return {
            ok: true,
            status: 'published',
            alternativeTopicFallbackUsed: topicIdx > 0,
            alternativeAttempts: topicIdx,
            ...(heldDraftSlugs.length > 0 ? { heldDraftsCount: heldDraftSlugs.length, heldDraftSlugs } : {}),
            message: `[Dry Run] Artikel (${telemetry.modelUsed}) lolos Quality Control (${qc.wordCount} kata) untuk jadwal ${scheduledDateWIB} dan siap dipublikasikan dengan tanggal aktual ${publishedDateWIB}.`,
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
              status: 'Published',
              wordCount: qc.wordCount,
              focusKeyword: article.focusKeyword,
            },
            qc: qcSummary,
          };
        }

        heldDraftSlugs.push(article.slug);
        existingCatalog.unshift({
          id: article.id,
          title: article.title,
          slug: article.slug,
          status: 'Draft',
          editorialStatus: heldEditorialStatus,
          contentSource: 'AI Generated',
          medicalRiskLevel: safetyAssessment.level,
          publishedDate: article.publishedDate,
          focusKeyword: article.focusKeyword,
          tags: article.tags,
          plainExcerpt: article.excerpt,
          source: 'local',
        });

        const dur = Date.now() - startedAtMs;
        lastHeldDraftResponse = {
          ok: true,
          status: 'saved_as_draft_qc_failed',
          pendingEditorialReview: true,
          editorialStatus: heldEditorialStatus,
          medicalRiskLevel: safetyAssessment.level,
          contentSource: 'AI Generated',
          alternativeTopicFallbackUsed: topicIdx > 0,
          alternativeAttempts: topicIdx,
          heldDraftsCount: heldDraftSlugs.length,
          heldDraftSlugs: [...heldDraftSlugs],
          message: `[Dry Run] Artikel (${telemetry.modelUsed}) tidak lolos Quality Control dan akan disimpan sebagai Draft (${heldEditorialStatus}): ${qc.failures.join('; ')}`,
          dateWIB: publishedDateWIB,
          scheduledDate: undefined,
          publishedDate: publishedDateWIB,
          attempts: telemetry.attemptsOnGeneration,
          executionDurationMs: dur,
          telemetry,
          article: {
            title: article.title,
            slug: article.slug,
            category: article.category,
            publishedDate: article.publishedDate,
            scheduledDate: undefined,
            status: 'Draft',
            wordCount: qc.wordCount,
            focusKeyword: article.focusKeyword,
            editorialStatus: heldEditorialStatus,
          },
          qc: qcSummary,
        };
        if (topicIdx + 1 < maxTopicRuns) {
          continue;
        }
        return lastHeldDraftResponse;
      }

      // 6. Persist to CMS (Passing publishes with scheduledDate; failing holds cleanly as Draft WITHOUT claiming slot)
      const persistFn = _testHooks?.persistFn || persistArticleToCMS;
      const isPassingPublish = qc.passed && qc.saveAsStatus === 'Published';
      const articleToPersist = isPassingPublish
        ? article
        : {
            ...article,
            scheduledDate: undefined,
            status: 'Draft' as const,
          };

      const persistRes = await persistFn(
        articleToPersist,
        isPassingPublish ? 'Published' : 'Draft',
        qc.passed ? qc.warnings : qc.failures,
        {
          existingCatalog,
          contentSource: 'AI Generated',
          editorialStatus: isPassingPublish ? 'Published' : heldEditorialStatus,
          medicalRiskLevel: isPassingPublish ? safetyAssessment.level : safetyAssessment.level,
          qcStatus: isPassingPublish
            ? 'Passed'
            : heldEditorialStatus === 'Pending Editorial Review'
            ? 'Needs Review'
            : 'Failed',
          skipScheduleAssignment: !isPassingPublish,
          heldIntendedScheduleDate: isPassingPublish ? undefined : scheduledDateWIB,
        }
      );

      if (!persistRes.success) {
        if (lastHeldDraftResponse) {
          break;
        }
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

      existingCatalog.unshift({
        id: persistRes.notionPageId || articleToPersist.id,
        title: articleToPersist.title,
        slug: articleToPersist.slug,
        status: isPassingPublish ? 'Published' : 'Draft',
        editorialStatus: isPassingPublish ? 'Published' : heldEditorialStatus,
        contentSource: 'AI Generated',
        medicalRiskLevel: safetyAssessment.level,
        publishedDate: articleToPersist.publishedDate,
        scheduledDate: isPassingPublish ? scheduledDateWIB : undefined,
        category: articleToPersist.category,
        focusKeyword: articleToPersist.focusKeyword,
        tags: articleToPersist.tags,
        plainExcerpt: articleToPersist.excerpt,
        reviewNotes: (qc.passed ? qc.warnings : qc.failures).join(' | '),
        source: persistRes.storageTarget === 'notion' ? 'notion' : 'local',
      });
      usedKeywords.push(brief.focusKeyword.trim().toLowerCase());

      if (isPassingPublish) {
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
          contentSource: 'AI Generated',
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
          contentSource: 'AI Generated',
          editorialAction: 'ai_fallback_generate',
          editorialStatus: 'Published',
          medicalRiskLevel: safetyAssessment.level,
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
          message: `Berhasil menerbitkan artikel "${article.title}" (${qc.wordCount} kata, model ${telemetry.modelUsed}${telemetry.fallbackUsed ? ' [fallback]' : ''}${topicIdx > 0 ? `, topik alternatif ke-${topicIdx}` : ''}) ke ${persistRes.storageTarget} (jadwal ${scheduledDateWIB}, terbit ${article.publishedDate}).`,
        });

        return {
          ok: true,
          status: 'published',
          alternativeTopicFallbackUsed: topicIdx > 0,
          alternativeAttempts: topicIdx,
          ...(heldDraftSlugs.length > 0 ? { heldDraftsCount: heldDraftSlugs.length, heldDraftSlugs } : {}),
          message: log.message,
          dateWIB: publishedDateWIB,
          scheduledDate: scheduledDateWIB,
          publishedDate: article.publishedDate,
          contentSource: 'AI Generated',
          editorialStatus: 'Published',
          medicalRiskLevel: safetyAssessment.level,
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
            contentSource: 'AI Generated',
            editorialStatus: 'Published',
          },
          qc: qcSummary,
          deployHookTriggered,
          log,
        };
      }

      // QC failed -> preserved safely as Draft without claiming today's schedule slot; try low-risk alternative if budget permits
      heldDraftSlugs.push(article.slug);
      const dur = Date.now() - startedAtMs;
      const log = await appendRunLog({
        mode,
        publishedDate: article.publishedDate,
        status: 'saved_as_draft_qc_failed',
        contentSource: 'AI Generated',
        editorialAction: 'ai_fallback_generate',
        editorialStatus: heldEditorialStatus,
        medicalRiskLevel: safetyAssessment.level,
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
        message: `Artikel "${article.title}" (edisi target ${scheduledDateWIB}) disimpan sebagai Draft (${heldEditorialStatus}) untuk tinjauan editorial/medis: ${qc.failures.join('; ')}`,
      });

      lastHeldDraftResponse = {
        ok: true,
        status: 'saved_as_draft_qc_failed',
        pendingEditorialReview: true,
        editorialStatus: heldEditorialStatus,
        medicalRiskLevel: safetyAssessment.level,
        contentSource: 'AI Generated',
        alternativeTopicFallbackUsed: topicIdx > 0,
        alternativeAttempts: topicIdx,
        heldDraftsCount: heldDraftSlugs.length,
        heldDraftSlugs: [...heldDraftSlugs],
        message: log.message,
        dateWIB: publishedDateWIB,
        scheduledDate: undefined,
        publishedDate: article.publishedDate,
        attempts: telemetry.attemptsOnGeneration,
        executionDurationMs: dur,
        telemetry,
        article: {
          title: article.title,
          slug: article.slug,
          category: article.category,
          publishedDate: article.publishedDate,
          scheduledDate: undefined,
          status: 'Draft',
          wordCount: qc.wordCount,
          focusKeyword: article.focusKeyword,
          notionPageId: persistRes.notionPageId,
          storageTarget: persistRes.storageTarget,
          contentSource: 'AI Generated',
          editorialStatus: heldEditorialStatus,
        },
        qc: qcSummary,
        log,
      };
    }

    if (lastHeldDraftResponse) {
      return {
        ...lastHeldDraftResponse,
        alternativeTopicFallbackUsed: totalTopicAttempts > 1,
        alternativeAttempts: Math.max(0, totalTopicAttempts - 1),
        heldDraftsCount: heldDraftSlugs.length,
        heldDraftSlugs: [...heldDraftSlugs],
        executionDurationMs: Date.now() - startedAtMs,
      };
    }

    const dur = Date.now() - startedAtMs;
    return {
      ok: true,
      status: 'skipped_no_unique_keyword',
      message: 'Tidak ada topik unik yang tersedia untuk menghasilkan artikel.',
      dateWIB: publishedDateWIB,
      scheduledDate: scheduledDateWIB,
      publishedDate: publishedDateWIB,
      attempts: 0,
      executionDurationMs: dur,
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
  completedDates?: Map<string, CompletedScheduleRecord> | Set<string>;
  heldDraftDates?: Map<string, HeldDraftScheduleRecord> | Set<string>;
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
  if (!params.ignoreDailyLock) {
    if (params.completedDates?.has(params.scheduledDateWIB)) {
      return {
        kind: 'schedule',
        reason: `Slot tanggal edisi ${params.scheduledDateWIB} sudah terisi dan tercatat selesai (completedSchedules).`,
      };
    }
    if (params.heldDraftDates?.has(params.scheduledDateWIB)) {
      return {
        kind: 'schedule',
        reason: `Slot tanggal edisi ${params.scheduledDateWIB} sedang dipegang oleh draft terjadwal aktif.`,
      };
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

function mapNonPublishedOutcomeToFailureMeta(
  outcome: EditorialProcessingResult['outcome']
): {
  failureCategory?: EditorialFailureCategory;
  failureStage?: EditorialFailureStage;
} {
  if (outcome === 'medical_hold') {
    return { failureCategory: 'medical_hold', failureStage: 'medical_hold' };
  }
  if (outcome === 'qc_failed_revision_needed') {
    return { failureCategory: 'qc_failed', failureStage: 'qc_hold' };
  }
  if (outcome === 'pending_editorial_review' || outcome === 'ready_to_publish') {
    return { failureCategory: 'pending_review', failureStage: 'qc_hold' };
  }
  return {};
}

class EditorialStepError extends Error {
  failureCategory: EditorialFailureCategory;
  failureStage: EditorialFailureStage;
  recoverableError: boolean;
  httpStatus?: number;
  conflictDetected?: boolean;
  telemetry?: GenerationTelemetry;

  constructor(
    message: string,
    opts: {
      failureCategory: EditorialFailureCategory;
      failureStage: EditorialFailureStage;
      recoverableError: boolean;
      httpStatus?: number;
      conflictDetected?: boolean;
      telemetry?: GenerationTelemetry;
    }
  ) {
    super(message);
    this.failureCategory = opts.failureCategory;
    this.failureStage = opts.failureStage;
    this.recoverableError = opts.recoverableError;
    this.httpStatus = opts.httpStatus;
    this.conflictDetected = opts.conflictDetected;
    this.telemetry = opts.telemetry;
  }
}

function isTransientNotionOrNetworkFailure(info?: {
  conflictDetected?: boolean;
  partialDeleteFailure?: boolean;
  httpStatus?: number;
  error?: string;
}): boolean {
  if (!info) return false;
  if (info.conflictDetected || info.partialDeleteFailure) return false;
  if (typeof info.httpStatus === 'number') {
    if (info.httpStatus === 429 || info.httpStatus >= 500) return true;
    if (info.httpStatus >= 400 && info.httpStatus < 500) return false;
  }
  const msg = (info.error || '').toLowerCase();
  return /\b(429|500|502|503|504)\b|timeout|timed out|econnreset|etimedout|eai_again|fetch failed|network|rate limit|temporar|sementara|outage/.test(
    msg
  );
}

async function processSingleReadyToPublishCandidate(params: {
  manuscript: NotionManuscript;
  todayWIB: string;
  mode: 'daily' | 'editorial' | 'editorial-dry-run';
  dryRun?: boolean;
  ignoreDailyLock?: boolean;
  runtimeCfg: RuntimeExecutionConfig;
  mutableCatalog: ExistingArticleSummary[];
  completedDates?: Map<string, CompletedScheduleRecord> | Set<string>;
  heldDraftDates?: Map<string, HeldDraftScheduleRecord> | Set<string>;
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
    completedDates,
    heldDraftDates,
    _testHooks,
  } = params;
  const startedAtMs = Date.now();
  const sleep = _testHooks?.gemini?.sleepFn || defaultSleep;
  let pageLockOwner: string | undefined;
  let dailyLockOwner: string | undefined;
  let recoveryAttempts = 0;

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
            failureCategory: 'lock_contention',
            failureStage: 'manuscript_lock',
            recoverableError: false,
            message: pageLock.reason || `Naskah ${manuscript.title} sedang dikunci worker lain.`,
            dateWIB: todayWIB,
            attempts: 0,
            executionDurationMs: Date.now() - startedAtMs,
          },
        };
      }
      pageLockOwner = pageLock.ownerToken;
    }

    if (!dryRun && !ignoreDailyLock && (completedDates?.has(todayWIB) || heldDraftDates?.has(todayWIB))) {
      return {
        filledTodaySlot: false,
        response: {
          ok: true,
          status: 'skipped_already_published_today',
          message: `Slot publikasi ${todayWIB} sudah terisi. Naskah "${manuscript.title}" dipertahankan di Ready to Publish untuk slot berikutnya.`,
          dateWIB: todayWIB,
          scheduledDate: todayWIB,
          editorialAction: 'publish_ready_manuscript',
          editorialStatus: manuscript.editorialStatus,
          attempts: 0,
          executionDurationMs: Date.now() - startedAtMs,
        },
      };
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
      const nonPubMeta = mapNonPublishedOutcomeToFailureMeta(evalRes.outcome);
      return {
        filledTodaySlot: evalRes.outcome === 'published',
        response: {
          ok: true,
          status: mapOutcomeToRunStatus(evalRes.outcome),
          ...nonPubMeta,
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
      const demoteUpd = await updateNotionManuscriptPage({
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
        expectedLastEditedTime: manuscript.lastEditedTime,
        expectedCurrentEditorialStatuses: ['Ready to Publish'],
        _testHooks: _testHooks?.manuscriptHooks,
      });

      if (!demoteUpd.ok && demoteUpd.conflictDetected) {
        throw new EditorialStepError(
          demoteUpd.error || 'Konflik penyuntingan manual terdeteksi saat menahan naskah Ready to Publish.',
          {
            failureCategory: 'concurrency_conflict',
            failureStage: 'concurrency_guard',
            recoverableError: false,
            conflictDetected: true,
          }
        );
      }

      const nonPubMeta = mapNonPublishedOutcomeToFailureMeta(evalRes.outcome);
      const log = await appendRunLog({
        mode,
        status: mapOutcomeToRunStatus(evalRes.outcome),
        ...nonPubMeta,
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
          ...nonPubMeta,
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
      completedDates,
      heldDraftDates,
    });
    if (p1Conflict?.kind === 'slug') {
      const slugDemote = await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: 'QC Failed / Revision Needed',
        legacyStatus: 'Draft',
        contentSource: evalRes.contentSource,
        qcStatus: 'Failed',
        reviewNotes: [p1Conflict.reason],
        expectedLastEditedTime: manuscript.lastEditedTime,
        expectedCurrentEditorialStatuses: ['Ready to Publish'],
        _testHooks: _testHooks?.manuscriptHooks,
      });
      if (!slugDemote.ok && slugDemote.conflictDetected) {
        throw new EditorialStepError(
          slugDemote.error || 'Konflik penyuntingan manual terdeteksi saat menandai konflik slug.',
          {
            failureCategory: 'concurrency_conflict',
            failureStage: 'concurrency_guard',
            recoverableError: false,
            conflictDetected: true,
          }
        );
      }
      return {
        filledTodaySlot: false,
        response: {
          ok: true,
          status: 'qc_failed_revision_needed',
          failureCategory: 'slug_conflict',
          failureStage: 'qc_hold',
          recoverableError: false,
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

    let snap = await preserveOriginalManuscript(manuscript, {
      dryRun: false,
      _testHooks: _testHooks?.manuscriptHooks,
    });
    if (!snap.conflictDetected && !snap.checksumVerified && isTransientNotionOrNetworkFailure(snap)) {
      recoveryAttempts++;
      await sleep(120);
      snap = await preserveOriginalManuscript(manuscript, {
        dryRun: false,
        _testHooks: _testHooks?.manuscriptHooks,
      });
    }
    if (snap.conflictDetected) {
      throw new EditorialStepError(
        snap.conflictError || 'Konflik penyuntingan manual terdeteksi saat pengarsipan Ready to Publish.',
        {
          failureCategory: 'concurrency_conflict',
          failureStage: 'archive_preservation',
          recoverableError: false,
          conflictDetected: true,
        }
      );
    }
    if (!snap.checksumVerified) {
      throw new EditorialStepError(
        snap.error || 'Verifikasi checksum arsip naskah asli gagal sebelum menerbitkan Ready to Publish.',
        {
          failureCategory: 'technical_error',
          failureStage: 'archive_preservation',
          recoverableError: isTransientNotionOrNetworkFailure(snap),
        }
      );
    }

    const expectedLastEditedTime = snap.verifiedLastEditedTime || manuscript.lastEditedTime;

    let upd = await updateNotionManuscriptPage({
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
      expectedLastEditedTime,
      expectedCurrentEditorialStatuses: ['Ready to Publish'],
      preserveSnapshot: snap.snapshot,
      _testHooks: _testHooks?.manuscriptHooks,
    });

    if (!upd.ok && !upd.conflictDetected && !upd.partialDeleteFailure && isTransientNotionOrNetworkFailure(upd)) {
      recoveryAttempts++;
      await sleep(120);
      upd = await updateNotionManuscriptPage({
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
        expectedLastEditedTime,
        expectedCurrentEditorialStatuses: ['Ready to Publish'],
        preserveSnapshot: snap.snapshot,
        _testHooks: _testHooks?.manuscriptHooks,
      });
    }

    if (!upd.ok) {
      throw new EditorialStepError(
        upd.error || 'Gagal memperbarui halaman Notion untuk Ready to Publish.',
        {
          failureCategory: upd.conflictDetected ? 'concurrency_conflict' : 'technical_error',
          failureStage: upd.conflictDetected ? 'concurrency_guard' : 'notion_staged_publish',
          recoverableError: !upd.conflictDetected && isTransientNotionOrNetworkFailure(upd),
          httpStatus: upd.httpStatus,
          conflictDetected: upd.conflictDetected,
        }
      );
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
      category: evalRes.article.category,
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
      recoveryAttempts,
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
        recoveryAttempts,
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
  } catch (err: any) {
    const errMsg = redactSecrets(err?.message || String(err));
    const failureCategory: EditorialFailureCategory =
      err instanceof EditorialStepError ? err.failureCategory : 'technical_error';
    const failureStage: EditorialFailureStage =
      err instanceof EditorialStepError ? err.failureStage : 'notion_staged_publish';
    const recoverableError: boolean =
      err instanceof EditorialStepError
        ? err.recoverableError
        : isTransientNotionOrNetworkFailure({ error: errMsg });

    const fallbackContentSource: ContentSource =
      manuscript.contentSource === 'Human + AI Edited' || manuscript.contentSource === 'AI Generated'
        ? manuscript.contentSource
        : 'Human Written';

    const log = !dryRun
      ? await appendRunLog({
          mode,
          status: 'failed',
          failureCategory,
          failureStage,
          recoverableError,
          recoveryAttempts,
          contentSource: fallbackContentSource,
          editorialAction: 'publish_ready_manuscript',
          manuscriptPageId: manuscript.pageId,
          editorialStatus: manuscript.editorialStatus || 'Ready to Publish',
          slug: manuscript.slug,
          attempts: 1,
          executionDurationMs: Date.now() - startedAtMs,
          error: errMsg,
          notionPageId: manuscript.pageId,
          storageTarget: 'notion',
          message: `Gagal memproses Ready to Publish "${manuscript.title}" [${failureCategory} / ${failureStage}]: ${errMsg}`,
        })
      : undefined;

    return {
      filledTodaySlot: false,
      response: {
        ok: false,
        status: 'failed',
        failureCategory,
        failureStage,
        recoverableError,
        recoveryAttempts,
        message: log?.message || `Gagal memproses Ready to Publish "${manuscript.title}": ${errMsg}`,
        dateWIB: todayWIB,
        contentSource: 'Human Written',
        editorialAction: 'publish_ready_manuscript',
        editorialStatus: manuscript.editorialStatus || 'Ready to Publish',
        attempts: 1,
        executionDurationMs: Date.now() - startedAtMs,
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
  isInfraRecovery?: boolean;
  budgetMs: number;
  runtimeCfg: RuntimeExecutionConfig;
  mutableCatalog: ExistingArticleSummary[];
  mutableModelStats: Record<string, ModelPerformanceStat>;
  completedDates?: Map<string, CompletedScheduleRecord> | Set<string>;
  heldDraftDates?: Map<string, HeldDraftScheduleRecord> | Set<string>;
  _testHooks?: DailyPublisherTestHooks;
}): Promise<{ filledTodaySlot: boolean; response: DailyPublishResponse }> {
  const {
    manuscript,
    todayWIB,
    mode,
    dryRun = false,
    ignoreDailyLock = false,
    isInfraRecovery = false,
    budgetMs,
    runtimeCfg,
    mutableCatalog,
    mutableModelStats,
    completedDates,
    heldDraftDates,
    _testHooks,
  } = params;

  const startedAtMs = Date.now();
  const sleep = _testHooks?.gemini?.sleepFn || defaultSleep;
  const initialEditorialStatus = manuscript.editorialStatus || 'Ready for AI Edit';
  let pageLockOwner: string | undefined;
  let dailyLockOwner: string | undefined;
  let markedEditingInProgress = false;
  let expectedLastEditedTime = manuscript.lastEditedTime;
  let recoveryAttempts = 0;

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
            failureCategory: 'lock_contention',
            failureStage: 'manuscript_lock',
            recoverableError: false,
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
    let snapshotResult = await preserveOriginalManuscript(manuscript, {
      dryRun,
      _testHooks: _testHooks?.manuscriptHooks,
    });
    if (
      !dryRun &&
      !snapshotResult.conflictDetected &&
      !snapshotResult.checksumVerified &&
      isTransientNotionOrNetworkFailure(snapshotResult) &&
      budgetMs - (Date.now() - startedAtMs) >= 3_000
    ) {
      recoveryAttempts++;
      await sleep(120);
      snapshotResult = await preserveOriginalManuscript(manuscript, {
        dryRun,
        _testHooks: _testHooks?.manuscriptHooks,
      });
    }
    if (snapshotResult.conflictDetected) {
      throw new EditorialStepError(
        snapshotResult.conflictError ||
          'Konflik penyuntingan manual terdeteksi di Notion saat pengarsipan naskah.',
        {
          failureCategory: 'concurrency_conflict',
          failureStage: 'archive_preservation',
          recoverableError: false,
          conflictDetected: true,
        }
      );
    }
    if (!dryRun && !snapshotResult.checksumVerified) {
      throw new EditorialStepError(
        snapshotResult.error ||
          'Verifikasi checksum backup naskah asli gagal sebelum penyuntingan AI.',
        {
          failureCategory: 'technical_error',
          failureStage: 'archive_preservation',
          recoverableError: isTransientNotionOrNetworkFailure(snapshotResult),
        }
      );
    }

    // Accept verified system timestamp ONLY when non-archive content/metadata/status remained identical
    expectedLastEditedTime = snapshotResult.verifiedLastEditedTime || manuscript.lastEditedTime;

    // Mark Editing in Progress cleanly before calling Gemini
    const preservedContentSource: ContentSource =
      manuscript.contentSource === 'Human + AI Edited' ? 'Human + AI Edited' : 'Human Written';
    if (!dryRun) {
      let editingUpd = await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: 'Editing in Progress',
        contentSource: preservedContentSource,
        expectedLastEditedTime,
        expectedCurrentEditorialStatuses: [initialEditorialStatus],
        preserveSnapshot: snapshotResult.snapshot,
        _testHooks: _testHooks?.manuscriptHooks,
      });
      if (
        !editingUpd.ok &&
        !editingUpd.conflictDetected &&
        isTransientNotionOrNetworkFailure(editingUpd) &&
        budgetMs - (Date.now() - startedAtMs) >= 3_000
      ) {
        recoveryAttempts++;
        await sleep(120);
        editingUpd = await updateNotionManuscriptPage({
          manuscript,
          editorialStatus: 'Editing in Progress',
          contentSource: preservedContentSource,
          expectedLastEditedTime,
          expectedCurrentEditorialStatuses: [initialEditorialStatus],
          preserveSnapshot: snapshotResult.snapshot,
          _testHooks: _testHooks?.manuscriptHooks,
        });
      }
      if (!editingUpd.ok) {
        throw new EditorialStepError(
          editingUpd.error || 'Gagal mengunci status Editing in Progress di Notion.',
          {
            failureCategory: editingUpd.conflictDetected ? 'concurrency_conflict' : 'technical_error',
            failureStage: editingUpd.conflictDetected
              ? 'concurrency_guard'
              : 'editing_lock_transition',
            recoverableError:
              !editingUpd.conflictDetected && isTransientNotionOrNetworkFailure(editingUpd),
            httpStatus: editingUpd.httpStatus,
            conflictDetected: editingUpd.conflictDetected,
          }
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
    const aiBudgetMs = Math.max(4_000, budgetMs - (Date.now() - startedAtMs));
    let editRes: EditorialProcessingResult;
    try {
      editRes = await processHumanManuscriptWithAI({
        manuscript,
        existingCatalog: mutableCatalog,
        scheduledDateWIB: todayWIB,
        publishedDateWIB: todayWIB,
        budgetMs: aiBudgetMs,
        modelStats: mutableModelStats,
        dryRun,
        allowAutoPublish: canAutoPublishHuman,
        _testHooks: {
          ..._testHooks?.editorialHooks,
          ...(_testHooks?.gemini ? { gemini: _testHooks.gemini } : {}),
        },
      });
    } catch (aiErr: any) {
      const msg = redactSecrets(aiErr?.message || String(aiErr));
      if (aiErr instanceof GeminiEditorialError) {
        throw new EditorialStepError(msg, {
          failureCategory: 'technical_error',
          failureStage: 'ai_editorial_processing',
          recoverableError: !aiErr.isAuthError,
          httpStatus: aiErr.httpStatus,
          telemetry: aiErr.telemetry,
        });
      }
      throw new EditorialStepError(msg, {
        failureCategory: 'technical_error',
        failureStage: 'ai_editorial_processing',
        recoverableError: isTransientNotionOrNetworkFailure({ error: msg }),
      });
    }

    if (!dryRun && editRes.telemetry?.attempts?.length) {
      const updatedStats = await recordModelAttemptStats(editRes.telemetry.attempts).catch(
        () => mutableModelStats
      );
      Object.assign(mutableModelStats, updatedStats);
    }

    const { sanitizedContentHtml: _omitHtml, ...qcSummary } = editRes.qcOutput.qc;

    if (dryRun) {
      const nonPubMeta = mapNonPublishedOutcomeToFailureMeta(editRes.outcome);
      return {
        filledTodaySlot: editRes.outcome === 'published',
        response: {
          ok: true,
          status: mapOutcomeToRunStatus(editRes.outcome),
          ...nonPubMeta,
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
        completedDates,
        heldDraftDates,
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

    const updatePayload = {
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
      qcStatus: finalOutcome === 'qc_failed_revision_needed' ? ('Failed' as const) : editRes.qcStatus,
      qcNotes: editRes.reviewNotes,
      medicalRiskLevel: editRes.medicalRiskLevel,
      reviewNotes: editRes.reviewNotes,
      aiEditSummary: editRes.aiEditSummary,
      expectedLastEditedTime,
      expectedCurrentEditorialStatuses: ['Editing in Progress'],
      preserveSnapshot: snapshotResult.snapshot,
      replacementBlocks:
        editRes.replacementBlocks.length > 0 ? editRes.replacementBlocks : undefined,
      _testHooks: _testHooks?.manuscriptHooks,
    };

    let upd = await updateNotionManuscriptPage(updatePayload);

    if (
      !upd.ok &&
      !upd.conflictDetected &&
      !upd.partialDeleteFailure &&
      isTransientNotionOrNetworkFailure(upd)
    ) {
      recoveryAttempts++;
      await sleep(120);
      upd = await updateNotionManuscriptPage({
        ...updatePayload,
        ...(upd.stage1And2Completed
          ? {
              replacementBlocks: undefined,
              expectedLastEditedTime: upd.postBlockMutationLastEditedTime,
            }
          : {}),
      });
    }

    if (!upd.ok) {
      if (upd.partialDeleteFailure) {
        // Hold manuscript cleanly for human cleanup rather than overwriting partial blocks or publishing duplicates
        markedEditingInProgress = false;
        await updateNotionManuscriptPage({
          manuscript,
          editorialStatus: 'Pending Editorial Review',
          legacyStatus: 'Draft',
          expectedCurrentEditorialStatuses: ['Editing in Progress'],
          reviewNotes: [
            `Stage 2 penghapusan blok lama tidak lengkap: ${upd.error}. Harap periksa blok duplikat di Notion sebelum menerbitkan ulang.`,
          ],
          _testHooks: _testHooks?.manuscriptHooks,
        }).catch(() => undefined);
        throw new EditorialStepError(
          upd.error || 'Penghapusan blok lama gagal pada Stage 2.',
          {
            failureCategory: 'technical_error',
            failureStage: 'notion_staged_publish',
            recoverableError: false,
            telemetry: editRes.telemetry,
          }
        );
      } else if (upd.conflictDetected) {
        // Do not clobber concurrent manual edits on Notion
        markedEditingInProgress = false;
        throw new EditorialStepError(
          upd.error || 'Konflik penyuntingan manual terdeteksi di Notion.',
          {
            failureCategory: 'concurrency_conflict',
            failureStage: 'concurrency_guard',
            recoverableError: false,
            conflictDetected: true,
            telemetry: editRes.telemetry,
          }
        );
      }
      throw new EditorialStepError(
        upd.error || 'Gagal menyimpan hasil suntingan ke Notion.',
        {
          failureCategory: 'technical_error',
          failureStage: 'notion_staged_publish',
          recoverableError: isTransientNotionOrNetworkFailure(upd),
          httpStatus: upd.httpStatus,
          telemetry: editRes.telemetry,
        }
      );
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
        category: editRes.article.category,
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

    const deferredAfterPassingQc =
      !assignTodaySchedule &&
      (editRes.outcome === 'published' ||
        editRes.outcome === 'ready_to_publish' ||
        (editRes.outcome === 'pending_editorial_review' &&
          !canAutoPublishHuman &&
          editRes.qcOutput.qc.passed &&
          editRes.medicalRiskLevel === 'Low'));

    const runStatus = mapOutcomeToRunStatus(finalOutcome);
    const nonPubMeta = assignTodaySchedule ? {} : mapNonPublishedOutcomeToFailureMeta(finalOutcome);
    const log = await appendRunLog({
      mode,
      scheduledDate: assignTodaySchedule ? todayWIB : undefined,
      publishedDate: assignTodaySchedule ? todayWIB : undefined,
      status: runStatus,
      ...nonPubMeta,
      recoveryAttempts,
      ...(isInfraRecovery && !assignTodaySchedule && !deferredAfterPassingQc
        ? { infraRecoveryAttempt: true }
        : {}),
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
        ...nonPubMeta,
        recoveryAttempts,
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
    let errMsg = redactSecrets(err?.message || String(err));
    let failureCategory: EditorialFailureCategory =
      err instanceof EditorialStepError ? err.failureCategory : 'technical_error';
    let failureStage: EditorialFailureStage =
      err instanceof EditorialStepError ? err.failureStage : 'ai_editorial_processing';
    let recoverableError: boolean =
      err instanceof EditorialStepError
        ? err.recoverableError
        : isTransientNotionOrNetworkFailure({ error: errMsg });
    const telemetry =
      err instanceof EditorialStepError
        ? err.telemetry
        : err instanceof GeminiEditorialError
        ? err.telemetry
        : undefined;
    const httpStatus =
      err instanceof EditorialStepError
        ? err.httpStatus
        : err instanceof GeminiEditorialError
        ? err.httpStatus
        : undefined;

    const rollbackEditorialStatus: EditorialStatus = isInfraRecovery
      ? (initialEditorialStatus as EditorialStatus)
      : 'Ready for AI Edit';
    if (!dryRun && markedEditingInProgress) {
      const priorReviewNotes = (manuscript.reviewNotes || '').trim();
      const transientNote = `Penyuntingan AI tertunda karena gangguan sementara: ${errMsg}`;
      const preservedReviewNotes =
        priorReviewNotes && !priorReviewNotes.includes(errMsg)
          ? [`${priorReviewNotes.slice(0, 600)} | ${transientNote}`]
          : [transientNote];
      let rollbackRes = await updateNotionManuscriptPage({
        manuscript,
        editorialStatus: rollbackEditorialStatus,
        legacyStatus: 'Draft',
        expectedLastEditedTime,
        expectedCurrentEditorialStatuses: ['Editing in Progress'],
        reviewNotes: preservedReviewNotes,
        _testHooks: _testHooks?.manuscriptHooks,
      }).catch((rbErr: any) => ({
        ok: false,
        conflictDetected: false,
        error: rbErr?.message || String(rbErr),
      }));

      if (
        !rollbackRes.ok &&
        !rollbackRes.conflictDetected &&
        isTransientNotionOrNetworkFailure(rollbackRes)
      ) {
        await sleep(100);
        rollbackRes = await updateNotionManuscriptPage({
          manuscript,
          editorialStatus: rollbackEditorialStatus,
          legacyStatus: 'Draft',
          expectedLastEditedTime,
          expectedCurrentEditorialStatuses: ['Editing in Progress'],
          reviewNotes: preservedReviewNotes,
          _testHooks: _testHooks?.manuscriptHooks,
        }).catch(() => rollbackRes);
      }

      if (rollbackRes.conflictDetected) {
        failureCategory = 'concurrency_conflict';
        failureStage = 'concurrency_guard';
        recoverableError = false;
        errMsg = `${errMsg} | Pemulihan status ke ${rollbackEditorialStatus} dibatalkan karena revisi/status baru manusia terdeteksi di Notion.`;
      }
    }

    const log = !dryRun
      ? await appendRunLog({
          mode,
          status: 'failed',
          failureCategory,
          failureStage,
          recoverableError,
          recoveryAttempts,
          ...(isInfraRecovery ? { infraRecoveryAttempt: true } : {}),
          contentSource:
            manuscript.contentSource === 'Human + AI Edited' ? 'Human + AI Edited' : 'Human Written',
          editorialAction: 'process_ready_for_ai_edit',
          manuscriptPageId: manuscript.pageId,
          editorialStatus: initialEditorialStatus,
          slug: manuscript.slug,
          httpStatus,
          attempts: telemetry?.attemptsOnGeneration ?? 1,
          executionDurationMs: Date.now() - startedAtMs,
          error: errMsg,
          notionPageId: manuscript.pageId,
          storageTarget: 'notion',
          message: `Gagal memproses naskah "${manuscript.title}" [${failureCategory} / ${failureStage}]: ${errMsg}`,
        })
      : undefined;

    return {
      filledTodaySlot: false,
      response: {
        ok: false,
        status: 'failed',
        failureCategory,
        failureStage,
        recoverableError,
        recoveryAttempts,
        message: log?.message || `Gagal memproses naskah "${manuscript.title}": ${errMsg}`,
        dateWIB: todayWIB,
        contentSource: 'Human Written',
        editorialAction: 'process_ready_for_ai_edit',
        editorialStatus: initialEditorialStatus,
        attempts: telemetry?.attemptsOnGeneration ?? 1,
        executionDurationMs: Date.now() - startedAtMs,
        telemetry,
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

  const [occupancy, modelStats, logs, allManuscripts] = await Promise.all([
    getScheduleOccupancy(),
    getModelPerformanceStats().catch(() => ({})),
    getRunLogs(100).catch(() => []),
    fetchHumanManuscripts({
      includeStatuses: dryRun
        ? [
            'Ready to Publish',
            'Ready for AI Edit',
            'Editing in Progress',
            'QC Failed / Revision Needed',
            'Pending Editorial Review',
            'Draft - Manual Input',
          ]
        : [
            'Ready to Publish',
            'Ready for AI Edit',
            'Editing in Progress',
            'QC Failed / Revision Needed',
            'Pending Editorial Review',
          ],
      _testHooks: options._testHooks?.manuscriptHooks,
    }),
  ]);

  const mutableCatalog = [...occupancy.enrichedCatalog];
  const mutableModelStats = { ...modelStats };
  const todayAlreadyOccupied =
    occupancy.completed.has(todayWIB) || occupancy.heldDrafts.has(todayWIB);

  const recoverableIds = new Set<string>();
  for (const m of allManuscripts) {
    const eligibility = assessManuscriptInfraRecoveryEligibility(m, logs, now.getTime());
    if (eligibility.eligible) {
      recoverableIds.add(m.pageId);
    }
  }

  let target: NotionManuscript | undefined;
  if (options.pageId) {
    const requested = allManuscripts.find((m) => m.pageId === options.pageId);
    if (
      requested &&
      (dryRun ||
        requested.editorialStatus === 'Ready to Publish' ||
        requested.editorialStatus === 'Ready for AI Edit' ||
        isManuscriptStaleEditing(requested, now.getTime()) ||
        recoverableIds.has(requested.pageId))
    ) {
      target = requested;
    }
  } else {
    const readyToPublishTarget = !todayAlreadyOccupied
      ? allManuscripts.find(
          (m) =>
            m.editorialStatus === 'Ready to Publish' &&
            (!m.targetPublishDate || m.targetPublishDate <= todayWIB)
        )
      : undefined;

    const editQueueCandidates = allManuscripts
      .filter(
        (m) =>
          m.editorialStatus === 'Ready for AI Edit' ||
          isManuscriptStaleEditing(m, now.getTime()) ||
          recoverableIds.has(m.pageId)
      )
      .sort((a, b) => {
        const aPrio = isPriorityIncidentRecoveryPage(a.pageId) ? 0 : recoverableIds.has(a.pageId) ? 1 : 2;
        const bPrio = isPriorityIncidentRecoveryPage(b.pageId) ? 0 : recoverableIds.has(b.pageId) ? 1 : 2;
        if (aPrio !== bPrio) return aPrio - bPrio;
        const tA = a.targetPublishDate || '9999-12-31';
        const tB = b.targetPublishDate || '9999-12-31';
        if (tA !== tB) return tA.localeCompare(tB);
        return a.createdTime.localeCompare(b.createdTime);
      });

    target = readyToPublishTarget || editQueueCandidates[0] || (dryRun ? allManuscripts[0] : undefined);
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
      completedDates: occupancy.completed,
      heldDraftDates: occupancy.heldDrafts,
      _testHooks: options._testHooks,
    });
    return res.response;
  }

  const res = await processSingleReadyForAIEditCandidate({
    manuscript: target,
    todayWIB,
    mode,
    dryRun,
    isInfraRecovery: recoverableIds.has(target.pageId),
    budgetMs: runtimeCfg.generationExecutionBudgetMs,
    runtimeCfg,
    mutableCatalog,
    mutableModelStats,
    completedDates: occupancy.completed,
    heldDraftDates: occupancy.heldDrafts,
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
    getRunLogs(100).catch(() => []),
    getModelPerformanceStats().catch(() => ({})),
  ]);
  const mutableCatalog = [...occupancy.enrichedCatalog];
  const mutableUsedKeywords = [...usedKeywords];
  const mutableModelStats = { ...initialModelStats };

  const hybridEnabled = options._testHooks?.hybridEnabledOverride ?? isHybridEditorialEnabled();
  const totalGenBudgetMs = runtimeCfg.generationExecutionBudgetMs;

  let primaryResult: DailyPublishResponse | null = null;
  let editorialOutcomeNotes: string | undefined;
  const queueAttempts: EditorialQueueAttemptRecord[] = [];
  let lastFailureCategory: EditorialFailureCategory | undefined;
  let lastFailureStage: EditorialFailureStage | undefined;

  // Hybrid Phase 2 Priority Queue (ONLY active when feature flag HYBRID_EDITORIAL_ENABLED === 'true')
  const todaySlotOpen =
    Boolean(options.ignoreDailyLock) ||
    (!occupancy.completed.has(todayWIB) && !occupancy.heldDrafts.has(todayWIB));

  if (hybridEnabled && !options.forceKeyword && todaySlotOpen) {
    try {
      const candidates = await fetchHumanManuscripts({
        includeStatuses: [
          'Ready to Publish',
          'Ready for AI Edit',
          'Editing in Progress',
          'QC Failed / Revision Needed',
          'Pending Editorial Review',
        ],
        _testHooks: options._testHooks?.manuscriptHooks,
      });

      const recoverableIds = new Set<string>();
      for (const m of candidates) {
        const eligibility = assessManuscriptInfraRecoveryEligibility(m, logs, now.getTime());
        if (eligibility.eligible) {
          recoverableIds.add(m.pageId);
        }
      }

      // Priority 1: Try eligible Ready to Publish human-written/edited articles in deterministic order
      const readyToPublishQueue = candidates.filter(
        (m) =>
          m.editorialStatus === 'Ready to Publish' &&
          (!m.targetPublishDate || m.targetPublishDate <= todayWIB)
      );

      for (const readyToPublishCandidate of readyToPublishQueue) {
        const p1 = await processSingleReadyToPublishCandidate({
          manuscript: readyToPublishCandidate,
          todayWIB,
          mode: options.dryRun ? 'editorial-dry-run' : 'daily',
          dryRun: options.dryRun,
          ignoreDailyLock: options.ignoreDailyLock,
          runtimeCfg,
          mutableCatalog,
          completedDates: options.ignoreDailyLock ? undefined : occupancy.completed,
          heldDraftDates: options.ignoreDailyLock ? undefined : occupancy.heldDrafts,
          _testHooks: options._testHooks,
        });
        queueAttempts.push({
          pageId: readyToPublishCandidate.pageId,
          title: readyToPublishCandidate.title,
          editorialAction: 'publish_ready_manuscript',
          outcome: p1.filledTodaySlot ? 'published' : p1.response.status,
          failureCategory: p1.response.failureCategory,
          failureStage: p1.response.failureStage,
          recoverableError: p1.response.recoverableError,
          recoveredViaRetry: Boolean((p1.response.recoveryAttempts || 0) > 0),
          message: p1.response.message,
        });
        if (p1.filledTodaySlot) {
          primaryResult = {
            ...p1.response,
            queueAttempts,
          };
          break;
        }
        lastFailureCategory = p1.response.failureCategory ?? lastFailureCategory;
        lastFailureStage = p1.response.failureStage ?? lastFailureStage;
        editorialOutcomeNotes = p1.response.message;
      }

      // Priority 2: Ordered progression across recoverable infra-held manuscripts & Ready for AI Edit manuscripts
      // while ALWAYS reserving enough runtime budget for Priority 3 AI fallback
      if (!primaryResult) {
        const minAiFallbackReserveMs = Math.min(
          35_000,
          Math.max(12_000, Math.floor(totalGenBudgetMs * 0.32))
        );
        const minEditBudget = Math.min(
          25_000,
          Math.max(15_000, Math.floor(totalGenBudgetMs * 0.45))
        );
        const maxHumanQueueAttempts = 5;

        const readyForEditAll = candidates.filter(
          (m) =>
            m.editorialStatus === 'Ready for AI Edit' ||
            isManuscriptStaleEditing(m, now.getTime()) ||
            recoverableIds.has(m.pageId)
        );
        const sortBucket = (list: NotionManuscript[]) =>
          [...list].sort((a, b) => {
            const aPrio = isPriorityIncidentRecoveryPage(a.pageId)
              ? 0
              : recoverableIds.has(a.pageId)
              ? 1
              : 2;
            const bPrio = isPriorityIncidentRecoveryPage(b.pageId)
              ? 0
              : recoverableIds.has(b.pageId)
              ? 1
              : 2;
            if (aPrio !== bPrio) return aPrio - bPrio;
            const tA = a.targetPublishDate || '9999-12-31';
            const tB = b.targetPublishDate || '9999-12-31';
            if (tA !== tB) return tA.localeCompare(tB);
            return a.createdTime.localeCompare(b.createdTime);
          });
        const dueTodayOrFlexible = sortBucket(
          readyForEditAll.filter((m) => !m.targetPublishDate || m.targetPublishDate <= todayWIB)
        );
        const scheduledFuture = sortBucket(
          readyForEditAll.filter((m) => Boolean(m.targetPublishDate && m.targetPublishDate > todayWIB))
        );
        const orderedReadyForEditQueue = [...dueTodayOrFlexible, ...scheduledFuture].slice(
          0,
          maxHumanQueueAttempts
        );

        for (let idx = 0; idx < orderedReadyForEditQueue.length; idx++) {
          const candidate = orderedReadyForEditQueue[idx];
          const isInfraRecoveryCandidate = recoverableIds.has(candidate.pageId);
          const remainingTotal = totalGenBudgetMs - (Date.now() - overallStartedAt);
          const remainingForHumanQueue = remainingTotal - minAiFallbackReserveMs;

          if (remainingForHumanQueue < minEditBudget) {
            lastFailureStage = 'queue_budget_guard';
            editorialOutcomeNotes = `${
              editorialOutcomeNotes ? `${editorialOutcomeNotes} | ` : ''
            }Sisa budget runtime (${Math.max(0, remainingTotal)}ms) dicadangkan untuk AI fallback agar edisi ${todayWIB} tetap terbit.`;
            break;
          }

          const remainingQueuedCount = orderedReadyForEditQueue.length - idx;
          const p2Budget =
            remainingQueuedCount > 1
              ? Math.min(
                  remainingForHumanQueue,
                  Math.max(minEditBudget, Math.floor(remainingForHumanQueue * 0.6))
                )
              : Math.min(remainingForHumanQueue, Math.max(minEditBudget, Math.floor(totalGenBudgetMs * 0.5)));

          const p2 = await processSingleReadyForAIEditCandidate({
            manuscript: candidate,
            todayWIB,
            mode: options.dryRun ? 'editorial-dry-run' : 'daily',
            dryRun: options.dryRun,
            ignoreDailyLock: options.ignoreDailyLock,
            isInfraRecovery: isInfraRecoveryCandidate,
            budgetMs: p2Budget,
            runtimeCfg,
            mutableCatalog,
            mutableModelStats,
            completedDates: options.ignoreDailyLock ? undefined : occupancy.completed,
            heldDraftDates: options.ignoreDailyLock ? undefined : occupancy.heldDrafts,
            _testHooks: options._testHooks,
          });
          queueAttempts.push({
            pageId: candidate.pageId,
            title: candidate.title,
            editorialAction: 'process_ready_for_ai_edit',
            outcome: p2.filledTodaySlot ? 'published' : p2.response.status,
            failureCategory: p2.response.failureCategory,
            failureStage: p2.response.failureStage,
            recoverableError: p2.response.recoverableError,
            recoveredViaRetry: Boolean((p2.response.recoveryAttempts || 0) > 0),
            infraRecoveryAttempt: isInfraRecoveryCandidate,
            message: p2.response.message,
          });

          if (p2.filledTodaySlot) {
            primaryResult = {
              ...p2.response,
              queueAttempts,
            };
            break;
          }
          lastFailureCategory = p2.response.failureCategory ?? lastFailureCategory;
          lastFailureStage = p2.response.failureStage ?? lastFailureStage;
          editorialOutcomeNotes = p2.response.message;
        }
      }
    } catch (hybridErr: any) {
      // Strict error isolation: Hybrid human manuscript failure MUST NOT block Priority 3 AI fallback
      lastFailureCategory = 'technical_error';
      lastFailureStage = 'ai_editorial_processing';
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
    if (queueAttempts.length > 0) {
      primaryResult.queueAttempts = queueAttempts;
    }
    if (lastFailureCategory && !primaryResult.failureCategory) {
      primaryResult.failureCategory = lastFailureCategory;
    }
    if (lastFailureStage && !primaryResult.failureStage) {
      primaryResult.failureStage = lastFailureStage;
    }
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

