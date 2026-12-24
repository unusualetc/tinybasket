import React from 'react';
import type { SlideRenderProps } from './EditorialShared';

const EVALUATION_ITEMS = [
  {
    tag: 'Built',
    headline: 'Storefront, 24 SKU & Blog CMS',
    detail: 'Website e-commerce aktif, katalog terstruktur, dan alur editorial otomatis.',
    tone: 'blue',
  },
  {
    tag: 'Executed',
    headline: '8 Sesi TikTok LIVE',
    detail: 'Praktikum siaran langsung spontan dengan rekap tim 30.828 likes.',
    tone: 'pink',
  },
  {
    tag: 'Challenge',
    headline: 'Pertanyaan Alergi & Harga MAP',
    detail: 'Audiens menuntut jawaban tekstur cepat di tengah batas harga produsen.',
    tone: 'cream',
  },
  {
    tag: 'Learned',
    headline: 'Edukasi Membangun Kepercayaan',
    detail: 'Menyederhanakan usia, komposisi, dan beda abon vs kremesan lebih efektif.',
    tone: 'blue',
  },
  {
    tag: 'Improve',
    headline: 'Bukti Data & Konversi',
    detail: 'Ekspor resmi Live Center, Seller Center, GA4, dan GSC belum terlampir.',
    tone: 'pink',
  },
] as const;

export const SlideProjectEvaluation: React.FC<SlideRenderProps> = () => {
  return (
    <div className="sb-eval-canvas" data-interactive="true">
      <header className="sb-eval-head">
        <div>
          <div className="sb-eval-eyebrow">05 · Project Evaluation</div>
          <h2 className="sb-eval-title">
            <span className="maskword">
              <span>What We Built. What We Learned.</span>
            </span>
          </h2>
        </div>
        <div className="sb-eval-sub">Refleksi nyata Tim UNUSUAL</div>
      </header>

      <ol className="sb-eval-grid">
        {EVALUATION_ITEMS.map((item, idx) => (
          <li
            key={item.tag}
            className={`sb-eval-item is-${item.tone}`}
            style={{ '--ev-delay': `${0.1 + idx * 0.07}s` } as React.CSSProperties}
          >
            <span className="sb-eval-tag">{item.tag}</span>
            <h3>{item.headline}</h3>
            <p>{item.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
};
