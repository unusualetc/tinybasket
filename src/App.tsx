/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowUp } from 'lucide-react';
import { siteConfig } from './data/siteConfig';
import { getAllProducts, getProductBySlug, type ShopFilterCategory } from './lib/products';
import { getTestimonials } from './lib/site';
import { fallbackArticlesData, type Article } from './lib/notion';
import type { Product } from './data/products';
import {
  generateWebsiteSchema,
  generateProductSchema,
  generateArticleSchema,
  buildCanonicalUrl,
} from './lib/seo';
import { Header } from './components/ui/Header';
import { Footer } from './components/ui/Footer';
import { SearchOverlay } from './components/ui/SearchOverlay';
import { CartDrawer, type CartItem } from './components/ui/CartDrawer';
import { FloatingWhatsAppConsultation } from './components/ui/FloatingWhatsAppConsultation';
import { MpasiQuizModal } from './components/ui/MpasiQuizModal';
import { NutritionCalculatorModal } from './components/ui/NutritionCalculatorModal';
import { AiConsultationModal } from './components/ui/AiConsultationModal';
import { HomeView } from './components/views/HomeView';
import { ShopView } from './components/views/ShopView';
import { ProductDetailView } from './components/views/ProductDetailView';
import { ArticleListView } from './components/views/ArticleListView';
import { ArticleDetailView } from './components/views/ArticleDetailView';
import { StaticPagesView } from './components/views/StaticPagesView';
import { CompareView } from './components/views/CompareView';

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname + window.location.search + window.location.hash;
    }
    return '/';
  });

  const [articles, setArticles] = useState<Article[]>(fallbackArticlesData);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('temanmama_cart_items_v1');
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [];
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('temanmama_favorites_v1');
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return ['kremesan-hati-ayam', 'kremesan-ikan-kembung'];
  });

  const [quizOpen, setQuizOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [aiConsultationOpen, setAiConsultationOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('temanmama_cart_items_v1', JSON.stringify(cartItems));
      } catch {
        // ignore
      }
    }
  }, [cartItems]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('temanmama_favorites_v1', JSON.stringify(favorites));
      } catch {
        // ignore
      }
    }
  }, [favorites]);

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

  // Fetch server-side Notion CMS articles via /api/articles
  useEffect(() => {
    let active = true;
    fetch('/api/articles')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.articles) && data.articles.length > 0) {
          setArticles(data.articles);
        }
      })
      .catch(() => {
        // Graceful fallback already initialized with fallbackArticlesData
      });
    return () => {
      active = false;
    };
  }, []);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(
        window.location.pathname + window.location.search + window.location.hash
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (href: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', href);
      setCurrentRoute(href);

      const hashIndex = href.indexOf('#');
      if (hashIndex !== -1) {
        const targetId = href.slice(hashIndex + 1);
        setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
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
  const searchParams = new URLSearchParams(rawSearch);

  // Dynamic SEO & Schema.org JSON-LD synchronization
  useEffect(() => {
    let pageTitle = siteConfig.seoDefaults.defaultTitle;
    let pageDesc = siteConfig.seoDefaults.defaultDescription;
    let schemaObj: unknown = generateWebsiteSchema();

    if (cleanPathname.startsWith('/product/')) {
      const slug = cleanPathname.replace('/product/', '');
      const prod = getProductBySlug(slug);
      if (prod) {
        pageTitle = `${prod.name}${siteConfig.seoDefaults.titleSuffix}`;
        pageDesc = prod.shortDescription;
        schemaObj = generateProductSchema(prod);
      }
    } else if (cleanPathname.startsWith('/artikel/')) {
      const slug = cleanPathname.replace('/artikel/', '');
      const art = articles.find((a) => a.slug === slug);
      if (art) {
        pageTitle = art.seoTitle || `${art.title}${siteConfig.seoDefaults.titleSuffix}`;
        pageDesc = art.seoDescription || art.excerpt;
        schemaObj = generateArticleSchema(art);
      }
    } else if (cleanPathname.startsWith('/shop')) {
      pageTitle = `Belanja Produk MPASI (Kremesan Bayi & Abon)${siteConfig.seoDefaults.titleSuffix}`;
    } else if (cleanPathname === '/bandingkan') {
      pageTitle = `Bandingkan Semua Varian Produk & Gizi${siteConfig.seoDefaults.titleSuffix}`;
    } else if (cleanPathname === '/artikel') {
      pageTitle = `Blog, Cerita & Resep MPASI${siteConfig.seoDefaults.titleSuffix}`;
    } else if (cleanPathname === '/tentang-kami' || cleanPathname === '/filosofi') {
      pageTitle = `Filosofi & Tentang Kami${siteConfig.seoDefaults.titleSuffix}`;
    } else if (cleanPathname === '/standar-kualitas' || cleanPathname === '/yang-kami-lakukan') {
      pageTitle = `Yang Kami Lakukan Dengan Serius — Standar Dapur${siteConfig.seoDefaults.titleSuffix}`;
    } else if (cleanPathname === '/faq') {
      pageTitle = `Tanya Jawab (FAQ)${siteConfig.seoDefaults.titleSuffix}`;
    } else if (cleanPathname === '/kontak') {
      pageTitle = `Hubungi Kami${siteConfig.seoDefaults.titleSuffix}`;
    }

    document.title = pageTitle;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', pageDesc);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', buildCanonicalUrl(cleanPathname));

    let ldScript = document.getElementById('temanmama-jsonld');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'temanmama-jsonld';
      ldScript.setAttribute('type', 'application/ld+json');
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(schemaObj);
  }, [cleanPathname, articles]);

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  // Route Resolver
  const renderMainView = () => {
    if (cleanPathname === '/') {
      return (
        <HomeView
          products={products}
          articles={articles}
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
      const catSegment = cleanPathname.replace('/shop/', '').replace('/shop', '');
      const validFilters: ShopFilterCategory[] = [
        'semua',
        'kremesan',
        'abon',
        'best-seller',
        'paket',
      ];
      const initialCat: ShopFilterCategory = validFilters.includes(
        catSegment as ShopFilterCategory
      )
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
      const initialSlugA = searchParams.get('produk') || undefined;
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
          onOpenCalculator={() => setCalculatorOpen(true)}
        />
      );
    }

    if (cleanPathname === '/artikel') {
      const kategoriParam = searchParams.get('kategori') || 'Semua';
      return (
        <ArticleListView
          articles={articles}
          initialCategory={kategoriParam}
          onNavigate={navigate}
        />
      );
    }

    if (cleanPathname.startsWith('/artikel/')) {
      const slug = cleanPathname.replace('/artikel/', '');
      const article = articles.find((a) => a.slug === slug);
      return (
        <ArticleDetailView
          article={article}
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

      {/* Fallback to Home */}
      return (
        <HomeView
          products={products}
          articles={articles}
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

    return (
      <div className="min-h-screen flex flex-col bg-[#FFF7E8] text-[#4A2525] relative">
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
          onOpenQuiz={() => setQuizOpen(true)}
          onOpenCalculator={() => setCalculatorOpen(true)}
          onOpenAiConsultation={() => setAiConsultationOpen(true)}
        />

        <main id="main-content" className="flex-1">
          {renderMainView()}
        </main>

        <Footer onNavigate={navigate} />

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

        {/* Floating Consultation Widget */}
        <FloatingWhatsAppConsultation
          onOpenAiConsultation={() => setAiConsultationOpen(true)}
          onOpenQuiz={() => setQuizOpen(true)}
          onOpenCalculator={() => setCalculatorOpen(true)}
        />

        {/* Floating Back to Top Button */}
        <button
          type="button"
          onClick={handleBackToTop}
          aria-label="Kembali ke atas halaman"
          title="Kembali ke atas"
          className={`fixed bottom-20 right-4 sm:bottom-24 sm:right-6 z-40 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FFD84D] hover:bg-[#6B1F2B] text-[#6B1F2B] hover:text-white border-2 border-[#6B1F2B] flex items-center justify-center shadow-lg transition-all duration-200 cursor-pointer ${
            showBackToTop
              ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
              : 'opacity-0 translate-y-4 scale-90 pointer-events-none'
          }`}
        >
          <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8]" />
        </button>
      </div>
    );
}
