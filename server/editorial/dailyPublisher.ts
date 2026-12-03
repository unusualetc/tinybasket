import { getTodayDateWIB } from '../../src/lib/articleSort.ts';
import { contentProvider } from '../../src/lib/notion.ts';
import { generateArticleWithGemini } from './articleGenerator.ts';
import { selectNextKeywordStrategy } from './keywordStrategy.ts';
import {
  appendRunLog,
  checkAndAcquireDailyPublishLock,
  getAutomationSettings,
  getExistingCatalogSummaries,
  getUsedKeywords,
  markDailyPublishCompleted,
  markKeywordUsed,
  persistArticleToCMS,
  releaseDailyPublishLock,
  type AutomationRunLog,
} from './persistenceStore.ts';
import { runArticleQualityControl, type QualityControlResult } from './qualityControl.ts';

export interface DailyPublishOptions {
  ignoreToggle?: boolean;
  ignoreDailyLock?: boolean;
  dryRun?: boolean;
  forceKeyword?: string;
}

export interface DailyPublishResponse {
  ok: boolean;
  status: AutomationRunLog['status'];
  message: string;
  dateWIB: string;
  attempts: number;
  article?: {
    title: string;
    slug: string;
    category: string;
    publishedDate: string;
    status: 'Published' | 'Draft';
    wordCount: number;
    focusKeyword?: string;
    notionPageId?: string;
    storageTarget?: string;
  };
  qc?: Omit<QualityControlResult, 'sanitizedContentHtml'>;
  deployHookTriggered?: boolean;
  log?: AutomationRunLog;
}

