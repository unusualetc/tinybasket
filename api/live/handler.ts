import express from 'express';
import { createLiveChronicleRouter } from '../../server/live/router.ts';

/**
 * Vercel serverless entry point handling all /api/live/* routes
 * via vercel.json rewrite -> /api/live/handler.
 */
const app = express();
app.use('/api/live', createLiveChronicleRouter());
app.use('/', createLiveChronicleRouter());

export default function handler(req: any, res: any) {
  // Rewrite original path when invoked via Vercel rewrite query param (?path=...)
  if (req.url && req.query && typeof req.query.path === 'string') {
    const cleanSub = req.query.path.replace(/^\/+/, '');
    const qsIdx = String(req.url).indexOf('?');
    const params = new URLSearchParams(qsIdx >= 0 ? String(req.url).slice(qsIdx + 1) : '');
    params.delete('path');
    const restQs = params.toString();
    req.url = `/api/live/${cleanSub}${restQs ? `?${restQs}` : ''}`;
  }
  return app(req, res);
}
