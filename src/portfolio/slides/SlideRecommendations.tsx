import React from 'react';
import type { SlideRenderProps } from './EditorialShared';

const RECOMMENDATIONS = [
  {
    area: 'Storefront & Product',
    action: 'Selaraskan label usia kemasan (8M+ vs 9M+) di seluruh kartu SKU.',
  },
  {
    area: 'Content & SEO',
    action: 'Pertahankan artikel edukasi berbasis pertanyaan nyata penonton LIVE.',
  },
  {
    area: 'TikTok LIVE',
    action: 'Siapkan kartu ringkas alergi & beda tekstur di meja host.',
  },
  {
    area: 'TikTok Ads',
    action: 'Mulai uji materi video organik terbaik sebelum menambah anggaran.',
  },
  {
    area: 'Analytics & Tracking',
    action: 'Rutin mengekspor laporan GA4, GSC, dan Seller Center tiap bulan.',
  },
  {
    area: 'Customer Experience',
    action: 'Perjelas jalur bantuan alergi dan rekomendasi varian via WhatsApp.',
  },
] as const;

export const SlideRecommendations: React.FC<SlideRenderProps> = () => {
  return (
    <div className="sb-rec-canvas" data-interactive="true">
      <header className="sb-rec-head">
        <div>
          <div className="sb-rec-eyebrow">05 · Future Improvements</div>
          <h2 className="sb-rec-title">
            <span className="maskword">
              <span>Practical Next Steps</span>
            </span>
          </h2>
        </div>
        <div className="sb-rec-sub">Berdasarkan observasi proyek aktual</div>
      </header>

      <div className="sb-rec-list">
        {RECOMMENDATIONS.map((item, idx) => (
          <article
            key={item.area}
            className="sb-rec-row"
            style={{ '--rec-delay': `${0.1 + idx * 0.06}s` } as React.CSSProperties}
          >
            <span className="sb-rec-area">{item.area}</span>
            <p className="sb-rec-action">{item.action}</p>
          </article>
        ))}
      </div>
    </div>
  );
};
