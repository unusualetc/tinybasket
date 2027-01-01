import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { PORTFOLIO_SLIDES } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './finalSlides.css';

interface RecommendationStage {
  id: 'product' | 'ecosystem' | 'operations';
  num: string;
  phase: string;
  title: string;
  linkedBottleneck: string;
  accent: 'cream' | 'pink' | 'navy';
  items: string[];
  outcomeFocus: string;
}

const RECOMMENDATION_STAGES: RecommendationStage[] = [
  {
    id: 'product',
    num: '01',
    phase: 'Tahap 01',
    title: 'Product & Packaging',
    linkedBottleneck: 'Menjawab: 02 · Content & Trust',
    accent: 'cream',
    items: [
      'Uji paket tester tiga varian.',
      'Perjelas informasi usia, komposisi, alergi, dan panduan penyajian.',
      'Tingkatkan konsistensi visual kemasan.',
    ],
    outcomeFocus: 'Fokus: kejelasan informasi & kepercayaan pembelian pertama.',
  },
  {
    id: 'ecosystem',
    num: '02',
    phase: 'Tahap 02',
    title: 'Digital Ecosystem',
    linkedBottleneck: 'Menjawab: 01 · Traffic & Discovery',
    accent: 'pink',
    items: [
      'Perkuat website sebagai pusat edukasi dan katalog produk.',
      'Hubungkan artikel edukasi dengan produk yang relevan.',
      'Optimalkan SEO serta evaluasi performa melalui GSC dan GA4.',
    ],
    outcomeFocus: 'Fokus: visibilitas organik & alur artikel menuju katalog.',
  },
  {
    id: 'operations',
    num: '03',
    phase: 'Tahap 03',
    title: 'Sales & Operations',
    linkedBottleneck: 'Menjawab: 03 · Conversion & Sales',
    accent: 'navy',
    items: [
      'Pertahankan jadwal TikTok LIVE dan evaluasi performanya.',
      'Siapkan panduan produk dan FAQ untuk host.',
      'Perjelas ketersediaan stok, fulfillment, serta margin paket bundling.',
      'Gunakan hasil TikTok Ads dan Seller Center untuk menentukan prioritas optimasi.',
    ],
    outcomeFocus: 'Fokus: kesiapan operasional & efisiensi konversi toko.',
  },
];

export const SlideRecommendations: React.FC<SlideRenderProps> = ({
  onGoToSlide,
}) => {
  const [focusedId, setFocusedId] = useSyncedState<RecommendationStage['id'] | null>('focusedStageId', null);

  return (
    <div className="sb-wn-slide" data-interactive="true">
      <header className="sb-fs-head">
        <div>
          <p className="sb-fs-kicker">Strategic Roadmap · Untuk Pemilik MOMACY</p>
          <h2 className="sb-fs-title">What&apos;s Next for MOMACY?</h2>
          <p className="sb-fs-sub">
            Tiga rekomendasi tindak lanjut yang terhubung langsung dengan hasil audit Slide 27.
          </p>
        </div>
      </header>

      {/* Visual three-node roadmap spine */}
      <div className="sb-wn-track" aria-hidden="true">
        {RECOMMENDATION_STAGES.map((stage) => {
          const isActive = focusedId === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              tabIndex={-1}
              className={`sb-wn-node ${isActive ? 'is-active' : ''}`}
              onClick={() => setFocusedId((prev) => (prev === stage.id ? null : stage.id))}
            >
              <span className="sb-wn-node-num">{stage.num}</span>
              <span>{stage.title}</span>
            </button>
          );
        })}
      </div>

      {/* Three balanced roadmap stages */}
      <div className="sb-wn-columns">
        {RECOMMENDATION_STAGES.map((stage) => {
          const isFocused = focusedId === stage.id;
          const isDimmed = focusedId !== null && !isFocused;
          return (
            <div
              key={stage.id}
              role="button"
              tabIndex={0}
              className={[
                'sb-wn-stage',
                stage.accent === 'pink' ? 'is-accent-pink' : '',
                stage.accent === 'navy' ? 'is-accent-navy' : '',
                isFocused ? 'is-focused' : '',
                isDimmed ? 'is-dimmed' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={isFocused}
              onClick={() => setFocusedId((prev) => (prev === stage.id ? null : stage.id))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFocusedId((prev) => (prev === stage.id ? null : stage.id));
                }
              }}
            >
              <div className="sb-wn-stage-top">
                <span className="sb-wn-stage-link">{stage.linkedBottleneck}</span>
                <h3>{stage.title}</h3>
              </div>

              <ul className="sb-wn-list">
                {stage.items.map((item) => (
                  <li key={item}>
                    <span className="sb-wn-bullet" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="sb-wn-stage-foot">{stage.outcomeFocus}</div>
            </div>
          );
        })}
      </div>

      <footer className="sb-wn-footer">
        <span>
          Indikator evaluasi terukur tercantum di speaker notes tanpa menjanjikan target angka tertentu.
        </span>
        <button
          type="button"
          className="sb-bn-next-link"
          style={{ color: '#052c65' }}
          onClick={() => {
            const evalIdx = PORTFOLIO_SLIDES.findIndex((s) => s.id === 'slide-18-eval');
            if (evalIdx >= 0) onGoToSlide(evalIdx);
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Audit Slide 27</span>
        </button>
      </footer>
    </div>
  );
};
