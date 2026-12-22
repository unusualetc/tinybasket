import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, X } from 'lucide-react';
import {
  getCatalogComparisonRows,
  getVerifiedBundleRows,
  type SupplierComparisonItem,
} from '../portfolioData';
import { KeynoteModal, formatIdr, type SlideRenderProps } from './EditorialShared';
import { ShelfPackagingArt } from './ShelfPackagingArt';
import { ProteinDoodle } from './ProteinDoodle';

interface ShelfRoleInfo {
  roleLabel: string;
  roleSummary: string;
}

const SKU_STRATEGIC_ROLES: Record<string, ShelfRoleInfo> = {
  'abon-ayam': {
    roleLabel: 'Entry SKU · Pintu Masuk 6M+',
    roleSummary:
      'Varian pembuka usia 6 bulan+ (Rp38.000 / 50g) dengan tekstur sehalus kapas untuk menarik Bunda pemula.',
  },
  'abon-ikan-lele': {
    roleLabel: 'Entry SKU · Pintu Masuk 6M+',
    roleSummary:
      'Alternatif protein ikan tawar 6 bulan+ (Rp38.000 / 50g) tanpa duri untuk memperluas adopsi awal.',
  },
  'kremesan-ayam-kampung': {
    roleLabel: 'Entry SKU Kremesan · 8M+',
    roleSummary:
      'Titik masuk harga terendah lini Kremesan (Rp37.000 / 80g) dengan rasa kaldu familiar bagi bayi.',
  },
  'kremesan-ikan-lele': {
    roleLabel: 'Entry SKU Kremesan · 8M+',
    roleSummary:
      'Pilihan ekonomis ikan air tawar (Rp37.000 / 80g) guna menjaga frekuensi repeat order mingguan.',
  },
  'kremesan-ikan-kembung': {
    roleLabel: 'Hero SKU · Omega-3 & Traffic',
    roleSummary:
      'Motor utama pencarian edukasi Omega-3 lokal setara salmon dengan spread MAP 34,2% (80g).',
  },
  'kremesan-hati-ayam': {
    roleLabel: 'Hero SKU · Zat Besi & Anti-GTM',
    roleSummary:
      'Varian paling dicari untuk keluhan zat besi & GTM dengan potensi penggerak paket bundling.',
  },
  'kremesan-daging-sapi': {
    roleLabel: 'Hero SKU · BB Booster & Zinc',
    roleSummary:
      'Kandidat utama penarik AOV di kategori daging merah dengan margin kotor 35,7% (80g).',
  },
  'kremesan-otak-sapi': {
    roleLabel: 'Hero SKU · Fat Booster Margin Tinggi',
    roleSummary:
      'Varian spesialis kejar berat badan dengan margin kotor 37,2%–37,7% sebelum biaya operasional.',
  },
  'kremesan-ikan-gabus': {
    roleLabel: 'Varian Spesialis · Albumin & Margin Tertinggi',
    roleSummary:
      'Varian pemulihan & imunitas tinggi albumin dengan margin kotor hingga 41,9% pada kemasan 80g.',
  },
  'kremesan-bebek': {
    roleLabel: 'Varian Rotasi · Padat Kalori',
    roleSummary:
      'Memperkaya rotasi rasa unggas dan mendukung strategi paket bundling BB Booster.',
  },
  'kremesan-teri-nasi': {
    roleLabel: 'Varian Rotasi · Kalsium & Gigi',
    roleSummary:
      'Jangkar Paket Tulang Kuat (Rp99.000 / 3×80g) dengan spread kotor 39,0% pada kemasan 80g.',
  },
  'kremesan-ikan-tenggiri': {
    roleLabel: 'Varian Rotasi · Fillet Ikan Laut',
    roleSummary:
      'Pelengkap Paket Pintar Omega-3 dengan spread kotor 40,5% pada ukuran 80g.',
  },
};

