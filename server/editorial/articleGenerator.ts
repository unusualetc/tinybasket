import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Article, ArticleReference } from '../../src/lib/articlesData.ts';
import { getTodayDateWIB } from '../../src/lib/articleSort.ts';
import { detectMentionedProductSlugs } from '../../src/lib/notion.ts';
import { articleStockImages } from '../../src/data/articleStockImages.ts';
import type { KeywordBrief } from './keywordStrategy.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';
import { isTrustedReferenceUrl, sanitizeEditorialHtml } from './qualityControl.ts';
import {
  buildVerifiedLinkCatalog,
  validateAndSanitizeInternalLinks,
} from './internalLinkRegistry.ts';

export interface EditorialModelSpec {
  model: string;
  role: 'primary' | 'fallback';
  family: 'Flash' | 'Flash Lite';
  freeTierCompatible: true;
  thinkingLevel?: ThinkingLevel;
}

export interface ModelPerformanceStat {
  model: string;
  successCount: number;
  failureCount: number;
  consecutiveFailures: number;
  avgLatencyMs: number;
  lastLatencyMs?: number;
  lastHttpStatus?: number;
  lastSuccessAtIso?: string;
  lastFailureAtIso?: string;
}

export interface RuntimeExecutionConfig {
  maxDurationSeconds: number;
  maxDurationMs: number;
  postGenerationReserveMs: number;
  generationExecutionBudgetMs: number;
  defaultPerModelTimeoutMs: number;
  lockTtlSeconds: number;
  fluidComputeConfigured: boolean;
}

/**
 * Resolves runtime execution limits without any hardcoded 51s ceiling.
 * Uses Vercel Fluid Compute maxDuration (300s on Hobby, overridable via EDITORIAL_MAX_DURATION_SEC)
 * while always reserving dedicated headroom for QC, Notion CMS storage, and logging.
 */
export function resolveRuntimeExecutionConfig(
  maxDurationOverrideSec?: number
): RuntimeExecutionConfig {
  const envRaw = Number(
    maxDurationOverrideSec ??
      (process.env.EDITORIAL_MAX_DURATION_SEC ||
        process.env.VERCEL_FUNCTION_MAX_DURATION_SEC ||
        300)
  );
  const maxDurationSeconds =
    Number.isFinite(envRaw) && envRaw > 0
      ? Math.max(45, Math.min(300, Math.round(envRaw)))
      : 300;
  const maxDurationMs = maxDurationSeconds * 1000;
  const postGenerationReserveMs = maxDurationMs >= 120_000 ? 22_000 : 14_000;
  const generationExecutionBudgetMs = Math.max(
    20_000,
    maxDurationMs - postGenerationReserveMs
  );
  const defaultPerModelTimeoutMs = resolvePerModelTimeoutMs(
    generationExecutionBudgetMs
  );
  const lockTtlSeconds = Math.max(360, maxDurationSeconds + 60);

  return {
    maxDurationSeconds,
    maxDurationMs,
    postGenerationReserveMs,
    generationExecutionBudgetMs,
    defaultPerModelTimeoutMs,
    lockTtlSeconds,
    fluidComputeConfigured: maxDurationSeconds >= 300,
  };
}

/**
 * Selects per-model timeout in the 25–30s range when the runtime budget allows,
 * scaling proportionally for smaller explicit test budgets.
 */
export function resolvePerModelTimeoutMs(remainingGenerationBudgetMs: number): number {
  if (remainingGenerationBudgetMs >= 90_000) return 30_000;
  if (remainingGenerationBudgetMs >= 45_000) return 27_000;
  if (remainingGenerationBudgetMs >= 30_000) return 25_000;
  return Math.max(8_000, Math.floor(remainingGenerationBudgetMs * 0.6));
}

export const PRIMARY_EDITORIAL_MODEL = 'gemini-3.5-flash-lite';

/**
 * Official Free-Tier Gemini Flash / Flash Lite models (no billing / paid-only models).
 * - gemini-3.5-flash-lite: Primary model (proven reliable & fast in production)
 * - gemini-flash-lite-latest: Official Flash Lite latest alias (Free Tier)
 * - gemini-3.1-flash-lite: Official Flash Lite model (Free Tier)
 * - gemini-3.8-flash: Official Flash model (Free Tier)
 * - gemini-4-hydrogen: Fallback Flash-class model (Free Tier)
 */
export const EDITORIAL_MODEL_CANDIDATES: readonly EditorialModelSpec[] = [
  {
    model: 'gemini-3.5-flash-lite',
    role: 'primary',
    family: 'Flash Lite',
    freeTierCompatible: true,
  },
  {
    model: 'gemini-flash-lite-latest',
    role: 'fallback',
    family: 'Flash Lite',
    freeTierCompatible: true,
  },
  {
    model: 'gemini-3.1-flash-lite',
    role: 'fallback',
    family: 'Flash Lite',
    freeTierCompatible: true,
    thinkingLevel: ThinkingLevel.LOW,
  },
  {
    model: 'gemini-3.8-flash',
    role: 'fallback',
    family: 'Flash',
    freeTierCompatible: true,
  },
  {
    model: 'gemini-4-hydrogen',
    role: 'fallback',
    family: 'Flash',
    freeTierCompatible: true,
    thinkingLevel: ThinkingLevel.LOW,
  },
] as const;

export const FALLBACK_EDITORIAL_MODELS: readonly string[] = EDITORIAL_MODEL_CANDIDATES
  .filter((c) => c.model !== PRIMARY_EDITORIAL_MODEL)
  .map((c) => c.model);

/**
 * Prioritizes models based on live success rate, consecutive failures, and actual latency.
 * Keeps `gemini-3.5-flash-lite` as primary unless it recently suffered repeated failures
 * while a proven low-latency fallback is healthy; ranks fallbacks by health + latency.
 */
export function prioritizeEditorialModels(
  candidates: readonly EditorialModelSpec[],
  stats?: Record<string, ModelPerformanceStat>,
  nowMs: number = Date.now()
): EditorialModelSpec[] {
  if (!stats || Object.keys(stats).length === 0) {
    return [...candidates];
  }

  const COOLDOWN_WINDOW_MS = 10 * 60 * 1000;
  const baseOrder = new Map<string, number>(candidates.map((c, idx) => [c.model, idx]));

  const isInRecentFailureCooldown = (stat?: ModelPerformanceStat): boolean => {
    if (!stat || stat.consecutiveFailures < 2 || !stat.lastFailureAtIso) return false;
    const failMs = Date.parse(stat.lastFailureAtIso);
    if (Number.isNaN(failMs)) return false;
    return nowMs - failMs <= COOLDOWN_WINDOW_MS;
  };

  const computeScore = (spec: EditorialModelSpec): number => {
    const stat = stats[spec.model];
    const basePenalty = (baseOrder.get(spec.model) ?? 10) * 5;
    if (!stat) {
      // Untested candidate: stays in default position behind healthy proven models,
      // ahead of models currently failing repeatedly
      return 500 + basePenalty;
    }

    const total = stat.successCount + stat.failureCount;
    const successRate = (stat.successCount + 1) / (total + 2);
    const healthyBonus = stat.consecutiveFailures === 0 && stat.successCount > 0 ? 1000 : 0;
    const primaryBonus =
      spec.model === PRIMARY_EDITORIAL_MODEL && !isInRecentFailureCooldown(stat) ? 350 : 0;
    const latencyBonus =
      stat.avgLatencyMs > 0 ? Math.max(0, 120 - Math.round(stat.avgLatencyMs / 250)) : 0;
    const failurePenalty =
      stat.consecutiveFailures * 400 +
      (isInRecentFailureCooldown(stat) ? 600 : 0) +
      (stat.lastHttpStatus === 503 && stat.consecutiveFailures > 0 ? 250 : 0);

    return (
      healthyBonus +
      primaryBonus +
      Math.round(successRate * 300) +
      latencyBonus -
      failurePenalty -
      basePenalty
    );
  };

  return [...candidates].sort((a, b) => computeScore(b) - computeScore(a));
}

