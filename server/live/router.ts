import express, { type Request, type Response } from 'express';
import {
  LIVE_METRIC_KEYS,
  LIVE_UPLOAD_LIMITS,
  type LiveEvidenceVisibility,
  type LiveMetricKey,
} from '../../src/lib/liveChronicleTypes.ts';
import {
  getAuthStatusSummary,
  getConfiguredAdminSecret,
  hashAdminPassword,
  isSameOriginOrNonBrowser,
  issueAdminSessionToken,
  verifyAdminPassword,
  verifyLiveAdminAuth,
} from './auth.ts';
import { isGeminiExtractorConfigured } from './extractor.ts';
import {
  checkUploadRateLimit,
  decodeBase64ImagePayload,
  sanitizeDisplayFilename,
} from './imageSecurity.ts';
import {
  applyReconciliationActions,
  attachEvidenceBatchToSession,
  buildBlobInboxListing,
  buildPresentationSnapshot,
  buildReconciliationPreview,
  bulkApproveSafeEvidence,
  bulkSetSessionCategory,
  clearAiQuotaState,
  confirmSessionsBatch,
  createSessionFromEvidenceBatch,
  deleteEvidenceRecord,
  deleteSessionRecord,
  getReconciliationPreview,
  importFromBlobInbox,
  mergeTwoSessions,
  processUploadedEvidenceFile,
  retryOrReprocessEvidence,
  splitEvidenceToSession,
  updateEvidenceVisibilityOrRedaction,
  updateLiveChronicleConfig,
  updateSessionManually,
} from './sessionEngine.ts';
import {
  getLiveStorageHealth,
  mutateLiveStore,
  readBlobInboxObjectBytes,
  readEvidenceImageBytes,
  readLiveStore,
  validateBlobInboxPathname,
} from './storage.ts';
import type {
  SellerCenterApprovalStatus,
  SellerCenterReportType,
  SellerCenterVisibility,
} from '../../src/lib/sellerCenterTypes.ts';
import {
  buildSellerCenterPresentationSnapshot,
  deleteSellerCenterEvidence,
  processSellerCenterUpload,
  retrySellerCenterExtraction,
  updateSellerCenterEvidence,
} from './sellerCenterEngine.ts';
import { readSellerCenterStore } from './sellerCenterStorage.ts';

