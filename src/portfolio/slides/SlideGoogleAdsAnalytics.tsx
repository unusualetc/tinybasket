import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

type SimStepId = 'view' | 'cart' | 'checkout' | 'purchase';

interface SimEventDef {
  id: SimStepId;
  order: string;
  buttonLabel: string;
  eventName: string;
  implementedInCode: boolean;
  codeNote: string;
  statusLabel: string;
  description: string;
  icon: typeof Eye;
}

const SIM_EVENTS: SimEventDef[] = [
  {
    id: 'view',
    order: '01',
    buttonLabel: 'Lihat Produk',
    eventName: 'view_item',
    implementedInCode: false,
    codeNote: 'Terkait di kode: select_item & view_item_list',
    statusLabel: 'Konseptual GA4',
    description: 'Merekam niat baca detail SKU setelah klik kartu katalog.',
    icon: Eye,
  },
  {
    id: 'cart',
    order: '02',
    buttonLabel: 'Tambah ke Keranjang',
    eventName: 'add_to_cart',
    implementedInCode: false,
    codeNote: 'Belum dipasang di src/lib/analytics.ts',
    statusLabel: 'Konseptual GA4',
    description: 'Mencatat SKU & ukuran yang ditambahkan ke keranjang.',
    icon: ShoppingCart,
  },
  {
    id: 'checkout',
    order: '03',
    buttonLabel: 'Mulai Checkout / WA',
    eventName: 'begin_checkout',
    implementedInCode: false,
    codeNote: 'Belum dipasang di src/lib/analytics.ts',
    statusLabel: 'Konseptual GA4',
    description: 'Menandai langkah perpindahan ke konfirmasi pesanan / WhatsApp.',
    icon: ShoppingBag,
  },
  {
    id: 'purchase',
    order: '04',
    buttonLabel: 'Konfirmasi Simulasi',
    eventName: 'purchase',
    implementedInCode: false,
    codeNote: 'Menunggu transaksi terverifikasi / Seller Center',
    statusLabel: 'Simulasi Konseptual',
    description: 'Contoh event transaksi akhir (tidak ada pembayaran nyata).',
    icon: CheckCircle2,
  },
];

const ACTUAL_CODEBASE_EVENTS = [
  'view_item_list',
  'select_item',
  'featured_explore_all_click',
  'product_matchmaker_click',
  'nutrition_calculator_click',
  'nutrition_category_select',
  'nutrition_explorer_product_click',
] as const;

interface LoggedSimEvent {
  uid: number;
  def: SimEventDef;
  productTitle: string;
  priceText: string;
  timeLabel: string;
}

