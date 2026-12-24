import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import {
  getCatalogComparisonRows,
  type SupplierComparisonItem,
} from '../portfolioData';
import { formatIdr, type SlideRenderProps } from './EditorialShared';
import { ShelfPackagingArt } from './ShelfPackagingArt';
import { ProteinDoodle } from './ProteinDoodle';

const SKU_STRATEGIC_ROLES: Record<string, string> = {
  'abon-ayam': 'Entry SKU 6M+ untuk menarik Bunda pemula pada pembelian pertama.',
  'abon-ikan-lele': 'Entry SKU 6M+ alternatif ikan air tawar guna memperluas adopsi awal.',
  'kremesan-ayam-kampung': 'Entry SKU lini Kremesan dengan titik masuk harga rendah dan rasa familiar.',
  'kremesan-ikan-lele': 'Entry SKU ekonomis untuk menjaga frekuensi repeat order mingguan.',
  'kremesan-ikan-kembung': 'Hero SKU penggerak traffic pencarian edukasi dan paket bundling.',
  'kremesan-hati-ayam': 'Hero SKU penarik trafik keluhan GTM sekaligus jangkar paket bundling.',
  'kremesan-daging-sapi': 'Hero SKU pendorong nilai keranjang (AOV) dan upselling kemasan hemat.',
  'kremesan-otak-sapi': 'Hero SKU margin tinggi untuk upselling varian premium.',
  'kremesan-ikan-gabus': 'Varian spesialis dengan margin kotor tertinggi di katalog Kremesan.',
  'kremesan-bebek': 'Varian rotasi unggas pendukung kombinasi paket bundling.',
  'kremesan-teri-nasi': 'Varian rotasi ikan laut pendukung strategi paket bundling.',
  'kremesan-ikan-tenggiri': 'Varian rotasi pelengkap variasi rasa dalam paket bundling.',
};

function computeGrossMarginPct(sellingPrice: number, supplierPrice: number): string {
  if (sellingPrice <= 0) return '0,0%';
  const pct = ((sellingPrice - supplierPrice) / sellingPrice) * 100;
  return `${pct.toFixed(1).replace('.', ',')}%`;
}

function getShortDisplayName(item: SupplierComparisonItem): string {
  if (item.category === 'abon') {
    return item.slug === 'abon-ayam' ? 'Abon Ayam' : 'Abon Lele';
  }
  return item.variantLabel;
}