export interface ModelAttemptTelemetry {
  attempt: number;
  model: string;
  role: 'primary' | 'fallback';
  outcome: 'success' | 'failed' | 'skipped';
  httpStatus?: number;
  retryCountOnModel?: number;
  retryAfterMs?: number;
  backoffMs?: number;
  durationMs: number;
  error?: string;
}

export interface ModelAvailabilityCheck {
  model: string;
  role: 'primary' | 'fallback';
  family: 'Flash' | 'Flash Lite';
  freeTierCompatible: boolean;
  available: boolean;
  verificationMethod: 'live_api' | 'cached_api' | 'allowlist';
  reason?: string;
}

export interface GenerationTelemetry {
  primaryModel: string;
  fallbackModels: string[];
  prioritizedOrder: string[];
  modelUsed?: string;
  lastAttemptedModel?: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
  httpStatus?: number;
  retryCount: number;
  attemptsOnGeneration: number;
  executionDurationMs: number;
  runtimeBudgetMs: number;
  perModelTimeoutMs: number;
  verifiedModels: ModelAvailabilityCheck[];
  attempts: ModelAttemptTelemetry[];
}

export class GeminiEditorialError extends Error {
  httpStatus?: number;
  isAuthError: boolean;
  telemetry: GenerationTelemetry;

  constructor(
    message: string,
    opts: {
      httpStatus?: number;
      isAuthError?: boolean;
      telemetry: GenerationTelemetry;
    }
  ) {
    super(message);
    this.name = 'GeminiEditorialError';
    this.httpStatus = opts.httpStatus;
    this.isAuthError = Boolean(opts.isAuthError);
    this.telemetry = opts.telemetry;
  }
}

export interface GeminiTestHooks {
  generateContentFn?: (params: {
    model: string;
    contents: string;
    config: Record<string, any>;
  }) => Promise<{ text?: string }>;
  verifyModelFn?: (model: string) => Promise<{ available: boolean; reason?: string; httpStatus?: number }>;
  sleepFn?: (ms: number) => Promise<void>;
  randomFn?: () => number;
  perCallTimeoutMs?: number;
  skipLiveVerification?: boolean;
  modelStats?: Record<string, ModelPerformanceStat>;
}

const MODEL_AVAILABILITY_TTL_MS = 15 * 60 * 1000;
const modelAvailabilityCache = new Map<
  string,
  { available: boolean; reason?: string; checkedAtMs: number }
>();

/**
 * Redacts API keys, Bearer tokens, Notion/Upstash secrets, and query credentials from logs/errors.
 */
export function redactSecrets(raw?: string): string {
  if (!raw) return '';
  let out = String(raw);

  const envSecrets = [
    process.env.GEMINI_API_KEY,
    process.env.VITE_GEMINI_API_KEY,
    process.env.NOTION_API_KEY,
    process.env.KV_REST_API_TOKEN,
    process.env.UPSTASH_REDIS_REST_TOKEN,
    process.env.CRON_SECRET,
    process.env.ADMIN_API_SECRET,
    process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
    process.env.GOOGLE_ADS_CLIENT_SECRET,
    process.env.GOOGLE_ADS_REFRESH_TOKEN,
  ]
    .map((v) => (v || '').trim())
    .filter((v) => v.length >= 6);

  for (const secret of envSecrets) {
    out = out.split(secret).join('[REDACTED]');
  }

  out = out
    .replace(/AIza[0-9A-Za-z_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/(?:ntn_|secret_)[0-9A-Za-z_-]{12,}/g, '[REDACTED_TOKEN]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:key|token|secret|api_key|apikey)=)[^&\s"']+/gi, '$1[REDACTED]');

  return out;
}

export const OFFICIAL_COVER_ASSETS: Record<
  string,
  { path: string; description: string }
> = {
  nutrisi_besi: {
    path: articleStockImages.nutrisiZatBesi,
    description: 'Semangkuk hidangan sup daging dan sayuran hangat kaya zat besi untuk MPASI bayi',
  },
  omega_otak: {
    path: articleStockImages.omegaIkanKembung,
    description: 'Menu ikan segar bergizi kaya Omega-3 dan DHA untuk perkembangan otak bayi',
  },
  albumin_tulang: {
    path: articleStockImages.albuminKalsiumIkan,
    description: 'Ikan segar alami sumber protein albumin dan kalsium untuk pertumbuhan tulang bayi',
  },
  bubur_santan: {
    path: articleStockImages.resepBuburSantan,
    description: 'Semangkuk bubur MPASI lembut bergizi dengan tekstur halus untuk bayi usia 6 bulan',
  },
  nasi_tim: {
    path: articleStockImages.resepNasiTim,
    description: 'Semangkuk nasi tim hangat dengan sayuran segar untuk bayi usia 8 bulan ke atas',
  },
  bola_nasi: {
    path: articleStockImages.resepBolaNasi,
    description: 'Si kecil menikmati finger food bergizi dengan ceria di kursi makan bayi',
  },
  tekstur_bayi: {
    path: articleStockImages.teksturRenyah,
    description: 'Bayi belajar mengenal tekstur makanan pendamping ASI secara bertahap dan aman',
  },
  responsive_feed: {
    path: articleStockImages.responsiveFeeding,
    description: 'Suasana tenang saat Bunda mendampingi si kecil makan dengan pendekatan responsive feeding',
  },
  meja_makan: {
    path: articleStockImages.mejaMakanKeluarga,
    description: 'Momen hangat keluarga menikmati makanan tanpa distraksi layar di meja makan',
  },
  dapur_higienis: {
    path: articleStockImages.standarDapur,
    description: 'Proses memasak kaldu dan bahan pangan alami segar secara higienis di dapur',
  },
  ide_padu_padan: {
    path: articleStockImages.variasiMenu,
    description: 'Ide padu padan menu MPASI harian bernutrisi seimbang untuk variasi rasa si kecil',
  },
  cara_simpan_stok: {
    path: articleStockImages.foodPrep,
    description: 'Persiapan bahan pangan segar dan food prep mingguan yang bersih serta higienis',
  },
};

