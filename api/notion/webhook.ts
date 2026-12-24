import { notionWebhookHandler } from '../../server/editorial/notionWebhook.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

async function readRawRequestBody(req: any): Promise<Buffer> {
  if (Buffer.isBuffer(req?.body)) return req.body;
  if (typeof req?.body === 'string') return Buffer.from(req.body, 'utf8');
  if (typeof req?.on !== 'function' || req?.readableEnded) return Buffer.alloc(0);

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.byteLength;
      if (total > MAX_WEBHOOK_BODY_BYTES) {
        finish(() => {
          try {
            if (typeof req.destroy === 'function') req.destroy();
          } catch {
            // ignore stream destroy error
          }
          reject(new Error('Webhook payload too large'));
        });
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => finish(() => resolve(Buffer.concat(chunks))));
    req.on('error', (err: unknown) => finish(() => reject(err)));
  });
}

export default async function handler(req: any, res: any) {
  const hasParsedObjectBody =
    req?.body !== undefined &&
    req?.body !== null &&
    typeof req.body === 'object' &&
    !Buffer.isBuffer(req.body);

  if (
    req.method === 'POST' &&
    !Buffer.isBuffer(req.body) &&
    typeof req.body !== 'string' &&
    !hasParsedObjectBody &&
    !req.readableEnded
  ) {
    try {
      const raw = await readRawRequestBody(req);
      if (raw.length > 0) {
        req.rawBody = raw;
      }
    } catch {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(413).json({ ok: false, error: 'Payload webhook terlalu besar.' });
    }
  }
  return notionWebhookHandler(req, res);
}
