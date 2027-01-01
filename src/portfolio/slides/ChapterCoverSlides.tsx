import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Radio,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import chapter1Bg from '../../assets/images/chapter1_studio_refined_1798549052425.jpg';
import chapter2Bg from '../../assets/images/ch2/chapter2_storefront.webp';
import chapter2BundleImg from '../../assets/images/ch2/chapter2_bundle_filled.webp';
import momacyTeriNasiImg from '../../assets/images/ch2/momacy_teri_nasi.webp';
import momacyIkanKembungImg from '../../assets/images/ch2/momacy_ikan_kembung.webp';
import momacyIkanLeleImg from '../../assets/images/ch2/momacy_ikan_lele.webp';
import momacyDagingSapiImg from '../../assets/images/ch2/momacy_daging_sapi.webp';
import chapter3Bg from '../../assets/images/ch3/chapter3_editorial_studio.webp';
import chapter3NotionImg from '../../assets/images/ch3/chapter3_notion_cms.webp';
import artResponsiveFeedImg from '../../assets/images/art_responsive_feed_1792496237414.jpg';
import artNutrisiBesiImg from '../../assets/images/art_nutrisi_besi_1792496233809.jpg';
import artTeksturBayiImg from '../../assets/images/art_tekstur_bayi_1792496236196.jpg';
import artPaduPadanImg from '../../assets/images/artikel-ide-padu-padan.jpg';
import chapter4Bg from '../../assets/images/ch4/chapter4_marketing_city.webp';
import chapter5Bg from '../../assets/images/ch5/chapter5_brand_workshop.webp';
import momacyDailyMockupImg from '../../assets/images/momacy_daily_mockup_1798374165065.jpg';
import {
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
} from '../portfolioData';
import { OFFICIAL_SOBATBUNDA_LOGO_SRC } from './SlideWhySobatBunda';
import type { SlideRenderProps } from './EditorialShared';
import './chapterCovers.css';

// Main visual reveal completes within ~2.8–3.0s, followed by subtle ambient loops.
const INTRO_STAGE_TIMINGS_MS = [420, 920, 1480, 2080, 2720] as const;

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
    const startTimer = window.setTimeout(() => setStage(1), 60);
    timers.push(startTimer);

    INTRO_STAGE_TIMINGS_MS.forEach((delay, idx) => {
      const targetStage = idx + 1;
      if (targetStage >= 2) {
        timers.push(window.setTimeout(() => setStage(targetStage), delay));
      }
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActive, visitEpoch]);

  return stage;
}

const BRAND_SWATCHES = ['#BCE4F4', '#FCC4C4', '#FFF7E8', '#6B1F2B', '#052C65'] as const;

type QuadPoint = readonly [number, number];
type Quad = readonly [QuadPoint, QuadPoint, QuadPoint, QuadPoint];

/**
 * Computes exact CSS matrix3d() projective homography mapping rectangle (0,0)-(w,h)
 * onto destination quad [TL, TR, BR, BL] in 1376×768 world coordinates.
 */
function solveLinear8(a: number[][], b: number[]): number[] {
  const n = 8;
  const m = a.map((row, idx) => [...row, b[idx]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    [m[col], m[pivot]] = [m[pivot], m[col]];
    const div = m[col][col] || 1e-12;
    for (let c = col; c <= n; c++) m[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = m[r][col];
      for (let c = col; c <= n; c++) m[r][c] -= factor * m[col][c];
    }
  }
  return m.map((row) => row[n]);
}

function getQuadMatrix3d(w: number, h: number, dst: Quad): string {
  const src: Quad = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const a: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [sx, sy] = src[i];
    const [dx, dy] = dst[i];
    a.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    a.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }
  const [h00, h01, h02, h10, h11, h12, h20, h21] = solveLinear8(a, b);
  return `matrix3d(${h00},${h10},0,${h20},${h01},${h11},0,${h21},0,0,1,0,${h02},${h12},0,1)`;
}

// Measured 1376×768 world-coordinate quads verified against chapter1_studio_refined_1798549052425.jpg
const CH1_QUADS = {
  screen: [
    [770.2, 303.5],
    [860.9, 333.0],
    [843.3, 412.6],
    [753.6, 378.4],
  ] as Quad,
  logoSheet: [
    [615.0, 355.0],
    [688.94, 382.81],
    [647.64, 414.4],
    [573.69, 386.59],
  ] as Quad,
  typeCard: [
    [662.0, 421.0],
    [721.9, 443.53],
    [705.22, 456.29],
    [645.32, 433.76],
  ] as Quad,
  swatchStrip: [
    [733.0, 448.0],
    [794.78, 471.23],
    [778.09, 483.99],
    [716.32, 460.76],
  ] as Quad,
};

/**
 * Standardized face-size framing for all 5 team portraits (all source files are 1024×1536, 2:3)
 * inside square hanging polaroid windows, mapped onto exact left/right plaster wall quads.
 */
const CH1_POLAROID_LAYOUT: Record<
  string,
  { fx: string; fy: string; fs: number; quad: Quad; wallSide: 'left' | 'right' }
> = {
  'member-01': {
    fx: '53%',
    fy: '23.5%',
    fs: 1.58,
    quad: [
      [410.0, 168.0],
      [478.0, 140.46],
      [478.0, 218.46],
      [410.0, 246.0],
    ],
    wallSide: 'left',
  },
  'member-02': {
    fx: '49%',
    fy: '32%',
    fs: 2.1,
    quad: [
      [492.0, 198.0],
      [558.0, 171.27],
      [558.0, 241.27],
      [492.0, 268.0],
    ],
    wallSide: 'left',
  },
  'member-03': {
    fx: '49%',
    fy: '30%',
    fs: 1.84,
    quad: [
      [568.0, 206.0],
      [630.0, 180.89],
      [630.0, 252.89],
      [568.0, 278.0],
    ],
    wallSide: 'left',
  },
  'member-04': {
    fx: '51%',
    fy: '29%',
    fs: 1.84,
    quad: [
      [908.0, 174.0],
      [976.0, 200.52],
      [976.0, 278.52],
      [908.0, 252.0],
    ],
    wallSide: 'right',
  },
  'member-05': {
    fx: '50%',
    fy: '21%',
    fs: 1.52,
    quad: [
      [908.0, 280.0],
      [976.0, 306.52],
      [976.0, 384.52],
      [908.0, 358.0],
    ],
    wallSide: 'right',
  },
};

function useWorldScale(ref: React.RefObject<HTMLDivElement | null>, nativeWidth = 1376): number {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setScale(rect.width / nativeWidth);
    };
    sync();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', sync);
      return () => window.removeEventListener('resize', sync);
    }
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, nativeWidth]);

  return scale;
}

/* ==========================================================================
   CHAPTER I — UNUSUAL Creative Studio
   ========================================================================== */
