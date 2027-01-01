import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  FolderLock,
  RotateCw,
  ShoppingBag,
} from 'lucide-react';
import {
  DIGITAL_ECOSYSTEM_CHANNELS,
  KEYNOTE_ASSETS,
  getVerifiedArticlePortfolio,
  type EcosystemChannelConfig,
  type EcosystemChannelId,
} from '../portfolioData';
import { siteConfig } from '../../data/siteConfig';
import { resolveArticleCoverImage } from '../../data/articleStockImages';
import { ResilientArticleImage } from '../../components/ui/ResilientArticleImage';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

type StageTheme = 'pink' | 'blue' | 'cream' | 'lavender';

const STAGE_THEME_MAP: Record<EcosystemChannelId, StageTheme> = {
  'tiktok-shop': 'pink',
  tiktok: 'blue',
  blog: 'cream',
  'google-drive': 'lavender',
};

const CONCISE_CHANNEL_LEAD: Record<EcosystemChannelId, string> = {
  'tiktok-shop':
    'Etalase niaga langsung untuk 24 SKU kering stabil suhu ruang dengan harga patuh Anti-Dumping MAP Momacy.',
  tiktok:
    'Video edukasi tekstur MPASI dan sesi TikTok LIVE interaktif untuk menjawab keraguan makan orang tua.',
  blog:
    'Jurnal edukasi MPASI berbasis rujukan IDAI/WHO yang terhubung langsung ke feed terbit aplikasi dan SKU relevan.',
  'google-drive':
    'Ruang kolaborasi dokumen dan arsip bukti tim yang hanya aktif setelah tautan berizin dikonfigurasi.',
};

