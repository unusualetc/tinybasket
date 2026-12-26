import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  Scale,
  Tag,
  X,
} from 'lucide-react';
import {
  KEYNOTE_ASSETS,
  getCatalogComparisonRows,
} from '../portfolioData';
import {
  formatGrossMarginPct,
  getPortfolioPricingSummary,
} from '../productPricing';
import { sectionImages } from '../../data/sectionImages';
import { formatIdr, type SlideRenderProps } from './EditorialShared';

type DossierLayer = 'product' | 'legality' | 'pricing';

const LAYER_META: {
  id: DossierLayer;
  no: string;
  label: string;
  caption: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'product',
    no: '01',
    label: 'Product',
    caption: 'Dry vs Frozen · Dropship & 3 USPs',
    icon: <Layers className="w-4 h-4" aria-hidden="true" />,
  },
  {
    id: 'legality',
    no: '02',
    label: 'Legality',
    caption: 'P-IRT · Halal · PDKI · Marketplace',
    icon: <Scale className="w-4 h-4" aria-hidden="true" />,
  },
  {
    id: 'pricing',
    no: '03',
    label: 'Pricing',
    caption: 'Supplier HPP · MAP · Margin',
    icon: <Tag className="w-4 h-4" aria-hidden="true" />,
  },
];

const MOMACY_USPS = [
  {
    no: '01',
    title: '100% Protein Hewani Asli',
    detail:
      'Ikan laut & air tawar, ayam kampung, bebek, daging sapi, hati ayam, dan otak sapi pilihan.',
  },
  {
    no: '02',
    title: 'Tanpa MSG Sintetis & Pengawet',
    detail:
      'Gurih alami dari kaldu murni dan rempah Nusantara; diproses higienis dengan penirisan oil-spinner.',
  },
  {
    no: '03',
    title: 'Tekstur Bertahap (6M+ & 8M+)',
    detail:
      'Abon ekstra halus untuk awal MPASI 6M+ dan Kremesan renyah mudah lumer untuk usia 8M+ di suhu ruang.',
  },
];

const LEGALITY_CHECKPOINTS = [
  {
    no: '01',
    title: 'Izin Edar P-IRT & Sertifikasi Halal Momacy',
    status: 'Menunggu Lampiran Bukti Fisik',
    verified: false,
    evidence:
      'Brief wawancara mitra (Mas Angga) mencatat kepemilikan izin UMKM. Nomor registrasi dan foto kemasan belakang asli belum diklaim hingga diunggah tim.',
  },
  {
    no: '02',
    title: 'Skrining Merek "SobatBunda" (PDKI Kelas 29 & 30)',
    status: 'Belum Terdaftar (Penelusuran Awal)',
    verified: false,
    evidence:
      'Masih pada tahap skrining awal nama merek dan belum berstatus sertifikat merek terdaftar DJKI; wajib melampirkan tangkapan layar pdki-indonesia.dgip.go.id.',
  },
  {
    no: '03',
    title: 'Kebijakan Pengiriman & Etalase Marketplace (TikTok Shop)',
    status: 'Terverifikasi Patuh',
    verified: true,
    evidence:
      'Kategori frozen ditolak kebijakan logistik reguler sehingga dieliminasi penuh. Etalase hanya menayangkan 24 SKU kering suhu ruang beserta label gizi per 10g.',
  },
  {
    no: '04',
    title: 'Batas Harga Minimum Supplier (Anti-Dumping MAP)',
    status: 'Aktif di Kode Produksi',
    verified: true,
    evidence:
      'Seluruh harga satuan di katalog web & TikTok Shop terkunci >= harga resmi Momacy sesuai ketentuan kemitraan dropship direct-fulfillment.',
  },
];

function useAnimatedCounter(target: number, isActive: boolean, visitEpoch: number): number {
  const [value, setValue] = useState<number>(target);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!isActive || reduced) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 850;
    setValue(0);

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, isActive, visitEpoch]);

  return value;
}

/**
 * SLIDE 07 — Interactive Product Dossier (Baby Blue Exhibition Composition)
 * Eyebrow: PRODUCT, LEGALITY & PRICING | Headline: Small products. Smart decisions.
 */
