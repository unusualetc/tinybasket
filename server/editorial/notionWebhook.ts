import crypto from 'node:crypto';
import { verifyCronOrAdminAuth } from './auth.ts';
import {
  getKVCredentials,
  invalidatePublishedArticlesCache,
  kvCommand,
} from './persistenceStore.ts';

const INVALIDATING_EVENT_PREFIXES = ['page.', 'database.', 'data_source.'];
const WEBHOOK_VERIFICATION_TOKEN_KEY = 'sobatbunda:notion:webhook_verification_token';
const VERIFICATION_TOKEN_TTL_SECONDS = 900; // 15 minutes
const MAX_VERIFICATION_TOKEN_LENGTH = 512;

interface PendingVerificationRecord {
  token: string;
  receivedAtIso: string;
  expiresAtMs: number;
}

let inMemoryVerificationToken: PendingVerificationRecord | null = null;

function readHeader(req: any, name: string): string {
  const raw = req?.headers?.[name] ?? req?.headers?.[name.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '');
  return typeof raw === 'string' ? raw : '';
}

function readQueryParam(req: any, name: string): string {
  const raw = req?.query?.[name];
  if (Array.isArray(raw)) return String(raw[0] || '').trim();
  if (typeof raw === 'string') return raw.trim();
  if (typeof req?.url === 'string' && req.url.includes('?')) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      return (parsed.searchParams.get(name) || '').trim();
    } catch {
      return '';
    }
  }
  return '';
}

function timingSafeEqualsHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function extractWebhookRawBody(req: any): Buffer {
  if (Buffer.isBuffer(req?.body) && req.body.length > 0) {
    return req.body;
  }
  if (typeof req?.body === 'string' && req.body.length > 0) {
    return Buffer.from(req.body, 'utf8');
  }
  if (Buffer.isBuffer(req?.rawBody) && req.rawBody.length > 0) {
    return req.rawBody;
  }
  if (typeof req?.rawBody === 'string' && req.rawBody.length > 0) {
    return Buffer.from(req.rawBody, 'utf8');
  }
  if (req?.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }
  return Buffer.alloc(0);
}

export function verifyNotionWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string,
  secret: string
): boolean {
  const cleanSecret = secret.trim();
  const cleanHeader = signatureHeader.trim();
  if (!cleanSecret || !cleanHeader) return false;

  const expectedHex = crypto
    .createHmac('sha256', cleanSecret)
    .update(rawBody)
    .digest('hex');
  const expected = `sha256=${expectedHex}`;

  return timingSafeEqualsHex(cleanHeader, expected);
}

