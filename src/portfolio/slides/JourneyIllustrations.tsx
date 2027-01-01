import React from 'react';

export type JourneyStageId = 'discover' | 'explore' | 'shop' | 'return';

interface TreeSpec {
  id: string;
  x: string;
  bottom: string;
  w: string;
  variant: 'slender' | 'oval' | 'organic';
  canopy: string;
  accent: string;
  trunk: string;
  swayDur: string;
  swayDelay: string;
  swayDeg: string;
  flexDeg: string;
  z?: number;
}

// 10 minimal flat 2D trees distributed naturally along far-left, bottom-left, bottom-mid, and right hills
const LIVING_TREES: TreeSpec[] = [
  {
    id: 't1',
    x: '1.6%',
    bottom: '6.5%',
    w: 'clamp(28px, 3.1vw, 44px)',
    variant: 'oval',
    canopy: '#8EC1DA',
    accent: '#BCE4F4',
    trunk: '#052C65',
    swayDur: '6.1s',
    swayDelay: '-0.8s',
    swayDeg: '3.2deg',
    flexDeg: '1.8deg',
  },
  {
    id: 't2',
    x: '4.9%',
    bottom: '5.5%',
    w: 'clamp(22px, 2.3vw, 34px)',
    variant: 'slender',
    canopy: '#F1B3B8',
    accent: '#FCC4C4',
    trunk: '#6B1F2B',
    swayDur: '4.9s',
    swayDelay: '-2.1s',
    swayDeg: '4.1deg',
    flexDeg: '2.1deg',
  },
  {
    id: 't3',
    x: '8.2%',
    bottom: '3.6%',
    w: 'clamp(19px, 2vw, 29px)',
    variant: 'organic',
    canopy: '#B6CDBA',
    accent: '#CFE0D2',
    trunk: '#4E5F52',
    swayDur: '5.5s',
    swayDelay: '-3.4s',
    swayDeg: '3.5deg',
    flexDeg: '1.5deg',
  },
  {
    id: 't4',
    x: '16.5%',
    bottom: '1.8%',
    w: 'clamp(16px, 1.65vw, 24px)',
    variant: 'slender',
    canopy: '#F4C6C8',
    accent: '#FFE5E5',
    trunk: '#6B1F2B',
    swayDur: '4.5s',
    swayDelay: '-1.3s',
    swayDeg: '4.3deg',
    flexDeg: '2deg',
  },
  {
    id: 't5',
    x: '27.4%',
    bottom: '1.4%',
    w: 'clamp(20px, 2.1vw, 30px)',
    variant: 'oval',
    canopy: '#9CCCE2',
    accent: '#D5EEF8',
    trunk: '#052C65',
    swayDur: '6.6s',
    swayDelay: '-4.2s',
    swayDeg: '2.8deg',
    flexDeg: '1.4deg',
  },
  {
    id: 't6',
    x: '51.5%',
    bottom: '2.2%',
    w: 'clamp(18px, 1.85vw, 27px)',
    variant: 'organic',
    canopy: '#B7CEBC',
    accent: '#D4E4D7',
    trunk: '#4B5E50',
    swayDur: '5.2s',
    swayDelay: '-1.9s',
    swayDeg: '3.6deg',
    flexDeg: '1.7deg',
  },
  {
    id: 't7',
    x: '68.6%',
    bottom: '1.5%',
    w: 'clamp(17px, 1.8vw, 26px)',
    variant: 'slender',
    canopy: '#F2B8BD',
    accent: '#FAD7D9',
    trunk: '#6B1F2B',
    swayDur: '4.7s',
    swayDelay: '-2.9s',
    swayDeg: '4.4deg',
    flexDeg: '2.1deg',
  },
  {
    id: 't8',
    x: '90.6%',
    bottom: '2.5%',
    w: 'clamp(19px, 2.05vw, 30px)',
    variant: 'organic',
    canopy: '#B2CAB7',
    accent: '#D0E1D3',
    trunk: '#4E5F52',
    swayDur: '5.8s',
    swayDelay: '-0.4s',
    swayDeg: '3.4deg',
    flexDeg: '1.8deg',
  },
  {
    id: 't9',
    x: '93.8%',
    bottom: '5.2%',
    w: 'clamp(22px, 2.3vw, 34px)',
    variant: 'slender',
    canopy: '#F0B2B8',
    accent: '#FCC4C4',
    trunk: '#6B1F2B',
    swayDur: '5.1s',
    swayDelay: '-3.7s',
    swayDeg: '4deg',
    flexDeg: '2.2deg',
  },
  {
    id: 't10',
    x: '96.6%',
    bottom: '6.8%',
    w: 'clamp(27px, 2.95vw, 42px)',
    variant: 'oval',
    canopy: '#8EC1DA',
    accent: '#CBEAF6',
    trunk: '#052C65',
    swayDur: '6.4s',
    swayDelay: '-1.5s',
    swayDeg: '2.9deg',
    flexDeg: '1.6deg',
  },
];

