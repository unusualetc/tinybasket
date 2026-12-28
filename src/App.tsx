/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { siteConfig } from './data/siteConfig';
import { getAllProducts, getProductBySlug, type ShopFilterCategory } from './lib/products';
import { getTestimonials } from './lib/site';
import { fallbackArticlesData, type Article } from './lib/notion';
import { sortArticlesDescending } from './lib/articleSort';
import {
  areArticleListsEquivalent,
  hasReliableInitialArticles,
  isFallbackArticleList,
  loadValidatedArticlesFromStorage,
  saveValidatedArticlesToStorage,
  shouldAcceptIncomingArticles,
  type ArticlesLoadStatus,
  type SsrArticlesMeta,
} from './lib/articleFreshness';
import type { Product } from './data/products';
import {
  resolveRouteSEO,
} from './lib/seo';
import { AnalyticsConsent } from './components/ui/AnalyticsConsent';
import { isAnalyticsAvailable, isPortfolioPath, readAnalyticsConsent, saveAnalyticsConsent, stopAnalytics, trackGa4Page, type AnalyticsConsent as Consent } from './lib/ga4';
import { trackAddToCart, trackArticleView, trackProductView, trackSiteLinkClick } from './lib/analytics';
import { Header } from './components/ui/Header';
import { Footer } from './components/ui/Footer';
import { SearchOverlay } from './components/ui/SearchOverlay';
import { CartDrawer, type CartItem } from './components/ui/CartDrawer';
import { FloatingWhatsAppConsultation } from './components/ui/FloatingWhatsAppConsultation';
import { MpasiQuizModal } from './components/ui/MpasiQuizModal';
import { NutritionCalculatorModal } from './components/ui/NutritionCalculatorModal';
import { AiConsultationModal } from './components/ui/AiConsultationModal';
import { ContentProtection } from './components/ui/ContentProtection';
import { HomeView } from './components/views/HomeView';
import { ShopView } from './components/views/ShopView';
import { ProductDetailView } from './components/views/ProductDetailView';
import { ArticleListView } from './components/views/ArticleListView';
import { ArticleDetailView } from './components/views/ArticleDetailView';
import { StaticPagesView } from './components/views/StaticPagesView';
import { CompareView } from './components/views/CompareView';
import { NotFoundView } from './components/views/NotFoundView';
import { PortfolioPresentation } from './portfolio/PortfolioPresentation';
import { PortfolioErrorBoundary } from './portfolio/PortfolioErrorBoundary';
import { LiveChronicleStudio } from './components/admin/LiveChronicleStudio';

export interface AppProps {
  initialRoute?: string;
  initialArticles?: Article[];
  initialArticlesMeta?: SsrArticlesMeta;
}

const SSR_FRESH_SKIP_WINDOW_MS = 10_000;
const NAV_REVALIDATE_MIN_INTERVAL_MS = 30_000;
const ARTICLE_POLL_INTERVAL_MS = 45_000;
const SCROLL_POS_STORAGE_KEY = 'sobatbunda_scroll_positions_v1';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function normalizePathname(raw: string): string {
  const pathOnly = (raw || '/').split('?')[0].split('#')[0];
  return pathOnly.replace(/\/+$/, '') || '/';
}

