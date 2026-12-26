import crypto from 'node:crypto';
import {
  LIVE_UPLOAD_LIMITS,
  type LiveAllowedMimeType,
} from '../../src/lib/liveChronicleTypes.ts';

export interface ValidatedImageInfo {
  mimeType: LiveAllowedMimeType;
  extension: 'png' | 'jpg' | 'webp';
  widthPx: number;
  heightPx: number;
  sizeBytes: number;
  contentHash: string;
  perceptualHash: string;
}

const EXTENSION_BY_MIME: Record<LiveAllowedMimeType, 'png' | 'jpg' | 'webp'> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export function extensionForMime(mime: LiveAllowedMimeType): 'png' | 'jpg' | 'webp' {
  return EXTENSION_BY_MIME[mime];
}

/**
 * Sanitizes an untrusted upload filename strictly for display metadata.
 * Storage keys NEVER use this value.
 */
export function sanitizeDisplayFilename(raw: unknown): string {
  const input = typeof raw === 'string' ? raw : 'screenshot.png';
  // Strip any path segments, control characters, quotes, angle brackets
  const base = input
    .replace(/\\/g, '/')
    .split('/')
    .pop() || 'screenshot';
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'screenshot').slice(0, 120);
}

/**
 * Sniffs actual binary magic bytes rather than trusting Content-Type or filename.
 */
export function detectImageMimeFromBytes(buffer: Buffer): LiveAllowedMimeType | null {
  if (!buffer || buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: "RIFF" <4 bytes> "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function parsePngDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 24) return null;
  if (buffer.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height } : null;
}

function parseJpegDimensions(buffer: Buffer): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buffer.length && buffer[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buffer.length) break;
    const marker = buffer[offset];
    offset += 1;

    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) break;

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && segmentLength >= 7 && offset + 7 <= buffer.length) {
      const height = buffer.readUInt16BE(offset + 3);
      const width = buffer.readUInt16BE(offset + 5);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += segmentLength;
  }
  return null;
}

function parseWebpDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 30) return null;
  const chunkType = buffer.subarray(12, 16).toString('ascii');

  if (chunkType === 'VP8X' && buffer.length >= 30) {
    const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
    const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunkType === 'VP8 ' && buffer.length >= 30) {
    // Check start code 9D 01 2A at byte 23
    if (buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a) {
      const width = buffer.readUInt16LE(26) & 0x3fff;
      const height = buffer.readUInt16LE(28) & 0x3fff;
      return width > 0 && height > 0 ? { width, height } : null;
    }
  }

  if (chunkType === 'VP8L' && buffer.length >= 25) {
    if (buffer[20] === 0x2f) {
      const bits = buffer.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return width > 0 && height > 0 ? { width, height } : null;
    }
  }

  return null;
}

export function parseImageDimensions(
  buffer: Buffer,
  mimeType: LiveAllowedMimeType
): { width: number; height: number } | null {
  if (mimeType === 'image/png') return parsePngDimensions(buffer);
  if (mimeType === 'image/jpeg') return parseJpegDimensions(buffer);
  if (mimeType === 'image/webp') return parseWebpDimensions(buffer);
  return null;
}

