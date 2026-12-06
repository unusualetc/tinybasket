export type AnalyticsDeviceCategory = 'mobile' | 'tablet' | 'desktop';

interface WindowWithGtag extends Window {
  gtag?: (
    command: 'event',
    eventName: string,
    params?: Record<string, string | number | boolean>
  ) => void;
}

export function getDeviceCategory(): AnalyticsDeviceCategory {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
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
  if (typeof window === 'undefined') return;
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag !== 'function') return;

  gtag('event', eventName, {
    ...params,
    device_category: getDeviceCategory(),
  });
}
