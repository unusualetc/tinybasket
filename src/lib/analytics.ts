import type { Product } from '../data/products';
import { getProductMinPriceInfo } from './products';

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

interface WindowWithGtag extends Window {
  gtag?: (
    command: 'event',
    eventName: string,
    params?: Record<string, string | number | boolean | Ga4EcommerceItem[]>
  ) => void;
}

export function getDeviceCategory(): AnalyticsDeviceCategory {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function getSafeGtag() {
  if (typeof window === 'undefined') return null;
  const gtag = (window as WindowWithGtag).gtag;
  return typeof gtag === 'function' ? gtag : null;
}

/**
 * Safely forwards non-PII interaction events to GA4 only if GA4 (`window.gtag`)
 * is already loaded on the host page. Does not inject or configure GA4 scripts.
 */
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
  const gtag = getSafeGtag();
  if (!gtag) return;

  gtag('event', eventName, {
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

export function trackFeaturedViewItemList(products: Product[]): void {
  const gtag = getSafeGtag();
  if (!gtag || products.length === 0) return;

  gtag('event', 'view_item_list', {
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
    items: products.map((product, idx) => toGa4Item(product, idx)),
  });
}

export function trackFeaturedSelectItem(product: Product, index: number): void {
  const gtag = getSafeGtag();
  if (!gtag) return;

  gtag('event', 'select_item', {
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
    items: [toGa4Item(product, index)],
  });
}

export function trackFeaturedExploreAllClick(): void {
  const gtag = getSafeGtag();
  if (!gtag) return;

  gtag('event', 'featured_explore_all_click', {
    item_list_id: FEATURED_ITEM_LIST_ID,
    item_list_name: FEATURED_ITEM_LIST_NAME,
    section_name: 'homepage_featured_products',
    device_category: getDeviceCategory(),
  });
}
