import { siteConfig } from '../data/siteConfig';
import { productsData, type Product } from '../data/products';
import { resolveArticleCoverImage } from '../data/articleStockImages';
import type { Article } from './notion';
import {
  PRODUCTION_BASE_URL,
  STATIC_INDEXABLE_ROUTES,
  buildSitemapXmlFromSlugs,
  collectSitemapEntriesFromSlugs,
  type BreadcrumbEntry,
  type SEOData,
  type SitemapEntry,
} from './sitemapCore';

export { PRODUCTION_BASE_URL, STATIC_INDEXABLE_ROUTES };
export type { BreadcrumbEntry, SEOData, SitemapEntry };

export function getSiteBaseUrl(): string {
  return (siteConfig.siteUrl || PRODUCTION_BASE_URL).replace(/\/$/, '');
}

export function buildCanonicalUrl(pathname: string): string {
  const base = getSiteBaseUrl();
  if (!pathname || pathname === '/') return `${base}/`;
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${cleanPath.replace(/\/+$/, '') || '/'}`;
}

export function toAbsoluteUrl(urlOrPath?: string): string {
  if (!urlOrPath) return buildCanonicalUrl(siteConfig.ogImage);
  if (/^https?:\/\//i.test(urlOrPath) || urlOrPath.startsWith('data:')) {
    return urlOrPath;
  }
  return buildCanonicalUrl(urlOrPath);
}

export function generateOrganizationSchema() {
  const base = getSiteBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: siteConfig.brandName,
    alternateName: 'SobatBunda MPASI',
    url: base,
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(siteConfig.logo),
    },
    image: toAbsoluteUrl(siteConfig.ogImage),
    description: siteConfig.description,
    email: siteConfig.contact.email,
    telephone: siteConfig.contact.whatsapp,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Surakarta',
      addressRegion: 'Jawa Tengah',
      addressCountry: 'ID',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: siteConfig.contact.whatsapp,
      contactType: 'customer service',
      areaServed: 'ID',
      availableLanguage: ['Indonesian'],
    },
    sameAs: [
      siteConfig.socialLinks.instagram,
      siteConfig.socialLinks.tiktok,
    ].filter(Boolean),
  };
}

export function generateWebsiteSchema() {
  const base = getSiteBaseUrl();
  return [
    generateOrganizationSchema(),
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${base}/#website`,
      name: siteConfig.brandName,
      url: `${base}/`,
      description: siteConfig.seoDefaults.defaultDescription,
      inLanguage: 'id-ID',
      publisher: {
        '@id': `${base}/#organization`,
      },
    },
  ];
}

export function generateBreadcrumbSchema(items: BreadcrumbEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.href),
    })),
  };
}

/**
 * Generates Schema.org Product + Offer / AggregateOffer structured data
 * using actual product variants and prices without fabricated ratings.
 */
export function generateProductSchema(product: Product) {
  const base = getSiteBaseUrl();
  const productUrl = buildCanonicalUrl(`/product/${product.slug}`);
  const images = (product.gallery?.length ? product.gallery : [product.image])
    .filter(Boolean)
    .map((img) => toAbsoluteUrl(img));

  const optionOffers = (product.weightOptions || [])
    .filter((opt) => opt.price > 0)
    .map((opt) => ({
      '@type': 'Offer',
      name: `${product.name} (${opt.label})`,
      sku: `${product.id}-${opt.label}`,
      url: productUrl,
      priceCurrency: 'IDR',
      price: String(opt.price),
      priceValidUntil: '2027-12-31',
      availability: product.available
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@id': `${base}/#organization`,
      },
    }));

  const prices = optionOffers.map((o) => Number(o.price)).filter((n) => !Number.isNaN(n));
  const lowPrice = prices.length > 0 ? Math.min(...prices) : product.price;
  const highPrice = prices.length > 0 ? Math.max(...prices) : product.price;

  const offersBlock =
    optionOffers.length > 1
      ? {
          '@type': 'AggregateOffer',
          url: productUrl,
          priceCurrency: 'IDR',
          lowPrice: String(lowPrice),
          highPrice: String(highPrice),
          offerCount: optionOffers.length,
          availability: product.available
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          offers: optionOffers,
        }
      : optionOffers[0] || {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'IDR',
          price: String(product.price),
          priceValidUntil: '2027-12-31',
          availability: product.available
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@id': `${base}/#organization`,
          },
        };

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.shortDescription,
    image: images,
    sku: product.id,
    category: product.categoryDisplay,
    url: productUrl,
    brand: {
      '@type': 'Brand',
      name: siteConfig.brandName,
    },
    offers: offersBlock,
  };
}