const PRODUCT_LINK_GUIDE = [
  { slug: 'abon-ayam', name: 'Abon Bayi Ayam Kampung (6 bulan+)', focus: 'serat halus selembut kapas untuk awal MPASI 6M+' },
  { slug: 'abon-ikan-lele', name: 'Abon Bayi Ikan Lele (6 bulan+)', focus: 'protein ikan air tawar berserat halus mudah lumer' },
  { slug: 'kremesan-ikan-kembung', name: 'Kremesan Bayi Ikan Kembung (8 bulan+)', focus: 'tinggi Omega-3 DHA & EPA dari ikan kembung lokal' },
  { slug: 'kremesan-hati-ayam', name: 'Kremesan Bayi Hati Ayam (8 bulan+)', focus: 'kaya zat besi heme untuk cegah anemia' },
  { slug: 'kremesan-daging-sapi', name: 'Kremesan Bayi Daging Sapi (8 bulan+)', focus: 'protein hewani padat kalori & zat besi' },
  { slug: 'kremesan-otak-sapi', name: 'Kremesan Bayi Otak Sapi (8 bulan+)', focus: 'lemak esensial BB booster dan nutrisi otak' },
  { slug: 'kremesan-teri-nasi', name: 'Kremesan Bayi Teri Nasi (8 bulan+)', focus: 'sumber kalsium & fosfor alami untuk tulang dan gigi' },
  { slug: 'kremesan-ikan-gabus', name: 'Kremesan Bayi Ikan Gabus (8 bulan+)', focus: 'tinggi albumin alami untuk regenerasi sel & imunitas' },
  { slug: 'kremesan-ikan-tenggiri', name: 'Kremesan Bayi Ikan Tenggiri (8 bulan+)', focus: 'protein laut gurih alami & asam amino lengkap' },
  { slug: 'kremesan-ayam-kampung', name: 'Kremesan Bayi Ayam Kampung (8 bulan+)', focus: 'kaldu ayam kampung asli ramah di lidah bayi' },
  { slug: 'kremesan-bebek', name: 'Kremesan Bayi Daging Bebek (8 bulan+)', focus: 'padat energi & zinc untuk variasi rasa' },
  { slug: 'kremesan-ikan-lele', name: 'Kremesan Bayi Ikan Lele (8 bulan+)', focus: 'renyah lumer kaya fosfor & vitamin B12' },
];

interface GeneratedArticlePayload {
  title: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  coverImageKey: string;
  coverImageAlt: string;
  highlightedTip: string;
  tags: string[];
  sections: Array<{
    headingH2: string;
    paragraphs: string[];
    bullets?: string[];
    subSections?: Array<{
      headingH3: string;
      paragraphs: string[];
    }>;
  }>;
  closingQuote: string;
  references: Array<{
    title: string;
    organization: string;
    url: string;
  }>;
  internalLinksUsed?: string[];
}

