import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import momacyDailyMockupImg from '../../assets/images/momacy_daily_mockup_1798374165065.jpg';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './finalSlides.css';

type ViewMode = 'compare' | 'before' | 'after';

const AUDIT_ITEMS = [
  {
    area: 'Brand Recall',
    note: 'Mempermudah pengenalan dan pengingatan merek.',
  },
  {
    area: 'Visual Consistency',
    note: 'Menyelaraskan identitas visual dan informasi produk.',
  },
  {
    area: 'Product Differentiation',
    note: 'Memperjelas varian dan ukuran kemasan.',
  },
] as const;

/**
 * Distinct conceptual vector logo for MOMACY DAILY maintaining recognizable
 * continuity with the authentic MOMACY rounded turquoise wordmark and heart motif.
 */
const MomacyDailyConceptLogo: React.FC = () => (
  <svg
    width="216"
    height="54"
    viewBox="0 0 216 54"
    fill="none"
    role="img"
    aria-label="Logo konseptual MOMACY DAILY"
  >
    {/* Friendly heart-smile emblem echoing the original MOMACY heart motif */}
    <path
      d="M21 15.5c-2.6-4.1-9-3.9-10.7 1.1-1.6 4.7 3.4 10 10.7 14.9 7.3-4.9 12.3-10.2 10.7-14.9-1.7-5-8.1-5.2-10.7-1.1Z"
      fill="#F198A6"
    />
    <path
      d="M17.2 19.6c1.5 1.8 6.1 1.8 7.6 0"
      stroke="#FFFDF8"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Refined wordmark in Fredoka display */}
    <text
      x="40"
      y="29"
      fill="#268FA1"
      fontFamily="Fredoka, 'Arial Rounded MT Bold', sans-serif"
      fontSize="27"
      fontWeight="700"
      letterSpacing="-0.02em"
    >
      MOMACY
    </text>
    {/* Clean DAILY extension */}
    <rect x="41" y="34.5" width="22" height="2" rx="1" fill="#F198A6" />
    <text
      x="68"
      y="40.5"
      fill="#052C65"
      fontFamily="'Plus Jakarta Sans', sans-serif"
      fontSize="11.5"
      fontWeight="800"
      letterSpacing="0.28em"
    >
      DAILY
    </text>
  </svg>
);

