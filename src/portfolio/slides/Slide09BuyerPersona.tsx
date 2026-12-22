import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { type SlideRenderProps } from './EditorialShared';
import {
  PERSONA_CUTOUT_CONFIG,
  type PersonaCutoutConfig,
  type PersonaId,
} from './personaCutoutConfig';
import {
  HandwrittenArrowSvg,
  ScrapbookDoodle,
  TornPaperScrapSvg,
  TwinkleStarSvg,
  type ScrapbookDoodleKind,
} from './ScrapbookDoodles';

const SARI_DOODLES: { kind: ScrapbookDoodleKind; slotClass: string }[] = [
  { kind: 'briefcase', slotClass: 'slot-sari-1' },
  { kind: 'clock', slotClass: 'slot-sari-2' },
  { kind: 'smartphone-blue', slotClass: 'slot-sari-3' },
  { kind: 'bento', slotClass: 'slot-sari-4' },
];

const ZAHRA_DOODLES: { kind: ScrapbookDoodleKind; slotClass: string }[] = [
  { kind: 'bowl', slotClass: 'slot-zahra-1' },
  { kind: 'spoon', slotClass: 'slot-zahra-2' },
  { kind: 'toy', slotClass: 'slot-zahra-3' },
  { kind: 'smartphone-pink', slotClass: 'slot-zahra-4' },
];

