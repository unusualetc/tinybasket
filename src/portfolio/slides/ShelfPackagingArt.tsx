import React from 'react';
import type { SupplierComparisonItem } from '../portfolioData';

interface PackagingPalette {
  band: string;
  bandDark: string;
  tint: string;
  fillLight: string;
  fillDark: string;
  shortLabel: string;
}

const VARIANT_PALETTES: Record<string, PackagingPalette> = {
  'kremesan-ikan-gabus': {
    band: '#1D788E',
    bandDark: '#125364',
    tint: '#D9F1F6',
    fillLight: '#ECC670',
    fillDark: '#BF882B',
    shortLabel: 'Ikan Gabus',
  },
  'kremesan-bebek': {
    band: '#A44C2A',
    bandDark: '#733118',
    tint: '#FAE4D8',
    fillLight: '#E5B45D',
    fillDark: '#B37824',
    shortLabel: 'Bebek',
  },
  'kremesan-otak-sapi': {
    band: '#6B1F2B',
    bandDark: '#49121B',
    tint: '#FADADA',
    fillLight: '#E8BC66',
    fillDark: '#BA812A',
    shortLabel: 'Otak Sapi',
  },
  'kremesan-hati-ayam': {
    band: '#942F3D',
    bandDark: '#651C26',
    tint: '#F9DDE1',
    fillLight: '#E0AE58',
    fillDark: '#AD7223',
    shortLabel: 'Hati Ayam',
  },
  'kremesan-ikan-lele': {
    band: '#3B7250',
    bandDark: '#254D35',
    tint: '#DCF0E3',
    fillLight: '#ECC772',
    fillDark: '#BE892C',
    shortLabel: 'Ikan Lele',
  },
  'kremesan-ayam-kampung': {
    band: '#B67B16',
    bandDark: '#82540A',
    tint: '#FCECC7',
    fillLight: '#F0CA73',
    fillDark: '#C68D2C',
    shortLabel: 'Ayam Kpg',
  },
  'kremesan-ikan-tenggiri': {
    band: '#1C5B99',
    bandDark: '#113B66',
    tint: '#D8EAFC',
    fillLight: '#ECC978',
    fillDark: '#BE8B30',
    shortLabel: 'Tenggiri',
  },
  'kremesan-ikan-kembung': {
    band: '#052C65',
    bandDark: '#031B40',
    tint: '#D5E9FA',
    fillLight: '#E9C06B',
    fillDark: '#B9842A',
    shortLabel: 'Kembung',
  },
  'kremesan-teri-nasi': {
    band: '#3D5F82',
    bandDark: '#263E57',
    tint: '#DFEAF4',
    fillLight: '#EED086',
    fillDark: '#C2943B',
    shortLabel: 'Teri Nasi',
  },
  'kremesan-daging-sapi': {
    band: '#703A29',
    bandDark: '#4B2418',
    tint: '#F3E0D8',
    fillLight: '#E2B15B',
    fillDark: '#AE7423',
    shortLabel: 'Daging Sapi',
  },
  'abon-ayam': {
    band: '#B9781A',
    bandDark: '#85530C',
    tint: '#FBF0D9',
    fillLight: '#E5B25C',
    fillDark: '#B77B25',
    shortLabel: 'ABON AYAM',
  },
  'abon-ikan-lele': {
    band: '#2F6F52',
    bandDark: '#1E4C37',
    tint: '#DFF0E7',
    fillLight: '#DFB664',
    fillDark: '#AE802E',
    shortLabel: 'ABON LELE',
  },
};

function sanitizeId(slug: string): string {
  return slug.replace(/[^a-z0-9_-]/gi, '');
}

/**
 * Miniature SobatBunda baby spoon SVG layer used in both Jar & Pouch scoop sequences.
 * Bowl rests around (56, 21) with ergonomic rounded cream handle extending upper-right.
 */
