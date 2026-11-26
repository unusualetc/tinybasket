import crypto from 'node:crypto';
import { isVercelRuntime } from './persistenceStore.ts';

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

export function verifyCronOrAdminAuth(req: any): {
  authorized: boolean;
  reason?: string;
} {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const adminSecret = (process.env.ADMIN_API_SECRET || '').trim();
  const configuredSecrets = [cronSecret, adminSecret].filter(Boolean);

  const authHeader = getHeader(req, 'authorization');
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const customSecret =
    getHeader(req, 'x-cron-secret').trim() ||
    getHeader(req, 'x-admin-secret').trim();
  const supplied = bearerToken || customSecret;

  if (configuredSecrets.length > 0) {
    if (!supplied) {
      return { authorized: false, reason: 'Header Authorization Bearer token diperlukan.' };
    }
    const matched = configuredSecrets.some((sec) => timingSafeEquals(supplied, sec));
    if (!matched) {
      return { authorized: false, reason: 'Kredensial tidak valid.' };
    }
    return { authorized: true };
  }

  // Fail closed in Vercel or production builds if CRON_SECRET / ADMIN_API_SECRET are not set
  if (isVercelRuntime() || process.env.NODE_ENV === 'production') {
    return {
      authorized: false,
      reason:
        'CRON_SECRET atau ADMIN_API_SECRET belum dikonfigurasi di server environment variables.',
    };
  }

  // Local non-production loopback allowance for developer testing when secrets aren't set yet
  const remoteAddr = String(
    req?.ip || req?.socket?.remoteAddress || req?.connection?.remoteAddress || ''
  );
  const isLoopback =
    remoteAddr === '127.0.0.1' ||
    remoteAddr === '::1' ||
    remoteAddr === '::ffff:127.0.0.1';

  if (isLoopback) {
    return { authorized: true };
  }

  return {
    authorized: false,
    reason: 'CRON_SECRET atau ADMIN_API_SECRET wajib dikonfigurasi untuk akses non-lokal.',
  };
}