export const Slide09BuyerPersona: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [selectedId, setSelectedId] = useState<PersonaId | null>(null);

  // Close folded paper note cleanly whenever leaving Slide 09
  useEffect(() => {
    if (!isActive) {
      setSelectedId(null);
    }
  }, [isActive]);

  // Capture-phase Escape listener so Escape closes open persona note before deck shortcuts
  useEffect(() => {
    if (!selectedId) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        setSelectedId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [selectedId]);

  const togglePersona = (e: React.MouseEvent, id: PersonaId) => {
    e.stopPropagation();
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const selectedPersona: PersonaCutoutConfig | null = selectedId
    ? PERSONA_CUTOUT_CONFIG[selectedId]
    : null;

  const renderSpread = (
    persona: PersonaCutoutConfig,
    doodles: { kind: ScrapbookDoodleKind; slotClass: string }[],
    side: 'left' | 'right'
  ) => {
    const isSelected = selectedId === persona.id;
    const isDimmed = selectedId !== null && !isSelected;

    return (
      <section
        className={`sb-sc-spread is-${side} is-${persona.accentTheme} ${
          isSelected ? 'is-selected' : ''
        } ${isDimmed ? 'is-dimmed' : ''}`}
        aria-label={`${persona.name}, ${persona.age} tahun — ${persona.roleTitle}`}
      >
        {/* Photo & Torn Paper Cutout Stage */}
        <div className="sb-sc-collage-stage">
          {/* Irregular Torn Paper Backing */}
          <div className="sb-sc-torn-paper" aria-hidden="true">
            <TornPaperScrapSvg variant={persona.accentTheme} className="w-full h-full" />
          </div>

          {/* Faint Journal Grid Scrap Layer */}
          <div className="sb-sc-lined-scrap" aria-hidden="true">
            <span className="sb-sc-scrap-caption">
              {persona.id === 'sari' ? '01 · Praktis' : '02 · Anti-GTM'}
            </span>
          </div>

          {/* 4 Companion Hand-Drawn SVG Doodles */}
          {doodles.map((d) => (
            <div key={d.kind} className={`sb-sc-doodle-wrap ${d.slotClass}`} aria-hidden="true">
              <ScrapbookDoodle kind={d.kind} />
            </div>
          ))}

          {/* Interactive Transparent PNG Cutout Button (White Silhouette Outline + Tape + Ambient Motion) */}
          <button
            type="button"
            onClick={(e) => togglePersona(e, persona.id)}
            aria-expanded={isSelected}
            aria-label={`${
              isSelected ? 'Tutup catatan' : 'Buka catatan lengkap'
            } ${persona.name}, ${persona.age} tahun (${persona.roleTitle})`}
            className="sb-sc-cutout-btn"
          >
            <span className="sb-sc-tape sb-sc-tape-top" aria-hidden="true" />
            <span className="sb-sc-tape sb-sc-tape-side" aria-hidden="true" />
            <span className="sb-sc-cutout-frame">
              <img
                src={persona.photoSrc}
                alt={persona.photoAlt}
                referrerPolicy="no-referrer"
                className="sb-sc-cutout-img"
              />
            </span>
            <span className="sb-sc-cutout-cue">
              {isSelected ? 'Tutup catatan ×' : 'Klik foto untuk catatan ↗'}
            </span>
          </button>
        </div>

        {/* Handwritten Arrow + Stationary Identity + Tilted Sticky Note */}
        <div className="sb-sc-notes-zone">
          <div className="sb-sc-identity">
            <div className="sb-sc-identity-top">
              <h3 className="sb-sc-name">
                {persona.name}, <span>{persona.age} th</span>
              </h3>
              <span className="sb-sc-role">{persona.roleTitle}</span>
            </div>
            <blockquote className="sb-sc-quote">{persona.quote}</blockquote>
          </div>

          <div className="sb-sc-sticky-cluster">
            <div className="sb-sc-arrow-wrap" aria-hidden="true">
              <HandwrittenArrowSvg direction={persona.id} className="w-full h-full" />
            </div>

            <button
              type="button"
              onClick={(e) => togglePersona(e, persona.id)}
              className={`sb-sc-sticky is-${persona.accentTheme}`}
              aria-label={`Lihat catatan lengkap ${persona.name}`}
            >
              <span className="sb-sc-sticky-tape" aria-hidden="true" />
              <span className="sb-sc-sticky-head">{persona.stickyTitle}</span>
              <ul className="sb-sc-sticky-list">
                {persona.stickyPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <span className="sb-sc-sticky-sku portfolio-tabular">
                <strong>{persona.recommendedOffer}</strong>
                <span>{persona.recommendedPrice}</span>
              </span>
            </button>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="sb-s09-scrapbook" data-interactive="true">
      {/* Non-Destructive SVG Filter: Automatically Outlines ANY Transparent PNG Human Silhouette in Crisp Paper White + Cutout Shadow */}
      <svg
        width="0"
        height="0"
        style={{ position: 'absolute', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <defs>
          <filter
            id="sb-persona-cutout-filter"
            x="-18%"
            y="-18%"
            width="136%"
            height="136%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="DILATED" />
            <feFlood floodColor="#FFFDF8" floodOpacity="1" result="PAPER_WHITE" />
            <feComposite in="PAPER_WHITE" in2="DILATED" operator="in" result="WHITE_OUTLINE" />
            <feDropShadow
              dx="2"
              dy="6"
              stdDeviation="4.5"
              floodColor="#052C65"
              floodOpacity="0.22"
              in="WHITE_OUTLINE"
              result="OUTLINE_WITH_SHADOW"
            />
            <feMerge>
              <feMergeNode in="OUTLINE_WITH_SHADOW" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Subtle Warm Journal Grid & Paper Vignette */}
      <div className="sb-sc-journal-bg" aria-hidden="true" />

      {/* Occasional Subtle Twinkle Star Accents */}
      <TwinkleStarSvg color="#052C65" className="sb-sc-star star-1" />
      <TwinkleStarSvg color="#6B1F2B" className="sb-sc-star star-2" />
      <TwinkleStarSvg color="#052C65" className="sb-sc-star star-3" />
      <TwinkleStarSvg color="#6B1F2B" className="sb-sc-star star-4" />

      <div className="sb-sc-canvas">
        {/* Scrapbook Header */}
        <header className="sb-sc-head">
          <div>
            <div className="kicker sb-sc-eyebrow">MEET OUR AUDIENCE</div>
            <h2 className="sb-sc-title">
              <span className="maskword">
                <span style={{ '--i': 0 } as React.CSSProperties}>Two Mothers,</span>
              </span>{' '}
              <span className="maskword">
                <span style={{ '--i': 1 } as React.CSSProperties}>
                  <span className="sb-sc-title-accent">Two Daily Rhythms</span>
                </span>
              </span>
            </h2>
          </div>

          <div className="sb-sc-head-meta">
            <p className="sb-sc-hypothesis-note">
              <strong>Hipotesis Representatif:</strong> Konstruksi strategi komunikasi pemasaran (bukan responden survei lapangan terverifikasi). Kebutuhan nutrisi merujuk pedoman IDAI/WHO.
            </p>
          </div>
        </header>

        {/* Asymmetric Dual Scrapbook Spreads */}
        <div className="sb-sc-spreads">
          {renderSpread(PERSONA_CUTOUT_CONFIG.sari, SARI_DOODLES, 'left')}
          {renderSpread(PERSONA_CUTOUT_CONFIG.zahra, ZAHRA_DOODLES, 'right')}
        </div>
      </div>

      {/* Interactive Folded Paper Note Overlay when Sari or Zahra is clicked */}
      {selectedPersona && (
        <>
          <div
            className="sb-sc-paper-backdrop pf-no-print"
            data-interactive="true"
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId(null);
            }}
          />
          <article
            role="dialog"
            aria-modal="true"
            aria-label={`Catatan lengkap persona ${selectedPersona.name}`}
            className={`sb-sc-folded-sheet pf-no-print is-${selectedPersona.accentTheme} is-side-${
              selectedPersona.id === 'sari' ? 'right' : 'left'
            }`}
            data-interactive="true"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="sb-sc-sheet-tape" aria-hidden="true" />
            <div className="sb-sc-sheet-crease" aria-hidden="true" />

            <header className="sb-sc-sheet-head">
              <div>
                <div className="sb-sc-sheet-kicker">{selectedPersona.segmentLabel}</div>
                <h3 className="sb-sc-sheet-title">
                  {selectedPersona.name}, {selectedPersona.age} Tahun ·{' '}
                  <span>{selectedPersona.roleTitle}</span>
                </h3>
                <p className="sb-sc-sheet-demo">{selectedPersona.details.demographics}</p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(null);
                }}
                aria-label="Tutup catatan persona"
                className="sb-sc-sheet-close"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="sb-sc-sheet-grid pf-scroll-subtle">
              <div className="sb-sc-sheet-block">
                <h4>Pain Points Utama</h4>
                <ul>
                  {selectedPersona.details.painPoints.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="sb-sc-sheet-block">
                <h4>Perilaku Digital</h4>
                <ul>
                  {selectedPersona.details.digitalBehavior.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="sb-sc-sheet-block">
                <h4>Objections / Keraguan</h4>
                <ul>
                  {selectedPersona.details.objections.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="sb-sc-sheet-block">
                <h4>Buying Triggers</h4>
                <ul>
                  {selectedPersona.details.buyingTriggers.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <footer className="sb-sc-sheet-foot portfolio-tabular">
              <div className="sb-sc-sheet-offer">
                <span className="sb-sc-sheet-offer-label">Rekomendasi Pintu Masuk SKU</span>
                <strong className="sb-sc-sheet-offer-name">
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{selectedPersona.recommendedOffer}</span>
                </strong>
              </div>
              <div className="sb-sc-sheet-price-wrap">
                <strong className="sb-sc-sheet-price">{selectedPersona.recommendedPrice}</strong>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(null);
                  }}
                  className="sb-sc-sheet-done"
                >
                  Tutup (Esc)
                </button>
              </div>
            </footer>
          </article>
        </>
      )}
    </div>
  );
};
