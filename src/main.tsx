import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import type { Article } from './lib/notion.ts';
import type { SsrArticlesMeta } from './lib/articleFreshness.ts';
import './index.css';

declare global {
  interface Window {
    __SOBATBUNDA_SSR_ARTICLES__?: Article[];
    __SOBATBUNDA_SSR_META__?: SsrArticlesMeta;
  }
}

const rootEl = document.getElementById('root')!;
const initialArticles = Array.isArray(window.__SOBATBUNDA_SSR_ARTICLES__)
  ? window.__SOBATBUNDA_SSR_ARTICLES__
  : undefined;
const initialArticlesMeta =
  window.__SOBATBUNDA_SSR_META__ && typeof window.__SOBATBUNDA_SSR_META__ === 'object'
    ? window.__SOBATBUNDA_SSR_META__
    : undefined;

if (rootEl.hasChildNodes() && rootEl.dataset.ssrDynamic !== 'true' && Boolean(initialArticles)) {
  hydrateRoot(
    rootEl,
    <App initialArticles={initialArticles} initialArticlesMeta={initialArticlesMeta} />
  );
} else {
  createRoot(rootEl).render(
    <App initialArticles={initialArticles} initialArticlesMeta={initialArticlesMeta} />
  );
}
