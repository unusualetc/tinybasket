import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  FileText,
  Megaphone,
  MessageCircleHeart,
  Radio,
  Store,
} from 'lucide-react';
import type { SlideRenderProps } from './EditorialShared';

interface RoadmapItem {
  area: string;
  action: string;
  icon: 'store' | 'analytics' | 'content' | 'live' | 'cx' | 'ads';
}

interface RoadmapStage {
  id: 'first' | 'next' | 'then';
  step: string;
  phase: string;
  title: string;
  tone: 'cream' | 'pink' | 'navy';
  items: RoadmapItem[];
}

const ROADMAP_STAGES: RoadmapStage[] = [
  {
    id: 'first',
    step: '01',
    phase: 'First',
    title: 'Perbaiki & validasi fondasi',
    tone: 'cream',
    items: [
      {
        area: 'Storefront & Product',
        action: 'Selaraskan label usia kemasan (8M+ vs 9M+) di seluruh kartu SKU.',
        icon: 'store',
      },
      {
        area: 'Evaluasi Data Kanal',
        action: 'Rutin mengekspor laporan Seller Center, Live Center, dan TikTok Ads saat kampanye berjalan.',
        icon: 'analytics',
      },
    ],
  },
  {
    id: 'next',
    step: '02',
    phase: 'Next',
    title: 'Perkuat konten & operasional',
    tone: 'pink',
    items: [
      {
        area: 'Content & SEO',
        action: 'Pertahankan artikel edukasi berbasis pertanyaan nyata penonton LIVE.',
        icon: 'content',
      },
      {
        area: 'TikTok LIVE',
        action: 'Siapkan kartu ringkas alergi & beda tekstur di meja host.',
        icon: 'live',
      },
      {
        area: 'Customer Experience',
        action: 'Perjelas jalur bantuan alergi dan rekomendasi varian via WhatsApp.',
        icon: 'cx',
      },
    ],
  },
  {
    id: 'then',
    step: '03',
    phase: 'Then',
    title: 'Ukur performa & optimalkan kampanye',
    tone: 'navy',
    items: [
      {
        area: 'TikTok Ads',
        action: 'Uji materi video organik terbaik sebelum menambah anggaran berbayar.',
        icon: 'ads',
      },
    ],
  },
];

const RecIcon: React.FC<{ icon: RoadmapItem['icon'] }> = ({ icon }) => {
  switch (icon) {
    case 'store':
      return <Store className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />;
    case 'analytics':
      return <BarChart3 className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />;
    case 'content':
      return <FileText className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />;
    case 'live':
      return <Radio className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />;
    case 'cx':
      return <MessageCircleHeart className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />;
    case 'ads':
    default:
      return <Megaphone className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />;
  }
};

export const SlideRecommendations: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [focusedStage, setFocusedStage] = useState<RoadmapStage['id'] | null>(null);

  useEffect(() => {
    if (!isActive) setFocusedStage(null);
  }, [isActive]);

  return (
    <div className="sb-rec-canvas sb-rec-roadmap" data-interactive="true">
      <header className="sb-rec-head">
        <div>
          <div className="sb-rec-eyebrow">05 · Future Improvements</div>
          <h2 className="sb-rec-title">
            <span className="maskword">
              <span>Practical Next Steps</span>
            </span>
          </h2>
        </div>
        <div className="sb-rec-sub">Usulan urutan kerja berdasarkan ketergantungan</div>
      </header>

      <div className="sb-rec-path-strip" aria-hidden="true">
        <div className="sb-rec-path-node is-first">
          <span className="sb-rec-dot" />
          <strong>First · Fondasi</strong>
        </div>
        <span className="sb-rec-path-line">
          <span className="sb-rec-path-fill is-1" />
        </span>
        <div className="sb-rec-path-node is-next">
          <span className="sb-rec-dot" />
          <strong>Next · Operasional</strong>
        </div>
        <span className="sb-rec-path-line">
          <span className="sb-rec-path-fill is-2" />
        </span>
        <div className="sb-rec-path-node is-then">
          <span className="sb-rec-dot" />
          <strong>Then · Optimasi</strong>
        </div>
      </div>

      <div className="sb-rec-stages">
        {ROADMAP_STAGES.map((stage, sIdx) => {
          const isFocused = focusedStage === stage.id;
          const isDimmed = focusedStage !== null && !isFocused;
          return (
            <React.Fragment key={stage.id}>
              <section
                className={`sb-rec-stage is-${stage.tone} ${isFocused ? 'is-focused' : ''} ${
                  isDimmed ? 'is-dimmed' : ''
                }`}
                style={{ '--rec-i': sIdx } as React.CSSProperties}
                onMouseEnter={() => setFocusedStage(stage.id)}
                onMouseLeave={() => setFocusedStage((prev) => (prev === stage.id ? null : prev))}
                aria-label={`${stage.phase}: ${stage.title}`}
              >
                <div className="sb-rec-stage-head">
                  <span className="sb-rec-stage-step portfolio-tabular">{stage.step}</span>
                  <div>
                    <span className="sb-rec-stage-phase">{stage.phase}</span>
                    <h3>{stage.title}</h3>
                  </div>
                </div>

                <ul className="sb-rec-stage-items">
                  {stage.items.map((item) => (
                    <li key={item.area} className="sb-rec-stage-item">
                      <span className="sb-rec-item-icon">
                        <RecIcon icon={item.icon} />
                      </span>
                      <div>
                        <span className="sb-rec-area">{item.area}</span>
                        <p className="sb-rec-action">{item.action}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {sIdx < ROADMAP_STAGES.length - 1 && (
                <div className="sb-rec-connector" aria-hidden="true">
                  <ArrowRight className="w-5 h-5" strokeWidth={2.2} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <p className="sb-rec-disclaimer">
        Catatan: ini merupakan <strong>usulan roadmap prioritas</strong> tanpa tenggat tetap atau penugasan pemilik fiktif — bukan rencana yang telah disetujui.
      </p>
    </div>
  );
};