interface FlowerSpec {
  id: string;
  x: string;
  bottom: string;
  scale: number;
  petal: string;
  center: string;
  stem: string;
  dur: string;
  delay: string;
  deg: string;
}

// 15 small grouped wildflowers scattered naturally across the lower rolling hills
const LIVING_FLOWERS: FlowerSpec[] = [
  // Cluster 1 — bottom-left meadow
  { id: 'f1', x: '7.1%', bottom: '2.8%', scale: 0.92, petal: '#FCC4C4', center: '#FFF7E8', stem: '#5D7B65', dur: '3.6s', delay: '-0.5s', deg: '5.2deg' },
  { id: 'f2', x: '11.4%', bottom: '2.1%', scale: 0.78, petal: '#FFF7E8', center: '#E79CA6', stem: '#5D7B65', dur: '2.9s', delay: '-1.4s', deg: '4.5deg' },
  { id: 'f3', x: '12.6%', bottom: '1.5%', scale: 1.0, petal: '#A7D6EB', center: '#FFF7E8', stem: '#496E62', dur: '4.2s', delay: '-2.2s', deg: '4deg' },
  { id: 'f4', x: '14.1%', bottom: '2.3%', scale: 0.74, petal: '#FCC4C4', center: '#6B1F2B', stem: '#5D7B65', dur: '3.1s', delay: '-0.9s', deg: '5.5deg' },
  // Cluster 2 — near left-center hill curve
  { id: 'f5', x: '22.8%', bottom: '1.2%', scale: 0.88, petal: '#FFF7E8', center: '#E89AA5', stem: '#5B7662', dur: '3.8s', delay: '-1.8s', deg: '4.8deg' },
  { id: 'f6', x: '24.2%', bottom: '2.0%', scale: 0.76, petal: '#FCC4C4', center: '#FFF7E8', stem: '#5B7662', dur: '2.8s', delay: '-0.2s', deg: '5.6deg' },
  { id: 'f7', x: '25.5%', bottom: '1.0%', scale: 0.9, petal: '#B9E1F2', center: '#052C65', stem: '#496E62', dur: '4.4s', delay: '-2.6s', deg: '4.2deg' },
  // Cluster 3 — mid-meadow
  { id: 'f8', x: '55.4%', bottom: '1.4%', scale: 0.84, petal: '#FCC4C4', center: '#FFF7E8', stem: '#5D7B65', dur: '3.4s', delay: '-1.1s', deg: '4.9deg' },
  { id: 'f9', x: '56.9%', bottom: '2.1%', scale: 0.72, petal: '#FFF7E8', center: '#E596A1', stem: '#5D7B65', dur: '2.7s', delay: '-2.4s', deg: '5.4deg' },
  { id: 'f10', x: '63.2%', bottom: '1.6%', scale: 0.94, petal: '#B7E0F1', center: '#FFF7E8', stem: '#496E62', dur: '4.1s', delay: '-0.7s', deg: '4.3deg' },
  { id: 'f11', x: '64.7%', bottom: '0.9%', scale: 0.76, petal: '#FCC4C4', center: '#FFF7E8', stem: '#5D7B65', dur: '3.2s', delay: '-3.0s', deg: '5.1deg' },
  // Cluster 4 — bottom-right meadow
  { id: 'f12', x: '74.5%', bottom: '1.2%', scale: 0.82, petal: '#FFF7E8', center: '#E79CA6', stem: '#5B7662', dur: '3.7s', delay: '-1.5s', deg: '4.6deg' },
  { id: 'f13', x: '84.8%', bottom: '1.8%', scale: 0.96, petal: '#FCC4C4', center: '#FFF7E8', stem: '#5D7B65', dur: '4.5s', delay: '-0.3s', deg: '4.1deg' },
  { id: 'f14', x: '86.4%', bottom: '1.0%', scale: 0.74, petal: '#B4DFEE', center: '#052C65', stem: '#496E62', dur: '3.0s', delay: '-2.1s', deg: '5.4deg' },
  { id: 'f15', x: '87.9%', bottom: '2.2%', scale: 0.85, petal: '#FFF7E8', center: '#E79CA6', stem: '#5D7B65', dur: '3.9s', delay: '-1.0s', deg: '4.7deg' },
];

