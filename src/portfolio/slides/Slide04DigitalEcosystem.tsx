import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  FolderLock,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Video,
} from 'lucide-react';
import {
  DIGITAL_ECOSYSTEM_CHANNELS,
  KEYNOTE_ASSETS,
  getVerifiedArticlePortfolio,
  type EcosystemChannelConfig,
  type EcosystemChannelId,
} from '../portfolioData';
import { siteConfig } from '../../data/siteConfig';
import type { SlideRenderProps } from './EditorialShared';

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
  isActive,
  liveArticles,
  onOpenLightbox,
}) => {
  const [selectedId, setSelectedId] = useState<EcosystemChannelId>('tiktok-shop');
  const [isOnline, setIsOnline] = useState<boolean>(() => getSafeOnlineStatus());
  const [embedStatus, setEmbedStatus] = useState<'idle' | 'loading' | 'loaded' | 'fallback'>('idle');
  const [driveFallback, setDriveFallback] = useState<boolean>(false);

  const activeIdx = Math.max(
    0,
    DIGITAL_ECOSYSTEM_CHANNELS.findIndex((c) => c.id === selectedId)
  );
  const activeChannel: EcosystemChannelConfig =
    DIGITAL_ECOSYSTEM_CHANNELS[activeIdx] || DIGITAL_ECOSYSTEM_CHANNELS[0];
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

  // Lazy-load official TikTok embed ONLY when Slide 04 is active and TikTok is selected
  useEffect(() => {
    if (!isActive || selectedId !== 'tiktok') {
      setEmbedStatus('idle');
      return;
    }
    if (!isOnline || !activeChannel.embedUrl) {
      setEmbedStatus('fallback');
      return;
    }
    setEmbedStatus('loading');
    const timeout = window.setTimeout(() => {
      setEmbedStatus((prev) => (prev === 'loading' ? 'fallback' : prev));
    }, 5200);
    return () => window.clearTimeout(timeout);
  }, [isActive, selectedId, isOnline, activeChannel.embedUrl]);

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
    if (activeChannel.id === 'tiktok') {
      return isOnline && (embedStatus === 'loading' || embedStatus === 'loaded')
        ? 'Live Embed'
        : 'Verified Visual Fallback';
    }
    if (activeChannel.id === 'blog') return 'Live Editorial Article Preview';
    return hasConfiguredUrl ? 'Live Document Preview' : 'Optional Document Preview';
  })();

  return (
    <div
      className={`sb-eco-exhibition theme-${stageTheme}`}
      data-interactive="true"
    >
      {/* Subtle Ambient Stage Aura on Midnight Navy */}
      <div className="sb-eco-aura" aria-hidden="true" />

      <div className="sb-eco-shell">
        {/* 1. Upper Slide Headline Across Full Exhibition Width */}
        <header className="sb-eco-top">
          <div className="kicker sb-eco-eyebrow">OUR DIGITAL ECOSYSTEM</div>
          <h2>
            <span className="maskword">
              <span style={{ '--i': 0 } as React.CSSProperties}>One brand.</span>
            </span>{' '}
            <span className="maskword">
              <span style={{ '--i': 1 } as React.CSSProperties}>
                <span className="sb-eco-accent-word">Many touchpoints.</span>
              </span>
            </span>
          </h2>
        </header>

        {/* 2. Large Horizontal Pastel Spotlight Stage (~88% content width) */}
        <section
          className={`sb-eco-stage theme-${stageTheme}`}
          aria-live="polite"
          aria-label={`Sorotan kanal ${activeChannel.name}`}
        >
          <div key={activeChannel.id} className="sb-eco-stage-grid">
            {/* Left Editorial Zone: Channel Provenance + Short Headline + 1 Lead + Single Primary CTA */}
            <div className="sb-eco-copy">
              <div className="sb-eco-provenance">
                <span>{activeChannel.no}</span>
                <span aria-hidden="true">·</span>
                <span>{activeChannel.name}</span>
                <span aria-hidden="true">·</span>
                <span>{provenanceLabel}</span>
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

            {/* Right Immersive Channel Preview (Domain-Native, Zero Forced Smartphone Chrome) */}
            <div className="sb-eco-media">
              {activeChannel.id === 'tiktok-shop' && (
                <ShopPhotographyPreview
                  channel={activeChannel}
                  onOpenLightbox={onOpenLightbox}
                />
              )}

              {activeChannel.id === 'tiktok' && (
                <TikTokVerticalPreview
                  channel={activeChannel}
                  embedStatus={embedStatus}
                  isOnline={isOnline}
                  onLoaded={() => setEmbedStatus('loaded')}
                  onForceFallback={() => setEmbedStatus('fallback')}
                  onRetryEmbed={() =>
                    setEmbedStatus(isOnline && activeChannel.embedUrl ? 'loading' : 'fallback')
                  }
                />
              )}

              {activeChannel.id === 'blog' && (
                <BlogEditorialPreview
                  channel={activeChannel}
                  liveArticles={liveArticles}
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

        {/* 3. Horizontal 4-Channel Selector Strip Below Stage (Shared-Layout Active Indicator) */}
        <nav
          className="sb-eco-selectors"
          style={{ '--active-idx': activeIdx } as React.CSSProperties}
          aria-label="Pilih kanal ekosistem digital"
        >
          <span className="sb-eco-slider-bar" aria-hidden="true" />
          {DIGITAL_ECOSYSTEM_CHANNELS.map((ch) => {
            const isSelected = ch.id === selectedId;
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
                  {ch.optional && !ch.url.trim() && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Optional</span>
                    </>
                  )}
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

      <div className="sb-eco-shop-strip">
        {KEYNOTE_ASSETS.featuredProducts.map((prod) => (
          <button
            key={prod.slug}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox({
                title: prod.title,
                subtitle: `${prod.tag} · ${prod.weight} · ${prod.priceText}`,
                tier: 'verified',
                image: prod.image,
                bodyParagraphs: [
                  `SKU ${prod.title} dipasarkan sebagai lauk kering tabur MPASI stabil suhu ruang dengan harga eceran patuh MAP Momacy.`,
                ],
                metaPairs: [
                  { label: 'Kategori', value: prod.tag },
                  { label: 'Berat Bersih', value: prod.weight },
                  { label: 'Harga Resmi', value: prod.priceText },
                ],
              });
            }}
            className="sb-eco-shop-thumb"
          >
            <img src={prod.image} alt={prod.title} referrerPolicy="no-referrer" />
            <div className="sb-eco-shop-thumb-meta">
              <span className="sb-eco-thumb-name">{prod.title}</span>
              <span className="sb-eco-thumb-price">{prod.priceText}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 02. TikTok — Vertical Media Preview (Live Embed / Safe Fallback) ---------------- */
const TikTokVerticalPreview: React.FC<{
  channel: EcosystemChannelConfig;
  embedStatus: 'idle' | 'loading' | 'loaded' | 'fallback';
  isOnline: boolean;
  onLoaded: () => void;
  onForceFallback: () => void;
  onRetryEmbed: () => void;
}> = ({ channel, embedStatus, isOnline, onLoaded, onForceFallback, onRetryEmbed }) => {
  const showIframe =
    isOnline && Boolean(channel.embedUrl) && (embedStatus === 'loading' || embedStatus === 'loaded');

  return (
    <div className="sb-eco-tiktok-stage">
      <div className="sb-eco-vertical-frame">
        {showIframe ? (
          <>
            <iframe
              src={channel.embedUrl}
              title={`Official TikTok Embed ${siteConfig.contact.tiktok}`}
              loading="lazy"
              allow="encrypted-media;"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={onLoaded}
              onError={onForceFallback}
              className="sb-eco-vertical-iframe"
            />
            {embedStatus === 'loading' && (
              <div className="sb-eco-vertical-loading">
                <Sparkles className="w-5 h-5 animate-pulse" aria-hidden="true" />
                <span>Memuat official TikTok embed...</span>
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onForceFallback();
              }}
              className="sb-eco-vertical-toggle"
            >
              Lihat Visual Fallback
            </button>
          </>
        ) : (
          <div className="sb-eco-vertical-fallback">
            <img
              src={channel.fallbackImage || KEYNOTE_ASSETS.bikinWaktuMakanSeru}
              alt={`Pratinjau vertikal TikTok ${siteConfig.contact.tiktok}`}
              referrerPolicy="no-referrer"
            />
            <div className="sb-eco-vertical-scrim" />
            <div className="sb-eco-vertical-caption">
              <div className="sb-eco-vertical-meta">
                <Video className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{siteConfig.contact.tiktok}</span>
                <span aria-hidden="true">·</span>
                <span>{!isOnline ? 'Offline Fallback' : 'Verified Visual'}</span>
              </div>
              <h4>Demo Tekstur MPASI &amp; Sesi LIVE Interaktif</h4>
              {isOnline && channel.embedUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRetryEmbed();
                  }}
                  className="sb-eco-retry-btn"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Coba Muat Live Embed</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 03. Blog Edukasi — Editorial Article Spread ---------------- */
const BlogEditorialPreview: React.FC<{
  channel: EcosystemChannelConfig;
  liveArticles: SlideRenderProps['liveArticles'];
  onOpenLightbox: SlideRenderProps['onOpenLightbox'];
}> = ({ channel, liveArticles, onOpenLightbox }) => {
  const articles = getVerifiedArticlePortfolio(liveArticles).slice(0, 3);
  const [leadArticle, ...secondaryArticles] = articles;

  const openArticle = (art: (typeof articles)[number], thumb: string) => {
    const dateLabel = art.publishedDate || 'Terbit Resmi';
    const wordLabel = art.wordCount ? `${art.wordCount} kata` : undefined;
    onOpenLightbox({
      title: art.title,
      subtitle: `${art.category} · ${dateLabel} · /artikel/${art.slug}`,
      tier: 'verified',
      image: thumb,
      bodyParagraphs: [
        art.excerpt,
        `Tautan kanonikal: ${siteConfig.siteUrl}/artikel/${art.slug}`,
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
              leadArticle.coverImage || channel.fallbackImage || KEYNOTE_ASSETS.editorialKitchen
            );
          }}
          className="sb-eco-blog-lead"
        >
          <div className="sb-eco-blog-lead-img">
            <img
              src={leadArticle.coverImage || channel.fallbackImage || KEYNOTE_ASSETS.editorialKitchen}
              alt={leadArticle.title}
              referrerPolicy="no-referrer"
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
            const thumb = art.coverImage || channel.fallbackImage || KEYNOTE_ASSETS.editorialKitchen;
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
                <img src={thumb} alt={art.title} referrerPolicy="no-referrer" />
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
