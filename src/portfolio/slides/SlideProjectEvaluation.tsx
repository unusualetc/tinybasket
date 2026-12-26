import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Layers,
  Lightbulb,
  Radio,
} from 'lucide-react';
import type { SlideRenderProps } from './EditorialShared';

interface EvaluationStep {
  id: 'built' | 'executed' | 'challenge' | 'learned' | 'improve';
  stepNo: string;
  tag: string;
  prompt: string;
  headline: string;
  detail: string;
  evidenceNote: string;
  kind: 'achievement' | 'reflection' | 'gap';
  tone: 'blue' | 'pink' | 'cream';
  icon: 'layers' | 'radio' | 'alert' | 'bulb' | 'compass';
}

const EVALUATION_STEPS: EvaluationStep[] = [
  {
    id: 'built',
    stepNo: '01',
    tag: 'Built',
    prompt: 'What we built',
    headline: 'Storefront, 24 SKU & Blog CMS',
    detail: 'Website e-commerce aktif, katalog Momacy terstruktur, dan alur editorial terkurasi.',
    evidenceNote: 'Terverifikasi: 12 varian / 24 SKU (Kremesan Rp56rb/Rp72rb, Abon Rp62rb/Rp110rb di TikTok Shop), 6 paket web, dan /artikel.',
    kind: 'achievement',
    tone: 'blue',
    icon: 'layers',
  },
  {
    id: 'executed',
    stepNo: '02',
    tag: 'Executed',
    prompt: 'What we executed',
    headline: '8 Sesi TikTok LIVE',
    detail: 'Siaran langsung 27 Sep–25 Nov 2026 dengan rekap tim 30.828 likes.',
    evidenceNote: 'Engagement saja — distribusi per sesi & ekspor Live Center belum dilampirkan.',
    kind: 'achievement',
    tone: 'pink',
    icon: 'radio',
  },
  {
    id: 'challenge',
    stepNo: '03',
    tag: 'Challenge',
    prompt: 'What challenged us',
    headline: 'Alergi, Usia & Pagar MAP',
    detail: 'Audiens butuh jawaban tekstur cepat di tengah batas harga dan beda label 8M+ vs 9M+.',
    evidenceNote: 'Kendala lapangan: beda label usia, kepatuhan MAP, serta pembaruan harga supplier Abon yang masih tertunda.',
    kind: 'reflection',
    tone: 'cream',
    icon: 'alert',
  },
  {
    id: 'learned',
    stepNo: '04',
    tag: 'Learned',
    prompt: 'What we learned',
    headline: 'Edukasi Membangun Kepercayaan',
    detail: 'Menjelaskan usia, komposisi, serta beda abon vs kremesan lebih efektif daripada hard-selling.',
    evidenceNote: 'Catatan: angka 69% akun terdaftar laki-laki tetap perlu verifikasi profil audiens.',
    kind: 'reflection',
    tone: 'blue',
    icon: 'bulb',
  },
  {
    id: 'improve',
    stepNo: '05',
    tag: 'Improve',
    prompt: 'What comes next',
    headline: 'Bukti Data & Konversi',
    detail: 'Ekspor resmi Live Center, Seller Center, dan laporan TikTok Ads masih perlu dilengkapi.',
    evidenceNote: 'Kesenjangan bukti terbuka: tidak ada klaim GMV, ROAS, atau kampanye Google Ads berjalan.',
    kind: 'gap',
    tone: 'pink',
    icon: 'compass',
  },
];

const EvalIcon: React.FC<{ icon: EvaluationStep['icon'] }> = ({ icon }) => {
  switch (icon) {
    case 'layers':
      return <Layers className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />;
    case 'radio':
      return <Radio className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />;
    case 'bulb':
      return <Lightbulb className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />;
    case 'compass':
    default:
      return <Compass className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />;
  }
};

export const SlideProjectEvaluation: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [activeId, setActiveId] = useState<EvaluationStep['id'] | null>(null);

  useEffect(() => {
    if (!isActive) setActiveId(null);
  }, [isActive]);

  const focusedStep = activeId ? EVALUATION_STEPS.find((s) => s.id === activeId) : null;

  return (
    <div className="sb-eval-canvas sb-eval-journey" data-interactive="true">
      <header className="sb-eval-head">
        <div>
          <div className="sb-eval-eyebrow">05 · Project Evaluation</div>
          <h2 className="sb-eval-title">
            <span className="maskword">
              <span>What We Built. What We Learned.</span>
            </span>
          </h2>
        </div>
        <div className="sb-eval-sub">Refleksi jujur Tim UNUSUAL · Capaian &amp; batas bukti</div>
      </header>

      <div className="sb-eval-track-wrap" role="region" aria-label="Rangkaian refleksi proyek lima tahap">
        <div className="sb-eval-rail" aria-hidden="true">
          <svg viewBox="0 0 1000 44" preserveAspectRatio="none" className="sb-eval-rail-svg">
            <path
              d="M 40 22 C 180 6, 320 38, 500 22 C 680 6, 820 38, 960 22"
              fill="none"
              stroke="rgba(107, 31, 43, 0.22)"
              strokeWidth="2.5"
              strokeDasharray="6 7"
            />
            <path
              d="M 40 22 C 180 6, 320 38, 500 22 C 680 6, 820 38, 960 22"
              fill="none"
              stroke="#6B1F2B"
              strokeWidth="2.8"
              strokeLinecap="round"
              pathLength={100}
              className="sb-eval-rail-progress"
            />
          </svg>
        </div>

        <ol className="sb-eval-sequence">
          {EVALUATION_STEPS.map((item, idx) => {
            const isSelected = activeId === item.id;
            const isDimmed = activeId !== null && !isSelected;
            return (
              <li
                key={item.id}
                className={`sb-eval-node is-${item.tone} is-kind-${item.kind} ${
                  isSelected ? 'is-focused' : ''
                } ${isDimmed ? 'is-dimmed' : ''}`}
                style={{ '--ev-i': idx } as React.CSSProperties}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveId((prev) => (prev === item.id ? null : item.id));
                  }}
                  onMouseEnter={() => setActiveId(item.id)}
                  onMouseLeave={() => setActiveId((prev) => (prev === item.id ? null : prev))}
                  onFocus={() => setActiveId(item.id)}
                  onBlur={() => setActiveId((prev) => (prev === item.id ? null : prev))}
                  aria-pressed={isSelected}
                  className="sb-eval-node-btn"
                >
                  <div className="sb-eval-node-top">
                    <span className={`sb-eval-icon-ring is-kind-${item.kind}`}>
                      <EvalIcon icon={item.icon} />
                    </span>
                    <span className="sb-eval-tag">{item.tag}</span>
                    <span className="sb-eval-num portfolio-tabular">{item.stepNo}</span>
                  </div>

                  <div className="sb-eval-node-copy">
                    <span className="sb-eval-prompt">{item.prompt}</span>
                    <h3>{item.headline}</h3>
                    <p>{item.detail}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <footer className="sb-eval-note-bar" aria-live="polite">
        <span className="sb-eval-note-label">
          {focusedStep ? `${focusedStep.tag} · Catatan Bukti` : 'Integritas Bukti'}
        </span>
        <p>
          {focusedStep
            ? focusedStep.evidenceNote
            : 'Capaian dibangun dan dieksekusi nyata; kesenjangan ekspor Live Center, Seller Center, dan laporan TikTok Ads tetap ditandai terbuka.'}
        </p>
      </footer>
    </div>
  );
};