interface GrassSpec {
  id: string;
  x: string;
  bottom: string;
  w: string;
  color: string;
  dur: string;
  delay: string;
  deg: string;
}

// 7 minimal grass tufts hugging the hill crest
const GRASS_TUFTS: GrassSpec[] = [
  { id: 'g1', x: '3.4%', bottom: '3.8%', w: 'clamp(16px, 1.5vw, 22px)', color: '#7EA289', dur: '3.1s', delay: '-0.4s', deg: '5.5deg' },
  { id: 'g2', x: '19.4%', bottom: '1.6%', w: 'clamp(15px, 1.4vw, 20px)', color: '#8DAE96', dur: '2.7s', delay: '-1.6s', deg: '6deg' },
  { id: 'g3', x: '30.5%', bottom: '0.8%', w: 'clamp(14px, 1.3vw, 19px)', color: '#7EA289', dur: '3.5s', delay: '-2.3s', deg: '4.8deg' },
  { id: 'g4', x: '49.2%', bottom: '1.2%', w: 'clamp(16px, 1.5vw, 22px)', color: '#8DAE96', dur: '2.9s', delay: '-0.9s', deg: '5.8deg' },
  { id: 'g5', x: '66.4%', bottom: '1.1%', w: 'clamp(15px, 1.4vw, 21px)', color: '#7EA289', dur: '3.3s', delay: '-1.8s', deg: '5.2deg' },
  { id: 'g6', x: '77.8%', bottom: '0.9%', w: 'clamp(14px, 1.3vw, 19px)', color: '#8DAE96', dur: '2.6s', delay: '-0.2s', deg: '6.2deg' },
  { id: 'g7', x: '92.4%', bottom: '3.6%', w: 'clamp(16px, 1.5vw, 22px)', color: '#7EA289', dur: '3.4s', delay: '-2.7s', deg: '5deg' },
];

