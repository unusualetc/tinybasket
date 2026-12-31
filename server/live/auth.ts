import crypto from 'node:crypto';
import type { LiveAdminCredential } from '../../src/lib/liveChronicleTypes.ts';
import { isVercelRuntime } from '../editorial/persistenceStore.ts';

const DEV_EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);
const SESSION_TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export type SessionSecretSource =
  | 'LIVE_SESSION_SECRET'
  | 'ADMIN_API_SECRET'
  | 'dev_fallback'
  | 'missing';

export interface SessionSecretStatus {
  configured: boolean;
  source: SessionSecretSource;
  requiresProductionSecret: boolean;
  message: string | null;
}

function isProductionRuntime(): boolean {
  return isVercelRuntime() || process.env.NODE_ENV === 'production';
}

export function getSessionSecretStatus(): SessionSecretStatus {
  const liveSecret = (process.env.LIVE_SESSION_SECRET || '').trim();
  if (liveSecret) {
    return {
      configured: true,
      source: 'LIVE_SESSION_SECRET',
      requiresProductionSecret: false,
      message: null,
    };
  }
  const adminSecret = (process.env.ADMIN_API_SECRET || '').trim();
  if (adminSecret) {
    return {
      configured: true,
      source: 'ADMIN_API_SECRET',
      requiresProductionSecret: false,
      message: null,
    };
  }
  if (isProductionRuntime()) {
    return {
      configured: false,
      source: 'missing',
      requiresProductionSecret: true,
      message:
        'Konfigurasi server belum lengkap: variabel lingkungan LIVE_SESSION_SECRET belum ditetapkan. Tetapkan nilai acak yang stabil di pengaturan Environment Variables Vercel (Production) lalu redeploy agar sesi admin tidak terputus antar instance.',
    };
  }
  return {
    configured: true,
    source: 'dev_fallback',
    requiresProductionSecret: false,
    message: null,
  };
}