function readStoredScrollPositions(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(SCROLL_POS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredScrollPositions(map: Map<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(map.entries()).slice(-40);
    window.sessionStorage.setItem(
      SCROLL_POS_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // ignore storage quota / private mode failures
  }
}

function scrollImmediatelyTo(targetY: number): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const html = document.documentElement;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  window.scrollTo(0, Math.max(0, targetY));
  html.scrollTop = Math.max(0, targetY);
  document.body.scrollTop = Math.max(0, targetY);
  html.style.scrollBehavior = prevBehavior;
}

type PendingScrollAction =
  | { type: 'none' }
  | { type: 'top' }
  | { type: 'hash'; hash: string }
  | { type: 'restore'; y: number };

export default function App({
  initialRoute,
  initialArticles,
  initialArticlesMeta,
}: AppProps = {}) {
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    if (initialRoute) return initialRoute;
    if (typeof window !== 'undefined') {
      return window.location.pathname + window.location.search + window.location.hash;
    }
    return '/';
  });

  const hasReliableInitial = hasReliableInitialArticles(
    initialArticles,
    initialArticlesMeta
  );
  const [articles, setArticles] = useState<Article[]>(() =>
    hasReliableInitial && initialArticles
      ? sortArticlesDescending(initialArticles)
      : []
  );
  const [articlesStatus, setArticlesStatus] = useState<ArticlesLoadStatus>(() =>
    hasReliableInitial ? 'ready' : 'loading'
  );

  const articlesRef = useRef<Article[]>(articles);
  articlesRef.current = articles;
  const articlesStatusRef = useRef<ArticlesLoadStatus>(articlesStatus);
  articlesStatusRef.current = articlesStatus;
  const latestGeneratedAtRef = useRef<number>(
    hasReliableInitial ? initialArticlesMeta?.generatedAtMs || Date.now() : 0
  );
  const lastFetchedAtRef = useRef<number>(
    hasReliableInitial && initialArticlesMeta?.generatedAtMs
      ? initialArticlesMeta.generatedAtMs
      : 0
  );
  const etagRef = useRef<string | null>(initialArticlesMeta?.etag || null);
  const requestSeqRef = useRef<number>(0);
  const inflightFetchRef = useRef<Promise<void> | null>(null);
  const [analyticsConsent, setAnalyticsConsent] = useState<Consent | null | undefined>(undefined);
  useEffect(() => {
    setAnalyticsConsent(readAnalyticsConsent());
  }, []);
  const chooseAnalytics = (value: Consent) => {
    saveAnalyticsConsent(value);
    setAnalyticsConsent(value);
  };

  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);

  const [quizOpen, setQuizOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [aiConsultationOpen, setAiConsultationOpen] = useState(false);

  // Load persisted cart & favorites after mount so SSR and initial client render hydrate identically
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedCart = localStorage.getItem('temanmama_cart_items_v1');
        if (savedCart) setCartItems(JSON.parse(savedCart));
        const savedFavs = localStorage.getItem('temanmama_favorites_v1');
        if (savedFavs) setFavorites(JSON.parse(savedFavs));
      } catch {
        // ignore
      }
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (storageReady && typeof window !== 'undefined') {
      try {
        localStorage.setItem('temanmama_cart_items_v1', JSON.stringify(cartItems));
      } catch {
        // ignore
      }
    }
  }, [cartItems, storageReady]);

  useEffect(() => {
    if (storageReady && typeof window !== 'undefined') {
      try {
        localStorage.setItem('temanmama_favorites_v1', JSON.stringify(favorites));
      } catch {
        // ignore
      }
    }
  }, [favorites, storageReady]);

  const handleToggleFavorite = (slug: string) => {
    setFavorites((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const [showBackToTop, setShowBackToTop] = useState(false);
  const topSentinelRef = useRef<HTMLDivElement | null>(null);

  const products = useMemo(() => getAllProducts(), []);
  const testimonials = useMemo(() => getTestimonials(), []);

  // Show/hide Back to Top button reliably on mobile & desktop using both IntersectionObserver and scroll position
  useEffect(() => {
    const checkScrollPosition = () => {
      const sentinelRectTop =
        topSentinelRef.current?.getBoundingClientRect().top ?? 0;
      const bodyRectTop = document.body.getBoundingClientRect().top;
      const scrolledPx = Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
        -bodyRectTop,
        -sentinelRectTop
      );
      setShowBackToTop(scrolledPx > 220);
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && topSentinelRef.current) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setShowBackToTop(false);
          } else if (entry.boundingClientRect.top < 0) {
            setShowBackToTop(true);
          }
        },
        { threshold: 0 }
      );
      observer.observe(topSentinelRef.current);
    }

    window.addEventListener('scroll', checkScrollPosition, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchmove', checkScrollPosition, {
      capture: true,
      passive: true,
    });
    checkScrollPosition();

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', checkScrollPosition, {
        capture: true,
      });
      window.removeEventListener('touchmove', checkScrollPosition, {
        capture: true,
      });
    };
  }, [currentRoute]);

  const handleBackToTop = () => {
    setShowBackToTop(false);
    topSentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
    document.body.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fetchArticlesSnapshot = useMemo(
    () =>
      async (options?: { force?: boolean; signal?: AbortSignal }) => {
        if (typeof window === 'undefined') return;
        if (inflightFetchRef.current && !options?.force) {
          return inflightFetchRef.current;
        }

        const seq = ++requestSeqRef.current;
        const headers: Record<string, string> = {};
        if (etagRef.current && !options?.force) {
          headers['If-None-Match'] = etagRef.current;
        }

        const task = (async () => {
          try {
            const res = await fetch('/api/articles', {
              cache: 'no-store',
              headers,
              signal: options?.signal,
            });
            lastFetchedAtRef.current = Date.now();

            if (res.status === 304) {
              const headerEtag = res.headers.get('ETag');
              if (headerEtag) etagRef.current = headerEtag;
              return;
            }
            if (!res.ok) {
              throw new Error(`HTTP ${res.status}`);
            }

            const data = (await res.json()) as {
              articles?: Article[];
              meta?: SsrArticlesMeta;
            };

            if (seq < requestSeqRef.current) {
              return;
            }

            const headerEtag = res.headers.get('ETag') || data?.meta?.etag || null;
            if (headerEtag) etagRef.current = headerEtag;

            const incomingRaw = Array.isArray(data?.articles) ? data.articles : [];
            if (incomingRaw.length === 0) {
              throw new Error('Empty articles response');
            }

            const sortedIncoming = sortArticlesDescending(incomingRaw);
            const incomingIsFallback = isFallbackArticleList(sortedIncoming, data?.meta);

            if (incomingIsFallback) {
              if (articlesStatusRef.current === 'ready') {
                return;
              }
              const cached = loadValidatedArticlesFromStorage();
              if (cached) {
                setArticles(cached.articles);
                setArticlesStatus('ready');
                latestGeneratedAtRef.current = cached.meta.generatedAtMs || Date.now();
                if (cached.meta.etag) etagRef.current = cached.meta.etag;
                return;
              }
              setArticles(sortedIncoming);
              setArticlesStatus('fallback');
              return;
            }

            if (
              shouldAcceptIncomingArticles({
                currentArticles: articlesRef.current,
                currentStatus: articlesStatusRef.current,
                currentGeneratedAtMs: latestGeneratedAtRef.current,
                incomingArticles: sortedIncoming,
                incomingMeta: data?.meta,
              })
            ) {
              if (!areArticleListsEquivalent(articlesRef.current, sortedIncoming)) {
                setArticles(sortedIncoming);
              }
              setArticlesStatus('ready');
              latestGeneratedAtRef.current =
                data?.meta?.generatedAtMs || Date.now();
              saveValidatedArticlesToStorage(sortedIncoming, {
                ...data?.meta,
                etag: headerEtag || data?.meta?.etag,
              });
            }
          } catch (err: any) {
            if (err?.name === 'AbortError') return;
            if (seq < requestSeqRef.current) return;
            if (articlesStatusRef.current === 'ready') {
              return;
            }
            const cached = loadValidatedArticlesFromStorage();
            if (cached) {
              setArticles(cached.articles);
              setArticlesStatus('ready');
              latestGeneratedAtRef.current = cached.meta.generatedAtMs || Date.now();
              if (cached.meta.etag) etagRef.current = cached.meta.etag;
              return;
            }
            setArticles(sortArticlesDescending(fallbackArticlesData));
            setArticlesStatus('fallback');
          }
        })().finally(() => {
          if (inflightFetchRef.current === task) {
            inflightFetchRef.current = null;
          }
        });

        inflightFetchRef.current = task;
        return task;
      },
    []
  );

  // Initial mount: persist validated SSR snapshot or fetch CMS articles if needed
  useEffect(() => {
    const controller = new AbortController();
    if (hasReliableInitial && initialArticles) {
      saveValidatedArticlesToStorage(initialArticles, initialArticlesMeta);
      const ssrAgeMs = initialArticlesMeta?.generatedAtMs
        ? Date.now() - initialArticlesMeta.generatedAtMs
        : Number.POSITIVE_INFINITY;
      if (ssrAgeMs < SSR_FRESH_SKIP_WINDOW_MS) {
        return () => controller.abort();
      }
    }
    void fetchArticlesSnapshot({ signal: controller.signal });
    return () => {
      controller.abort();
    };
  }, [fetchArticlesSnapshot, hasReliableInitial, initialArticles, initialArticlesMeta]);

  // Bounded revalidation when user returns to tab after idle period
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return;
      }
      if (Date.now() - lastFetchedAtRef.current >= NAV_REVALIDATE_MIN_INTERVAL_MS) {
        void fetchArticlesSnapshot();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchArticlesSnapshot]);

  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const currentHistoryKeyRef = useRef<string>('initial');
  const pendingScrollActionRef = useRef<PendingScrollAction>({ type: 'none' });
  const restoreCleanupRef = useRef<(() => void) | null>(null);

  // Initialize manual scroll restoration and continuously persist current entry's scroll Y
  // so browser Back/Forward always restores the exact prior reading position on mobile Safari & desktop.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const stored = readStoredScrollPositions();
    for (const [k, v] of Object.entries(stored)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        scrollPositionsRef.current.set(k, v);
      }
    }

    const prevRestoration = window.history.scrollRestoration;
    try {
      window.history.scrollRestoration = 'manual';
    } catch {
      // ignore older browser restrictions
    }

    const existingState =
      window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {};
    const initialKey =
      typeof existingState.__sbKey === 'string' && existingState.__sbKey
        ? existingState.__sbKey
        : `sb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    currentHistoryKeyRef.current = initialKey;
    try {
      window.history.replaceState(
        { ...existingState, __sbKey: initialKey },
        '',
        window.location.href
      );
    } catch {
      // ignore history errors
    }

    let saveRaf: number | null = null;
    const persistCurrentScroll = () => {
      saveRaf = null;
      const key = currentHistoryKeyRef.current;
      if (!key) return;
      const y = Math.max(
        0,
        window.scrollY || document.documentElement.scrollTop || 0
      );
      scrollPositionsRef.current.set(key, y);
      writeStoredScrollPositions(scrollPositionsRef.current);
    };
    const onScrollSave = () => {
      if (saveRaf !== null) return;
      saveRaf = window.requestAnimationFrame(persistCurrentScroll);
    };

    window.addEventListener('scroll', onScrollSave, { passive: true });
    window.addEventListener('pagehide', persistCurrentScroll);

    const onPopState = (event: PopStateEvent) => {
      if (isPortfolioPath(window.location.pathname)) stopAnalytics();
      const stateKey =
        event.state && typeof event.state.__sbKey === 'string'
          ? event.state.__sbKey
          : '';
      if (stateKey) {
        currentHistoryKeyRef.current = stateKey;
      }
      const savedY = stateKey
        ? scrollPositionsRef.current.get(stateKey)
        : undefined;
      pendingScrollActionRef.current =
        typeof savedY === 'number'
          ? { type: 'restore', y: savedY }
          : { type: 'none' };
      setCurrentRoute(
        window.location.pathname + window.location.search + window.location.hash
      );
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      if (saveRaf !== null) {
        window.cancelAnimationFrame(saveRaf);
      }
      restoreCleanupRef.current?.();
      window.removeEventListener('scroll', onScrollSave);
      window.removeEventListener('pagehide', persistCurrentScroll);
      window.removeEventListener('popstate', onPopState);
      try {
        window.history.scrollRestoration = prevRestoration;
      } catch {
        // ignore
      }
    };
  }, []);

  // Execute scroll action right after React commits the new route DOM (before browser paint).
  useIsomorphicLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    restoreCleanupRef.current?.();
    restoreCleanupRef.current = null;

    const action = pendingScrollActionRef.current;
    pendingScrollActionRef.current = { type: 'none' };

    if (action.type === 'top') {
      scrollImmediatelyTo(0);
      // Confirm on next animation frame in case mobile Safari adjusts viewport height during swap.
      const rafId = window.requestAnimationFrame(() => {
        if ((window.scrollY || 0) > 2) {
          scrollImmediatelyTo(0);
        }
      });
      restoreCleanupRef.current = () => window.cancelAnimationFrame(rafId);
      return;
    }

    if (action.type === 'hash') {
      const targetId = action.hash;
      const timerId = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      restoreCleanupRef.current = () => window.clearTimeout(timerId);
      return;
    }

    if (action.type === 'restore') {
      const targetY = action.y;
      let userScrolled = false;
      const cancelRestore = () => {
        userScrolled = true;
      };
      scrollImmediatelyTo(targetY);
      window.addEventListener('wheel', cancelRestore, { once: true, passive: true });
      window.addEventListener('touchstart', cancelRestore, { once: true, passive: true });
      const rafId = window.requestAnimationFrame(() => {
        if (!userScrolled) {
          scrollImmediatelyTo(targetY);
        }
      });
      const timerId = window.setTimeout(() => {
        if (!userScrolled && Math.abs((window.scrollY || 0) - targetY) > 4) {
          scrollImmediatelyTo(targetY);
        }
      }, 80);
      restoreCleanupRef.current = () => {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timerId);
        window.removeEventListener('wheel', cancelRestore);
        window.removeEventListener('touchstart', cancelRestore);
      };
    }
  }, [currentRoute]);

  const navigate = (href: string) => {
    if (typeof window !== 'undefined') {
      const destination = new URL(href, window.location.origin);
      if (isPortfolioPath(destination.pathname) !== isPortfolioPath(window.location.pathname)) {
        if (isPortfolioPath(destination.pathname)) stopAnalytics();
        window.location.assign(destination.href);
        return;
      }

      const prevPath = normalizePathname(window.location.pathname);
      const nextPath = normalizePathname(destination.pathname);
      const nextHash = destination.hash ? destination.hash.slice(1) : '';
      const isSamePage = prevPath === nextPath;

      // Save outgoing scroll position under the outgoing history entry before pushing.
      const prevKey = currentHistoryKeyRef.current;
      if (prevKey) {
        const y = Math.max(
          0,
          window.scrollY || document.documentElement.scrollTop || 0
        );
        scrollPositionsRef.current.set(prevKey, y);
        writeStoredScrollPositions(scrollPositionsRef.current);
      }

      if (isSamePage && nextHash) {
        // Same-article anchor / Table of Contents link: never reset scroll to top.
        const el = document.getElementById(nextHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      if (isSamePage && destination.search === window.location.search && !nextHash) {
        // Clicking link to the exact same article/page does not trigger a scroll reset.
        return;
      }

      const nextKey = `sb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      currentHistoryKeyRef.current = nextKey;
      window.history.pushState({ __sbKey: nextKey }, '', href);

      if (nextHash) {
        pendingScrollActionRef.current = { type: 'hash', hash: nextHash };
      } else {
        pendingScrollActionRef.current = { type: 'top' };
      }

      setCurrentRoute(href);
    }
  };

  const handleAddToCart = (
    product: Product,
    quantity = 1,
    size?: string
  ) => {
    const matchedOption = size
      ? product.weightOptions?.find((w) => w.label === size)
      : product.weightOptions?.[0];
    const activeOption = matchedOption || product.weightOptions?.[0];
    const resolvedSize = activeOption?.label || size || '80g';
    const unitPrice = activeOption ? activeOption.price : product.price;
    const cartItemId = `${product.slug}-${resolvedSize}`;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.cartItemId === cartItemId);
      if (existing) {
        return prev.map((i) =>
          i.cartItemId === cartItemId
            ? { ...i, quantity: i.quantity + quantity, unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          cartItemId,
          product,
          size: resolvedSize,
          unitPrice,
          quantity,
        },
      ];
    });
    setCartOpen(true);
    trackAddToCart({ product, quantity, size: resolvedSize, unitPrice });
  };

  const handleUpdateCartQty = (cartItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  // Parse pathname and query params
  const [pathAndQuery] = currentRoute.split('#');
  const [pathname, rawSearch = ''] = pathAndQuery.split('?');
  const cleanPathname = pathname.replace(/\/+$/, '') || '/';
  const isBlogRoute =
    cleanPathname === '/artikel' || cleanPathname.startsWith('/artikel/');
  const searchParams = new URLSearchParams(rawSearch);

  // Restore native browser interactions (right-click, text copy, Save Image As) strictly on blog pages
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('blog-native-access', isBlogRoute);
    return () => {
      document.body.classList.remove('blog-native-access');
    };
  }, [isBlogRoute]);

  // Bounded revalidation on client-side navigation to article-bearing routes
  useEffect(() => {
    const isArticleRoute =
      cleanPathname === '/' ||
      cleanPathname === '/artikel' ||
      cleanPathname.startsWith('/artikel/');
    if (!isArticleRoute) return;

    const stale =
      articlesStatusRef.current === 'fallback' ||
      Date.now() - lastFetchedAtRef.current >= NAV_REVALIDATE_MIN_INTERVAL_MS;
    if (stale) {
      void fetchArticlesSnapshot();
    }

    if (typeof window === 'undefined') return;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return;
      }
      if (Date.now() - lastFetchedAtRef.current >= NAV_REVALIDATE_MIN_INTERVAL_MS) {
        void fetchArticlesSnapshot();
      }
    }, ARTICLE_POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [cleanPathname, fetchArticlesSnapshot]);

  // Dynamic SEO, Open Graph, Twitter, Robots & Schema.org JSON-LD synchronization
  useEffect(() => {
    if (articlesStatus === 'loading' && cleanPathname.startsWith('/artikel/')) {
      return;
    }
    const seo = resolveRouteSEO({
      pathname: cleanPathname,
      search: rawSearch,
      products,
      articles,
    });

    document.title = seo.title;

    const upsertMeta = (
      attrName: 'name' | 'property',
      attrValue: string,
      content: string
    ) => {
      let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'robots', seo.robots);
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:url', seo.canonicalUrl);
    upsertMeta('property', 'og:type', seo.ogType);
    upsertMeta('property', 'og:image', seo.ogImage);
    upsertMeta('property', 'og:image:alt', seo.ogImageAlt || seo.title);
    upsertMeta('property', 'og:locale', 'id_ID');
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertMeta('name', 'twitter:image', seo.ogImage);
    upsertMeta('name', 'twitter:image:alt', seo.ogImageAlt || seo.title);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', seo.canonicalUrl);

    const legacyLdScript = document.getElementById('temanmama-jsonld');
    if (legacyLdScript) {
      legacyLdScript.remove();
    }

    let ldScript = document.getElementById('sobatbunda-jsonld');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'sobatbunda-jsonld';
      ldScript.setAttribute('type', 'application/ld+json');
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(seo.jsonLd);
  }, [cleanPathname, rawSearch, products, articles, articlesStatus]);

  useEffect(() => {
    if (!isAnalyticsAvailable() || analyticsConsent !== 'granted' || isPortfolioPath(cleanPathname)) {
      stopAnalytics();
      return;
    }
    const product = cleanPathname.startsWith('/product/') ? getProductBySlug(cleanPathname.slice('/product/'.length)) : undefined;
    const article = cleanPathname.startsWith('/artikel/') ? articles.find(a => a.slug === cleanPathname.slice('/artikel/'.length)) : undefined;
    const isPublicPage = [
      '/', '/shop', '/shop/semua', '/shop/kremesan', '/shop/abon', '/shop/best-seller', '/shop/paket',
      '/artikel', '/bandingkan', '/tentang-kami', '/filosofi', '/standar-kualitas', '/yang-kami-lakukan',
      '/faq', '/kontak', '/kebijakan-privasi', '/syarat-ketentuan',
    ].includes(cleanPathname);
    if (!isPublicPage && !product && !article) {
      stopAnalytics();
      return;
    }
    const seo = resolveRouteSEO({ pathname: cleanPathname, search: '', products, articles });
    if (trackGa4Page({ path: cleanPathname, title: seo.title })) {
      if (product) trackProductView(product);
      if (article) trackArticleView(article.slug);
    }
  }, [cleanPathname, analyticsConsent, products, articles]);

  useEffect(() => {
    if (analyticsConsent !== 'granted') return;
    document.addEventListener('click', trackSiteLinkClick, true);
    return () => document.removeEventListener('click', trackSiteLinkClick, true);
  }, [analyticsConsent]);

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  if (cleanPathname === '/portfolio') {
    return (
      <PortfolioErrorBoundary>
        <PortfolioPresentation initialRoute={currentRoute} articles={articles} />
      </PortfolioErrorBoundary>
    );
  }

  if (cleanPathname === '/admin/live-sessions') {
    return <LiveChronicleStudio onNavigate={navigate} />;
  }

  // Route Resolver
  const renderMainView = () => {
    if (cleanPathname === '/') {
      return (
        <HomeView
          products={products}
          articles={articles}
          isLoading={articlesStatus === 'loading'}
          testimonials={testimonials}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
          onOpenQuiz={() => setQuizOpen(true)}
          onOpenCalculator={() => setCalculatorOpen(true)}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
        />
      );
    }

    if (cleanPathname === '/shop' || cleanPathname.startsWith('/shop/')) {
      const catSegment = cleanPathname === '/shop' ? '' : cleanPathname.replace('/shop/', '');
      const validFilters: ShopFilterCategory[] = [
        'semua',
        'kremesan',
        'abon',
        'best-seller',
        'paket',
      ];
      if (catSegment && !validFilters.includes(catSegment as ShopFilterCategory)) {
        return <NotFoundView onNavigate={navigate} />;
      }
      const initialCat: ShopFilterCategory = catSegment
        ? (catSegment as ShopFilterCategory)
        : 'semua';

      return (
        <ShopView
          initialCategory={initialCat}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          initialFavoritesOnly={searchParams.get('favorit') === 'true'}
        />
      );
    }

    if (cleanPathname === '/bandingkan') {
      const initialSlugA =
        searchParams.get('produk') || searchParams.get('a') || undefined;
      const initialSlugB = searchParams.get('lawan') || undefined;
      return (
        <CompareView
          products={products}
          initialSlugA={initialSlugA}
          initialSlugB={initialSlugB}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
        />
      );
    }

    if (cleanPathname.startsWith('/product/')) {
      const slug = cleanPathname.replace('/product/', '');
      const product = getProductBySlug(slug);
      return (
        <ProductDetailView
          product={product}
          articles={articles}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
          isFavorite={product ? favorites.includes(product.slug) : false}
          onToggleFavorite={handleToggleFavorite}
        />
      );
    }

    if (cleanPathname === '/artikel') {
      const kategoriParam = searchParams.get('kategori') || 'Semua';
      return (
        <ArticleListView
          articles={articles}
          isLoading={articlesStatus === 'loading'}
          initialCategory={kategoriParam}
          onNavigate={navigate}
          onArticlesUpdated={(newArticles) => {
            setArticles(sortArticlesDescending(newArticles));
            setArticlesStatus('ready');
          }}
        />
      );
    }

    if (cleanPathname.startsWith('/artikel/')) {
      const slug = cleanPathname.replace('/artikel/', '');
      const article = articles.find((a) => a.slug === slug);
      return (
        <ArticleDetailView
          key={slug}
          article={article}
          isLoading={articlesStatus === 'loading'}
          allArticles={articles}
          allProducts={products}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
        />
      );
    }

    if (
      cleanPathname === '/tentang-kami' ||
      cleanPathname === '/filosofi' ||
      cleanPathname === '/standar-kualitas' ||
      cleanPathname === '/yang-kami-lakukan' ||
      cleanPathname === '/faq' ||
      cleanPathname === '/kontak' ||
      cleanPathname === '/kebijakan-privasi' ||
      cleanPathname === '/syarat-ketentuan'
    ) {
      let pageKey:
        | 'tentang-kami'
        | 'filosofi'
        | 'yang-kami-lakukan'
        | 'faq'
        | 'kontak'
        | 'kebijakan-privasi'
        | 'syarat-ketentuan' = 'tentang-kami';

      if (cleanPathname === '/filosofi') {
        pageKey = 'filosofi';
      } else if (
        cleanPathname === '/standar-kualitas' ||
        cleanPathname === '/yang-kami-lakukan'
      ) {
        pageKey = 'yang-kami-lakukan';
      } else {
        pageKey = cleanPathname.slice(1) as any;
      }

      return (
        <StaticPagesView
          page={pageKey}
          queryProduct={searchParams.get('produk') || ''}
          currentRoute={currentRoute}
          onNavigate={navigate}
        />
      );
    }

    return <NotFoundView onNavigate={navigate} />;
  };

    return (
      <div className="min-h-screen flex flex-col bg-[#FFF7E8] text-[#4A2525] relative">
        <ContentProtection disabled={isBlogRoute} />
        {/* Top Scroll Sentinel */}
        <div
          ref={topSentinelRef}
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[220px] pointer-events-none z-0"
        />

        <Header
          currentPath={cleanPathname}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          cartCount={totalCartCount}
          favoritesCount={favorites.length}
          onOpenAiConsultation={() => setAiConsultationOpen(true)}
        />

        <main id="main-content" className="flex-1">
          {renderMainView()}
        </main>

        <Footer onNavigate={navigate} />
        <AnalyticsConsent decision={analyticsConsent} onDecision={chooseAnalytics} />

        {/* Global Search Overlay */}
        <SearchOverlay
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          onNavigate={navigate}
          articles={articles}
        />

        {/* Global Shopping Bag Drawer */}
        <CartDrawer
          isOpen={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cartItems}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onNavigate={navigate}
        />

        {/* Interactive MPASI Quiz Modal */}
        <MpasiQuizModal
          isOpen={quizOpen}
          onClose={() => setQuizOpen(false)}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />

        {/* Interactive Nutrition Calculator Modal */}
        <NutritionCalculatorModal
          isOpen={calculatorOpen}
          onClose={() => setCalculatorOpen(false)}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />

        {/* Interactive AI Consultation Modal */}
        <AiConsultationModal
          isOpen={aiConsultationOpen}
          onClose={() => setAiConsultationOpen(false)}
          onNavigate={navigate}
        />

        {/* Coordinated Floating Consultation & Back-to-Top Layer */}
        <FloatingWhatsAppConsultation
          onOpenAiConsultation={() => setAiConsultationOpen(true)}
          showBackToTop={showBackToTop}
          onBackToTop={handleBackToTop}
          isArticleDetail={cleanPathname.startsWith('/artikel/')}
          isOverlayOpen={
            searchOpen ||
            cartOpen ||
            quizOpen ||
            calculatorOpen ||
            aiConsultationOpen
          }
        />
      </div>
    );
}
