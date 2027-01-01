import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSyncedState } from '../SlideSyncContext';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileImage,
  RotateCcw,
  ShieldCheck,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getProductMainImage } from '../../data/productImages';
import {
  formatSellerCenterCount,
  formatSellerCenterIdr,
  formatSellerCenterIdrCompact,
  formatSellerCenterPercent,
  formatSellerCenterPeriodRange,
  formatSellerCenterRating,
  type SellerCenterBestsellerItem,
  type SellerCenterComparisonDelta,
} from '../../lib/sellerCenterTypes';
import { useSellerCenter } from '../useSellerCenter';
import type { SlideRenderProps } from './EditorialShared';
import { OFFICIAL_SOBATBUNDA_LOGO_SRC } from './SlideWhySobatBunda';
import './storeNumbers.css';

/* Marquee bulb positions distributed evenly around the TOTAL GMV oval bezel */
const MARQUEE_BULB_COUNT = 22;
const MARQUEE_BULBS = Array.from({ length: MARQUEE_BULB_COUNT }, (_, i) => {
  const angle = (i / MARQUEE_BULB_COUNT) * Math.PI * 2 - Math.PI / 2;
  const rx = 46.8;
  const ry = 43.0;
  return {
    id: i,
    left: `${(50 + Math.cos(angle) * rx).toFixed(2)}%`,
    top: `${(50 + Math.sin(angle) * ry).toFixed(2)}%`,
  };
});

const AWNING_STRIPES = Array.from({ length: 11 }, (_, i) => i);

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReduced(mq.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  return reduced;
}

