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
      {/* Scrapbook decorative atmosphere: clouds, hearts, hand-drawn trails */}
      <div className="sb-bs-decor" aria-hidden="true">
        <svg
          className="sb-bs-cloud"
          style={{ top: '10%', left: '4%', width: '128px' }}
          viewBox="0 0 140 72"
          fill="none"
        >
          <path
            d="M28 58h86c12 0 21-8 21-19 0-10-8-18-18-19C113 9 102 2 89 2c-11 0-21 6-26 15-4-2-8-3-13-3-14 0-25 10-27 23C11 38 4 45 4 50c0 5 11 8 24 8Z"
            fill="#BCE4F4"
            fillOpacity="0.55"
          />
        </svg>

        <svg
          className="sb-bs-cloud"
          style={{ top: '16%', right: '5%', width: '148px' }}
          viewBox="0 0 140 72"
          fill="none"
        >
          <path
            d="M28 58h86c12 0 21-8 21-19 0-10-8-18-18-19C113 9 102 2 89 2c-11 0-21 6-26 15-4-2-8-3-13-3-14 0-25 10-27 23C11 38 4 45 4 50c0 5 11 8 24 8Z"
            fill="#FCC4C4"
            fillOpacity="0.45"
          />
        </svg>

        <svg
          className="sb-bs-heart"
          style={{ top: '28%', left: '11%', width: '28px', transform: 'rotate(-14deg)' }}
          viewBox="0 0 32 30"
          fill="none"
        >
          <path
            d="M16 27S3 18.8 3 10.2C3 5.7 6.5 2.5 10.8 2.5c2.5 0 4.3 1.2 5.2 2.8.9-1.6 2.7-2.8 5.2-2.8 4.3 0 7.8 3.2 7.8 7.7C29 18.8 16 27 16 27Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.6"
          />
        </svg>

        <svg
          className="sb-bs-heart"
          style={{ bottom: '24%', right: '10%', width: '24px', transform: 'rotate(16deg)' }}
          viewBox="0 0 32 30"
          fill="none"
        >
          <path
            d="M16 27S3 18.8 3 10.2C3 5.7 6.5 2.5 10.8 2.5c2.5 0 4.3 1.2 5.2 2.8.9-1.6 2.7-2.8 5.2-2.8 4.3 0 7.8 3.2 7.8 7.7C29 18.8 16 27 16 27Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="1.6"
          />
        </svg>

        <svg
          className="sb-bs-doodle-trail"
          style={{ top: '42%', left: '2%', width: '160px' }}
          viewBox="0 0 180 60"
          fill="none"
        >
          <path
            d="M4 46C34 10 82 54 126 22C146 8 162 12 174 20"
            stroke="#052C65"
            strokeWidth="2"
            strokeDasharray="5 7"
            strokeLinecap="round"
          />
        </svg>

        <svg
          className="sb-bs-doodle-trail"
          style={{ bottom: '28%', right: '3%', width: '150px' }}
          viewBox="0 0 180 60"
          fill="none"
        >
          <path
            d="M6 18C38 52 94 6 138 38C152 48 166 44 176 34"
            stroke="#6B1F2B"
            strokeWidth="2"
            strokeDasharray="5 7"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Header */}
      <header className="sb-bs-head">
        <div>
          <p className="sb-bs-kicker">Brand Story</p>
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
