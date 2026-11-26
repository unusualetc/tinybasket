import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import type { Article } from './lib/notion.ts';
import './index.css';

declare global {
  interface Window {
    __SOBATBUNDA_SSR_ARTICLES__?: Article[];
  }
}

const rootEl = document.getElementById('root')!;
const initialArticles = Array.isArray(window.__SOBATBUNDA_SSR_ARTICLES__)
  ? window.__SOBATBUNDA_SSR_ARTICLES__
  : undefined;

if (rootEl.hasChildNodes() && rootEl.dataset.ssrDynamic !== 'true') {
  hydrateRoot(rootEl, <App initialArticles={initialArticles} />);
} else {
  createRoot(rootEl).render(<App initialArticles={initialArticles} />);
}