function getClientKey(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

function sendSafeError(res: Response, err: any, fallbackMessage: string) {
  const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
  res.status(status).json({
    ok: false,
    code: err?.code || undefined,
    error: err?.message || fallbackMessage,
  });
}

function stripSensitiveEvidenceFields(ev: any) {
  const { storageKey: _sk, sourceBlobPathname: _sbp, redactedStorageKey, ...rest } = ev;
  return {
    ...rest,
    hasRedactedCopy: Boolean(redactedStorageKey),
    previewUrl: `/api/live/evidence/${ev.id}/image`,
    publicImageUrl:
      ev.visibility === 'public_safe' && (!ev.hasPrivateInfo || Boolean(redactedStorageKey))
        ? `/api/live/public-image/${ev.id}`
        : null,
  };
}

function stripSensitiveSellerCenterFields(ev: any) {
  const { storageKey: _sk, redactedStorageKey, ...rest } = ev;
  return {
    ...rest,
    hasRedactedCopy: Boolean(redactedStorageKey),
    previewUrl: `/api/live/seller-center/evidence/${ev.id}/image`,
    publicImageUrl:
      ev.approvalStatus === 'approved' &&
      ev.visibility === 'public_safe' &&
      (!ev.hasPrivateInfo || Boolean(redactedStorageKey))
        ? `/api/live/seller-center/public-image/${ev.id}`
        : null,
  };
}

export function createLiveChronicleRouter() {
  const router = express.Router();

  // Security headers for every LIVE Chronicle API endpoint
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Scoped JSON limit (16 MB) strictly for LIVE screenshot uploads
  router.use(express.json({ limit: '16mb' }));

  // Origin check for browser mutations (allows direct Bearer non-browser API calls)
  router.use((req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!isSameOriginOrNonBrowser(req)) {
        res.status(403).json({ ok: false, error: 'Cross-origin mutation rejected.' });
        return;
      }
    }
    next();
  });

  // ---------------- Public Read-Only Presentation Data Interface (for Batch 02) ----------------
  router.get('/presentation', async (_req, res) => {
    try {
      const snapshot = await buildPresentationSnapshot();
      res.status(200).json(snapshot);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat data presentasi LIVE Chronicle.');
    }
  });

  // Public-safe evidence image proxy (STRICTLY blocks private / unredacted originals)
  router.get('/public-image/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^ev-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti tidak valid.' });
        return;
      }
      const store = await readLiveStore();
      const ev = store.evidence.find((e) => e.id === id);
      if (!ev || ev.visibility !== 'public_safe') {
        res.status(404).json({ ok: false, error: 'Gambar publik tidak tersedia.' });
        return;
      }
      // Never serve an unredacted private screenshot publicly
      if (ev.hasPrivateInfo && !ev.redactedStorageKey) {
        res.status(403).json({ ok: false, error: 'Bukti mengandung info pribadi dan belum diredaksi.' });
        return;
      }
      const targetKey = ev.redactedStorageKey || ev.storageKey;
      const targetMime = ev.redactedMimeType || ev.mimeType;
      const bytes = await readEvidenceImageBytes({
        storageKey: targetKey,
        storageProvider: ev.storageProvider,
        sourceBlobPathname: ev.redactedStorageKey ? null : ev.sourceBlobPathname,
      });
      if (!bytes) {
        res.status(404).json({ ok: false, error: 'File gambar tidak ditemukan.' });
        return;
      }
      res.setHeader('Content-Type', targetMime);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).send(bytes);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat gambar publik.');
    }
  });

  // ---------------- Public Read-Only Seller Center Presentation Data ----------------
  router.get('/seller-center/presentation', async (_req, res) => {
    try {
      const snapshot = await buildSellerCenterPresentationSnapshot();
      res.status(200).json(snapshot);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat data Seller Center.');
    }
  });

  // Public-safe Seller Center evidence image proxy (STRICTLY approved + public_safe + redacted if sensitive)
  router.get('/seller-center/public-image/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^sc-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti Seller Center tidak valid.' });
        return;
      }
      const store = await readSellerCenterStore();
      const ev = store.evidence.find((e) => e.id === id);
      if (!ev || ev.approvalStatus !== 'approved' || ev.visibility !== 'public_safe') {
        res.status(404).json({ ok: false, error: 'Gambar bukti Seller Center belum tersedia publik.' });
        return;
      }
      if (ev.hasPrivateInfo && !ev.redactedStorageKey) {
        res.status(403).json({
          ok: false,
          error: 'Bukti mengandung info pribadi dan belum memiliki salinan teredaksi.',
        });
        return;
      }
      const targetKey = ev.redactedStorageKey || ev.storageKey;
      const targetMime = ev.redactedMimeType || ev.mimeType;
      const bytes = await readEvidenceImageBytes({
        storageKey: targetKey,
        storageProvider: ev.storageProvider,
      });
      if (!bytes) {
        res.status(404).json({ ok: false, error: 'File gambar tidak ditemukan.' });
        return;
      }
      res.setHeader('Content-Type', targetMime);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).send(bytes);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat bukti publik Seller Center.');
    }
  });

  // ---------------- Admin Authentication Routes ----------------
  router.get('/auth/status', async (req, res) => {
    try {
      const store = await readLiveStore();
      const authStatus = getAuthStatusSummary(store.authCredential);
      const authCheck = verifyLiveAdminAuth(req, store.authCredential);
      res.status(200).json({
        ok: true,
        authenticated: authCheck.authorized,
        authMethod: authCheck.method || null,
        ...authStatus,
        storage: getLiveStorageHealth(),
        geminiConfigured: isGeminiExtractorConfigured(),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memeriksa status autentikasi.');
    }
  });

  router.post('/auth/setup', async (req, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 8) {
        res.status(400).json({
          ok: false,
          error: 'Kata sandi admin minimal 8 karakter.',
        });
        return;
      }
      if (getConfiguredAdminSecret()) {
        res.status(409).json({
          ok: false,
          error: 'ADMIN_API_SECRET sudah dikonfigurasi di server. Gunakan kredensial tersebut untuk masuk.',
        });
        return;
      }
      await mutateLiveStore((store) => {
        if (store.authCredential) {
          const err = new Error('Kredensial admin pertama sudah diklaim.') as Error & {
            statusCode?: number;
          };
          err.statusCode = 409;
          throw err;
        }
        store.authCredential = hashAdminPassword(password);
      });
      const session = issueAdminSessionToken('live-admin');
      res.status(201).json({
        ok: true,
        token: session.token,
        expiresAtIso: session.expiresAtIso,
        message: 'Kata sandi admin pertama berhasil ditetapkan.',
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menetapkan kata sandi admin pertama.');
    }
  });

  router.post('/auth/login', async (req, res) => {
    try {
      const rate = checkUploadRateLimit(`login:${getClientKey(req)}`, 1);
      if (!rate.allowed) {
        res.status(429).json({
          ok: false,
          error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        });
        return;
      }

      const secretOrPassword =
        typeof req.body?.password === 'string'
          ? req.body.password.trim()
          : typeof req.body?.secret === 'string'
          ? req.body.secret.trim()
          : '';
      if (!secretOrPassword) {
        res.status(400).json({ ok: false, error: 'Masukkan kata sandi atau ADMIN_API_SECRET.' });
        return;
      }

      const store = await readLiveStore();
      const envSecret = getConfiguredAdminSecret();

      let valid = false;
      if (envSecret && secretOrPassword.length === envSecret.length) {
        // Re-verify using timing-safe helper via synthetic request
        valid = verifyLiveAdminAuth(
          { headers: { authorization: `Bearer ${secretOrPassword}` } },
          store.authCredential
        ).authorized;
      }
      if (!valid && store.authCredential) {
        valid = verifyAdminPassword(secretOrPassword, store.authCredential);
      }

      if (!valid) {
        res.status(401).json({ ok: false, error: 'Kredensial admin tidak cocok.' });
        return;
      }

      const session = issueAdminSessionToken('live-admin');
      res.status(200).json({
        ok: true,
        token: session.token,
        expiresAtIso: session.expiresAtIso,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memverifikasi login admin.');
    }
  });

  router.post('/auth/logout', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // ---------------- Middleware: Admin Auth Required Below ----------------
  router.use(async (req, res, next) => {
    try {
      const store = await readLiveStore();
      const auth = verifyLiveAdminAuth(req, store.authCredential);
      if (!auth.authorized) {
        const status = auth.statusCode || 401;
        res.status(status).json({
          ok: false,
          code: auth.code || undefined,
          error: auth.reason || 'Unauthorized',
        });
        return;
      }
      next();
    } catch (err) {
      sendSafeError(res, err, 'Gagal memverifikasi akses admin.');
    }
  });

  // ---------------- Admin Dashboard Read ----------------
  router.get('/state', async (_req, res) => {
    try {
      const store = await readLiveStore();
      const reconciliation = buildReconciliationPreview(store);
      res.status(200).json({
        ok: true,
        sessions: store.sessions,
        evidence: store.evidence.map(stripSensitiveEvidenceFields),
        config: store.config,
        stats: {
          duplicateSkippedCount: store.stats?.duplicateSkippedCount || 0,
        },
        reconciliation,
        aiQuotaState: store.aiQuotaState || null,
        storage: getLiveStorageHealth(),
        geminiConfigured: isGeminiExtractorConfigured(),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat data LIVE Chronicle Studio.');
    }
  });

  // ---------------- Reconciliation Preview & Confirmed Apply ----------------
  router.get('/reconciliation', async (_req, res) => {
    try {
      const preview = await getReconciliationPreview();
      res.status(200).json({ ok: true, preview });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat pratinjau rekonsiliasi.');
    }
  });

  router.post('/reconciliation/apply', async (req, res) => {
    try {
      const rawActions = Array.isArray(req.body?.actions) ? req.body.actions : [];
      if (rawActions.length === 0) {
        res.status(400).json({ ok: false, error: 'Tidak ada tindakan rekonsiliasi yang dipilih.' });
        return;
      }
      if (rawActions.length > 50) {
        res.status(400).json({ ok: false, error: 'Maksimal 50 tindakan per permintaan.' });
        return;
      }
      const allowed = new Set(['merge', 'apply_date', 'confirm_new', 'dismiss']);
      const actions = rawActions
        .filter((a: any) => a && typeof a.proposalId === 'string' && allowed.has(a.action))
        .map((a: any) => ({
          proposalId: String(a.proposalId).trim(),
          action: a.action as 'merge' | 'apply_date' | 'confirm_new' | 'dismiss',
          sourceSessionId: typeof a.sourceSessionId === 'string' ? a.sourceSessionId.trim() : null,
          targetSessionId: typeof a.targetSessionId === 'string' ? a.targetSessionId.trim() : null,
          proposedDateIso: typeof a.proposedDateIso === 'string' ? a.proposedDateIso.trim() : null,
        }));
      if (actions.length === 0) {
        res.status(400).json({ ok: false, error: 'Format tindakan rekonsiliasi tidak valid.' });
        return;
      }
      const result = await applyReconciliationActions(actions);
      res.status(200).json({ ok: true, ...result });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menerapkan tindakan rekonsiliasi.');
    }
  });

  // Bulk approve safe evidence for portfolio display (blocks unredacted sensitive files)
  router.post('/evidence/bulk-approve', async (req, res) => {
    try {
      const evidenceIds = Array.isArray(req.body?.evidenceIds)
        ? req.body.evidenceIds.filter((id: unknown): id is string => typeof id === 'string' && Boolean(id.trim())).slice(0, 100)
        : [];
      if (evidenceIds.length === 0) {
        res.status(400).json({ ok: false, error: 'Pilih minimal satu bukti untuk disetujui.' });
        return;
      }
      const result = await bulkApproveSafeEvidence(evidenceIds);
      res.status(200).json({ ok: true, ...result });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menyetujui bukti secara massal.');
    }
  });

  // Bulk categorize sessions as official or test broadcasts
  router.post('/sessions/bulk-category', async (req, res) => {
    try {
      const sessionIds = Array.isArray(req.body?.sessionIds)
        ? req.body.sessionIds.filter((id: unknown): id is string => typeof id === 'string' && Boolean(id.trim())).slice(0, 100)
        : [];
      const category = req.body?.category === 'test' ? 'test' : req.body?.category === 'official' ? 'official' : null;
      if (sessionIds.length === 0 || !category) {
        res.status(400).json({ ok: false, error: 'sessionIds dan category (official/test) wajib diisi.' });
        return;
      }
      const result = await bulkSetSessionCategory(sessionIds, category);
      res.status(200).json({ ok: true, ...result });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memperbarui kategori sesi.');
    }
  });

  // Authenticated private evidence image preview
  router.get('/evidence/:id/image', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^ev-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti tidak valid.' });
        return;
      }
      const store = await readLiveStore();
      const ev = store.evidence.find((e) => e.id === id);
      if (!ev) {
        res.status(404).json({ ok: false, error: 'Bukti tidak ditemukan.' });
        return;
      }
      const wantRedacted = req.query.variant === 'redacted' && Boolean(ev.redactedStorageKey);
      const bytes = await readEvidenceImageBytes({
        storageKey: wantRedacted ? ev.redactedStorageKey! : ev.storageKey,
        storageProvider: ev.storageProvider,
        sourceBlobPathname: wantRedacted ? null : ev.sourceBlobPathname,
      });
      if (!bytes) {
        res.status(404).json({ ok: false, error: 'File gambar tidak ditemukan.' });
        return;
      }
      res.setHeader('Content-Type', wantRedacted ? ev.redactedMimeType || ev.mimeType : ev.mimeType);
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.status(200).send(bytes);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat pratinjau screenshot.');
    }
  });

  // ---------------- Authenticated Vercel Blob Folder Routes (live-chronicle/evidence/) ----------------
  router.get('/blob-inbox', async (req, res) => {
    try {
      // Reject any attempt to override prefix or inject external URLs
      if (req.query.url !== undefined || req.query.blobUrl !== undefined || req.query.prefix !== undefined) {
        res.status(400).json({
          ok: false,
          code: 'PARAMETER_NOT_ALLOWED',
          error: 'Prefix dan sumber Blob dikunci secara server-side ke live-chronicle/evidence/.',
        });
        return;
      }
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null;
      const limitRaw = req.query.limit !== undefined ? Number(req.query.limit) : 20;
      const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(50, Math.floor(limitRaw))) : 20;

      const listing = await buildBlobInboxListing({ cursor, limit });
      res.status(200).json({ ok: true, ...listing });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat daftar screenshot dari Vercel Blob.');
    }
  });

  router.get('/blob-inbox/thumbnail', async (req, res) => {
    try {
      // Never accept arbitrary external URLs
      if (req.query.url !== undefined || req.query.blobUrl !== undefined || req.query.downloadUrl !== undefined) {
        res.status(400).json({
          ok: false,
          code: 'EXTERNAL_URL_REJECTED',
          error: 'Thumbnail hanya boleh diambil melalui pathname di folder live-chronicle/evidence/.',
        });
        return;
      }
      const safePath = validateBlobInboxPathname(req.query.pathname, { requireImageExtension: true });
      const fetched = await readBlobInboxObjectBytes(safePath);
      if (!fetched) {
        res.status(404).json({ ok: false, error: 'File tidak ditemukan di folder live-chronicle/evidence/.' });
        return;
      }
      const lower = safePath.toLowerCase();
      const mime = lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.status(200).send(fetched.bytes);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat thumbnail dari Vercel Blob.');
    }
  });

  router.post('/blob-inbox/import', async (req, res) => {
    try {
      const body = req.body || {};
      // Explicitly block arbitrary external URLs or custom prefixes
      if (
        body.url !== undefined ||
        body.blobUrl !== undefined ||
        body.downloadUrl !== undefined ||
        body.sourceUrl !== undefined ||
        body.prefix !== undefined
      ) {
        res.status(400).json({
          ok: false,
          code: 'EXTERNAL_URL_REJECTED',
          error: 'Sumber import harus berupa pathname di folder live-chronicle/evidence/, bukan URL eksternal.',
        });
        return;
      }

      const safePath = validateBlobInboxPathname(body.pathname, { requireImageExtension: true });
      const rate = checkUploadRateLimit(`blob-import:${getClientKey(req)}`, 1);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          ok: false,
          error: `Batas import tercapai. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        });
        return;
      }

      const result = await importFromBlobInbox({
        pathname: safePath,
        hintBroadcastPhoto: Boolean(body.hintBroadcastPhoto),
        visibility: body.visibility === 'public_safe' ? 'public_safe' : 'private',
      });

      if (result.quotaExhausted) {
        res.status(429).json({
          ok: false,
          code: 'GEMINI_QUOTA_EXHAUSTED',
          outcome: 'failed',
          item: result.item,
          evidence: result.evidence ? stripSensitiveEvidenceFields(result.evidence) : null,
          session: result.session,
          error: result.message,
        });
        return;
      }

      res.status(200).json({
        ok: true,
        outcome: result.outcome,
        item: result.item,
        evidence: result.evidence ? stripSensitiveEvidenceFields(result.evidence) : null,
        session: result.session,
        message: result.message,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal mengimpor screenshot dari Vercel Blob.');
    }
  });

  // ---------------- Automated Upload & Extraction ----------------
  router.post('/upload', async (req, res) => {
    try {
      const body = req.body || {};
      const filesInput: Array<{
        filename?: string;
        dataBase64?: string;
        hintBroadcastPhoto?: boolean;
        visibility?: LiveEvidenceVisibility;
      }> = Array.isArray(body.files)
        ? body.files
        : body.dataBase64
        ? [
            {
              filename: body.filename,
              dataBase64: body.dataBase64,
              hintBroadcastPhoto: Boolean(body.hintBroadcastPhoto),
              visibility: body.visibility,
            },
          ]
        : [];

      if (filesInput.length === 0) {
        res.status(400).json({ ok: false, error: 'Tidak ada file gambar yang dikirim.' });
        return;
      }
      if (filesInput.length > LIVE_UPLOAD_LIMITS.maxFilesPerBatch) {
        res.status(400).json({
          ok: false,
          error: `Maksimal ${LIVE_UPLOAD_LIMITS.maxFilesPerBatch} screenshot per unggahan.`,
        });
        return;
      }

      const rate = checkUploadRateLimit(`upload:${getClientKey(req)}`, filesInput.length);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          ok: false,
          error: `Batas unggahan tercapai. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        });
        return;
      }

      const wantSse = String(req.headers.accept || '').includes('text/event-stream');
      if (wantSse && filesInput.length === 1) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();
        const sendEvent = (event: string, data: unknown) => {
          res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        };

        try {
          const item = filesInput[0];
          const bytes = decodeBase64ImagePayload(String(item.dataBase64 || ''));
          if (!bytes) {
            sendEvent('error', { ok: false, error: 'Payload gambar base64 tidak valid.' });
            res.end();
            return;
          }
          sendEvent('stage', { stage: 'uploading' });
          const result = await processUploadedEvidenceFile({
            buffer: bytes,
            originalFilename: sanitizeDisplayFilename(item.filename),
            hintBroadcastPhoto: Boolean(item.hintBroadcastPhoto),
            visibility: item.visibility === 'public_safe' ? 'public_safe' : 'private',
            onStage: (stage) => sendEvent('stage', { stage }),
          });
          sendEvent('done', {
            ok: true,
            result: {
              ...result,
              evidence: stripSensitiveEvidenceFields(result.evidence),
            },
          });
        } catch (err: any) {
          sendEvent('error', {
            ok: false,
            code: err?.code,
            error: err?.message || 'Gagal memproses screenshot.',
          });
        } finally {
          res.end();
        }
        return;
      }

      const results = [];
      for (const item of filesInput) {
        const bytes = decodeBase64ImagePayload(String(item.dataBase64 || ''));
        if (!bytes) {
          results.push({
            ok: false,
            filename: sanitizeDisplayFilename(item.filename),
            error: 'Payload gambar base64 tidak valid.',
          });
          continue;
        }
        try {
          const result = await processUploadedEvidenceFile({
            buffer: bytes,
            originalFilename: sanitizeDisplayFilename(item.filename),
            hintBroadcastPhoto: Boolean(item.hintBroadcastPhoto),
            visibility: item.visibility === 'public_safe' ? 'public_safe' : 'private',
          });
          results.push({
            ok: true,
            ...result,
            evidence: stripSensitiveEvidenceFields(result.evidence),
          });
        } catch (err: any) {
          results.push({
            ok: false,
            code: err?.code,
            filename: sanitizeDisplayFilename(item.filename),
            error: err?.message || 'Gagal memproses screenshot.',
          });
        }
      }

      const anySuccess = results.some((r) => r.ok);
      const firstErrCode =
        results.length > 0 && 'code' in results[0] ? results[0].code : undefined;
      res.status(anySuccess ? 200 : firstErrCode === 'STORAGE_UNCONFIGURED' ? 503 : 400).json({
        ok: anySuccess,
        results,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memproses unggahan screenshot.');
    }
  });

  // ---------------- Exception-Handling Routes ----------------
  router.post('/evidence/:id/retry', async (req, res) => {
    try {
      const result = await retryOrReprocessEvidence(String(req.params.id || '').trim());
      res.status(200).json({
        ok: true,
        evidence: stripSensitiveEvidenceFields(result.evidence),
        session: result.session,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memproses ulang bukti.');
    }
  });

  router.patch('/evidence/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const visibility =
        req.body?.visibility === 'public_safe' || req.body?.visibility === 'private'
          ? (req.body.visibility as LiveEvidenceVisibility)
          : undefined;
      const redactedBytes =
        typeof req.body?.redactedDataBase64 === 'string' && req.body.redactedDataBase64.trim()
          ? decodeBase64ImagePayload(req.body.redactedDataBase64)
          : null;
      if (req.body?.redactedDataBase64 && !redactedBytes) {
        res.status(400).json({ ok: false, error: 'Payload gambar redaksi tidak valid.' });
        return;
      }
      const updated = await updateEvidenceVisibilityOrRedaction(id, {
        visibility,
        redactedImageBuffer: redactedBytes || undefined,
      });
      res.status(200).json({ ok: true, evidence: stripSensitiveEvidenceFields(updated) });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memperbarui visibilitas bukti.');
    }
  });

  router.post('/evidence/:id/split', async (req, res) => {
    try {
      const targetSessionId =
        typeof req.body?.targetSessionId === 'string' && req.body.targetSessionId.trim()
          ? req.body.targetSessionId.trim()
          : null;
      const result = await splitEvidenceToSession(String(req.params.id || '').trim(), targetSessionId);
      res.status(200).json({
        ok: true,
        evidence: stripSensitiveEvidenceFields(result.evidence),
        session: result.session,
        previousSessionId: result.previousSessionId,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memisahkan bukti ke sesi lain.');
    }
  });

  router.delete('/evidence/:id', async (req, res) => {
    try {
      await deleteEvidenceRecord(String(req.params.id || '').trim());
      res.status(200).json({ ok: true });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menghapus bukti.');
    }
  });

  router.post('/sessions/confirm-batch', async (req, res) => {
    try {
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      if (rawItems.length === 0) {
        res.status(400).json({ ok: false, error: 'Tidak ada sesi yang dipilih untuk dikonfirmasi.' });
        return;
      }
      if (rawItems.length > 50) {
        res.status(400).json({ ok: false, error: 'Maksimal 50 sesi per batch konfirmasi.' });
        return;
      }
      const items = rawItems
        .map((item: any) => ({
          sessionId: typeof item?.sessionId === 'string' ? item.sessionId.trim() : '',
          broadcastDateIso:
            typeof item?.broadcastDateIso === 'string' && item.broadcastDateIso.trim()
              ? item.broadcastDateIso.trim()
              : null,
        }))
        .filter((item: { sessionId: string }) => Boolean(item.sessionId));

      if (items.length === 0) {
        res.status(400).json({ ok: false, error: 'ID sesi tidak valid.' });
        return;
      }

      const result = await confirmSessionsBatch(items);
      res.status(200).json({
        ok: true,
        confirmed: result.confirmed,
        skipped: result.skipped,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal mengonfirmasi sesi secara batch.');
    }
  });

  const parseStrictManualFields = (body: any) => {
    const errors: string[] = [];
    const out: {
      broadcastDateIso?: string | null;
      startTimeLocal?: string | null;
      endTimeLocal?: string | null;
      durationMinutes?: number | null;
      liveTitle?: string | null;
      accountHandle?: string | null;
      summaryNote?: string | null;
      thumbnailEvidenceId?: string | null;
      sessionCategory?: 'official' | 'test';
      metrics?: Partial<Record<LiveMetricKey, number | null>>;
      confirmValidated?: boolean;
    } = {};

    if ('broadcastDateIso' in body) {
      const raw = body.broadcastDateIso;
      if (raw === null || raw === '') {
        out.broadcastDateIso = null;
      } else if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
        out.broadcastDateIso = raw.trim();
      } else {
        errors.push('Format tanggal siaran harus YYYY-MM-DD.');
      }
    }

    for (const timeField of ['startTimeLocal', 'endTimeLocal'] as const) {
      if (timeField in body) {
        const raw = body[timeField];
        if (raw === null || raw === '') {
          out[timeField] = null;
        } else if (typeof raw === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.trim())) {
          out[timeField] = raw.trim();
        } else {
          errors.push(`Format ${timeField === 'startTimeLocal' ? 'jam mulai' : 'jam selesai'} harus HH:mm.`);
        }
      }
    }

    if ('durationMinutes' in body) {
      const raw = body.durationMinutes;
      if (raw === null || raw === '') {
        out.durationMinutes = null;
      } else {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0 || n > 1440) {
          errors.push('Durasi harus berupa angka 0–1440 menit atau kosong (null).');
        } else {
          out.durationMinutes = n;
        }
      }
    }

    if ('liveTitle' in body) {
      out.liveTitle =
        typeof body.liveTitle === 'string' && body.liveTitle.trim()
          ? body.liveTitle.trim().slice(0, 180)
          : null;
    }
    if ('accountHandle' in body) {
      out.accountHandle =
        typeof body.accountHandle === 'string' && body.accountHandle.trim()
          ? body.accountHandle.trim().slice(0, 80)
          : null;
    }
    if ('summaryNote' in body) {
      out.summaryNote =
        typeof body.summaryNote === 'string' && body.summaryNote.trim()
          ? body.summaryNote.trim().slice(0, 600)
          : null;
    }
    if ('thumbnailEvidenceId' in body) {
      out.thumbnailEvidenceId =
        typeof body.thumbnailEvidenceId === 'string' && body.thumbnailEvidenceId.trim()
          ? body.thumbnailEvidenceId.trim()
          : null;
    }
    if (body.sessionCategory !== undefined) {
      if (body.sessionCategory !== 'official' && body.sessionCategory !== 'test') {
        errors.push('Kategori sesi harus "official" atau "test".');
      } else {
        out.sessionCategory = body.sessionCategory;
      }
    }

    if (body.metrics && typeof body.metrics === 'object' && !Array.isArray(body.metrics)) {
      const metricsOut: Partial<Record<LiveMetricKey, number | null>> = {};
      for (const key of LIVE_METRIC_KEYS) {
        if (key in body.metrics) {
          const raw = body.metrics[key];
          if (raw === null || raw === '') {
            metricsOut[key] = null;
          } else {
            const n = Number(raw);
            if (!Number.isFinite(n) || n < 0) {
              errors.push(`Nilai metrik "${key}" harus angka >= 0 atau kosong (null).`);
            } else {
              metricsOut[key] = n;
            }
          }
        }
      }
      out.metrics = metricsOut;
    }

    if (typeof body.confirmValidated === 'boolean') {
      out.confirmValidated = body.confirmValidated;
    }

    return { ok: errors.length === 0, errors, data: out };
  };

  router.post('/ai-quota/clear', async (_req, res) => {
    try {
      await clearAiQuotaState();
      res.status(200).json({ ok: true });
    } catch (err) {
      sendSafeError(res, err, 'Gagal mereset status kuota AI.');
    }
  });

  router.post('/sessions/create-from-evidence', async (req, res) => {
    try {
      const body = req.body || {};
      const rawIds = Array.isArray(body.evidenceIds) ? body.evidenceIds : [];
      const evidenceIds = Array.from(
        new Set(rawIds.map((id: unknown) => (typeof id === 'string' ? id.trim() : '')).filter(Boolean))
      ) as string[];
      if (evidenceIds.length === 0 || evidenceIds.length > 30) {
        res.status(400).json({
          ok: false,
          error: 'Pilih 1 sampai 30 screenshot bukti untuk membuat sesi LIVE baru.',
        });
        return;
      }
      const parsed = parseStrictManualFields(body);
      if (!parsed.ok) {
        res.status(400).json({ ok: false, error: parsed.errors[0] });
        return;
      }
      const result = await createSessionFromEvidenceBatch({
        evidenceIds,
        ...parsed.data,
      });
      res.status(201).json({
        ok: true,
        session: result.session,
        evidence: result.evidence.map(stripSensitiveEvidenceFields),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal membuat sesi LIVE dari screenshot terpilih.');
    }
  });

  router.post('/sessions/:id/attach-evidence', async (req, res) => {
    try {
      const targetSessionId = String(req.params.id || '').trim();
      const rawIds = Array.isArray(req.body?.evidenceIds) ? req.body.evidenceIds : [];
      const evidenceIds = Array.from(
        new Set(rawIds.map((id: unknown) => (typeof id === 'string' ? id.trim() : '')).filter(Boolean))
      ) as string[];
      if (!targetSessionId || evidenceIds.length === 0 || evidenceIds.length > 30) {
        res.status(400).json({
          ok: false,
          error: 'Sesi tujuan dan 1 sampai 30 screenshot bukti wajib valid.',
        });
        return;
      }
      const result = await attachEvidenceBatchToSession({
        evidenceIds,
        targetSessionId,
      });
      res.status(200).json({
        ok: true,
        session: result.session,
        evidence: result.evidence.map(stripSensitiveEvidenceFields),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menggabungkan screenshot ke sesi LIVE.');
    }
  });

  router.patch('/sessions/:id', async (req, res) => {
    try {
      const parsed = parseStrictManualFields(req.body || {});
      if (!parsed.ok) {
        res.status(400).json({ ok: false, error: parsed.errors[0] });
        return;
      }
      const updated = await updateSessionManually(String(req.params.id || '').trim(), parsed.data);
      res.status(200).json({ ok: true, session: updated });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memperbarui sesi LIVE.');
    }
  });

  router.post('/sessions/merge', async (req, res) => {
    try {
      const sourceSessionId = String(req.body?.sourceSessionId || '').trim();
      const targetSessionId = String(req.body?.targetSessionId || '').trim();
      if (!sourceSessionId || !targetSessionId) {
        res.status(400).json({
          ok: false,
          error: 'sourceSessionId dan targetSessionId wajib diisi.',
        });
        return;
      }
      const merged = await mergeTwoSessions(sourceSessionId, targetSessionId);
      res.status(200).json({ ok: true, session: merged });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menggabungkan sesi.');
    }
  });

  router.delete('/sessions/:id', async (req, res) => {
    try {
      await deleteSessionRecord(String(req.params.id || '').trim());
      res.status(200).json({ ok: true });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menghapus sesi LIVE.');
    }
  });

  // ---------------- Configuration ----------------
  router.put('/config', async (req, res) => {
    try {
      const updated = await updateLiveChronicleConfig(req.body || {});
      res.status(200).json({ ok: true, config: updated });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menyimpan konfigurasi LIVE Chronicle.');
    }
  });

  // ---------------- Admin Seller Center Performance Routes ----------------
  router.get('/seller-center/state', async (_req, res) => {
    try {
      const store = await readSellerCenterStore();
      const snapshot = await buildSellerCenterPresentationSnapshot();
      res.status(200).json({
        ok: true,
        evidence: store.evidence.map(stripSensitiveSellerCenterFields),
        snapshot,
        storage: getLiveStorageHealth(),
        geminiConfigured: isGeminiExtractorConfigured(),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat data admin Seller Center.');
    }
  });

  router.get('/seller-center/evidence/:id/image', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^sc-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti Seller Center tidak valid.' });
        return;
      }
      const store = await readSellerCenterStore();
      const ev = store.evidence.find((e) => e.id === id);
      if (!ev) {
        res.status(404).json({ ok: false, error: 'Bukti Seller Center tidak ditemukan.' });
        return;
      }
      const wantRedacted = req.query.variant === 'redacted' && Boolean(ev.redactedStorageKey);
      const bytes = await readEvidenceImageBytes({
        storageKey: wantRedacted ? ev.redactedStorageKey! : ev.storageKey,
        storageProvider: ev.storageProvider,
      });
      if (!bytes) {
        res.status(404).json({ ok: false, error: 'File gambar tidak ditemukan.' });
        return;
      }
      res.setHeader('Content-Type', wantRedacted ? ev.redactedMimeType || ev.mimeType : ev.mimeType);
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.status(200).send(bytes);
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat pratinjau screenshot Seller Center.');
    }
  });

  router.post('/seller-center/upload', async (req, res) => {
    try {
      const body = req.body || {};
      const validTypes: SellerCenterReportType[] = [
        'pra_uts',
        'pasca_uts',
        'full_semester',
        'product_performance',
        'store_health',
        'unknown',
      ];
      const filesInput: Array<{
        filename?: string;
        dataBase64?: string;
        reportTypeHint?: SellerCenterReportType;
      }> = Array.isArray(body.files)
        ? body.files
        : body.dataBase64
        ? [
            {
              filename: body.filename,
              dataBase64: body.dataBase64,
              reportTypeHint: validTypes.includes(body.reportTypeHint)
                ? body.reportTypeHint
                : 'unknown',
            },
          ]
        : [];

      if (filesInput.length === 0) {
        res.status(400).json({ ok: false, error: 'Tidak ada file screenshot yang dikirim.' });
        return;
      }
      if (filesInput.length > LIVE_UPLOAD_LIMITS.maxFilesPerBatch) {
        res.status(400).json({
          ok: false,
          error: `Maksimal ${LIVE_UPLOAD_LIMITS.maxFilesPerBatch} screenshot per unggahan.`,
        });
        return;
      }

      const rate = checkUploadRateLimit(`sc-upload:${getClientKey(req)}`, filesInput.length);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          ok: false,
          error: `Batas unggahan tercapai. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        });
        return;
      }

      const results = [];
      for (const item of filesInput) {
        const bytes = decodeBase64ImagePayload(String(item.dataBase64 || ''));
        if (!bytes) {
          results.push({
            ok: false,
            filename: sanitizeDisplayFilename(item.filename),
            error: 'Payload gambar base64 tidak valid.',
          });
          continue;
        }
        try {
          const hint = validTypes.includes(item.reportTypeHint as SellerCenterReportType)
            ? (item.reportTypeHint as SellerCenterReportType)
            : 'unknown';
          const out = await processSellerCenterUpload({
            buffer: bytes,
            originalFilename: sanitizeDisplayFilename(item.filename),
            reportTypeHint: hint,
          });
          results.push({
            ok: true,
            duplicate: out.duplicate,
            evidence: stripSensitiveSellerCenterFields(out.evidence),
          });
        } catch (err: any) {
          results.push({
            ok: false,
            code: err?.code,
            filename: sanitizeDisplayFilename(item.filename),
            error: err?.message || 'Gagal mengekstrak screenshot Seller Center.',
          });
        }
      }

      const anySuccess = results.some((r) => r.ok);
      res.status(anySuccess ? 200 : 400).json({ ok: anySuccess, results });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memproses unggahan Seller Center.');
    }
  });

  router.patch('/seller-center/evidence/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^sc-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti Seller Center tidak valid.' });
        return;
      }
      const body = req.body || {};
      const validTypes: SellerCenterReportType[] = [
        'pra_uts',
        'pasca_uts',
        'full_semester',
        'product_performance',
        'store_health',
        'unknown',
      ];
      const validStatuses: SellerCenterApprovalStatus[] = [
        'pending_review',
        'approved',
        'flagged',
      ];
      const validVis: SellerCenterVisibility[] = ['private', 'public_safe'];

      let redactedBytes: Buffer | undefined;
      if (typeof body.redactedDataBase64 === 'string' && body.redactedDataBase64.trim()) {
        const decoded = decodeBase64ImagePayload(body.redactedDataBase64);
        if (!decoded) {
          res.status(400).json({ ok: false, error: 'Payload gambar redaksi tidak valid.' });
          return;
        }
        redactedBytes = decoded;
      }

      const updated = await updateSellerCenterEvidence(id, {
        reportType: validTypes.includes(body.reportType) ? body.reportType : undefined,
        approvalStatus: validStatuses.includes(body.approvalStatus) ? body.approvalStatus : undefined,
        visibility: validVis.includes(body.visibility) ? body.visibility : undefined,
        period: body.period && typeof body.period === 'object' ? body.period : undefined,
        products: Array.isArray(body.products) ? body.products : undefined,
        storeHealth: body.storeHealth !== undefined ? body.storeHealth : undefined,
        notes: typeof body.notes === 'string' || body.notes === null ? body.notes : undefined,
        redactedImageBuffer: redactedBytes,
      });

      const snapshot = await buildSellerCenterPresentationSnapshot();
      res.status(200).json({
        ok: true,
        evidence: stripSensitiveSellerCenterFields(updated),
        snapshot,
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memperbarui bukti Seller Center.');
    }
  });

  router.post('/seller-center/evidence/:id/retry', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^sc-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti Seller Center tidak valid.' });
        return;
      }
      const updated = await retrySellerCenterExtraction(id);
      res.status(200).json({
        ok: true,
        evidence: stripSensitiveSellerCenterFields(updated),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal mengekstrak ulang bukti Seller Center.');
    }
  });

  router.delete('/seller-center/evidence/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^sc-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ ok: false, error: 'ID bukti Seller Center tidak valid.' });
        return;
      }
      await deleteSellerCenterEvidence(id);
      const snapshot = await buildSellerCenterPresentationSnapshot();
      res.status(200).json({ ok: true, snapshot });
    } catch (err) {
      sendSafeError(res, err, 'Gagal menghapus bukti Seller Center.');
    }
  });

  return router;
}