export const SlideGoogleAdsAnalytics: React.FC<SlideRenderProps> = ({ isActive }) => {
  const demoProducts = KEYNOTE_ASSETS.featuredProducts.slice(0, 2);
  const [productIdx, setProductIdx] = useState(0);
  const [logged, setLogged] = useState<LoggedSimEvent[]>([]);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const counterRef = useRef(1);
  const timerRef = useRef<number | null>(null);
  const product = demoProducts[productIdx] || demoProducts[0];

  const stopAutoPlay = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsAutoPlaying(false);
  };

  useEffect(() => {
    if (!isActive) stopAutoPlay();
    return () => stopAutoPlay();
  }, [isActive]);

  const appendEvent = (stepId: SimStepId) => {
    const def = SIM_EVENTS.find((e) => e.id === stepId);
    if (!def) return;
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const entry: LoggedSimEvent = {
      uid: counterRef.current++,
      def,
      productTitle: product.title,
      priceText: product.priceText,
      timeLabel,
    };
    setLogged((prev) => [...prev.slice(-5), entry]);
  };

  const handleReset = () => {
    stopAutoPlay();
    setLogged([]);
  };

  const handleReplay = () => {
    stopAutoPlay();
    setLogged([]);
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      SIM_EVENTS.forEach((ev) => appendEvent(ev.id));
      return;
    }
    setIsAutoPlaying(true);
    let idx = 0;
    appendEvent(SIM_EVENTS[idx].id);
    idx += 1;
    timerRef.current = window.setInterval(() => {
      if (idx >= SIM_EVENTS.length) {
        stopAutoPlay();
        return;
      }
      appendEvent(SIM_EVENTS[idx].id);
      idx += 1;
    }, 950);
  };

  const completedIds = new Set(logged.map((item) => item.def.id));

  return (
    <div className="sb-ga-canvas sb-ga-sim-canvas" data-interactive="true">
      <header className="sb-ga-head">
        <div>
          <div className="sb-ga-eyebrow">
            04 · Measurement &amp; Analytics · Google Ads &amp; Analytics Course
          </div>
          <h2 className="sb-ga-title">
            <span className="maskword">
              <span>Built to Measure Every Click</span>
            </span>
          </h2>
        </div>

        <div className="sb-ga-sim-banner" role="note">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>MODE SIMULASI · Tidak mengirim data produksi</span>
        </div>
      </header>

      <div className="sb-ga-sim-grid">
        {/* LEFT — Illustrative SobatBunda Storefront Interaction Area */}
        <section
          className="sb-ga-sim-store"
          aria-label="Pratinjau storefront simulasi SobatBunda"
        >
          <div className="sb-ga-sim-section-head">
            <span className="sb-ga-col-kicker">01 · Simulasi Aksi di Storefront</span>
            <div className="sb-ga-prod-switch" role="tablist" aria-label="Pilih produk contoh">
              {demoProducts.map((p, idx) => (
                <button
                  key={p.slug}
                  type="button"
                  role="tab"
                  aria-selected={idx === productIdx}
                  onClick={() => setProductIdx(idx)}
                  className={idx === productIdx ? 'is-active' : ''}
                >
                  {p.title}
                </button>
              ))}
            </div>
          </div>

          <div className="sb-ga-store-card">
            <div className="sb-ga-store-img">
              <img src={product.image} alt={`Contoh produk ${product.title}`} referrerPolicy="no-referrer" />
            </div>
            <div className="sb-ga-store-meta">
              <span className="sb-ga-store-tag">{product.tag} · {product.weight}</span>
              <h3>Kremesan {product.title}</h3>
              <strong>{product.priceText}</strong>
              <small>Ilustrasi produk katalog Momacy (tanpa transaksi nyata)</small>
            </div>
          </div>

          <div className="sb-ga-action-grid">
            {SIM_EVENTS.map((ev) => {
              const Icon = ev.icon;
              const triggered = completedIds.has(ev.id);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    stopAutoPlay();
                    appendEvent(ev.id);
                  }}
                  className={`sb-ga-action-btn ${triggered ? 'is-done' : ''}`}
                >
                  <span className="sb-ga-action-no">{ev.order}</span>
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="sb-ga-action-label">{ev.buttonLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="sb-ga-sim-controls">
            <button
              type="button"
              onClick={handleReplay}
              className="sb-ga-ctrl-primary"
              disabled={isAutoPlaying}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAutoPlaying ? 'Menjalankan…' : 'Putar Simulasi'}</span>
            </button>
            <button type="button" onClick={handleReset} className="sb-ga-ctrl-ghost">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* RIGHT — Animated Sequential Event Stream */}
        <section
          className="sb-ga-sim-stream"
          aria-label="Aliran event analitik simulasi"
          aria-live="polite"
        >
          <div className="sb-ga-sim-section-head">
            <span className="sb-ga-col-kicker">02 · Stream Event (Lokal di Browser)</span>
            <span className="sb-ga-stream-count portfolio-tabular">{logged.length} event</span>
          </div>

          <div className="sb-ga-stream-list">
            {logged.length === 0 ? (
              <div className="sb-ga-stream-empty">
                <Sparkles className="w-5 h-5 text-[#BCE4F4]" aria-hidden="true" />
                <p>Klik salah satu tombol aksi di kiri atau tekan <strong>Putar Simulasi</strong> untuk melihat urutan event.</p>
              </div>
            ) : (
              logged.map((item) => (
                <article key={item.uid} className="sb-ga-stream-item">
                  <div className="sb-ga-stream-item-top">
                    <code className="sb-ga-event-name">{item.def.eventName}</code>
                    <span className="sb-ga-state is-sim">{item.def.statusLabel}</span>
                    <span className="sb-ga-stream-time portfolio-tabular">{item.timeLabel}</span>
                  </div>
                  <p className="sb-ga-stream-desc">{item.def.description}</p>
                  <div className="sb-ga-stream-meta">
                    <span>{item.productTitle} · {item.priceText}</span>
                    <span>{item.def.codeNote}</span>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Grounded Reference to Actually Implemented Codebase Events */}
          <div className="sb-ga-real-events">
            <span className="sb-ga-real-label">
              Event Terpasang di <code>src/lib/analytics.ts</code>:
            </span>
            <div className="sb-ga-real-list">
              {ACTUAL_CODEBASE_EVENTS.map((name) => (
                <code key={name}>{name}</code>
              ))}
            </div>
          </div>

          <p className="sb-ga-disclaimer">
            Tanpa kampanye Google Ads berjalan · Tracking terpasang ≠ penjualan · Ekspor GA4 &amp; GSC menunggu lampiran.
          </p>
        </section>
      </div>
    </div>
  );
};