function getTokenSigningKeyOrThrow(): Buffer {
  const liveSecret = (process.env.LIVE_SESSION_SECRET || '').trim();
  if (liveSecret) {
    return crypto.createHash('sha256').update(liveSecret, 'utf8').digest();
  }
  const adminSecret = (process.env.ADMIN_API_SECRET || '').trim();
  if (adminSecret) {
    return crypto.createHash('sha256').update(adminSecret, 'utf8').digest();
  }
  if (isProductionRuntime()) {
    const err = new Error(
      getSessionSecretStatus().message ||
        'LIVE_SESSION_SECRET belum dikonfigurasi di server.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'SESSION_SECRET_MISSING';
    throw err;
  }
  // Strictly non-production local preview / unit test convenience only.
  return DEV_EPHEMERAL_FALLBACK_KEY;
}

function getTokenSigningKeyOrNull(): Buffer | null {
  try {
    return getTokenSigningKeyOrThrow();
  } catch {
    return null;
  }
}

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getHeader(req: any, name: string): string {
  const raw = req?.headers?.[name] ?? req?.headers?.[name.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '');
  return typeof raw === 'string' ? raw : '';
}

export function getConfiguredAdminSecret(): string {
  return (process.env.ADMIN_API_SECRET || '').trim();
}

export function hashAdminPassword(password: string): LiveAdminCredential {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return {
    algorithm: 'scrypt',
    saltHex: salt.toString('hex'),
    hashHex: derived.toString('hex'),
    claimedAtIso: new Date().toISOString(),
  };
}

export function verifyAdminPassword(password: string, credential: LiveAdminCredential | null): boolean {
  if (!credential || credential.algorithm !== 'scrypt' || !password) return false;
  try {
    const salt = Buffer.from(credential.saltHex, 'hex');
    const expected = Buffer.from(credential.hashHex, 'hex');
    const derived = crypto.scryptSync(password, salt, expected.length);
    return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

export function issueAdminSessionToken(subject = 'live-admin'): {
  token: string;
  expiresAtIso: string;
} {
  const signingKey = getTokenSigningKeyOrThrow();
  const exp = Date.now() + SESSION_TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ sub: subject, exp, nonce: crypto.randomBytes(8).toString('hex') }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', signingKey).update(payload).digest('base64url');
  return {
    token: `${payload}.${sig}`,
    expiresAtIso: new Date(exp).toISOString(),
  };
}

export function verifyAdminSessionToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const signingKey = getTokenSigningKeyOrNull();
  if (!signingKey) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', signingKey).update(payload).digest('base64url');
  if (!timingSafeEquals(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (decoded.sub !== 'live-admin') return false;
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export function getAuthStatusSummary(credential: LiveAdminCredential | null): {
  mode: 'env_secret' | 'claimed_password' | 'setup_required';
  setupAllowed: boolean;
  message: string;
  sessionSecretConfigured: boolean;
  sessionSecretSource: SessionSecretSource;
  sessionSecretMessage: string | null;
} {
  const secretStatus = getSessionSecretStatus();
  if (getConfiguredAdminSecret()) {
    return {
      mode: 'env_secret',
      setupAllowed: false,
      message: 'Dilindungi oleh ADMIN_API_SECRET server-side.',
      sessionSecretConfigured: secretStatus.configured,
      sessionSecretSource: secretStatus.source,
      sessionSecretMessage: secretStatus.message,
    };
  }
  if (credential) {
    return {
      mode: 'claimed_password',
      setupAllowed: false,
      message: 'Dilindungi oleh kata sandi admin yang tersimpan (scrypt).',
      sessionSecretConfigured: secretStatus.configured,
      sessionSecretSource: secretStatus.source,
      sessionSecretMessage: secretStatus.message,
    };
  }
  return {
    mode: 'setup_required',
    setupAllowed: true,
    message:
      'Belum ada kredensial admin. Tetapkan kata sandi admin pertama untuk membuka LIVE Chronicle Studio.',
    sessionSecretConfigured: secretStatus.configured,
    sessionSecretSource: secretStatus.source,
    sessionSecretMessage: secretStatus.message,
  };
}

export function verifyLiveAdminAuth(
  req: any,
  credential: LiveAdminCredential | null
): {
  authorized: boolean;
  method?: 'env_secret' | 'session_token';
  reason?: string;
  code?: string;
  statusCode?: number;
} {
  const authHeader = getHeader(req, 'authorization');
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const customAdminSecret = getHeader(req, 'x-admin-secret').trim();
  const supplied = bearerToken || customAdminSecret;

  if (!supplied) {
    return {
      authorized: false,
      statusCode: 401,
      reason: 'Akses admin diperlukan. Silakan masuk terlebih dahulu.',
    };
  }

  // 1) Configured ADMIN_API_SECRET always works and takes precedence
  const envSecret = getConfiguredAdminSecret();
  if (envSecret && timingSafeEquals(supplied, envSecret)) {
    return { authorized: true, method: 'env_secret' };
  }

  // 2) Fail clearly in production if signing secret is missing instead of misleading 401
  const secretStatus = getSessionSecretStatus();
  if (!secretStatus.configured) {
    return {
      authorized: false,
      statusCode: 503,
      code: 'SESSION_SECRET_MISSING',
      reason:
        secretStatus.message ||
        'Konfigurasi server belum lengkap: LIVE_SESSION_SECRET belum ditetapkan.',
    };
  }

  // 3) Short-lived signed Bearer session token issued after login/setup
  if (verifyAdminSessionToken(supplied)) {
    return { authorized: true, method: 'session_token' };
  }

  // 4) Avoid leaking whether env secret or password mode is active
  if (!envSecret && !credential) {
    return {
      authorized: false,
      statusCode: 401,
      reason: 'Setup kata sandi admin pertama diperlukan.',
    };
  }
  return {
    authorized: false,
    statusCode: 401,
    reason: 'Sesi atau kredensial admin tidak valid.',
  };
}

/**
 * Checks whether an incoming mutation origin matches the request host when Origin is present.
 * Blocks cross-origin CSRF attempts while allowing direct server-to-server Bearer calls.
 */
export function isSameOriginOrNonBrowser(req: any): boolean {
  const origin = getHeader(req, 'origin').trim();
  if (!origin) return true;
  const host = (getHeader(req, 'x-forwarded-host') || getHeader(req, 'host')).split(',')[0].trim();
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}