export function computeContentHash(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Lightweight 64-bit structural fingerprint sampled evenly across the image payload
 * combined with aspect ratio bucket, used ONLY as a near-duplicate warning signal
 * (never to auto-merge distinct sessions).
 */
export function computePerceptualFingerprint(
  buffer: Buffer,
  widthPx: number,
  heightPx: number
): string {
  const buckets = 64;
  const values: number[] = [];
  const startOffset = Math.min(64, Math.floor(buffer.length * 0.05));
  const span = Math.max(1, buffer.length - startOffset);

  for (let i = 0; i < buckets; i += 1) {
    const start = startOffset + Math.floor((i * span) / buckets);
    const end = Math.min(buffer.length, startOffset + Math.floor(((i + 1) * span) / buckets));
    let sum = 0;
    let count = 0;
    const step = Math.max(1, Math.floor((end - start) / 16));
    for (let j = start; j < end; j += step) {
      sum += buffer[j];
      count += 1;
    }
    values.push(count > 0 ? sum / count : 0);
  }

  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  let bits = '';
  for (let i = 0; i < buckets; i += 1) {
    bits += values[i] >= avg ? '1' : '0';
  }
  const hex = BigInt(`0b${bits}`).toString(16).padStart(16, '0');
  const aspectBucket = Math.round((widthPx / Math.max(1, heightPx)) * 10);
  return `${aspectBucket}:${hex}`;
}

export function hammingDistanceFingerprint(a: string, b: string): number {
  const [aspectA, hexA] = a.split(':');
  const [aspectB, hexB] = b.split(':');
  if (!hexA || !hexB || hexA.length !== hexB.length) return 64;
  if (Math.abs(Number(aspectA) - Number(aspectB)) > 1) return 64;
  let xor = BigInt(`0x${hexA}`) ^ BigInt(`0x${hexB}`);
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return dist;
}

export function validateUploadedImageBuffer(buffer: Buffer):
  | { ok: true; info: ValidatedImageInfo }
  | { ok: false; error: string; code: string } {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, code: 'EMPTY_FILE', error: 'File gambar kosong.' };
  }
  if (buffer.length > LIVE_UPLOAD_LIMITS.maxFileBytes) {
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      error: `Ukuran file melebihi batas ${Math.round(LIVE_UPLOAD_LIMITS.maxFileBytes / (1024 * 1024))} MB.`,
    };
  }
  const mimeType = detectImageMimeFromBytes(buffer);
  if (!mimeType) {
    return {
      ok: false,
      code: 'UNSUPPORTED_FORMAT',
      error: 'Format file tidak didukung atau rusak. Gunakan PNG, JPG, JPEG, atau WEBP asli.',
    };
  }
  const dims = parseImageDimensions(buffer, mimeType);
  if (!dims) {
    return {
      ok: false,
      code: 'INVALID_DIMENSIONS',
      error: 'Dimensi gambar tidak dapat dibaca. Pastikan file gambar tidak terpotong atau rusak.',
    };
  }
  if (dims.width < LIVE_UPLOAD_LIMITS.minDimensionPx || dims.height < LIVE_UPLOAD_LIMITS.minDimensionPx) {
    return {
      ok: false,
      code: 'IMAGE_TOO_SMALL',
      error: `Gambar terlalu kecil (${dims.width}×${dims.height}px). Minimal ${LIVE_UPLOAD_LIMITS.minDimensionPx}×${LIVE_UPLOAD_LIMITS.minDimensionPx}px.`,
    };
  }
  if (
    dims.width > LIVE_UPLOAD_LIMITS.maxWidthPx ||
    dims.height > LIVE_UPLOAD_LIMITS.maxHeightPx ||
    dims.width * dims.height > LIVE_UPLOAD_LIMITS.maxPixels
  ) {
    return {
      ok: false,
      code: 'IMAGE_TOO_LARGE',
      error: `Dimensi gambar (${dims.width}×${dims.height}px) melampaui batas aman.`,
    };
  }

  return {
    ok: true,
    info: {
      mimeType,
      extension: extensionForMime(mimeType),
      widthPx: dims.width,
      heightPx: dims.height,
      sizeBytes: buffer.length,
      contentHash: computeContentHash(buffer),
      perceptualHash: computePerceptualFingerprint(buffer, dims.width, dims.height),
    },
  };
}

/**
 * Simple in-memory sliding-window rate limiter keyed by client IP / bucket.
 */
const rateBuckets = new Map<string, number[]>();

export function checkUploadRateLimit(
  clientKey: string,
  countToAdd = 1,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const key = clientKey || 'default';
  const windowStart = nowMs - LIVE_UPLOAD_LIMITS.rateLimitWindowMs;
  const recent = (rateBuckets.get(key) || []).filter((ts) => ts >= windowStart);
  if (recent.length + countToAdd > LIVE_UPLOAD_LIMITS.rateLimitMaxUploads) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + LIVE_UPLOAD_LIMITS.rateLimitWindowMs - nowMs) / 1000)
    );
    rateBuckets.set(key, recent);
    return { allowed: false, retryAfterSeconds };
  }
  for (let i = 0; i < countToAdd; i += 1) {
    recent.push(nowMs);
  }
  rateBuckets.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetUploadRateLimitForTests(): void {
  rateBuckets.clear();
}

export function decodeBase64ImagePayload(raw: string): Buffer | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let cleaned = raw.trim();
  const commaIdx = cleaned.indexOf(',');
  if (cleaned.startsWith('data:') && commaIdx !== -1) {
    cleaned = cleaned.slice(commaIdx + 1);
  }
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(cleaned)) {
    return null;
  }
  try {
    return Buffer.from(cleaned, 'base64');
  } catch {
    return null;
  }
}
