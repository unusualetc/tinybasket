import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  Package,
  Search,
} from 'lucide-react';
import chapter1Bg from '../../assets/images/chapter1_studio_refined_1798549052425.jpg';
import chapter2Bg from '../../assets/images/ch2/chapter2_storefront.webp';
import chapter2BundleImg from '../../assets/images/ch2/chapter2_bundle_filled.webp';
import momacyTeriNasiImg from '../../assets/images/ch2/momacy_teri_nasi.webp';
import momacyIkanKembungImg from '../../assets/images/ch2/momacy_ikan_kembung.webp';
import momacyIkanLeleImg from '../../assets/images/ch2/momacy_ikan_lele.webp';
import momacyDagingSapiImg from '../../assets/images/ch2/momacy_daging_sapi.webp';
import chapter3Bg from '../../assets/images/ch3/chapter3_editorial.webp';
import chapter3NotionImg from '../../assets/images/ch3/chapter3_notion_cms.webp';
import artNutrisiBesiImg from '../../assets/images/art_nutrisi_besi_1792496233809.jpg';
import artPaduPadanImg from '../../assets/images/artikel-ide-padu-padan.jpg';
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
   CHAPTER III — SobatBunda Editorial Factory (Homography-Locked Screens)
   ========================================================================== */
// Exact inner screen quads measured on widened chapter3_editorial.webp (1376×768)
const CH3_QUADS = {
  laptop: [
    [297.4, 417.1],
    [343.8, 393.5],
    [350.9, 430.9],
    [304.4, 455.6],
  ] as Quad,
  notionMonitor: [
    [647.8, 358.6],
    [721.3, 358.6],
    [721.3, 398.2],
    [647.8, 398.1],
  ] as Quad,
  publishMonitor: [
    [1121.1, 344.2],
    [1223.7, 390.9],
    [1220.1, 485.5],
    [1118.0, 437.6],
  ] as Quad,
};

// Real curated SobatBunda keywords from PORTFOLIO_KEYWORD_MATRIX (no fabricated volume/CPC)
const CH3_KEYWORD_ROWS = [
  { kw: 'jadwal makan mpasi 6-12 bln', intent: 'How-To' },
  { kw: 'makanan tinggi zat besi bayi', intent: 'Info' },
  { kw: 'naik tekstur mpasi 8 bulan', intent: 'How-To' },
  { kw: 'menu mpasi 6 bln bb booster', intent: 'Recipe' },
] as const;

