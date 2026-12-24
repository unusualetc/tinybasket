import { contentProvider } from '../src/lib/notion.ts';
import { verifyCronOrAdminAuth } from '../server/editorial/auth.ts';
import {
  enrichArticlesWithScheduleDates,
  getPublishedArticlesSnapshot,
  invalidatePublishedArticlesCache,
} from '../server/editorial/persistenceStore.ts';

function readHeaderValue(req: any, headerName: string): string {
  const raw = req?.headers?.[headerName] ?? req?.headers?.[headerName.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '');
  return typeof raw === 'string' ? raw : '';
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const slug = typeof rawSlug === 'string' ? rawSlug.trim() : '';
  const refreshFlag = String(req.query?.refresh || '').trim().toLowerCase();
  let forceRefresh = false;
  if (refreshFlag === '1' || refreshFlag === 'true') {
    const auth = verifyCronOrAdminAuth(req);
    if (auth.authorized) {
      forceRefresh = contentProvider.clearCacheIfAllowed();
      if (forceRefresh) {
        await invalidatePublishedArticlesCache({ skipProviderClear: true });
      }
    }
  }

  try {
    const snapshot = await getPublishedArticlesSnapshot({ forceRefresh });
    const meta = {
      generatedAtMs: snapshot.generatedAtMs,
      latestEditionDate: snapshot.latestEditionDate,
      totalCount: snapshot.articles.length,
      cacheSource: snapshot.cacheSource,
      isFallbackOnly: snapshot.isFallbackOnly,
      etag: snapshot.etag,
    };

    if (slug) {
      let article = snapshot.articles.find((a) => a.slug === slug);
      if (!article) {
        const direct = await contentProvider.getArticleBySlug(slug);
        if (direct) {
          const [enriched] = await enrichArticlesWithScheduleDates([direct]);
          article = enriched;
        }
      }
      if (!article) {
        return res.status(404).json({ error: 'Artikel tidak ditemukan' });
      }
      res.setHeader('ETag', snapshot.etag);
      const ifNoneMatch = readHeaderValue(req, 'if-none-match').trim();
      if (!forceRefresh && ifNoneMatch && ifNoneMatch === snapshot.etag) {
        return res.status(304).end();
      }
      return res.status(200).json({ article, meta });
    }

    res.setHeader('ETag', snapshot.etag);
    const ifNoneMatch = readHeaderValue(req, 'if-none-match').trim();
    if (!forceRefresh && ifNoneMatch && ifNoneMatch === snapshot.etag) {
      return res.status(304).end();
    }

    return res.status(200).json({
      articles: snapshot.articles,
      meta,
    });
  } catch (error) {
    console.error('[Vercel API] Error in /api/articles:', error);
    return res.status(500).json({ error: 'Gagal memuat artikel' });
  }
}
