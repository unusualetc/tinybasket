import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { SlideRenderProps } from './EditorialShared';
import './brandStory.css';

export const OFFICIAL_SOBATBUNDA_LOGO_SRC =
  '/assets/aistudio/Logo_SobatBunda__Pelukan_Ibu_dan_Bayi_Pastel__1__2a20d68e.png';

type FormationPhase =
  | 'init'
  | 'enter'
  | 'merge'
  | 'locked'
  | 'logo'
  | 'statement'
  | 'pillars';

const NAMING_CONSIDERATIONS = [
  { number: '01', text: 'Mudah diingat.' },
  { number: '02', text: 'Dekat dengan target pasar.' },
  { number: '03', text: 'Membangun kedekatan emosional.' },
];

export const SlideWhySobatBunda: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const [phase, setPhase] = useState<FormationPhase>('init');
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const runSequence = useCallback(() => {
    clearTimers();
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('pillars');
      return;
    }

    setPhase('init');
    const schedule = (delayMs: number, nextPhase: FormationPhase) => {
      const id = window.setTimeout(() => setPhase(nextPhase), delayMs);
      timersRef.current.push(id);
    };

    schedule(80, 'enter');
    schedule(1350, 'merge');
    schedule(2150, 'locked');
    schedule(2750, 'logo');
    schedule(3420, 'statement');
    schedule(4020, 'pillars');
  }, [clearTimers]);

  useEffect(() => {
    if (isActive) {
      runSequence();
    } else {
      clearTimers();
      setPhase('init');
    }
    return clearTimers;
  }, [isActive, visitEpoch, runSequence, clearTimers]);

  const isMergedStage =
    phase === 'locked' ||
    phase === 'logo' ||
    phase === 'statement' ||
    phase === 'pillars';

  return (
    <div className="sb-why-brand relative w-full h-full">
      {/* The Embrace (Opsi A): asymmetric organic Baby Blue & Soft Pink curves cradling the Cream center */}
      <div className="sb-why-embrace-bg" aria-hidden="true">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="sb-why-embrace-svg"
          fill="none"
        >
          {/* Left organic Baby Blue embrace curving gently inward */}
          <path
            d="M0 0 H298 C252 108 164 166 156 294 C148 424 274 494 252 634 C232 762 126 838 0 900 Z"
            fill="#BCE4F4"
          />
          {/* Right organic Soft Pink embrace curving asymmetrically inward */}
          <path
            d="M1440 0 H1172 C1214 134 1318 192 1306 336 C1294 480 1168 552 1206 706 C1232 812 1326 862 1440 900 Z"
            fill="#FCC4C4"
          />
        </svg>
      </div>

      {/* Header */}
      <header className="sb-bs-head">
        <div>
          <h2 className="sb-bs-title">Why SobatBunda?</h2>
        </div>

        <button
          type="button"
          className="sb-bs-action-btn"
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            runSequence();
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ulangi Animasi</span>
        </button>
      </header>

      {/* Main animated formation stage — zero phase labels, clean vertical balance */}
      <div className="sb-why-stage" data-phase={phase}>
        <div className="sb-why-arena">
          {/* Dual converging name cards */}
          <div className="sb-why-pair" aria-hidden={isMergedStage}>
            <div className="sb-why-word-card sb-why-word-sobat">
              <p className="sb-why-word-term">Sobat</p>
              <p className="sb-why-word-desc">
                Teman yang dekat dan bisa diandalkan.
              </p>
            </div>

            <span className="sb-why-plus" aria-hidden="true">
              +
            </span>

            <div className="sb-why-word-card sb-why-word-bunda">
              <p className="sb-why-word-term">Bunda</p>
              <p className="sb-why-word-desc">
                Sosok yang mendampingi tumbuh kembang si kecil.
              </p>
            </div>
          </div>

          {/* Merged identity & full unclipped official logo reveal */}
          <div className="sb-why-merged" aria-live="polite">
            <div className="sb-why-echo-row">
              <div className="sb-why-echo">
                <span
                  className="sb-why-echo-swatch"
                  style={{ backgroundColor: '#BCE4F4' }}
                  aria-hidden="true"
                />
                <span>
                  <strong>Sobat</strong> — Teman yang dekat dan bisa diandalkan.
                </span>
              </div>
              <div className="sb-why-echo">
                <span
                  className="sb-why-echo-swatch"
                  style={{ backgroundColor: '#FCC4C4' }}
                  aria-hidden="true"
                />
                <span>
                  <strong>Bunda</strong> — Sosok yang mendampingi tumbuh kembang si kecil.
                </span>
              </div>
            </div>

            <div className="sb-why-morph-box">
              <div className="sb-why-wordmark-wrap" aria-hidden={phase !== 'locked'}>
                <h3 className="sb-why-wordmark">
                  <span className="w-sobat">Sobat</span>
                  <span className="w-bunda">Bunda</span>
                </h3>
                <svg
                  className="sb-why-brush"
                  viewBox="0 0 420 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 11C95 3 160 14 210 9"
                    stroke="#BCE4F4"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M210 9C265 4 335 15 414 7"
                    stroke="#FCC4C4"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="sb-why-logo-frame">
                <img
                  src={OFFICIAL_SOBATBUNDA_LOGO_SRC}
                  alt="Logo resmi ibu dan bayi SobatBunda"
                  className="sb-why-logo-img"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <p className="sb-why-statement">
              Teman bunda dalam menyiapkan MPASI si kecil.
            </p>
          </div>
        </div>

        {/* Three concise naming considerations */}
        <div className="sb-why-pillars" aria-label="Pertimbangan penamaan brand">
          {NAMING_CONSIDERATIONS.map((item) => (
            <div key={item.number} className="sb-why-pillar">
              <span className="sb-why-pillar-num">{item.number}</span>
              <p className="sb-why-pillar-text">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
