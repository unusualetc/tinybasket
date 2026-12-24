import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GA4_ID, cleanCampaignQuery, classifyOutboundHost, isAnalyticsProduction, isPortfolioPath,
  readAnalyticsConsent, safeReferrer, saveAnalyticsConsent, sendGa4Event, trackGa4Page, stopAnalytics,
} from '../src/lib/ga4';

test('GA4 only accepts the production hostname, excludes portfolio, and strips potentially personal URL content', () => {
  assert.equal(isAnalyticsProduction('sobatbunda.vercel.app'), true);
  assert.equal(isAnalyticsProduction('preview.vercel.app'), false);
  assert.equal(isPortfolioPath('/portfolio'), true);
  assert.equal(isPortfolioPath('/portfolio/slides'), true);
  assert.equal(isPortfolioPath('/shop'), false);
  assert.equal(cleanCampaignQuery('?utm_source=tiktok&utm_medium=social&utm_campaign=launch-2026&text=private&email=private%40example.com&utm_content=phone081234567890'), '?utm_source=tiktok&utm_medium=social&utm_campaign=launch-2026');
  assert.equal(safeReferrer('https://example.com/path?email=private%40example.com', 'https://sobatbunda.vercel.app'), 'https://example.com/');
  assert.equal(classifyOutboundHost('wa.me'), 'whatsapp');
  assert.equal(classifyOutboundHost('shop.tiktok.com'), 'tiktok');
  assert.equal(classifyOutboundHost('tiktok.com.example.com'), null);
});

test('GA4 queues no events without consent, sends one page view per route, excludes portfolio and stops on withdrawal', () => {
  const store = new Map<string, string>();
  const scripts: { id?: string; src?: string }[] = [];
  const location = { hostname: 'sobatbunda.vercel.app', origin: 'https://sobatbunda.vercel.app', pathname: '/', search: '?utm_source=tiktok&email=private%40example.com' };
  const mock = {
    location,
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string,v: string) => store.set(k,v) },
    dispatchEvent: () => true,
    dataLayer: [] as ArrayLike<unknown>[],
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: mock });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    referrer: 'https://social.example/path?private=1',
    cookie: '',
    getElementById: (_id: string) => scripts[0] || null,
    createElement: () => ({}),
    head: { appendChild: (script: {id?:string;src?:string}) => scripts.push(script) },
  }});
  try {
    assert.equal(readAnalyticsConsent(), null);
    assert.equal(trackGa4Page({path:'/', title:'Home'}), false);
    assert.equal(scripts.length, 0);
    saveAnalyticsConsent('granted');
    assert.equal(trackGa4Page({path:'/', title:'Home'}), true);
    assert.equal(trackGa4Page({path:'/', title:'Home'}), false);
    assert.equal(scripts.length, 1);
    const events = () => mock.dataLayer.map(x => Array.from(x)).filter(x=>x[0]==='event');
    assert.equal(events().length, 1);
    const first = events()[0][2] as Record<string,unknown>;
    assert.equal(first.send_to, GA4_ID);
    assert.equal(first.page_location, 'https://sobatbunda.vercel.app/?utm_source=tiktok');
    assert.equal(first.page_referrer, 'https://social.example/');
    location.pathname='/product/abon-ayam'; location.search='?private=1';
    assert.equal(trackGa4Page({path:location.pathname,title:'Abon Ayam'}), true);
    assert.equal(sendGa4Event('add_to_cart', {currency:'IDR',value:38000}), true);
    assert.equal(events().length, 3);
    location.pathname='/portfolio';
    assert.equal(trackGa4Page({path:'/portfolio',title:'Portfolio'}), false);
    assert.equal(sendGa4Event('view_item'), false);
    stopAnalytics();
    location.pathname='/';
    saveAnalyticsConsent('denied');
    assert.equal(sendGa4Event('page_view'), false);
    assert.equal(trackGa4Page({path:'/',title:'Home'}), false);
    assert.equal(events().length, 3);
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  }
});