function getSafeOnlineStatus(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

/**
 * SLIDE 04 — Digital Ecosystem Spotlight (Creative Agency Exhibition Composition)
 * Top full-width headline · Large horizontal pastel spotlight stage (~88% width) · Horizontal 4-channel selector rail below.
 */
export const Slide04DigitalEcosystem: React.FC<SlideRenderProps> = ({
  liveArticles,
  isLiveArticles = false,
  onOpenLightbox,
}) => {
  const visibleChannels = useMemo(
    () =>
      DIGITAL_ECOSYSTEM_CHANNELS.filter((ch) => !ch.optional || Boolean(ch.url.trim())),
    []
  );
  const [selectedId, setSelectedId] = useSyncedState<EcosystemChannelId>(
    'selectedChannelId',
    visibleChannels[0]?.id ?? 'tiktok'
  );
  const [isOnline, setIsOnline] = useState<boolean>(() => getSafeOnlineStatus());
  const [driveFallback, setDriveFallback] = useState<boolean>(false);

  const activeIdx = Math.max(
    0,
    visibleChannels.findIndex((c) => c.id === selectedId)
  );
  const activeChannel: EcosystemChannelConfig =
    visibleChannels[activeIdx] || visibleChannels[0];
  const stageTheme: StageTheme = STAGE_THEME_MAP[activeChannel.id];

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

  const handleSelectChannel = (
    e: React.MouseEvent<HTMLButtonElement>,
    id: EcosystemChannelId
  ) => {
    e.stopPropagation();
    setSelectedId(id);
    if (id === 'google-drive') {
      setDriveFallback(false);
    }
  };

  const hasConfiguredUrl = Boolean(activeChannel.url.trim());

  const provenanceLabel = (() => {
    if (activeChannel.id === 'tiktok-shop') return 'Catalog Preview';
    if (activeChannel.id === 'tiktok') return 'Account & Feed Preview';
    if (activeChannel.id === 'blog') {
      return isLiveArticles
        ? `Live CMS Feed (${liveArticles.length} artikel)`
        : `Arsip Bundled (${liveArticles.length} artikel)`;
    }
    return hasConfiguredUrl ? 'Live Document Preview' : 'Optional Document Preview';
  })();

  const headlinePrefix =
    visibleChannels.length === 3 ? 'Three Channels' : 'Four Channels';

  const RHYTHM_STEPS = useMemo(
    () =>
      visibleChannels.map((ch) => ({
        id: ch.id,
        step: ch.no,
        label: ch.journeyStep || ch.name,
        channelName: ch.name,
      })),
    [visibleChannels]
  );

  return (
    <div
      className={`sb-eco-exhibition theme-${stageTheme}`}
      data-interactive="true"
    >
      {/* Brand Rhythm (Opsi B): Single organic flowing curved ribbon in upper-right */}
      <svg
        className="sb-eco-rhythm-ribbon"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMaxYMin slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sbEcoRibbonGrad" x1="10%" y1="0%" x2="92%" y2="85%">
            <stop offset="0%" stopColor="#BCE4F4" stopOpacity="0.85" />
            <stop offset="56%" stopColor="#D9D4E6" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FCC4C4" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        <path
          d="M930 -40 C1030 92, 1140 162, 1272 198 C1368 224, 1432 288, 1485 388 L1485 208 C1424 128, 1344 76, 1234 52 C1132 30, 1068 -8, 1032 -40 Z"
          fill="url(#sbEcoRibbonGrad)"
          opacity="0.62"
        />
      </svg>

      <div className="sb-eco-shell">
        {/* 1. Upper Slide Headline Across Full Exhibition Width */}
        <header className="sb-eco-top sb-eco-top-with-flow">
          <div>
            <h2>
              <span className="maskword">
                <span style={{ '--i': 0 } as React.CSSProperties}>{headlinePrefix}</span>
              </span>{' '}
              <span className="maskword">
                <span style={{ '--i': 1 } as React.CSSProperties}>
                  <span className="sb-eco-accent-word">Sharing One Rhythm</span>
                </span>
              </span>
            </h2>
          </div>

          <div className="sb-eco-flow-rail" aria-label="Alur ekosistem Discovery ke Purchase">
            {RHYTHM_STEPS.map((st, idx) => {
              const isCurrent = activeChannel.id === st.id;
              return (
                <React.Fragment key={st.id}>
                  <button
                    type="button"
                    onClick={(e) => handleSelectChannel(e, st.id)}
                    className={`sb-eco-flow-step ${isCurrent ? 'is-active' : ''}`}
                    aria-pressed={isCurrent}
                  >
                    <span className="sb-eco-flow-no">{st.step}</span>
                    <span className="sb-eco-flow-label">{st.label}</span>
                  </button>
                  {idx < RHYTHM_STEPS.length - 1 && (
                    <span className="sb-eco-flow-arrow" aria-hidden="true">→</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </header>

        {/* 2. Large Horizontal Pastel Spotlight Stage (~88% content width) */}
        <section
          className={`sb-eco-stage theme-${stageTheme} ${activeChannel.id === 'tiktok' ? 'is-tiktok' : ''}`}
          aria-live="polite"
          aria-label={`Sorotan kanal ${activeChannel.name}`}
        >
          <div
            key={activeChannel.id}
            className={`sb-eco-stage-grid sb-eco-stage-enter ${activeChannel.id === 'tiktok' ? 'is-tiktok' : ''}`}
          >
            {/* Left Editorial Zone: Channel Provenance + Short Headline + 1 Lead + Single Primary CTA */}
            <div className="sb-eco-copy">
              <div className="sb-eco-provenance">
                <span>{activeChannel.no}</span>
                <span aria-hidden="true">·</span>
                <span>{activeChannel.name}</span>
                <span aria-hidden="true">·</span>
                <span className="sb-eco-prov-chip">{provenanceLabel}</span>
              </div>

              <h3 className="sb-eco-channel-title">
                <span className="sb-eco-mask-line">{activeChannel.tagline}</span>
              </h3>

              <p className="sb-eco-lead">{CONCISE_CHANNEL_LEAD[activeChannel.id]}</p>

              <div className="sb-eco-actions">
                {hasConfiguredUrl ? (
                  <a
                    href={activeChannel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="sb-eco-primary-cta"
                  >
                    <span>{activeChannel.ctaLabel}</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="sb-eco-unconfigured-note">
                    Opsional — tautan resmi belum diisi pada konfigurasi kanal.
                  </p>
                )}
              </div>
            </div>

            {/* Right Immersive Channel Preview */}
            <div className="sb-eco-media">
              {activeChannel.id === 'tiktok-shop' && (
                <ShopPhotographyPreview
                  channel={activeChannel}
                  onOpenLightbox={onOpenLightbox}
                />
              )}

              {activeChannel.id === 'tiktok' && (
                <TikTokOfficialEmbed
                  channel={activeChannel}
                  isOnline={isOnline}
                />
              )}

              {activeChannel.id === 'blog' && (
                <BlogEditorialPreview
                  channel={activeChannel}
                  liveArticles={liveArticles}
                  isLiveArticles={isLiveArticles}
                  onOpenLightbox={onOpenLightbox}
                />
              )}

              {activeChannel.id === 'google-drive' && (
                <DriveDocumentPreview
                  channel={activeChannel}
                  isOnline={isOnline}
                  useFallback={driveFallback}
                  onToggleFallback={() => setDriveFallback((v) => !v)}
                />
              )}
            </div>
          </div>
        </section>

        {/* 3. Horizontal Dynamic Channel Selector Strip Below Stage */}
        <nav
          className="sb-eco-selectors"
          style={
            {
              '--active-idx': activeIdx,
              '--tab-count': visibleChannels.length,
            } as React.CSSProperties
          }
          aria-label="Pilih kanal ekosistem digital"
        >
          <span className="sb-eco-slider-bar" aria-hidden="true" />
          {visibleChannels.map((ch) => {
            const isSelected = activeChannel.id === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={(e) => handleSelectChannel(e, ch.id)}
                aria-current={isSelected ? 'true' : undefined}
                className={`sb-eco-tab ${isSelected ? 'is-selected' : ''} theme-${STAGE_THEME_MAP[ch.id]}`}
              >
                <span className="sb-eco-tab-meta">
                  <span>{ch.no}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ch.name}</span>
                </span>
                <span className="sb-eco-tab-tag">{ch.tagline}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

/* ---------------- 01. TikTok Shop — Product Photography Composition ---------------- */
const ShopPhotographyPreview: React.FC<{
  channel: EcosystemChannelConfig;
  onOpenLightbox: SlideRenderProps['onOpenLightbox'];
}> = ({ channel, onOpenLightbox }) => {
  const heroImg = channel.fallbackImage || KEYNOTE_ASSETS.paketBundlingShowcase;

  return (
    <div className="sb-eco-shop-stage">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenLightbox({
            title: 'Etalase TikTok Shop — 24 SKU Kering & Bundling',
            subtitle: `Catalog Preview · ${siteConfig.purchaseSettings.tiktokShopUsername}`,
            tier: 'verified',
            image: heroImg,
            bodyParagraphs: [
              'Seluruh produk kering SobatBunda (10 varian Kremesan 8M+ dan 2 varian Abon 6M+ dalam kemasan 80 g dan 100 g) mematuhi Anti-Dumping MAP produsen Momacy.',
              'Penghematan hingga 14–15% difokuskan melalui 6 Paket Bundling resmi tanpa merusak harga satuan.',
            ],
            metaPairs: [
              { label: 'Handle Toko', value: siteConfig.purchaseSettings.tiktokShopUsername },
              { label: 'Total Katalog', value: '12 Varian / 24 SKU Kering' },
              { label: 'Jenis Pratinjau', value: 'Catalog Preview & Foto Produk' },
            ],
          });
        }}
        className="sb-eco-shop-hero-frame"
      >
        <img
          src={heroImg}
          alt="Fotografi produk kering dan bundling SobatBunda untuk TikTok Shop"
          referrerPolicy="no-referrer"
        />
        <span className="sb-eco-frame-caption">
          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Paket Bundling &amp; 24 SKU Kering</span>
        </span>
      </button>

      <div className="sb-eco-shop-strip" aria-label="Contoh varian unggulan">
        {KEYNOTE_ASSETS.featuredProducts.map((prod) => (
          <div key={prod.slug} className="sb-eco-shop-thumb">
            <img src={prod.image} alt={prod.title} referrerPolicy="no-referrer" />
            <div className="sb-eco-shop-thumb-meta">
              <span className="sb-eco-thumb-name">{prod.title}</span>
              <span className="sb-eco-thumb-price">{prod.priceText}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 02. TikTok — Official Creator Profile Embed ---------------- */
const NATIVE_TIKTOK_WIDTH = 540;

declare global {
  interface Window {
    tiktokEmbed?: {
      lib?: {
        render?: (elements?: Element[]) => void;
      };
    };
  }
}

const TikTokOfficialEmbed: React.FC<{
  channel: EcosystemChannelConfig;
  isOnline: boolean;
}> = ({ channel, isOnline }) => {
  const [embedState, setEmbedState] = useState<'loading' | 'loaded' | 'error'>(() =>
    isOnline ? 'loading' : 'error'
  );
  const [retryCount, setRetryCount] = useState<number>(0);
  const [fitMetrics, setFitMetrics] = useState<{
    fitW: number;
    fitH: number;
    scale: number;
  }>({
    fitW: NATIVE_TIKTOK_WIDTH,
    fitH: 480,
    scale: 1,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const scalerRef = useRef<HTMLDivElement | null>(null);
  const blockquoteRef = useRef<HTMLQuoteElement | null>(null);

  const recalculateScale = useCallback(() => {
    const stageEl = stageRef.current;
    const scalerEl = scalerRef.current;
    if (!stageEl || !scalerEl) return;

    const availW = Math.max(200, stageEl.clientWidth - 8);
    const availH = Math.max(180, stageEl.clientHeight - 8);

    const iframeEl = scalerEl.querySelector('iframe');
    const iframeHeight = iframeEl ? Math.ceil(iframeEl.offsetHeight || iframeEl.clientHeight) : 0;
    const natW = Math.max(NATIVE_TIKTOK_WIDTH, scalerEl.scrollWidth || NATIVE_TIKTOK_WIDTH);
    const natH = Math.max(scalerEl.scrollHeight || 0, iframeHeight, 420);

    const nextScale = Math.min(1, availW / natW, availH / natH);
    const roundedScale = Number(nextScale.toFixed(4));
    const nextFitW = Math.round(natW * roundedScale);
    const nextFitH = Math.round(natH * roundedScale);

    setFitMetrics((prev) => {
      if (
        Math.abs(prev.scale - roundedScale) < 0.002 &&
        Math.abs(prev.fitW - nextFitW) <= 1 &&
        Math.abs(prev.fitH - nextFitH) <= 1
      ) {
        return prev;
      }
      return { fitW: nextFitW, fitH: nextFitH, scale: roundedScale };
    });
  }, []);

  useEffect(() => {
    if (!isOnline) {
      setEmbedState('error');
      return;
    }

    let cancelled = false;
    setEmbedState('loading');

    const blockquoteEl = blockquoteRef.current;
    if (!blockquoteEl) return;

    // Reset blockquote clean state in case a previous embed run partially mutated it
    blockquoteEl.querySelectorAll('iframe').forEach((node) => node.remove());

    let iframeObserver: ResizeObserver | null = null;
    const attachIframeListeners = (iframe: HTMLIFrameElement) => {
      setEmbedState('loaded');
      recalculateScale();
      iframe.addEventListener('load', recalculateScale);
      if (typeof ResizeObserver !== 'undefined') {
        iframeObserver?.disconnect();
        iframeObserver = new ResizeObserver(recalculateScale);
        iframeObserver.observe(iframe);
      }
    };

    const mutObserver = new MutationObserver(() => {
      const iframe = blockquoteEl.querySelector('iframe');
      if (iframe && !cancelled) {
        attachIframeListeners(iframe);
      }
    });
    mutObserver.observe(blockquoteEl, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'height', 'width'],
    });

    // Remove previous TikTok embed script so mounting blockquote hydrates cleanly
    document
      .querySelectorAll('script[src*="tiktok.com/embed.js"]')
      .forEach((s) => s.parentNode?.removeChild(s));

    const script = document.createElement('script');
    script.src = 'https://www.tiktok.com/embed.js';
    script.async = true;

    const triggerLibRenderIfNeeded = () => {
      if (cancelled) return;
      const hasIframe = Boolean(blockquoteEl.querySelector('iframe'));
      if (!hasIframe && window.tiktokEmbed?.lib?.render) {
        try {
          window.tiktokEmbed.lib.render([blockquoteEl]);
        } catch {
          // Ignore hydration exceptions; timeout handles error state
        }
      }
    };

    script.onload = () => {
      window.setTimeout(triggerLibRenderIfNeeded, 120);
    };

    script.onerror = () => {
      if (!cancelled) setEmbedState('error');
    };

    document.body.appendChild(script);

    const fallbackTimer = window.setTimeout(() => {
      if (cancelled) return;
      const iframe = blockquoteEl.querySelector('iframe');
      if (!iframe) {
        setEmbedState('error');
      } else {
        attachIframeListeners(iframe);
      }
    }, 4500);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      mutObserver.disconnect();
      iframeObserver?.disconnect();
    };
  }, [isOnline, retryCount, recalculateScale]);

  useEffect(() => {
    recalculateScale();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', recalculateScale);
      return () => window.removeEventListener('resize', recalculateScale);
    }

    const observer = new ResizeObserver(recalculateScale);
    if (stageRef.current) observer.observe(stageRef.current);
    if (scalerRef.current) observer.observe(scalerRef.current);
    window.addEventListener('resize', recalculateScale);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', recalculateScale);
    };
  }, [recalculateScale, embedState]);

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRetryCount((n) => n + 1);
  };

  return (
    <div ref={stageRef} className="sb-eco-tiktok-stage">
      {embedState === 'error' ? (
        <div className="sb-eco-tiktok-fallback" role="region" aria-label="Pratinjau lokal profil TikTok SobatBunda">
          <div className="sb-eco-tiktok-fallback-media">
            <img
              src={channel.fallbackImage || KEYNOTE_ASSETS.bikinWaktuMakanSeru}
              alt="Dokumentasi visual kanal TikTok SobatBunda"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="sb-eco-tiktok-fallback-body">
            <div className="sb-eco-tiktok-fallback-meta">
              <strong>{siteConfig.contact.tiktok}</strong>
              <span aria-hidden="true">·</span>
              <span>Pratinjau Lokal</span>
            </div>
            <p>
              Embed langsung tiktok.com dibatasi koneksi/browser saat ini. Profil resmi dapat dibuka lewat tombol <strong>{channel.ctaLabel}</strong> di sebelah kiri.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="sb-eco-retry-btn"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Coba Embed Langsung</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {embedState === 'loading' && (
            <div className="sb-eco-tiktok-loading" role="status">
              <span>Memuat profil resmi TikTok @sobatbunda.ofc…</span>
            </div>
          )}

          <div
            className={`sb-eco-tiktok-fit-box ${embedState === 'loaded' ? 'is-loaded' : ''}`}
            style={
              {
                '--tt-fit-w': `${fitMetrics.fitW}px`,
                '--tt-fit-h': `${fitMetrics.fitH}px`,
                '--tt-scale': String(fitMetrics.scale),
              } as React.CSSProperties
            }
          >
            <div ref={scalerRef} className="sb-eco-tiktok-scaler">
              <blockquote
                key={`tt-embed-${retryCount}`}
                ref={blockquoteRef}
                className="tiktok-embed"
                cite="https://www.tiktok.com/@sobatbunda.ofc"
                data-unique-id="sobatbunda.ofc"
                data-embed-type="creator"
                style={{
                  maxWidth: '560px',
                  minWidth: '288px',
                  width: `${NATIVE_TIKTOK_WIDTH}px`,
                  margin: 0,
                }}
              >
                <section>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://www.tiktok.com/@sobatbunda.ofc?refer=creator_embed"
                  >
                    @sobatbunda.ofc
                  </a>
                </section>
              </blockquote>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/* ---------------- 03. Blog Edukasi — Editorial Article Spread ---------------- */
export const BlogEditorialPreview: React.FC<{
  channel: EcosystemChannelConfig;
  liveArticles: SlideRenderProps['liveArticles'];
  isLiveArticles?: boolean;
  onOpenLightbox: SlideRenderProps['onOpenLightbox'];
}> = ({ channel, liveArticles, isLiveArticles = false, onOpenLightbox }) => {
  const articles = getVerifiedArticlePortfolio(liveArticles).slice(0, 3);
  const [leadArticle, ...secondaryArticles] = articles;

  const openArticle = (art: (typeof articles)[number], thumb: string) => {
    const dateLabel = art.publishedDate || 'Terbit Resmi';
    const wordLabel = art.wordCount ? `${art.wordCount} kata` : undefined;
    onOpenLightbox({
      title: art.title,
      subtitle: `${art.category} · ${dateLabel} · /artikel/${art.slug}`,
      tier: isLiveArticles ? 'verified' : 'conceptual',
      image: thumb,
      bodyParagraphs: [
        art.excerpt,
        `Sumber data: ${isLiveArticles ? 'CMS Live' : 'Arsip bundled bawaan (bukan hitungan live CMS)'} · ${siteConfig.siteUrl}/artikel/${art.slug}`,
      ],
      metaPairs: [
        { label: 'Kategori', value: art.category },
        { label: 'Penulis', value: art.author || 'Tim Editorial SobatBunda' },
        { label: 'Terbit', value: wordLabel ? `${dateLabel} (${wordLabel})` : dateLabel },
      ],
    });
  };

  return (
    <div className="sb-eco-blog-stage">
      {leadArticle && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openArticle(
              leadArticle,
              resolveArticleCoverImage(leadArticle.coverImage, leadArticle.category, leadArticle.slug)
            );
          }}
          className="sb-eco-blog-lead"
        >
          <div className="sb-eco-blog-lead-img">
            <ResilientArticleImage
              coverImage={leadArticle.coverImage}
              category={leadArticle.category}
              slug={leadArticle.slug}
              alt={leadArticle.coverImageAlt || leadArticle.title}
            />
          </div>
          <div className="sb-eco-blog-lead-copy">
            <div className="sb-eco-blog-meta">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{leadArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{leadArticle.publishedDate || 'Terbit Resmi'}</span>
            </div>
            <h4>{leadArticle.title}</h4>
            <p>{leadArticle.excerpt}</p>
          </div>
        </button>
      )}

      {secondaryArticles.length > 0 && (
        <div className="sb-eco-blog-secondary">
          {secondaryArticles.map((art) => {
            const thumb = resolveArticleCoverImage(art.coverImage, art.category, art.slug);
            return (
              <button
                key={art.slug}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openArticle(art, thumb);
                }}
                className="sb-eco-blog-row"
              >
                <ResilientArticleImage
                  coverImage={art.coverImage}
                  category={art.category}
                  slug={art.slug}
                  alt={art.coverImageAlt || art.title}
                />
                <div className="min-w-0 flex-1">
                  <div className="sb-eco-blog-meta">
                    <span>{art.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.publishedDate || 'Terbit Resmi'}</span>
                  </div>
                  <h5>{art.title}</h5>
                </div>
                <ArrowUpRight className="w-4 h-4 shrink-0 opacity-50" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------------- 04. Google Drive — Archival Document Preview ---------------- */
const DriveDocumentPreview: React.FC<{
  channel: EcosystemChannelConfig;
  isOnline: boolean;
  useFallback: boolean;
  onToggleFallback: () => void;
}> = ({ channel, isOnline, useFallback, onToggleFallback }) => {
  const configuredUrl = channel.url.trim();
  const embedTarget = (channel.embedUrl || configuredUrl).trim();

  if (configuredUrl && isOnline && !useFallback && embedTarget) {
    return (
      <div className="sb-eco-drive-sheet has-iframe">
        <iframe
          src={embedTarget}
          title="Pratinjau Dokumen Google Drive Tim SobatBunda"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="sb-eco-drive-iframe"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFallback();
          }}
          className="sb-eco-vertical-toggle"
        >
          Info Izin Akses
        </button>
      </div>
    );
  }

  return (
    <div className="sb-eco-drive-sheet">
      <div className="sb-eco-doc-header">
        <span className="sb-eco-doc-mark">
          {configuredUrl ? (
            <FileText className="w-5 h-5" aria-hidden="true" />
          ) : (
            <FolderLock className="w-5 h-5" aria-hidden="true" />
          )}
        </span>
        <div>
          <div className="sb-eco-doc-meta">
            <span>Google Drive Workspace</span>
            <span aria-hidden="true">·</span>
            <span>{configuredUrl ? 'Permission-Controlled' : 'Awaiting Folder URL'}</span>
          </div>
          <h4>
            {configuredUrl
              ? 'Folder Dokumen Tim SobatBunda Terhubung'
              : 'Arsip Kolaborasi & Bukti Pendukung'}
          </h4>
        </div>
      </div>

      <div className="sb-eco-doc-paper" aria-hidden="true">
        <div className="sb-eco-doc-line wide" />
        <div className="sb-eco-doc-line mid" />
        <div className="sb-eco-doc-line short" />
      </div>

      <p className="sb-eco-doc-note">
        {configuredUrl
          ? 'Akses dokumen mengikuti pengaturan izin Google Drive terkait. Gunakan tombol Open Channel di sebelah kiri untuk membuka berkas asli.'
          : 'Slot opsional ini menjaga kejujuran bukti akademik: tidak ada dokumen rekayasa yang ditampilkan sebelum URL folder berizin ditautkan di DIGITAL_ECOSYSTEM_CHANNELS.'}
      </p>
    </div>
  );
};
