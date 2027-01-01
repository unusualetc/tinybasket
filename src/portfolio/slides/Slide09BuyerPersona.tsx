import React, { useEffect } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Baby,
  Briefcase,
  CheckCircle2,
  Home,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Utensils,
  X,
} from 'lucide-react';
import { type SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import {
  PERSONA_CUTOUT_CONFIG,
  type PersonaAttributeIcon,
  type PersonaCutoutConfig,
  type PersonaId,
  type PersonaInsightKey,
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

const renderAttributeIcon = (icon: PersonaAttributeIcon) => {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (icon) {
    case 'mapPin':
      return <MapPin className={cls} aria-hidden="true" />;
    case 'baby':
      return <Baby className={cls} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={cls} aria-hidden="true" />;
    case 'home':
      return <Home className={cls} aria-hidden="true" />;
    case 'utensils':
    default:
      return <Utensils className={cls} aria-hidden="true" />;
  }
};

const renderInsightIcon = (key: PersonaInsightKey) => {
  const cls = 'w-4 h-4 shrink-0';
  switch (key) {
    case 'painPoints':
      return <AlertCircle className={cls} aria-hidden="true" />;
    case 'digitalHabits':
      return <Smartphone className={cls} aria-hidden="true" />;
    case 'buyingBarriers':
      return <ShieldAlert className={cls} aria-hidden="true" />;
    case 'buyingTriggers':
    default:
      return <CheckCircle2 className={cls} aria-hidden="true" />;
  }
};

export const Slide09BuyerPersona: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [selectedId, setSelectedId] = useSyncedState<PersonaId | null>('selectedPersonaId', null);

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

    const cutoutVars = {
      '--sc-frame-scale': String(persona.cutoutMetrics.frameScale),
      '--sc-shift-x': `${persona.cutoutMetrics.shiftXPct}%`,
      '--sc-shift-y': `${persona.cutoutMetrics.shiftYPct}%`,
      '--sc-rest-rot': `${persona.cutoutMetrics.restRotateDeg}deg`,
    } as React.CSSProperties;

    return (
      <section
        className={`sb-sc-spread is-${side} is-${persona.accentTheme} ${
          isSelected ? 'is-selected' : ''
        } ${isDimmed ? 'is-dimmed' : ''}`}
        aria-label={`${persona.name}, ${persona.age} tahun — ${persona.roleTitle}`}
      >
        {/* Oversized Editorial Cutout Stage: Torn Paper + Lined Scrap + Full-Body Subject + Doodles */}
        <div className="sb-sc-collage-stage">
          {/* Supporting Torn Paper Backing with upper washi tape */}
          <div className="sb-sc-torn-paper" aria-hidden="true">
            <span className="sb-sc-paper-tape" aria-hidden="true" />
            <TornPaperScrapSvg variant={persona.accentTheme} className="w-full h-full" />
          </div>

          {/* Tall Vertical Lined Notebook Scrap Layer */}
          <div className="sb-sc-lined-scrap" aria-hidden="true" />

          {/* Editorial Corner Paper Tab Label (outside lined-scrap stacking context so never obscured) */}
          <span className={`sb-sc-scrap-caption sb-sc-scrap-tab is-${persona.accentTheme}`} aria-hidden="true">
            {persona.id === 'sari' ? '01 · Praktis' : '02 · Anti-GTM'}
          </span>

          {/* 4 Companion Hand-Drawn SVG Doodles */}
          {doodles.map((d) => (
            <div key={d.kind} className={`sb-sc-doodle-wrap ${d.slotClass}`} aria-hidden="true">
              <ScrapbookDoodle kind={d.kind} />
            </div>
          ))}

          {/* Interactive Transparent WebP Cutout Button (White Silhouette Outline + Overlapping Tape) */}
          <button
            type="button"
            onClick={(e) => togglePersona(e, persona.id)}
            aria-expanded={isSelected}
            aria-label={`${
              isSelected ? 'Tutup catatan' : 'Buka catatan lengkap'
            } ${persona.name}, ${persona.age} tahun (${persona.roleTitle})`}
            className="sb-sc-cutout-btn"
            style={cutoutVars}
          >
            <span className="sb-sc-cutout-frame">
              <span className="sb-sc-cutout-motion">
                <img
                  src={persona.photoSrc}
                  alt={persona.photoAlt}
                  referrerPolicy="no-referrer"
                  className="sb-sc-cutout-img"
                />
              </span>
              <span className="sb-sc-tape sb-sc-tape-hem" aria-hidden="true" />
            </span>
          </button>
        </div>

        {/* Identity, Anchored Handwritten Arrow Connector & Daily Sticky Note */}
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

          <div className="sb-sc-sticky-anchor">
            {/* Dedicated non-rotating connector keeps arrowhead 4–8px above note across all viewports */}
            <div className={`sb-sc-arrow-connector is-${persona.id}`} aria-hidden="true">
              <HandwrittenArrowSvg direction={persona.id} className="sb-sc-arrow-svg" />
            </div>

            <div className="sb-sc-sticky-cluster">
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
        </div>
      </section>
    );
  };

  return (
    <div className="sb-s09-scrapbook sb-s07-editorial" data-interactive="true">
      {/* Non-Destructive SVG Filter: Clean proportional paper-white cutout outline + soft editorial shadow */}
      <svg
        width="0"
        height="0"
        style={{ position: 'absolute', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <defs>
          <filter
            id="sb-persona-cutout-filter"
            x="-22%"
            y="-18%"
            width="144%"
            height="136%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology in="SourceAlpha" operator="dilate" radius="4.5" result="DILATED" />
            <feFlood floodColor="#FFFDF8" floodOpacity="1" result="PAPER_WHITE" />
            <feComposite in="PAPER_WHITE" in2="DILATED" operator="in" result="WHITE_OUTLINE" />
            <feDropShadow
              dx="2"
              dy="8"
              stdDeviation="6"
              floodColor="#052C65"
              floodOpacity="0.18"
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
                <span style={{ '--i': 0 } as React.CSSProperties}>Our Buyer</span>
              </span>{' '}
              <span className="maskword">
                <span style={{ '--i': 1 } as React.CSSProperties}>
                  <span className="sb-sc-title-accent">Personas.</span>
                </span>
              </span>
            </h2>
          </div>

          <div className="sb-sc-head-meta">
            <p className="sb-sc-hypothesis-note">
              <strong>Hipotesis Strategis</strong> · Persona &amp; foto AI fiktif, bukan data survei lapangan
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
            aria-label={`Snapshot persona ${selectedPersona.name}`}
            className={`sb-sc-folded-sheet sb-sc-snapshot pf-no-print is-${selectedPersona.accentTheme} is-side-${
              selectedPersona.id === 'sari' ? 'right' : 'left'
            }`}
            data-interactive="true"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="sb-sc-sheet-tape" aria-hidden="true" />

            <header className="sb-sc-snap-head">
              <div className="sb-sc-snap-identity">
                <h3 className="sb-sc-snap-name">
                  {selectedPersona.name}, <span>{selectedPersona.age}</span>
                </h3>
                <p className="sb-sc-snap-archetype">{selectedPersona.roleTitle}</p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(null);
                }}
                aria-label="Tutup snapshot persona"
                className="sb-sc-snap-close"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <ul className="sb-sc-snap-attrs" aria-label="Atribut profil">
              {selectedPersona.snapshot.attributes.map((attr) => (
                <li key={attr.label} className="sb-sc-snap-attr">
                  {renderAttributeIcon(attr.icon)}
                  <span>{attr.label}</span>
                </li>
              ))}
            </ul>

            <div className="sb-sc-snap-grid">
              {selectedPersona.snapshot.insights.map((card, idx) => (
                <section
                  key={card.key}
                  className={`sb-sc-snap-card is-${card.key}`}
                  style={{ '--card-i': idx } as React.CSSProperties}
                >
                  <div className="sb-sc-snap-card-head">
                    {renderInsightIcon(card.key)}
                    <h4>{card.title}</h4>
                  </div>
                  <ul>
                    {card.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <footer className="sb-sc-snap-product portfolio-tabular">
              <div className="sb-sc-snap-product-main">
                <span className="sb-sc-snap-product-icon" aria-hidden="true">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <div className="sb-sc-snap-product-copy">
                  <span className="sb-sc-snap-product-label">Rekomendasi Produk</span>
                  <strong className="sb-sc-snap-product-name">
                    {selectedPersona.recommendedOffer}
                  </strong>
                </div>
              </div>
              <div className="sb-sc-snap-product-price">
                <span>{selectedPersona.recommendedPrice}</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
              </div>
            </footer>

            <p className="sb-sc-snap-disclaimer">
              Hipotesis strategis · Representasi &amp; foto AI fiktif, bukan data survei pelanggan.
            </p>
          </article>
        </>
      )}
    </div>
  );
};
