import { buildSitemapXmlFromSlugs } from '../src/lib/sitemapCore.ts';
import { getPublishedArticlesSnapshot } from '../server/editorial/persistenceStore.ts';

export default async function handler(_req: any, res: any) {
  try {
    const snapshot = await getPublishedArticlesSnapshot();
    const xml = buildSitemapXmlFromSlugs(snapshot.articles);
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