/** Smooth count-up ONLY when a real approved numeric GMV exists. Never animates empty state. */
function useCountUpValue(
  target: number | null,
  active: boolean,
  visitEpoch: number,
  reducedMotion: boolean
): number | null {
  const [value, setValue] = useState<number | null>(target);

  useEffect(() => {
    if (target === null || !Number.isFinite(target)) {
      setValue(null);
      return;
    }
    if (!active || reducedMotion) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const delayMs = 300;
    const durationMs = 820;
    let startTs = 0;

    setValue(0);
    const timer = window.setTimeout(() => {
      const step = (ts: number) => {
        if (!startTs) startTs = ts;
        const progress = Math.min(1, (ts - startTs) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(target * eased));
        if (progress < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          setValue(target);
        }
      };
      rafId = window.requestAnimationFrame(step);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, active, visitEpoch, reducedMotion]);

  return value;
}

const ComparisonBadge: React.FC<{
  delta: SellerCenterComparisonDelta;
  show: boolean;
  lowerIsBetter?: boolean;
}> = ({ delta, show, lowerIsBetter = false }) => {
  if (!show) return null;
  const arrow =
    delta.direction === 'up'
      ? '↑'
      : delta.direction === 'down'
      ? '↓'
      : delta.direction === 'flat'
      ? '='
      : '';
  const resolvedPolarity =
    delta.polarity ||
    (delta.direction === 'up'
      ? lowerIsBetter
        ? 'unfavorable'
        : 'favorable'
      : delta.direction === 'down'
      ? lowerIsBetter
        ? 'favorable'
        : 'unfavorable'
      : 'neutral');
  const semanticClass =
    resolvedPolarity === 'favorable'
      ? 'is-favorable'
      : resolvedPolarity === 'unfavorable'
      ? 'is-unfavorable'
      : delta.direction === 'flat'
      ? 'is-flat'
      : 'is-na';
  const polarityNote =
    lowerIsBetter && delta.direction === 'down'
      ? ' (lebih rendah = membaik)'
      : lowerIsBetter && delta.direction === 'up'
      ? ' (lebih tinggi = perlu perhatian)'
      : '';
  return (
    <span
      className={`sn-delta is-${delta.direction} ${semanticClass}`}
      title={
        delta.direction === 'na'
          ? 'Perbandingan tidak tersedia (data kosong atau basis nol)'
          : `Perubahan vs Pra-UTS: ${delta.label}${polarityNote}`
      }
    >
      {arrow ? <span aria-hidden="true">{arrow} </span> : null}
      {delta.label}
    </span>
  );
};

/* Official SobatBunda mother-and-baby logo crest matching Slide 05 Brand DNA */
const OfficialStoreCrest: React.FC = () => (
  <div className="sn-official-crest">
    <img
      src={OFFICIAL_SOBATBUNDA_LOGO_SRC}
      alt="Logo resmi SobatBunda"
      className="sn-official-logo-img"
      referrerPolicy="no-referrer"
    />
  </div>
);

const LaurelSprig: React.FC<{ side: 'left' | 'right'; tone?: 'gold' }> = ({ side }) => (
  <svg
    className={`sn-laurel is-${side}`}
    viewBox="0 0 36 42"
    fill="none"
    aria-hidden="true"
  >
    <path d="M30 37C16 32 10 19 12 4" stroke="#E9C36B" strokeWidth="2.1" strokeLinecap="round" />
    <ellipse cx="10" cy="11" rx="5.5" ry="2.6" transform="rotate(-38 10 11)" fill="#E9C36B" />
    <ellipse cx="17" cy="13" rx="5.2" ry="2.4" transform="rotate(24 17 13)" fill="#F3D88C" />
    <ellipse cx="10" cy="21" rx="5.5" ry="2.6" transform="rotate(-24 10 21)" fill="#E9C36B" />
    <ellipse cx="18" cy="22" rx="5.2" ry="2.4" transform="rotate(34 18 22)" fill="#F3D88C" />
    <ellipse cx="15" cy="30" rx="5.5" ry="2.6" transform="rotate(-10 15 30)" fill="#E9C36B" />
    <ellipse cx="23" cy="30" rx="5.2" ry="2.4" transform="rotate(42 23 30)" fill="#F3D88C" />
  </svg>
);

const PottedPlantSvg: React.FC<{ flip?: boolean }> = ({ flip }) => (
  <svg
    className={`sn-plant ${flip ? 'is-flip' : ''}`}
    viewBox="0 0 112 162"
    fill="none"
    aria-hidden="true"
  >
    {/* Back shadow */}
    <ellipse cx="56" cy="154" rx="34" ry="7" fill="rgba(76, 48, 32, 0.2)" />
    {/* Stems & leaves */}
    <path d="M56 106C54 78 50 52 46 28" stroke="#4D7837" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M56 106C62 78 68 54 76 34" stroke="#4D7837" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M56 106C40 88 26 74 18 62" stroke="#4D7837" strokeWidth="3" strokeLinecap="round" />
    <path d="M56 106C74 90 88 78 96 64" stroke="#4D7837" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="44" cy="22" rx="16" ry="22" transform="rotate(-18 44 22)" fill="#6FA34B" />
    <ellipse cx="78" cy="30" rx="14" ry="20" transform="rotate(24 78 30)" fill="#82B65A" />
    <ellipse cx="20" cy="58" rx="16" ry="11" transform="rotate(24 20 58)" fill="#5C8E3D" />
    <ellipse cx="94" cy="60" rx="15" ry="10" transform="rotate(-24 94 60)" fill="#6FA34B" />
    <ellipse cx="38" cy="62" rx="18" ry="12" transform="rotate(-28 38 62)" fill="#8BC060" />
    <ellipse cx="72" cy="68" rx="17" ry="11" transform="rotate(26 72 68)" fill="#77AA50" />
    <ellipse cx="56" cy="48" rx="14" ry="19" fill="#95C96B" />
    {/* Ceramic pot */}
    <path d="M26 104H86L79 150C78.4 153.5 75.5 156 72 156H40C36.5 156 33.6 153.5 33 150L26 104Z" fill="#EFE4D2" stroke="#D3C0A5" strokeWidth="1.5" />
    <rect x="22" y="96" width="68" height="13" rx="5" fill="#F8EFE0" stroke="#D3C0A5" strokeWidth="1.5" />
    <path d="M31 109H81" stroke="rgba(130, 96, 62, 0.2)" strokeWidth="2.5" />
  </svg>
);

const WindowBackShelves: React.FC<{ variant: 'blue' | 'pink' }> = ({ variant }) => (
  <svg
    className="sn-window-bg-art"
    viewBox="0 0 260 270"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
    aria-hidden="true"
  >
    {/* Wooden wall shelves */}
    <rect x="0" y="72" width="260" height="8" rx="2" fill="#CFA97E" />
    <rect x="0" y="148" width="260" height="8" rx="2" fill="#CFA97E" />
    <rect x="0" y="220" width="260" height="8" rx="2" fill="#CFA97E" />
    {variant === 'blue' ? (
      <>
        {/* Soft jar silhouettes */}
        <rect x="18" y="34" width="24" height="38" rx="6" fill="#F3D999" opacity="0.72" />
        <rect x="16" y="28" width="28" height="7" rx="3" fill="#C9A258" opacity="0.82" />
        <rect x="218" y="110" width="28" height="38" rx="7" fill="#F2BF5E" opacity="0.75" />
        <rect x="216" y="104" width="32" height="7" rx="3" fill="#BA8B3E" opacity="0.84" />
        <rect x="220" y="182" width="24" height="38" rx="6" fill="#F4BDC7" opacity="0.75" />
        <rect x="218" y="176" width="28" height="7" rx="3" fill="#C998A0" opacity="0.8" />
        <circle cx="28" cy="198" r="14" fill="#FFF7E8" opacity="0.6" />
      </>
    ) : (
      <>
        {/* Cute pastel bib on left */}
        <path
          d="M14 114C14 104 22 98 30 102C34 104 38 104 42 102C50 98 58 104 58 114V138C58 147 50 153 36 153C22 153 14 147 14 138V114Z"
          fill="#F5BCC7"
          stroke="#FFF8EE"
          strokeWidth="2.5"
          opacity="0.88"
        />
        <circle cx="36" cy="126" r="8" fill="#FFF5F6" opacity="0.65" />
        {/* Stacked bowls */}
        <path d="M214 132H248C248 142 241 148 231 148C221 148 214 142 214 132Z" fill="#BFE2EC" opacity="0.8" />
        <path d="M217 118H245C245 126 239 131 231 131C223 131 217 126 217 118Z" fill="#EFE0BE" opacity="0.8" />
        <rect x="216" y="182" width="28" height="38" rx="6" fill="#E8CFB4" opacity="0.78" />
        <path d="M18 198H48C48 211 41 219 33 219C25 219 18 211 18 198Z" fill="#C9E2C4" opacity="0.78" />
      </>
    )}
  </svg>
);

const WallLantern: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <div className={`sn-lantern is-${side}`} aria-hidden="true">
    <div className="sn-lantern-glow" />
    <svg viewBox="0 0 64 98" fill="none">
      {/* Wall bracket */}
      <path
        d={side === 'left' ? 'M2 16H26C31 16 34 20 34 26' : 'M62 16H38C33 16 30 20 30 26'}
        stroke="#7A3640"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Roof cap */}
      <path d="M14 34C14 26 22 22 32 22C42 22 50 26 50 34H14Z" fill="#B85C68" stroke="#6B1F2B" strokeWidth="1.5" />
      <path d="M10 34H54L50 39H14L10 34Z" fill="#9E4855" />
      {/* Warm glass */}
      <path d="M16 39H48L44 72H20L16 39Z" fill="url(#snLanternGlass)" stroke="#7A3640" strokeWidth="1.5" />
      <path d="M24 39L26 72M40 39L38 72" stroke="#7A3640" strokeWidth="1.5" />
      <circle cx="32" cy="56" r="7" fill="#FFFBE0" opacity="0.95" />
      {/* Bottom finial */}
      <path d="M18 72H46L42 79H22L18 72Z" fill="#9E4855" />
      <path d="M29 79H35L32 88L29 79Z" fill="#6B1F2B" />
      <defs>
        <linearGradient id="snLanternGlass" x1="32" y1="39" x2="32" y2="72" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF7CC" />
          <stop offset="0.55" stopColor="#FFD873" />
          <stop offset="1" stopColor="#F09E38" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

export const SlideStoreNumbers: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const { snapshot } = useSellerCenter(isActive);
  const reducedMotion = useReducedMotion();

  const [selectedProduct, setSelectedProduct] = useSyncedState<SellerCenterBestsellerItem | null>('selectedProduct', null);
  const [galleryOpen, setGalleryOpen] = useSyncedState<boolean>('galleryOpen', false);
  const [galleryIdx, setGalleryIdx] = useSyncedState<number>('galleryIdx', 0);
  const [zoom, setZoom] = useSyncedState<number>('zoom', 1);

  const modalRef = useRef<HTMLDivElement | null>(null);

  const animatedGmv = useCountUpValue(
    snapshot.totalGmvIdr,
    isActive,
    visitEpoch,
    reducedMotion
  );

  // Close modals when navigating away from the slide
  useEffect(() => {
    if (!isActive) {
      setSelectedProduct(null);
      setGalleryOpen(false);
      setZoom(1);
    }
  }, [isActive]);

  // Keyboard accessibility for modals (Escape, arrows in gallery)
  useEffect(() => {
    if (!selectedProduct && !galleryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (galleryOpen) {
          setGalleryOpen(false);
          setZoom(1);
        } else {
          setSelectedProduct(null);
        }
        return;
      }
      if (galleryOpen && snapshot.publicEvidence.length > 0) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopImmediatePropagation();
          setZoom(1);
          setGalleryIdx((i) => (i + 1) % snapshot.publicEvidence.length);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopImmediatePropagation();
          setZoom(1);
          setGalleryIdx(
            (i) => (i - 1 + snapshot.publicEvidence.length) % snapshot.publicEvidence.length
          );
        }
      } else if (
        selectedProduct &&
        ['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [selectedProduct, galleryOpen, snapshot.publicEvidence.length]);

  // Focus modal container when opened
  useEffect(() => {
    if (selectedProduct || galleryOpen) {
      modalRef.current?.focus();
    }
  }, [selectedProduct, galleryOpen]);

  const byRank = useMemo(() => {
    const map: Partial<Record<1 | 2 | 3, SellerCenterBestsellerItem>> = {};
    for (const item of snapshot.bestsellers) {
      map[item.rank] = item;
    }
    return map;
  }, [snapshot.bestsellers]);

  const hasComparison = Boolean(snapshot.praUts && snapshot.pascaUts);
  const praRange = formatSellerCenterPeriodRange(
    snapshot.praUts?.startDate,
    snapshot.praUts?.endDate
  );
  const pascaRange = formatSellerCenterPeriodRange(
    snapshot.pascaUts?.startDate,
    snapshot.pascaUts?.endDate
  );

  const openEvidenceGallery = (evidenceId?: string) => {
    setSelectedProduct(null);
    if (evidenceId && snapshot.publicEvidence.length > 0) {
      const idx = snapshot.publicEvidence.findIndex((e) => e.id === evidenceId);
      setGalleryIdx(idx >= 0 ? idx : 0);
    } else {
      setGalleryIdx(0);
    }
    setZoom(1);
    setGalleryOpen(true);
  };

  const activeEvidence = snapshot.publicEvidence[galleryIdx] || null;

  const praRows = [
    { label: 'Pengunjung', value: formatSellerCenterCount(snapshot.praUts?.visitors) },
    { label: 'Produk dilihat', value: formatSellerCenterCount(snapshot.praUts?.productViews) },
    {
      label: 'Konversi',
      value: formatSellerCenterPercent(snapshot.praUts?.conversionRatePct),
    },
    {
      label: 'Pesanan terkirim',
      value: formatSellerCenterCount(snapshot.praUts?.ordersShipped),
    },
    { label: 'GMV', value: formatSellerCenterIdrCompact(snapshot.praUts?.gmvIdr) },
  ];

  const pascaRows = [
    {
      label: 'Pengunjung',
      value: formatSellerCenterCount(snapshot.pascaUts?.visitors),
      delta: snapshot.comparisons.visitors,
    },
    {
      label: 'Produk dilihat',
      value: formatSellerCenterCount(snapshot.pascaUts?.productViews),
      delta: snapshot.comparisons.productViews,
    },
    {
      label: 'Konversi',
      value: formatSellerCenterPercent(snapshot.pascaUts?.conversionRatePct),
      delta: snapshot.comparisons.conversionRatePct,
    },
    {
      label: 'Pesanan terkirim',
      value: formatSellerCenterCount(snapshot.pascaUts?.ordersShipped),
      delta: snapshot.comparisons.ordersShipped,
    },
    {
      label: 'GMV',
      value: formatSellerCenterIdrCompact(snapshot.pascaUts?.gmvIdr),
      delta: snapshot.comparisons.gmvIdr,
    },
  ];

  const displayOrder: Array<2 | 1 | 3> = [2, 1, 3];
  const gmvDisplay =
    animatedGmv !== null && snapshot.totalGmvIdr !== null
      ? Math.round(animatedGmv).toLocaleString('id-ID')
      : '—';
  const gmvSizeClass =
    gmvDisplay.length >= 13
      ? 'is-ultra'
      : gmvDisplay.length >= 10
      ? 'is-long'
      : '';

  const statusText = snapshot.hasApprovedData
    ? snapshot.totalGmvLabel
    : 'Data belum diisi';

  return (
    <div
      className={`sn-slide ${isActive ? 'is-lit' : ''} ${reducedMotion ? 'is-reduced' : ''}`}
      data-interactive="true"
    >
      {/* Ambient sunlit cream backdrop */}
      <div className="sn-ambient-bg" aria-hidden="true" />

      {/* Top Slide Header */}
      <header className="sn-header">
        <div className="sn-heading-block">
          <h2 className="sn-headline">Our Store, In Numbers.</h2>
          <p className="sn-subtitle">Final Seller Center Performance</p>
        </div>
        <div
          className={`sn-status-note ${snapshot.hasApprovedData ? 'has-data' : ''}`}
          aria-live="polite"
        >
          {statusText}
        </div>
      </header>

      {/* Miniature Dimensional SobatBunda Storefront */}
      <div className="sn-stage">
        <div className="sn-storefront">
          {/* Decorative wall lanterns */}
          <WallLantern side="left" />
          <WallLantern side="right" />

          {/* Center Arch Pediment + Official SobatBunda Logo */}
          <div className="sn-center-arch" aria-hidden="true" />
          <div className="sn-crest-group">
            <OfficialStoreCrest />
          </div>

          {/* Left & Right Pink/Cream Striped Canopies */}
          <div className="sn-awning is-left" aria-hidden="true">
            <div className="sn-awning-stripes">
              {AWNING_STRIPES.map((i) => (
                <span key={i} className={i % 2 === 0 ? 'is-pink' : 'is-cream'} />
              ))}
            </div>
            <div className="sn-awning-scallops">
              {AWNING_STRIPES.map((i) => (
                <span key={i} className={i % 2 === 0 ? 'is-pink' : 'is-cream'} />
              ))}
            </div>
          </div>
          <div className="sn-awning is-right" aria-hidden="true">
            <div className="sn-awning-stripes">
              {AWNING_STRIPES.map((i) => (
                <span key={i} className={i % 2 === 0 ? 'is-pink' : 'is-cream'} />
              ))}
            </div>
            <div className="sn-awning-scallops">
              {AWNING_STRIPES.map((i) => (
                <span key={i} className={i % 2 === 0 ? 'is-pink' : 'is-cream'} />
              ))}
            </div>
          </div>

          {/* Main Building Facade */}
          <div className="sn-facade">
            {/* LEFT WINDOW — Pra-UTS */}
            <section
              className="sn-window is-left"
              aria-label="Performa toko periode Pra-UTS"
            >
              <div className="sn-window-frame">
                <WindowBackShelves variant="blue" />
                <div className="sn-window-card">
                  <div className="sn-window-tab is-blue">
                    <span>Pra-UTS</span>
                    {praRange && <small>{praRange}</small>}
                  </div>
                  <dl className="sn-metrics-list">
                    {praRows.map((row, idx) => (
                      <div
                        key={row.label}
                        className="sn-metric-row"
                        style={{ '--row-i': idx } as React.CSSProperties}
                      >
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </section>

            {/* CENTER — Total GMV Marquee + 3 SKU Terlaris Podium */}
            <section className="sn-center-bay" aria-label="Total GMV dan 3 SKU Terlaris">
              {/* Illuminated Marquee Oval */}
              <div className="sn-marquee">
                <div className="sn-marquee-ring" aria-hidden="true">
                  {MARQUEE_BULBS.map((b) => (
                    <span
                      key={b.id}
                      className="sn-bulb"
                      style={{
                        left: b.left,
                        top: b.top,
                        '--bulb-i': b.id,
                      } as React.CSSProperties}
                    />
                  ))}
                </div>
                <div className="sn-marquee-face">
                  <span className="sn-marquee-label">TOTAL GMV</span>
                  <div className={`sn-marquee-value ${gmvSizeClass}`}>
                    <span className="sn-marquee-rp">Rp</span>
                    <span className="sn-marquee-num">{gmvDisplay}</span>
                  </div>
                </div>
              </div>

              {/* 3 SKU Terlaris Ribbon */}
              <div className="sn-bestseller-banner">
                <LaurelSprig side="left" />
                <span>3 SKU Terlaris</span>
                <LaurelSprig side="right" />
              </div>

              {/* Alcove with 3 Downlights & Podiums */}
              <div className="sn-alcove">
                <div className="sn-spotlight is-pos-2" aria-hidden="true" />
                <div className="sn-spotlight is-pos-1" aria-hidden="true" />
                <div className="sn-spotlight is-pos-3" aria-hidden="true" />

                <div className="sn-podium-mat">
                  {displayOrder.map((rank) => {
                    const item = byRank[rank] || null;
                    const revealOrder = rank === 3 ? 0 : rank === 2 ? 1 : 2;
                    return (
                      <div
                        key={rank}
                        className={`sn-podium-col is-rank-${rank}`}
                        style={{ '--p-order': revealOrder } as React.CSSProperties}
                      >
                        {/* Product slot (STRICTLY empty when no verified data) */}
                        <div className="sn-product-slot">
                          {item ? (
                            <button
                              type="button"
                              className="sn-product-btn"
                              onClick={() => setSelectedProduct(item)}
                              aria-label={`Lihat detail produk terlaris peringkat ${rank}: ${item.productName} ${item.packageSize}`}
                            >
                              <div className="sn-product-img-wrap">
                                <img
                                  src={getProductMainImage(item.slug)}
                                  alt={`${item.productName} ${item.packageSize}`}
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                              <span className="sn-product-shadow" aria-hidden="true" />
                            </button>
                          ) : (
                            <div
                              className="sn-empty-slot"
                              aria-label={`Podium peringkat ${rank} belum terisi`}
                            >
                              <span className="sn-empty-ring" aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        {/* Dimensional Drum Pedestal */}
                        <div className={`sn-pedestal is-rank-${rank}`}>
                          <div className="sn-pedestal-top" aria-hidden="true" />
                          <div className="sn-pedestal-medal">
                            {rank === 1 && <LaurelSprig side="left" />}
                            <span className="sn-medal-disc">{rank}</span>
                            {rank === 1 && <LaurelSprig side="right" />}
                          </div>
                          <div className="sn-pedestal-plate">
                            {item ? (
                              <>
                                <strong title={item.variantLabel}>{item.variantLabel}</strong>
                                <span className="sn-plate-size">{item.packageSize}</span>
                                <small>{formatSellerCenterCount(item.unitsSold)} terjual</small>
                              </>
                            ) : (
                              <>
                                <strong className="sn-plate-empty">—</strong>
                                <span className="sn-plate-size sn-plate-muted">Belum ada</span>
                                <small className="sn-plate-muted">0 unit terverifikasi</small>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* RIGHT WINDOW — Pasca-UTS */}
            <section
              className="sn-window is-right"
              aria-label="Performa toko periode Pasca-UTS"
            >
              <div className="sn-window-frame">
                <WindowBackShelves variant="pink" />
                <div className="sn-window-card">
                  <div className="sn-window-tab is-pink">
                    <span>Pasca-UTS</span>
                    {pascaRange && <small>{pascaRange}</small>}
                  </div>
                  <dl className="sn-metrics-list">
                    {pascaRows.map((row, idx) => (
                      <div
                        key={row.label}
                        className="sn-metric-row"
                        style={{ '--row-i': idx } as React.CSSProperties}
                      >
                        <dt>{row.label}</dt>
                        <dd>
                          <span>{row.value}</span>
                          <ComparisonBadge delta={row.delta} show={hasComparison} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </section>
          </div>

          {/* Integrated Storefront Base Plinth with Rating & Retur Plaques */}
          <div className="sn-ledge">
            <div className="sn-plinth-plaque is-rating" aria-label="Rating toko">
              <Star className="sn-plaque-icon" aria-hidden="true" />
              <span className="sn-plaque-label">Rating Toko</span>
              <strong className="sn-plaque-val">
                {snapshot.storeHealth?.rating !== null &&
                snapshot.storeHealth?.rating !== undefined
                  ? formatSellerCenterRating(
                      snapshot.storeHealth.rating,
                      snapshot.storeHealth.ratingScale
                    )
                  : '—'}
              </strong>
            </div>

            <div className="sn-plinth-divider" aria-hidden="true" />

            <div
              className="sn-plinth-plaque is-return"
              aria-label="Tingkat retur toko (lebih rendah lebih baik)"
              title="Tingkat retur: angka lebih rendah menunjukkan outcome yang lebih baik"
            >
              <RotateCcw className="sn-plaque-icon" aria-hidden="true" />
              <span className="sn-plaque-label">Retur</span>
              <strong className="sn-plaque-val">
                {snapshot.storeHealth?.returnRatePct !== null &&
                snapshot.storeHealth?.returnRatePct !== undefined
                  ? formatSellerCenterPercent(snapshot.storeHealth.returnRatePct, 1)
                  : '—'}
              </strong>
              <span className="sn-plaque-hint">lebih rendah lebih baik</span>
            </div>
          </div>
          <div className="sn-ledge-shadow" aria-hidden="true" />
          <div className="sn-prop-plant is-left">
            <PottedPlantSvg />
          </div>
          <div className="sn-prop-plant is-right">
            <PottedPlantSvg flip />
          </div>
        </div>
      </div>

      {/* Bottom Action Bar — Generous clearance above deck chrome */}
      <footer className="sn-bottom-bar">
        <p className="sn-footnote-line">
          {snapshot.hasApprovedData
            ? 'Angka ditarik dari laporan Seller Center yang disetujui · Perubahan positif hijau, negatif merah lembut.'
            : 'Menunggu unggahan screenshot resmi Seller Center — tidak ada data simulasi yang dipublikasikan.'}
        </p>

        <button
          type="button"
          className="sn-evidence-btn"
          onClick={() => openEvidenceGallery()}
        >
          <span>Bukti Seller Center</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </footer>

      {/* Bestseller Detail Modal */}
      {selectedProduct && (
        <div
          className="sn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail produk terlaris ${selectedProduct.productName}`}
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="sn-modal-card"
            ref={modalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sn-modal-head">
              <div>
                <span className="sn-modal-kicker">
                  Peringkat #{selectedProduct.rank} · SKU Terlaris Terverifikasi
                </span>
                <h3>{selectedProduct.productName}</h3>
              </div>
              <button
                type="button"
                className="sn-modal-close"
                onClick={() => setSelectedProduct(null)}
                aria-label="Tutup detail produk"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="sn-modal-body sn-product-modal-grid">
              <div className="sn-modal-photo-frame">
                <img
                  src={getProductMainImage(selectedProduct.slug)}
                  alt={`${selectedProduct.productName} ${selectedProduct.packageSize}`}
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="sn-modal-stats-col">
                <dl className="sn-modal-dl">
                  <div>
                    <dt>SKU / Varian</dt>
                    <dd>{selectedProduct.slug}</dd>
                  </div>
                  <div>
                    <dt>Ukuran Kemasan</dt>
                    <dd>{selectedProduct.packageSize}</dd>
                  </div>
                  <div>
                    <dt>Unit Terjual</dt>
                    <dd>{formatSellerCenterCount(selectedProduct.unitsSold)} unit</dd>
                  </div>
                  <div>
                    <dt>Kontribusi GMV</dt>
                    <dd>{formatSellerCenterIdr(selectedProduct.gmvIdr)}</dd>
                  </div>
                  <div>
                    <dt>Porsi dari Total GMV</dt>
                    <dd>
                      {selectedProduct.gmvSharePct !== null
                        ? formatSellerCenterPercent(selectedProduct.gmvSharePct, 1)
                        : '—'}
                    </dd>
                  </div>
                </dl>

                <p className="sn-modal-disclaimer">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Data penjualan ditarik langsung dari laporan Seller Center yang telah disetujui tanpa asumsi penyebab popularitas.
                  </span>
                </p>

                <div className="sn-modal-actions">
                  <button
                    type="button"
                    className="sn-modal-secondary"
                    onClick={() => openEvidenceGallery(selectedProduct.evidenceIds[0])}
                  >
                    Lihat Bukti Seller Center
                  </button>
                  <button
                    type="button"
                    className="sn-modal-primary"
                    onClick={() => setSelectedProduct(null)}
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Seller Center Screenshot Evidence Gallery Modal */}
      {galleryOpen && (
        <div
          className="sn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Galeri Bukti Seller Center"
          onClick={() => {
            setGalleryOpen(false);
            setZoom(1);
          }}
        >
          <div
            className="sn-modal-card is-gallery"
            ref={modalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sn-modal-head">
              <div>
                <span className="sn-modal-kicker">
                  Bukti Terverifikasi · Aman Publik
                </span>
                <h3>
                  {activeEvidence
                    ? `${activeEvidence.label}${activeEvidence.periodLabel ? ` · ${activeEvidence.periodLabel}` : ''}`
                    : 'Bukti Seller Center'}
                </h3>
              </div>
              <button
                type="button"
                className="sn-modal-close"
                onClick={() => {
                  setGalleryOpen(false);
                  setZoom(1);
                }}
                aria-label="Tutup galeri bukti"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeEvidence ? (
              <>
                <div className="sn-gallery-toolbar">
                  <span className="sn-gallery-counter">
                    {galleryIdx + 1} / {snapshot.publicEvidence.length}
                    {activeEvidence.hasRedaction ? ' · Salinan teredaksi' : ''}
                  </span>
                  <div className="sn-gallery-zoom">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                      disabled={zoom <= 1}
                      aria-label="Perkecil gambar"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span>{Math.round(zoom * 100)}%</span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                      disabled={zoom >= 2.5}
                      aria-label="Perbesar gambar"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="sn-gallery-viewport">
                  <img
                    src={activeEvidence.publicImageUrl}
                    alt={`${activeEvidence.label} ${activeEvidence.periodLabel}`}
                    referrerPolicy="no-referrer"
                    style={{ transform: `scale(${zoom})` }}
                  />
                </div>

                <div className="sn-gallery-footer">
                  <button
                    type="button"
                    className="sn-modal-secondary"
                    disabled={snapshot.publicEvidence.length <= 1}
                    onClick={() => {
                      setZoom(1);
                      setGalleryIdx(
                        (i) =>
                          (i - 1 + snapshot.publicEvidence.length) %
                          snapshot.publicEvidence.length
                      );
                    }}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    className="sn-modal-secondary"
                    disabled={snapshot.publicEvidence.length <= 1}
                    onClick={() => {
                      setZoom(1);
                      setGalleryIdx((i) => (i + 1) % snapshot.publicEvidence.length);
                    }}
                  >
                    Berikutnya
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="sn-gallery-empty">
                <FileImage className="w-10 h-10 text-[#6B1F2B]/45" aria-hidden="true" />
                <h4>Belum ada screenshot Seller Center yang disetujui.</h4>
                <p>
                  Setelah admin mengunggah dan menyetujui laporan Pra-UTS, Pasca-UTS, performa produk, atau rating &amp; retur di dashboard admin, bukti aman publik akan muncul otomatis di sini.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