function shouldInvalidateForEvent(eventType: string): boolean {
  if (!eventType) return false;
  const lower = eventType.trim().toLowerCase();
  return INVALIDATING_EVENT_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

async function savePendingVerificationToken(token: string): Promise<'kv' | 'memory'> {
  const nowMs = Date.now();
  const record: PendingVerificationRecord = {
    token,
    receivedAtIso: new Date(nowMs).toISOString(),
    expiresAtMs: nowMs + VERIFICATION_TOKEN_TTL_SECONDS * 1000,
  };
  inMemoryVerificationToken = record;

  if (getKVCredentials().configured) {
    try {
      await kvCommand([
        'SET',
        WEBHOOK_VERIFICATION_TOKEN_KEY,
        JSON.stringify(record),
        'EX',
        VERIFICATION_TOKEN_TTL_SECONDS,
      ]);
      return 'kv';
    } catch {
      return 'memory';
    }
  }
  return 'memory';
}

async function readPendingVerificationToken(): Promise<{
  token: string;
  receivedAtIso: string;
  expiresInSeconds: number;
  storage: 'kv' | 'memory';
} | null> {
  const nowMs = Date.now();

  if (getKVCredentials().configured) {
    try {
      const raw = await kvCommand(['GET', WEBHOOK_VERIFICATION_TOKEN_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as Partial<PendingVerificationRecord>;
        if (
          typeof parsed.token === 'string' &&
          parsed.token.length > 0 &&
          typeof parsed.expiresAtMs === 'number' &&
          parsed.expiresAtMs > nowMs
        ) {
          return {
            token: parsed.token,
            receivedAtIso: parsed.receivedAtIso || new Date(nowMs).toISOString(),
            expiresInSeconds: Math.max(1, Math.ceil((parsed.expiresAtMs - nowMs) / 1000)),
            storage: 'kv',
          };
        }
      }
    } catch {
      // fall through to in-memory record if available
    }
  }

  if (inMemoryVerificationToken && inMemoryVerificationToken.expiresAtMs > nowMs) {
    return {
      token: inMemoryVerificationToken.token,
      receivedAtIso: inMemoryVerificationToken.receivedAtIso,
      expiresInSeconds: Math.max(
        1,
        Math.ceil((inMemoryVerificationToken.expiresAtMs - nowMs) / 1000)
      ),
      storage: 'memory',
    };
  }

  inMemoryVerificationToken = null;
  return null;
}

export async function clearPendingVerificationToken(): Promise<void> {
  inMemoryVerificationToken = null;
  if (getKVCredentials().configured) {
    try {
      await kvCommand(['DEL', WEBHOOK_VERIFICATION_TOKEN_KEY]);
    } catch {
      // ignore transient KV delete errors
    }
  }
}

export async function notionWebhookHandler(req: any, res: any): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const webhookSecret = (process.env.NOTION_WEBHOOK_SECRET || '').trim();

  // Authenticated admin retrieval of the temporary initial verification token
  if (req.method === 'GET') {
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    if (webhookSecret) {
      await clearPendingVerificationToken();
      res.status(200).json({
        ok: true,
        configured: true,
        verificationTokenAvailable: false,
      });
      return;
    }
    const pending = await readPendingVerificationToken();
    if (!pending) {
      res.status(200).json({
        ok: true,
        configured: false,
        verificationTokenAvailable: false,
      });
      return;
    }
    const consumeFlag = readQueryParam(req, 'consume').toLowerCase();
    const consumed = consumeFlag === '1' || consumeFlag === 'true';
    if (consumed) {
      await clearPendingVerificationToken();
    }
    res.status(200).json({
      ok: true,
      configured: false,
      verificationTokenAvailable: true,
      verificationToken: pending.token,
      receivedAtIso: pending.receivedAtIso,
      expiresInSeconds: pending.expiresInSeconds,
      storage: pending.storage,
      consumed,
    });
    return;
  }

  // Authenticated cleanup of any pending verification token
  if (req.method === 'DELETE') {
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({ ok: false, error: auth.reason || 'Unauthorized' });
      return;
    }
    await clearPendingVerificationToken();
    res.status(200).json({ ok: true, cleared: true });
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE');
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  const rawBody = extractWebhookRawBody(req);
  let payload: Record<string, any> | null = null;
  try {
    const text = rawBody.toString('utf8').trim();
    if (!text) {
      res.status(400).json({ ok: false, error: 'Payload webhook kosong.' });
      return;
    }
    const parsed = JSON.parse(text);
    payload = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    res.status(400).json({ ok: false, error: 'Format JSON webhook tidak valid.' });
    return;
  }

  if (!payload) {
    res.status(400).json({ ok: false, error: 'Payload webhook harus berupa objek JSON.' });
    return;
  }

  const signatureHeader = readHeader(req, 'x-notion-signature');
  const rawVerificationToken =
    typeof payload.verification_token === 'string' ? payload.verification_token.trim() : '';
  const isVerificationHandshake = rawVerificationToken.length > 0 && !payload.type;

  // Allow safe initial subscription verification handshake when secret is not configured yet.
  // Stores token briefly for authenticated admin retrieval via GET /api/notion/webhook.
  // Never echoes verification_token in the public POST response, never logs it, and never invalidates caches.
  if (isVerificationHandshake && !webhookSecret) {
    if (rawVerificationToken.length > MAX_VERIFICATION_TOKEN_LENGTH) {
      res.status(400).json({ ok: false, error: 'Token verifikasi tidak valid.' });
      return;
    }
    const storage = await savePendingVerificationToken(rawVerificationToken);
    console.info(
      `[NotionWebhook] Verification handshake received and stored temporarily (${storage}) for authenticated retrieval via GET /api/notion/webhook.`
    );
    res.status(200).json({
      ok: true,
      verificationReceived: true,
      verificationStored: storage,
      invalidated: false,
    });
    return;
  }

  if (webhookSecret) {
    if (signatureHeader) {
      if (!verifyNotionWebhookSignature(rawBody, signatureHeader, webhookSecret)) {
        res.status(401).json({ ok: false, error: 'Tanda tangan webhook tidak valid.' });
        return;
      }
    } else {
      const auth = verifyCronOrAdminAuth(req);
      if (!auth.authorized) {
        res.status(401).json({ ok: false, error: 'Header X-Notion-Signature diperlukan.' });
        return;
      }
    }
  } else {
    const auth = verifyCronOrAdminAuth(req);
    if (!auth.authorized) {
      res.status(401).json({
        ok: false,
        error: auth.reason || 'NOTION_WEBHOOK_SECRET belum dikonfigurasi.',
      });
      return;
    }
  }

  if (isVerificationHandshake) {
    res.status(200).json({ ok: true, verificationReceived: true, invalidated: false });
    return;
  }

  const eventType = typeof payload.type === 'string' ? payload.type.trim() : '';
  if (!shouldInvalidateForEvent(eventType)) {
    res.status(200).json({ ok: true, invalidated: false, eventType: eventType || 'ignored' });
    return;
  }

  try {
    await invalidatePublishedArticlesCache();
    res.status(200).json({ ok: true, invalidated: true, eventType });
  } catch (err) {
    console.warn('[NotionWebhook] Cache invalidation error:', err instanceof Error ? err.message : err);
    res.status(500).json({ ok: false, error: 'Gagal menyegarkan cache artikel.' });
  }
}