/**
 * Generates Schema.org BlogPosting structured data based on actual article data.
 */
export function generateArticleSchema(article: Article) {
  const base = getSiteBaseUrl();
  const articleUrl = buildCanonicalUrl(`/artikel/${article.slug}`);
  const coverUrl = toAbsoluteUrl(
    resolveArticleCoverImage(article.coverImage, article.category, article.slug)
  );
  const combinedKeywords = Array.from(
    new Set(
      [
        article.focusKeyword,
        ...(Array.isArray(article.secondaryKeywords) ? article.secondaryKeywords : []),
        ...(Array.isArray(article.tags) ? article.tags : []),
        article.category,
      ]
        .filter((k): k is string => Boolean(k && k.trim()))
        .map((k) => k.trim())
    )
  );

  const citations =
    Array.isArray(article.references) && article.references.length > 0
      ? article.references.map((ref) => ({
          '@type': 'CreativeWork',
          name: `${ref.organization}: ${ref.title}`,
          url: ref.url,
        }))
      : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt,
    image: [
      {
        '@type': 'ImageObject',
        url: coverUrl,
        caption: article.coverImageAlt || article.title,
      },
    ],
    datePublished: article.publishedDate,
    dateModified: article.updatedDate || article.publishedDate,
    inLanguage: 'id-ID',
    articleSection: article.category,
    keywords: combinedKeywords.join(', '),
    ...(article.wordCount ? { wordCount: article.wordCount } : {}),
    ...(citations ? { citation: citations } : {}),
    author: {
      '@type': 'Organization',
      name: article.author || 'Tim Dapur SobatBunda',
      url: base,
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${base}/#organization`,
      name: siteConfig.brandName,
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl(siteConfig.logo),
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
  };
}

