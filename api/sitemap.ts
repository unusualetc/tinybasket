import { contentProvider, type Article } from '../src/lib/notion.ts';
import { sortArticlesDescending } from '../src/lib/articleSort.ts';
import { buildSitemapXmlFromSlugs } from '../src/lib/sitemapCore.ts';
import { getLocalPublishedArticles } from '../server/editorial/persistenceStore.ts';

export default async function handler(_req: any, res: any) {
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
    const xml = buildSitemapXmlFromSlugs(articles);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader(
      'Cache-Control',
      'public, s-maxage=3600, stale-while-revalidate=86400'
    );
    return res.status(200).send(xml);
  } catch (error) {
    console.error('[Vercel API] Error in /api/sitemap:', error);
    const xml = buildSitemapXmlFromSlugs([]);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(xml);
  }
}