export const Slide08FloatingShelf: React.FC<SlideRenderProps> = ({ isActive }) => {
  const catalogRows = useMemo(() => getCatalogComparisonRows(), []);

  const topShelfRows = useMemo(() => catalogRows.slice(0, 6), [catalogRows]);
  const bottomShelfRows = useMemo(() => catalogRows.slice(6, 12), [catalogRows]);

  const [spotlightSlug, setSpotlightSlug] = useState<string | null>(null);
  const [isSpotlightClosing, setIsSpotlightClosing] = useState<boolean>(false);
  const [galleryIdx, setGalleryIdx] = useState<number>(0);
  const [activePkgSlug, setActivePkgSlug] = useState<string | null>(null);
  const [closingPkgSlug, setClosingPkgSlug] = useState<string | null>(null);

  const closePkgTimerRef = useRef<number | null>(null);
  const closeSpotlightTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const clearPkgTimer = useCallback(() => {
    if (closePkgTimerRef.current !== null) {
      window.clearTimeout(closePkgTimerRef.current);
      closePkgTimerRef.current = null;
    }
  }, []);

  const clearSpotlightTimer = useCallback(() => {
    if (closeSpotlightTimerRef.current !== null) {
      window.clearTimeout(closeSpotlightTimerRef.current);
      closeSpotlightTimerRef.current = null;
    }
  }, []);

  const closeSpotlight = useCallback(() => {
    if (!spotlightSlug || isSpotlightClosing) return;
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      clearSpotlightTimer();
      setSpotlightSlug(null);
      setIsSpotlightClosing(false);
      return;
    }
    setIsSpotlightClosing(true);
    clearSpotlightTimer();
    closeSpotlightTimerRef.current = window.setTimeout(() => {
      setSpotlightSlug(null);
      setIsSpotlightClosing(false);
      closeSpotlightTimerRef.current = null;
    }, 240);
  }, [spotlightSlug, isSpotlightClosing, clearSpotlightTimer]);

  const activatePackaging = useCallback(
    (slug: string) => {
      clearPkgTimer();
      setActivePkgSlug((prevOpen) => {
        if (prevOpen && prevOpen !== slug) {
          setClosingPkgSlug(prevOpen);
          closePkgTimerRef.current = window.setTimeout(() => {
            setClosingPkgSlug(null);
            closePkgTimerRef.current = null;
          }, 420);
        } else {
          setClosingPkgSlug((prevClosing) => (prevClosing === slug ? null : prevClosing));
        }
        return slug;
      });
    },
    [clearPkgTimer]
  );

  const closePackaging = useCallback(
    (slug: string) => {
      setActivePkgSlug((prevOpen) => {
        if (prevOpen !== slug) return prevOpen;
        clearPkgTimer();
        setClosingPkgSlug(slug);
        closePkgTimerRef.current = window.setTimeout(() => {
          setClosingPkgSlug(null);
          closePkgTimerRef.current = null;
        }, 420);
        return null;
      });
    },
    [clearPkgTimer]
  );

  const isTouchInteraction = useCallback(() => {
    if (lastPointerTypeRef.current === 'touch') return true;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    }
    return false;
  }, []);

  useEffect(() => {
    return () => {
      clearPkgTimer();
      clearSpotlightTimer();
    };
  }, [clearPkgTimer, clearSpotlightTimer]);

  // Reset overlays & packaging animations cleanly whenever leaving the slide
  useEffect(() => {
    if (!isActive) {
      clearPkgTimer();
      clearSpotlightTimer();
      setSpotlightSlug(null);
      setIsSpotlightClosing(false);
      setActivePkgSlug(null);
      setClosingPkgSlug(null);
    }
  }, [isActive, clearPkgTimer, clearSpotlightTimer]);

  const spotlightItem = useMemo(
    () => catalogRows.find((r) => r.slug === spotlightSlug) || null,
    [catalogRows, spotlightSlug]
  );

  const spotlightIndex = useMemo(
    () => (spotlightSlug ? catalogRows.findIndex((r) => r.slug === spotlightSlug) : -1),
    [catalogRows, spotlightSlug]
  );

  // Reset gallery index when switching spotlight product
  useEffect(() => {
    setGalleryIdx(0);
  }, [spotlightSlug]);

  // Escape closes active Spotlight and Left/Right step variants before Keynote deck handles anything
  useEffect(() => {
    if (!spotlightSlug) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        closeSpotlight();
      } else if (e.key === 'ArrowRight' && catalogRows.length > 0 && spotlightIndex >= 0) {
        e.stopPropagation();
        e.preventDefault();
        clearSpotlightTimer();
        setIsSpotlightClosing(false);
        setSpotlightSlug(catalogRows[(spotlightIndex + 1) % catalogRows.length].slug);
      } else if (e.key === 'ArrowLeft' && catalogRows.length > 0 && spotlightIndex >= 0) {
        e.stopPropagation();
        e.preventDefault();
        clearSpotlightTimer();
        setIsSpotlightClosing(false);
        setSpotlightSlug(
          catalogRows[(spotlightIndex - 1 + catalogRows.length) % catalogRows.length].slug
        );
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [spotlightSlug, spotlightIndex, catalogRows, closeSpotlight, clearSpotlightTimer]);

  const openSpotlight = (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    clearPkgTimer();
    clearSpotlightTimer();
    setActivePkgSlug(null);
    setClosingPkgSlug(null);
    setIsSpotlightClosing(false);
    setSpotlightSlug((prev) => (prev === slug ? null : slug));
  };

  const stepSpotlight = (e: React.MouseEvent, dir: -1 | 1) => {
    e.stopPropagation();
    if (spotlightIndex < 0 || catalogRows.length === 0) return;
    clearSpotlightTimer();
    setIsSpotlightClosing(false);
    const nextIdx = (spotlightIndex + dir + catalogRows.length) % catalogRows.length;
    setSpotlightSlug(catalogRows[nextIdx].slug);
  };

  const renderShelfItem = (item: SupplierComparisonItem, globalIdx: number) => {
    const isSpotlighted = spotlightSlug === item.slug && !isSpotlightClosing;
    const isPkgOpen = activePkgSlug === item.slug && !spotlightSlug;
    const isPkgClosing = closingPkgSlug === item.slug && !isPkgOpen;
    const shortName = getShortDisplayName(item);
    const categoryLabel = item.category === 'abon' ? `Abon · ${item.ageRange}` : `Kremesan · ${item.ageRange}`;

    return (
      <div
        key={item.slug}
        onPointerEnter={(e) => {
          lastPointerTypeRef.current = e.pointerType;
          if (e.pointerType !== 'touch' && !spotlightSlug) {
            activatePackaging(item.slug);
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            closePackaging(item.slug);
          }
        }}
        className={`sb-shelf-item ${isSpotlighted ? 'is-spotlighted' : ''} ${
          isPkgOpen ? 'is-pkg-open' : ''
        } ${isPkgClosing ? 'is-pkg-closing' : ''} ${item.category === 'abon' ? 'is-abon' : ''}`}
        style={{ '--jar-i': globalIdx } as React.CSSProperties}
      >
        {/* Physical Packaging Silhouette + Companion Protein Doodle */}
        <button
          type="button"
          onPointerDown={(e) => {
            lastPointerTypeRef.current = e.pointerType;
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (isTouchInteraction()) {
              if (activePkgSlug === item.slug) {
                closePackaging(item.slug);
              } else {
                activatePackaging(item.slug);
              }
            } else {
              openSpotlight(e, item.slug);
            }
          }}
          aria-expanded={isPkgOpen}
          aria-label={`Kemasan ${item.name} — sentuh untuk animasi buka kemasan atau klik untuk detail produk`}
          className="sb-shelf-jar-btn sb-shelf-jar-stage"
        >
          <ShelfPackagingArt item={item} />
          <span className="sb-shelf-doodle" aria-hidden="true">
            <ProteinDoodle slug={item.slug} />
          </span>
          <span className="sb-shelf-contact-shadow" aria-hidden="true" />
        </button>

        {/* Shelf Ledge Segment Visual Anchor */}
        <span className="sb-shelf-ledge-spacer" aria-hidden="true" />

        {/* Cream Price Tag */}
        <button
          type="button"
          onPointerDown={(e) => {
            lastPointerTypeRef.current = e.pointerType;
          }}
          onClick={(e) => openSpotlight(e, item.slug)}
          aria-pressed={isSpotlighted}
          aria-label={`Lihat detail harga ${item.name}: ${item.smallWeight} ${formatIdr(item.sobatSmallPrice)}, ${item.largeWeight} ${formatIdr(item.sobatLargePrice)}`}
          className="sb-shelf-tag-btn sb-shelf-pricetag"
        >
          <span className="sb-shelf-tag-cat">{categoryLabel}</span>
          <span className="sb-shelf-tag-name">{shortName}</span>
          <span className="sb-shelf-tag-prices portfolio-tabular">
            <span className="sb-shelf-price-row is-small">
              <span className="sb-shelf-size">{item.smallWeight}</span>
              <strong className="sb-shelf-val">{formatIdr(item.sobatSmallPrice)}</strong>
            </span>
            <span className="sb-shelf-price-row is-large">
              <span className="sb-shelf-size">{item.largeWeight}</span>
              <strong className="sb-shelf-val">{formatIdr(item.sobatLargePrice)}</strong>
            </span>
          </span>
        </button>
      </div>
    );
  };

  const strategicRole = spotlightItem
    ? SKU_STRATEGIC_ROLES[spotlightItem.slug] ||
      'Bagian dari katalog resmi Momacy × SobatBunda dengan harga patuh MAP.'
    : null;

  return (
    <div
      className={`sb-shelf-exhibition ${spotlightItem ? 'is-has-spotlight' : ''}`}
      data-interactive="true"
      onClick={() => {
        if (activePkgSlug) closePackaging(activePkgSlug);
      }}
    >
      {/* Subtle architectural gallery lighting */}
      <div className="sb-shelf-ambient" aria-hidden="true" />

      <div className="sb-shelf-stage">
        {/* 1. Minimal Concept-Store Header */}
        <header className="sb-shelf-head">
          <div className="sb-shelf-head-left">
            <div className="kicker sb-shelf-eyebrow">THE SOBATBUNDA COLLECTION</div>
            <h2 className="sb-shelf-title">
              <span className="maskword">
                <span style={{ '--i': 0 } as React.CSSProperties}>Twelve Jars</span>
              </span>{' '}
              <span className="maskword">
                <span style={{ '--i': 1 } as React.CSSProperties}>
                  <span className="sb-shelf-title-accent">for Growing Appetites</span>
                </span>
              </span>
            </h2>
            <p className="sb-shelf-subtitle">12 varian protein hewani kering dalam 24 kemasan praktis</p>
          </div>

          <div className="sb-shelf-head-right">
            <span className="text-xs font-bold tracking-wide text-[#052C65]/75">
              Harga Patuh MAP · Momacy × SobatBunda
            </span>
          </div>
        </header>

        {/* 2. Two Opposing Floating Shelves (6 + 6 = 12 Variants, 24 Prices Simultaneous) */}
        <div className="sb-shelves-stack">
          {/* Shelf 1: Kremesan 01–06 */}
          <section
            className="sb-shelf-row sb-shelf-row-top"
            aria-label="Rak Atas: 6 Varian Kremesan Bayi 80g & 125g"
          >
            <div className="sb-shelf-plank" aria-hidden="true">
              <span className="sb-shelf-plank-top" />
              <span className="sb-shelf-plank-lip">
                <span className="sb-shelf-plank-code">KREMESAN BAYI · 8M+</span>
              </span>
            </div>
            <div className="sb-shelf-items-grid">
              {topShelfRows.map((item, idx) => renderShelfItem(item, idx))}
            </div>
          </section>

          {/* Shelf 2: Kremesan 07–10 + Abon 11–12 */}
          <section
            className="sb-shelf-row sb-shelf-row-bottom"
            aria-label="Rak Bawah: 4 Varian Kremesan Bayi & 2 Varian Abon Bayi"
          >
            <div className="sb-shelf-plank" aria-hidden="true">
              <span className="sb-shelf-plank-top" />
              <span className="sb-shelf-plank-lip">
                <span className="sb-shelf-plank-code">
                  KREMESAN 8M+ &amp; ABON BAYI 6M+
                </span>
              </span>
            </div>
            <div className="sb-shelf-items-grid">
              {bottomShelfRows.map((item, idx) => renderShelfItem(item, idx + 6))}
            </div>
          </section>
        </div>
      </div>

      {/* 3. Integrated In-Slide Product & Pricing Snapshot */}
      {spotlightItem && (
        <div
          role="region"
          aria-label={`Sorotan Produk ${spotlightItem.name}`}
          className={`sb-shelf-dim-backdrop pf-no-print ${isSpotlightClosing ? 'is-closing' : ''}`}
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            closeSpotlight();
          }}
        >
          <div
            className={`sb-shelf-spotlight ${isSpotlightClosing ? 'is-closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Studio Photography Column */}
            <div className="sb-spotlight-media">
              <div className="sb-spotlight-photo-frame">
                <img
                  src={spotlightItem.gallery[galleryIdx] || spotlightItem.image}
                  alt={spotlightItem.name}
                  referrerPolicy="no-referrer"
                />
              </div>

              {spotlightItem.gallery.length > 1 && (
                <div className="sb-spotlight-thumbs" role="group" aria-label="Galeri foto produk">
                  {spotlightItem.gallery.slice(0, 3).map((src, idx) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setGalleryIdx(idx)}
                      aria-pressed={idx === galleryIdx}
                      aria-label={`Foto ${idx + 1} ${spotlightItem.variantLabel}`}
                      className={`sb-spotlight-thumb-btn ${idx === galleryIdx ? 'is-active' : ''}`}
                    >
                      <img src={src} alt="" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Product & Pricing Snapshot Column */}
            <div className="sb-spotlight-info">
              <div className="sb-spotlight-head">
                <div className="sb-spotlight-identity">
                  <div className="sb-spotlight-kicker">
                    {spotlightItem.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi'} · Usia{' '}
                    {spotlightItem.ageRange}
                  </div>
                  <h3 className="sb-spotlight-title">{spotlightItem.name}</h3>
                  <p className="sb-spotlight-desc">{spotlightItem.shortDescription}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeSpotlight();
                  }}
                  aria-label="Tutup sorotan produk"
                  className="sb-spotlight-close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Exact 2-Size Pricing & Gross Margin Snapshot */}
              <div className="sb-spotlight-skus portfolio-tabular" key={spotlightItem.slug}>
                {[
                  {
                    label: 'Standar',
                    weight: spotlightItem.smallWeight,
                    supplier: spotlightItem.momacySmallPrice,
                    retail: spotlightItem.sobatSmallPrice,
                    isLarge: false,
                  },
                  {
                    label: 'Hemat',
                    weight: spotlightItem.largeWeight,
                    supplier: spotlightItem.momacyLargePrice,
                    retail: spotlightItem.sobatLargePrice,
                    isLarge: true,
                  },
                ].map((sku, idx) => {
                  const grossProfit = sku.retail - sku.supplier;
                  const marginPct = computeGrossMarginPct(sku.retail, sku.supplier);
                  return (
                    <div
                      key={sku.weight}
                      className={`sb-spotlight-sku-col ${sku.isLarge ? 'is-large' : ''}`}
                      style={{ '--sku-i': idx } as React.CSSProperties}
                    >
                      <div className="sb-sku-col-head">
                        <strong className="sb-sku-col-size">{sku.weight}</strong>
                        <span className="sb-sku-col-kicker">{sku.label}</span>
                      </div>

                      <div className="sb-sku-hero-price">
                        <span className="sb-sku-hero-label">Harga Jual (MAP)</span>
                        <strong className="sb-sku-hero-value">{formatIdr(sku.retail)}</strong>
                      </div>

                      <dl className="sb-sku-meta-row">
                        <div className="sb-sku-meta-item">
                          <dt>Harga Supplier</dt>
                          <dd>{formatIdr(sku.supplier)}</dd>
                        </div>
                        <div className="sb-sku-meta-item">
                          <dt>Laba Kotor</dt>
                          <dd>+{formatIdr(grossProfit)}</dd>
                        </div>
                      </dl>

                      <div className="sb-sku-margin-strip">
                        <span className="sb-sku-margin-label">Margin Kotor (%)</span>
                        <strong className="sb-sku-margin-value">{marginPct}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="sb-spotlight-disclaimer">
                Margin sebelum biaya operasional. Harga mengikuti ketentuan MAP Momacy.
              </p>

              {/* Strategic Role */}
              {strategicRole && (
                <div className="sb-spotlight-role-block">
                  <span className="sb-spotlight-role-label">STRATEGIC ROLE</span>
                  <p className="sb-spotlight-role-text">{strategicRole}</p>
                </div>
              )}

              {/* Footer Stepper & Close */}
              <div className="sb-spotlight-foot">
                <div className="sb-spotlight-nav">
                  <button
                    type="button"
                    onClick={(e) => stepSpotlight(e, -1)}
                    className="sb-spotlight-step-btn"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => stepSpotlight(e, 1)}
                    className="sb-spotlight-step-btn"
                  >
                    <span>Berikutnya</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeSpotlight();
                  }}
                  className="sb-spotlight-done-btn"
                >
                  Kembali ke rak (Esc)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