const FlatTreeSvg: React.FC<{ spec: TreeSpec }> = ({ spec }) => {
  if (spec.variant === 'slender') {
    return (
      <svg viewBox="0 0 40 76" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g className="sb-jrn-tree-trunk">
          <path d="M20 74V36" stroke={spec.trunk} strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.82" />
          <path d="M20 53L14.5 46" stroke={spec.trunk} strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.7" />
        </g>
        <g className="sb-jrn-tree-canopy">
          <ellipse cx="20" cy="29" rx="10.5" ry="21" fill={spec.canopy} />
          <ellipse cx="17.5" cy="23" rx="4.5" ry="9.5" fill={spec.accent} fillOpacity="0.55" />
          <path d="M20 49V26" stroke={spec.trunk} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.28" />
        </g>
      </svg>
    );
  }
  if (spec.variant === 'organic') {
    return (
      <svg viewBox="0 0 54 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g className="sb-jrn-tree-trunk">
          <path d="M27 68V39" stroke={spec.trunk} strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.82" />
          <path d="M27 52L33 44.5" stroke={spec.trunk} strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.65" />
        </g>
        <g className="sb-jrn-tree-canopy">
          <path
            d="M27 8C37 8 44 16 43 26C47 30 45 40 37 42H17C9 40 7 31 11 26C10 16 17 8 27 8Z"
            fill={spec.canopy}
          />
          <circle cx="22" cy="21" r="6.5" fill={spec.accent} fillOpacity="0.55" />
          <path d="M27 41V22" stroke={spec.trunk} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.24" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 50 78" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g className="sb-jrn-tree-trunk">
        <path d="M25 76V37" stroke={spec.trunk} strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.82" />
        <path d="M25 56L19 48" stroke={spec.trunk} strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.68" />
        <path d="M25 50L31.5 43" stroke={spec.trunk} strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.62" />
      </g>
      <g className="sb-jrn-tree-canopy">
        <ellipse cx="25" cy="29" rx="15.5" ry="20.5" fill={spec.canopy} />
        <ellipse cx="20.5" cy="22" rx="7" ry="10.5" fill={spec.accent} fillOpacity="0.52" />
        <path d="M25 48V24" stroke={spec.trunk} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.24" />
      </g>
    </svg>
  );
};

/**
 * Option B — Modern Journey (Living Breeze) landscape scenery behind the winding path:
 * - Clean Baby Blue sky with 4 varied seamless-looping white clouds
 * - Layered flat 2D rolling hills in Baby Blue, Cream, Soft Pink, and muted sage
 * - 10 varied flat 2D trees with dual-pivot base + flexible canopy wind sway
 * - 15 small grouped wildflowers with gentle stem bend + secondary petal motion
 * - 7 minimal grass tufts along the hill crests
 * All ambient animations pause cleanly when the slide is inactive.
 */
export const JourneyAmbientScenery: React.FC = () => {
  return (
    <div className="sb-jrn-scenery" aria-hidden="true">
      {/* 4 varied clean flat white clouds drifting continuously & seamlessly across the sky */}
      <svg
        className="sb-jrn-cloud sb-jrn-cloud-1"
        viewBox="0 0 180 62"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M22 52H158C168 52 174 45 174 37C174 29 167 22 158 22C154 10 143 4 130 5C121 5 113 10 109 17C104 11 96 8 87 9C75 10 66 19 64 30C53 28 42 35 40 45C29 45 20 48 22 52Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-2"
        viewBox="0 0 148 50"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M16 42H130C138 42 143 36 143 29C143 22 137 17 129 17C125 8 116 4 105 5C97 6 90 10 86 16C80 12 72 11 66 14C56 17 50 24 49 32C38 31 28 36 27 40C21 40 16 41 16 42Z"
          fill="#FFFFFF"
          fillOpacity="0.78"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-3"
        viewBox="0 0 128 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M14 37H114C121 37 125 32 125 26C125 20 120 15 113 15C110 8 101 4 92 5C84 6 78 10 74 15C68 12 60 12 54 16C45 17 39 24 38 31C28 31 19 34 14 37Z"
          fill="#FFFDF8"
          fillOpacity="0.82"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-4"
        viewBox="0 0 162 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M18 47H144C153 47 159 40 159 32C159 24 152 18 143 18C138 9 127 4 116 5C108 6 101 11 97 17C91 12 83 10 75 12C65 14 57 22 56 32C45 31 35 37 33 43C25 43 19 45 18 47Z"
          fill="#FFFFFF"
          fillOpacity="0.68"
        />
      </svg>

      {/* Layered flat 2D rolling hills: Baby Blue, Soft Pink, Cream, and muted sage */}
      <svg
        className="sb-jrn-hills"
        viewBox="0 0 1200 260"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Distant soft Baby Blue ridge */}
        <path
          d="M0 144C135 96 290 112 455 146C630 182 815 92 1010 118C1098 130 1154 142 1200 152V260H0V144Z"
          fill="#A1D2E8"
          fillOpacity="0.58"
        />
        {/* Soft Pink mid-hill */}
        <path
          d="M0 176C170 130 340 182 548 164C764 146 955 122 1200 168V260H0V176Z"
          fill="#FAD5D6"
          fillOpacity="0.62"
        />
        {/* Muted sage meadow roll */}
        <path
          d="M0 206C215 176 420 222 680 198C902 178 1068 184 1200 204V260H0V206Z"
          fill="#CFE0D2"
          fillOpacity="0.72"
        />
        {/* Warm Cream foreground cushion */}
        <path
          d="M0 228C260 212 490 244 745 224C955 208 1095 218 1200 230V260H0V228Z"
          fill="#FFF7E8"
          fillOpacity="0.9"
        />
      </svg>

      {/* 10 varied flat 2D trees swaying softly from their base with flexible canopies */}
      {LIVING_TREES.map((tree) => (
        <div
          key={tree.id}
          className="sb-jrn-tree-wrap"
          style={
            {
              left: tree.x,
              bottom: tree.bottom,
              width: tree.w,
              '--sway-dur': tree.swayDur,
              '--sway-delay': tree.swayDelay,
              '--sway-deg': tree.swayDeg,
              '--flex-deg': tree.flexDeg,
            } as React.CSSProperties
          }
        >
          <FlatTreeSvg spec={tree} />
        </div>
      ))}

      {/* 15 small grouped wildflowers with gentle stem sway & secondary petal motion */}
      {LIVING_FLOWERS.map((fl) => (
        <svg
          key={fl.id}
          className="sb-jrn-flower-wrap"
          viewBox="0 0 22 30"
          fill="none"
          style={
            {
              left: fl.x,
              bottom: fl.bottom,
              width: `calc(clamp(12px, 1.15vw, 17px) * ${fl.scale})`,
              '--sway-dur': fl.dur,
              '--sway-delay': fl.delay,
              '--sway-deg': fl.deg,
            } as React.CSSProperties
          }
        >
          <path d="M11 29V13" stroke={fl.stem} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11 22L7.5 19" stroke={fl.stem} strokeWidth="1.2" strokeLinecap="round" />
          <g className="sb-jrn-flower-head">
            <circle cx="11" cy="7.5" r="3" fill={fl.petal} />
            <circle cx="7.2" cy="11" r="3" fill={fl.petal} />
            <circle cx="14.8" cy="11" r="3" fill={fl.petal} />
            <circle cx="8.6" cy="14.6" r="2.7" fill={fl.petal} />
            <circle cx="13.4" cy="14.6" r="2.7" fill={fl.petal} />
            <circle cx="11" cy="11.2" r="2.3" fill={fl.center} />
          </g>
        </svg>
      ))}

      {/* 7 minimal grass tufts along the hill crests */}
      {GRASS_TUFTS.map((gr) => (
        <svg
          key={gr.id}
          className="sb-jrn-grass-wrap"
          viewBox="0 0 26 18"
          fill="none"
          style={
            {
              left: gr.x,
              bottom: gr.bottom,
              width: gr.w,
              '--sway-dur': gr.dur,
              '--sway-delay': gr.delay,
              '--sway-deg': gr.deg,
            } as React.CSSProperties
          }
        >
          <path
            d="M13 17C11.5 11 9.5 7 7 4M13 17C13 10.5 13.5 6 14 2M13 17C15 11.5 17.5 8 20.5 5.5"
            stroke={gr.color}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ))}

      {/* Single subtle minimalist sparkle accent near Repeat Order bubble (matching Option B mockup) */}
      <svg className="sb-jrn-sky-sparkle" viewBox="0 0 20 20" fill="none">
        <path
          d="M10 1.5L11.7 8.3L18.5 10L11.7 11.7L10 18.5L8.3 11.7L1.5 10L8.3 8.3L10 1.5Z"
          fill="#FFF7E8"
          stroke="#052C65"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

interface StopIllustrationProps {
  stage: JourneyStageId;
  active: boolean;
}

/**
 * Storybook destination landmarks, each with its signature arrival animation:
 * - Discover: gentle phone feed scroll + search icon pulse + educational card pop
 * - Explore: opening MPASI book cover & flipping pages + progressive nutrition info check
 * - Shop: subtle awning motion + hinged storefront door swinging open + product entering bag
 * - Return: warm cozy home window + natural rising food steam + gentle blooming heart
 */
export const StopIllustration: React.FC<StopIllustrationProps> = ({ stage, active }) => {
  if (stage === 'discover') {
    return (
      <svg
        className={`sb-jrn-illu is-discover ${active ? 'is-stage-active' : ''}`}
        viewBox="0 0 144 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <ellipse cx="72" cy="102" rx="54" ry="6.5" fill="#BCE4F4" fillOpacity="0.65" />

        {/* Screen glow halo when active */}
        <circle className="sb-jrn-phone-halo" cx="48" cy="54" r="34" fill="#BCE4F4" fillOpacity="0.35" />

        {/* Pop-out educational MPASI card */}
        <g className="sb-jrn-edu-card">
          <rect
            x="78"
            y="20"
            width="54"
            height="58"
            rx="9"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.2"
          />
          <rect x="85" y="28" width="40" height="17" rx="4" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.5" />
          <circle cx="94" cy="36.5" r="3.8" fill="#BCE4F4" />
          <path d="M101 34H119M101 39H115" stroke="#6B1F2B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M85 54H124M85 62H118M85 69H110" stroke="#6B1F2B" strokeWidth="2.1" strokeLinecap="round" />
        </g>

        {/* Smartphone body */}
        <rect
          x="18"
          y="10"
          width="64"
          height="90"
          rx="12"
          fill="#052C65"
          stroke="#052C65"
          strokeWidth="2.2"
        />
        <rect className="sb-jrn-phone-screen" x="23" y="17" width="54" height="73" rx="7" fill="#FFF7E8" />
        <rect x="42" y="13" width="16" height="2.6" rx="1.3" fill="#BCE4F4" />

        {/* Animated MPASI Search Bar with brief search icon pulse */}
        <rect
          x="27"
          y="24"
          width="46"
          height="16"
          rx="8"
          fill="#BCE4F4"
          stroke="#052C65"
          strokeWidth="1.6"
        />
        <g className="sb-jrn-search-icon">
          <circle cx="34.5" cy="32" r="3" stroke="#052C65" strokeWidth="1.6" />
          <path d="M36.8 34.2L39 36.4" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <rect className="sb-jrn-search-type" x="41.5" y="30.2" width="22" height="3.4" rx="1.7" fill="#052C65" />
        <rect className="sb-jrn-search-cursor" x="65" y="27.8" width="2" height="8.2" rx="1" fill="#6B1F2B" />

        {/* Scrolling feed preview clipped cleanly inside phone screen */}
        <clipPath id="sb-jrn-phone-feed-clip">
          <rect x="25" y="43" width="50" height="44" rx="4" />
        </clipPath>
        <g clipPath="url(#sb-jrn-phone-feed-clip)">
          <g className="sb-jrn-feed-scroll">
            <rect
              x="28"
              y="46"
              width="44"
              height="21"
              rx="5"
              fill="#FCC4C4"
              fillOpacity="0.72"
              stroke="#6B1F2B"
              strokeWidth="1.5"
            />
            <path d="M46.5 52L55.5 56.5L46.5 61V52Z" fill="#6B1F2B" />
            <path d="M29 74H68M29 81H57" stroke="#052C65" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
            {/* Second feed item entering smoothly during scroll */}
            <rect
              x="28"
              y="88"
              width="44"
              height="18"
              rx="5"
              fill="#BCE4F4"
              fillOpacity="0.75"
              stroke="#052C65"
              strokeWidth="1.4"
            />
            <circle cx="37" cy="97" r="4" fill="#FCC4C4" />
            <path d="M44 95H65M44 100H60" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    );
  }

  if (stage === 'explore') {
    return (
      <svg
        className={`sb-jrn-illu is-explore ${active ? 'is-stage-active' : ''}`}
        viewBox="0 0 148 114"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <ellipse cx="74" cy="104" rx="58" ry="6.5" fill="#FCC4C4" fillOpacity="0.52" />

        {/* Open MPASI Educational Book */}
        <g className="sb-jrn-book-group">
          <path
            className="sb-jrn-book-leaf-left"
            d="M14 48C29 42 44 43 54 51V92C43 86 27 85 14 91V48Z"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M21 59H46M21 67H43M21 75H39" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
          <path
            className="sb-jrn-book-page"
            d="M54 51C64 43 79 42 94 48V91C81 85 65 86 54 92V51Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="74" cy="63" r="7.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.7" />
          <path d="M62 78H86" stroke="#052C65" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Product info card + jar & pouch revealing */}
        <g className="sb-jrn-pkg-pop">
          <rect
            x="48"
            y="14"
            width="44"
            height="34"
            rx="6"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="2.1"
          />
          <rect x="46" y="10" width="24" height="7" rx="3.2" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.8" />
          <rect x="53" y="23" width="20" height="14" rx="3" fill="#BCE4F4" />
          <path d="M56 28.5H69M58 33H67" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
          {/* Nutrition checklist badge */}
          <g className="sb-jrn-check-pop">
            <circle cx="81" cy="30" r="6" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.6" />
            <path d="M78.5 30L80.2 31.8L83.8 28.2" stroke="#6B1F2B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>

        {/* TikTok LIVE mini smartphone */}
        <g>
          <rect x="98" y="16" width="38" height="66" rx="9" fill="#052C65" />
          <rect x="102" y="22" width="30" height="54" rx="5" fill="#FFF7E8" />
          <rect x="105.5" y="26" width="19" height="8" rx="2.5" fill="#6B1F2B" />
          <circle className="sb-jrn-live-dot" cx="109.5" cy="30" r="2" fill="#FCC4C4" />
          <path d="M113.5 30H121" stroke="#FFF7E8" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="117" cy="48" r="7" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.6" />
          <path d="M107 67C108.5 60 125.5 60 127 67" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (stage === 'shop') {
    return (
      <svg
        className={`sb-jrn-illu is-shop ${active ? 'is-stage-active' : ''}`}
        viewBox="0 0 148 114"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <ellipse cx="74" cy="104" rx="58" ry="6.5" fill="#BCE4F4" fillOpacity="0.65" />

        {/* Mini Storefront */}
        <rect x="16" y="40" width="72" height="56" rx="6" fill="#FFF7E8" stroke="#052C65" strokeWidth="2.2" />
        {/* Storefront display window */}
        <rect x="24" y="53" width="28" height="24" rx="4" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.8" />
        <path d="M29 61L35 55M31 67L41 57" stroke="#FFF7E8" strokeWidth="2" strokeLinecap="round" />

        {/* Glowing warm shop doorway interior behind animated door */}
        <rect x="59" y="52" width="21" height="44" rx="3" fill="#FFE7AE" stroke="#052C65" strokeWidth="1.6" />
        {/* Swinging Pink Salmon Storefront Door */}
        <g className="sb-jrn-shop-door">
          <rect x="59" y="52" width="21" height="44" rx="3" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.9" />
          <circle cx="75" cy="74" r="2" fill="#6B1F2B" />
        </g>

        {/* Striped Awning with subtle breeze sway */}
        <g className="sb-jrn-shop-awning">
          <path
            d="M11 40L20 20H84L93 40H11Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M28 20L24 40M45 20L42 40M61 20L63 40M77 20L81 40" stroke="#FFF7E8" strokeWidth="4" />
          <path
            d="M11 40C11 45 21 45 22 40C23 45 33 45 34 40C35 45 45 45 46 40C47 45 57 45 58 40C59 45 69 45 70 40C71 45 81 45 82 40C83 45 92 45 93 40"
            stroke="#6B1F2B"
            strokeWidth="2.1"
            fill="#FFF7E8"
          />
        </g>

        {/* Dropping Jar & Pouch into Shopping Bag */}
        <g className="sb-jrn-drop-jar">
          <rect x="94" y="14" width="19" height="23" rx="4" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.9" />
          <rect x="92" y="10" width="23" height="5.5" rx="2.5" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.6" />
        </g>
        <g className="sb-jrn-drop-pouch">
          <path
            d="M117 17H133L135.5 38H114.5L117 17Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </g>

        {/* Baby Blue Shopping Bag */}
        <g className="sb-jrn-bag-sway">
          <path d="M101 48C101 38 125 38 125 48" stroke="#052C65" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M89 48H137L132 96H94L89 48Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M113 77C113 77 104 71 104 65.5C104 62.5 106.5 60.5 109 60.5C110.8 60.5 112 61.6 113 63C114 61.6 115.2 60.5 117 60.5C119.5 60.5 122 62.5 122 65.5C122 71 113 77 113 77Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.6"
          />
        </g>
      </svg>
    );
  }

  // 04 Return: cozy home whose window lights up warmly + blooming heart + warm bowl & restock jar
  return (
    <svg
      className={`sb-jrn-illu is-return ${active ? 'is-stage-active' : ''}`}
      viewBox="0 0 148 114"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <ellipse cx="74" cy="104" rx="58" ry="6.5" fill="#FCC4C4" fillOpacity="0.58" />

      {/* Warm window light halo */}
      <circle className="sb-jrn-window-glow" cx="46" cy="67" r="22" fill="#FFE79E" fillOpacity="0" />

      {/* Cozy Home Frame */}
      <path d="M24 52V96H102V52" fill="#FFF7E8" stroke="#052C65" strokeWidth="2.2" strokeLinejoin="round" />
      <path
        d="M14 54L63 20L112 54"
        fill="#FCC4C4"
        stroke="#6B1F2B"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Illuminated Cozy Window */}
      <rect
        className="sb-jrn-home-window"
        x="34"
        y="56"
        width="22"
        height="21"
        rx="3.5"
        fill="#BCE4F4"
        stroke="#052C65"
        strokeWidth="1.8"
      />
      <path d="M45 56V77M34 66.5H56" stroke="#052C65" strokeWidth="1.4" />

      {/* Warm MPASI Bowl with Spoon & Natural Rising Steam */}
      <g>
        <path
          d="M62 76H95C94 88 87 94 78.5 94C70 94 63 88 62 76Z"
          fill="#BCE4F4"
          stroke="#052C65"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M67 76C70.5 70 86.5 70 90 76" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.6" />
        <path d="M85 65L91 58" stroke="#6B1F2B" strokeWidth="2.4" strokeLinecap="round" />
        <path
          className="sb-jrn-steam sb-jrn-steam-a"
          d="M72 67C70.5 62 73.5 59 72 54"
          stroke="#6B1F2B"
          strokeOpacity="0.62"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          className="sb-jrn-steam sb-jrn-steam-b"
          d="M80 66C78.5 61 81.5 58 80 53"
          stroke="#6B1F2B"
          strokeOpacity="0.56"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>

      {/* Restock Momacy Jar beside house */}
      <g>
        <rect x="104" y="63" width="26" height="32" rx="5" fill="#FFF7E8" stroke="#052C65" strokeWidth="2.1" />
        <rect x="101.5" y="58" width="31" height="6.5" rx="3" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.8" />
        <rect x="108" y="71" width="18" height="12" rx="2.5" fill="#BCE4F4" />
      </g>

      {/* Gently Blooming Heart Symbol */}
      <g className="sb-jrn-heart-bloom">
        <path
          d="M118 42C118 42 104 32 104 23.5C104 19 107.6 15.8 111.6 15.8C114.4 15.8 116.7 17.4 118 19.8C119.3 17.4 121.6 15.8 124.4 15.8C128.4 15.8 132 19 132 23.5C132 32 118 42 118 42Z"
          fill="#FCC4C4"
          stroke="#6B1F2B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};
