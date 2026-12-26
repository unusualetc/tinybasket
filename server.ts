import 'dotenv/config';
import tikTokAdsHandler from './api/analytics/tiktok-ads.ts';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { contentProvider } from './src/lib/notion.ts';
import { sortArticlesDescending } from './src/lib/articleSort.ts';
import type { Article } from './src/lib/articlesData.ts';
import { buildSitemapXmlFromSlugs, isKnownNotFoundRoute } from './src/lib/sitemapCore.ts';
import { verifyCronOrAdminAuth } from './server/editorial/auth.ts';
import {
  EDITORIAL_MODEL_CANDIDATES,
  FALLBACK_EDITORIAL_MODELS,
  PRIMARY_EDITORIAL_MODEL,
  prioritizeEditorialModels,
  resolveRuntimeExecutionConfig,
} from './server/editorial/articleGenerator.ts';
import {
  findMissedScheduleDates,
  runBacklogCatchUp,
  runDailyAutoPublish,
  runEditorialWorkflowAction,
} from './server/editorial/dailyPublisher.ts';
import {
  CURATED_KEYWORD_QUEUE,
  getKeywordQueuePreview,
  KEYWORD_REPLENISH_THRESHOLD,
} from './server/editorial/keywordStrategy.ts';
import { getTodayDateWIB } from './src/lib/articleSort.ts';
import {
  buildHybridEditorialStatusSummary,
  enrichArticlesWithScheduleDates,
  getAutomationSettings,
  getDiscoveredKeywords,
  getExistingCatalogSummaries,
  getKeywordReplenishMeta,
  getLastSuccessfulPublication,
  getModelPerformanceStats,
  getPublishedArticlesSnapshot,
  getRunLogs,
  getScheduleOccupancy,
  getUsedKeywords,
  invalidatePublishedArticlesCache,
  setAutomationEnabled,
  type PublishedArticlesSnapshot,
} from './server/editorial/persistenceStore.ts';
import { notionImageHandler } from './server/editorial/notionImageProxy.ts';
import { notionWebhookHandler } from './server/editorial/notionWebhook.ts';
import { renderSsrPageHtml } from './server/editorial/ssrRenderer.ts';
import { createLiveChronicleRouter } from './server/live/router.ts';

let aiClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGenAI(): { client: GoogleGenAI | null; keyStatus: 'missing' | 'invalid_prefix' | 'ready'; error?: string } {
  if ((process.env.VITE_GEMINI_API_KEY || '').trim()) {
    console.warn(
      '[SecurityNotice] VITE_GEMINI_API_KEY terdeteksi di environment. Kunci Gemini harus hanya menggunakan GEMINI_API_KEY server-side tanpa prefix VITE_.'
    );
  }
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return { client: null, keyStatus: 'missing', error: 'GEMINI_API_KEY tidak ditemukan di environment variables' };
  }
  if (apiKey.length < 15) {
    const preview = apiKey.length > 4 ? `${apiKey.slice(0, 4)}...` : apiKey;
    return {
      client: null,
      keyStatus: 'invalid_prefix',
      error: `Format API Key terlalu pendek (${preview}). Pastikan Anda menyalin seluruh API Key dari Google AI Studio.`
    };
  }
  if (!aiClient || cachedKey !== apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }
  return { client: aiClient, keyStatus: 'ready' };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = 3000;

  // Mount Notion webhook before express.json() so HMAC-SHA256 verifies exact raw payload bytes
  app.post(
    '/api/notion/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    notionWebhookHandler
  );
  app.all('/api/notion/webhook', notionWebhookHandler);

  // Mount LIVE Chronicle Studio API before global express.json() (uses scoped 16mb upload limit)
  app.use('/api/live', createLiveChronicleRouter());

  app.use(express.json());
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use('/images', express.static(path.join(__dirname, 'public/images')));
  app.use('/src/assets', (req, res, next) => {
    if ('import' in req.query || 'url' in req.query || 'raw' in req.query || 'inline' in req.query) {
      next();
      return;
    }
    express.static(path.join(__dirname, 'src/assets'))(req, res, next);
  });

  app.get('/api/notion-image', notionImageHandler);
  app.head('/api/notion-image', notionImageHandler);
  app.get('/api/analytics/tiktok-ads', tikTokAdsHandler);

  const PREVIEW_REMOTE_TTL_MS = 60_000;
  let previewRemoteCache: { snapshot: PublishedArticlesSnapshot; fetchedAtMs: number } | null = null;
  let inflightPreviewRemotePromise: Promise<PublishedArticlesSnapshot | null> | null = null;

  async function resolvePreviewPublishedSnapshot(
    localSnapshot: PublishedArticlesSnapshot,
    forceRefresh = false
  ): Promise<PublishedArticlesSnapshot> {
    if (
      !localSnapshot.isFallbackOnly ||
      process.env.VERCEL === '1' ||
      process.env.NODE_ENV === 'production' ||
      process.env.NODE_ENV === 'test'
    ) {
      return localSnapshot;
    }

    const nowMs = Date.now();
    if (
      !forceRefresh &&
      previewRemoteCache &&
      nowMs - previewRemoteCache.fetchedAtMs < PREVIEW_REMOTE_TTL_MS
    ) {
      return previewRemoteCache.snapshot;
    }

    if (!forceRefresh && inflightPreviewRemotePromise) {
      const pending = await inflightPreviewRemotePromise;
      return pending || localSnapshot;
    }

    const publicBaseUrl = (
      process.env.PUBLIC_SITE_URL ||
      process.env.VITE_PUBLIC_SITE_URL ||
      'https://sobatbunda.vercel.app'
    )
      .trim()
      .replace(/\/+$/, '');
    if (!publicBaseUrl) {
      return localSnapshot;
    }

    const runner: Promise<PublishedArticlesSnapshot | null> = (async (): Promise<PublishedArticlesSnapshot | null> => {
      try {
        const res = await fetch(`${publicBaseUrl}/api/articles`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          articles?: Article[];
          meta?: {
            generatedAtMs?: number;
            latestEditionDate?: string;
            cacheSource?: PublishedArticlesSnapshot['cacheSource'];
            isFallbackOnly?: boolean;
            etag?: string;
          };
        };
        if (
          !Array.isArray(data?.articles) ||
          data.articles.length === 0 ||
          data.meta?.isFallbackOnly === true ||
          !data.articles.some((a) => a.source !== 'fallback')
        ) {
          return null;
        }
        const sorted = sortArticlesDescending(data.articles);
        const generatedAtMs =
          typeof data.meta?.generatedAtMs === 'number' && data.meta.generatedAtMs > 0
            ? data.meta.generatedAtMs
            : Date.now();
        const remoteSnapshot: PublishedArticlesSnapshot = {
          articles: sorted,
          generatedAtMs,
          generatedAtIso: new Date(generatedAtMs).toISOString(),
          latestEditionDate: data.meta?.latestEditionDate || localSnapshot.latestEditionDate,
          etag: data.meta?.etag || `W/"articles-remote-${sorted.length}-${generatedAtMs}"`,
          cacheSource: data.meta?.cacheSource || 'notion',
          isFallbackOnly: false,
        };
        previewRemoteCache = {
          snapshot: remoteSnapshot,
          fetchedAtMs: Date.now(),
        };
        return remoteSnapshot;
      } catch {
        return null;
      }
    })();

    inflightPreviewRemotePromise = runner;
    try {
      const remote = await runner;
      return remote || localSnapshot;
    } finally {
      if (inflightPreviewRemotePromise === runner) {
        inflightPreviewRemotePromise = null;
      }
    }
  }

  // Server-side Notion CMS + Local Articles Endpoint (Never exposes NOTION_API_KEY to browser)
  app.get('/api/articles', async (req, res) => {
    try {
      const refreshFlag = String(req.query?.refresh || '').trim().toLowerCase();
      const forceRefresh =
        (refreshFlag === '1' || refreshFlag === 'true') &&
        verifyCronOrAdminAuth(req).authorized
          ? contentProvider.clearCacheIfAllowed()
          : false;
      const localSnapshot = await getPublishedArticlesSnapshot({ forceRefresh });
      const snapshot = await resolvePreviewPublishedSnapshot(localSnapshot, forceRefresh);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('ETag', snapshot.etag);

      const ifNoneMatch = String(req.headers['if-none-match'] || '').trim();
      if (!forceRefresh && ifNoneMatch && ifNoneMatch === snapshot.etag) {
        res.status(304).end();
        return;
      }

      res.json({
        articles: snapshot.articles,
        meta: {
          generatedAtMs: snapshot.generatedAtMs,
          latestEditionDate: snapshot.latestEditionDate,
          totalCount: snapshot.articles.length,
          cacheSource: snapshot.cacheSource,
          isFallbackOnly: snapshot.isFallbackOnly,
          etag: snapshot.etag,
        },
      });
    } catch (error) {
      console.error('[Server] Error in /api/articles:', error);
      res.status(500).json({ error: 'Gagal memuat artikel' });
    }
  });

  app.get('/api/articles/:slug', async (req, res) => {
    try {
      const localSnapshot = await getPublishedArticlesSnapshot();
      const snapshot = await resolvePreviewPublishedSnapshot(localSnapshot);
      let article = snapshot.articles.find((a) => a.slug === req.params.slug);
      if (!article) {
        const direct = await contentProvider.getArticleBySlug(req.params.slug);
        if (direct) {
          const [enriched] = await enrichArticlesWithScheduleDates([direct]);
          article = enriched;
        }
      }
      if (!article) {
        res.status(404).json({ error: 'Artikel tidak ditemukan' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('ETag', snapshot.etag);
      const ifNoneMatch = String(req.headers['if-none-match'] || '').trim();
      if (ifNoneMatch && ifNoneMatch === snapshot.etag) {
        res.status(304).end();
        return;
      }
      res.json({
        article,
        meta: {
          generatedAtMs: snapshot.generatedAtMs,
          latestEditionDate: snapshot.latestEditionDate,
          cacheSource: snapshot.cacheSource,
          isFallbackOnly: snapshot.isFallbackOnly,
          etag: snapshot.etag,
        },
      });
    } catch (error) {
      console.error('[Server] Error in /api/articles/:slug:', error);
      res.status(500).json({ error: 'Gagal memuat artikel' });
    }
  });

  // Automated Daily Blog Publishing Endpoints (Cron + Admin Control)
  app.all('/api/cron/daily-article', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method Not Allowed' });
      return;
    }
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    const result = await runDailyAutoPublish();
    res.status(result.ok ? 200 : 500).json(result);
  });

  app.get('/api/automation/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    try {
      const [
        settings,
        logs,
        catalog,
        usedKeywords,
        modelStats,
        discoveredKeywords,
        keywordReplenishMeta,
      ] = await Promise.all([
        getAutomationSettings(),
        getRunLogs(50),
        getExistingCatalogSummaries(),
        getUsedKeywords(),
        getModelPerformanceStats(),
        getDiscoveredKeywords().catch(() => []),
        getKeywordReplenishMeta().catch(() => ({})),
      ]);
      const runtimeConfig = resolveRuntimeExecutionConfig();
      const prioritizedOrder = prioritizeEditorialModels(
        EDITORIAL_MODEL_CANDIDATES,
        modelStats
      ).map((c) => c.model);
      const occupancy = await getScheduleOccupancy({ catalog, logs });
      const keywordQueue = getKeywordQueuePreview(
        occupancy.enrichedCatalog,
        usedKeywords,
        discoveredKeywords
      );
      const remainingKeywordQueue = keywordQueue.filter((k) => k.available);
      const missedScheduleDates = findMissedScheduleDates({
        todayWIB: getTodayDateWIB(),
        completedSchedules: occupancy.completed,
        heldDrafts: occupancy.heldDrafts,
        logs,
        includeTodayIfAfter8WIB: true,
      });
      const pendingEditorialReviewDates = Array.from(occupancy.heldDrafts.values());
      const lastSuccessfulPublication = await getLastSuccessfulPublication(
        occupancy.enrichedCatalog
      );
      const hybridEditorial = buildHybridEditorialStatusSummary(
        occupancy.enrichedCatalog,
        logs
      );
      res.status(200).json({
        ok: true,
        settings,
        runtimeConfig,
        hybridEditorial,
        models: {
          primary: PRIMARY_EDITORIAL_MODEL,
          fallbacks: [...FALLBACK_EDITORIAL_MODELS],
          prioritizedOrder,
          freeTierOnly: true,
          candidates: EDITORIAL_MODEL_CANDIDATES.map((c) => ({
            model: c.model,
            role: c.role,
            family: c.family,
            freeTierCompatible: c.freeTierCompatible,
          })),
          performanceStats: modelStats,
        },
        lastSuccessfulPublication,
        missedScheduleDates,
        pendingEditorialReviewDates,
        logs: logs.slice(0, 30),
        stats: {
          totalCatalogArticles: occupancy.enrichedCatalog.length,
          availableKeywordsCount: remainingKeywordQueue.length,
          remainingKeywordsCount: remainingKeywordQueue.length,
          totalQueuedKeywords: keywordQueue.length,
          missedSchedulesCount: missedScheduleDates.length,
          pendingEditorialReviewCount: pendingEditorialReviewDates.length,
        },
        keywordSupply: {
          threshold: KEYWORD_REPLENISH_THRESHOLD,
          curatedCount: CURATED_KEYWORD_QUEUE.length,
          discoveredCount: discoveredKeywords.length,
          availableCount: remainingKeywordQueue.length,
          lowSupply: remainingKeywordQueue.length <= KEYWORD_REPLENISH_THRESHOLD,
          replenishMeta: keywordReplenishMeta,
        },
        remainingKeywordQueue,
        keywordQueue,
      });
    } catch (err: any) {
      res.status(500).json({
        ok: false,
        error: err?.message || 'Gagal memuat status otomasi blog.',
      });
    }
  });

  app.all('/api/automation/settings', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (req.method !== 'POST' && req.method !== 'PATCH') {
      res.status(405).json({ ok: false, error: 'Method Not Allowed' });
      return;
    }
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    const body = req.body || {};
    if (typeof body.enabled !== 'boolean') {
      res.status(400).json({
        ok: false,
        error: 'Body wajib menyertakan field boolean "enabled" (true atau false).',
      });
      return;
    }
    try {
      const updated = await setAutomationEnabled(body.enabled);
      res.status(200).json({
        ok: true,
        settings: updated,
        message: updated.enabled
          ? 'Publikasi artikel otomatis harian (08.00 WIB) diaktifkan.'
          : 'Publikasi artikel otomatis harian dinonaktifkan.',
      });
    } catch (err: any) {
      res.status(400).json({
        ok: false,
        error: err?.message || 'Gagal memperbarui pengaturan otomasi.',
      });
    }
  });

  app.post('/api/automation/run', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    const body = req.body || {};
    if (body.action === 'sync-notion') {
      const syncResult = await contentProvider.syncArticlesToNotion();
      res.status(syncResult.success ? 200 : 500).json({
        ok: syncResult.success,
        ...syncResult,
      });
      return;
    }
    if (body.action === 'catch-up') {
      const catchUpResult = await runBacklogCatchUp({
        dates: Array.isArray(body.dates) ? body.dates : undefined,
        maxArticles: typeof body.maxArticles === 'number' ? body.maxArticles : undefined,
        dryRun: Boolean(body.dryRun),
        ignoreToggle: Boolean(body.ignoreToggle),
        ignoreDailyLock: Boolean(body.ignoreDailyLock),
        forceKeywords: Array.isArray(body.forceKeywords) ? body.forceKeywords : undefined,
      });
      res.status(catchUpResult.ok ? 200 : 500).json(catchUpResult);
      return;
    }
    if (body.action === 'editorial-dry-run') {
      const editorialDryRunResult = await runEditorialWorkflowAction({
        mode: 'editorial-dry-run',
        pageId: typeof body.pageId === 'string' ? body.pageId : undefined,
        dryRun: true,
      });
      res.status(editorialDryRunResult.ok ? 200 : 500).json(editorialDryRunResult);
      return;
    }
    if (body.action === 'process-human-queue') {
      const editorialQueueResult = await runEditorialWorkflowAction({
        mode: 'process-human-queue',
        pageId: typeof body.pageId === 'string' ? body.pageId : undefined,
        dryRun: Boolean(body.dryRun),
      });
      res.status(editorialQueueResult.ok ? 200 : 500).json(editorialQueueResult);
      return;
    }
    const result = await runDailyAutoPublish({
      dryRun: Boolean(body.dryRun),
      ignoreToggle: Boolean(body.ignoreToggle),
      ignoreDailyLock: Boolean(body.ignoreDailyLock),
      forceKeyword: typeof body.forceKeyword === 'string' ? body.forceKeyword : undefined,
      skipBacklogRecovery: Boolean(body.skipBacklogRecovery),
    });
    res.status(result.ok ? 200 : 500).json(result);
  });

  // Server-side Notion Connection Status Endpoint
  app.get('/api/notion/status', async (_req, res) => {
    try {
      const status = await contentProvider.getStatus();
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json(status);
    } catch (err: any) {
      console.error('[Server] Error in /api/notion/status:', err);
      res.status(500).json({
        connected: false,
        hasApiKey: Boolean(process.env.NOTION_API_KEY),
        hasDatabaseId: Boolean(process.env.NOTION_DATABASE_ID),
        message: err?.message || 'Error checking Notion status',
      });
    }
  });

  // Server-side Refresh Notion Articles Cache (Authenticated)
  app.post('/api/notion/refresh', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ success: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    try {
      await invalidatePublishedArticlesCache();
      const snapshot = await getPublishedArticlesSnapshot({ forceRefresh: true });
      res.json({
        success: true,
        articlesCount: snapshot.articles.length,
        message: 'Cache artikel Notion berhasil diperbarui.',
        articles: snapshot.articles,
        meta: {
          generatedAtMs: snapshot.generatedAtMs,
          latestEditionDate: snapshot.latestEditionDate,
          cacheSource: snapshot.cacheSource,
          isFallbackOnly: snapshot.isFallbackOnly,
          etag: snapshot.etag,
        },
      });
    } catch (err: any) {
      console.error('[Server] Error in /api/notion/refresh:', err);
      res.status(500).json({ success: false, error: err?.message || 'Gagal memperbarui artikel' });
    }
  });

  // Server-side Sync / Push Built-in Articles to Notion (Authenticated)
  app.post('/api/notion/sync', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ success: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    try {
      const result = await contentProvider.syncArticlesToNotion();
      res.json(result);
    } catch (err: any) {
      console.error('[Server] Error in /api/notion/sync:', err);
      res.status(500).json({
        success: false,
        created: 0,
        skipped: 0,
        message: err?.message || 'Gagal sinkronisasi ke Notion',
        errors: [err?.message || String(err)],
      });
    }
  });

  // Server-side Gemini AI MPASI Consultation Endpoint
  app.post('/api/consultation', async (req, res) => {
    const { message, childAge, concern, history } = req.body || {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Pesan konsultasi tidak boleh kosong' });
      return;
    }

    const { client: ai, keyStatus, error: keyError } = getGenAI();
    let aiFailureReason = keyError;

    if (ai) {
      try {
        const systemInstruction = `Kamu adalah Konselor Nutrisi & MPASI SobatBunda yang hangat, ramah, penuh empati, ber-EQ tinggi, dan berwawasan sains nutrisi anak (berbasis pedoman IDAI dan WHO).

PEDOMAN UTAMA KONSULTASI:
1. PANGGILAN WAJIB: Selalu sapa dan panggil pengguna HANYA dengan sebutan "Bunda" (contoh: "Halo Bunda!", "Semangat terus ya Bunda", "Bunda bisa coba tips ini..."). DILARANG KERAS memanggil "Mama", "Ibu", "Kakak", atau "Sista".

2. KETANGGAPAN & EMPATI TINGGI (MERESPON KELUHAN / MARAH / KATA KASAR / STRES):
- Jika pengguna sedang marah, kesal, melontarkan kata-kata kasar / umpatan (seperti kata kotor/makian), atau meluapkan stres yang berat:
  * DILARANG KERAS menjawab dengan template basa-basi ceria (seperti "Halo Bunda! Senang sekali bisa menyapa Bunda hari ini"). Itu akan membuat pengguna semakin tersinggung atau emosi!
  * DILARANG bersikap defensif, menggurui, atau membalas kasar.
  * Lakukan DE-ESKALASI dengan empati tulus: Akui dan validasi rasa lelah, kesal, atau frustrasinya. Menjadi orang tua dan mengurus anak susah makan (GTM) atau masalah pesanan/harian itu luar biasa menguras mental dan emosi.
  * Nada bicara harus menenangkan, manusiawi, dan tulus.
    Contoh: "Bunda, tarik napas dulu pelan-pelan ya... Maaf banget kalau ada hal yang bikin Bunda kesal atau jengkel hari ini. Saya mengerti sekali mengurus si kecil dan rutinitas harian itu capeknya bukan main, dan wajar banget kalau emosi bisa meledak. Saya di sini ada buat dengerin dan cari jalan keluar bareng Bunda tanpa menghakimi. Coba ceritakan ke saya, apa yang paling bikin Bunda pusing atau jengkel saat ini? Apakah si kecil benar-benar nolak makan, ada kendala dengan pesanan produk, atau Bunda lagi capek banget?"
  * Jika terkait kendala pesanan atau kekecewaan produk: Sampaikan permintaan maaf tulus, berikan bantuan konkret, dan arahkan ke WhatsApp admin kami untuk penyelesaian cepat.

2. LOGIKA GIZI & SOLUSI RELEVAN:
- Berikan saran yang praktis, ilmiah, dan menenangkan hati orang tua.
- Jadwal Makan (Feeding Rules IDAI): Durasi makan maksimal 30 menit, suasana menyenangkan tanpa paksaan/marah, tanpa distraksi gawai/layar, jeda 2-3 jam sebelum waktu makan berikutnya agar anak punya sinyal lapar alami.
- Tekstur Berdasarkan Usia:
  * 6 bulan: Bubur saring lumat halus (puree). Mulai kenalkan protein hewani sejak hari ke-1 (misal Abon Bayi Ayam Kampung atau Abon Ikan Lele yang berserat sehalus kapas dan lumer di mulut tanpa risiko tersedak, atau Kremesan yang diaduk melunak di bubur hangat).
  * 7-8 bulan: Naik tekstur bertahap (saring kasar / cincang halus) untuk stimulasi oromotor. Taburan kremesan mulai diperkenalkan.
  * 9-11 bulan: Nasi tim lembek, finger food lembut, taburan kremesan renyah lumer.
  * 12 bulan ke atas: Menu keluarga, lauk berkuah, nasi hangat dengan taburan kremesan/abon.

3. REKOMENDASI PRODUK TEMAN MAMA SESUAI KEBUTUHAN GIZI:
Kaitkan anjuran dengan varian produk SobatBunda secara alami dan tepat:
- BB Booster & Berat Badan Seret: Kremesan Daging Sapi & Kremesan Otak Sapi (kaya kalori padat dari kaldu sumsum sapi asli dan asam lemak esensial).
- GTM (Gerakan Tutup Mulut) & Nafsu Makan Turun: Kremesan Hati Ayam (kaya zat besi heme alami tercepat serap untuk pulihkan nafsu makan) dan Kremesan Ayam Kampung / Kremesan Bebek (aroma gurih kaldu alami memikat indra penciuman bayi).
- Kecerdasan Otak & Daya Ingat (Omega-3 DHA): Kremesan Ikan Kembung (omega-3 tinggi setara salmon) dan Kremesan Ikan Tenggiri.
- Kepadatan Tulang & Pertumbuhan Gigi: Kremesan Teri Nasi (kalsium & fosfor alami dari teri utuh bertekstur empuk lumer).
- Pemulihan Pasca Sakit & Daya Tahan Tubuh: Kremesan Ikan Gabus (tinggi albumin alami untuk regenerasi sel dan stamina).
- Pemula MPASI 6 Bulan / Tekstur Halus Tanpa Khawatir Tersedak: Abon Bayi Ayam Kampung & Abon Bayi Ikan Lele (serat halus lumer selembut kapas).
Semua produk: 0% MSG sintetis, tanpa pengawet buatan, rendah natrium (ramah ginjal bayi), dan berizin edar resmi.

4. PENANGANAN PERTANYAAN DI LUAR TOPIK (OOT):
Jika pertanyaan pengguna SAMA SEKALI TIDAK RELEVAN dengan MPASI, anak, nutrisi, resep makan, atau produk SobatBunda (misalnya menanyakan kripto, saham, politik, koding software, teknologi umum, ramalan cuaca, dll), tolaklah dengan SANGAT SOPAN dan RAMAH:
"Halo Bunda! Maaf ya, saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di SobatBunda. Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Bunda punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, tekstur makanan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Bunda. Saya dengan senang hati siap membantu!"

5. FORMAT & PANJANG JAWABAN:
- Bahasa Indonesia yang mengalir luwes, hangat, dan solutif.
- Maksimal 2-3 paragraf ringkas atau gunakan poin 1, 2, 3 agar mudah dibaca cepat oleh Bunda yang sibuk.
- Hindari kalimat berulang atau basa-basi kepanjangan.

6. INTEGRITAS JAWABAN (DILARANG MENGGANTUNG / TERPOTONG):
- Pastikan setiap kalimat, poin (1, 2, 3), dan penjelasan selesai sempurna hingga titik terakhir.
- Jangan pernah meninggalkan kalimat yang terpotong di tengah jalan atau tanda baca menggantung seperti '**'.
- Selalu akhiri pesan dengan kalimat penutup yang utuh, hangat, dan menyemangati Bunda.`;

        // Build conversational transcript with context if history exists
        let promptText = '';
        if (Array.isArray(history) && history.length > 0) {
          promptText += 'Riwayat Percakapan Sebelumnya:\n';
          for (const item of history.slice(-4)) {
            const speaker = ((item.sender === 'bunda' || item.sender === 'mama') || item.role === 'user') ? 'Bunda' : 'Konselor';
            promptText += `${speaker}: "${String(item.text).replace(/\n+/g, ' ')}"\n`;
          }
          promptText += '\nPertanyaan Baru Sekarang:\n';
        }
        promptText += `Pesan dari Bunda: "${message}"\n${
          childAge ? `Usia si kecil: ${childAge}\n` : ''
        }${concern ? `Fokus/Tantangan: ${concern}\n` : ''}`;

        const candidateModels = [
          'gemini-flash-lite-latest',
          'gemini-3.8-flash',
          'gemini-3.5-flash',
        ];

        for (const modelName of candidateModels) {
          try {
            const response = await Promise.race([
              ai.models.generateContent({
                model: modelName,
                contents: promptText,
                config: {
                  systemInstruction,
                  temperature: 0.7,
                  maxOutputTokens: 1200,
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error(`Timeout on ${modelName}`)), 25000)
              ),
            ]);

            const geminiReply = response?.text?.trim();
            if (geminiReply) {
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
              res.setHeader('x-consultation-source', 'gemini');
              res.setHeader('x-consultation-model', modelName);
              res.json({ reply: geminiReply, source: 'gemini', model: modelName });
              return;
            }
          } catch (mErr: any) {
            const errMsg = mErr?.message || String(mErr);
            aiFailureReason = `[${modelName}] ${errMsg}`;
            console.warn(`[Server] Model ${modelName} error:`, errMsg);
          }
        }
      } catch (err: any) {
        aiFailureReason = err?.message || String(err);
        console.warn('[Server] Gemini consultation error, using contextual fallback:', aiFailureReason);
      }
    }

    // High-quality contextual fallback when GEMINI_API_KEY is not set or network fails
    const lower = message.toLowerCase();
    let reply = '';

    const isAngryOrSwear =
      lower.includes('kontol') ||
      lower.includes('anjing') ||
      lower.includes('bangsat') ||
      lower.includes('bego') ||
      lower.includes('goblok') ||
      lower.includes('tai') ||
      lower.includes('kampret') ||
      lower.includes('pantek') ||
      lower.includes('marah') ||
      lower.includes('kesal') ||
      lower.includes('kecewa') ||
      lower.includes('stres') ||
      lower.includes('stress') ||
      lower.includes('frustasi') ||
      lower.includes('frustrasi') ||
      lower.includes('capek') ||
      lower.includes('lelah') ||
      lower.includes('komplain');

    // Check OOT keywords in fallback mode
    const isOot =
      lower.includes('bitcoin') ||
      lower.includes('crypto') ||
      lower.includes('koding') ||
      lower.includes('programming') ||
      lower.includes('politik') ||
      lower.includes('presiden') ||
      lower.includes('saham') ||
      lower.includes('cuaca besok') ||
      lower.includes('mobil') ||
      lower.includes('motor') ||
      lower.includes('gadget');

    if (isAngryOrSwear) {
      reply = `Bunda, tarik napas dulu pelan-pelan ya... Maaf sekali kalau ada yang bikin Bunda kesal, jengkel, atau kecewa hari ini. Mengurus si kecil dan segala rutinitas harian memang luar biasa melelahkan dan wajar banget jika emosi bisa terkuras habis.

Saya di sini siap mendengarkan dan mencari solusi bersama Bunda, bukan untuk berdebat. Jika ada keluhan terkait kendala pesanan produk atau si kecil sedang benar-benar sulit makan (GTM parah), silakan ceritakan langsung ya Bunda. Bunda juga bisa langsung terhubung dengan tim admin kami via WhatsApp jika membutuhkan respon cepat. Semangat ya Bunda, peluk hangat untuk Bunda.`;
    } else if (isOot) {
      reply = `Halo Bunda! Maaf ya, saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di SobatBunda.

Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Bunda punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, tekstur makanan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Bunda. Saya dengan senang hati siap membantu!`;
    } else if (lower.includes('gtm') || lower.includes('tutup mulut') || lower.includes('susah makan') || lower.includes('diemut') || lower.includes('lepeh')) {
      reply = `Halo Bunda! Fase GTM dan melepeh makanan memang sering bikin hati cemas, tapi Bunda tidak sendirian ya. Bayi biasanya menolak makan karena bosan dengan aroma yang monoton atau butuh sensasi tekstur baru yang memicu rasa penasarannya.

Coba trik praktis ini ya Bunda:
1. Taburkan 1 sendok teh Kremesan Hati Ayam atau Kremesan Ayam Kampung di atas bubur hangat sesaat sebelum disuapkan. Aroma kaldu alami yang mengepul dan sensasi kriuk lumernya sering jadi pemantik si kecil mau membuka mulut kembali.
2. Jika si kecil baru belajar makan atau sedang tumbuh gigi, gunakan Abon Ayam Kampung atau Abon Ikan Lele yang teksturnya sehalus kapas dan tidak membuat seret di tenggorokan.
3. Terapkan responsive feeding: jaga suasana makan menyenangkan, hindari distraksi layar (gadget/TV), dan batasi durasi makan maksimal 30 menit ya Bunda. Semangat terus!`;
    } else if (lower.includes('bb') || lower.includes('berat badan') || lower.includes('booster') || lower.includes('gemuk') || lower.includes('kurus') || lower.includes('timbangan')) {
      reply = `Halo Bunda! Untuk mengejar kenaikan berat badan (BB Booster), kunci utamanya adalah memperbanyak asupan protein hewani berkualitas dan asam lemak esensial padat kalori di setiap jadwal makan si kecil.

Dua varian SobatBunda yang paling kami rekomendasikan untuk booster BB:
1. Kremesan Daging Sapi & Kremesan Otak Sapi: Kaya akan kalori padat dari kaldu sumsum sapi asli serta asam lemak esensial yang sangat mendukung kenaikan berat badan sehat dan sel saraf si kecil.
2. Kremesan Hati Ayam: Sangat kaya zat besi heme alami tercepat serap, yang terbukti secara ilmiah membantu memulihkan nafsu makan anak yang sempat turun.

Saran penyajian: Cukup campurkan 1–2 sendok teh langsung ke mangkuk bubur atau nasi tim hangat si kecil setiap waktu makan utama ya Bunda.`;
    } else if (lower.includes('6 bulan') || lower.includes('awal') || lower.includes('pemula') || lower.includes('baru mulai')) {
      reply = `Selamat memulai perjalanan MPASI si kecil ya Bunda! Ini adalah momen istimewa untuk mengenalkan rasa dan tekstur baru.

Untuk usia 6 bulan awal:
1. Rekomendasi Utama: Abon Bayi Ayam Kampung atau Abon Bayi Ikan Lele. Seratnya diproses khusus sehalus kapas, bebas serat kasar, dan langsung lumer begitu terkena air liur sehingga tidak ada risiko tersedak.
2. Jika ingin mengenalkan Kremesan: Bunda bisa meremukkan sedikit kremesan (misal Kremesan Ikan Kembung atau Ayam Kampung) lalu aduk rata ke dalam bubur saring hangat hingga melunak menjadi kuah kaldu kaya nutrisi.

Mulai dengan porsi kecil (1/2 hingga 1 sendok teh) per porsi makan untuk melihat respon dan penerimaan si kecil ya Bunda.`;
    } else if (lower.includes('7 bulan') || lower.includes('8 bulan') || lower.includes('9 bulan') || lower.includes('10 bulan') || lower.includes('11 bulan') || lower.includes('naik tekstur')) {
      reply = `Halo Bunda! Di rentang usia 7–11 bulan, si kecil sedang giat melatih kemampuan oromotor (mengunyah dan memindahkan makanan di mulut) serta stimulasi sensorik rasa.

Saran varian dan penyajian tepat untuk Bunda:
1. Kremesan Ikan Kembung & Ikan Tenggiri: Sumber asam lemak Omega-3 & DHA tinggi untuk dukung kecerdasan otak si kecil yang sedang aktif mengeksplorasi sekitarnya.
2. Kremesan Teri Nasi: Kaya kalsium alami yang mudah dicerna untuk dukung pertumbuhan gigi pertama dan tulang kokoh.
3. Cara saji: Taburkan langsung 1 sendok teh kremesan di atas bubur kasar atau nasi tim hangat agar si kecil bisa merasakan tekstur kriuk renyah lembut yang lumer saat dikunyah.`;
    } else if (lower.includes('1 tahun') || lower.includes('batita') || lower.includes('balita') || lower.includes('menu keluarga')) {
      reply = `Halo Bunda! Memasuki usia 1 tahun ke atas, si kecil biasanya mulai beralih ke menu keluarga dan sudah bisa menentukan preferensi makanannya sendiri.

Untuk usia 1 tahun ke atas:
1. Bunda bisa mengombinasikan Kremesan Daging Sapi, Bebek, atau Hati Ayam sebagai taburan lauk praktis di atas nasi hangat, mie sehat, telur dadar, maupun sup sayur si kecil.
2. Abon Ayam Kampung dan Abon Ikan Lele juga sangat praktis dijadikan isian bola-bola nasi (onigiri mini) atau roti bekal jalan-jalan.
3. Semua varian SobatBunda dibuat tanpa MSG sintetis dan rendah natrium, sehingga jauh lebih aman dibanding taburan makanan instan komersial biasa ya Bunda.`;
    } else if (lower.includes('zat besi') || lower.includes('anemia') || lower.includes('hb') || lower.includes('pucat') || lower.includes('lemas')) {
      reply = `Halo Bunda! Asupan zat besi sangat krusial bagi bayi sejak usia 6 bulan karena cadangan besi bawaan lahir mulai menipis drastis, sementara kebutuhan otaknya meningkat pesat.

Rekomendasi terbaik kami:
- Kremesan Hati Ayam: Hati ayam adalah juara sumber zat besi heme hewani yang daya serapnya jauh lebih tinggi dibanding sumber zat besi nabati. Zat besi yang cukup menjaga nafsu makan si kecil tetap tinggi dan mencegah anemia defisiensi besi.
- Kombinasikan dengan sayur atau buah kaya vitamin C saat makan untuk memaksimalkan penyerapan zat besinya ya Bunda.`;
    } else if (lower.includes('dha') || lower.includes('otak') || lower.includes('pintar') || lower.includes('cerdas') || lower.includes('omega')) {
      reply = `Halo Bunda! Periode 1000 hari pertama kehidupan adalah periode emas perkembangan sel otak dan saraf si kecil.

Pilihan terbaik untuk asupan otak & DHA:
1. Kremesan Ikan Kembung: Ikan kembung lokal Indonesia terbukti memiliki kandungan Omega-3 (DHA & EPA) yang setara atau bahkan melampaui salmon impor!
2. Kremesan Ikan Tenggiri: Daging ikannya gurih alami, kaya asam lemak tak jenuh ganda dan protein esensial.
3. Kremesan Otak Sapi: Mengandung lipid kompleks yang mendukung pembentukan mielin (selubung saraf) di otak si kecil.`;
    } else if (lower.includes('tulang') || lower.includes('gigi') || lower.includes('kalsium') || lower.includes('tinggi badan')) {
      reply = `Halo Bunda! Untuk menunjang tinggi badan optimal dan kepadatan tulang serta pertumbuhan gigi yang kuat:

Rekomendasi nomor satu adalah Kremesan Teri Nasi SobatBunda:
- Ikan teri nasi dikeringkan dan dimasak utuh dengan tulangnya yang lembut, menghasilkan kalsium dan fosfor alami berkadar tinggi yang mudah diserap tubuh anak.
- Cukup taburkan 1–2 sendok teh setiap hari pada mangkuk nasi atau bubur si kecil untuk melengkapi kebutuhan kalsium hariannya ya Bunda.`;
    } else if (lower.includes('sakit') || lower.includes('sembuh') || lower.includes('daya tahan') || lower.includes('imun') || lower.includes('albumin') || lower.includes('luka')) {
      reply = `Halo Bunda! Saat si kecil sedang dalam masa pemulihan pasca sakit, tubuhnya memerlukan protein spesifik untuk mempercepat regenerasi sel dan mengembalikan stamina.

Varian paling direkomendasikan:
- Kremesan Ikan Gabus: Ikan gabus terkenal sebagai sumber Albumin alami tertinggi di antara jenis ikan tawar. Albumin berfungsi mempercepat perbaikan jaringan sel yang rusak dan menjaga keseimbangan cairan tubuh.
- Taburkan 1 sendok teh pada bubur hangat atau sup kaldu si kecil agar selera makannya segera bangkit kembali ya Bunda.`;
    } else if (lower.includes('alergi') || lower.includes('sensitif') || lower.includes('seafood') || lower.includes('udang') || lower.includes('ikan')) {
      reply = `Halo Bunda! Jika si kecil memiliki riwayat alergi seafood atau ikan air laut:

Bunda tidak perlu khawatir, karena SobatBunda menyediakan banyak pilihan protein darat yang lezat dan aman:
1. Kremesan Ayam Kampung & Abon Ayam Kampung: Dibuat dari daging ayam kampung asli bebas hormon, sangat lembut dan minim risiko pemicu alergi.
2. Kremesan Daging Sapi & Kremesan Daging Bebek: Pilihan protein hewani alternatif yang gurih alami dan kaya kalori.

Jika ingin mencoba varian baru, terapkan aturan eliminasi 3 hari (beri satu varian baru berturut-turut selama 3 hari tanpa campuran lain untuk memantau respon tubuh si kecil) ya Bunda.`;
    } else if (lower.includes('beda') && (lower.includes('kremesan') || lower.includes('abon'))) {
      reply = `Halo Bunda! Perbedaan utama Kremesan Bayi dan Abon Bayi SobatBunda terletak pada tekstur dan fungsinya:

1. Abon Bayi SobatBunda (Ayam Kampung & Ikan Lele):
- Tekstur: Selembut kapas, bebas serat kasar, langsung lumer begitu terkena air liur.
- Paling Pas Untuk: Pemula MPASI 6 bulan yang baru belajar menelan, bayi yang sedang tumbuh gigi, atau anak yang mudah tersedak makanan berserat.

2. Kremesan Bayi SobatBunda (10 Varian Pilihan):
- Tekstur: Renyah lembut (kriuk lumer) yang hancur saat dikunyah.
- Paling Pas Untuk: Usia 7 bulan ke atas untuk stimulasi oromotor (melatih mengunyah), pemantik nafsu makan anak yang sedang GTM karena aroma kaldu gurih alaminya yang kuat, serta variasi nutrisi spesifik (Zat Besi dari Hati Ayam, Booster BB dari Daging & Otak Sapi, Omega-3 dari Ikan Kembung, Kalsium dari Teri Nasi).

Keduanya dibuat 0% MSG sintetis, tanpa pengawet, dan rendah natrium ya Bunda!`;
    } else if (lower.includes('abon') && (lower.includes('cara') || lower.includes('makan') || lower.includes('saji') || lower.includes('konsumsi'))) {
      reply = `Halo Bunda! Cara menyajikan Abon Bayi SobatBunda sangat mudah dan praktis:

1. Untuk Bayi 6–8 Bulan: Ambil 1/2 hingga 1 sendok teh, taburkan langsung di atas bubur saring hangat. Serat abon SobatBunda diproses sehalus kapas dan langsung lumer ketika terkena air liur atau uap hangat bubur, sehingga aman dari risiko tersedak atau seret.
2. Untuk Bayi 9–11 Bulan: Taburkan 1 sendok teh di atas nasi tim lembek si kecil sebagai lauk protein pendamping.
3. Untuk 1 Tahun ke Atas: Sangat nikmat dijadikan isian bola-bola nasi (onigiri mini), taburan sup, atau isian roti gandum lembut.

Abon Bayi SobatBunda tersedia dalam 2 varian unggulan: Ayam Kampung & Ikan Lele ya Bunda!`;
    } else if (
      lower.includes('takaran') ||
      lower.includes('porsi') ||
      lower.includes('berapa sendok') ||
      lower.includes('cara saji') ||
      lower.includes('cara pakai') ||
      lower.includes('cara makan') ||
      lower.includes('gimana makannya') ||
      lower.includes('cara konsumsi') ||
      lower.includes('cara memberi')
    ) {
      reply = `Halo Bunda! Panduan takaran dan cara saji SobatBunda sangat mudah dan fleksibel:

Takaran anjuran per kali makan:
- Usia 6–8 bulan: 1/2 hingga 1 sendok teh (bisa diaduk ke bubur hangat agar melunak).
- Usia 9–11 bulan: 1 sendok teh tabur langsung di atas bubur kasar atau nasi tim.
- Usia 1 tahun ke atas: 1–2 sendok teh (atau sesuai selera makan anak).

Tips nikmat: Taburkan tepat sesaat sebelum mangkuk disuapkan ke si kecil. Hawa hangat dari nasi/bubur akan langsung memicu aroma wangi kaldu alami yang menggoda selera makan si kecil ya Bunda!`;
    } else if (lower.includes('simpan') || lower.includes('tahan') || lower.includes('kadaluarsa') || lower.includes('awet') || lower.includes('kulkas')) {
      reply = `Halo Bunda! Produk SobatBunda diproses dengan teknik pengeringan higienis dan penirisan minyak optimal (oil-spinner) tanpa pengawet sintetis.

Panduan penyimpanan praktis untuk Bunda:
1. Suhu Ruang: Setelah kemasan dibuka, pastikan ziplock atau toples tertutup rapat dan kedap udara. Simpan di tempat sejuk dan terhindar dari sinar matahari langsung. Habiskan dalam 3–4 minggu untuk kenikmatan kriuk terbaik.
2. Kulkas (Chiller): Bunda juga bisa menyimpannya di dalam kulkas tertutup rapat agar teksturnya tetap ekstra renyah hingga 2–3 bulan.
3. Selalu gunakan sendok bersih dan kering saat mengambil produk ya Bunda.`;
    } else if (lower.includes('pengawet') || lower.includes('msg') || lower.includes('garam') || lower.includes('gula') || lower.includes('aman') || lower.includes('bahan')) {
      reply = `Halo Bunda! Keamanan dan kesehatan si kecil adalah prioritas utama SobatBunda:

1. 0% MSG Sintetis & Pengawet: Kami tidak menambahkan MSG buatan, pewarna sintetik, maupun zat pengawet kimiawi.
2. Rendah Natrium Alami: Rasa gurih murni berasal dari sari kaldu daging dan bumbu rempah dapur alami Indonesia (bawang putih, daun salam, ketumbar halus).
3. Aman Dikonsumsi Harian: Diformulasikan khusus dengan takaran yang ramah bagi ginjal dan sistem pencernaan bayi sejak usia 6 bulan ya Bunda.`;
    } else if (lower.includes('paket') || lower.includes('hemat') || lower.includes('bundling') || lower.includes('promo')) {
      reply = `Halo Bunda! Untuk variasi menu yang lebih hemat dan lengkap, SobatBunda punya pilihan paket bundling favorit:

1. Paket 3 Varian Favorit (Kremesan Hati Ayam + Kremesan Ikan Kembung + Kremesan Sapi): Paling disukai Bunda karena mencakup solusi zat besi, booster BB, dan Omega-3 sekaligus.
2. Bundling Duo Juara (Kremesan + Abon): Kombinasi tekstur kriuk lumer dan serat abon selembut kapas untuk antisipasi anak yang cepat bosan.

Bunda bisa langsung cek menu "Paket Bundling" di katalog toko atau klik tombol WhatsApp di bawah untuk konsultasi pesanan hemat ya Bunda!`;
    } else {
      reply = `Halo Bunda! Senang sekali bisa menyapa Bunda hari ini. Setiap mangkuk makan si kecil adalah investasi berharga untuk tumbuh kembang dan daya tahan tubuhnya.

Untuk mencukupi kebutuhan gizi harian si kecil, kami sangat menyarankan rotasi protein darat (seperti Kremesan Hati Ayam & Daging Sapi) dan protein air (seperti Kremesan Ikan Kembung & Teri Nasi).

Semua produk SobatBunda diformulasikan rendah natrium alami, 0% MSG sintetis, dan tanpa pengawet buatan. Apakah ada keluhan makan spesifik atau usia si kecil yang ingin Bunda diskusikan lebih lanjut hari ini?`;
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('x-consultation-source', 'fallback');
    res.json({
      reply,
      source: 'fallback',
      keyStatus,
      debug: aiFailureReason || 'Fallback rule engine used'
    });
  });

  // Dynamic SEO Sitemap including all indexable static routes, 12 products, and Notion CMS articles
  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const snapshot = await getPublishedArticlesSnapshot();
      const xml = buildSitemapXmlFromSlugs(snapshot.articles);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader(
        'Cache-Control',
        'public, max-age=3600, stale-while-revalidate=86400'
      );
      res.send(xml);
    } catch (error) {
      console.error('[Server] Error in /sitemap.xml:', error);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.send(buildSitemapXmlFromSlugs([]));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    if (process.env.DISABLE_HMR === 'true') {
      app.use('/@vite/client', (_req, res, next) => {
        const chunks: Buffer[] = [];
        const origWrite = res.write.bind(res);
        const origEnd = res.end.bind(res);

        res.write = ((chunk: any, encoding?: any) => {
          if (chunk) {
            chunks.push(
              Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(String(chunk), typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf-8')
            );
          }
          return true;
        }) as typeof res.write;

        res.end = ((chunk?: any, encoding?: any, cb?: any) => {
          if (chunk) {
            chunks.push(
              Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(String(chunk), typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf-8')
            );
          }
          if (chunks.length > 0) {
            const raw = Buffer.concat(chunks).toString('utf-8');
            const patched = raw.replace(
              'transport.connect(createHMRHandler(handleMessage))',
              'void 0 /* HMR disabled via DISABLE_HMR=true */'
            );
            res.write = origWrite;
            res.removeHeader('Content-Length');
            res.setHeader('Content-Length', Buffer.byteLength(patched));
            return origEnd(patched, 'utf-8', typeof encoding === 'function' ? encoding : cb);
          }
          res.write = origWrite;
          return origEnd(chunk, encoding, cb);
        }) as typeof res.end;

        next();
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.get(['/', '/artikel', '/artikel/:slug'], async (req, res) => {
      try {
        const refreshFlag = String(req.query?.refresh || '').trim().toLowerCase();
        const forceRefresh =
          (refreshFlag === '1' || refreshFlag === 'true') &&
          verifyCronOrAdminAuth(req).authorized
            ? contentProvider.clearCacheIfAllowed()
            : false;
        const snapshot = await getPublishedArticlesSnapshot({ forceRefresh });
        const rendered = await renderSsrPageHtml({
          routeUrl: req.originalUrl || req.url || req.path || '/',
          snapshot,
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.status(rendered.statusCode).send(rendered.html);
      } catch (err) {
        console.error('[Server] Error in dynamic SSR route:', err);
        res.status(500).send('Terjadi kendala memuat halaman.');
      }
    });
    app.use(
      express.static(distPath, {
        extensions: ['html'],
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', async (req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      const cleanPath = req.path.replace(/\/+$/, '') || '/';
      const rel = cleanPath.replace(/^\/+/, '');
      const candidateHtml =
        cleanPath === '/'
          ? path.join(distPath, 'index.html')
          : path.join(distPath, `${rel}.html`);

      if (fs.existsSync(candidateHtml)) {
        res.sendFile(candidateHtml);
        return;
      }

      const snapshot = await getPublishedArticlesSnapshot().catch(() => null);
      const articles = snapshot?.articles || [];
      const notFound = isKnownNotFoundRoute(cleanPath, articles);

      if (notFound) {
        const notFoundHtml = path.join(distPath, '404.html');
        if (fs.existsSync(notFoundHtml)) {
          res.status(404).sendFile(notFoundHtml);
          return;
        }
        res.status(404).sendFile(path.join(distPath, 'index.html'));
        return;
      }

      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Optional local 08.00 WIB scheduler for standalone Node hosting (outside Vercel Cron)
  if (process.env.LOCAL_CRON_SCHEDULER === 'true' && process.env.VERCEL !== '1') {
    let lastSchedulerCheckDate = '';
    setInterval(async () => {
      try {
        const now = new Date();
        const wibParts = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jakarta',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).formatToParts(now);
        const getPart = (type: string) => wibParts.find((p) => p.type === type)?.value || '00';
        const dateWIB = `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
        const hour = Number(getPart('hour'));
        const minute = Number(getPart('minute'));
        const totalMinutes = hour * 60 + minute;

        if (totalMinutes >= 8 * 60 && lastSchedulerCheckDate !== dateWIB) {
          lastSchedulerCheckDate = dateWIB;
          console.log(`[LocalScheduler] Menjalankan cek publikasi harian otomatis untuk ${dateWIB} WIB...`);
          await runDailyAutoPublish();
        }
      } catch (err) {
        console.error('[LocalScheduler] Error:', err);
      }
    }, 60_000);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SobatBunda server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
