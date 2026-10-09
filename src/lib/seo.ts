import { siteConfig } from '../data/siteConfig';
import type { Product } from '../data/products';
import type { Article } from './notion';

export interface SEOData {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  ogType: 'website' | 'article' | 'product';
  robots?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export interface BreadcrumbEntry {
  name: string;
  href: string;
}

export function buildCanonicalUrl(pathname: string): string {
  const base = siteConfig.siteUrl.replace(/\/$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${cleanPath}`;
}

export function generateWebsiteSchema() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: siteConfig.brandName,
      url: siteConfig.siteUrl,
      logo: buildCanonicalUrl(siteConfig.logo),
      description: siteConfig.description,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteConfig.brandName,
      url: siteConfig.siteUrl,
      description: siteConfig.seoDefaults.defaultDescription,
      inLanguage: 'id-ID',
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
 * Generates Schema.org Product structured data without fake ratings or review counts.
 */
export function generateProductSchema(product: Product) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription,
    image: [product.image],
    sku: product.id,
    category: product.categoryDisplay,
    brand: {
      '@type': 'Brand',
      name: siteConfig.brandName,
    },
  };

  if (product.price > 0) {
    schema.offers = {
      '@type': 'Offer',
      url: buildCanonicalUrl(`/product/${product.slug}`),
      priceCurrency: 'IDR',
      price: String(product.price),
      availability: product.available
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    };
  }

  return schema;
}

/**
 * Generates Schema.org Article structured data without fabricating author credentials.
 */
export function generateArticleSchema(article: Article) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt,
    image: [article.coverImage],
    datePublished: article.publishedDate,
    dateModified: article.updatedDate || article.publishedDate,
    author: {
      '@type': 'Organization',
      name: article.author || 'Redaksi Dapur SobatBunda',
    },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.brandName,
      logo: {
        '@type': 'ImageObject',
        url: buildCanonicalUrl(siteConfig.logo),
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': buildCanonicalUrl(`/artikel/${article.slug}`),
    },
  };
}