export const Chapter3CoverSlide: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
}) => {
  const stage = useChapterIntroStage(isActive, visitEpoch);
  const tabHidden = useTabHidden();
  const worldRef = useRef<HTMLDivElement | null>(null);
  const worldScale = useWorldScale(worldRef, 1376);

  const transforms = useMemo(
    () => ({
      laptop: getQuadMatrix3d(220, 160, CH3_QUADS.laptop),
      notionMonitor: getQuadMatrix3d(340, 184, CH3_QUADS.notionMonitor),
      publishMonitor: getQuadMatrix3d(300, 250, CH3_QUADS.publishMonitor),
    }),
    []
  );

  const articleA = liveArticles?.[0];
  const articleB = liveArticles?.[1];

  const featuredTitle =
    articleA?.title || 'Jadwal Makan MPASI Bayi 6-12 Bulan Sesuai Feeding Rules IDAI';
  const featuredCategory = articleA?.category || 'Tips Bunda';
  const featuredImg = articleA?.coverImage || artNutrisiBesiImg;
  const secondTitle =
    articleB?.title || 'Ide Padu Padan Taburan Kremesan MPASI';
  const secondCategory = articleB?.category || 'Resep MPASI';
  const secondImg = articleB?.coverImage || artPaduPadanImg;

  return (
    <div
      className="sb-cc sb-cc-ch3 theme-cream"
      data-stage={stage}
      data-active={isActive ? 'true' : 'false'}
      data-tab-hidden={tabHidden ? 'true' : 'false'}
    >
      <div
        ref={worldRef}
        className="sb-cc-world"
        aria-label="Pabrik editorial konten dan SEO SobatBunda"
      >
        <img src={chapter3Bg} alt="" className="sb-cc-world-bg" />

        {/* Stage 1: Subtle warm tungsten glow on left blue nook & pink desk lamps */}
        <div className="sb-cc3-lamp-glow is-left" aria-hidden="true" />
        <div className="sb-cc3-lamp-glow is-center" aria-hidden="true" />

        {/* Exact 1376×768 homography plane scaled uniformly with the miniature diorama */}
        <div
          className="sb-cc3-plane"
          style={{ transform: `scale(${worldScale})` }}
        >
          {/* 1. KEYWORD RESEARCH — Real SobatBunda keyword table mapped inside left desk laptop */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.laptop }}
          >
            <div
              className={`sb-cc3-laptop-screen ${stage >= 1 ? 'is-shown' : ''}`}
              aria-label="Riset kata kunci SEO SobatBunda"
            >
              <div className="sb-cc3-lap-bar">
                <Search className="sb-cc3-lap-icon" aria-hidden="true" />
                <span>Keyword Research</span>
              </div>
              <div className="sb-cc3-lap-list">
                {CH3_KEYWORD_ROWS.map((row) => (
                  <div key={row.kw} className="sb-cc3-lap-row">
                    <strong>{row.kw}</strong>
                    <span>{row.intent}</span>
                  </div>
                ))}
              </div>
              <div className="sb-cc3-screen-glass" aria-hidden="true" />
            </div>
          </div>

          {/* 2. CONTENT DRAFTING — Actual SobatBunda Notion CMS screenshot on pink desk monitor */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.notionMonitor }}
          >
            <div
              className={`sb-cc3-notion-screen ${stage >= 2 ? 'is-shown' : ''}`}
              aria-label="Database artikel Notion CMS SobatBunda"
            >
              <img
                src={chapter3NotionImg}
                alt="Tampilan Notion CMS Blog Articles SobatBunda"
                loading="eager"
              />
              <div className="sb-cc3-screen-glass" aria-hidden="true" />
            </div>
          </div>

          {/* 3. CONVEYOR & QUALITY CONTROL — Article sheets traveling flush along roller belt */}
          <div
            className={`sb-cc3-sheet-rail ${stage >= 2 ? 'is-running' : ''}`}
            aria-hidden="true"
          >
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="sb-cc3-paper-sheet"
                style={{ animationDelay: `${idx * -3.1}s` }}
              >
                <span className="sb-cc3-paper-shadow" />
                <span className="sb-cc3-paper-page" />
              </div>
            ))}
          </div>

          {/* Subtle green/amber QC scan glow directly under inspection lens */}
          <div
            className={`sb-cc3-qc-beam ${stage >= 3 ? 'is-shown' : ''}`}
            aria-hidden="true"
          />

          {/* Exit ramp sheets sliding smoothly down conveyor toward Publishing monitor */}
          <div
            className={`sb-cc3-ramp-rail ${stage >= 4 ? 'is-running' : ''}`}
            aria-hidden="true"
          >
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="sb-cc3-paper-sheet is-ramp"
                style={{ animationDelay: `${idx * -2.2}s` }}
              >
                <span className="sb-cc3-paper-shadow" />
                <span className="sb-cc3-paper-page is-checked" />
              </div>
            ))}
          </div>

          {/* 4. PUBLISHING — Real SobatBunda blog preview integrated inside right-side monitor */}
          <div
            className="sb-cc3-quad-slot"
            style={{ transform: transforms.publishMonitor }}
          >
            <div
              className={`sb-cc3-pub-screen ${stage >= 3 ? 'is-shown' : ''}`}
              aria-label="Pratinjau halaman blog SobatBunda"
            >
              <div className="sb-cc3-pub-bar">
                <span className="sb-cc3-pub-url">sobatbunda.vercel.app/artikel</span>
              </div>
              <div className="sb-cc3-pub-brand">
                <strong>SobatBunda</strong>
                <span>Blog</span>
              </div>
              <div className="sb-cc3-pub-feed">
                <article
                  className={`sb-cc3-pub-post is-featured ${stage >= 5 ? 'is-published' : ''}`}
                >
                  <img
                    src={featuredImg}
                    alt={featuredTitle}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = artNutrisiBesiImg;
                    }}
                  />
                  <div className="sb-cc3-pub-meta">
                    <em>{featuredCategory}</em>
                    <h3>{featuredTitle}</h3>
                  </div>
                </article>
                <article
                  className={`sb-cc3-pub-post is-secondary ${stage >= 5 ? 'is-published' : ''}`}
                >
                  <img
                    src={secondImg}
                    alt={secondTitle}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = artPaduPadanImg;
                    }}
                  />
                  <div className="sb-cc3-pub-meta">
                    <em>{secondCategory}</em>
                    <h3>{secondTitle}</h3>
                  </div>
                </article>
              </div>
              <div className="sb-cc3-screen-glass" aria-hidden="true" />
            </div>
          </div>

          {/* 5. Physical miniature workstation plaques mounted flush on the oak baseboard rim */}
          <div className={`sb-cc3-plaque is-kw ${stage >= 1 ? 'is-shown' : ''}`}>
            Keyword Research
          </div>
          <div className={`sb-cc3-plaque is-draft ${stage >= 2 ? 'is-shown' : ''}`}>
            Content Drafting
          </div>
          <div className={`sb-cc3-plaque is-qc ${stage >= 3 ? 'is-shown' : ''}`}>
            Quality Control
          </div>
          <div className={`sb-cc3-plaque is-pub ${stage >= 4 ? 'is-shown' : ''}`}>
            Publishing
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
      <div className="sb-cc-world is-contain" aria-label="Studio empat ruang kampanye SobatBunda">
        <img src={chapter4Bg} alt="" className="sb-cc-world-bg" />

        {/* Room 1 — TikTok LIVE: ring light glow, host, smartphone, MOMACY jars */}
        <div className={`sb-cc4-live-room ${stage >= 1 ? 'is-lit' : ''}`}>
          <div className="sb-cc4-ring-glow" aria-hidden="true" />
          <div className="sb-cc4-phone-mount" aria-hidden="true">
            <span className="sb-cc4-phone-screen" />
          </div>
          <div className="sb-cc4-host-crop" aria-hidden="true">
            <img
              src="/images/team/maria.webp"
              alt=""
              loading="eager"
            />
          </div>
          <div className="sb-cc4-desk-products" aria-hidden="true">
            <img src={KEYNOTE_ASSETS.featuredProducts[0].image} alt="" loading="eager" />
            <img src={KEYNOTE_ASSETS.featuredProducts[1].image} alt="" loading="eager" />
          </div>
          {stage >= 2 && (
            <div className="sb-cc4-hearts" aria-hidden="true">
              <Heart className="sb-cc4-heart is-a fill-current" />
              <Heart className="sb-cc4-heart is-b fill-current" />
              <Heart className="sb-cc4-heart is-c fill-current" />
            </div>
          )}
        </div>

        {/* Room 2 — TikTok Ads: real ad creatives inside the whiteboard (no fake status label) */}
        <div className={`sb-cc4-ads-board ${stage >= 2 ? 'is-lit' : ''}`}>
          <div className="sb-cc4-ad-frame is-primary">
            <img
              src={KEYNOTE_ASSETS.bikinWaktuMakanSeru}
              alt="Materi kreatif TikTok Ads SobatBunda"
              loading="eager"
            />
          </div>
          <div className="sb-cc4-ad-frame is-secondary">
            <img
              src={KEYNOTE_ASSETS.paketBundlingShowcase}
              alt="Materi kreatif paket bundling MOMACY"
              loading="eager"
            />
          </div>
        </div>

        {/* Room 3 — Analytics: dual monitors with clearly illustrative SVG charts */}
        <div className={`sb-cc4-monitors ${stage >= 3 ? 'is-lit' : ''}`} aria-hidden="true">
          <div className="sb-cc4-screen is-left">
            <svg viewBox="0 0 100 56" fill="none" preserveAspectRatio="none">
              <path
                d="M4 44 L22 36 L40 40 L58 24 L76 28 L96 10 L96 54 L4 54 Z"
                fill="rgba(188,228,244,0.18)"
              />
              <path
                d="M4 44 L22 36 L40 40 L58 24 L76 28 L96 10"
                stroke="#BCE4F4"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sb-cc4-chart-line"
              />
            </svg>
          </div>
          <div className="sb-cc4-screen is-right">
            <svg viewBox="0 0 100 56" fill="none">
              <rect x="8" y="34" width="12" height="18" rx="2" fill="#FCC4C4" className="sb-cc4-bar is-1" />
              <rect x="27" y="24" width="12" height="28" rx="2" fill="#BCE4F4" className="sb-cc4-bar is-2" />
              <rect x="46" y="18" width="12" height="34" rx="2" fill="#FCC4C4" className="sb-cc4-bar is-3" />
              <rect x="65" y="12" width="12" height="40" rx="2" fill="#BCE4F4" className="sb-cc4-bar is-4" />
              <rect x="84" y="20" width="10" height="32" rx="2" fill="#FFF7E8" opacity="0.82" className="sb-cc4-bar is-5" />
            </svg>
          </div>
        </div>

        {/* Room 4 — Seller Center: animated parcel sliding across packing table */}
        <div className={`sb-cc4-parcel-zone ${stage >= 4 ? 'is-lit' : ''}`} aria-hidden="true">
          <div className="sb-cc4-moving-parcel">
            <Package className="sb-cc4-parcel-icon" strokeWidth={1.8} />
          </div>
        </div>

        {/* Continuous data signals along the physical floor conduit linking all 4 rooms */}
        <svg
          className="sb-cc4-floor-conduit"
          viewBox="0 0 1376 768"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 275 574 L 1135 574"
            stroke="rgba(188, 228, 244, 0.3)"
            strokeWidth="3"
          />
          {stage >= 2 && (
            <>
              <path
                d="M 275 574 L 1135 574"
                stroke="#FCC4C4"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="sb-cc4-pulse is-a"
              />
              <path
                d="M 275 574 L 1135 574"
                stroke="#BCE4F4"
                strokeWidth="3"
                strokeLinecap="round"
                className="sb-cc4-pulse is-b"
              />
            </>
          )}
        </svg>

        {/* Simple room labels aligned neatly below the cream frame */}
        <div className={`sb-cc4-room-labels ${stage >= 2 ? 'is-shown' : ''}`}>
          <span style={{ left: '17.4%' }}>TikTok LIVE</span>
          <span style={{ left: '38.8%' }}>TikTok Ads</span>
          <span style={{ left: '61.4%' }}>Analytics</span>
          <span style={{ left: '82.8%' }}>Seller Center</span>
        </div>
      </div>

      <header className="sb-cc-head is-center">
        <p className="sb-cc-kicker">Chapter IV</p>
        <h2 className="sb-cc-title">Campaigns &amp; Performance</h2>
      </header>
      <p className="sb-cc4-disclaimer">
        Visualisasi alur kampanye — grafik monitor bersifat ilustratif.
      </p>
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
      <div className="sb-cc-world" aria-label="Meja kerja evaluasi dan rekomendasi SobatBunda">
        <img src={chapter5Bg} alt="" className="sb-cc-world-bg" />

        {/* Stage 1: Brass desk lamp illuminates strategy workspace */}
        <div className="sb-cc5-lamp-cone" aria-hidden="true" />
        <div className="sb-cc5-lamp-bulb" aria-hidden="true" />

        {/* Stage 3 & 4: Wall corkboard holds existing MOMACY vs conceptual MOMACY DAILY + 3 sticky notes */}
        <div className="sb-cc5-corkboard" aria-label="Papan strategi dan konsep usulan">
          <div className={`sb-cc5-pinned-compare ${stage >= 3 ? 'is-shown' : ''}`}>
            <div className="sb-cc5-pin-card is-current">
              <span className="sb-cc5-pushpin" aria-hidden="true" />
              <img
                src="/images/portfolio/momacy-authentic-logo.png"
                alt="Logo asli MOMACY"
                loading="eager"
              />
              <small>MOMACY · Saat Ini</small>
            </div>

            <span className="sb-cc5-compare-arrow" aria-hidden="true">→</span>

            <div className="sb-cc5-pin-card is-concept">
              <span className="sb-cc5-pushpin is-blue" aria-hidden="true" />
              <img
                src={momacyDailyMockupImg}
                alt="Mockup konseptual MOMACY DAILY"
                loading="eager"
              />
              <small>
                <strong>MOMACY DAILY</strong> · Konsep Usulan
              </small>
            </div>
          </div>

          {/* 3 physical sticky notes appearing sequentially */}
          <div className="sb-cc5-stickies" aria-label="Tiga rekomendasi strategis (konsep usulan)">
            <div
              className={`sb-cc5-sticky is-cream ${stage >= 4 ? 'is-shown' : ''}`}
              style={{ transitionDelay: '0ms' }}
            >
              <span className="sb-cc5-sticky-num">01</span>
              <strong>Product &amp; Packaging</strong>
              <small>Konsep Usulan</small>
            </div>

            <div
              className={`sb-cc5-sticky is-blue ${stage >= 4 ? 'is-shown' : ''}`}
              style={{ transitionDelay: '180ms' }}
            >
              <span className="sb-cc5-sticky-num">02</span>
              <strong>Digital Ecosystem</strong>
              <small>Konsep Usulan</small>
            </div>

            <div
              className={`sb-cc5-sticky is-pink ${stage >= 5 ? 'is-shown' : ''}`}
              style={{ transitionDelay: '0ms' }}
            >
              <span className="sb-cc5-sticky-num">03</span>
              <strong>Sales &amp; Operations</strong>
              <small>Konsep Usulan</small>
            </div>
          </div>
        </div>

        {/* Stage 2: Evaluation findings sheet resting directly on the tilted desk surface */}
        <div
          className={`sb-cc5-desk-doc ${stage >= 2 ? 'is-shown' : ''}`}
          aria-label="Ringkasan temuan evaluasi aktual"
        >
          <div className="sb-cc5-doc-heading">Evaluasi Proyek</div>
          <div className="sb-cc5-doc-row">
            <span>Traffic &amp; Discovery</span>
            <em>Menunggu ekspor</em>
          </div>
          <div className="sb-cc5-doc-row">
            <span>Content &amp; Trust</span>
            <em>Temuan parsial</em>
          </div>
          <div className="sb-cc5-doc-row">
            <span>Conversion &amp; Sales</span>
            <em>Menunggu ekspor</em>
          </div>
        </div>

        {/* Animated brass magnifying glass physically examining the desk document */}
        <div
          className={`sb-cc5-magnifier ${stage >= 2 ? 'is-examining' : ''}`}
          aria-hidden="true"
        >
          <span className="sb-cc5-mag-rim">
            <Search className="sb-cc5-mag-glyph" strokeWidth={2.2} />
          </span>
          <span className="sb-cc5-mag-handle" />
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
