import { contentProvider, type Article } from '../src/lib/notion.ts';
import { verifyCronOrAdminAuth } from '../server/editorial/auth.ts';
import {
  enrichArticlesWithScheduleDates,
  getLocalPublishedArticles,
} from '../server/editorial/persistenceStore.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  const slug = req.query?.slug as string | undefined;
  const refreshFlag = String(req.query?.refresh || '').trim().toLowerCase();
  if (refreshFlag === '1' || refreshFlag === 'true') {
    const auth = verifyCronOrAdminAuth(req);
    if (auth.authorized) {
      contentProvider.clearCacheIfAllowed();
    }
  }

  try {
    const [cmsArticles, localArticles] = await Promise.all([
      contentProvider.getArticles(),
      getLocalPublishedArticles(),
    ]);
    const mergedMap = new Map<string, Article>();
    for (const art of [...localArticles, ...cmsArticles]) {
      if (art.slug && !mergedMap.has(art.slug)) {
        mergedMap.set(art.slug, art);
      }
    }
    const articles = await enrichArticlesWithScheduleDates(
      Array.from(mergedMap.values())
    );

    if (slug) {
      let article = articles.find((a) => a.slug === slug);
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
      return res.status(200).json({ article });
    }

    return res.status(200).json({ articles });
  } catch (error) {
    console.error('[Vercel API] Error in /api/articles:', error);
    return res.status(200).json({ articles: [] });
  }
}
