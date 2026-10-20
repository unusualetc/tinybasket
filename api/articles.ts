import { contentProvider } from '../src/lib/notion.ts';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  const slug = req.query?.slug as string | undefined;

  try {
    if (slug) {
      const article = await contentProvider.getArticleBySlug(slug);
      if (!article) {
        return res.status(404).json({ error: 'Artikel tidak ditemukan' });
      }
      return res.status(200).json({ article });
    }

    const articles = await contentProvider.getArticles();
    return res.status(200).json({ articles });
  } catch (error) {
    console.error('[Vercel API] Error in /api/articles:', error);
    return res.status(200).json({ articles: [] });
  }
}
