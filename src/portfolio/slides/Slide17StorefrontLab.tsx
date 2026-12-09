import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Video,
} from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { productsData } from '../../data/products';
import { getCatalogComparisonRows, type SupplierComparisonItem } from '../portfolioData';
import { formatIdr, type SlideRenderProps } from './EditorialShared';
import { ShelfPackagingArt } from './ShelfPackagingArt';

type OptimizationMode = 'discoverability' | 'trust' | 'hero';
type DeviceViewMode = 'catalog-preview' | 'creator-embed';

interface HotspotConfig {
  id: OptimizationMode;
  no: string;
  label: string;
  shortTag: string;
  paperHint: string;
  rationale: string;
  arrowDirection: 'right' | 'left';
  icon: React.ReactNode;
}

const HOTSPOTS: HotspotConfig[] = [
  {
    id: 'discoverability',
    no: '01',
    label: 'Discoverability',
    shortTag: 'Judul & Kata Kunci',
    paperHint: 'Merek + Jenis + Varian + Ukuran',
    rationale:
      'Struktur judul listing Momacy disusun mengikuti kata kunci pencarian Bunda agar mudah muncul di hasil organik.',
    arrowDirection: 'right',
    icon: <Search className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'trust',
    no: '02',
    label: 'Product Trust',
    shortTag: 'Label & Info Aman',
    paperHint: 'Usia, komposisi, alergen & simpan',
    rationale:
      'Informasi usia 8M+, komposisi 42% otak sapi, alergen telur, berat 125g, dan aturan simpan ditulis jelas tanpa klaim fiktif.',
    arrowDirection: 'right',
    icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'hero',
    no: '03',
    label: 'Hero Products',
    shortTag: '3 SKU Prioritas',
    paperHint: 'Hero, Working Mom & Entry',
    rationale:
      'Etalase menyorot Otak Sapi 125g (Hero), Ayam Kampung 125g (Working Mom), dan Ikan Gabus 80g (Entry Product).',
    arrowDirection: 'left',
    icon: <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

const HERO_SKUS_META: {
  slug: string;
  displayTitle: string;
  roleTitle: string;
  price: number;
  segmentNote: string;
}[] = [
  {
    slug: 'kremesan-otak-sapi',
    displayTitle: 'Otak Sapi 125g',
    roleTitle: 'Hero Product',
    price: 61000,
    segmentNote: 'Penggerak nilai keranjang & pencarian BB booster (DHA, lemak esensial).',
  },
  {
    slug: 'kremesan-ayam-kampung',
    displayTitle: 'Ayam Kampung 125g',
    roleTitle: 'Working Mom Segment',
    price: 52000,
    segmentNote: 'Pilihan praktis stok lauk harian keluarga dengan rasa kaldu familiar.',
  },
  {
    slug: 'kremesan-ikan-gabus',
    displayTitle: 'Gabus 80g',
    roleTitle: 'Entry Product',
    price: 43000,
    segmentNote: 'Pintu coba kemasan 80g tinggi albumin dengan margin kotor tertinggi.',
  },
];

const TRUST_CHECKLIST = [
  {
    label: 'Usia',
    value: '8 bulan+ (8M+), renyah lembut.',
  },
  {
    label: 'Komposisi',
    value: '42% Otak Sapi Segar, Kaldu, Telur, Rempah.',
  },
  {
    label: 'Alergen',
    value: 'Mengandung Kuning Telur.',
  },
  {
    label: 'Berat',
    value: '125 g (tersedia juga 80 g).',
  },
  {
    label: 'Simpan',
    value: 'Suhu ruang kering & tutup rapat.',
  },
  {
    label: 'Kedaluwarsa',
    value: '30 hari pasca-buka · Cek segel.',
  },
];

function getSafeOnlineStatus(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export const Slide17StorefrontLab: React.FC<SlideRenderProps> = ({ isActive, visitEpoch }) => {
  const [mode, setMode] = useState<OptimizationMode>('discoverability');
  const [deviceView, setDeviceView] = useState<DeviceViewMode>('catalog-preview');
  const [selectedHeroSlug, setSelectedHeroSlug] = useState<string>('kremesan-otak-sapi');
  const [isOnline, setIsOnline] = useState<boolean>(() => getSafeOnlineStatus());
  const [embedStatus, setEmbedStatus] = useState<'idle' | 'loading' | 'loaded' | 'fallback'>('idle');

  const catalogRows = useMemo(() => getCatalogComparisonRows(), []);
  const otakSapiCatalog = useMemo(
    () => productsData.find((p) => p.slug === 'kremesan-otak-sapi'),
    []
  );

  const heroPackages = useMemo(() => {
    return HERO_SKUS_META.map((meta) => {
      const item = catalogRows.find((r) => r.slug === meta.slug);
      return { meta, item };
    }).filter((entry): entry is { meta: (typeof HERO_SKUS_META)[number]; item: SupplierComparisonItem } =>
      Boolean(entry.item)
    );
  }, [catalogRows]);

  const activeHotspot = HOTSPOTS.find((h) => h.id === mode) || HOTSPOTS[0];
  const leftHotspots = HOTSPOTS.slice(0, 2);
  const rightHotspot = HOTSPOTS[2];
  const activeHeroDetail =
    HERO_SKUS_META.find((h) => h.slug === selectedHeroSlug) || HERO_SKUS_META[0];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!isActive) {
      setEmbedStatus('idle');
      return;
    }
    setMode('discoverability');
    setDeviceView('catalog-preview');
    setSelectedHeroSlug('kremesan-otak-sapi');
  }, [isActive, visitEpoch]);

  useEffect(() => {
    if (!isActive || deviceView !== 'creator-embed') {
      setEmbedStatus('idle');
      return;
    }
    if (!isOnline) {
      setEmbedStatus('fallback');
      return;
    }
    setEmbedStatus('loading');
    const timer = window.setTimeout(() => {
      setEmbedStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [isActive, deviceView, isOnline]);

  const handleSelectHotspot = (e: React.MouseEvent, nextMode: OptimizationMode) => {
    e.stopPropagation();
    setMode(nextMode);
    setDeviceView('catalog-preview');
  };

  const handleHotspotKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      const next = HOTSPOTS[(idx + 1) % HOTSPOTS.length];
      setMode(next.id);
      setDeviceView('catalog-preview');
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      const prev = HOTSPOTS[(idx - 1 + HOTSPOTS.length) % HOTSPOTS.length];
      setMode(prev.id);
      setDeviceView('catalog-preview');
    }
  };

  const creatorEmbedUrl = 'https://www.tiktok.com/embed/@sobatbunda.ofc';
  const showCreatorIframe =
    isOnline && (embedStatus === 'loading' || embedStatus === 'loaded');

  return (
    <div className="sb-lab-canvas" data-interactive="true">
      {/* Editorial Exhibition Header */}
      <header className="sb-lab-head">
        <div className="sb-lab-head-titlewrap">
          <div className="sb-lab-eyebrow">STOREFRONT &amp; CATALOG OPTIMIZATION</div>
          <h2 className="sb-lab-title">
            <span className="maskword">
              <span>Built to be discovered.</span>
            </span>
          </h2>
        </div>

        <div className="sb-lab-head-actions">
          <span className="sb-lab-discreet-note">
            <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Visualisasi Katalog · Bukan Live TikTok Shop</span>
          </span>
          <a
            href={siteConfig.purchaseSettings.tiktokShopUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="sb-lab-visit-btn"
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Visit Our TikTok Shop</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Editorial Product Exhibition: Left Paper Notes — Center Vertical Smartphone — Right Paper Notes */}
      <div className="sb-lab-exhibition">
        {/* Decorative background spoon & sparkle doodles */}
        <svg
          className="sb-lab-bg-doodle is-doodle-left"
          viewBox="0 0 120 90"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M18 18 L22 30 L34 34 L22 38 L18 50 L14 38 L2 34 L14 30 Z"
            fill="#FFF7E8"
            fillOpacity="0.85"
          />
          <path
            d="M42 64 C62 56, 82 74, 108 62"
            stroke="#6B1F2B"
            strokeOpacity="0.26"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
        </svg>

        <svg
          className="sb-lab-bg-doodle is-doodle-right"
          viewBox="0 0 120 90"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="88" cy="24" r="14" stroke="#BCE4F4" strokeWidth="3" strokeDasharray="5 5" />
          <path
            d="M36 52 L40 60 L48 64 L40 68 L36 76 L32 68 L24 64 L32 60 Z"
            fill="#BCE4F4"
          />
        </svg>

        {/* LEFT WING: Organic Paper Annotations 01 & 02 */}
        <div className="sb-lab-wing sb-lab-wing-left" role="tablist" aria-label="Anotasi optimasi etalase">
          {leftHotspots.map((spot, idx) => {
            const selected = mode === spot.id && deviceView === 'catalog-preview';
            return (
              <div key={spot.id} className={`sb-lab-note-slot is-slot-${spot.id}`}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="sb-lab-phone-screen"
                  onClick={(e) => handleSelectHotspot(e, spot.id)}
                  onKeyDown={(e) => handleHotspotKeyDown(e, idx)}
                  className={`sb-lab-paper-note is-paper-${spot.id} ${selected ? 'is-selected' : ''}`}
                >
                  <span className="sb-lab-paper-tape" aria-hidden="true" />
                  <span className="sb-lab-paper-top">
                    <span className="sb-lab-paper-no">{spot.no}</span>
                    <span className="sb-lab-paper-tag">{spot.shortTag}</span>
                  </span>
                  <span className="sb-lab-paper-title">
                    {spot.icon}
                    <span>{spot.label}</span>
                  </span>
                  <span className="sb-lab-paper-hint">{spot.paperHint}</span>
                </button>

                {/* Handwritten SVG Arrow pointing from Paper Note to Smartphone */}
                <svg
                  className={`sb-lab-hw-arrow is-arrow-right ${selected ? 'is-drawn' : ''}`}
                  viewBox="0 0 120 52"
                  fill="none"
                  aria-hidden="true"
                >
                  {spot.id === 'discoverability' ? (
                    <>
                      <path
                        className="sb-lab-arrow-shaft"
                        d="M6 16 C 36 8, 72 28, 110 24"
                        stroke="#6B1F2B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        className="sb-lab-arrow-head"
                        d="M99 16 L112 24 L100 32"
                        stroke="#6B1F2B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        className="sb-lab-arrow-shaft"
                        d="M6 34 C 38 42, 74 22, 110 20"
                        stroke="#052C65"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        className="sb-lab-arrow-head"
                        d="M99 13 L112 20 L101 29"
                        stroke="#052C65"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
              </div>
            );
          })}
        </div>

        {/* CENTER FOCAL POINT: Vertically Oriented Smartphone Mockup */}
        <section
          className="sb-lab-phone-stage"
          aria-label="Smartphone demonstrasi optimasi etalase SobatBunda"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Organic Warm Cream / Baby Blue Exhibition Backdrop Shape */}
          <div className="sb-lab-phone-halo" aria-hidden="true" />

          <div className="sb-lab-phone">
            {/* Hardware Notch / Speaker */}
            <div className="sb-lab-phone-bezel" aria-hidden="true">
              <span className="sb-lab-phone-speaker" />
              <span className="sb-lab-phone-cam" />
            </div>

            {/* In-Phone Storefront Top Bar */}
            <div className="sb-lab-phone-topbar">
              <div className="sb-lab-phone-brand">
                <span className="sb-lab-phone-handle">
                  {siteConfig.purchaseSettings.tiktokShopUsername}
                </span>
                <span className="sb-lab-phone-sub">
                  {deviceView === 'catalog-preview' ? 'Simulasi Etalase' : 'Creator Embed'}
                </span>
              </div>

              <div className="sb-lab-device-switch" role="group" aria-label="Pilih mode tampilan ponsel">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeviceView('catalog-preview');
                  }}
                  className={`sb-lab-switch-btn ${
                    deviceView === 'catalog-preview' ? 'is-active' : ''
                  }`}
                >
                  Katalog
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeviceView('creator-embed');
                  }}
                  className={`sb-lab-switch-btn ${
                    deviceView === 'creator-embed' ? 'is-active' : ''
                  }`}
                >
                  <Video className="w-3 h-3" aria-hidden="true" />
                  <span>Profil</span>
                </button>
              </div>
            </div>

            {/* Smartphone Screen Body */}
            <div id="sb-lab-phone-screen" className="sb-lab-phone-screen">
              {deviceView === 'creator-embed' ? (
                <div className="sb-lab-embed-panel">
                  {showCreatorIframe ? (
                    <div className="sb-lab-iframe-box">
                      <iframe
                        src={creatorEmbedUrl}
                        title={`Official TikTok Creator Embed ${siteConfig.contact.tiktok}`}
                        loading="lazy"
                        allow="encrypted-media;"
                        referrerPolicy="strict-origin-when-cross-origin"
                        onLoad={() => setEmbedStatus('loaded')}
                        onError={() => setEmbedStatus('fallback')}
                        className="sb-lab-iframe"
                      />
                      {embedStatus === 'loading' && (
                        <div className="sb-lab-embed-loading">
                          <Sparkles className="w-5 h-5 animate-pulse" aria-hidden="true" />
                          <span>Memuat profil resmi @sobatbunda.ofc...</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="sb-lab-embed-fallback">
                      <div className="sb-lab-fallback-head">
                        <Video className="w-5 h-5 text-[#6B1F2B] shrink-0" aria-hidden="true" />
                        <div>
                          <h4>{siteConfig.contact.tiktok} · Profil TikTok</h4>
                          <p>
                            {!isOnline
                              ? 'Perangkat sedang offline — menampilkan fallback aman tanpa mengubah dimensi ponsel.'
                              : 'Embed eksternal dibatasi oleh browser/jaringan. Gunakan tombol Visit Our TikTok Shop atau muat ulang.'}
                          </p>
                        </div>
                      </div>

                      <div className="sb-lab-fallback-actions">
                        {isOnline && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEmbedStatus('loading');
                            }}
                            className="sb-lab-retry-btn"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Muat Ulang</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeviceView('catalog-preview');
                          }}
                          className="sb-lab-back-btn"
                        >
                          Lihat Katalog
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div key={mode} className={`sb-lab-view is-${mode}`}>
                  {/* Compact Product Identity Strip inside Phone */}
                  <div className="sb-lab-shared-bar">
                    <div className="sb-lab-shared-thumb">
                      <img
                        src={otakSapiCatalog?.image || ''}
                        alt="Momacy Kremesan Bayi Otak Sapi 125g"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="sb-lab-shared-meta">
                      <div className="sb-lab-shared-kicker">
                        <span>Katalog Momacy</span>
                        <span className="sb-lab-age-mark">8M+</span>
                      </div>
                      <div className="sb-lab-shared-name">
                        Momacy Kremesan Otak Sapi 125g
                      </div>
                      <div className="sb-lab-shared-price">
                        <strong>{formatIdr(61000)}</strong>
                        <span>Harga patuh MAP</span>
                      </div>
                    </div>
                  </div>

                  {/* MODE 01: DISCOVERABILITY */}
                  {mode === 'discoverability' && (
                    <div className="sb-lab-disc-stage">
                      <div className="sb-lab-search-row">
                        <div className="sb-lab-search-pill">
                          <span className="sb-lab-search-label">Cari:</span>
                          <span className="sb-lab-search-query">
                            kremesan otak sapi bayi 125g
                          </span>
                        </div>
                        <div className="sb-lab-mag-wrap" aria-hidden="true">
                          <svg
                            className="sb-lab-mag-svg"
                            viewBox="0 0 42 42"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <circle
                              cx="18"
                              cy="18"
                              r="11"
                              fill="#BCE4F4"
                              fillOpacity="0.5"
                              stroke="#052C65"
                              strokeWidth="2.8"
                            />
                            <path
                              d="M26.5 26.5L36 36"
                              stroke="#6B1F2B"
                              strokeWidth="3.6"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>
                      </div>

                      <div className="sb-lab-title-anatomy">
                        <span className="sb-lab-subkicker">Struktur Judul Produk</span>
                        <div className="sb-lab-highlighted-headline">
                          <span className="sb-lab-hl-token is-tok-1">
                            <span className="sb-lab-hl-ink" aria-hidden="true" />
                            <span className="sb-lab-hl-word">Momacy</span>
                          </span>{' '}
                          <span className="sb-lab-hl-token is-tok-2">
                            <span className="sb-lab-hl-ink" aria-hidden="true" />
                            <span className="sb-lab-hl-word">Kremesan Bayi MPASI</span>
                          </span>{' '}
                          <span className="sb-lab-hl-token is-tok-3">
                            <span className="sb-lab-hl-ink" aria-hidden="true" />
                            <span className="sb-lab-hl-word">Otak Sapi</span>
                          </span>{' '}
                          <span className="sb-lab-hl-token is-tok-4">
                            <span className="sb-lab-hl-ink" aria-hidden="true" />
                            <span className="sb-lab-hl-word">125g</span>
                          </span>
                        </div>

                        <div className="sb-lab-token-legend">
                          <div className="sb-lab-token-item is-step-1">
                            <b>01 · Merek</b>
                            <span>Momacy</span>
                          </div>
                          <div className="sb-lab-token-item is-step-2">
                            <b>02 · Jenis</b>
                            <span>Kremesan MPASI</span>
                          </div>
                          <div className="sb-lab-token-item is-step-3">
                            <b>03 · Varian</b>
                            <span>Otak Sapi (BB)</span>
                          </div>
                          <div className="sb-lab-token-item is-step-4">
                            <b>04 · Ukuran</b>
                            <span>Kemasan 125g</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* MODE 02: PRODUCT TRUST */}
                  {mode === 'trust' && (
                    <div className="sb-lab-trust-stage">
                      <p className="sb-lab-trust-desc">
                        Diolah higienis dari otak sapi segar dengan rempah daun jeruk dan serai. Kaya lemak esensial &amp; DHA untuk MPASI 8M+.
                      </p>

                      <div
                        className="sb-lab-trust-list"
                        role="list"
                        aria-label="Checklist informasi produk aman"
                      >
                        {TRUST_CHECKLIST.map((item, idx) => (
                          <div
                            key={item.label}
                            role="listitem"
                            style={{ '--idx': idx } as React.CSSProperties}
                            className="sb-lab-trust-row"
                          >
                            <span className="sb-lab-check-circle" aria-hidden="true">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                            <div className="sb-lab-trust-copy">
                              <strong>{item.label}:</strong> <span>{item.value}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <p className="sb-lab-trust-guardrail">
                        Nomor P-IRT &amp; Halal hanya ditampilkan setelah foto segel kemasan resmi terlampir.
                      </p>
                    </div>
                  )}

                  {/* MODE 03: HERO PRODUCTS */}
                  {mode === 'hero' && (
                    <div className="sb-lab-hero-stage">
                      <div className="sb-lab-hero-list">
                        {heroPackages.map(({ meta, item }, idx) => {
                          const isSpot = meta.slug === activeHeroDetail.slug;
                          return (
                            <button
                              key={meta.slug}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedHeroSlug(meta.slug);
                              }}
                              style={{ '--idx': idx } as React.CSSProperties}
                              className={`sb-lab-hero-item ${isSpot ? 'is-spot' : ''}`}
                            >
                              <div className="sb-lab-pkg-art">
                                <ShelfPackagingArt item={item} />
                              </div>
                              <div className="sb-lab-hero-meta">
                                <span className="sb-lab-hero-role">{meta.roleTitle}</span>
                                <strong className="sb-lab-hero-name">{meta.displayTitle}</strong>
                                <span className="sb-lab-hero-price">{formatIdr(meta.price)}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div key={activeHeroDetail.slug} className="sb-lab-hero-focus">
                        <span className="sb-lab-subkicker">{activeHeroDetail.roleTitle}</span>
                        <p>{activeHeroDetail.segmentNote}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Hardware Bottom Home Bar */}
            <div className="sb-lab-phone-homebar" aria-hidden="true">
              <span />
            </div>
          </div>
        </section>

        {/* RIGHT WING: Organic Paper Annotation 03 + Dynamic Editorial Note */}
        <div className="sb-lab-wing sb-lab-wing-right">
          <div className="sb-lab-note-slot is-slot-hero" role="tablist" aria-label="Anotasi produk unggulan">
            {/* Handwritten SVG Arrow pointing left from Paper Note 03 to Smartphone */}
            <svg
              className={`sb-lab-hw-arrow is-arrow-left ${
                mode === 'hero' && deviceView === 'catalog-preview' ? 'is-drawn' : ''
              }`}
              viewBox="0 0 120 52"
              fill="none"
              aria-hidden="true"
            >
              <path
                className="sb-lab-arrow-shaft"
                d="M114 16 C 84 10, 46 28, 10 24"
                stroke="#6B1F2B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                className="sb-lab-arrow-head"
                d="M21 16 L8 24 L20 32"
                stroke="#6B1F2B"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'hero' && deviceView === 'catalog-preview'}
              aria-controls="sb-lab-phone-screen"
              onClick={(e) => handleSelectHotspot(e, rightHotspot.id)}
              onKeyDown={(e) => handleHotspotKeyDown(e, 2)}
              className={`sb-lab-paper-note is-paper-hero ${
                mode === 'hero' && deviceView === 'catalog-preview' ? 'is-selected' : ''
              }`}
            >
              <span className="sb-lab-paper-tape" aria-hidden="true" />
              <span className="sb-lab-paper-top">
                <span className="sb-lab-paper-no">{rightHotspot.no}</span>
                <span className="sb-lab-paper-tag">{rightHotspot.shortTag}</span>
              </span>
              <span className="sb-lab-paper-title">
                {rightHotspot.icon}
                <span>{rightHotspot.label}</span>
              </span>
              <span className="sb-lab-paper-hint">{rightHotspot.paperHint}</span>
            </button>
          </div>

          {/* Active Editorial Field Note Card (Lower-Right Paper Scrap) */}
          <aside key={activeHotspot.id} className="sb-lab-fieldnote" aria-live="polite">
            <div className="sb-lab-fieldnote-pin" aria-hidden="true" />
            <div className="sb-lab-fieldnote-head">
              <span>{activeHotspot.no}</span>
              <span>{activeHotspot.label}</span>
            </div>
            <p className="sb-lab-fieldnote-copy">{activeHotspot.rationale}</p>
            <div className="sb-lab-fieldnote-foot">
              Klik catatan kertas di kiri/kanan untuk menggerakkan isi layar ponsel.
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
