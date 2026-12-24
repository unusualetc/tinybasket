import { contentProvider } from '../src/lib/notion.ts';
import { verifyCronOrAdminAuth } from '../server/editorial/auth.ts';
import {
  getPublishedArticlesSnapshot,
  invalidatePublishedArticlesCache,
} from '../server/editorial/persistenceStore.ts';
import { renderSsrPageHtml } from '../server/editorial/ssrRenderer.ts';

function buildPublicRouteUrl(query: Record<string, unknown> | undefined): string {
  const rawRoute = Array.isArray(query?.route) ? query?.route[0] : query?.route;
  const rawSlug = Array.isArray(query?.slug) ? query?.slug[0] : query?.slug;
  const cleanSlug =
    typeof rawSlug === 'string' ? rawSlug.trim().replace(/^\/+|\/+$/g, '') : '';

  let pathname = '/';
  if (cleanSlug) {
    pathname = `/artikel/${cleanSlug}`;
  } else if (rawRoute === 'artikel') {
    pathname = '/artikel';
  }

  const publicParams = new URLSearchParams();
  if (query && typeof query === 'object') {
    for (const [key, value] of Object.entries(query)) {
      if (key === 'route' || key === 'slug' || key === 'refresh') continue;
      if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string') publicParams.append(key, item);
        }
      } else if (typeof value === 'string') {
        publicParams.set(key, value);
      }
    }
  }

  const search = publicParams.toString();
  return search ? `${pathname}?${search}` : pathname;
}

export default async function handler(req: any, res: any) {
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
    const routeUrl = buildPublicRouteUrl(req.query);
    const snapshot = await getPublishedArticlesSnapshot({ forceRefresh });
    const rendered = await renderSsrPageHtml({ routeUrl, snapshot });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (rendered.statusCode === 404 || snapshot.isFallbackOnly) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=30');
    }

    return res.status(rendered.statusCode).send(rendered.html);
  } catch (err) {
    console.error('[Vercel API] Error in /api/article-page:', err);
    return res.status(500).send('Terjadi kendala memuat halaman.');
  }
}
