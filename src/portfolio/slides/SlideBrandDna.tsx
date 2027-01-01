import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { SlideRenderProps } from './EditorialShared';
import { OFFICIAL_SOBATBUNDA_LOGO_SRC } from './SlideWhySobatBunda';
import { useSyncedState } from '../SlideSyncContext';
import './brandStory.css';

interface AnatomyItem {
  id: 'ibu' | 'bayi' | 'pelukan' | 'hati' | 'wordmark';
  order: number;
  title: string;
  desc: string;
  side: 'left' | 'right' | 'bottom';
  /** Exact normalized coordinate inside the 1536x1024 transparent PNG */
  anchor: { x: number; y: number };
}

const LOGO_ANATOMY_ITEMS: AnatomyItem[] = [
  {
    id: 'ibu',
    order: 1,
    title: 'Siluet Ibu',
    desc: 'Pendamping tumbuh kembang anak.',
    side: 'left',
    anchor: { x: 0.415, y: 0.295 },
  },
  {
    id: 'bayi',
    order: 2,
    title: 'Siluet Bayi',
    desc: 'Fokus utama SobatBunda.',
    side: 'right',
    anchor: { x: 0.598, y: 0.435 },
  },
  {
    id: 'pelukan',
    order: 3,
    title: 'Pelukan Ibu',
    desc: 'Perlindungan dan rasa aman.',
    side: 'left',
    anchor: { x: 0.412, y: 0.515 },
  },
  {
    id: 'hati',
    order: 4,
    title: 'Simbol Hati',
    desc: 'Kasih sayang dan kepedulian.',
    side: 'right',
    anchor: { x: 0.613, y: 0.318 },
  },
  {
    id: 'wordmark',
    order: 5,
    title: 'Wordmark Membulat',
    desc: 'Ramah dan mudah didekati.',
    side: 'bottom',
    anchor: { x: 0.5, y: 0.72 },
  },
];

interface SwatchSpec {
  name: string;
  hex: string;
  role: string;
  ink: string;
  border?: string;
}

const PRIMARY_SWATCHES: SwatchSpec[] = [
  {
    name: 'Baby Blue',
    hex: '#BCE4F4',
    role: 'Ketenangan dan kepercayaan.',
    ink: '#052C65',
  },
  {
    name: 'Soft Pink',
    hex: '#FCC4C4',
    role: 'Kehangatan dan kasih sayang.',
    ink: '#6B1F2B',
  },
];

const SUPPORTING_SWATCHES: SwatchSpec[] = [
  {
    name: 'Cream',
    hex: '#FFF7E8',
    role: 'Natural dan nyaman.',
    ink: '#4A2525',
    border: 'rgba(107, 31, 43, 0.16)',
  },
  {
    name: 'Burgundy',
    hex: '#6B1F2B',
    role: 'Karakter brand yang kuat.',
    ink: '#FFFDF8',
  },
  {
    name: 'Navy',
    hex: '#052C65',
    role: 'Profesional dan mudah dibaca.',
    ink: '#FFFDF8',
  },
];

interface PointerLine {
  id: AnatomyItem['id'];
  d: string;
  endX: number;
  endY: number;
}

/**
 * Computes the exact drawn image rectangle inside an `object-fit: contain` <img>
 * element so SVG annotation pointers remain pinpoint-accurate at 16:9, 16:10,
 * laptop, and fullscreen resolutions.
 */
function getContainedImageRect(img: HTMLImageElement): {
  left: number;
  top: number;
  width: number;
  height: number;
} | null {
  const rect = img.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return null;

  const natW = img.naturalWidth || 1536;
  const natH = img.naturalHeight || 1024;
  const natRatio = natW / natH;
  const boxRatio = rect.width / rect.height;

  if (natRatio > boxRatio) {
    const drawW = rect.width;
    const drawH = rect.width / natRatio;
    return {
      left: rect.left,
      top: rect.top + (rect.height - drawH) / 2,
      width: drawW,
      height: drawH,
    };
  }
  const drawH = rect.height;
  const drawW = rect.height * natRatio;
  return {
    left: rect.left + (rect.width - drawW) / 2,
    top: rect.top,
    width: drawW,
    height: drawH,
  };
}

