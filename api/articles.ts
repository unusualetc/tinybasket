import { contentProvider, type Article } from '../src/lib/notion.ts';
import { sortArticlesDescending } from '../src/lib/articleSort.ts';
import { getLocalPublishedArticles } from '../server/editorial/persistenceStore.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  const slug = req.query?.slug as string | undefined;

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
    const articles = sortArticlesDescending(Array.from(mergedMap.values()));

    if (slug) {
      const article =
        articles.find((a) => a.slug === slug) ||
        (await contentProvider.getArticleBySlug(slug));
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