const BabySpoonGeometry: React.FC<{
  mode: 'kremesan' | 'abon';
  fillGradId: string;
  fillDark: string;
}> = ({ mode, fillGradId, fillDark }) => (
  <g className="sb-pkg-spoon-body">
    {/* Baby Spoon Handle & Bowl */}
    <path
      d="M45 21.5 C45 17, 52 15, 61.5 17 C65.5 17.8, 67.5 19.2, 68.5 19 C76.5 16.8, 86.5 11.2, 96.5 4.2 C100.5 1.5, 105.5 3.8, 103.5 7.8 C101.2 12.2, 88 18.2, 68 22.8 C65.5 23.4, 63.5 25.5, 60.5 26.5 C52 28.5, 45 26.2, 45 21.5 Z"
      fill="#FFF7E8"
      stroke="#052C65"
      strokeWidth="1.05"
      strokeLinejoin="round"
    />
    {/* Baby Spoon Bowl Hollow */}
    <path
      d="M48.2 21.3 C48.2 18.4, 53.5 17.2, 60.2 18.6 C64.2 19.4, 64.5 22.6, 60.2 24 C53.5 25.6, 48.2 24, 48.2 21.3 Z"
      fill="#F3E5CA"
    />
    {/* Burgundy Handle Tip Accent */}
    <circle cx="98.2" cy="7.1" r="2.1" fill="#6B1F2B" />

    {mode === 'kremesan' ? (
      /* Golden Crispy Kremesan Mound on Spoon */
      <g className="sb-pkg-spoon-scoop">
        <path
          d="M46.2 20 C47 12.5, 53.6 9.8, 60.2 11.2 C64.8 12.3, 66.8 16.4, 64.8 20.5 Q55.6 22.9 46.2 20 Z"
          fill={`url(#${fillGradId})`}
          stroke={fillDark}
          strokeWidth="0.6"
        />
        <circle cx="52" cy="15.8" r="1.25" fill="#8F5516" opacity="0.5" />
        <circle cx="58.5" cy="14.2" r="1.15" fill="#FFF3CE" opacity="0.75" />
        <circle cx="56" cy="18.2" r="1.05" fill="#8F5516" opacity="0.45" />
        <circle cx="62" cy="17" r="1.2" fill="#FFF3CE" opacity="0.68" />
      </g>
    ) : (
      /* Fluffy Shredded Abon with Fine Fiber Texture (Serat Halus) */
      <g className="sb-pkg-spoon-scoop">
        <path
          d="M45.8 20.2 C46.6 12, 53.2 9.4, 59.8 10.4 C64.8 11.2, 67 15.8, 65.2 20.4 Q55.5 22.9 45.8 20.2 Z"
          fill={`url(#${fillGradId})`}
          stroke={fillDark}
          strokeWidth="0.58"
        />
        <g fill="none" strokeLinecap="round">
          <path d="M46.8 16.5 C50 12.2, 54 14.5, 57.5 11.2" stroke="#8C5214" strokeWidth="0.95" opacity="0.7" />
          <path d="M51 18.2 C55 15.2, 59 17.6, 63.8 14.2" stroke="#8C5214" strokeWidth="0.9" opacity="0.65" />
          <path d="M48.5 13.4 C52.5 10, 58 10.4, 62 12.6" stroke="#FFF3CE" strokeWidth="0.95" opacity="0.8" />
          <path d="M53.5 19.6 C57.5 17.8, 61.5 19.6, 66.2 17.5" stroke="#8C5214" strokeWidth="0.88" opacity="0.6" />
          <path d="M44.8 18.8 C46.8 17, 48.2 15.4, 49.5 16.8" stroke={fillDark} strokeWidth="0.85" opacity="0.74" />
          <path d="M62.5 12.2 C64.8 11.2, 66.4 12.6, 67.4 14.2" stroke={fillDark} strokeWidth="0.82" opacity="0.7" />
        </g>
      </g>
    )}
  </g>
);

