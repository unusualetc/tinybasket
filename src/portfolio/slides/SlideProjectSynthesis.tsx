import React from 'react';
import type { SlideRenderProps } from './EditorialShared';

const PILLARS = [
  {
    subject: 'E-Commerce',
    sks: '3 SKS',
    outcome: 'Storefront SobatBunda, katalog 24 SKU Momacy, 6 paket bundling, dan 8 sesi TikTok LIVE.',
    accent: 'pink',
  },
  {
    subject: 'Content Marketing: Blog',
    sks: '3 SKS',
    outcome: 'Rumah blog /artikel dalam 5 kategori, fondasi SEO teknis, dan alur editorial terkurasi.',
    accent: 'blue',
  },
  {
    subject: 'Google Ads & Analytics',
    sks: '3 SKS',
    outcome: 'Pengukuran GA4, integrasi GSC, serta rencana & sinkronisasi TikTok Ads sebagai kanal iklan.',
    accent: 'cream',
  },
] as const;

export const SlideProjectSynthesis: React.FC<SlideRenderProps> = () => {
  return (
    <div className="sb-synth-canvas" data-interactive="true">
      <header className="sb-synth-head">
        <div className="sb-synth-eyebrow">05 · Integrated Project Synthesis</div>
        <h2 className="sb-synth-title">
          <span className="maskword">
            <span>Three Courses. One Storefront.</span>
          </span>
        </h2>
      </header>

      <div className="sb-synth-pillars">
        {PILLARS.map((pillar, idx) => (
          <article
            key={pillar.subject}
            className={`sb-synth-pillar is-${pillar.accent}`}
            style={{ '--syn-delay': `${0.14 + idx * 0.1}s` } as React.CSSProperties}
          >
            <span className="sb-synth-sks">{pillar.sks}</span>
            <h3>{pillar.subject}</h3>
            <p>{pillar.outcome}</p>
          </article>
        ))}
      </div>

      <p className="sb-synth-takeaway">
        Satu ekosistem digital terpadu — dibangun jujur dari produk yang ada, diukur bertahap tanpa klaim semu.
      </p>
    </div>
  );
};