const MAX_ATTEMPTS = 2;
const RETRY_TIME_BUDGET_MS = 38000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function triggerOptionalDeployHook(): Promise<boolean> {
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

export async function runDailyAutoPublish(
  options: DailyPublishOptions = {}
): Promise<DailyPublishResponse> {
  const startedAtMs = Date.now();
  const todayWIB = getTodayDateWIB();
  let lockAcquired = false;

  try {
    // 1. Check automation toggle setting
    const settings = await getAutomationSettings();
    if (!settings.enabled && !options.ignoreToggle) {
      const log = await appendRunLog({
        status: 'skipped_disabled',
        attempts: 0,
        message: 'Publikasi otomatis sedang dinonaktifkan melalui pengaturan.',
      });
      return {
        ok: true,
        status: 'skipped_disabled',
        message: log.message,
        dateWIB: todayWIB,
        attempts: 0,
        log,
      };
    }

    // 2. Acquire daily lock & enforce strictly <= 1 Published article per WIB calendar day
    if (!options.ignoreDailyLock && !options.dryRun) {
      const lock = await checkAndAcquireDailyPublishLock(todayWIB);
      if (!lock.locked) {
        const log = await appendRunLog({
          status: 'skipped_already_published_today',
          slug: lock.existingSlug,
          attempts: 0,
          message:
            lock.reason ||
            `Sudah ada artikel yang terbit hari ini (${todayWIB} WIB). Publikasi ganda dicegah.`,
        });
        return {
          ok: true,
          status: 'skipped_already_published_today',
          message: log.message,
          dateWIB: todayWIB,
          attempts: 0,
          log,
        };
      }
      lockAcquired = true;
    }

    // 3. Gather existing articles & select non-cannibalizing researched keyword
    const [existingCatalog, usedKeywords] = await Promise.all([
      getExistingCatalogSummaries(),
      getUsedKeywords(),
    ]);

    const brief = await selectNextKeywordStrategy(
      existingCatalog,
      usedKeywords,
      options.forceKeyword
    );

    if (!brief) {
      const log = await appendRunLog({
        status: 'skipped_no_unique_keyword',
        attempts: 0,
        message:
          'Seluruh keyword pada antrean saat ini sudah tercakup. Tambahkan topik baru ke antrean riset untuk mencegah cannibalization.',
      });
      return {
        ok: true,
        status: 'skipped_no_unique_keyword',
        message: log.message,
        dateWIB: todayWIB,
        attempts: 0,
        log,
      };
    }

    // 4. Generate + Quality Control loop with retry & exponential backoff
    let lastError: string | undefined;
    let qcFeedbackForRetry: string[] | undefined;
    let latestCandidate:
      | {
          article: Awaited<ReturnType<typeof generateArticleWithGemini>>['article'];
          qc: QualityControlResult;
        }
      | null = null;

    let attempts = 0;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      attempts = attempt;
      try {
        const { article, references } = await generateArticleWithGemini({
          brief,
          existingArticles: existingCatalog,
          qcRetryFeedback: qcFeedbackForRetry,
        });

        const qc = runArticleQualityControl({
          article,
          references,
          existingCatalog,
        });

        latestCandidate = {
          article: {
            ...article,
            contentHtml: qc.sanitizedContentHtml,
            wordCount: qc.wordCount,
            qcStatus: qc.passed ? 'passed' : 'draft_review',
            qcNotes: qc.failures.length > 0 ? qc.failures : qc.warnings,
            status: qc.saveAsStatus,
          },
          qc,
        };

        if (qc.passed) {
          break;
        }

        // Unverified medical claim must ALWAYS be stored as Draft for editorial review
        if (qc.requiresMedicalReview && attempt === MAX_ATTEMPTS) {
          break;
        }

        qcFeedbackForRetry = qc.failures;
        if (attempt < MAX_ATTEMPTS && Date.now() - startedAtMs < RETRY_TIME_BUDGET_MS) {
          await sleep(400 * attempt);
        } else {
          break;
        }
      } catch (err: any) {
        lastError = err?.message || String(err);
        if (attempt < MAX_ATTEMPTS && Date.now() - startedAtMs < RETRY_TIME_BUDGET_MS) {
          await sleep(600 * attempt);
        } else {
          break;
        }
      }
    }

    // 5. Handle complete generation failure after retries
    if (!latestCandidate) {
      const log = await appendRunLog({
        status: 'failed',
        topic: brief.category,
        focusKeyword: brief.focusKeyword,
        keywordSource: brief.researchSource,
        attempts,
        error: lastError || 'Gagal menghasilkan artikel setelah beberapa kali percobaan.',
        message: `Gagal menjalankan generasi artikel: ${lastError || 'Unknown error'}`,
      });
      return {
        ok: false,
        status: 'failed',
        message: log.message,
        dateWIB: todayWIB,
        attempts,
        log,
      };
    }

    const { article, qc } = latestCandidate;
    const { sanitizedContentHtml: _omitHtml, ...qcSummary } = qc;

    // Dry run returns full generated + QC output without writing CMS or locks
    if (options.dryRun) {
      return {
        ok: true,
        status: qc.passed ? 'published' : 'saved_as_draft_qc_failed',
        message: qc.passed
          ? `[Dry Run] Artikel lolos Quality Control (${qc.wordCount} kata) dan siap dipublikasikan.`
          : `[Dry Run] Artikel tidak lolos Quality Control dan akan disimpan sebagai Draft: ${qc.failures.join('; ')}`,
        dateWIB: todayWIB,
        attempts,
        article: {
          title: article.title,
          slug: article.slug,
          category: article.category,
          publishedDate: article.publishedDate,
          status: qc.saveAsStatus,
          wordCount: qc.wordCount,
          focusKeyword: article.focusKeyword,
        },
        qc: qcSummary,
      };
    }

    // 6. Persist to CMS (Published if QC passed, Draft if QC failed)
    const persistRes = await persistArticleToCMS(
      article,
      qc.saveAsStatus,
      qc.passed ? qc.warnings : qc.failures
    );

    if (!persistRes.success) {
      const log = await appendRunLog({
        status: 'failed',
        topic: brief.category,
        focusKeyword: brief.focusKeyword,
        keywordSource: brief.researchSource,
        slug: article.slug,
        wordCount: qc.wordCount,
        attempts,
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
        dateWIB: todayWIB,
        attempts,
        qc: qcSummary,
        log,
      };
    }

    await markKeywordUsed(brief.focusKeyword);

    if (qc.saveAsStatus === 'Published') {
      await markDailyPublishCompleted(todayWIB, article.slug);
      contentProvider.clearCache();
      const deployHookTriggered = await triggerOptionalDeployHook();

      const log = await appendRunLog({
        status: 'published',
        topic: brief.category,
        focusKeyword: brief.focusKeyword,
        keywordSource: brief.researchSource,
        slug: article.slug,
        wordCount: qc.wordCount,
        attempts,
        qcPassed: true,
        qcWarnings: qc.warnings,
        notionPageId: persistRes.notionPageId,
        storageTarget: persistRes.storageTarget,
        message: `Berhasil menerbitkan artikel "${article.title}" (${qc.wordCount} kata) ke ${persistRes.storageTarget}.`,
      });

      return {
        ok: true,
        status: 'published',
        message: log.message,
        dateWIB: todayWIB,
        attempts,
        article: {
          title: article.title,
          slug: article.slug,
          category: article.category,
          publishedDate: article.publishedDate,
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

    // QC failed -> saved safely as Draft
    const log = await appendRunLog({
      status: 'saved_as_draft_qc_failed',
      topic: brief.category,
      focusKeyword: brief.focusKeyword,
      keywordSource: brief.researchSource,
      slug: article.slug,
      wordCount: qc.wordCount,
      attempts,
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
      dateWIB: todayWIB,
      attempts,
      article: {
        title: article.title,
        slug: article.slug,
        category: article.category,
        publishedDate: article.publishedDate,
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
    const errMsg = err?.message || String(err);
    const log = await appendRunLog({
      status: 'failed',
      attempts: 1,
      error: errMsg,
      message: `Error tak terduga pada pipeline publikasi harian: ${errMsg}`,
    });
    return {
      ok: false,
      status: 'failed',
      message: log.message,
      dateWIB: todayWIB,
      attempts: 1,
      log,
    };
  } finally {
    if (lockAcquired) {
      await releaseDailyPublishLock(todayWIB);
    }
  }
}