export const Slide07ProductDossier: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  onOpenLightbox,
}) => {
  const [activeLayer, setActiveLayer] = useState<DossierLayer | null>(null);
  const variantCount = useAnimatedCounter(12, isActive, visitEpoch);
  const skuCount = useAnimatedCounter(24, isActive, visitEpoch);

  const catalogRows = useMemo(() => getCatalogComparisonRows(), []);

  // Close immersive dossier overlay on Escape
  useEffect(() => {
    if (!activeLayer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setActiveLayer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeLayer]);

  const lineupPhoto = sectionImages.paketBundling;

  return (
    <div className="sb-dos-exhibition" data-interactive="true">
      {/* Subtle Pink Salmon editorial architectural accent */}
      <div className="sb-dos-backdrop-accent" aria-hidden="true" />

      <div className="sb-dos-shell">
        {/* 1. Upper Minimal Header */}
        <header className="sb-dos-head">
          <div className="kicker sb-dos-eyebrow">PRODUCT, LEGALITY &amp; PRICING</div>
          <h2>
            <span className="maskword">
              <span style={{ '--i': 0 } as React.CSSProperties}>Small products.</span>
            </span>{' '}
            <span className="maskword">
              <span style={{ '--i': 1 } as React.CSSProperties}>
                <span className="sb-dos-headline-accent">Smart decisions.</span>
              </span>
            </span>
          </h2>
        </header>

        {/* 2. Centerpiece Exhibition: Oversized Counters + Unboxed Momacy Lineup Photo */}
        <div className="sb-dos-centerpiece">
          {/* Left Oversized Metric: 12 product variants */}
          <div className="sb-dos-metric sb-dos-metric-left">
            <span className="sb-dos-num">{variantCount}</span>
            <span className="sb-dos-unit">product variants</span>
          </div>

          {/* Center Momacy Lineup Exhibition (No UI Card) */}
          <div className="sb-dos-photo-stage">
            <div className="sb-dos-pink-plane" aria-hidden="true" />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightbox({
                  title: 'Lini Produk Kering Momacy × SobatBunda',
                  subtitle: '12 Varian Protein Hewani (10 Kremesan 8M+ & 2 Abon 6M+) · 24 SKU',
                  tier: 'verified',
                  image: lineupPhoto,
                  bodyParagraphs: [
                    'Komposisi lini produk kering stabil suhu ruang hasil kurasi wawancara mitra Momacy (Mas Angga) untuk model dropship direct-fulfillment.',
                    'Mencakup 10 varian Kremesan dalam kemasan 80g & 125g (20 SKU) serta 2 varian Abon dalam kemasan 50g & 100g (4 SKU).',
                  ],
                  metaPairs: [
                    { label: 'Total Varian', value: '12 Varian Rasa' },
                    { label: 'Total SKU Aktif', value: '24 SKU Kering' },
                    { label: 'Model Pemenuhan', value: 'Dropship Direct-Fulfillment' },
                  ],
                });
              }}
              aria-label="Perbesar foto lini produk kering Momacy"
              className="sb-dos-photo-btn"
            >
              <img
                src={lineupPhoto}
                alt="Lini produk kering Momacy Kremesan dan Abon MPASI"
                referrerPolicy="no-referrer"
              />
            </button>
          </div>

          {/* Right Oversized Metric: 24 SKUs */}
          <div className="sb-dos-metric sb-dos-metric-right">
            <span className="sb-dos-num">{skuCount}</span>
            <span className="sb-dos-unit">SKUs</span>
          </div>
        </div>

        {/* 3. Hand-Drawn Sequential Annotation Lines + 3 Interactive Editorial Annotations */}
        <div className="sb-dos-annotations-zone">
          <svg
            className="sb-dos-lines-svg"
            viewBox="0 0 900 58"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Center trunk */}
            <path d="M450 2 V26" className="sb-dos-path path-trunk" />
            {/* Left branch to Product */}
            <path d="M450 26 C340 26, 200 22, 150 56" className="sb-dos-path path-left" />
            {/* Center branch to Legality */}
            <path d="M450 26 L450 56" className="sb-dos-path path-mid" />
            {/* Right branch to Pricing */}
            <path d="M450 26 C560 26, 700 22, 750 56" className="sb-dos-path path-right" />
            {/* Endpoint anchors */}
            <circle cx="150" cy="54" r="3.5" className="sb-dos-node node-1" />
            <circle cx="450" cy="54" r="3.5" className="sb-dos-node node-2" />
            <circle cx="750" cy="54" r="3.5" className="sb-dos-node node-3" />
          </svg>

          <div className="sb-dos-annotations-row" role="group" aria-label="Pilih lapisan detail produk, legalitas, atau harga">
            {LAYER_META.map((item) => {
              const isOpen = activeLayer === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveLayer(item.id);
                  }}
                  aria-expanded={isOpen}
                  className={`sb-dos-annotation-btn ${isOpen ? 'is-active' : ''}`}
                >
                  <span className="sb-dos-ann-top">
                    <span className="sb-dos-ann-no">{item.no}</span>
                    <span className="sb-dos-ann-title">{item.label}</span>
                    <ArrowUpRight className="w-4 h-4 sb-dos-ann-arrow" aria-hidden="true" />
                  </span>
                  <span className="sb-dos-ann-cap">{item.caption}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Immersive Interactive Detail Layer Overlay */}
      {activeLayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Dossier ${activeLayer}`}
          className="sb-dos-overlay-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setActiveLayer(null);
          }}
        >
          <div
            className="sb-dos-overlay-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dossier Top Navigation Bar */}
            <div className="sb-dos-overlay-head">
              <div className="sb-dos-overlay-tabs" role="tablist" aria-label="Lapisan dossier">
                {LAYER_META.map((tab) => {
                  const selected = tab.id === activeLayer;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveLayer(tab.id)}
                      className={`sb-dos-tab-btn ${selected ? 'is-selected' : ''}`}
                    >
                      {tab.icon}
                      <span>
                        {tab.no} · {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setActiveLayer(null)}
                aria-label="Tutup panel detail"
                className="sb-dos-close-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Layer Body */}
            <div key={activeLayer} className="sb-dos-overlay-body pf-scroll-subtle">
              {activeLayer === 'product' && (
                <div className="sb-dos-layer-product">
                  {/* Dry vs Frozen Visual Comparison */}
                  <div className="sb-dos-split-compare">
                    <div className="sb-dos-compare-col is-eliminated">
                      <span className="sb-dos-tag-line">Dieliminasi · Risiko Rantai Dingin</span>
                      <h3>Frozen Food</h3>
                      <p>
                        Ditolak kebijakan pengiriman reguler etalase TikTok Shop karena berisiko mencair
                        dan rusak saat dikirim ke luar kota tanpa logistik berpendingin.
                      </p>
                    </div>

                    <div className="sb-dos-compare-col is-chosen">
                      <span className="sb-dos-tag-line">Fokus Resmi · Stabil Suhu Ruang</span>
                      <h3>24 SKU Dry Food</h3>
                      <p>
                        10 varian Kremesan 8M+ (80g &amp; 125g) + 2 varian Abon 6M+ (50g &amp; 100g) aman
                        untuk ekspedisi reguler nasional via model{' '}
                        <strong>Dropship Direct-Fulfillment</strong> langsung dari dapur mitra Momacy (Mas Angga).
                      </p>
                      <div className="sb-dos-mini-photos">
                        <figure>
                          <img
                            src={KEYNOTE_ASSETS.kremesanPack}
                            alt="Kemasan Kremesan MPASI 8M+"
                            referrerPolicy="no-referrer"
                          />
                          <figcaption>Kremesan 8M+ · 20 SKU</figcaption>
                        </figure>
                        <figure>
                          <img
                            src={KEYNOTE_ASSETS.abonPack}
                            alt="Kemasan Abon MPASI 6M+"
                            referrerPolicy="no-referrer"
                          />
                          <figcaption>Abon Halus 6M+ · 4 SKU</figcaption>
                        </figure>
                      </div>
                    </div>
                  </div>

                  {/* Momacy's Three Existing USPs */}
                  <div className="sb-dos-usps">
                    <div className="sb-dos-section-kicker">Tiga Unique Selling Propositions Momacy</div>
                    <div className="sb-dos-usp-row">
                      {MOMACY_USPS.map((usp) => (
                        <div key={usp.no} className="sb-dos-usp-item">
                          <span className="sb-dos-usp-no">{usp.no}</span>
                          <h4>{usp.title}</h4>
                          <p>{usp.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeLayer === 'legality' && (
                <div className="sb-dos-layer-legality">
                  <div className="sb-dos-legal-intro">
                    <h3>Audit Kepatuhan &amp; Integritas Klaim</h3>
                    <p>
                      Setiap poin di bawah memisahkan ketat kepatuhan yang telah aktif di sistem dari
                      berkas sertifikasi yang masih menunggu lampiran fisik tim—tanpa klaim prematur.
                    </p>
                  </div>

                  <div className="sb-dos-legal-list">
                    {LEGALITY_CHECKPOINTS.map((cp) => (
                      <div key={cp.no} className="sb-dos-legal-row">
                        <div className="sb-dos-legal-left">
                          <span className="sb-dos-legal-no">{cp.no}</span>
                          <div>
                            <h4>{cp.title}</h4>
                            <p>{cp.evidence}</p>
                          </div>
                        </div>
                        <span
                          className={`sb-dos-legal-status ${
                            cp.verified ? 'is-verified' : 'is-pending'
                          }`}
                        >
                          {cp.verified ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{cp.status}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeLayer === 'pricing' && (() => {
                const summary = getPortfolioPricingSummary();
                return (
                <div className="sb-dos-layer-pricing">
                  {/* Architectural Distinction: Supplier vs Retail TikTok Shop vs Gross Spread */}
                  <div className="sb-dos-pricing-tiers">
                    <div className="sb-dos-tier-col">
                      <span className="sb-dos-tag-line">01 · Harga Supplier (MOMACY Kremesan)</span>
                      <strong className="sb-dos-tier-val">
                        {formatIdr(summary.supplierMin)} – {formatIdr(summary.supplierMax)}
                      </strong>
                      <p>Harga supplier resmi Kremesan 80g &amp; 125g. Harga supplier Abon terbaru belum tersedia.</p>
                    </div>
                    <div className="sb-dos-tier-col">
                      <span className="sb-dos-tag-line">02 · Harga Jual TikTok Shop</span>
                      <strong className="sb-dos-tier-val">
                        {formatIdr(summary.sellingMin)} – {formatIdr(summary.sellingMax)}
                      </strong>
                      <p>Kremesan 80g/125g (Rp56rb/Rp72rb) &amp; Abon 50g/100g (Rp62rb/Rp110rb) — 12 varian / 24 SKU.</p>
                    </div>
                    <div className="sb-dos-tier-col">
                      <span className="sb-dos-tag-line">03 · Spread Kotor Kremesan</span>
                      <strong className="sb-dos-tier-val">
                        +{formatIdr(summary.grossSpreadMin)} – +{formatIdr(summary.grossSpreadMax)} / SKU
                      </strong>
                      <p>
                        Margin kotor {formatGrossMarginPct(summary.grossMarginPctMin)}–
                        {formatGrossMarginPct(summary.grossMarginPctMax)} sebelum biaya ops; bukan laba bersih.
                      </p>
                    </div>
                  </div>

                  {/* Verified 24-SKU Pricing & Margin Ledger */}
                  <div className="sb-dos-table-wrap">
                    <table className="sb-dos-table portfolio-tabular">
                      <thead>
                        <tr>
                          <th>Varian (Usia · SKU)</th>
                          <th>Ukuran Kemasan</th>
                          <th>Supplier MOMACY</th>
                          <th>Jual TikTok Shop</th>
                          <th>Spread Kotor*</th>
                        </tr>
                      </thead>
                      <tbody>
                        {catalogRows.map((row) => (
                          <tr key={row.slug}>
                            <td className="font-bold text-[#052C65]">
                              {row.category === 'kremesan' ? 'Kremesan' : 'Abon'} {row.variantLabel}{' '}
                              <span className="text-[#6B1F2B] font-semibold">· {row.ageRange}</span>
                            </td>
                            <td>
                              {row.smallWeight} / {row.largeWeight} (2 SKU)
                            </td>
                            <td>
                              {row.momacySmallPrice !== null && row.momacyLargePrice !== null
                                ? `${formatIdr(row.momacySmallPrice)} / ${formatIdr(row.momacyLargePrice)}`
                                : 'Belum tersedia'}
                            </td>
                            <td className="font-bold text-[#052C65]">
                              {formatIdr(row.sobatSmallPrice)} / {formatIdr(row.sobatLargePrice)}
                            </td>
                            <td className="font-bold text-[#2D6E26]">
                              {row.momacySmallPrice !== null && row.momacyLargePrice !== null
                                ? `+${formatIdr(row.sobatSmallPrice - row.momacySmallPrice)} / +${formatIdr(row.sobatLargePrice - row.momacyLargePrice)}`
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="sb-dos-pricing-footnote">
                    *Spread kotor adalah selisih Harga Jual TikTok Shop dan Harga Supplier MOMACY sebelum potongan admin
                    marketplace, pengemasan, promo, maupun biaya iklan — bukan laba bersih. Harga supplier terbaru kedua
                    varian Abon belum tersedia.
                  </p>
                </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