export function resolveRouteSEO(params: {
  pathname: string;
  search?: string;
  products?: Product[];
  articles?: Article[];
}): SEOData {
  const [pathnameWithoutHash = '/'] = params.pathname.split('#');
  const cleanPathname = pathnameWithoutHash.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(params.search || '');
  const products = params.products || productsData;
  const articles = params.articles || [];
  const defaultOgImage = toAbsoluteUrl(siteConfig.ogImage);
  const orgAndSite = generateWebsiteSchema();

  // 1. Home
  if (cleanPathname === '/') {
    return {
      title: siteConfig.seoDefaults.defaultTitle,
      description: siteConfig.seoDefaults.defaultDescription,
      canonicalUrl: buildCanonicalUrl('/'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs: [{ name: 'Beranda', href: '/' }],
      jsonLd: orgAndSite,
    };
  }

  // 1b. Protected Admin Studio (never indexed)
  if (cleanPathname === '/admin/live-sessions') {
    return {
      title: `LIVE Chronicle Studio${siteConfig.seoDefaults.titleSuffix}`,
      description: 'Antarmuka administrator internal SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/admin/live-sessions'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: 'noindex, nofollow',
      isNotFound: false,
      breadcrumbs: [],
      jsonLd: [],
    };
  }

  // 2. Shop & Categories
  if (cleanPathname === '/shop' || cleanPathname.startsWith('/shop/')) {
    const catSegment = cleanPathname === '/shop' ? 'semua' : cleanPathname.replace('/shop/', '');
    const validCategories: Record<string, { title: string; desc: string; crumb: string }> = {
      semua: {
        title: `Belanja Produk MPASI (Kremesan Bayi & Abon)${siteConfig.seoDefaults.titleSuffix}`,
        desc: 'Jelajahi 12 varian Kremesan Bayi (80g & 125g) dan Abon MPASI protein hewani asli (50g & 100g). Tanpa MSG sintetis, tanpa pengawet, siap kirim ke seluruh Indonesia.',
        crumb: 'Semua Produk',
      },
      kremesan: {
        title: `Kremesan Bayi MPASI — 10 Varian Protein Hewani${siteConfig.seoDefaults.titleSuffix}`,
        desc: '10 varian Kremesan Bayi mulai usia 8 bulan+: Ikan Kembung, Hati Ayam, Daging Sapi, Otak Sapi, Teri Nasi, Ikan Gabus, Bebek & Ayam Kampung. Renyah lembut dan lumer di bubur.',
        crumb: 'Kremesan Bayi',
      },
      abon: {
        title: `Abon Bayi MPASI Ekstra Halus (Mulai 6 Bulan+)${siteConfig.seoDefaults.titleSuffix}`,
        desc: 'Abon Bayi Ayam Kampung dan Ikan Lele berserat ekstra halus selembut kapas, aman mulai usia 6 bulan+. Murni 100% daging asli tanpa pengawet dan 0% MSG.',
        crumb: 'Abon Bayi',
      },
      paket: {
        title: `Paket Bundling MPASI Hemat 15% (6 Pilihan Gizi)${siteConfig.seoDefaults.titleSuffix}`,
        desc: 'Hemat hingga Rp29.000 dengan 6 Paket Pilihan SobatBunda untuk BB Booster, Tinggi Zat Besi, Omega-3 DHA, Kalsium Tulang, dan Imunitas si kecil.',
        crumb: 'Paket Pilihan',
      },
      'best-seller': {
        title: `Produk Best Seller & Favorit Bunda${siteConfig.seoDefaults.titleSuffix}`,
        desc: 'Pilihan varian Kremesan Bayi dan Abon MPASI paling laris favorit Bunda Indonesia untuk membantu anak lahap makan dan kejar gizi harian.',
        crumb: 'Best Seller',
      },
    };

    const matched = validCategories[catSegment];
    if (!matched) {
      return buildNotFoundSEO(cleanPathname, orgAndSite, defaultOgImage);
    }

    const isFavoriteFiltered = searchParams.get('favorit') === 'true';
    const canonicalPath = catSegment === 'semua' ? '/shop' : `/shop/${catSegment}`;
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Belanja Produk', href: '/shop' },
      ...(catSegment !== 'semua' ? [{ name: matched.crumb, href: canonicalPath }] : []),
    ];

    return {
      title: matched.title,
      description: matched.desc,
      canonicalUrl: buildCanonicalUrl(canonicalPath),
      ogImage: toAbsoluteUrl(
        catSegment === 'abon'
          ? siteConfig.abonCategoryImage
          : catSegment === 'kremesan'
          ? siteConfig.kremesanCategoryImage
          : siteConfig.ogImage
      ),
      ogType: 'website',
      robots: isFavoriteFiltered ? 'noindex, follow' : 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [
        ...orgAndSite,
        generateBreadcrumbSchema(breadcrumbs),
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: matched.title,
          description: matched.desc,
          url: buildCanonicalUrl(canonicalPath),
          inLanguage: 'id-ID',
        },
      ],
    };
  }

  // 3. Product Detail
  if (cleanPathname.startsWith('/product/')) {
    const slug = cleanPathname.replace('/product/', '');
    const prod = products.find((p) => p.slug === slug);
    if (!prod) {
      return buildNotFoundSEO(cleanPathname, orgAndSite, defaultOgImage);
    }

    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Belanja', href: '/shop' },
      {
        name: prod.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi',
        href: `/shop/${prod.category}`,
      },
      { name: prod.name, href: `/product/${prod.slug}` },
    ];

    return {
      title: `${prod.name} (${prod.weight})${siteConfig.seoDefaults.titleSuffix}`,
      description: `${prod.shortDescription} Cocok untuk ${prod.ageRange}, 0% MSG sintetis & tanpa pengawet.`,
      canonicalUrl: buildCanonicalUrl(`/product/${prod.slug}`),
      ogImage: toAbsoluteUrl(prod.image),
      ogType: 'product',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [
        ...orgAndSite,
        generateBreadcrumbSchema(breadcrumbs),
        generateProductSchema(prod),
      ],
    };
  }

  // 4. Compare Page
  if (cleanPathname === '/bandingkan') {
    const hasQuery =
      Boolean(searchParams.get('produk')) ||
      Boolean(searchParams.get('lawan')) ||
      Boolean(searchParams.get('a'));
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Bandingkan Varian Produk', href: '/bandingkan' },
    ];

    return {
      title: `Bandingkan Gizi 12 Varian Kremesan & Abon MPASI${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Bandingkan kandungan energi, protein hewani, lemak baik, zat besi, kalsium, dan zinc per takaran saji 10g untuk semua produk MPASI SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/bandingkan'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: hasQuery ? 'noindex, follow' : 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  // 5. Blog List
  if (cleanPathname === '/artikel') {
    const hasCatParam = Boolean(searchParams.get('kategori'));
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Blog MPASI', href: '/artikel' },
    ];

    return {
      title: `Blog MPASI: Resep, Tips GTM & Nutrisi Bayi${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Kumpulan artikel panduan gizi bayi, resep MPASI BB booster, cara mengatasi anak GTM tanpa drama, dan standar dapur higienis dari tim SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/artikel'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: hasCatParam ? 'noindex, follow' : 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  // 6. Article Detail
  if (cleanPathname.startsWith('/artikel/')) {
    const slug = cleanPathname.replace('/artikel/', '');
    const art = articles.find((a) => a.slug === slug);
    if (!art) {
      return buildNotFoundSEO(cleanPathname, orgAndSite, defaultOgImage);
    }

    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Blog MPASI', href: '/artikel' },
      { name: art.title, href: `/artikel/${art.slug}` },
    ];

    return {
      title: art.seoTitle || `${art.title}${siteConfig.seoDefaults.titleSuffix}`,
      description: art.seoDescription || art.excerpt,
      canonicalUrl: buildCanonicalUrl(`/artikel/${art.slug}`),
      ogImage: toAbsoluteUrl(resolveArticleCoverImage(art.coverImage, art.category, art.slug)),
      ogImageAlt: art.coverImageAlt || art.title,
      ogType: 'article',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [
        ...orgAndSite,
        generateBreadcrumbSchema(breadcrumbs),
        generateArticleSchema(art),
      ],
    };
  }

  // 7. Static & Editorial Pages
  if (cleanPathname === '/filosofi' || cleanPathname === '/tentang-kami') {
    const isProsesTab =
      cleanPathname === '/tentang-kami' && searchParams.get('tab') === 'proses';
    const canonicalPath = isProsesTab ? '/yang-kami-lakukan' : '/filosofi';
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Tentang SobatBunda', href: '/filosofi' },
    ];

    return {
      title: `Filosofi & Tentang SobatBunda — Meja Makan Hangat Si Kecil${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Kenali filosofi dan cerita SobatBunda dalam menemani perjalanan MPASI Bunda tanpa menghakimi dengan taburan protein hewani asli.',
      canonicalUrl: buildCanonicalUrl(canonicalPath),
      ogImage: toAbsoluteUrl(siteConfig.ugcMainImage),
      ogType: 'website',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  if (cleanPathname === '/yang-kami-lakukan' || cleanPathname === '/standar-kualitas') {
    const isAlias = cleanPathname === '/standar-kualitas';
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Standar Dapur SobatBunda', href: '/yang-kami-lakukan' },
    ];

    return {
      title: `Standar Dapur & Kualitas Bahan Alami${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Komitmen dapur SobatBunda: 100% protein hewani segar, 0% MSG sintetis, tanpa pengawet, penirisan minyak optimal, dan formulasi tekstur usia 6M+ & 8M+.',
      canonicalUrl: buildCanonicalUrl('/yang-kami-lakukan'),
      ogImage: toAbsoluteUrl(siteConfig.editorialKitchenImage),
      ogType: 'website',
      robots: isAlias ? 'noindex, follow' : 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  if (cleanPathname === '/faq') {
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Tanya Jawab (FAQ)', href: '/faq' },
    ];

    return {
      title: `Tanya Jawab (FAQ) Produk & Pengiriman${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Jawaban seputar usia konsumsi Abon (6M+) & Kremesan (8M+), takaran saji, cara penyimpanan, pilihan kemasan 80g/125g, dan pengiriman SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/faq'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  if (cleanPathname === '/kontak') {
    const hasQuery = Boolean(searchParams.get('produk'));
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Hubungi Kami', href: '/kontak' },
    ];

    return {
      title: `Hubungi SobatBunda — WhatsApp Bunda Care & Media Sosial${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Hubungi tim SobatBunda melalui WhatsApp Bunda Care, TikTok, Instagram, atau email resmi untuk konsultasi varian MPASI dan pemesanan.',
      canonicalUrl: buildCanonicalUrl('/kontak'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: hasQuery ? 'noindex, follow' : 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  if (cleanPathname === '/kebijakan-privasi') {
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
    ];

    return {
      title: `Kebijakan Privasi${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Informasi kebijakan privasi dan perlindungan data pelanggan di situs resmi SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/kebijakan-privasi'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  if (cleanPathname === '/syarat-ketentuan') {
    const breadcrumbs: BreadcrumbEntry[] = [
      { name: 'Beranda', href: '/' },
      { name: 'Syarat & Ketentuan', href: '/syarat-ketentuan' },
    ];

    return {
      title: `Syarat & Ketentuan Penggunaan${siteConfig.seoDefaults.titleSuffix}`,
      description:
        'Syarat dan ketentuan layanan, informasi produk, dan pemesanan resmi di situs SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/syarat-ketentuan'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: 'index, follow',
      isNotFound: false,
      breadcrumbs,
      jsonLd: [...orgAndSite, generateBreadcrumbSchema(breadcrumbs)],
    };
  }

  // 8. Isolated Academic Project Portfolio (noindex, nofollow)
  if (cleanPathname === '/portfolio') {
    return {
      title: `SobatBunda — Interactive Academic Project Portfolio (STIE Surakarta)`,
      description:
        'Portofolio Proyek Terintegrasi Semester 5 (9 SKS) STIE Surakarta: Studi kasus Momacy MPASI dan ekosistem digital SobatBunda.',
      canonicalUrl: buildCanonicalUrl('/portfolio'),
      ogImage: defaultOgImage,
      ogType: 'website',
      robots: 'noindex, nofollow',
      isNotFound: false,
      breadcrumbs: [{ name: 'Portfolio', href: '/portfolio' }],
      jsonLd: orgAndSite,
    };
  }

  // 9. 404 Not Found
  return buildNotFoundSEO(cleanPathname, orgAndSite, defaultOgImage);
}

function buildNotFoundSEO(
  pathname: string,
  orgAndSite: Record<string, unknown>[],
  defaultOgImage: string
): SEOData {
  return {
    title: `Halaman Tidak Ditemukan (404)${siteConfig.seoDefaults.titleSuffix}`,
    description:
      'Maaf Bunda, halaman yang dicari tidak ditemukan atau sudah dipindahkan. Kembali ke Beranda atau Katalog Produk SobatBunda.',
    canonicalUrl: buildCanonicalUrl(pathname),
    ogImage: defaultOgImage,
    ogType: 'website',
    robots: 'noindex, follow',
    isNotFound: true,
    breadcrumbs: [{ name: 'Beranda', href: '/' }],
    jsonLd: orgAndSite,
  };
}

export function collectSitemapEntries(
  articles: Article[],
  products: Product[] = productsData
): SitemapEntry[] {
  const availableSlugs = products.filter((p) => p.available).map((p) => p.slug);
  return collectSitemapEntriesFromSlugs(articles, availableSlugs);
}

export function buildSitemapXml(
  articles: Article[],
  products: Product[] = productsData
): string {
  const availableSlugs = products.filter((p) => p.available).map((p) => p.slug);
  return buildSitemapXmlFromSlugs(articles, availableSlugs);
}