export const SlideMomacyReimagined: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const [mode, setMode] = useSyncedState<ViewMode>('viewMode', 'compare');
  const [revealed, setRevealed] = useSyncedState<boolean>('revealed', false);
  const timerRef = useRef<number | null>(null);

  const playReveal = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setMode('compare');
    if (reduced) {
      setRevealed(true);
      return;
    }
    setRevealed(false);
    timerRef.current = window.setTimeout(() => {
      setRevealed(true);
      timerRef.current = null;
    }, 340);
  }, []);

  useEffect(() => {
    if (isActive) {
      playReveal();
    } else {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setRevealed(false);
    }
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [isActive, visitEpoch, playReveal]);

  return (
    <div className="sb-mr-slide" data-interactive="true">
      <header className="sb-fs-head">
        <div>
          <p className="sb-fs-kicker">Brand Concept Proposal · Conceptual</p>
          <h2 className="sb-fs-title">MOMACY, Reimagined.</h2>
          <p className="sb-fs-sub">Usulan pengembangan identitas merek MOMACY.</p>
        </div>

        <div className="sb-mr-head-controls">
          <div className="sb-fs-seg" role="tablist" aria-label="Mode perbandingan merek">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'before'}
              className={mode === 'before' ? 'is-on' : ''}
              onClick={() => {
                setMode('before');
                setRevealed(true);
              }}
            >
              Saat Ini
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'compare'}
              className={mode === 'compare' ? 'is-on' : ''}
              onClick={() => {
                setMode('compare');
                setRevealed(true);
              }}
            >
              Bandingkan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'after'}
              className={mode === 'after' ? 'is-on' : ''}
              onClick={() => {
                setMode('after');
                setRevealed(true);
              }}
            >
              MOMACY DAILY
            </button>
          </div>

          <button
            type="button"
            className="sb-fs-replay-btn"
            onClick={playReveal}
            aria-label="Ulangi animasi reveal"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reveal</span>
          </button>
        </div>
      </header>

      <div className="sb-mr-stage" data-mode={mode}>
        {/* LEFT — Authentic Existing MOMACY Brand & Visual Audit */}
        <section
          className={`sb-mr-panel is-before ${mode === 'after' ? 'is-dimmed' : ''}`}
          aria-label="Identitas MOMACY saat ini dan audit visual"
        >
          <div className="sb-mr-panel-meta">
            <span className="sb-mr-panel-label">Saat Ini · Aset Autentik</span>
            <span className="sb-mr-panel-note">Sebelum pengembangan</span>
          </div>

          <div className="sb-mr-logo-row">
            <div className="sb-mr-existing-logo-wrap">
              <img
                src="/images/portfolio/momacy-authentic-logo.png"
                alt="Logo asli MOMACY MPASI Lauk Praktis"
                referrerPolicy="no-referrer"
              />
            </div>
            <span className="sb-mr-panel-note" style={{ textAlign: 'right' }}>
              Logo &amp; kemasan resmi<br />yang dipasarkan saat ini
            </span>
          </div>

          <div className="sb-mr-photo-frame">
            <img
              src="/images/portfolio/momacy-existing-jars.jpg"
              alt="Kemasan aktual jar Kremesan MOMACY varian Teri Nasi, Ikan Kembung, dan Ikan Lele"
              referrerPolicy="no-referrer"
            />
            <span className="sb-mr-photo-caption">Aset kemasan aktual MOMACY</span>
          </div>

          <div className="sb-mr-audit-block">
            <p className="sb-mr-audit-title">
              Audit Visual Awal (Hipotesis — perlu riset konsumen)
            </p>
            <ul className="sb-mr-audit-list">
              {AUDIT_ITEMS.map((item) => (
                <li key={item.area}>
                  <strong>{item.area}</strong>
                  <span>{item.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Center Animated Transition Bridge */}
        <div className="sb-mr-divider" aria-hidden="true">
          <span className="sb-mr-divider-line" />
          <button
            type="button"
            className="sb-mr-arrow-badge"
            tabIndex={-1}
            onClick={() => setMode((m) => (m === 'after' ? 'compare' : 'after'))}
            title="Fokus ke usulan MOMACY DAILY"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="sb-mr-divider-line" />
        </div>

        {/* RIGHT — Proposed Conceptual MOMACY DAILY Identity */}
        <section
          className={[
            'sb-mr-panel is-after',
            revealed ? 'is-reveal-shown' : 'is-reveal-hidden',
            mode === 'before' ? 'is-dimmed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-label="Usulan identitas konseptual MOMACY DAILY"
        >
          <div className="sb-mr-panel-meta">
            <span className="sb-mr-panel-label">Usulan Konseptual · Rebranding</span>
            <span className="sb-mr-panel-note">Bukan kemasan resmi</span>
          </div>

          <div className="sb-mr-logo-row">
            <div className="sb-mr-daily-logo">
              <MomacyDailyConceptLogo />
            </div>
            <p className="sb-mr-tagline-inline">“Praktis, Penuh Rasa.”</p>
          </div>

          <div className="sb-mr-photo-frame is-mockup">
            <img
              src={momacyDailyMockupImg}
              alt="Mockup kemasan konseptual MOMACY DAILY Kremesan Ikan Kembung 8M+"
              referrerPolicy="no-referrer"
            />
            <span className="sb-mr-photo-caption">Mockup konseptual · MOMACY DAILY</span>
          </div>

          <dl className="sb-mr-identity-grid">
            <div className="sb-mr-id-item">
              <dt>Alasan Penamaan</dt>
              <dd>
                Mempertahankan nama MOMACY sekaligus menekankan relevansi produk dalam rutinitas MPASI sehari-hari.
              </dd>
            </div>
            <div className="sb-mr-id-item">
              <dt>Positioning</dt>
              <dd>
                Pilihan lauk tabur praktis untuk membantu bunda menyiapkan variasi menu MPASI sehari-hari.
              </dd>
            </div>
            <div className="sb-mr-id-item is-wide">
              <dt>Tone of Voice</dt>
              <dd className="is-tone">
                Hangat · Empatik · Informatif · Tidak Menggurui
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <p className="sb-mr-disclaimer">
        “Usulan konseptual Tim UNUSUAL — belum menjadi identitas resmi MOMACY dan memerlukan validasi PDKI.”
      </p>
    </div>
  );
};