function computeGrossMarginPct(sellingPrice: number, supplierPrice: number): string {
  if (sellingPrice <= 0) return '0.0%';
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
  const bundleRows = useMemo(() => getVerifiedBundleRows(), []);

  const topShelfRows = useMemo(() => catalogRows.slice(0, 6), [catalogRows]);
  const bottomShelfRows = useMemo(() => catalogRows.slice(6, 12), [catalogRows]);

  const [spotlightSlug, setSpotlightSlug] = useState<string | null>(null);
  const [galleryIdx, setGalleryIdx] = useState<number>(0);
  const [strategyOpen, setStrategyOpen] = useState<boolean>(false);
  const [activePkgSlug, setActivePkgSlug] = useState<string | null>(null);
  const [closingPkgSlug, setClosingPkgSlug] = useState<string | null>(null);

  const closePkgTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const clearPkgTimer = useCallback(() => {
    if (closePkgTimerRef.current !== null) {
      window.clearTimeout(closePkgTimerRef.current);
      closePkgTimerRef.current = null;
    }
  }, []);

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

  useEffect(() => clearPkgTimer, [clearPkgTimer]);

  // Reset overlays & packaging animations cleanly whenever leaving the slide
  useEffect(() => {
    if (!isActive) {
      clearPkgTimer();
      setSpotlightSlug(null);
      setStrategyOpen(false);
      setActivePkgSlug(null);
      setClosingPkgSlug(null);
    }
  }, [isActive, clearPkgTimer]);

  const spotlightItem = useMemo(
    () => catalogRows.find((r) => r.slug === spotlightSlug) || null,
    [catalogRows, spotlightSlug]
  );

  const spotlightIndex = useMemo(
    () => (spotlightSlug ? catalogRows.findIndex((r) => r.slug === spotlightSlug) : -1),
    [catalogRows, spotlightSlug]
  );

  const relatedBundles = useMemo(() => {
    if (!spotlightItem) return [];
    return bundleRows.filter((b) => b.items.some((bi) => bi.slug === spotlightItem.slug));
  }, [bundleRows, spotlightItem]);

  // Reset gallery index when switching spotlight product
  useEffect(() => {
    setGalleryIdx(0);
  }, [spotlightSlug]);

  // Escape closes active Spotlight or Academic Strategy modal before Keynote deck handles anything
  useEffect(() => {
    if (!spotlightSlug && !strategyOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        if (strategyOpen) {
          setStrategyOpen(false);
        } else if (spotlightSlug) {
          setSpotlightSlug(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [spotlightSlug, strategyOpen]);

  const openSpotlight = (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    clearPkgTimer();
    setActivePkgSlug(null);
    setClosingPkgSlug(null);
    setStrategyOpen(false);
    setSpotlightSlug(slug);
  };

  const stepSpotlight = (e: React.MouseEvent, dir: -1 | 1) => {
    e.stopPropagation();
    if (spotlightIndex < 0 || catalogRows.length === 0) return;
    const nextIdx = (spotlightIndex + dir + catalogRows.length) % catalogRows.length;
    setSpotlightSlug(catalogRows[nextIdx].slug);
  };

  const renderShelfItem = (item: SupplierComparisonItem, globalIdx: number) => {
    const isSpotlighted = spotlightSlug === item.slug;
    const isPkgOpen = activePkgSlug === item.slug && !spotlightSlug && !strategyOpen;
    const isPkgClosing = closingPkgSlug === item.slug && !isPkgOpen;
    const shortName = getShortDisplayName(item);
    const categoryLabel = item.category === 'abon' ? `Abon · ${item.ageRange}` : `Kremesan · ${item.ageRange}`;

    return (
      <div
        key={item.slug}
        onPointerEnter={(e) => {
          lastPointerTypeRef.current = e.pointerType;
          if (e.pointerType !== 'touch' && !spotlightSlug && !strategyOpen) {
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

  const roleMeta = spotlightItem
    ? SKU_STRATEGIC_ROLES[spotlightItem.slug] || {
        roleLabel: 'Katalog Resmi Momacy × SobatBunda',
        roleSummary: 'Varian protein hewani kering stabil suhu ruang patuh harga minimum MAP.',
      }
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
            <span className="sb-shelf-hint">Klik produk untuk harga supplier &amp; margin</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSpotlightSlug(null);
                setStrategyOpen(true);
              }}
              className="sb-shelf-brief-btn"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Strategi SKU &amp; MAP</span>
            </button>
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
                <span className="sb-shelf-plank-code">RAK 01 · KREMESAN BAYI 8M+ (80g &amp; 125g)</span>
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
                  RAK 02 · KREMESAN 8M+ (80g &amp; 125g) &amp; ABON BAYI 6M+ (50g &amp; 100g)
                </span>
              </span>
            </div>
            <div className="sb-shelf-items-grid">
              {bottomShelfRows.map((item, idx) => renderShelfItem(item, idx + 6))}
            </div>
          </section>
        </div>
      </div>

      {/* 3. Interactive Product Spotlight (Dimmed Backdrop + Elevated Showcase) */}
      {spotlightItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Sorotan Produk ${spotlightItem.name}`}
          className="sb-shelf-dim-backdrop pf-no-print"
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            setSpotlightSlug(null);
          }}
        >
          <div
            className="sb-shelf-spotlight"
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

              <div className="sb-spotlight-meta-line">
                <span>{spotlightItem.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi'}</span>
                <span aria-hidden="true">·</span>
                <span>Usia {spotlightItem.ageRange}</span>
                <span aria-hidden="true">·</span>
                <span>{spotlightItem.proteinHighlight}</span>
              </div>
            </div>

            {/* Right Pricing, Supplier HPP, Spread & Margin Column */}
            <div className="sb-spotlight-info">
              <div className="sb-spotlight-head">
                <div>
                  {roleMeta && <div className="sb-spotlight-role">{roleMeta.roleLabel}</div>}
                  <h3 className="sb-spotlight-title">{spotlightItem.name}</h3>
                  <p className="sb-spotlight-desc">{spotlightItem.shortDescription}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSpotlightSlug(null);
                  }}
                  aria-label="Tutup sorotan produk"
                  className="sb-spotlight-close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Exact 2-Size Pricing & Gross Margin Breakdown */}
              <div className="sb-spotlight-skus portfolio-tabular">
                {[
                  {
                    label: 'Kemasan Standar',
                    weight: spotlightItem.smallWeight,
                    supplier: spotlightItem.momacySmallPrice,
                    retail: spotlightItem.sobatSmallPrice,
                  },
                  {
                    label: 'Kemasan Hemat',
                    weight: spotlightItem.largeWeight,
                    supplier: spotlightItem.momacyLargePrice,
                    retail: spotlightItem.sobatLargePrice,
                  },
                ].map((sku) => {
                  const spread = sku.retail - sku.supplier;
                  const marginPct = computeGrossMarginPct(sku.retail, sku.supplier);
                  return (
                    <div key={sku.weight} className="sb-spotlight-sku-col">
                      <div className="sb-sku-col-head">
                        <span className="sb-sku-col-kicker">{sku.label}</span>
                        <strong className="sb-sku-col-size">{sku.weight}</strong>
                      </div>
                      <dl className="sb-sku-ledger">
                        <div>
                          <dt>Harga Supplier (Momacy)</dt>
                          <dd>{formatIdr(sku.supplier)}</dd>
                        </div>
                        <div className="is-retail">
                          <dt>Harga Jual SobatBunda (MAP)</dt>
                          <dd>{formatIdr(sku.retail)}</dd>
                        </div>
                        <div>
                          <dt>Selisih Harga</dt>
                          <dd>+{formatIdr(spread)}</dd>
                        </div>
                        <div className="is-margin">
                          <dt>Margin Kotor*</dt>
                          <dd>{marginPct}</dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}
              </div>

              <p className="sb-spotlight-disclaimer">
                *Margin kotor merupakan selisih langsung Harga Jual SobatBunda (patuh batas minimum Anti-Dumping MAP) dikurangi Harga Supplier Momacy <strong>sebelum</strong> biaya operasional (admin marketplace, kemasan pengiriman, promo, &amp; iklan).
              </p>

              {/* Academic & Bundling Context */}
              <div className="sb-spotlight-academic">
                {roleMeta && <p className="sb-spotlight-role-note">{roleMeta.roleSummary}</p>}
                {relatedBundles.length > 0 && (
                  <p className="sb-spotlight-bundle-note">
                    <strong>Strategi Bundling:</strong>{' '}
                    {relatedBundles
                      .map(
                        (b) =>
                          `${b.name} (${formatIdr(b.pricing['80g'].bundlePrice)} / ${formatIdr(
                            b.pricing['125g'].bundlePrice
                          )}, hemat ${b.pricing['80g'].savingsPercent}%)`
                      )
                      .join(' · ')}
                  </p>
                )}
              </div>

              {/* Footer Stepper & Close */}
              <div className="sb-spotlight-foot">
                <div className="sb-spotlight-nav">
                  <button
                    type="button"
                    onClick={(e) => stepSpotlight(e, -1)}
                    className="sb-spotlight-step-btn"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Varian Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => stepSpotlight(e, 1)}
                    className="sb-spotlight-step-btn"
                  >
                    <span>Varian Berikutnya</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSpotlightSlug(null);
                  }}
                  className="sb-spotlight-done-btn"
                >
                  Tutup (Esc)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Concise Supporting Academic Strategy Modal */}
      <KeynoteModal
        open={strategyOpen}
        onClose={() => setStrategyOpen(false)}
        kicker="Konteks Akademik · Arsitektur Harga & SKU"
        title="Entry SKU, Hero SKU, Kepatuhan MAP & Strategi Bundling"
      >
        <div className="space-y-5 text-xs sm:text-sm text-[#2B1B1B]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FFF7E8] border border-[#052C65]/15 p-4 space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B1F2B]">
                01 · Entry SKU (Pintu Masuk)
              </div>
              <p className="font-bold text-[#052C65]">
                Abon 6M+ (50g · Rp38.000) &amp; Kremesan Ayam/Lele (80g · Rp37.000)
              </p>
              <p className="text-xs leading-relaxed text-[#2B1B1B]/85">
                Menjawab keraguan awal Bunda pemula usia 6–8 bulan dengan harga satuan paling terjangkau dan tekstur yang ramah di mulut.
              </p>
            </div>

            <div className="bg-[#FFF7E8] border border-[#052C65]/15 p-4 space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B1F2B]">
                02 · Hero SKU (Penggerak Traffic &amp; Margin)
              </div>
              <p className="font-bold text-[#052C65]">
                Ikan Kembung (Rp38rb), Hati Ayam (Rp39rb), Daging &amp; Otak Sapi (Rp42rb–Rp43rb)
              </p>
              <p className="text-xs leading-relaxed text-[#2B1B1B]/85">
                Menjawab masalah spesifik Omega-3, zat besi anti-GTM, dan BB booster dengan spread kotor 30,8%–37,7% (tertinggi Ikan Gabus 41,9%).
              </p>
            </div>

            <div className="bg-[#FFF7E8] border border-[#052C65]/15 p-4 space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B1F2B]">
                03 · Kepatuhan Anti-Dumping MAP
              </div>
              <p className="font-bold text-[#052C65]">
                Seluruh 24 SKU Terkunci &ge; Harga Resmi Produsen Momacy
              </p>
              <p className="text-xs leading-relaxed text-[#2B1B1B]/85">
                Tidak ada perang harga eceran. Selisih ritel–supplier dicatat sebagai margin kotor sebelum potongan admin platform, kemasan, promo, dan iklan.
              </p>
            </div>

            <div className="bg-[#FFF7E8] border border-[#052C65]/15 p-4 space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B1F2B]">
                04 · Strategi 6 Paket Bundling
              </div>
              <p className="font-bold text-[#052C65]">
                Hemat 14–15% (Rp99.000 – Rp162.000 / 3 Varian)
              </p>
              <p className="text-xs leading-relaxed text-[#2B1B1B]/85">
                Insentif harga hanya dialokasikan pada bundel 3 varian untuk menaikkan AOV menuju ambang gratis ongkir Rp120.000 tanpa merusak MAP satuan.
              </p>
            </div>
          </div>

          <div className="border-t border-[#052C65]/15 pt-4">
            <h4 className="portfolio-display text-base font-bold text-[#052C65] mb-3">
              Daftar 6 Paket Bundling Terverifikasi
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 portfolio-tabular">
              {bundleRows.map((b, i) => (
                <div key={b.id} className="border-t-2 border-[#6B1F2B] pt-2.5 pb-1">
                  <div className="flex justify-between text-[11px] font-bold text-[#6B1F2B]">
                    <span>
                      0{i + 1} · {b.needCategory}
                    </span>
                    <span>Hemat {b.pricing['80g'].savingsPercent}%</span>
                  </div>
                  <p className="font-bold text-[#052C65] mt-0.5">{b.name}</p>
                  <p className="text-xs text-[#2B1B1B]/80 mt-0.5">
                    3×80g: <strong>{formatIdr(b.pricing['80g'].bundlePrice)}</strong> · 3×125g:{' '}
                    <strong>{formatIdr(b.pricing['125g'].bundlePrice)}</strong>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </KeynoteModal>
    </div>
  );
};