export const SlideBrandDna: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const [ready, setReady] = useState<boolean>(false);
  const [activeOrder, setActiveOrder] = useSyncedState<number>('activeOrder', 0); // 0 = overview (all legible), 1..5 = focused
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [pointerLines, setPointerLines] = useState<PointerLine[]>([]);
  const [bottomDot, setBottomDot] = useState<{ x: number; y: number } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const btnRefs = useRef<Partial<Record<AnatomyItem['id'], HTMLButtonElement | null>>>({});
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isActive) {
      setReady(false);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setReady(true);
      setActiveOrder(0);
      return;
    }
    setReady(false);
    setActiveOrder(0);
    const id = window.setTimeout(() => setReady(true), 60);
    return () => window.clearTimeout(id);
  }, [isActive, visitEpoch]);

  const measurePointers = useCallback(() => {
    const stageEl = stageRef.current;
    const imgEl = imgRef.current;
    if (!stageEl || !imgEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    const drawRect = getContainedImageRect(imgEl);
    if (stageRect.width < 120 || stageRect.height < 120 || !drawRect) return;

    const lines: PointerLine[] = [];
    for (const item of LOGO_ANATOMY_ITEMS) {
      if (item.side === 'bottom') {
        setBottomDot({
          x: drawRect.left - stageRect.left + drawRect.width * item.anchor.x,
          y: drawRect.top - stageRect.top + drawRect.height * item.anchor.y,
        });
        continue;
      }
      const btnEl = btnRefs.current[item.id];
      if (!btnEl) continue;
      const btnRect = btnEl.getBoundingClientRect();

      const startX =
        item.side === 'left'
          ? btnRect.right - stageRect.left + 8
          : btnRect.left - stageRect.left - 8;
      const startY = btnRect.top - stageRect.top + btnRect.height * 0.45;

      const endX = drawRect.left - stageRect.left + drawRect.width * item.anchor.x;
      const endY = drawRect.top - stageRect.top + drawRect.height * item.anchor.y;
      const midX = startX + (endX - startX) * 0.5;

      lines.push({
        id: item.id,
        d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${midX.toFixed(1)} ${startY.toFixed(1)}, ${midX.toFixed(1)} ${endY.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`,
        endX,
        endY,
      });
    }
    setPointerLines(lines);
  }, []);

  useLayoutEffect(() => {
    measurePointers();
  }, [measurePointers, isActive, ready, activeOrder]);

  useEffect(() => {
    if (typeof window === 'undefined' || !stageRef.current) return;
    const observer = new ResizeObserver(() => measurePointers());
    observer.observe(stageRef.current);
    window.addEventListener('resize', measurePointers);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measurePointers);
    };
  }, [measurePointers]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleNext = () => {
    setActiveOrder((prev) => (prev >= LOGO_ANATOMY_ITEMS.length ? 0 : prev + 1));
  };

  const handlePrev = () => {
    setActiveOrder((prev) => (prev <= 0 ? LOGO_ANATOMY_ITEMS.length : prev - 1));
  };

  const handleCopyHex = (hex: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    setCopiedHex(hex);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedHex(null), 1400);
  };

  const leftItems = LOGO_ANATOMY_ITEMS.filter((i) => i.side === 'left');
  const rightItems = LOGO_ANATOMY_ITEMS.filter((i) => i.side === 'right');
  const bottomItem = LOGO_ANATOMY_ITEMS.find((i) => i.side === 'bottom')!;

  const activeId =
    activeOrder > 0
      ? LOGO_ANATOMY_ITEMS.find((i) => i.order === activeOrder)?.id ?? null
      : null;

  const renderAnnotation = (item: AnatomyItem) => {
    const isActiveItem = activeId === item.id;
    const isInactiveItem = activeId !== null && !isActiveItem;
    return (
      <button
        key={item.id}
        ref={(el) => {
          btnRefs.current[item.id] = el;
        }}
        type="button"
        data-interactive="true"
        className={[
          'sb-dna-anno-btn',
          isActiveItem ? 'is-active' : '',
          isInactiveItem ? 'is-inactive' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={(e) => {
          e.stopPropagation();
          setActiveOrder((prev) => (prev === item.order ? 0 : item.order));
        }}
        aria-pressed={isActiveItem}
      >
        <span className="sb-dna-anno-title">{item.title}</span>
        <span className="sb-dna-anno-desc">{item.desc}</span>
      </button>
    );
  };

  return (
    <div className={`sb-brand-dna relative w-full h-full ${ready ? 'is-ready' : ''}`}>
      {/* Subtle scrapbook atmosphere */}
      <div className="sb-bs-decor" aria-hidden="true">
        <svg
          className="sb-bs-cloud"
          style={{ top: '5%', right: '16%', width: '112px' }}
          viewBox="0 0 140 72"
          fill="none"
        >
          <path
            d="M28 58h86c12 0 21-8 21-19 0-10-8-18-18-19C113 9 102 2 89 2c-11 0-21 6-26 15-4-2-8-3-13-3-14 0-25 10-27 23C11 38 4 45 4 50c0 5 11 8 24 8Z"
            fill="#BCE4F4"
            fillOpacity="0.38"
          />
        </svg>
        <svg
          className="sb-bs-heart"
          style={{ bottom: '11%', left: '3%', width: '22px', transform: 'rotate(-10deg)' }}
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
      </div>

      {/* Minimal editorial header (redundant upper-right subtitle removed) */}
      <header className="sb-bs-head">
        <div>
          <p className="sb-bs-kicker">Brand Guidelines</p>
          <h2 className="sb-bs-title">Our Brand DNA.</h2>
        </div>
      </header>

      {/* Open editorial brand guideline spread */}
      <div className="sb-dna-spread">
        {/* Left Zone: Enlarged Unframed Official Logo & Balanced Anatomy */}
        <section className="sb-dna-logo-zone" aria-label="Logo resmi dan anatomi logo">
          <div className="sb-dna-zone-top">
            <h3 className="sb-dna-section-heading">Logo Anatomy</h3>

            <div className="sb-dna-controls" data-interactive="true">
              <button
                type="button"
                className="sb-dna-ctrl-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label="Elemen sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sb-dna-ctrl-btn is-primary"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
              >
                {activeOrder === 0 ? (
                  <>
                    <span>Sorot Elemen</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                ) : activeOrder < LOGO_ANATOMY_ITEMS.length ? (
                  <>
                    <span>Berikutnya ({activeOrder}/5)</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Semua</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div ref={stageRef} className="sb-dna-anatomy-stage">
            {/* Refined SVG pointer lines & delicate endpoint markers */}
            <svg className="sb-dna-pointer-svg" aria-hidden="true">
              {pointerLines.map((line) => {
                const isActiveLine = activeId === line.id;
                const isDimmed = activeId !== null && !isActiveLine;
                return (
                  <g key={line.id}>
                    <path
                      d={line.d}
                      className={[
                        'sb-dna-pointer-path',
                        isActiveLine ? 'is-active' : '',
                        isDimmed ? 'is-dimmed' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    />
                    <circle
                      cx={line.endX}
                      cy={line.endY}
                      r={7}
                      fill="#6B1F2B"
                      className={`sb-dna-anchor-halo ${isActiveLine ? 'is-active' : ''}`}
                    />
                    <circle
                      cx={line.endX}
                      cy={line.endY}
                      r={isActiveLine ? 4 : 3}
                      fill={isActiveLine ? '#6B1F2B' : '#FFFDF8'}
                      stroke="#6B1F2B"
                      strokeWidth={isActiveLine ? 1.8 : 1.4}
                      className={`sb-dna-anchor-dot ${isActiveLine ? 'is-active' : ''}`}
                    />
                  </g>
                );
              })}

              {bottomDot && (
                <g>
                  <circle
                    cx={bottomDot.x}
                    cy={bottomDot.y}
                    r={7}
                    fill="#6B1F2B"
                    className={`sb-dna-anchor-halo ${activeId === 'wordmark' ? 'is-active' : ''}`}
                  />
                  <circle
                    cx={bottomDot.x}
                    cy={bottomDot.y}
                    r={activeId === 'wordmark' ? 4 : 3}
                    fill={activeId === 'wordmark' ? '#6B1F2B' : '#FFFDF8'}
                    stroke="#6B1F2B"
                    strokeWidth={activeId === 'wordmark' ? 1.8 : 1.4}
                    className={`sb-dna-anchor-dot ${activeId === 'wordmark' ? 'is-active' : ''}`}
                  />
                </g>
              )}
            </svg>

            {/* Left annotations: Siluet Ibu & Pelukan Ibu */}
            <div className="sb-dna-anno-col is-left">
              {leftItems.map(renderAnnotation)}
            </div>

            {/* Unframed transparent official logo floating directly on cream canvas */}
            <div className="sb-dna-logo-open">
              <img
                ref={imgRef}
                src={OFFICIAL_SOBATBUNDA_LOGO_SRC}
                alt="Logo resmi ibu dan bayi SobatBunda"
                className="sb-dna-logo-img"
                referrerPolicy="no-referrer"
                onLoad={measurePointers}
              />
            </div>

            {/* Right annotations: Simbol Hati & Siluet Bayi */}
            <div className="sb-dna-anno-col is-right">
              {rightItems.slice().reverse().map(renderAnnotation)}
            </div>
          </div>

          {/* Bottom bar: Centered wordmark label + compact secondary digital icon */}
          <div className="sb-dna-logo-bottom">
            <div className="sb-dna-bottom-spacer" aria-hidden="true" />

            <div className="sb-dna-bottom-anno">{renderAnnotation(bottomItem)}</div>

            <div className="sb-dna-secondary-stamp" aria-label="Ikon digital sekunder">
              <img
                src="/images/brand/favicon.svg"
                alt="Ikon wajah tersenyum SobatBunda"
                referrerPolicy="no-referrer"
              />
              <div className="sb-dna-secondary-stamp-text">
                <strong>Ikon Digital</strong>
                <span>Favicon website</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right Zone: Open Color Palette + Typography Specimens */}
        <div className="sb-dna-right-col">
          <section className="sb-dna-section" aria-label="Color Palette">
            <h3 className="sb-dna-section-heading">Color Palette</h3>

            <div>
              <p className="sb-dna-tier-label">Primary Colors</p>
              <div className="sb-dna-primary-swatches">
                {PRIMARY_SWATCHES.map((sw, idx) => (
                  <button
                    key={sw.hex}
                    type="button"
                    data-interactive="true"
                    className="sb-dna-swatch-open"
                    style={{ transitionDelay: `${120 + idx * 80}ms` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyHex(sw.hex);
                    }}
                    title={`Salin kode warna ${sw.hex}`}
                  >
                    <div
                      className="sb-dna-swatch-fill"
                      style={{ backgroundColor: sw.hex, color: sw.ink }}
                    >
                      <span className="sb-dna-swatch-hex">
                        {copiedHex === sw.hex ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Check className="w-3 h-3" aria-hidden="true" /> Disalin
                          </span>
                        ) : (
                          sw.hex
                        )}
                      </span>
                    </div>
                    <div className="sb-dna-swatch-copy">
                      <p className="sb-dna-swatch-name">{sw.name}</p>
                      <p className="sb-dna-swatch-role">{sw.role}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="sb-dna-tier-label">Supporting Colors</p>
              <div className="sb-dna-supporting-swatches">
                {SUPPORTING_SWATCHES.map((sw, idx) => (
                  <button
                    key={sw.hex}
                    type="button"
                    data-interactive="true"
                    className="sb-dna-swatch-open"
                    style={{ transitionDelay: `${260 + idx * 70}ms` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyHex(sw.hex);
                    }}
                    title={`Salin kode warna ${sw.hex}`}
                  >
                    <div
                      className="sb-dna-swatch-fill"
                      style={{
                        backgroundColor: sw.hex,
                        color: sw.ink,
                        border: sw.border ? `1px solid ${sw.border}` : undefined,
                      }}
                    >
                      <span className="sb-dna-swatch-hex">
                        {copiedHex === sw.hex ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Check className="w-3 h-3" aria-hidden="true" /> Disalin
                          </span>
                        ) : (
                          sw.hex
                        )}
                      </span>
                    </div>
                    <div className="sb-dna-swatch-copy">
                      <p className="sb-dna-swatch-name">{sw.name}</p>
                      <p className="sb-dna-swatch-role">{sw.role}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="sb-dna-section sb-dna-type-section" aria-label="Typography">
            <h3 className="sb-dna-section-heading">Typography</h3>

            <div className="sb-dna-type-rows">
              <div className="sb-dna-type-row" style={{ transitionDelay: '400ms' }}>
                <div className="sb-dna-type-aa is-fredoka" aria-hidden="true">
                  Aa
                </div>
                <div className="sb-dna-type-details">
                  <p className="sb-dna-type-phrase is-fredoka">
                    “Teman Tumbuh Si Kecil.”
                  </p>
                  <p className="sb-dna-type-meta">
                    <strong>Fredoka</strong> — Display &amp; judul. Membulat, playful, dan bersahabat.
                  </p>
                </div>
              </div>

              <div className="sb-dna-type-row" style={{ transitionDelay: '520ms' }}>
                <div className="sb-dna-type-aa is-jakarta" aria-hidden="true">
                  Aa
                </div>
                <div className="sb-dna-type-details">
                  <p className="sb-dna-type-phrase is-jakarta">
                    “MPASI praktis untuk keseharian bunda.”
                  </p>
                  <p className="sb-dna-type-meta">
                    <strong>Plus Jakarta Sans</strong> — Teks isi &amp; antarmuka. Modern, bersih, dan mudah dibaca.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
