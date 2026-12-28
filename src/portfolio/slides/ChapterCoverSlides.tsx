import React, { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  Package,
  Search,
  ShoppingBasket,
  Sparkles,
  Tv,
} from 'lucide-react';
import chapter1Bg from '../../assets/images/chapter1_studio_diorama_1798472997624.jpg';
import chapter2Bg from '../../assets/images/chapter2_shopping_diorama_1798473002041.jpg';
import chapter3Bg from '../../assets/images/chapter3_editorial_diorama_1798473004667.jpg';
import chapter4Bg from '../../assets/images/chapter4_broadcast_diorama_1798473004119.jpg';
import chapter5Bg from '../../assets/images/chapter5_strategy_diorama_1798473005894.jpg';
import momacyDailyMockupImg from '../../assets/images/momacy_daily_mockup_1798374165065.jpg';
import {
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
} from '../portfolioData';
import { OFFICIAL_SOBATBUNDA_LOGO_SRC } from './SlideWhySobatBunda';
import type { SlideRenderProps } from './EditorialShared';
import './chapterCovers.css';

const INTRO_STAGE_TIMINGS_MS = [850, 1800, 2800, 3800, 4700] as const;

function useTabHidden(): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  return hidden;
}

/**
 * Steps cleanly through choreography stages 0 -> 5 on every slide entry.
 * Cancels all timers immediately on deactivate/unmount to prevent overlapping
 * animations during rapid forward/backward navigation.
 */
function useChapterIntroStage(isActive: boolean, visitEpoch: number): number {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!isActive) {
      setStage(0);
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setStage(5);
      return;
    }

    setStage(0);
    const timers: number[] = [];
    // Brief first frame so transitions fire smoothly on slide mount
    const startTimer = window.setTimeout(() => setStage(1), 60);
    timers.push(startTimer);

    INTRO_STAGE_TIMINGS_MS.forEach((delay, idx) => {
      const targetStage = idx + 1;
      if (targetStage >= 2) {
        timers.push(window.setTimeout(() => setStage(targetStage), delay - 800));
      }
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActive, visitEpoch]);

  return stage;
}

const BRAND_SWATCHES = ['#BCE4F4', '#FCC4C4', '#FFF7E8', '#6B1F2B', '#052C65'] as const;

/* ==========================================================================
   CHAPTER I — UNUSUAL Creative Studio
   ========================================================================== */
