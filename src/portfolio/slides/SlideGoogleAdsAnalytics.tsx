import React from 'react';
import { BarChart3, CheckCircle2, Clock, Radio } from 'lucide-react';
import type { SlideRenderProps } from './EditorialShared';

const GA4_FUNNEL_STEPS = [
  { step: '01', label: 'View Item', note: 'Halaman varian dibuka' },
  { step: '02', label: 'Add to Cart', note: 'SKU atau paket dipilih' },
  { step: '03', label: 'Checkout / WA Click', note: 'Niat pesan tercatat' },
  { step: '04', label: 'Purchase*', note: 'Konfirmasi transaksi aktual' },
] as const;

const MEASUREMENT_LAYERS = [
  {
    icon: BarChart3,
    name: 'GA4 Storefront Events',
    state: 'Terpasang',
    tone: 'ready',
    detail: 'Hook interaksi produk, keranjang, dan WhatsApp Care.',
  },
  {
    icon: Radio,
    name: 'Google Search Console',
    state: 'Menunggu Ekspor',
    tone: 'pending',
    detail: 'Tag verifikasi siap; data klik & impresi belum dilampirkan.',
  },
  {
    icon: CheckCircle2,
    name: 'TikTok Ads Live Sync',
    state: 'Stand-by',
    tone: 'standby',
    detail: 'Kanal iklan berbayar tunggal; tersambung ke Google Sheets.',
  },
] as const;

export const SlideGoogleAdsAnalytics: React.FC<SlideRenderProps> = () => {
  return (
    <div className="sb-ga-canvas" data-interactive="true">
      <header className="sb-ga-head">
        <div>
          <div className="sb-ga-eyebrow">04 · Measurement &amp; Analytics · Google Ads &amp; Analytics Course</div>
          <h2 className="sb-ga-title">
            <span className="maskword">
              <span>Built to Measure Every Click</span>
            </span>
          </h2>
        </div>
        <div className="sb-ga-status">Tanpa Kampanye Google Ads</div>
      </header>

      <div className="sb-ga-grid">
        {/* LEFT — Actual Tracking Stack & Honest Scope */}
        <section className="sb-ga-col" aria-label="Infrastruktur pengukuran SobatBunda">
          <div className="sb-ga-col-kicker">01 · Perangkat Pengukuran Aktif</div>

          <ul className="sb-ga-stack">
            {MEASUREMENT_LAYERS.map((layer, idx) => {
              const Icon = layer.icon;
              return (
                <li
                  key={layer.name}
                  className="sb-ga-layer"
                  style={{ '--ga-delay': `${0.12 + idx * 0.08}s` } as React.CSSProperties}
                >
                  <span className="sb-ga-layer-icon" aria-hidden="true">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="sb-ga-layer-body">
                    <div className="sb-ga-layer-head">
                      <strong>{layer.name}</strong>
                      <span className={`sb-ga-state is-${layer.tone}`}>
                        {layer.tone === 'pending' && <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                        {layer.state}
                      </span>
                    </div>
                    <p>{layer.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="sb-ga-note">
            Fokus mata kuliah diarahkan ke kesiapan analitik web &amp; evaluasi kanal; tim tidak menjalankan kampanye Google Ads.
          </p>
        </section>

        {/* RIGHT — 4-Step GA4 Measurement Path */}
        <section className="sb-ga-col" aria-label="Empat langkah alur pengukuran GA4">
          <div className="sb-ga-col-kicker">02 · Alur Event GA4</div>

          <ol className="sb-ga-funnel">
            {GA4_FUNNEL_STEPS.map((item, idx) => (
              <li
                key={item.step}
                className="sb-ga-step"
                style={{ '--ga-delay': `${0.18 + idx * 0.08}s` } as React.CSSProperties}
              >
                <span className="sb-ga-step-num">{item.step}</span>
                <div className="sb-ga-step-body">
                  <strong>{item.label}</strong>
                  <span>{item.note}</span>
                </div>
                {idx < GA4_FUNNEL_STEPS.length - 1 && (
                  <span className="sb-ga-step-connector" aria-hidden="true">↓</span>
                )}
              </li>
            ))}
          </ol>

          <p className="sb-ga-disclaimer">
            *Tracking terpasang ≠ penjualan · Ekspor GA4 &amp; GSC menunggu lampiran.
          </p>
        </section>
      </div>
    </div>
  );
};