export const Chapter1CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();
  const worldRef = useRef<HTMLDivElement | null>(null);
  const worldScale = useWorldScale(worldRef, 1376);

  const transforms = useMemo(
    () => ({
      screen: getQuadMatrix3d(320, 268, CH1_QUADS.screen),
      logoSheet: getQuadMatrix3d(264, 174, CH1_QUADS.logoSheet),
      typeCard: getQuadMatrix3d(240, 86, CH1_QUADS.typeCard),
      swatchStrip: getQuadMatrix3d(248, 84, CH1_QUADS.swatchStrip),
      polaroids: Object.fromEntries(
        Object.entries(CH1_POLAROID_LAYOUT).map(([id, cfg]) => [
          id,
          getQuadMatrix3d(132, 154, cfg.quad),
        ])
      ) as Record<string, string>,
    }),
    []
  );

  return (
    <div
      className="sb-cc sb-cc-ch1 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div ref={worldRef} className="sb-cc-world" aria-label="Studio kreatif SobatBunda">
        <img src={chapter1Bg} alt="" className="sb-cc-world-bg" />

        {/* Stage 1: Brass desk lamp breathes warm tungsten light onto oak desk */}
        <div className="sb-cc1-lamp-cone" aria-hidden="true" />
        <div className="sb-cc1-lamp-bulb" aria-hidden="true" />

        {/* Exact 1376×768 homography overlay layer scaled uniformly to match diorama pixels */}
        <div
          className="sb-cc1-plane"
          style={{ transform: `scale(${worldScale})` }}
        >
          {/* Stage 2: Five team portraits hung flush against left blue & right pink plaster walls */}
          <div className="sb-cc1-wall-gallery" aria-label="Tim UNUSUAL">
            {MEET_THE_TEAM_MEMBERS.map((member, idx) => {
              const cfg = CH1_POLAROID_LAYOUT[member.id];
              if (!cfg) return null;
              return (
                <div
                  key={member.id}
                  className="sb-cc1-quad-slot"
                  style={{ transform: transforms.polaroids[member.id] }}
                >
                  <figure
                    className={`sb-cc1-polaroid is-${cfg.wallSide}-wall ${stage >= 2 ? 'is-shown' : ''}`}
                    style={
                      {
                        transitionDelay: `${idx * 70}ms`,
                        '--fx': cfg.fx,
                        '--fy': cfg.fy,
                        '--fs': String(cfg.fs),
                      } as React.CSSProperties
                    }
                  >
                    <span className="sb-cc1-pin" aria-hidden="true" />
                    <div
                      className="sb-cc1-polaroid-window"
                      style={{ backgroundColor: member.frameBg }}
                    >
                      {member.photoSrc && (
                        <img
                          src={member.photoSrc}
                          alt={member.name}
                          className="sb-cc1-polaroid-img"
                          loading="eager"
                        />
                      )}
                      <span className="sb-cc1-polaroid-shade" aria-hidden="true" />
                    </div>
                    <figcaption>{member.name.split(' ')[0]}</figcaption>
                  </figure>
                </div>
              );
            })}
          </div>

          {/* Stage 3: Printed brand materials seated flush on the warm oak desk surface */}
          <div
            className="sb-cc1-quad-slot sb-cc1-logo-slot"
            style={{ transform: transforms.logoSheet }}
          >
            <div
              className={`sb-cc1-paper sb-cc1-logo-paper ${stage >= 3 ? 'is-shown' : ''}`}
            >
              <img
                src={OFFICIAL_SOBATBUNDA_LOGO_SRC}
                alt="Logo resmi SobatBunda"
                loading="eager"
              />
              <span className="sb-cc1-paper-light" aria-hidden="true" />
            </div>
          </div>

          <div
            className="sb-cc1-quad-slot sb-cc1-type-slot"
            style={{ transform: transforms.typeCard }}
          >
            <div
              className={`sb-cc1-paper sb-cc1-type-paper ${stage >= 3 ? 'is-shown' : ''}`}
              style={{ transitionDelay: '130ms' }}
            >
              <span className="sb-cc1-type-display">Fredoka</span>
              <span className="sb-cc1-type-body">Plus Jakarta Sans</span>
              <span className="sb-cc1-type-bars" aria-hidden="true" />
              <span className="sb-cc1-paper-light" aria-hidden="true" />
            </div>
          </div>

          <div
            className="sb-cc1-quad-slot sb-cc1-swatch-slot"
            style={{ transform: transforms.swatchStrip }}
          >
            <div
              className={`sb-cc1-paper sb-cc1-swatch-paper ${stage >= 3 ? 'is-shown' : ''}`}
              style={{ transitionDelay: '250ms' }}
              aria-label="Palet warna SobatBunda"
            >
              {BRAND_SWATCHES.map((hex) => (
                <span
                  key={hex}
                  className="sb-cc1-swatch-chip"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
              <span className="sb-cc1-paper-light" aria-hidden="true" />
            </div>
          </div>

          {/* Stage 4: Faithful SobatBunda homepage integrated inside the physical laptop bezel */}
          <div
            className="sb-cc1-quad-slot sb-cc1-screen-slot"
            style={{ transform: transforms.screen }}
          >
            <div
              className={`sb-cc1-mini-site ${stage >= 4 ? 'is-shown' : ''}`}
              aria-label="Beranda website SobatBunda"
            >
              <div className="sb-cc1-site-marquee">
                Gratis ongkir ke seluruh Indonesia · min. Rp120.000 ✦
              </div>
              <div className="sb-cc1-site-nav">
                <span className="sb-cc1-site-brand">SobatBunda</span>
                <span className="sb-cc1-site-links">
                  <b>Beranda</b> · Belanja · Blog
                </span>
                <span className="sb-cc1-site-cart">Tas (0)</span>
              </div>
              <div className="sb-cc1-site-hero">
                <img
                  src={KEYNOTE_ASSETS.heroBanner}
                  alt=""
                  loading="eager"
                />
                <div className="sb-cc1-site-scrim" aria-hidden="true" />
                <div className="sb-cc1-site-copy">
                  <strong>
                    Teman <em>kecil,</em>
                    <br />
                    petualangan besar
                    <br />
                    dimulai dari sini!
                  </strong>
                  <span>Pilihan MPASI praktis untuk momen kecil setiap harinya.</span>
                </div>
                <svg
                  className="sb-cc1-site-wave"
                  viewBox="0 0 320 20"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M0 10 Q20 0 40 10 T80 10 T120 10 T160 10 T200 10 T240 10 T280 10 T320 10 V20 H0 Z"
                    fill="#FFF7E8"
                  />
                </svg>
              </div>
              <div className="sb-cc1-site-cta-row">
                <span className="sb-cc1-site-btn-primary">Belanja Produk</span>
                <span className="sb-cc1-site-btn-ghost">Kenali SobatBunda</span>
              </div>
              <div className="sb-cc1-site-cats" aria-hidden="true">
                <span style={{ background: '#F3E8FF' }}>Kremesan</span>
                <span style={{ background: '#E3F5FC' }}>Abon</span>
                <span style={{ background: '#FFE8D6' }}>Paket</span>
                <span style={{ background: '#E2F7E1' }}>Semua</span>
              </div>
              <div className="sb-cc1-screen-glass" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      <div className="sb-cc-head-scrim" aria-hidden="true" />
      <header className="sb-cc-head">
        <p className="sb-cc-kicker">Chapter I</p>
        <h2 className="sb-cc-title">Getting to Know SobatBunda</h2>
        <p className="sb-cc-subline">TikTok · TikTok Shop · Blog</p>
      </header>
    </div>
  );
};

/* ==========================================================================
   CHAPTER II — SobatBunda Miniature Shopping Town
   ========================================================================== */
// Exact cream inner signboard quad measured on chapter2_storefront.webp (1376×768)
const CH2_SIGNBOARD_QUAD: Quad = [
  [708.7, 147.8],
  [1108.4, 140.7],
  [1108.4, 217.7],
  [708.7, 221.4],
];

// Physical unmodified MOMACY jars seated directly on the illuminated oak shelf TOP surfaces.
// `sink` cancels each WebP's exact transparent bottom padding so opaque glass pixels kiss the wood.
const CH2_SHELF_PRODUCTS = [
  // Left bay — Shelf 1 (top oak surface: y=386..390)
  { key: 'l1-1', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi', x: 896, y: 386, h: 26, sink: '4.6%', bay: 'left' },
  { key: 'l1-2', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung', x: 930, y: 388, h: 26, sink: '3.6%', bay: 'left' },
  { key: 'l1-3', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele', x: 964, y: 390, h: 26, sink: '3.1%', bay: 'left' },
  // Left bay — Shelf 2 (middle oak surface: y=417..421)
  { key: 'l2-1', img: momacyDagingSapiImg, alt: 'Kremesan Daging Sapi', x: 896, y: 417, h: 23, sink: '0%', bay: 'left' },
  { key: 'l2-2', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi', x: 930, y: 419, h: 25, sink: '4.6%', bay: 'left' },
  { key: 'l2-3', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung', x: 964, y: 421, h: 25, sink: '3.6%', bay: 'left' },
  // Left bay — Shelf 3 (lower oak surface: y=447..452)
  { key: 'l3-1', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele', x: 896, y: 447, h: 25, sink: '3.1%', bay: 'left' },
  { key: 'l3-2', img: momacyDagingSapiImg, alt: 'Kremesan Daging Sapi', x: 930, y: 449, h: 23, sink: '0%', bay: 'left' },
  { key: 'l3-3', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi', x: 964, y: 452, h: 25, sink: '4.6%', bay: 'left' },
  // Left bay — Lower wooden counter top surface (y=478..484, centered with oak lip visible in front)
  { key: 'l4-1', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung', x: 892, y: 478, h: 28, sink: '3.6%', bay: 'left' },
  { key: 'l4-2', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele', x: 922, y: 480, h: 28, sink: '3.1%', bay: 'left' },
  { key: 'l4-3', img: momacyDagingSapiImg, alt: 'Kremesan Daging Sapi', x: 952, y: 482, h: 25, sink: '0%', bay: 'left' },
  { key: 'l4-4', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi', x: 981, y: 484, h: 28, sink: '4.6%', bay: 'left' },
  // Right bay — Shelf 1 (top oak surface: y=394..396)
  { key: 'r1-1', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung', x: 1026, y: 394, h: 25, sink: '3.6%', bay: 'right' },
  { key: 'r1-2', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele', x: 1054, y: 396, h: 25, sink: '3.1%', bay: 'right' },
  // Right bay — Shelf 2 (middle oak surface: y=424..426)
  { key: 'r2-1', img: momacyDagingSapiImg, alt: 'Kremesan Daging Sapi', x: 1026, y: 424, h: 23, sink: '0%', bay: 'right' },
  { key: 'r2-2', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi', x: 1054, y: 426, h: 25, sink: '4.6%', bay: 'right' },
  // Right bay — Shelf 3 (lower oak surface: y=456..458)
  { key: 'r3-1', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung', x: 1026, y: 456, h: 25, sink: '3.6%', bay: 'right' },
  { key: 'r3-2', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele', x: 1054, y: 458, h: 25, sink: '3.1%', bay: 'right' },
  // Right bay — Lower wooden counter top surface (y=488..490)
  { key: 'r4-1', img: momacyDagingSapiImg, alt: 'Kremesan Daging Sapi', x: 1026, y: 488, h: 25, sink: '0%', bay: 'right' },
  { key: 'r4-2', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi', x: 1054, y: 490, h: 27, sink: '4.6%', bay: 'right' },
] as const;

export const Chapter2CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();
  const worldRef = useRef<HTMLDivElement | null>(null);
  const worldScale = useWorldScale(worldRef, 1376);

  const signTransform = useMemo(
    () => getQuadMatrix3d(400, 76, CH2_SIGNBOARD_QUAD),
    []
  );

  return (
    <div
      className="sb-cc sb-cc-ch2 theme-blue"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div ref={worldRef} className="sb-cc-world" aria-label="Kota belanja mini SobatBunda">
        <img src={chapter2Bg} alt="" className="sb-cc-world-bg" />

        {/* Stage 1: Lamppost warm glow + soft storefront window LED warmth */}
        <div className="sb-cc2-lamp-glow" aria-hidden="true" />
        <div className="sb-cc2-window-glow" aria-hidden="true" />

        {/* Exact 1376×768 homography overlay layer scaled uniformly with the diorama */}
        <div
          className="sb-cc2-plane"
          style={{ transform: `scale(${worldScale})` }}
        >
          {/* Official SobatBunda signboard logo locked flush inside the cream wooden fascia */}
          <div
            className="sb-cc2-signboard-slot"
            style={{ transform: signTransform }}
          >
            <div className={`sb-cc2-signboard ${stage >= 1 ? 'is-shown' : ''}`}>
              <img
                src={OFFICIAL_SOBATBUNDA_LOGO_SRC}
                alt="SobatBunda"
                className="sb-cc2-signboard-logo"
                loading="eager"
              />
              <span className="sb-cc2-signboard-shade" aria-hidden="true" />
            </div>
          </div>

          {/* Stage 2: Authentic physical MOMACY jars seated directly on wooden shelves */}
          <div
            className="sb-cc2-window-clip"
            aria-label="Rak produk MOMACY di etalase toko"
          >
            {CH2_SHELF_PRODUCTS.map((item, idx) => (
              <div
                key={item.key}
                className={`sb-cc2-shelf-jar ${stage >= 2 ? 'is-shown' : ''}`}
                style={
                  {
                    left: `${item.x}px`,
                    top: `${item.y}px`,
                    height: `${item.h}px`,
                    transitionDelay: `${(idx % 7) * 55 + Math.floor(idx / 7) * 85}ms`,
                    '--jar-sink': item.sink,
                  } as React.CSSProperties
                }
              >
                <span className="sb-cc2-jar-cast" aria-hidden="true" />
                <span className="sb-cc2-jar-shadow" aria-hidden="true" />
                <img
                  src={item.img}
                  alt={item.alt}
                  loading="eager"
                />
              </div>
            ))}
            <div className="sb-cc2-window-glass" aria-hidden="true" />
          </div>

          {/* Stage 4: Perspective-tapered cobblestone route following exact walkway plane to doorstep */}
          <svg
            className="sb-cc2-cobble-route"
            viewBox="0 0 1376 768"
            width="1376"
            height="768"
            aria-hidden="true"
          >
            <defs>
              <mask id="sbCc2RouteReveal">
                <path
                  d="M 848 742 C 880 704, 878 666, 822 644 C 776 626, 728 620, 724 606 C 722 592, 750 578, 784 566"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="14"
                  strokeLinecap="round"
                  pathLength={100}
                  className={`sb-cc2-route-mask ${stage >= 4 ? 'is-drawn' : ''}`}
                />
              </mask>
            </defs>
            <g mask="url(#sbCc2RouteReveal)">
              {/* Foreground curve (wider close to camera) */}
              <path
                d="M 848 742 C 880 704, 878 666, 822 644"
                stroke="#6B1F2B"
                strokeOpacity="0.52"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeDasharray="9 10"
                fill="none"
              />
              {/* Midground curve (medium scale sweeping smoothly into road fork) */}
              <path
                d="M 822 644 C 776 626, 728 620, 724 606"
                stroke="#6B1F2B"
                strokeOpacity="0.46"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="7 8.5"
                fill="none"
              />
              {/* Doorstep approach spur (finer scale up center of cobblestone spur) */}
              <path
                d="M 724 606 C 722 592, 750 578, 784 566"
                stroke="#6B1F2B"
                strokeOpacity="0.42"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeDasharray="5.5 7"
                fill="none"
              />
            </g>
            <circle
              cx="784"
              cy="566"
              r="3.4"
              fill="#6B1F2B"
              className={`sb-cc2-route-dot ${stage >= 4 ? 'is-shown' : ''}`}
            />
          </svg>

          {/* Stage 3: Original Sari & Zahra photos standing firmly on the cream plaza */}
          <div className="sb-cc2-street-personas">
            <figure
              className={`sb-cc2-street-person is-zahra ${stage >= 3 ? 'is-shown' : ''}`}
            >
              <span className="sb-cc2-person-cast" aria-hidden="true" />
              <span className="sb-cc2-person-ambient" aria-hidden="true" />
              <span className="sb-cc2-person-shadow" aria-hidden="true" />
              <img
                src="/images/personas/zahra.webp"
                alt="Persona Zahra"
                loading="eager"
              />
              <figcaption className="sb-cc2-person-label">Zahra</figcaption>
            </figure>

            <figure
              className={`sb-cc2-street-person is-sari ${stage >= 3 ? 'is-shown' : ''}`}
              style={{ transitionDelay: '130ms' }}
            >
              <span className="sb-cc2-person-cast" aria-hidden="true" />
              <span className="sb-cc2-person-ambient" aria-hidden="true" />
              <span className="sb-cc2-person-shadow" aria-hidden="true" />
              <img
                src="/images/personas/sari.webp"
                alt="Persona Sari"
                loading="eager"
              />
              <figcaption className="sb-cc2-person-label">Sari</figcaption>
            </figure>
          </div>

          {/* Stage 5: Single open kraft bundling box containing 3 genuine MOMACY jars */}
          <figure
            className={`sb-cc2-bundle-box ${stage >= 5 ? 'is-shown' : ''}`}
            aria-label="Paket bundling berisi 3 toples MOMACY"
          >
            <span className="sb-cc2-bundle-shadow" aria-hidden="true" />
            <span className="sb-cc2-bundle-cast" aria-hidden="true" />
            <img
              src={chapter2BundleImg}
              alt="Paket bundling terbuka berisi Kremesan Teri Nasi, Ikan Kembung, dan Ikan Lele MOMACY"
              loading="eager"
            />
          </figure>
        </div>
      </div>

      <div className="sb-cc-head-scrim" aria-hidden="true" />
      <header className="sb-cc-head">
        <p className="sb-cc-kicker">Chapter II</p>
        <h2 className="sb-cc-title">Products &amp; Customers</h2>
      </header>
    </div>
  );
};

/* ==========================================================================
   CHAPTER III — SobatBunda Editorial Studio (3 Connected Arched Rooms)
   ========================================================================== */
// Sub-pixel measured screen & corkboard quads on chapter3_editorial_studio.webp (1376×768)
const CH3_STUDIO_QUADS = {
  laptop: [
    [231.5, 393.2],
    [323.0, 387.4],
    [333.0, 461.0],
    [241.2, 469.5],
  ] as Quad,
  corkboard: [
    [449.5, 265.0],
    [521.0, 267.0],
    [521.0, 370.0],
    [450.5, 368.0],
  ] as Quad,
  notionMonitor: [
    [565.0, 289.0],
    [805.0, 289.0],
    [805.0, 422.0],
    [565.0, 422.0],
  ] as Quad,
  publishMonitor: [
    [965.0, 280.6],
    [1219.9, 273.3],
    [1220.1, 460.0],
    [965.0, 451.7],
  ] as Quad,
};

// Real curated SobatBunda keywords from PORTFOLIO_KEYWORD_MATRIX (no fabricated volume/CPC)
const CH3_KEYWORD_ROWS = [
  { kw: 'jadwal makan mpasi 6-12 bln', intent: 'How-To' },
  { kw: 'makanan tinggi zat besi bayi', intent: 'Info' },
  { kw: 'tekstur mpasi 8 bulan', intent: 'How-To' },
  { kw: 'menu mpasi 6 bln bb booster', intent: 'Recipe' },
] as const;

const CH3_REVIEW_CHECKLIST = [
  'Outline artikel',
  'Penulisan draf',
  'Review & finalisasi',
] as const;

const CH3_LOCAL_ARTICLE_COVERS: Record<string, string> = {
  'jadwal-makan-mpasi-bayi-6-12-bulan-sesuai-feeding-rules': artResponsiveFeedImg,
  'makanan-tinggi-zat-besi-mencegah-anemia-bayi': artNutrisiBesiImg,
  'cara-menaikkan-tekstur-mpasi-8-bulan-agar-tidak-tersedak': artTeksturBayiImg,
  'ide-padu-padan-taburan-kremesan-mpasi': artPaduPadanImg,
};

// Entrance choreography finishes within ~3.7s with zero continuous loops
const CH3_STAGE_TIMINGS_MS = [180, 680, 1500, 2650, 3650] as const;

function useEditorialStudioStage(isActive: boolean, visitEpoch: number): number {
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
    CH3_STAGE_TIMINGS_MS.forEach((delay, idx) => {
      timers.push(window.setTimeout(() => setStage(idx + 1), delay));
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActive, visitEpoch]);

  return stage;
}

function resolveStudioArticleImage(
  article: SlideRenderProps['liveArticles'] extends (infer T)[] | undefined ? T | undefined : undefined,
  fallbackImg: string
): string {
  if (!article) return fallbackImg;
  const localMatch = CH3_LOCAL_ARTICLE_COVERS[article.slug];
  if (article.source === 'notion' && article.coverImage && !article.coverImage.startsWith('/api/notion-image')) {
    return article.coverImage;
  }
  if (localMatch) return localMatch;
  if (article.coverImage?.startsWith('/')) return article.coverImage;
  return fallbackImg;
}

export const Chapter3CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
}) => {
  const stage = useEditorialStudioStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();
  const worldRef = useRef<HTMLDivElement | null>(null);
  const worldScale = useWorldScale(worldRef, 1376);

  const transforms = useMemo(
    () => ({
      laptop: getQuadMatrix3d(264, 212, CH3_STUDIO_QUADS.laptop),
      corkboard: getQuadMatrix3d(144, 206, CH3_STUDIO_QUADS.corkboard),
      notionMonitor: getQuadMatrix3d(480, 266, CH3_STUDIO_QUADS.notionMonitor),
      publishMonitor: getQuadMatrix3d(396, 276, CH3_STUDIO_QUADS.publishMonitor),
    }),
    []
  );

  const articleA = liveArticles?.[0];
  const articleB = liveArticles?.[1];

  const featuredTitle =
    articleA?.title || 'Jadwal Makan MPASI Bayi 6-12 Bulan Sesuai Feeding Rules IDAI';
  const featuredCategory = articleA?.category || 'Tips Bunda';
  const featuredImg = resolveStudioArticleImage(articleA, artResponsiveFeedImg);

  const secondTitle =
    articleB?.title || 'Makanan Tinggi Zat Besi untuk Mencegah Anemia Bayi 6-12 Bulan';
  const secondCategory = articleB?.category || 'Nutrisi Bayi';
  const secondImg = resolveStudioArticleImage(articleB, artNutrisiBesiImg);

  return (
    <div
      className="sb-cc sb-cc-ch3 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div
        ref={worldRef}
        className="sb-cc-world is-studio-fit"
        aria-label="SobatBunda Editorial Studio — Research, Editorial, dan Publishing"
      >
        <img
          src={chapter3Bg}
          alt="Diorama mini studio editorial SobatBunda dengan tiga ruang kerja terhubung"
          className="sb-cc-world-bg"
        />

        {/* Ambient tungsten pools lighting each room sequentially */}
        <div
          className={`sb-cc3-room-glow is-research ${stage >= 1 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc3-room-glow is-editorial ${stage >= 3 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc3-room-glow is-publishing ${stage >= 4 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />

        {/* Exact 1376×768 homography plane scaled uniformly with the miniature diorama */}
        <div
          className="sb-cc3-plane"
          style={{ transform: `scale(${worldScale})` }}
        >
          {/* AREA KIRI — RESEARCH: Real SobatBunda keyword research inside the laptop bezel */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.laptop }}
          >
            <div
              className={`sb-cc3-laptop-screen ${stage >= 1 ? 'is-shown' : ''}`}
              aria-label="Riset kata kunci SEO SobatBunda"
            >
              <div className="sb-cc3-lap-search">
                <Search className="sb-cc3-lap-icon" aria-hidden="true" />
                <span>riset keyword mpasi</span>
              </div>
              <div className="sb-cc3-lap-list">
                {CH3_KEYWORD_ROWS.map((row, idx) => (
                  <div
                    key={row.kw}
                    className={`sb-cc3-lap-row ${stage >= 2 ? 'is-shown' : ''}`}
                    style={{ transitionDelay: `${idx * 140}ms` }}
                  >
                    <Search className="sb-cc3-lap-row-icon" aria-hidden="true" />
                    <strong>{row.kw}</strong>
                    <span>{row.intent}</span>
                  </div>
                ))}
              </div>
              <div className="sb-cc3-screen-glass" aria-hidden="true" />
            </div>
          </div>

          {/* AREA TENGAH — EDITORIAL: Corkboard pinned with real featured images & drafting notes */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.corkboard }}
          >
            <div
              className={`sb-cc3-cork-items ${stage >= 3 ? 'is-shown' : ''}`}
              aria-label="Papan editorial berisi potongan gambar artikel asli SobatBunda"
            >
              <figure className="sb-cc3-pin-photo is-a">
                <span className="sb-cc3-tack is-pink" aria-hidden="true" />
                <img src={artResponsiveFeedImg} alt="" loading="eager" />
              </figure>
              <figure className="sb-cc3-pin-photo is-b">
                <span className="sb-cc3-tack is-blue" aria-hidden="true" />
                <img src={artNutrisiBesiImg} alt="" loading="eager" />
              </figure>
              <div className="sb-cc3-note is-pink">
                <span className="sb-cc3-tack is-navy" aria-hidden="true" />
                <span>Drafting</span>
              </div>
              <div className="sb-cc3-note is-cream">
                <span className="sb-cc3-tack is-pink" aria-hidden="true" />
                <span>QC SEO</span>
              </div>
              <figure className="sb-cc3-pin-photo is-c">
                <span className="sb-cc3-tack is-cream" aria-hidden="true" />
                <img src={artTeksturBayiImg} alt="" loading="eager" />
              </figure>
            </div>
          </div>

          {/* AREA TENGAH — EDITORIAL: Actual Notion CMS screenshot + integrated review checklist */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.notionMonitor }}
          >
            <div
              className={`sb-cc3-editorial-screen ${stage >= 3 ? 'is-shown' : ''}`}
              aria-label="Database artikel Notion CMS SobatBunda dan checklist review"
            >
              <div className="sb-cc3-notion-pane">
                <img
                  src={chapter3NotionImg}
                  alt="Tampilan database Blog Articles Notion CMS SobatBunda"
                  loading="eager"
                />
              </div>
              <aside className="sb-cc3-qc-rail" aria-label="Checklist review editorial">
                <p className="sb-cc3-qc-heading">Editorial QC</p>
                <div className="sb-cc3-qc-divider" aria-hidden="true" />
                <ul className="sb-cc3-qc-list">
                  {CH3_REVIEW_CHECKLIST.map((item, idx) => (
                    <li
                      key={item}
                      className={`sb-cc3-qc-item ${stage >= 3 ? 'is-checked' : ''}`}
                      style={{ transitionDelay: `${260 + idx * 280}ms` }}
                    >
                      <span className="sb-cc3-qc-box" aria-hidden="true">
                        <Check className="sb-cc3-qc-check" strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="sb-cc3-qc-foot">Tips Bunda · Nutrisi · Resep</p>
              </aside>
              <div className="sb-cc3-screen-glass" aria-hidden="true" />
            </div>
          </div>

          {/* AREA KANAN — PUBLISHING: Larger monitor showing real SobatBunda blog articles */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.publishMonitor }}
          >
            <div
              className={`sb-cc3-pub-screen ${stage >= 4 ? 'is-shown' : ''}`}
              aria-label="Halaman blog SobatBunda dengan artikel yang sudah terbit"
            >
              <div className="sb-cc3-pub-bar">
                <span className="sb-cc3-pub-url">sobatbunda.vercel.app/artikel</span>
              </div>
              <div className="sb-cc3-pub-brand">
                <strong>SobatBunda</strong>
                <span>Blog Edukasi</span>
              </div>
              <div className="sb-cc3-pub-feed">
                <article
                  className={`sb-cc3-pub-post ${stage >= 4 ? 'is-published' : ''}`}
                  style={{ transitionDelay: '120ms' }}
                >
                  <div className="sb-cc3-pub-thumb">
                    <img
                      src={featuredImg}
                      alt={featuredTitle}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = artResponsiveFeedImg;
                      }}
                    />
                  </div>
                  <div className="sb-cc3-pub-meta">
                    <p className="sb-cc3-pub-kicker">{featuredCategory}</p>
                    <h3>{featuredTitle}</h3>
                  </div>
                </article>
                <article
                  className={`sb-cc3-pub-post ${stage >= 4 ? 'is-published' : ''}`}
                  style={{ transitionDelay: '300ms' }}
                >
                  <div className="sb-cc3-pub-thumb">
                    <img
                      src={secondImg}
                      alt={secondTitle}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = artNutrisiBesiImg;
                      }}
                    />
                  </div>
                  <div className="sb-cc3-pub-meta">
                    <p className="sb-cc3-pub-kicker">{secondCategory}</p>
                    <h3>{secondTitle}</h3>
                  </div>
                </article>
              </div>
              <div className="sb-cc3-screen-glass" aria-hidden="true" />
            </div>
          </div>

          {/* Three engraved cream wooden plaques mounted flush on the front oak baseboard */}
          <div className={`sb-cc3-plaque is-kw ${stage >= 1 ? 'is-shown' : ''}`}>
            <span className="sb-cc3-rivet" aria-hidden="true" />
            <span>Keyword Research</span>
            <span className="sb-cc3-rivet" aria-hidden="true" />
          </div>
          <div className={`sb-cc3-plaque is-draft ${stage >= 3 ? 'is-shown' : ''}`}>
            <span className="sb-cc3-rivet" aria-hidden="true" />
            <span>Content Drafting &amp; Review</span>
            <span className="sb-cc3-rivet" aria-hidden="true" />
          </div>
          <div className={`sb-cc3-plaque is-pub ${stage >= 4 ? 'is-shown' : ''}`}>
            <span className="sb-cc3-rivet" aria-hidden="true" />
            <span>Publishing</span>
            <span className="sb-cc3-rivet" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="sb-cc-head-scrim" aria-hidden="true" />
      <header className="sb-cc-head">
        <p className="sb-cc-kicker">Chapter III</p>
        <h2 className="sb-cc-title">Content &amp; SEO</h2>
      </header>
    </div>
  );
};

/* ==========================================================================
   CHAPTER IV — Digital Marketing City (4 Connected Night-Time Buildings)
   ========================================================================== */
// Sequential city light-up choreography completes within ~3.7s; all buildings stay lit.
const CH4_CITY_TIMINGS_MS = [240, 1120, 2060, 2980] as const;

// Upper-sky twinkling stars placed clear of the centered title (x:28–72%, y:4–20%),
// Analytics dome (x:48–68%, y:18–40%), buildings, and top corner chrome.
const CH4_NIGHT_STARS = [
  // Left sky corridor
  { x: 6, y: 15, s: 2, o: 0.72, d: 3.4, delay: -0.4, c: '#FFF7E8' },
  { x: 10.5, y: 22, s: 1.5, o: 0.48, d: 4.8, delay: -1.9, c: '#BCE4F4' },
  { x: 14, y: 13, s: 2.2, o: 0.68, d: 5.2, delay: -2.6, c: '#FFF7E8' },
  { x: 17.5, y: 27, s: 1.8, o: 0.56, d: 3.9, delay: -0.8, c: '#BCE4F4' },
  { x: 21, y: 17, s: 2.5, o: 0.8, d: 4.2, delay: -3.1, c: '#FFF7E8' },
  { x: 24.5, y: 24, s: 1.6, o: 0.46, d: 6.1, delay: -1.2, c: '#FFF7E8' },
  { x: 8, y: 31, s: 1.7, o: 0.52, d: 4.5, delay: -2.3, c: '#BCE4F4' },
  { x: 13, y: 35, s: 1.4, o: 0.42, d: 5.6, delay: -0.5, c: '#FFF7E8' },
  { x: 28, y: 28, s: 1.9, o: 0.58, d: 4.1, delay: -2.0, c: '#BCE4F4' },
  { x: 4, y: 26, s: 1.6, o: 0.5, d: 5.0, delay: -3.7, c: '#FFF7E8' },
  { x: 22.5, y: 11.5, s: 1.5, o: 0.54, d: 4.7, delay: -1.5, c: '#BCE4F4' },
  { x: 32.5, y: 22, s: 1.6, o: 0.45, d: 5.9, delay: -2.8, c: '#FFF7E8' },
  // Right sky corridor
  { x: 75.5, y: 14, s: 2.1, o: 0.74, d: 3.7, delay: -1.1, c: '#FFF7E8' },
  { x: 79, y: 22.5, s: 1.6, o: 0.5, d: 5.3, delay: -2.9, c: '#BCE4F4' },
  { x: 82.5, y: 12.5, s: 1.8, o: 0.62, d: 4.4, delay: -0.6, c: '#BCE4F4' },
  { x: 86, y: 19, s: 2.4, o: 0.78, d: 3.6, delay: -2.2, c: '#FFF7E8' },
  { x: 90, y: 14.5, s: 1.5, o: 0.48, d: 5.8, delay: -3.4, c: '#FFF7E8' },
  { x: 93.5, y: 23, s: 2.0, o: 0.66, d: 4.6, delay: -1.7, c: '#BCE4F4' },
  { x: 73, y: 26, s: 1.5, o: 0.44, d: 5.4, delay: -0.3, c: '#BCE4F4' },
  { x: 81, y: 30, s: 1.8, o: 0.54, d: 4.0, delay: -2.5, c: '#FFF7E8' },
  { x: 88, y: 29, s: 1.6, o: 0.52, d: 5.1, delay: -1.4, c: '#BCE4F4' },
  { x: 95, y: 33, s: 1.5, o: 0.42, d: 4.9, delay: -3.2, c: '#FFF7E8' },
  { x: 70.5, y: 20, s: 1.6, o: 0.48, d: 6.2, delay: -2.1, c: '#FFF7E8' },
  // Subtle mid-sky accents away from rooflines
  { x: 38, y: 24, s: 1.5, o: 0.4, d: 5.5, delay: -1.8, c: '#BCE4F4' },
  { x: 3.5, y: 40, s: 1.6, o: 0.44, d: 4.3, delay: -0.9, c: '#BCE4F4' },
  { x: 96, y: 42, s: 1.7, o: 0.46, d: 5.2, delay: -2.7, c: '#FFF7E8' },
] as const;

// Four-point warm white & baby blue sparkles in open night-sky pockets
const CH4_SPARKLES = [
  { x: 11.5, y: 17.5, size: 11, c: '#FFF7E8', d: 5.4, delay: -0.8 },
  { x: 24, y: 19, size: 9, c: '#BCE4F4', d: 6.2, delay: -2.9 },
  { x: 16.5, y: 30, size: 8, c: '#FFF7E8', d: 7.0, delay: -1.6 },
  { x: 77.5, y: 18, size: 10, c: '#BCE4F4', d: 5.8, delay: -2.1 },
  { x: 88.5, y: 17, size: 12, c: '#FFF7E8', d: 6.4, delay: -0.4 },
  { x: 84, y: 26, size: 8, c: '#BCE4F4', d: 6.8, delay: -3.6 },
] as const;

// Measured 1376×768 world-coordinate quads verified on chapter4_marketing_city.webp
const CH4_CITY_QUADS = {
  liveSign: [
    [198, 389],
    [390, 395],
    [390, 436],
    [198, 433],
  ] as Quad,
  adsSign: [
    [434, 333],
    [597, 343],
    [597, 376],
    [434, 366],
  ] as Quad,
  adsBillboard: [
    [538, 405],
    [619, 407],
    [619, 487],
    [538, 488],
  ] as Quad,
  analyticsSign: [
    [710, 253],
    [888, 253],
    [888, 287],
    [710, 287],
  ] as Quad,
  analyticsScreen: [
    [723, 306],
    [873, 306],
    [873, 392],
    [723, 392],
  ] as Quad,
  sellerSign: [
    [991, 365],
    [1185, 361],
    [1185, 410],
    [991, 414],
  ] as Quad,
};

// Physical unmodified MOMACY jar WebPs seated inside the empty illuminated Seller Center wooden bays.
// Local coordinates are relative to the clipped showcase window pane (x: 1104..1186, y: 494..554).
const CH4_SELLER_SHELF_JARS = [
  // Upper shelf bay (oak top surface y=517 -> local 23px)
  { key: 'u1', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi MOMACY', x: 14, y: 23, h: 19, sink: '4.6%' },
  { key: 'u2', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung MOMACY', x: 32, y: 23, h: 19, sink: '3.6%' },
  { key: 'u3', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele MOMACY', x: 50, y: 23, h: 19, sink: '3.1%' },
  { key: 'u4', img: momacyDagingSapiImg, alt: 'Abon Daging Sapi MOMACY', x: 68, y: 23, h: 18, sink: '0%' },
  // Lower shelf bay left clear half (oak top surface y=549 -> local 55px; right side occluded by planter)
  { key: 'l1', img: momacyIkanLeleImg, alt: 'Kremesan Ikan Lele MOMACY', x: 15, y: 55, h: 21, sink: '3.1%' },
  { key: 'l2', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi MOMACY', x: 33, y: 55, h: 20, sink: '4.6%' },
] as const;

// Miniature MOMACY jars resting cleanly on the warm wooden desk inside TikTok LIVE Studio (y=549).
const CH4_LIVE_DESK_JARS = [
  { key: 'd1', img: momacyTeriNasiImg, alt: 'Kremesan Teri Nasi MOMACY', x: 257, y: 549, h: 15, sink: '4.6%' },
  { key: 'd2', img: momacyIkanKembungImg, alt: 'Kremesan Ikan Kembung MOMACY', x: 268, y: 549, h: 14, sink: '3.6%' },
] as const;

function useMarketingCityStage(isActive: boolean, visitEpoch: number): number {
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
      setStage(4);
      return;
    }

    setStage(0);
    const timers: number[] = [];
    CH4_CITY_TIMINGS_MS.forEach((delay, idx) => {
      timers.push(window.setTimeout(() => setStage(idx + 1), delay));
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActive, visitEpoch]);

  return stage;
}

export const Chapter4CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useMarketingCityStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();
  const worldRef = useRef<HTMLDivElement | null>(null);
  const worldScale = useWorldScale(worldRef, 1376);

  const transforms = useMemo(
    () => ({
      liveSign: getQuadMatrix3d(384, 84, CH4_CITY_QUADS.liveSign),
      adsSign: getQuadMatrix3d(326, 68, CH4_CITY_QUADS.adsSign),
      adsBillboard: getQuadMatrix3d(200, 200, CH4_CITY_QUADS.adsBillboard),
      analyticsSign: getQuadMatrix3d(356, 68, CH4_CITY_QUADS.analyticsSign),
      analyticsScreen: getQuadMatrix3d(300, 172, CH4_CITY_QUADS.analyticsScreen),
      sellerSign: getQuadMatrix3d(388, 98, CH4_CITY_QUADS.sellerSign),
    }),
    []
  );

  return (
    <div
      className="sb-cc sb-cc-ch4 theme-navy"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      {/* Slow drifting ambient night glow behind diorama */}
      <div className="sb-cc4-night-aura" aria-hidden="true" />

      <div
        ref={worldRef}
        className="sb-cc-world is-city-fit"
        aria-label="Digital Marketing City SobatBunda — TikTok LIVE, TikTok Ads, Analytics, dan Seller Center"
      >
        <img
          src={chapter4Bg}
          alt="Diorama miniatur kota malam pemasaran digital SobatBunda dengan empat bangunan terhubung"
          className="sb-cc-world-bg"
        />

        {/* Living night-sky atmosphere: twinkling stars, 4-pt sparkles & occasional shooting star */}
        <div className="sb-cc4-sky" aria-hidden="true">
          <span className="sb-cc4-sky-drift" />
          {CH4_NIGHT_STARS.map((star, idx) => (
            <span
              key={`st-${idx}`}
              className="sb-cc4-star"
              style={
                {
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                  width: `${star.s}px`,
                  height: `${star.s}px`,
                  backgroundColor: star.c,
                  color: star.c,
                  '--st-o': star.o,
                  '--st-d': `${star.d}s`,
                  '--st-delay': `${star.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
          {CH4_SPARKLES.map((sp, idx) => (
            <svg
              key={`sp-${idx}`}
              className="sb-cc4-sparkle"
              viewBox="0 0 24 24"
              fill="none"
              style={
                {
                  left: `${sp.x}%`,
                  top: `${sp.y}%`,
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                  color: sp.c,
                  '--sp-d': `${sp.d}s`,
                  '--sp-delay': `${sp.delay}s`,
                } as React.CSSProperties
              }
            >
              <path
                d="M12 1C12.7 7.2 16.8 11.3 23 12C16.8 12.7 12.7 16.8 12 23C11.3 16.8 7.2 12.7 1 12C7.2 11.3 11.3 7.2 12 1Z"
                fill="currentColor"
              />
            </svg>
          ))}
          <span className="sb-cc4-shooting-star is-a" />
          <span className="sb-cc4-shooting-star is-b" />
        </div>

        {/* Sequential warm architectural & streetlamp glow pools */}
        <div
          className={`sb-cc4-glow is-lamps ${stage >= 1 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc4-glow is-live ${stage >= 1 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc4-glow is-ads ${stage >= 2 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc4-glow is-dome ${stage >= 3 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc4-glow is-seller ${stage >= 4 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />

        {/* Exact 1376×768 homography plane scaled uniformly over the miniature city */}
        <div
          className="sb-cc4-plane"
          style={{ transform: `scale(${worldScale})` }}
        >
          {/* 1. FRONT LEFT — TikTok LIVE Studio (Soft Pink) */}
          <div
            className="sb-cc4-quad-slot"
            style={{ transform: transforms.liveSign }}
          >
            <div className={`sb-cc4-sign is-live ${stage >= 1 ? 'is-lit' : ''}`}>
              <Radio className="sb-cc4-sign-icon" strokeWidth={2.5} aria-hidden="true" />
              <span className="sb-cc4-sign-text">TikTok</span>
              <span className="sb-cc4-live-tag">LIVE</span>
            </div>
          </div>

          <div
            className={`sb-cc4-desk-jars ${stage >= 1 ? 'is-lit' : ''}`}
            aria-hidden="true"
          >
            {CH4_LIVE_DESK_JARS.map((jar) => (
              <React.Fragment key={jar.key}>
                <span
                  className="sb-cc4-jar-shadow"
                  style={{ left: jar.x, top: jar.y, width: Math.round(jar.h * 0.58) }}
                />
                <img
                  src={jar.img}
                  alt=""
                  className="sb-cc4-jar is-live-desk"
                  loading="eager"
                  style={{
                    left: jar.x,
                    top: jar.y,
                    height: jar.h,
                    transform: `translate(-50%, calc(-100% + ${jar.sink}))`,
                  }}
                />
              </React.Fragment>
            ))}
          </div>

          {/* 2. BACK LEFT — TikTok Ads Creative Agency (Baby Blue) */}
          <div
            className="sb-cc4-quad-slot"
            style={{ transform: transforms.adsSign }}
          >
            <div className={`sb-cc4-sign is-ads ${stage >= 2 ? 'is-lit' : ''}`}>
              <Sparkles className="sb-cc4-sign-icon" strokeWidth={2.4} aria-hidden="true" />
              <span className="sb-cc4-sign-text">TikTok Ads</span>
            </div>
          </div>

          <div
            className="sb-cc4-quad-slot"
            style={{ transform: transforms.adsBillboard }}
          >
            <div className={`sb-cc4-billboard ${stage >= 2 ? 'is-lit' : ''}`}>
              <img
                src={KEYNOTE_ASSETS.bikinWaktuMakanSeru}
                alt="Materi kreatif iklan SobatBunda"
                loading="eager"
              />
              <div className="sb-cc4-billboard-cap">
                <span>SobatBunda</span>
              </div>
              <div className="sb-cc4-glass-sheen" aria-hidden="true" />
            </div>
          </div>

          {/* 3. CENTER TALLEST FOCAL POINT — Analytics Observatory Tower (Navy) */}
          <div
            className="sb-cc4-quad-slot"
            style={{ transform: transforms.analyticsSign }}
          >
            <div className={`sb-cc4-sign is-analytics ${stage >= 3 ? 'is-lit' : ''}`}>
              <BarChart3 className="sb-cc4-sign-icon" strokeWidth={2.4} aria-hidden="true" />
              <span className="sb-cc4-sign-text">Analytics</span>
            </div>
          </div>

          <div
            className="sb-cc4-quad-slot"
            style={{ transform: transforms.analyticsScreen }}
          >
            <div
              className={`sb-cc4-analytics-screen ${stage >= 3 ? 'is-lit' : ''}`}
              aria-label="Ilustrasi monitoring Google Search Console dan GA4 tanpa angka"
            >
              <div className="sb-cc4-screen-top">
                <span className="sb-cc4-screen-dot is-blue" />
                <span className="sb-cc4-screen-dot is-pink" />
                <span className="sb-cc4-screen-label">GSC · GA4</span>
              </div>
              <svg
                className="sb-cc4-screen-svg"
                viewBox="0 0 260 120"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {/* Subtle guide grid lines */}
                <path
                  d="M12 24 H248 M12 52 H248 M12 80 H248 M12 108 H248"
                  stroke="rgba(188,228,244,0.12)"
                  strokeWidth="1"
                />
                {/* Illustrative bars (no numeric labels or claims) */}
                <rect x="26" y="84" width="22" height="24" rx="3" fill="rgba(188,228,244,0.38)" className="sb-cc4-bar" />
                <rect x="64" y="72" width="22" height="36" rx="3" fill="rgba(252,196,196,0.44)" className="sb-cc4-bar is-d2" />
                <rect x="102" y="64" width="22" height="44" rx="3" fill="rgba(188,228,244,0.52)" className="sb-cc4-bar is-d3" />
                <rect x="140" y="54" width="22" height="54" rx="3" fill="rgba(188,228,244,0.62)" className="sb-cc4-bar is-d4" />
                <rect x="178" y="42" width="22" height="66" rx="3" fill="rgba(252,196,196,0.64)" className="sb-cc4-bar is-d5" />
                <rect x="216" y="34" width="22" height="74" rx="3" fill="rgba(188,228,244,0.78)" className="sb-cc4-bar is-d6" />
                {/* Illustrative line trend */}
                <path
                  d="M37 78 L75 66 L113 58 L151 47 L189 35 L227 24"
                  stroke="#FFF7E8"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="sb-cc4-trend-line"
                />
                {[
                  [37, 78],
                  [75, 66],
                  [113, 58],
                  [151, 47],
                  [189, 35],
                  [227, 24],
                ].map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="4"
                    fill="#052C65"
                    stroke="#FFF7E8"
                    strokeWidth="2"
                  />
                ))}
              </svg>
              <div className="sb-cc4-glass-sheen" aria-hidden="true" />
            </div>
          </div>

          {/* 4. RIGHT — Seller Center Shop & Fulfillment (Cream + Burgundy) */}
          <div
            className="sb-cc4-quad-slot"
            style={{ transform: transforms.sellerSign }}
          >
            <div className={`sb-cc4-sign is-seller ${stage >= 4 ? 'is-lit' : ''}`}>
              <ShoppingCart className="sb-cc4-sign-icon" strokeWidth={2.5} aria-hidden="true" />
              <span className="sb-cc4-sign-text">Seller Center</span>
            </div>
          </div>

          <div
            className={`sb-cc4-shelf-bay ${stage >= 4 ? 'is-lit' : ''}`}
            aria-label="Produk asli MOMACY di rak display Seller Center"
          >
            {CH4_SELLER_SHELF_JARS.map((jar, idx) => (
              <React.Fragment key={jar.key}>
                <span
                  className="sb-cc4-jar-shadow"
                  style={{ left: jar.x, top: jar.y, width: Math.round(jar.h * 0.62) }}
                />
                <img
                  src={jar.img}
                  alt={jar.alt}
                  className="sb-cc4-jar is-shelf"
                  loading="eager"
                  style={{
                    left: jar.x,
                    top: jar.y,
                    height: jar.h,
                    transform: `translate(-50%, calc(-100% + ${jar.sink}))`,
                    transitionDelay: `${idx * 70}ms`,
                  }}
                />
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <header className="sb-cc-head is-center">
        <p className="sb-cc-kicker">Chapter IV</p>
        <h2 className="sb-cc-title">Campaigns &amp; Performance</h2>
      </header>
      <p className="sb-cc4-disclaimer">
        Grafik layar Analytics bersifat ilustratif tanpa data angka.
      </p>
    </div>
  );
};

/* ==========================================================================
   CHAPTER V — Brand Design Workshop (Open Wooden Miniature Studio)
   ========================================================================== */
// Sequential evaluation -> current brand -> proposal -> 3 recommendations (~3.9s total).
const CH5_WORKSHOP_TIMINGS_MS = [220, 940, 1720, 2500, 3040, 3560] as const;

// Measured 1376×768 world-coordinate quads verified on chapter5_brand_workshop.webp
const CH5_WORKSHOP_QUADS = {
  // Blank spiral-bound open cream report book resting on left reading stand
  book: [
    [145, 381],
    [324, 365],
    [359, 501],
    [178, 520],
  ] as Quad,
  // Blank dark slate monitor glass in the right-side Digital Ecosystem bay
  monitor: [
    [1025, 356],
    [1163, 359],
    [1159, 428],
    [1017, 424],
  ] as Quad,
};

// Authentic unmodified MOMACY jars seated directly on the left Soft Pink pedestal (y=424..426)
const CH5_CURRENT_JARS = [
  { key: 'teri', img: momacyTeriNasiImg, alt: 'Kemasan asli Kremesan Teri Nasi MOMACY', x: 526, y: 423, h: 66, sink: '4.6%' },
  { key: 'kembung', img: momacyIkanKembungImg, alt: 'Kemasan asli Kremesan Ikan Kembung MOMACY', x: 576, y: 426, h: 72, sink: '3.6%' },
] as const;

function useBrandWorkshopStage(isActive: boolean, visitEpoch: number): number {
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
      setStage(6);
      return;
    }

    setStage(0);
    const timers: number[] = [];
    CH5_WORKSHOP_TIMINGS_MS.forEach((delay, idx) => {
      timers.push(window.setTimeout(() => setStage(idx + 1), delay));
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActive, visitEpoch]);

  return stage;
}

export const Chapter5CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
}) => {
  const stage = useBrandWorkshopStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();
  const worldRef = useRef<HTMLDivElement | null>(null);
  const worldScale = useWorldScale(worldRef, 1376);

  const transforms = useMemo(
    () => ({
      book: getQuadMatrix3d(232, 174, CH5_WORKSHOP_QUADS.book),
      monitor: getQuadMatrix3d(276, 140, CH5_WORKSHOP_QUADS.monitor),
    }),
    []
  );

  return (
    <div
      className="sb-cc sb-cc-ch5 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div
        ref={worldRef}
        className="sb-cc-world is-workshop-fit"
        aria-label="Brand Design Workshop SobatBunda — Evaluasi Proyek, perbandingan MOMACY dan konsep MOMACY DAILY, serta tiga rekomendasi strategis"
      >
        <img
          src={chapter5Bg}
          alt="Diorama miniatur Brand Design Workshop berbahan kayu dan pastel khas SobatBunda"
          className="sb-cc-world-bg"
        />

        {/* Warm architectural light pools tied to each sequential step */}
        <div
          className={`sb-cc5-glow is-book ${stage >= 1 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc5-glow is-current ${stage >= 2 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc5-glow is-proposal ${stage >= 3 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc5-glow is-rec-1 ${stage >= 4 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc5-glow is-rec-2 ${stage >= 5 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`sb-cc5-glow is-rec-3 ${stage >= 6 ? 'is-lit' : ''}`}
          aria-hidden="true"
        />

        {/* Fixed 1376×768 logical coordinate plane scaled uniformly over workshop pixels */}
        <div
          className="sb-cc5-plane"
          style={{ transform: `scale(${worldScale})` }}
        >
          {/* 1. LEFT AREA — PROJECT EVALUATION (Open Book on Reading Stand) */}
          <div
            className="sb-cc5-quad-slot"
            style={{ transform: transforms.book }}
          >
            <div
              className={`sb-cc5-book-page ${stage >= 1 ? 'is-lit' : ''}`}
              aria-label="Ruang lingkup evaluasi proyek SobatBunda"
            >
              <div className="sb-cc5-book-title">Evaluasi Proyek</div>
              <div className="sb-cc5-book-list">
                <div className="sb-cc5-book-row">
                  <Search className="sb-cc5-book-icon" strokeWidth={2.2} aria-hidden="true" />
                  <span>Traffic &amp; Discovery</span>
                </div>
                <div className="sb-cc5-book-row">
                  <ShieldCheck className="sb-cc5-book-icon" strokeWidth={2.2} aria-hidden="true" />
                  <span>Content &amp; Trust</span>
                </div>
                <div className="sb-cc5-book-row">
                  <ShoppingCart className="sb-cc5-book-icon" strokeWidth={2.2} aria-hidden="true" />
                  <span>Conversion &amp; Sales</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. CENTER AREA — REBRANDING PROPOSAL (Authentic MOMACY vs MOMACY DAILY Concept) */}
          {/* Left: Authentic current logo pinned on corkboard + actual MOMACY jars on left pedestal */}
          <div
            className={`sb-cc5-logo-card ${stage >= 2 ? 'is-shown' : ''}`}
            aria-label="Identitas MOMACY saat ini"
          >
            <span className="sb-cc5-pin is-burgundy" aria-hidden="true" />
            <img
              src="/images/portfolio/momacy-authentic-logo.png"
              alt="Logo asli MOMACY"
              loading="eager"
            />
          </div>

          <div className={`sb-cc5-pedestal-jars ${stage >= 2 ? 'is-shown' : ''}`}>
            {CH5_CURRENT_JARS.map((jar) => (
              <React.Fragment key={jar.key}>
                <span
                  className="sb-cc5-contact-shadow"
                  style={{ left: jar.x, top: jar.y, width: Math.round(jar.h * 0.62) }}
                  aria-hidden="true"
                />
                <img
                  src={jar.img}
                  alt={jar.alt}
                  className="sb-cc5-jar"
                  loading="eager"
                  style={{
                    left: jar.x,
                    top: jar.y,
                    height: jar.h,
                    transform: `translate(-50%, calc(-100% + ${jar.sink}))`,
                  }}
                />
              </React.Fragment>
            ))}
          </div>

          {/* Direction arrow chip linking current identity to proposed concept */}
          <div
            className={`sb-cc5-arrow-chip ${stage >= 3 ? 'is-shown' : ''}`}
            aria-hidden="true"
          >
            <ArrowRight className="sb-cc5-arrow-icon" strokeWidth={2.4} />
          </div>

          {/* Right: Existing MOMACY DAILY mockup card seated cleanly on right pedestal */}
          <div
            className={`sb-cc5-concept-stand ${stage >= 3 ? 'is-shown' : ''}`}
            aria-label="Konsep usulan MOMACY DAILY — belum diterapkan"
          >
            <span className="sb-cc5-pin is-navy" aria-hidden="true" />
            <div className="sb-cc5-concept-photo">
              <img
                src={momacyDailyMockupImg}
                alt="Mockup konsep usulan kemasan MOMACY DAILY"
                loading="eager"
              />
            </div>
            <div className="sb-cc5-concept-foot" aria-hidden="true" />
          </div>

          {/* Front workshop plaques anchored flush onto the two blank cream strips */}
          <div className={`sb-cc5-plaque is-current ${stage >= 2 ? 'is-shown' : ''}`}>
            MOMACY — Saat Ini
          </div>
          <div className={`sb-cc5-plaque is-proposal ${stage >= 3 ? 'is-shown' : ''}`}>
            MOMACY DAILY — Konsep Usulan
          </div>

          {/* 3. RIGHT AREA — THREE STRATEGIC RECOMMENDATIONS */}
          {/* 3b. Digital Ecosystem monitor displaying real SobatBunda hero visual */}
          <div
            className="sb-cc5-quad-slot"
            style={{ transform: transforms.monitor }}
          >
            <div
              className={`sb-cc5-monitor-screen ${stage >= 5 ? 'is-lit' : ''}`}
              aria-label="Konsep pengembangan ekosistem digital SobatBunda"
            >
              <div className="sb-cc5-mon-bar">
                <span className="sb-cc5-mon-dot is-pink" />
                <span className="sb-cc5-mon-dot is-blue" />
                <span className="sb-cc5-mon-url">sobatbunda.id</span>
              </div>
              <div className="sb-cc5-mon-hero">
                <img
                  src={KEYNOTE_ASSETS.heroBanner}
                  alt="Tampilan situs web SobatBunda"
                  loading="eager"
                />
                <div className="sb-cc5-mon-scrim" aria-hidden="true" />
                <div className="sb-cc5-mon-copy">
                  <strong>SobatBunda</strong>
                  <span>Katalog &amp; Edukasi MPASI</span>
                </div>
              </div>
              <div className="sb-cc5-mon-chips" aria-hidden="true">
                <span className="is-cream">Kremesan</span>
                <span className="is-blue">Abon</span>
                <span className="is-pink">Artikel</span>
              </div>
              <div className="sb-cc5-screen-sheen" aria-hidden="true" />
            </div>
          </div>

          {/* Crisp HTML/CSS wooden shelf plaques matching exact baked plaque locations */}
          <div className={`sb-cc5-rec-plaque is-product ${stage >= 4 ? 'is-shown' : ''}`}>
            Product &amp; Packaging
          </div>
          <div className={`sb-cc5-rec-plaque is-digital ${stage >= 5 ? 'is-shown' : ''}`}>
            Digital Ecosystem
          </div>
          <div className={`sb-cc5-rec-plaque is-ops ${stage >= 6 ? 'is-shown' : ''}`}>
            Sales &amp; Operations
          </div>
        </div>
      </div>

      <div className="sb-cc-head-scrim" aria-hidden="true" />
      <header className="sb-cc-head is-narrow">
        <p className="sb-cc-kicker">Chapter V</p>
        <h2 className="sb-cc-title">Evaluation &amp; Recommendations</h2>
      </header>
    </div>
  );
};