export function createServerGeminiClient(): GoogleGenAI {
  if ((process.env.VITE_GEMINI_API_KEY || '').trim()) {
    console.warn(
      '[SecurityNotice] VITE_GEMINI_API_KEY terdeteksi di environment. Pastikan kunci API Gemini hanya disimpan di GEMINI_API_KEY (tanpa prefix VITE_) agar tidak berisiko terekspos ke bundle client.'
    );
  }
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di server-side environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterHeader(rawHeader: unknown): number | undefined {
  if (rawHeader === undefined || rawHeader === null) return undefined;
  const val = String(rawHeader).trim();
  if (!val) return undefined;
  const seconds = Number(val);
  if (!Number.isNaN(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }
  const dateMs = Date.parse(val);
  if (!Number.isNaN(dateMs)) {
    const diff = dateMs - Date.now();
    return diff > 0 ? diff : 0;
  }
  return undefined;
}

export interface ClassifiedGeminiError {
  httpStatus?: number;
  retryAfterMs?: number;
  category: 'auth' | 'model_unavailable' | 'transient' | 'bad_request' | 'unknown';
  shouldRetrySameModel: boolean;
  shouldTryFallbackModel: boolean;
  shortReason: string;
}

export function classifyGeminiError(err: any): ClassifiedGeminiError {
  const message = redactSecrets(err?.message || String(err || 'Unknown error'));
  const lower = message.toLowerCase();

  let httpStatus: number | undefined =
    typeof err?.status === 'number'
      ? err.status
      : typeof err?.statusCode === 'number'
      ? err.statusCode
      : typeof err?.response?.status === 'number'
      ? err.response.status
      : undefined;

  if (!httpStatus) {
    const codeMatch = message.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
    if (codeMatch) {
      httpStatus = Number(codeMatch[1]);
    } else if (lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
      httpStatus = 503;
    } else if (lower.includes('resource_exhausted') || lower.includes('rate limit') || lower.includes('quota')) {
      httpStatus = 429;
    } else if (lower.includes('unauthenticated') || lower.includes('api_key_invalid') || lower.includes('invalid api key')) {
      httpStatus = 401;
    } else if (lower.includes('permission_denied')) {
      httpStatus = 403;
    } else if (lower.includes('not_found') || lower.includes('is not found')) {
      httpStatus = 404;
    } else if (lower.includes('timeout') || lower.includes('deadline_exceeded') || lower.includes('timed out')) {
      httpStatus = 504;
    }
  }

  let retryAfterMs: number | undefined;
  const headerSource = err?.headers || err?.response?.headers;
  if (headerSource) {
    const rawHeader =
      typeof headerSource.get === 'function'
        ? headerSource.get('retry-after') || headerSource.get('Retry-After')
        : headerSource['retry-after'] || headerSource['Retry-After'];
    retryAfterMs = parseRetryAfterHeader(rawHeader);
  }
  if (retryAfterMs === undefined) {
    retryAfterMs = parseRetryAfterHeader(err?.retryAfter || err?.retryAfterSeconds);
  }
  if (retryAfterMs === undefined) {
    const msgRetryMatch = message.match(/retry[-_\s]*(?:after|in)\s*:?\s*(\d+(?:\.\d+)?)\s*(ms|s|sec|seconds|detik)?/i);
    if (msgRetryMatch) {
      const val = Number(msgRetryMatch[1]);
      const unit = (msgRetryMatch[2] || 's').toLowerCase();
      if (!Number.isNaN(val) && val >= 0) {
        retryAfterMs = unit === 'ms' ? Math.round(val) : Math.round(val * 1000);
      }
    }
  }

  // 1. Authentication / Billing / Permission errors -> STOP immediately, do NOT retry
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid') ||
    lower.includes('unauthenticated') ||
    lower.includes('permission_denied')
  ) {
    return {
      httpStatus: httpStatus || 401,
      category: 'auth',
      shouldRetrySameModel: false,
      shouldTryFallbackModel: false,
      shortReason: `HTTP ${httpStatus || 401} Auth/Permission error (${message.slice(0, 140)})`,
    };
  }

  // 2. Model not found / unsupported -> switch straight to next fallback model without wasting retries
  if (
    httpStatus === 404 ||
    lower.includes('not found for api version') ||
    lower.includes('is not supported for generatecontent') ||
    lower.includes('billing')
  ) {
    return {
      httpStatus: httpStatus || 404,
      category: 'model_unavailable',
      shouldRetrySameModel: false,
      shouldTryFallbackModel: true,
      shortReason: `HTTP ${httpStatus || 404} Model tidak tersedia (${message.slice(0, 140)})`,
    };
  }

  // 3. Overload / Rate limit / Timeout / Transient network failures -> Limited retry w/ backoff+jitter, then fast fallback
  const isNetworkErr =
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('socket hang up') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('aborted');

  if (
    httpStatus === 503 ||
    httpStatus === 429 ||
    httpStatus === 408 ||
    httpStatus === 500 ||
    httpStatus === 502 ||
    httpStatus === 504 ||
    isNetworkErr
  ) {
    return {
      httpStatus,
      retryAfterMs,
      category: 'transient',
      shouldRetrySameModel: true,
      shouldTryFallbackModel: true,
      shortReason: `${httpStatus ? `HTTP ${httpStatus}` : 'Network/Timeout'} (${message.slice(0, 140)})`,
    };
  }

  if (httpStatus === 400) {
    return {
      httpStatus: 400,
      category: 'bad_request',
      shouldRetrySameModel: false,
      shouldTryFallbackModel: true,
      shortReason: `HTTP 400 Bad Request (${message.slice(0, 140)})`,
    };
  }

  return {
    httpStatus,
    retryAfterMs,
    category: 'unknown',
    shouldRetrySameModel: false,
    shouldTryFallbackModel: true,
    shortReason: message.slice(0, 160),
  };
}

export async function verifyEditorialModelsAvailability(params?: {
  ai?: GoogleGenAI;
  orderedCandidates?: readonly EditorialModelSpec[];
  testHooks?: GeminiTestHooks;
}): Promise<ModelAvailabilityCheck[]> {
  const now = Date.now();
  const list = params?.orderedCandidates || EDITORIAL_MODEL_CANDIDATES;
  const checks: ModelAvailabilityCheck[] = [];

  for (const spec of list) {
    if (!spec.freeTierCompatible) {
      checks.push({
        model: spec.model,
        role: spec.role,
        family: spec.family,
        freeTierCompatible: false,
        available: false,
        verificationMethod: 'allowlist',
        reason: 'Model bukan Free Tier.',
      });
      continue;
    }

    const cached = modelAvailabilityCache.get(spec.model);
    if (cached && now - cached.checkedAtMs < MODEL_AVAILABILITY_TTL_MS) {
      checks.push({
        model: spec.model,
        role: spec.role,
        family: spec.family,
        freeTierCompatible: true,
        available: cached.available,
        verificationMethod: 'cached_api',
        reason: cached.reason,
      });
      continue;
    }

    if (params?.testHooks?.verifyModelFn) {
      try {
        const res = await params.testHooks.verifyModelFn(spec.model);
        modelAvailabilityCache.set(spec.model, {
          available: res.available,
          reason: res.reason,
          checkedAtMs: now,
        });
        checks.push({
          model: spec.model,
          role: spec.role,
          family: spec.family,
          freeTierCompatible: true,
          available: res.available,
          verificationMethod: 'live_api',
          reason: res.reason,
        });
      } catch (err: any) {
        const msg = redactSecrets(err?.message || String(err));
        checks.push({
          model: spec.model,
          role: spec.role,
          family: spec.family,
          freeTierCompatible: true,
          available: true,
          verificationMethod: 'allowlist',
          reason: `Verification fallback: ${msg.slice(0, 100)}`,
        });
      }
      continue;
    }

    if (params?.testHooks?.skipLiveVerification || !params?.ai) {
      checks.push({
        model: spec.model,
        role: spec.role,
        family: spec.family,
        freeTierCompatible: true,
        available: true,
        verificationMethod: 'allowlist',
      });
      continue;
    }

    try {
      const apiMeta = await Promise.race([
        params.ai.models.get({ model: spec.model }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (apiMeta && typeof apiMeta === 'object') {
        modelAvailabilityCache.set(spec.model, {
          available: true,
          checkedAtMs: now,
        });
        checks.push({
          model: spec.model,
          role: spec.role,
          family: spec.family,
          freeTierCompatible: true,
          available: true,
          verificationMethod: 'live_api',
        });
      } else {
        checks.push({
          model: spec.model,
          role: spec.role,
          family: spec.family,
          freeTierCompatible: true,
          available: true,
          verificationMethod: 'allowlist',
          reason: 'Timeout verifikasi metadata (menggunakan allowlist resmi).',
        });
      }
    } catch (err: any) {
      const classified = classifyGeminiError(err);
      if (classified.category === 'auth') {
        throw err;
      }
      const isMissingModel = classified.category === 'model_unavailable';
      const available = !isMissingModel;
      modelAvailabilityCache.set(spec.model, {
        available,
        reason: isMissingModel ? classified.shortReason : undefined,
        checkedAtMs: now,
      });
      checks.push({
        model: spec.model,
        role: spec.role,
        family: spec.family,
        freeTierCompatible: true,
        available,
        verificationMethod: 'live_api',
        reason: isMissingModel ? classified.shortReason : undefined,
      });
    }
  }

  return checks;
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(text: string): string {
  return escapeHtmlText(text).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function sanitizeInlineFormatting(text: string): string {
  let out = text
    .replace(/<\/?(script|style|iframe|object|embed|img|h1|h2|h3|div|section|p)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  out = out.replace(
    /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_full, rawHref: string, inner: string) => {
      const href = rawHref.trim();
      const cleanInner = escapeHtmlText(inner.replace(/<[^>]+>/g, '').trim());
      if (!cleanInner) return '';
      if (href.startsWith('/') && !href.startsWith('//')) {
        return `<a href="${escapeHtmlAttr(href)}">${cleanInner}</a>`;
      }
      if (isTrustedReferenceUrl(href)) {
        return `<a href="${escapeHtmlAttr(href)}" target="_blank" rel="noopener noreferrer">${cleanInner}</a>`;
      }
      return cleanInner;
    }
  );

  return out;
}

export function buildVerifiedReferenceSection(
  references: ArticleReference[]
): { html: string; cleanRefs: ArticleReference[] } {
  const validRefs = references
    .map((r) => ({
      ...r,
      url: (r.url || '').trim().replace(/^http:\/\//i, 'https://'),
    }))
    .filter(
      (r) =>
        r.title?.trim() &&
        r.organization?.trim() &&
        isTrustedReferenceUrl(r.url)
    );

  if (validRefs.length === 0) {
    return { html: '', cleanRefs: [] };
  }

  const itemsHtml = validRefs
    .map(
      (r) =>
        `<li><strong>${escapeHtmlText(r.organization.trim())}</strong> — <a href="${escapeHtmlAttr(
          r.url
        )}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(r.title.trim())}</a></li>`
    )
    .join('\n');

  return {
    cleanRefs: validRefs,
    html: `<section class="article-references">
<h2>Referensi &amp; Sumber Ilmiah</h2>
<ul>
${itemsHtml}
</ul>
</section>`,
  };
}

function buildEditorialHtmlFromPayload(
  payload: GeneratedArticlePayload,
  brief: KeywordBrief,
  existingArticles: ExistingArticleSummary[]
): { contentHtml: string; cleanRefs: ArticleReference[] } {
  const parts: string[] = [];

  for (const section of payload.sections || []) {
    if (section.headingH2?.trim()) {
      parts.push(`<h2>${escapeHtmlText(section.headingH2.trim())}</h2>`);
    }
    for (const para of section.paragraphs || []) {
      const cleaned = sanitizeInlineFormatting(para.trim());
      if (cleaned) parts.push(`<p>${cleaned}</p>`);
    }
    if (Array.isArray(section.bullets) && section.bullets.length > 0) {
      const lis = section.bullets
        .map((b) => sanitizeInlineFormatting(b.trim()))
        .filter(Boolean)
        .map((b) => `<li>${b}</li>`)
        .join('\n');
      if (lis) parts.push(`<ul>\n${lis}\n</ul>`);
    }
    for (const sub of section.subSections || []) {
      if (sub.headingH3?.trim()) {
        parts.push(`<h3>${escapeHtmlText(sub.headingH3.trim())}</h3>`);
      }
      for (const sp of sub.paragraphs || []) {
        const cleaned = sanitizeInlineFormatting(sp.trim());
        if (cleaned) parts.push(`<p>${cleaned}</p>`);
      }
    }
  }

  if (payload.closingQuote?.trim()) {
    parts.push(
      `<blockquote>"${escapeHtmlText(payload.closingQuote.replace(/^"|"$/g, '').trim())}"</blockquote>`
    );
  }

  let bodyHtml = parts.join('\n\n');

  const hasInternalLink = /href=["']\/(product|shop|artikel)\//i.test(bodyHtml);
  if (!hasInternalLink) {
    const prodSlug = brief.suggestedProducts[0] || 'abon-ayam';
    const relatedArt = existingArticles.find((a) => a.status === 'Published' && a.slug);
    const artLinkPart = relatedArt
      ? ` maupun membaca panduan terkait di <a href="/artikel/${escapeHtmlAttr(
          relatedArt.slug
        )}">${escapeHtmlText(relatedArt.title)}</a>`
      : '';
    bodyHtml += `\n\n<p>Sebagai pelengkap variasi menu harian di rumah, Bunda juga dapat melihat informasi gizi lengkap pada <a href="/product/${escapeHtmlAttr(
      prodSlug
    )}">katalog produk SobatBunda</a> atau menjelajahi <a href="/shop">pilihan lauk tabur MPASI tanpa MSG dan pengawet</a>${artLinkPart}.</p>`;
  }

  const refBlock = buildVerifiedReferenceSection(payload.references || []);
  const combinedHtml = sanitizeEditorialHtml(
    refBlock.html ? `${bodyHtml}\n\n${refBlock.html}` : bodyHtml
  );
  const catalog = buildVerifiedLinkCatalog(existingArticles, payload.slug);
  const linkChecked = validateAndSanitizeInternalLinks({
    html: combinedHtml,
    catalog,
    currentSlug: payload.slug,
    maxTotalLinks: 5,
    maxCommercialLinks: 2,
  });

  return {
    contentHtml: linkChecked.sanitizedHtml,
    cleanRefs: refBlock.cleanRefs,
  };
}

export function normalizeSlug(rawSlug: string, fallbackTitle: string): string {
  const source = (rawSlug || fallbackTitle || 'artikel-sobatbunda')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return source.slice(0, 75).replace(/-$/g, '') || `panduan-mpasi-${Date.now()}`;
}

export async function generateArticleWithGemini(params: {
  brief: KeywordBrief;
  existingArticles: ExistingArticleSummary[];
  qcRetryFeedback?: string[];
  scheduledDate?: string;
  budgetMs?: number;
  modelStats?: Record<string, ModelPerformanceStat>;
  _testHooks?: GeminiTestHooks;
}): Promise<{
  article: Article;
  references: ArticleReference[];
  telemetry: GenerationTelemetry;
}> {
  const { brief, existingArticles, qcRetryFeedback, scheduledDate, _testHooks } = params;
  const genStartedAt = Date.now();
  const runtimeCfg = resolveRuntimeExecutionConfig();
  const totalBudgetMs = Math.max(
    8_000,
    params.budgetMs ?? runtimeCfg.generationExecutionBudgetMs
  );
  const perCallTimeoutMs =
    _testHooks?.perCallTimeoutMs ?? resolvePerModelTimeoutMs(totalBudgetMs);
  const sleep = _testHooks?.sleepFn || defaultSleep;
  const rand = _testHooks?.randomFn || Math.random;

  const effectiveStats = _testHooks?.modelStats || params.modelStats;
  const orderedCandidates = prioritizeEditorialModels(
    EDITORIAL_MODEL_CANDIDATES,
    effectiveStats
  );
  const prioritizedOrder = orderedCandidates.map((c) => c.model);

  let ai: GoogleGenAI | undefined;
  if (!_testHooks?.generateContentFn) {
    ai = createServerGeminiClient();
  }

  const publishedSamples = existingArticles
    .filter((a) => a.status.toLowerCase() === 'published' && a.slug)
    .slice(0, 8)
    .map((a) => `- /artikel/${a.slug} ("${a.title}")`)
    .join('\n');

  const productListText = PRODUCT_LINK_GUIDE.filter(
    (p) =>
      brief.suggestedProducts.includes(p.slug) ||
      brief.category === 'Produk SobatBunda'
  )
    .concat(PRODUCT_LINK_GUIDE.slice(0, 3))
    .slice(0, 5)
    .map((p) => `- /product/${p.slug} — ${p.name}: ${p.focus}`)
    .join('\n');

  const coverChoicesText = Object.entries(OFFICIAL_COVER_ASSETS)
    .map(([key, info]) => `- "${key}": ${info.description}`)
    .join('\n');

  const retrySection =
    qcRetryFeedback && qcRetryFeedback.length > 0
      ? `\nPERBAIKAN WAJIB DARI QUALITY CONTROL SEBELUMNYA:\n${qcRetryFeedback
          .map((f, i) => `${i + 1}. ${f}`)
          .join('\n')}\nPastikan seluruh poin perbaikan di atas diselesaikan tuntas pada draf ini.\n`
      : '';

  const systemInstruction = `Kamu adalah Editor Senior & Penulis Gizi Anak untuk SobatBunda (sobatbunda.vercel.app), brand lauk pendamping MPASI keluarga Indonesia (10 varian Kremesan Bayi mulai 8 bulan+, 2 varian Abon Bayi mulai 6 bulan+, 6 pilihan paket bundling, Product Matchmaker & Nutrition Calculator di beranda "/", serta halaman perbandingan "/bandingkan").

ATURAN PENULISAN EDITORIAL WAJIB:
1. Panjang isi artikel WAJIB minimal 620 hingga 800 kata (di luar metadata & daftar referensi). Tulis minimal 4-5 bagian H2 yang mendalam, informatif, praktis diterapkan Bunda di rumah, dan gunakan variasi sub-bagian H3 jika relevan.
2. Bahasa Indonesia yang natural, humanis, hangat, empatik, dan profesional. Sapa pembaca HANYA dengan "Bunda" (DILARANG KERAS memakai kata "Mama").
3. Variasikan panjang kalimat dan paragraf (2-4 kalimat per paragraf agar nyaman dibaca di ponsel).
4. DILARANG KERAS menggunakan klise generik AI: "Di era modern ini", "Di era digital", "Tahukah Bunda", "Tidak dapat dipungkiri", "Tak dapat dipungkiri", "Sebagai kesimpulan", "Dalam dunia yang serba cepat", "Mari kita simak bersama". Langsung buka paragraf pertama dengan hook yang relevan dan membumi.
5. DILARANG mengarang pengalaman pribadi palsu ("waktu anak saya..."), testimoni fiktif, statistik karangan, DOI fiktif, placeholder ([isi di sini], TBD, TODO), maupun judul clickbait berlebihan.
6. STANDAR KLAIM MEDIS & PRODUK (KRITIS):
   - DILARANG mengklaim produk SobatBunda dapat MENJAMIN: pencegahan stunting, penyembuhan anemia, peningkatan kecerdasan, penyembuhan penyakit, peningkatan imunitas secara pasti, kenaikan berat badan secara instan, atau penyelesaian masalah GTM.
   - DILARANG menjamin keamanan produk hanya berdasarkan usia bayi semata; selalu ingatkan pentingnya kesiapan perkembangan, tekstur, komposisi, potensi alergi, dan petunjuk penyajian.
7. SOFT SELLING & INTERNAL LINKING SESUAI CUSTOMER JOURNEY:
   - Jangan memaksakan promosi produk jika topik kurang relevan; jangan lakukan keyword stuffing, internal link stuffing, atau hard selling.
   - Untuk intent Informational: fokus edukasi + internal link ke artikel terkait dan/atau beranda "/" (Product Matchmaker/Nutrition Calculator) jika relevan.
   - Untuk intent Commercial Investigation: sajikan panduan pemilihan objektif + tautan ke "/bandingkan", kategori "/shop/abon", "/shop/kremesan", "/shop/paket", dan halaman "/product/..." yang benar-benar relevan.
   - Hanya gunakan URL internal resmi yang nyata (jangan pernah mengarang URL baru).
8. REFERENSI ILMIAH SPESIFIK:
   - Wajib mengarah ke dokumen, pedoman, artikel, atau penelitian SPESIFIK (HANYA URL nyata dari domain tepercaya: who.int, idai.or.id, kemkes.go.id, ayosehat.kemkes.go.id, bpom.go.id, pubmed.ncbi.nlm.nih.gov, ncbi.nlm.nih.gov, medlineplus.gov, healthychildren.org, aap.org, unicef.org, cdc.gov).
   - DILARANG menggunakan halaman homepage institusi saja (misalnya "https://www.who.int/" atau "https://www.idai.or.id/").

STRUKTUR OUTPUT JSON:
- title: Judul natural, informatif, tidak clickbait (45-80 karakter).
- slug: URL slug singkat & deskriptif huruf kecil dan tanda hubung (maks 65 karakter).
- seoTitle: Meta title unik mengandung kata kunci + "— SobatBunda" (50-68 karakter).
- seoDescription: Meta description unik mengandung focus keyword (125-158 karakter).
- excerpt: Ringkasan hangat 1-2 kalimat (110-165 karakter).
- coverImageKey: Pilih satu key dari daftar cover gambar resmi.
- coverImageAlt: Alt text deskriptif berbahasa Indonesia (25-100 karakter).
- highlightedTip: 1 pesan praktis/nutrisi singkat 2 kalimat untuk kotak sorotan.
- tags: 3-5 tag relevan.
- sections: 4-5 objek section berisi headingH2, 2-3 paragraf (boleh memakai <strong> dan <a href="..."> internal link), opsional bullets, dan subSections (headingH3 + paragraphs).
- closingQuote: 1 kalimat kutipan penutup hangat untuk Bunda.
- references: 1-3 sumber dokumen/artikel kredibel nyata (organization, title, url https spesifik resmi).`;

  const recommendedLinksBlock =
    brief.recommendedInternalLinks && brief.recommendedInternalLinks.length > 0
      ? `\nRekomendasi jalur internal link sesuai customer journey:\n${brief.recommendedInternalLinks
          .map((l) => `- ${l}`)
          .join('\n')}\n`
      : '';

  const userPrompt = `Buat 1 artikel lengkap untuk topik dan kata kunci riset berikut:
- Focus Keyword: "${brief.focusKeyword}"
- Secondary Keywords: ${brief.secondaryKeywords.join(', ')}
- Kategori Blog: ${brief.category}
- Content Cluster: ${brief.contentCluster || '-'}
- Search Intent: ${brief.canonicalSearchIntent || brief.searchIntent}
- Target Usia Si Kecil (selalu kombinasikan dengan kesiapan perkembangan & alergi): ${brief.targetAge}
${recommendedLinksBlock}${retrySection}
Daftar Produk SobatBunda yang relevan untuk internal link natural (gunakan hanya bila benar-benar sesuai konteks):
${productListText}

Rute pendukung resmi SobatBunda (gunakan bila sesuai customer journey):
- /bandingkan — halaman perbandingan produk
- /shop/paket — 6 pilihan paket bundling
- / — beranda dengan Product Matchmaker & Nutrition Calculator

Daftar Artikel SobatBunda yang sudah terbit (untuk internal link kontekstual bila relevan, JANGAN menduplikasi topiknya):
${publishedSamples || '- /artikel/kebutuhan-zat-besi-protein-hewani-mpasi-cegah-stunting'}

Pilihan key Cover Image resmi SobatBunda:
${coverChoicesText}`;

  const responseSchema = {
    type: Type.OBJECT,
    required: [
      'title',
      'slug',
      'seoTitle',
      'seoDescription',
      'excerpt',
      'coverImageKey',
      'coverImageAlt',
      'highlightedTip',
      'tags',
      'sections',
      'closingQuote',
      'references',
    ],
    properties: {
      title: { type: Type.STRING },
      slug: { type: Type.STRING },
      seoTitle: { type: Type.STRING },
      seoDescription: { type: Type.STRING },
      excerpt: { type: Type.STRING },
      coverImageKey: { type: Type.STRING },
      coverImageAlt: { type: Type.STRING },
      highlightedTip: { type: Type.STRING },
      tags: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      sections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          required: ['headingH2', 'paragraphs'],
          properties: {
            headingH2: { type: Type.STRING },
            paragraphs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            bullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            subSections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ['headingH3', 'paragraphs'],
                properties: {
                  headingH3: { type: Type.STRING },
                  paragraphs: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      },
      closingQuote: { type: Type.STRING },
      references: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          required: ['title', 'organization', 'url'],
          properties: {
            title: { type: Type.STRING },
            organization: { type: Type.STRING },
            url: { type: Type.STRING },
          },
        },
      },
    },
  };

  let verifiedModels: ModelAvailabilityCheck[] = [];
  const attempts: ModelAttemptTelemetry[] = [];
  let fallbackReason: string | undefined;
  let lastHttpStatus: number | undefined;
  let retryCount = 0;

  try {
    verifiedModels = await verifyEditorialModelsAvailability({
      ai,
      orderedCandidates,
      testHooks: _testHooks,
    });
  } catch (err: any) {
    const classified = classifyGeminiError(err);
    const telemetry: GenerationTelemetry = {
      primaryModel: PRIMARY_EDITORIAL_MODEL,
      fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
      prioritizedOrder,
      modelUsed: undefined,
      lastAttemptedModel: undefined,
      fallbackUsed: false,
      fallbackReason: classified.shortReason,
      httpStatus: classified.httpStatus,
      retryCount: 0,
      attemptsOnGeneration: 0,
      executionDurationMs: Date.now() - genStartedAt,
      runtimeBudgetMs: totalBudgetMs,
      perModelTimeoutMs: perCallTimeoutMs,
      verifiedModels: [],
      attempts: [],
    };
    throw new GeminiEditorialError(
      `Verifikasi autentikasi Gemini gagal: ${classified.shortReason}`,
      {
        httpStatus: classified.httpStatus,
        isAuthError: classified.category === 'auth',
        telemetry,
      }
    );
  }

  const invokeModel = async (spec: EditorialModelSpec, timeoutMs: number): Promise<string> => {
    const config: Record<string, any> = {
      systemInstruction,
      ...(spec.thinkingLevel
        ? { thinkingConfig: { thinkingLevel: spec.thinkingLevel } }
        : {}),
      responseMimeType: 'application/json',
      responseSchema,
    };

    const callPromise = _testHooks?.generateContentFn
      ? _testHooks.generateContentFn({
          model: spec.model,
          contents: userPrompt,
          config,
        })
      : ai!.models.generateContent({
          model: spec.model,
          contents: userPrompt,
          config,
        });

    const response = await Promise.race([
      callPromise,
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error(`Timeout pada model ${spec.model} (>${Math.round(timeoutMs / 1000)}s)`)),
          timeoutMs
        )
      ),
    ]);

    return (response?.text || '').trim();
  };

  let rawJson = '';
  let succeededModel: string | undefined;
  let lastAttemptedModel: string | undefined;
  let lastErrorMsg = '';
  let globalAttemptSeq = 0;

  for (let candIdx = 0; candIdx < orderedCandidates.length; candIdx++) {
    const spec = orderedCandidates[candIdx];
    const hasRemainingCandidates = candIdx < orderedCandidates.length - 1;
    const elapsed = Date.now() - genStartedAt;
    const remainingBudget = totalBudgetMs - elapsed;
    if (remainingBudget <= 2000) {
      lastErrorMsg = `Batas waktu generasi (${Math.round(totalBudgetMs / 1000)}s) tercapai sebelum mencoba ${spec.model}.`;
      break;
    }

    const verifyEntry = verifiedModels.find((v) => v.model === spec.model);
    if (verifyEntry && !verifyEntry.available) {
      attempts.push({
        attempt: ++globalAttemptSeq,
        model: spec.model,
        role: spec.role,
        outcome: 'skipped',
        httpStatus: 404,
        durationMs: 0,
        error: verifyEntry.reason || 'Model tidak tersedia saat verifikasi awal.',
      });
      if (!fallbackReason) {
        fallbackReason = `${spec.model}: ${verifyEntry.reason || 'model unavailable'}`;
      }
      continue;
    }

    // Reserve budget across remaining fallback models so one model NEVER eats the whole budget
    const modelStartMs = Date.now();
    const singleModelCapMs = hasRemainingCandidates
      ? Math.min(
          Math.max(perCallTimeoutMs + 4_000, Math.floor(remainingBudget * 0.48)),
          remainingBudget - 4_000
        )
      : remainingBudget;

    // Lead candidate gets at most 2 tries (1 quick retry); fallbacks get 2 only if generous budget,
    // AND on HTTP 503 fallback models switch immediately with 0 same-model retries!
    const maxAttemptsForThisModel =
      candIdx === 0 && remainingBudget >= 35_000
        ? 2
        : hasRemainingCandidates && remainingBudget >= 70_000
        ? 2
        : 1;

    let succeeded = false;
    let stopAllRetries = false;

    for (let localTry = 1; localTry <= maxAttemptsForThisModel; localTry++) {
      const modelSpentMs = Date.now() - modelStartMs;
      const tryRemaining = Math.min(
        totalBudgetMs - (Date.now() - genStartedAt),
        hasRemainingCandidates ? singleModelCapMs - modelSpentMs : totalBudgetMs
      );
      if (tryRemaining <= 1500) {
        break;
      }

      const callTimeout = Math.max(2000, Math.min(perCallTimeoutMs, tryRemaining - 300));
      const tryStart = Date.now();
      globalAttemptSeq++;
      lastAttemptedModel = spec.model;

      try {
        const text = await invokeModel(spec, callTimeout);
        const tryDur = Date.now() - tryStart;
        if (text) {
          attempts.push({
            attempt: globalAttemptSeq,
            model: spec.model,
            role: spec.role,
            outcome: 'success',
            retryCountOnModel: localTry - 1,
            durationMs: tryDur,
          });
          rawJson = text;
          succeededModel = spec.model;
          succeeded = true;
          break;
        }
        lastErrorMsg = `Model ${spec.model} mengembalikan respons kosong.`;
        attempts.push({
          attempt: globalAttemptSeq,
          model: spec.model,
          role: spec.role,
          outcome: 'failed',
          retryCountOnModel: localTry - 1,
          durationMs: tryDur,
          error: lastErrorMsg,
        });
        if (!fallbackReason && candIdx === 0) {
          fallbackReason = lastErrorMsg;
        }
      } catch (err: any) {
        const tryDur = Date.now() - tryStart;
        const classified = classifyGeminiError(err);
        lastHttpStatus = classified.httpStatus ?? lastHttpStatus;
        lastErrorMsg = `[${spec.model}] ${classified.shortReason}`;

        if (!fallbackReason && candIdx === 0) {
          fallbackReason = classified.shortReason;
        }

        // Immediate stop for Auth / invalid API key — zero retries across models
        if (classified.category === 'auth') {
          attempts.push({
            attempt: globalAttemptSeq,
            model: spec.model,
            role: spec.role,
            outcome: 'failed',
            httpStatus: classified.httpStatus,
            retryCountOnModel: localTry - 1,
            durationMs: tryDur,
            error: classified.shortReason,
          });
          stopAllRetries = true;
          const telemetry: GenerationTelemetry = {
            primaryModel: PRIMARY_EDITORIAL_MODEL,
            fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
            prioritizedOrder,
            modelUsed: spec.model,
            lastAttemptedModel: spec.model,
            fallbackUsed: false,
            fallbackReason: classified.shortReason,
            httpStatus: classified.httpStatus,
            retryCount,
            attemptsOnGeneration: globalAttemptSeq,
            executionDurationMs: Date.now() - genStartedAt,
            runtimeBudgetMs: totalBudgetMs,
            perModelTimeoutMs: perCallTimeoutMs,
            verifiedModels,
            attempts,
          };
          throw new GeminiEditorialError(lastErrorMsg, {
            httpStatus: classified.httpStatus,
            isAuthError: true,
            telemetry,
          });
        }

        // Fast-switch on HTTP 503 when fallback models are available:
        // - Lead model: at most 1 short retry (backoff 350–700ms) -> immediate switch on second 503
        // - Fallback models (candIdx > 0): 0 same-model retries on 503 -> immediate switch!
        const allowSameModelRetry =
          classified.shouldRetrySameModel &&
          localTry < maxAttemptsForThisModel &&
          !(classified.httpStatus === 503 && candIdx > 0 && hasRemainingCandidates);

        let plannedBackoffMs: number | undefined;
        if (allowSameModelRetry) {
          const is503 = classified.httpStatus === 503;
          const baseExpMs = is503 ? 350 : 600 * Math.pow(2, localTry - 1);
          const jitterMs = Math.round(rand() * (is503 ? 250 : 350));
          const expWithJitter = baseExpMs + jitterMs;
          const respectedWait =
            typeof classified.retryAfterMs === 'number' && classified.retryAfterMs > 0
              ? Math.max(expWithJitter, classified.retryAfterMs)
              : expWithJitter;

          const postAttemptRemaining = totalBudgetMs - (Date.now() - genStartedAt);
          const maxWaitAllowedMs = is503
            ? 800
            : totalBudgetMs >= 90_000
            ? 8_000
            : 4_500;
          const minReserveAfterWaitMs = hasRemainingCandidates ? 12_000 : 6_000;

          if (
            respectedWait <= maxWaitAllowedMs &&
            postAttemptRemaining - respectedWait >= minReserveAfterWaitMs
          ) {
            plannedBackoffMs = respectedWait;
          }
        }

        attempts.push({
          attempt: globalAttemptSeq,
          model: spec.model,
          role: spec.role,
          outcome: 'failed',
          httpStatus: classified.httpStatus,
          retryCountOnModel: localTry - 1,
          retryAfterMs: classified.retryAfterMs,
          backoffMs: plannedBackoffMs,
          durationMs: tryDur,
          error: classified.shortReason,
        });

        console.warn('[ArticleGenerator] Attempt failed:', {
          model: spec.model,
          httpStatus: classified.httpStatus,
          reason: classified.shortReason,
          plannedBackoffMs,
        });

        if (plannedBackoffMs !== undefined) {
          retryCount++;
          await sleep(plannedBackoffMs);
        } else {
          // Switch immediately to next fallback candidate
          break;
        }
      }
    }

    if (stopAllRetries || succeeded) {
      break;
    }

    if (hasRemainingCandidates) {
      retryCount++;
    }
  }

  const resolvedAttemptedModel =
    lastAttemptedModel ||
    [...attempts].reverse().find((a) => a.outcome !== 'skipped')?.model;
  const resolvedModelUsed = succeededModel || resolvedAttemptedModel;

  const telemetry: GenerationTelemetry = {
    primaryModel: PRIMARY_EDITORIAL_MODEL,
    fallbackModels: [...FALLBACK_EDITORIAL_MODELS],
    prioritizedOrder,
    modelUsed: resolvedModelUsed,
    lastAttemptedModel: resolvedAttemptedModel,
    fallbackUsed: Boolean(rawJson) && resolvedModelUsed !== PRIMARY_EDITORIAL_MODEL,
    fallbackReason:
      (Boolean(rawJson) && resolvedModelUsed !== PRIMARY_EDITORIAL_MODEL) || !rawJson
        ? fallbackReason || lastErrorMsg
        : undefined,
    httpStatus: lastHttpStatus,
    retryCount,
    attemptsOnGeneration: globalAttemptSeq,
    executionDurationMs: Date.now() - genStartedAt,
    runtimeBudgetMs: totalBudgetMs,
    perModelTimeoutMs: perCallTimeoutMs,
    verifiedModels,
    attempts,
  };

  if (!rawJson) {
    throw new GeminiEditorialError(
      lastErrorMsg || 'Seluruh model Gemini gagal menghasilkan artikel.',
      {
        httpStatus: lastHttpStatus,
        isAuthError: false,
        telemetry,
      }
    );
  }

  let parsed: GeneratedArticlePayload;
  try {
    parsed = JSON.parse(rawJson) as GeneratedArticlePayload;
  } catch (err: any) {
    throw new GeminiEditorialError(
      `Output JSON dari Gemini (${resolvedModelUsed || 'unknown'}) tidak valid: ${redactSecrets(
        err?.message || String(err)
      )}`,
      {
        httpStatus: 502,
        isAuthError: false,
        telemetry,
      }
    );
  }

  const todayWIB = getTodayDateWIB();
  const effectiveScheduleDate = scheduledDate || todayWIB;
  const resolvedSlug = normalizeSlug(parsed.slug, parsed.title);
  const coverInfo =
    OFFICIAL_COVER_ASSETS[parsed.coverImageKey] ||
    OFFICIAL_COVER_ASSETS.ide_padu_padan;

  const { contentHtml, cleanRefs } = buildEditorialHtmlFromPayload(
    parsed,
    brief,
    existingArticles
  );

  const detectedProducts = detectMentionedProductSlugs(
    `${parsed.title} ${parsed.excerpt} ${contentHtml} ${parsed.highlightedTip}`
  );
  const relatedProductSlugs =
    detectedProducts.length > 0 ? detectedProducts : brief.suggestedProducts;

  const seoTitleClean = (parsed.seoTitle || `${parsed.title} — SobatBunda`).trim();
  const finalSeoTitle = seoTitleClean.includes('SobatBunda')
    ? seoTitleClean.slice(0, 72)
    : `${seoTitleClean.slice(0, 56)} — SobatBunda`;

  const rawDesc = (parsed.seoDescription || parsed.excerpt || '').trim();
  const rawExcerpt = (parsed.excerpt || rawDesc).trim();
  const normalizedSeoDesc =
    rawDesc.length >= 90
      ? rawDesc.slice(0, 165)
      : `${rawDesc} ${rawExcerpt}`.trim().slice(0, 165);

  const article: Article = {
    id: `artikel-auto-${todayWIB}-${resolvedSlug.slice(0, 24)}`,
    title: parsed.title.trim(),
    slug: resolvedSlug,
    excerpt: rawExcerpt,
    coverImage: coverInfo.path,
    coverImageAlt: (parsed.coverImageAlt || coverInfo.description).trim(),
    category: brief.category,
    author:
      brief.category === 'Nutrisi Bayi'
        ? 'Tim Nutrisi SobatBunda'
        : brief.category === 'Resep MPASI'
        ? 'Tim Dapur SobatBunda'
        : 'Tim Editorial SobatBunda',
    publishedDate: todayWIB,
    updatedDate: todayWIB,
    scheduledDate: effectiveScheduleDate,
    status: 'Draft',
    featured: true,
    seoTitle: finalSeoTitle,
    seoDescription: normalizedSeoDesc,
    focusKeyword: brief.focusKeyword,
    secondaryKeywords: brief.secondaryKeywords,
    tags:
      Array.isArray(parsed.tags) && parsed.tags.length > 0
        ? parsed.tags.slice(0, 5)
        : [brief.category, 'MPASI', 'SobatBunda'],
    contentHtml,
    highlightedTip: (parsed.highlightedTip || '').trim() || undefined,
    relatedProductSlugs,
    references: cleanRefs,
    source: 'notion',
  };

  return { article, references: cleanRefs, telemetry };
}
