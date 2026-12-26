import express, { type Request, type Response } from 'express';
import {
  LIVE_UPLOAD_LIMITS,
  type LiveEvidenceVisibility,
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
  buildPresentationSnapshot,
  deleteEvidenceRecord,
  deleteSessionRecord,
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
  readEvidenceImageBytes,
  readLiveStore,
} from './storage.ts';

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
  const { storageKey: _sk, redactedStorageKey, ...rest } = ev;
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
        res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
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
      res.status(200).json({
        ok: true,
        sessions: store.sessions,
        evidence: store.evidence.map(stripSensitiveEvidenceFields),
        config: store.config,
        storage: getLiveStorageHealth(),
        geminiConfigured: isGeminiExtractorConfigured(),
      });
    } catch (err) {
      sendSafeError(res, err, 'Gagal memuat data LIVE Chronicle Studio.');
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

  router.patch('/sessions/:id', async (req, res) => {
    try {
      const updated = await updateSessionManually(String(req.params.id || '').trim(), req.body || {});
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

  return router;
}
