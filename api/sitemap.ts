import { contentProvider } from '../src/lib/notion.ts';
import { buildSitemapXmlFromSlugs } from '../src/lib/sitemapCore.ts';

export default async function handler(_req: any, res: any) {
  try {
    const articles = await contentProvider.getArticles();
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