export const ShelfPackagingArt: React.FC<{ item: SupplierComparisonItem }> = ({ item }) => {
  const palette = VARIANT_PALETTES[item.slug] || {
    band: '#052C65',
    bandDark: '#031B40',
    tint: '#D8EEFA',
    fillLight: '#ECC670',
    fillDark: '#BF882B',
    shortLabel: item.variantLabel,
  };

  const uid = sanitizeId(item.slug);

  if (item.category === 'abon') {
    // Standing Pouch Packaging (2 Abon variants)
    // Paint order places the spoon in the FOREGROUND after all pouch layers, using a phase-active
    // immersion mask ONLY while the spoon dips inside the open pouch mouth.
    return (
      <svg
        viewBox="0 0 120 132"
        className="sb-shelf-pkg-svg is-pouch"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={`pouch-body-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F1E5CE" />
            <stop offset="18%" stopColor="#FFFDF8" />
            <stop offset="56%" stopColor="#FFF8EA" />
            <stop offset="86%" stopColor="#F4E8D2" />
            <stop offset="100%" stopColor="#E4D4B8" />
          </linearGradient>
          <linearGradient id={`pouch-gusset-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E9DABF" />
            <stop offset="100%" stopColor="#D7C3A1" />
          </linearGradient>
          <linearGradient id={`pouch-band-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={palette.bandDark} />
            <stop offset="25%" stopColor={palette.band} />
            <stop offset="75%" stopColor={palette.band} />
            <stop offset="100%" stopColor={palette.bandDark} />
          </linearGradient>
          <linearGradient id={`pouch-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.fillLight} />
            <stop offset="100%" stopColor={palette.fillDark} />
          </linearGradient>
          <clipPath id={`pouch-lower-clip-${uid}`}>
            <path d="M20 26 Q60 28 100 26 L105 116 Q105 123 97 125 Q60 128 23 125 Q15 123 15 116 Z" />
          </clipPath>
          <clipPath id={`pouch-top-clip-${uid}`}>
            <path d="M24 14 Q60 12 96 14 Q99 14 99 18 L100 25 L98 27 L22 27 L20 25 L21 18 Q21 14 24 14 Z" />
          </clipPath>

          {/* Mask hides spoon lower tip ONLY while dipping inside the front pouch wall */}
          <mask
            id={`pouch-spoon-mask-${uid}`}
            maskUnits="userSpaceOnUse"
            x="-140"
            y="-140"
            width="400"
            height="400"
          >
            <rect x="-140" y="-140" width="400" height="400" fill="white" />
            <path
              className="sb-pouch-immersion-mask"
              d="M18 25.5 Q60 29 102 25.5 L108 132 L12 132 Z"
              fill="black"
            />
          </mask>
        </defs>

        {/* Layer 1: Back Zip Rim & Opened Pouch Interior */}
        <g className="sb-pouch-back-rim" clipPath={`url(#pouch-top-clip-${uid})`}>
          <rect x="12" y="12" width="96" height="16" fill={`url(#pouch-band-${uid})`} />
          <line x1="16" y1="22" x2="104" y2="22" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        </g>

        <g className="sb-pouch-mouth-layer">
          <ellipse cx="60" cy="23.8" rx="37.5" ry="6.4" fill={palette.bandDark} />
          <ellipse cx="60" cy="24.5" rx="34" ry="4.6" fill="#4B2B15" opacity="0.88" />
          {/* Peek of Shredded Abon Inside Opened Mouth */}
          <path
            d="M35 26 Q60 21.5 85 26 Q60 28.5 35 26 Z"
            fill={`url(#pouch-fill-${uid})`}
            opacity="0.95"
          />
          <path d="M43 25 C49 23.2, 58 24.6, 65 23.3" fill="none" stroke="#8C5214" strokeWidth="0.9" opacity="0.7" />
          <path d="M61 25.6 C68 24, 74 25.3, 79 24.6" fill="none" stroke="#FFF3CE" strokeWidth="0.9" opacity="0.75" />
        </g>

        {/* Layer 2: Front Pouch Body */}
        <g className="sb-pouch-front-body" clipPath={`url(#pouch-lower-clip-${uid})`}>
          {/* Matte Pouch Body */}
          <rect x="12" y="25" width="96" height="105" fill={`url(#pouch-body-${uid})`} />

          {/* Lower Header Band & Front Mouth Seam */}
          <rect x="12" y="25" width="96" height="9" fill={`url(#pouch-band-${uid})`} />
          <line x1="16" y1="28" x2="104" y2="28" stroke="rgba(255,247,232,0.75)" strokeWidth="1.2" />
          <line x1="16" y1="30.5" x2="104" y2="30.5" stroke="rgba(5,44,101,0.16)" strokeWidth="0.7" />

          {/* Variant Tint Accent Panel */}
          <rect x="22" y="40" width="76" height="66" rx="7" fill={palette.tint} opacity="0.6" />

          {/* Brand & Variant Typography on Pouch */}
          <text
            x="60"
            y="49"
            textAnchor="middle"
            fontSize="6.5"
            fontWeight="800"
            letterSpacing="1.3"
            fill={palette.bandDark}
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            MOMACY
          </text>
          <rect x="44" y="52.5" width="32" height="1.2" rx="0.6" fill={palette.band} opacity="0.45" />
          <text
            x="60"
            y="65"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#052C65"
            fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
          >
            {palette.shortLabel}
          </text>
          <text
            x="60"
            y="74.5"
            textAnchor="middle"
            fontSize="5.8"
            fontWeight="700"
            letterSpacing="0.5"
            fill="#6B1F2B"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            MPASI {item.ageRange}
          </text>

          {/* Transparent Peek Window Showing Fluffy Abon Texture */}
          <rect
            x="32"
            y="81"
            width="56"
            height="20"
            rx="10"
            fill={`url(#pouch-fill-${uid})`}
            stroke="#FFFDF8"
            strokeWidth="1.6"
          />
          <g opacity="0.55" stroke="#8C5214" strokeLinecap="round" fill="none">
            <path d="M39 91 C44 87, 49 94, 54 89" strokeWidth="1.2" />
            <path d="M51 94 C56 90, 62 95, 67 90" strokeWidth="1.1" />
            <path d="M64 88 C69 93, 74 87, 79 92" strokeWidth="1.2" />
            <path d="M43 96 C48 93, 53 97, 59 95" strokeWidth="1" />
            <path d="M67 96 C72 93, 76 96, 81 94" strokeWidth="1" />
          </g>

          {/* Bottom Stand-Up Gusset Fold */}
          <path
            d="M15 113 Q60 108 105 113 L106 128 L14 128 Z"
            fill={`url(#pouch-gusset-${uid})`}
          />
          <path
            d="M22 117 Q60 112 98 117"
            fill="none"
            stroke="rgba(107, 31, 43, 0.16)"
            strokeWidth="1"
          />
          <rect x="14" y="109.5" width="92" height="3.2" fill={palette.band} opacity="0.88" />

          {/* Matte Foil Dimensional Highlight */}
          <path d="M27 25 L24 124 L32 124 L34 25 Z" fill="rgba(255, 255, 255, 0.36)" />
          <path d="M88 25 L91 124 L96 124 L93 25 Z" fill="rgba(5, 44, 101, 0.06)" />
        </g>

        {/* Layer 3: Front Zip Seal Flap (Folds Down Along Zip Seam To Unseal Mouth Naturally) */}
        <g className="sb-pouch-zip-group" clipPath={`url(#pouch-top-clip-${uid})`}>
          <rect x="12" y="12" width="96" height="15" fill={`url(#pouch-band-${uid})`} />
          <line x1="16" y1="22" x2="104" y2="22" stroke="rgba(255,255,255,0.55)" strokeWidth="1.1" />
          <path d="M27 14 L26 27 L34 27 L34 14 Z" fill="rgba(255, 255, 255, 0.24)" />
          <line
            className="sb-pouch-zip-glint"
            x1="20"
            y1="22"
            x2="38"
            y2="22"
            stroke="#FFFDF8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        {/* Crisp Silhouette Hairlines */}
        <path
          d="M99 27 L100 29 L105 116 Q105 123 97 125 Q60 128 23 125 Q15 123 15 116 L20 29 L21 27"
          fill="none"
          stroke="rgba(5, 44, 101, 0.22)"
          strokeWidth="1"
        />
        <path
          className="sb-pouch-top-outline"
          d="M21 27 L20 25 L21 18 Q21 14 24 14 Q60 12 96 14 Q99 14 99 18 L100 25 L99 27"
          fill="none"
          stroke="rgba(5, 44, 101, 0.22)"
          strokeWidth="1"
        />

        {/* Layer 4 (FOREGROUND): Baby Spoon Carrying Fibrous Abon — Unmasked Once Above Pouch */}
        <g mask={`url(#pouch-spoon-mask-${uid})`}>
          <g className="sb-pouch-spoon-group">
            <BabySpoonGeometry
              mode="abon"
              fillGradId={`pouch-fill-${uid}`}
              fillDark={palette.fillDark}
            />
          </g>
        </g>

        {/* Layer 5 (FOREGROUND): Delicate Falling Abon Fiber Wisps Beneath Lifted Spoon */}
        <g className="sb-pouch-fibers-layer" fill="none" strokeLinecap="round">
          <path d="M68 10 C69.5 11.4, 71 10.2, 72.2 11.5" stroke="#8C5214" strokeWidth="1" />
          <path d="M75.5 11.5 C77 10.4, 78.5 12, 79.5 10.8" stroke={palette.fillDark} strokeWidth="0.95" />
          <path d="M71.5 13 C73 14.2, 74.5 12.8, 75.8 14" stroke="#D99B38" strokeWidth="0.9" />
        </g>
      </svg>
    );
  }

  // Transparent Jar with White Lid (10 Kremesan variants)
  // Paint order places the spoon in the FOREGROUND after jar & lid, using an active immersion
  // mask ONLY while the spoon bowl dips inside the kremesan contents.
  return (
    <svg
      viewBox="0 0 120 132"
      className="sb-shelf-pkg-svg is-jar"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Clear PET Jar Body Wall Shading */}
        <linearGradient id={`jar-glass-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.78)" />
          <stop offset="16%" stopColor="rgba(255, 255, 255, 0.26)" />
          <stop offset="50%" stopColor="rgba(255, 255, 255, 0.08)" />
          <stop offset="84%" stopColor="rgba(255, 255, 255, 0.2)" />
          <stop offset="100%" stopColor="rgba(5, 44, 101, 0.12)" />
        </linearGradient>

        {/* White Lid Shading */}
        <linearGradient id={`jar-lid-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E6EBF2" />
          <stop offset="22%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#FAFBFC" />
          <stop offset="100%" stopColor="#DCE2EB" />
        </linearGradient>

        {/* Golden Crispy Kremesan Contents */}
        <linearGradient id={`jar-fill-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={palette.fillDark} />
          <stop offset="28%" stopColor={palette.fillLight} />
          <stop offset="68%" stopColor={palette.fillLight} />
          <stop offset="100%" stopColor={palette.fillDark} />
        </linearGradient>

        {/* Label Accent Band */}
        <linearGradient id={`jar-band-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={palette.bandDark} />
          <stop offset="24%" stopColor={palette.band} />
          <stop offset="76%" stopColor={palette.band} />
          <stop offset="100%" stopColor={palette.bandDark} />
        </linearGradient>

        <clipPath id={`jar-body-clip-${uid}`}>
          <rect x="24" y="34" width="72" height="92" rx="11" />
        </clipPath>

        {/* Mask obscures submerged spoon bowl ONLY during the inside-jar scoop phase */}
        <mask
          id={`jar-spoon-mask-${uid}`}
          maskUnits="userSpaceOnUse"
          x="-140"
          y="-140"
          width="400"
          height="400"
        >
          <rect x="-140" y="-140" width="400" height="400" fill="white" />
          <path
            className="sb-jar-immersion-mask"
            d="M24 46.5 Q42 42.5 60 46.5 T96 45.5 L96 128 L24 128 Z"
            fill="black"
          />
        </mask>
      </defs>

      {/* Layer 1: Transparent Jar Wall, Kremesan Granules & Wrap-Around Label */}
      <g className="sb-jar-contents-layer" clipPath={`url(#jar-body-clip-${uid})`}>
        {/* Clear Jar Interior Void (Upper Airspace) */}
        <rect x="24" y="34" width="72" height="92" fill="rgba(255, 253, 248, 0.44)" />

        {/* Subtle Inner Glass Mouth Curve */}
        <ellipse
          cx="60"
          cy="36.2"
          rx="32"
          ry="3.6"
          fill="rgba(5, 44, 101, 0.08)"
          className="sb-jar-back-rim"
        />

        {/* Visible Kremesan Product Granules inside Clear Jar */}
        <path
          d="M24 46 Q42 42 60 46 T96 45 L96 126 L24 126 Z"
          fill={`url(#jar-fill-${uid})`}
        />
        {/* Subtle Scoop Hollow Indentation */}
        <ellipse
          className="sb-jar-scoop-hollow"
          cx="62"
          cy="47"
          rx="12.5"
          ry="3"
          fill={palette.fillDark}
        />

        {/* Crispy Flake Texture Dots inside Transparent Jar */}
        <g fill="#8F5516" opacity="0.28">
          <circle cx="33" cy="52" r="2.1" />
          <circle cx="44" cy="49" r="1.7" />
          <circle cx="57" cy="53" r="2.3" />
          <circle cx="71" cy="50" r="1.8" />
          <circle cx="84" cy="54" r="2.1" />
          <circle cx="38" cy="60" r="1.6" />
          <circle cx="65" cy="58" r="1.9" />
          <circle cx="79" cy="61" r="1.5" />
          <circle cx="34" cy="112" r="2" />
          <circle cx="49" cy="116" r="1.8" />
          <circle cx="63" cy="113" r="2.2" />
          <circle cx="77" cy="117" r="1.7" />
          <circle cx="88" cy="112" r="1.6" />
        </g>
        <g fill="#FFF3CE" opacity="0.45">
          <circle cx="39" cy="54" r="1.5" />
          <circle cx="52" cy="51" r="1.4" />
          <circle cx="75" cy="53" r="1.7" />
          <circle cx="42" cy="114" r="1.6" />
          <circle cx="71" cy="115" r="1.5" />
        </g>

        {/* Thick Clear Jar Bottom Glass Rim */}
        <rect x="24" y="119" width="72" height="7" fill="rgba(255, 255, 255, 0.48)" />
        <line x1="26" y1="120" x2="94" y2="120" stroke="rgba(5, 44, 101, 0.14)" strokeWidth="0.9" />

        {/* Wrap-Around Cream & Color-Coded Label */}
        <rect x="24" y="64" width="72" height="43" fill="#FFF8EB" />
        <rect x="24" y="64" width="72" height="8.5" fill={`url(#jar-band-${uid})`} />
        <rect x="24" y="102.5" width="72" height="4.5" fill={`url(#jar-band-${uid})`} />

        {/* Subtle Cylindrical Label Shading */}
        <rect x="24" y="64" width="11" height="43" fill="rgba(5, 44, 101, 0.06)" />
        <rect x="85" y="64" width="11" height="43" fill="rgba(5, 44, 101, 0.09)" />

        {/* Label Typography */}
        <text
          x="60"
          y="70.5"
          textAnchor="middle"
          fontSize="5.4"
          fontWeight="800"
          letterSpacing="1.2"
          fill="#FFF7E8"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          MOMACY
        </text>
        <text
          x="60"
          y="85.5"
          textAnchor="middle"
          fontSize="9.8"
          fontWeight="700"
          fill="#052C65"
          fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
        >
          {palette.shortLabel}
        </text>
        <text
          x="60"
          y="96.5"
          textAnchor="middle"
          fontSize="6"
          fontWeight="700"
          letterSpacing="0.4"
          fill="#6B1F2B"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          KREMESAN · {item.ageRange}
        </text>

        {/* Glass Wall Reflections & Translucent Lip */}
        <rect x="24" y="34" width="72" height="92" fill={`url(#jar-glass-${uid})`} opacity="0.58" />
        <rect x="29" y="36" width="5.5" height="86" rx="2.5" fill="rgba(255, 255, 255, 0.34)" />
        <rect x="36.5" y="38" width="2" height="82" rx="1" fill="rgba(255, 255, 255, 0.2)" />
        <path
          d="M27 36.2 Q60 39.2 93 36.2"
          fill="none"
          stroke="rgba(255, 255, 255, 0.62)"
          strokeWidth="1.1"
        />
      </g>

      {/* Transparent Jar Silhouette Outline */}
      <rect
        x="24"
        y="34"
        width="72"
        height="92"
        rx="11"
        fill="none"
        stroke="rgba(5, 44, 101, 0.22)"
        strokeWidth="1.05"
      />

      {/* Layer 2: White Twist-Off Lid Group (Lifts First, Then Shifts Left With Slight Tilt) */}
      <g className="sb-jar-lid-group">
        {/* Jar Neck Shadow Under Cap */}
        <rect x="27" y="32.5" width="66" height="3.5" rx="1.5" fill="rgba(5, 44, 101, 0.14)" />

        {/* White Twist-Off Lid */}
        <rect
          x="23"
          y="15"
          width="74"
          height="18.5"
          rx="4"
          fill={`url(#jar-lid-${uid})`}
          stroke="rgba(5, 44, 101, 0.2)"
          strokeWidth="1"
        />
        {/* Top Rim Highlight of White Lid */}
        <line x1="27" y1="17.2" x2="93" y2="17.2" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.9" />
        {/* Subtle Vertical Grip Ribs on White Lid */}
        <g stroke="rgba(5, 44, 101, 0.1)" strokeWidth="0.9">
          <line x1="29" y1="18.5" x2="29" y2="30.5" />
          <line x1="34" y1="18.5" x2="34" y2="30.5" />
          <line x1="39" y1="18.5" x2="39" y2="30.5" />
          <line x1="81" y1="18.5" x2="81" y2="30.5" />
          <line x1="86" y1="18.5" x2="86" y2="30.5" />
          <line x1="91" y1="18.5" x2="91" y2="30.5" />
        </g>
        {/* Subtle Lid Bottom Collar */}
        <line x1="24" y1="30.5" x2="96" y2="30.5" stroke="rgba(5, 44, 101, 0.12)" strokeWidth="0.8" />
      </g>

      {/* Layer 3 (FOREGROUND): Baby Spoon + Golden Kremesan — Masked Only Inside Jar Contents */}
      <g mask={`url(#jar-spoon-mask-${uid})`}>
        <g className="sb-jar-spoon-group">
          <BabySpoonGeometry
            mode="kremesan"
            fillGradId={`jar-fill-${uid}`}
            fillDark={palette.fillDark}
          />
        </g>
      </g>

      {/* Layer 4 (FOREGROUND): Small Crispy Crumbs Falling Back Into Open Jar */}
      <g className="sb-jar-crumbs-layer">
        <circle cx="72" cy="18.5" r="1.4" fill={palette.fillLight} stroke="#8F5516" strokeWidth="0.45" />
        <circle cx="77.5" cy="20" r="1.15" fill={palette.fillDark} />
        <circle cx="82.5" cy="18" r="1.3" fill={palette.fillLight} stroke="#8F5516" strokeWidth="0.4" />
        <circle cx="75" cy="22" r="0.95" fill="#FFF3CE" />
      </g>
    </svg>
  );
};
