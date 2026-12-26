// Analytics is opt-in, production-only and isolated from the academic portfolio.
// No raw search terms, form fields, contact details, or outbound URL parameters.
export const GA4_ID = 'G-P7TGZFDK1L';
export const ANALYTICS_PREFERENCE_KEY = 'sobatbunda_analytics_consent_v1';
export const ANALYTICS_PREFERENCES_EVENT = 'sobatbunda:analytics-preferences';
export type AnalyticsConsent = 'granted' | 'denied';
export type AnalyticsPage = { path: string; title: string };
type EventParams = Record<string, unknown>;
type Gtag = (...args: unknown[]) => void;
type GaWindow = Window & {
  dataLayer?: unknown[];
  gtag?: Gtag;
  'ga-disable-G-P7TGZFDK1L'?: boolean;
};

let preference: AnalyticsConsent | null | undefined;
let lastPage: AnalyticsPage | null = null;
let lastLocation = '';
let activeLocation = '';
let activeReferrer = '';
let configured = false;

export function isAnalyticsProduction(host: string): boolean {
  return host === 'sobatbunda.vercel.app';
}

export function isPortfolioPath(path: string): boolean {
  return /^\/portfolio(?:\/|$)/i.test(path);
}

export function isAdminPath(path: string): boolean {
  return /^\/admin(?:\/|$)/i.test(path);
}

export function isAnalyticsAvailable(): boolean {
  return typeof window !== 'undefined' && isAnalyticsProduction(window.location.hostname);
}

export function readAnalyticsConsent(): AnalyticsConsent | null {
  if (typeof window === 'undefined') return null;
  if (preference !== undefined) return preference;
  try {
    const stored = window.localStorage.getItem(ANALYTICS_PREFERENCE_KEY);
    preference = stored === 'granted' || stored === 'denied' ? stored : null;
  } catch {
    preference = null;
  }
  return preference;
}

export function stopAnalytics(): void {
  if (typeof window === 'undefined') return;
  (window as GaWindow)['ga-disable-G-P7TGZFDK1L'] = true;
  lastPage = null;
  lastLocation = '';
  activeLocation = '';
  activeReferrer = '';
}

export function saveAnalyticsConsent(value: AnalyticsConsent): void {
  if (typeof window === 'undefined') return;
  preference = value;
  try {
    window.localStorage.setItem(ANALYTICS_PREFERENCE_KEY, value);
  } catch {
    // Current-document preference still applies when storage is unavailable.
  }
  if (value === 'denied') {
    stopAnalytics();
    // Only remove cookies associated with this GA4 installation.
    for (const name of ['_ga', '_ga_P7TGZFDK1L']) {
      document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax; Secure';
      document.cookie = name + '=; Max-Age=0; path=/; domain=' + window.location.hostname + '; SameSite=Lax; Secure';
    }
  }
}

export function cleanCampaignQuery(search: string): string {
  const incoming = new URLSearchParams(search);
  const safe = new URLSearchParams();
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content']) {
    const value = incoming.get(key);
    // Accept short campaign identifiers, not arbitrary text or identifiers that look like phone numbers.
    if (value && /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(value) && !/\d{7,}/.test(value)) {
      safe.set(key, value);
    }
  }
  const serialized = safe.toString();
  return serialized ? '?' + serialized : '';
}

export function safeReferrer(referrer: string, origin: string): string {
  try {
    const url = new URL(referrer);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    if (url.origin === origin) return origin + '/';
    return url.origin + '/';
  } catch {
    return '';
  }
}

function canTrack(): boolean {
  return isAnalyticsAvailable() && readAnalyticsConsent() === 'granted'
    && !isPortfolioPath(window.location.pathname)
    && !isAdminPath(window.location.pathname);
}

function queueTag(page: AnalyticsPage, location: string, referrer: string): Gtag {
  const target = window as GaWindow;
  target['ga-disable-G-P7TGZFDK1L'] = false;
  if (!target.gtag) {
    target.dataLayer = target.dataLayer || [];
    target.gtag = function () {
      target.dataLayer!.push(arguments);
    };
  }
  const gtag = target.gtag;
  const pageContext = { page_location: location, page_referrer: referrer, page_title: page.title };
  gtag('set', pageContext);
  if (!configured) {
    gtag('set', 'send_page_view', false);
    gtag('js', new Date());
    gtag('config', GA4_ID, {
      ...pageContext,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: 'SameSite=Lax;Secure',
    });
    configured = true;
    if (!document.getElementById('sobatbunda-ga4')) {
      const script = document.createElement('script');
      script.id = 'sobatbunda-ga4';
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
      document.head.appendChild(script);
    }
  }
  return gtag;
}

// The App supplies only verified public route paths and titles, never raw query strings or hashes.
export function trackGa4Page(page: AnalyticsPage): boolean {
  if (!canTrack() || isPortfolioPath(page.path) || isAdminPath(page.path)) return false;
  if (lastPage?.path === page.path) return false;
  const origin = window.location.origin;
  const referrer = lastLocation || safeReferrer(document.referrer, origin);
  const location = origin + page.path + (lastPage ? '' : cleanCampaignQuery(window.location.search));
  activeLocation = location;
  activeReferrer = referrer;
  lastPage = page;
  lastLocation = origin + page.path;
  const gtag = queueTag(page, location, referrer);
  gtag('event', 'page_view', {
    send_to: GA4_ID, page_location: location, page_referrer: referrer, page_title: page.title,
  });
  window.dispatchEvent(new Event('sobatbunda:analytics-ready'));
  return true;
}

export function sendGa4Event(name: string, params: EventParams = {}): boolean {
  if (!canTrack() || !lastPage || lastPage.path !== (window.location.pathname.replace(/\/+$/, '') || '/')) return false;
  const target = window as GaWindow;
  if (!target.gtag || target['ga-disable-G-P7TGZFDK1L']) return false;
  target.gtag('event', name, {
    ...params,
    send_to: GA4_ID,
    page_location: activeLocation,
    page_referrer: activeReferrer,
    page_title: lastPage.title,
  });
  return true;
}

export function classifyOutboundHost(hostname: string): 'whatsapp' | 'tiktok' | null {
  const host = hostname.toLowerCase();
  if (host === 'wa.me' || host === 'whatsapp.com' || host.endsWith('.whatsapp.com')) return 'whatsapp';
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com') || host === 'tiktokshop.com' || host.endsWith('.tiktokshop.com')) return 'tiktok';
  return null;
}
