import type { Product } from '../data/products';
import { getProductMinPriceInfo, getProductBySlug } from './products';
import { classifyOutboundHost, sendGa4Event } from './ga4';

export type AnalyticsDeviceCategory = 'mobile' | 'tablet' | 'desktop';

export const FEATURED_ITEM_LIST_ID = 'homepage_featured_products';
export const FEATURED_ITEM_LIST_NAME = 'Homepage Featured Products';

interface Ga4EcommerceItem {
  item_id: string;
  item_name: string;
  item_category: string;
  price: number;
  index: number;
  item_list_id: string;
  item_list_name: string;
}

export function getDeviceCategory(): AnalyticsDeviceCategory {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function trackAnalyticsEvent(
  eventName:
    | 'product_matchmaker_click'
    | 'nutrition_calculator_click'
    | 'nutrition_category_select'
    | 'nutrition_explorer_product_click',
  params: {
    nutrition_category?: string;
    product_name?: string;
    section_name: 'sobatbunda_interactive_hub' | 'nutrition_explorer';
  }
): void {
  sendGa4Event(eventName, {
    ...params,
    device_category: getDeviceCategory(),
  });
}

function toGa4Item(product: Product, index: number): Ga4EcommerceItem {
  const { minPrice } = getProductMinPriceInfo(product);
  return {
    item_id: product.id,
    item_name: product.name,
    item_category: product.categoryDisplay,
    price: minPrice,
    index: index + 1,
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
  };
}

export function trackFeaturedViewItemList(products: Product[]): boolean {
  if (products.length === 0) return false;

  return sendGa4Event('view_item_list', {
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
    items: products.map((product, idx) => toGa4Item(product, idx)),
  });
}

export function trackFeaturedSelectItem(product: Product, index: number): void {
  sendGa4Event('select_item', {
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
    items: [toGa4Item(product, index)],
  });
}

export function trackFeaturedExploreAllClick(): void {
  sendGa4Event('featured_explore_all_click', {
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
    section_name: 'homepage_featured_products',
    device_category: getDeviceCategory(),
  });
}

type CommerceLine = { product: Product; quantity: number; unitPrice: number; size?: string };

function commerceItem(line: CommerceLine) {
  return {
    item_id: line.product.id,
    item_name: line.product.name,
    item_category: line.product.categoryDisplay,
    item_variant: line.size || '',
    price: line.unitPrice,
    quantity: line.quantity,
  };
}

export function defaultCommerceLine(product: Product): CommerceLine {
  const option = product.weightOptions?.[0];
  return { product, quantity: 1, unitPrice: option?.price ?? product.price, size: option?.label };
}

function ecommerce(lines: CommerceLine[]) {
  return {
    currency: 'IDR',
    value: lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    items: lines.map(commerceItem),
  };
}

export function trackProductView(product: Product) {
  sendGa4Event('view_item', ecommerce([defaultCommerceLine(product)]));
}

export function trackAddToCart(line: CommerceLine) {
  sendGa4Event('add_to_cart', ecommerce([line]));
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/artikel/')) {
    sendGa4Event('article_cta_click', { cta_type: 'add_to_cart', item_id: line.product.id });
  }
}

export function trackCheckout(channel: 'tiktok' | 'whatsapp', lines: CommerceLine[], source: 'product' | 'cart') {
  if (lines.length === 0) return;
  sendGa4Event('begin_checkout', { ...ecommerce(lines), checkout_channel: channel, checkout_source: source });
  sendGa4Event(channel === 'tiktok' ? 'click_tiktok_shop' : 'click_whatsapp', {
    checkout_source: source,
    ...ecommerce(lines),
  });
}

export function trackArticleView(slug: string) {
  sendGa4Event('article_view', { article_slug: slug });
}

// Capture link destinations only to classify the action; never send href, query, or user-entered text.
export function trackSiteLinkClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const anchor = event.target.closest<HTMLAnchorElement>('a[href]');
  if (!anchor || anchor.hasAttribute('data-sb-checkout')) return;
  let destination: URL;
  try { destination = new URL(anchor.href, window.location.origin); } catch { return; }
  const channel = classifyOutboundHost(destination.hostname);
  if (channel) {
    sendGa4Event(channel === 'whatsapp' ? 'click_whatsapp' : anchor.hasAttribute('data-sb-shop-link') ? 'click_tiktok_shop' : 'click_tiktok_profile', { link_context: 'site_link' });
    return;
  }
  if (destination.origin !== window.location.origin) return;
  const product = destination.pathname.startsWith('/product/')
    ? getProductBySlug(destination.pathname.slice('/product/'.length).replace(/\/+$/, ''))
    : undefined;
  const isShop = /^\/shop(?:\/[^/]+)?\/?$/.test(destination.pathname);
  if (product && !anchor.closest('#featured-products')) {
    const listId = window.location.pathname.startsWith('/artikel/') ? 'article_products' : 'site_products';
    sendGa4Event('select_item', {
      item_list_id: listId,
      items: [commerceItem(defaultCommerceLine(product))],
    });
  }
  if (window.location.pathname.startsWith('/artikel/') && (product || isShop)) {
    sendGa4Event('article_cta_click', { cta_type: product ? 'product' : 'shop', ...(product ? { item_id: product.id } : {}) });
  }
}
