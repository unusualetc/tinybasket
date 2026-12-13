import { renderToString } from 'react-dom/server';
import App from './App.tsx';
import type { Article } from './lib/notion.ts';
import { productsData } from './data/products.ts';
import { getSectionAssetManifest } from './data/sectionImages.ts';
import {
  STATIC_INDEXABLE_ROUTES,
  buildSitemapXml,
  collectSitemapEntries,
  resolveRouteSEO,
  type SEOData,
} from './lib/seo.ts';

export {
  productsData,
  STATIC_INDEXABLE_ROUTES,
  buildSitemapXml,
  collectSitemapEntries,
  getSectionAssetManifest,
};
export type { SEOData };

export interface RenderResult {
  html: string;
  seo: SEOData;
}

export interface SsrArticlesMeta {
  generatedAtMs?: number;
  latestEditionDate?: string;
  isFallbackOnly?: boolean;
  cacheSource?: string;
}

export function render(
  url: string,
  initialArticles: Article[] = [],
  initialArticlesMeta?: SsrArticlesMeta
): RenderResult {
  const [pathAndQuery = '/'] = url.split('#');
  const [pathOnly = '/', search = ''] = pathAndQuery.split('?');
  const html = renderToString(
    <App
      initialRoute={url}
      initialArticles={initialArticles}
      initialArticlesMeta={initialArticlesMeta}
    />
  );
  const seo = resolveRouteSEO({
    pathname: pathOnly,
    search,
    products: productsData,
    articles: initialArticles,
  });

  return { html, seo };
}