export const Chapter1CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();

  return (
    <div
      className="sb-cc sb-cc-ch1 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div className="sb-cc-bg" aria-hidden="true">
        <img src={chapter1Bg} alt="" className="sb-cc-bg-img" />
        <div className="sb-cc-scrim" />
        <div className="sb-cc-lamp-glow" />
        <span
          className="sb-cc1-float-dot"
          style={{ width: 9, height: 9, background: '#FCC4C4', left: '44%', top: '20%', opacity: 0.7 }}
        />
        <span
          className="sb-cc1-float-dot"
          style={{ width: 7, height: 7, background: '#BCE4F4', right: '18%', top: '28%', opacity: 0.85, animationDelay: '1.8s' }}
        />
      </div>

      <header className="sb-cc-head reveal-late">
        <p className="sb-cc-kicker">Chapter I</p>
        <h2 className="sb-cc-title">Getting to Know SobatBunda</h2>
      </header>

      <div className="sb-cc-stage">
        {/* Decorative gentle hanging bunting accent */}
        <svg
          className="sb-cc1-bunting"
          width="170"
          height="28"
          viewBox="0 0 170 28"
          fill="none"
          aria-hidden="true"
        >
          <path d="M2 4Q85 18 168 4" stroke="#6B1F2B" strokeWidth="1.2" strokeOpacity="0.35" />
          <polygon points="18,9 34,11 25,24" fill="#BCE4F4" />
          <polygon points="50,12 66,13 57,26" fill="#FCC4C4" />
          <polygon points="82,13 98,13 90,26" fill="#FFF7E8" stroke="#6B1F2B" strokeOpacity="0.18" />
          <polygon points="114,12 130,10 123,24" fill="#BCE4F4" />
          <polygon points="144,8 158,6 152,20" fill="#FCC4C4" />
        </svg>

        {/* Stage 2: Five authentic team portraits slide into frames */}
        <div className="sb-cc1-portraits" aria-label="Tim UNUSUAL">
          {MEET_THE_TEAM_MEMBERS.map((member, idx) => (
            <div
              key={member.id}
              className={`sb-cc-prop sb-cc1-portrait ${stage >= 2 ? 'is-shown' : ''}`}
              style={
                {
                  transitionDelay: `${idx * 90}ms`,
                  '--tilt': `${idx % 2 === 0 ? -1.4 : 1.4}deg`,
                  '--sway-delay': `${idx * 0.4}s`,
                } as React.CSSProperties
              }
            >
              <div
                className="sb-cc1-portrait-frame"
                style={{ backgroundColor: member.frameBg }}
              >
                {member.photoSrc && (
                  <img
                    src={member.photoSrc}
                    alt={member.name}
                    loading="eager"
                  />
                )}
              </div>
              <span>{member.name.split(' ')[0]}</span>
            </div>
          ))}
        </div>

        {/* Stage 3: Official logo (static, undistorted) + brand palette + typography samples */}
        <div className="sb-cc1-brand-kit">
          <div
            className={`sb-cc-prop sb-cc-card-surface sb-cc1-logo-easel ${stage >= 3 ? 'is-shown' : ''}`}
          >
            <img
              src={OFFICIAL_SOBATBUNDA_LOGO_SRC}
              alt="Logo resmi SobatBunda"
            />
          </div>

          <div
            className={`sb-cc-prop sb-cc-card-surface sb-cc1-swatches ${stage >= 3 ? 'is-shown' : ''}`}
            style={{ transitionDelay: '120ms' }}
            aria-label="Palet warna SobatBunda"
          >
            <div className="sb-cc1-swatch-row">
              {BRAND_SWATCHES.map((hex) => (
                <span
                  key={hex}
                  className="sb-cc1-swatch"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>

          <div
            className={`sb-cc-prop sb-cc-card-surface sb-cc1-type-card ${stage >= 3 ? 'is-shown' : ''}`}
            style={{ transitionDelay: '220ms' }}
          >
            <strong>Fredoka</strong>
            <span>Plus Jakarta Sans</span>
          </div>
        </div>

        {/* Stage 4: Laptop opens showing actual SobatBunda homepage + channels */}
        <div className={`sb-cc1-laptop-zone ${stage >= 4 ? 'is-shown' : ''}`}>
          <div
            className={`sb-cc-prop sb-cc1-channels ${stage >= 4 ? 'is-shown' : ''}`}
            style={{ transitionDelay: '180ms' }}
          >
            <span className="sb-cc1-channel">TikTok</span>
            <span className="sb-cc1-channel">TikTok Shop</span>
            <span className="sb-cc1-channel">Blog</span>
          </div>
          <div className="sb-cc1-laptop-lid">
            <div className="sb-cc1-laptop-screen">
              <img
                src={KEYNOTE_ASSETS.heroBanner}
                alt="Beranda website SobatBunda"
              />
            </div>
          </div>
          <div className="sb-cc1-laptop-base" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   CHAPTER II — SobatBunda Miniature Shopping Town
   ========================================================================== */
export const Chapter2CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();

  const shelfProducts = [
    KEYNOTE_ASSETS.featuredProducts[0],
    KEYNOTE_ASSETS.featuredProducts[1],
    KEYNOTE_ASSETS.featuredProducts[2],
    {
      slug: 'abon-pack',
      title: 'Abon',
      image: KEYNOTE_ASSETS.abonPack,
    },
  ];

  const bundleProducts = KEYNOTE_ASSETS.featuredProducts.slice(0, 3);

  return (
    <div
      className="sb-cc sb-cc-ch2 theme-blue"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div className="sb-cc-bg" aria-hidden="true">
        <img src={chapter2Bg} alt="" className="sb-cc-bg-img" />
        <div className="sb-cc-scrim" />
        <div className="sb-cc-lamp-glow" />
        <div
          className="sb-cc2-cloud"
          style={{ width: 92, height: 28, left: '52%', top: '12%' }}
        />
        <div
          className="sb-cc2-cloud"
          style={{ width: 68, height: 22, left: '72%', top: '18%', animationDelay: '-6s' }}
        />
      </div>

      <header className="sb-cc-head reveal-late">
        <p className="sb-cc-kicker">Chapter II</p>
        <h2 className="sb-cc-title">Products &amp; Customers</h2>
      </header>

      <div className="sb-cc-stage">
        {/* Winding SVG customer journey curve */}
        <svg
          className="sb-cc2-path-svg"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 140 430 C 310 380, 460 440, 620 355 S 870 290, 960 390"
            stroke="#6B1F2B"
            strokeOpacity={stage >= 4 ? 0.55 : 0}
            strokeWidth="3"
            fill="none"
            className="sb-cc2-journey-dash"
            style={{ transition: 'stroke-opacity 0.6s ease' }}
          />
        </svg>

        {/* Stage 2: MOMACY product shelf populates */}
        <div
          className={`sb-cc-prop sb-cc-card-surface sb-cc2-shelf ${stage >= 2 ? 'is-shown' : ''}`}
        >
          <div className="sb-cc2-shelf-label">
            <span>Etalase MOMACY</span>
            <span>24 SKU</span>
          </div>
          <div className="sb-cc2-shelf-grid">
            {shelfProducts.map((item, idx) => (
              <div
                key={item.slug}
                className="sb-cc2-jar"
                style={{
                  transform: stage >= 2 ? 'scale(1)' : 'scale(0.84)',
                  transitionDelay: `${idx * 90}ms`,
                }}
              >
                <img src={item.image} alt={item.title} />
              </div>
            ))}
          </div>
        </div>

        {/* Stage 3: Sari & Zahra walk naturally into the storefront */}
        <div className="sb-cc2-personas">
          <div className={`sb-cc2-persona ${stage >= 3 ? 'is-shown' : ''}`}>
            <img src="/images/personas/sari.webp" alt="Persona Sari" />
            <span className="sb-cc2-persona-tag">Sari</span>
          </div>
          <div
            className={`sb-cc2-persona ${stage >= 3 ? 'is-shown' : ''}`}
            style={{ transitionDelay: '160ms' }}
          >
            <img src="/images/personas/zahra.webp" alt="Persona Zahra" />
            <span className="sb-cc2-persona-tag">Zahra</span>
          </div>
        </div>

        {/* Stage 4: Shopping basket glides along customer journey path */}
        <div
          className={`sb-cc2-basket ${stage >= 4 ? 'is-shown' : ''} ${stage >= 5 ? 'is-ambient' : ''}`}
          aria-hidden="true"
        >
          <ShoppingBasket className="w-7 h-7" strokeWidth={1.8} />
        </div>

        {/* Stage 5: Three products move into a bundling package */}
        <div
          className={`sb-cc-prop sb-cc-card-surface sb-cc2-bundle ${stage >= 5 ? 'is-shown' : ''}`}
        >
          <div className="sb-cc2-bundle-head">
            <span>Paket Bundling 3 Varian</span>
            <Package className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="sb-cc2-bundle-items">
            {bundleProducts.map((prod) => (
              <div key={prod.slug} className="sb-cc2-bundle-item">
                <img src={prod.image} alt={prod.title} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   CHAPTER III — SobatBunda Editorial Factory
   ========================================================================== */
export const Chapter3CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();

  const articleA = liveArticles?.[0];
  const articleB = liveArticles?.[1];

  const featuredTitle = articleA?.title || 'Panduan Menu MPASI Seimbang';
  const featuredImg = articleA?.coverImage || KEYNOTE_ASSETS.editorialKitchen;
  const secondTitle = articleB?.title || 'Tips Menghadapi Fase GTM';
  const secondImg = articleB?.coverImage || KEYNOTE_ASSETS.bikinWaktuMakanSeru;

  return (
    <div
      className="sb-cc sb-cc-ch3 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div className="sb-cc-bg" aria-hidden="true">
        <img src={chapter3Bg} alt="" className="sb-cc-bg-img" />
        <div className="sb-cc-scrim" />
        <div className="sb-cc-lamp-glow" />
      </div>

      <header className="sb-cc-head reveal-late">
        <p className="sb-cc-kicker">Chapter III</p>
        <h2 className="sb-cc-title">Content &amp; SEO</h2>
      </header>

      <div className="sb-cc-stage">
        {/* Subtle Google Search discovery indicator */}
        <div
          className={`sb-cc-prop sb-cc-card-surface sb-cc3-sheet-glide ${stage >= 4 ? 'is-shown' : ''}`}
          aria-hidden="true"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#6B1F2B]" />
          <span>Google Search · Notion CMS → /artikel</span>
        </div>

        {/* Connected Editorial Factory Pipeline */}
        <div className="sb-cc3-pipeline">
          {/* Station 1 — Keyword Research */}
          <div
            className={`sb-cc-prop sb-cc-card-surface sb-cc3-station ${stage >= 2 ? 'is-shown' : ''}`}
          >
            <div className="sb-cc3-station-tag">
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keyword Research</span>
            </div>
            <div className="sb-cc3-search-bar">
              <Search className="w-3.5 h-3.5 shrink-0 opacity-65" aria-hidden="true" />
              <span>menu mpasi 8 bulan</span>
            </div>
            <div className="sb-cc3-queries">
              <span>· cara mengatasi bayi GTM</span>
              <span>· lauk praktis tinggi protein</span>
            </div>
          </div>

          <div
            className={`sb-cc-prop sb-cc3-conveyor-track ${stage >= 2 ? 'is-shown' : ''}`}
            aria-hidden="true"
          />

          {/* Station 2 — Drafting & Editing / QC */}
          <div
            className={`sb-cc-prop sb-cc-card-surface sb-cc3-station ${stage >= 3 ? 'is-shown' : ''}`}
          >
            <div className="sb-cc3-station-tag">
              <span>Notion CMS · Drafting &amp; QC</span>
            </div>
            <div className="sb-cc3-draft">
              <img
                src={featuredImg}
                alt={featuredTitle}
                referrerPolicy="no-referrer"
              />
              <strong>{featuredTitle}</strong>
              <span
                className={`sb-cc3-qc-mark ${stage >= 4 ? 'is-ready' : ''}`}
                aria-label="Selesai pemeriksaan kualitas"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
              </span>
            </div>
          </div>

          <div
            className={`sb-cc-prop sb-cc3-conveyor-track ${stage >= 3 ? 'is-shown' : ''}`}
            aria-hidden="true"
          />

          {/* Station 3 — Published SobatBunda Blog */}
          <div
            className={`sb-cc-prop sb-cc-card-surface ${stage >= 5 ? 'is-shown' : ''}`}
            style={{ padding: 0, overflow: 'hidden' }}
          >
            <div className="sb-cc3-browser-bar">
              <span>sobatbunda.vercel.app/artikel</span>
            </div>
            <div className="sb-cc3-browser-body">
              <div className="sb-cc3-mini-post">
                <img
                  src={featuredImg}
                  alt={featuredTitle}
                  referrerPolicy="no-referrer"
                />
                <span>{featuredTitle}</span>
              </div>
              <div className="sb-cc3-mini-post">
                <img
                  src={secondImg}
                  alt={secondTitle}
                  referrerPolicy="no-referrer"
                />
                <span>{secondTitle}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   CHAPTER IV — Digital Marketing Broadcasting Studio (4 Connected Rooms)
   ========================================================================== */
export const Chapter4CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();

  return (
    <div
      className="sb-cc sb-cc-ch4 theme-navy"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div className="sb-cc-bg" aria-hidden="true">
        <img src={chapter4Bg} alt="" className="sb-cc-bg-img" />
        <div className="sb-cc-scrim" />
      </div>

      <header className="sb-cc-head is-center reveal-late">
        <p className="sb-cc-kicker">Chapter IV</p>
        <h2 className="sb-cc-title">Campaigns &amp; Performance</h2>
      </header>

      <div className="sb-cc-stage">
        <p className="sb-cc4-disclaimer">
          Visualisasi ilustratif alur kampanye — bukan data performa langsung.
        </p>

        {/* Restrained floating hearts above Room 1 once LIVE studio activates */}
        {stage >= 2 && (
          <div className="sb-cc4-hearts" aria-hidden="true">
            <Heart className="sb-cc4-heart w-4 h-4 fill-current" />
            <Heart className="sb-cc4-heart w-3.5 h-3.5 fill-current" />
            <Heart className="sb-cc4-heart w-3 h-3 fill-current" />
          </div>
        )}

        {/* Continuous animated data cable flowing across all 4 studio rooms */}
        <svg
          className="sb-cc4-cable-svg"
          viewBox="0 0 1000 22"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 0 11 L 1000 11"
            stroke="rgba(188, 228, 244, 0.28)"
            strokeWidth="3"
          />
          {stage >= 2 && (
            <path
              d="M 0 11 L 1000 11"
              stroke="#FCC4C4"
              strokeWidth="3"
              strokeLinecap="round"
              className="sb-cc4-pulse"
            />
          )}
        </svg>

        {/* Four visually connected rooms */}
        <div className="sb-cc4-rooms">
          {/* Room 1 — TikTok LIVE */}
          <div className={`sb-cc4-room is-pink ${stage >= 2 ? 'is-lit' : ''}`}>
            <div className="sb-cc4-room-num">Room 01</div>
            <h3 className="sb-cc4-room-title">TikTok LIVE</h3>
            <p className="sb-cc4-room-meta">
              Demo tekstur, ring light &amp; tanya jawab langsung bersama @sobatbunda.ofc.
            </p>
          </div>

          {/* Room 2 — TikTok Ads (ONLY paid advertising channel) */}
          <div className={`sb-cc4-room is-blue ${stage >= 3 ? 'is-lit' : ''}`}>
            <div className="sb-cc4-room-num">Room 02</div>
            <h3 className="sb-cc4-room-title">TikTok Ads</h3>
            <p className="sb-cc4-room-meta">
              Satu-satunya kanal iklan berbayar tim — materi kreatif &amp; evaluasi performa.
            </p>
            <div className="inline-flex items-center gap-1.5 mt-1.5 text-[11px] font-semibold text-[#BCE4F4]">
              <Tv className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Campaign Active</span>
            </div>
          </div>

          {/* Room 3 — Analytics (GSC & GA4 measurement only) */}
          <div className={`sb-cc4-room is-blue ${stage >= 4 ? 'is-lit' : ''}`}>
            <div className="sb-cc4-room-num">Room 03</div>
            <h3 className="sb-cc4-room-title">Analytics</h3>
            <p className="sb-cc4-room-meta">
              Google Search Console &amp; GA4 untuk mengukur visibilitas serta interaksi situs.
            </p>
            <svg
              className="sb-cc4-mini-wave"
              viewBox="0 0 180 28"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 22 C28 20, 42 8, 72 14 S122 24, 148 9 S170 6, 178 4"
                stroke="#BCE4F4"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>
          </div>

          {/* Room 4 — Seller Center */}
          <div className={`sb-cc4-room is-cream ${stage >= 5 ? 'is-lit' : ''}`}>
            <div className="sb-cc4-room-num">Room 04</div>
            <h3 className="sb-cc4-room-title">Seller Center</h3>
            <p className="sb-cc4-room-meta">
              Rekap pesanan, etalase, rating, dan tingkat retur resmi TikTok Shop.
            </p>
            <div className="sb-cc4-mini-parcel">
              <Package className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verifikasi bukti asli</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   CHAPTER V — Strategy Workshop
   ========================================================================== */
export const Chapter5CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();

  return (
    <div
      className="sb-cc sb-cc-ch5 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div className="sb-cc-bg" aria-hidden="true">
        <img src={chapter5Bg} alt="" className="sb-cc-bg-img" />
        <div className="sb-cc-scrim" />
        <div className="sb-cc-lamp-glow" />
      </div>

      <header className="sb-cc-head reveal-late">
        <p className="sb-cc-kicker">Chapter V</p>
        <h2 className="sb-cc-title">Evaluation &amp; Recommendations</h2>
      </header>

      <div className="sb-cc-stage">
        {/* Stage 3: Existing MOMACY vs MOMACY DAILY conceptual proposal */}
        <div
          className={`sb-cc-prop sb-cc-card-surface sb-cc5-brand-compare ${stage >= 3 ? 'is-shown' : ''}`}
        >
          <div className="sb-cc5-brand-compare-head">
            Identitas Saat Ini vs Konsep Usulan
          </div>
          <div className="sb-cc5-compare-grid">
            <div className="sb-cc5-brand-box">
              <img
                src="/images/portfolio/momacy-authentic-logo.png"
                alt="Logo asli MOMACY"
              />
              <small>MOMACY</small>
            </div>
            <span className="text-xs font-bold text-[#6B1F2B]" aria-hidden="true">
              →
            </span>
            <div className="sb-cc5-brand-box">
              <img
                src={momacyDailyMockupImg}
                alt="Mockup konseptual MOMACY DAILY"
                style={{ objectFit: 'cover', borderRadius: 6 }}
              />
              <small className="sb-cc5-concept-tag">MOMACY DAILY</small>
              <small style={{ fontWeight: 500, opacity: 0.72 }}>Konsep Usulan</small>
            </div>
          </div>
        </div>

        {/* Stage 1 & 2: Evaluation Board + Magnifying Glass */}
        <div
          className={`sb-cc-prop sb-cc-card-surface sb-cc5-eval-board ${stage >= 1 ? 'is-shown' : ''}`}
        >
          <div className="sb-cc5-brand-compare-head" style={{ marginBottom: 4 }}>
            Evaluasi Hambatan Proyek
          </div>
          <div className="sb-cc5-eval-list">
            <div className="sb-cc5-eval-row">
              <span>Traffic &amp; Discovery</span>
              <span className="sb-cc5-eval-status">Menunggu ekspor</span>
            </div>
            <div className="sb-cc5-eval-row">
              <span>Content &amp; Trust</span>
              <span className="sb-cc5-eval-status">Temuan parsial</span>
            </div>
            <div className="sb-cc5-eval-row">
              <span>Conversion &amp; Sales</span>
              <span className="sb-cc5-eval-status">Menunggu ekspor</span>
            </div>
          </div>

          {stage >= 2 && (
            <div className="sb-cc5-lens" aria-hidden="true">
              <Search className="w-4 h-4" strokeWidth={2.2} />
            </div>
          )}
        </div>

        {/* Stage 4 & 5: Recommendation Roadmap Cards */}
        <div
          className={`sb-cc-prop sb-cc5-roadmap ${stage >= 4 ? 'is-shown' : ''}`}
        >
          <div className="sb-cc5-rec-card">
            <span>01</span>
            <strong>Product &amp; Packaging</strong>
          </div>
          <div className="sb-cc5-rec-card">
            <span>02</span>
            <strong>Digital Ecosystem</strong>
          </div>
          <div className="sb-cc5-rec-card">
            <span>03</span>
            <strong>Sales &amp; Operations</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
