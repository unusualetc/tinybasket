import React from 'react';

export type JourneyStageId = 'discover' | 'explore' | 'shop' | 'return';

/**
 * Rich, organic SobatBunda storybook meadow & sky landscape behind the winding path:
 * layered rolling cream/baby-blue/pink-salmon hills, staggered drifting clouds,
 * independently swaying storybook trees, wildflowers, and gentle sparkles.
 */
export const JourneyAmbientScenery: React.FC = () => {
  return (
    <div className="sb-jrn-scenery" aria-hidden="true">
      {/* Warm sunlit sky halo */}
      <div className="sb-jrn-sun-glow" />

      {/* Gentle drifting storybook clouds at independent speeds */}
      <svg
        className="sb-jrn-cloud sb-jrn-cloud-1"
        viewBox="0 0 200 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M32 62H166C180 62 189 52 189 41C189 31 180 22 169 22C165 10 153 3 139 4C129 4 120 10 115 17C110 11 101 8 92 9C78 10 67 20 65 33C52 31 39 39 37 50C26 51 22 57 32 62Z"
          fill="#FFFFFF"
          fillOpacity="0.88"
          stroke="#052C65"
          strokeOpacity="0.14"
          strokeWidth="1.8"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-2"
        viewBox="0 0 156 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M22 51H132C142 51 150 43 150 34C150 26 143 19 134 19C131 9 121 4 110 5C101 5 94 10 90 17C84 12 76 11 69 13C59 15 52 24 52 33C41 32 32 39 31 46C24 47 19 49 22 51Z"
          fill="#BCE4F4"
          fillOpacity="0.42"
          stroke="#052C65"
          strokeOpacity="0.12"
          strokeWidth="1.6"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-3"
        viewBox="0 0 144 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M20 47H122C132 47 138 40 138 32C138 25 131 19 123 19C119 10 109 6 99 7C91 8 85 12 81 18C73 14 65 16 59 21C48 21 40 28 39 37C29 37 21 41 20 47Z"
          fill="#FCC4C4"
          fillOpacity="0.34"
          stroke="#6B1F2B"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
      </svg>

      {/* Organic rolling storybook hills */}
      <svg
        className="sb-jrn-hills"
        viewBox="0 0 1200 280"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 170C140 108 310 124 472 162C645 202 820 98 1020 126C1105 138 1160 154 1200 166V280H0V170Z"
          fill="#BCE4F4"
          fillOpacity="0.32"
        />
        <path
          d="M0 202C185 154 360 198 565 182C772 166 955 136 1200 186V280H0V202Z"
          fill="#FCC4C4"
          fillOpacity="0.22"
        />
        <path
          d="M0 232C240 208 465 248 730 226C950 208 1090 218 1200 236V280H0V232Z"
          fill="#FFF7E8"
          fillOpacity="0.6"
        />
      </svg>

      {/* Swaying miniature storybook tree left */}
      <svg
        className="sb-jrn-tree sb-jrn-tree-left"
        viewBox="0 0 72 92"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <ellipse cx="36" cy="84" rx="18" ry="4.5" fill="#052C65" fillOpacity="0.1" />
        <path d="M36 83V49" stroke="#6B1F2B" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M36 63L26 55" stroke="#6B1F2B" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="36" cy="32" r="19" fill="#BCE4F4" stroke="#052C65" strokeWidth="2.2" />
        <circle cx="22" cy="39" r="12.5" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.9" />
        <circle cx="50" cy="40" r="11.5" fill="#DDF3FC" stroke="#052C65" strokeWidth="1.9" />
        <circle cx="31" cy="25" r="3.4" fill="#FFF7E8" />
        <circle cx="43" cy="35" r="2.8" fill="#FCC4C4" />
      </svg>

      {/* Swaying midground tree between Explore and Shop */}
      <svg
        className="sb-jrn-tree sb-jrn-tree-mid"
        viewBox="0 0 58 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M29 71V44" stroke="#6B1F2B" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M29 29C19 29 14 38 19 46H39C44 38 39 29 29 29Z" fill="#DDF3FC" stroke="#052C65" strokeWidth="1.8" />
        <circle cx="29" cy="24" r="12.5" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.8" />
        <circle cx="25" cy="21" r="2.5" fill="#FFF7E8" />
      </svg>

      {/* Swaying miniature storybook tree right */}
      <svg
        className="sb-jrn-tree sb-jrn-tree-right"
        viewBox="0 0 68 86"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <ellipse cx="34" cy="79" rx="16" ry="4" fill="#6B1F2B" fillOpacity="0.1" />
        <path d="M34 78V46" stroke="#6B1F2B" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="34" cy="30" r="17" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2.1" />
        <circle cx="21" cy="37" r="11" fill="#FCE0E0" stroke="#6B1F2B" strokeWidth="1.9" />
        <circle cx="47" cy="36" r="10.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.9" />
        <circle cx="30" cy="24" r="3" fill="#FFF7E8" />
      </svg>

      {/* Small meadow wildflowers */}
      <svg className="sb-jrn-flower sb-jrn-flower-1" viewBox="0 0 30 38" fill="none">
        <path d="M15 36V17" stroke="#052C65" strokeOpacity="0.45" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="15" cy="9.5" r="3.6" fill="#FCC4C4" stroke="#052C65" strokeWidth="1.4" />
        <circle cx="10" cy="14" r="3.6" fill="#FCC4C4" stroke="#052C65" strokeWidth="1.4" />
        <circle cx="20" cy="14" r="3.6" fill="#FCC4C4" stroke="#052C65" strokeWidth="1.4" />
        <circle cx="15" cy="13.5" r="2.8" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.3" />
      </svg>

      <svg className="sb-jrn-flower sb-jrn-flower-2" viewBox="0 0 30 38" fill="none">
        <path d="M15 36V17" stroke="#052C65" strokeOpacity="0.45" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="15" cy="9.5" r="3.6" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" />
        <circle cx="10" cy="14" r="3.6" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" />
        <circle cx="20" cy="14" r="3.6" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" />
        <circle cx="15" cy="13.5" r="2.8" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.3" />
      </svg>

      <svg className="sb-jrn-flower sb-jrn-flower-3" viewBox="0 0 30 38" fill="none">
        <path d="M15 36V17" stroke="#6B1F2B" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="15" cy="10" r="3.2" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.3" />
        <circle cx="10.5" cy="14" r="3.2" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.3" />
        <circle cx="19.5" cy="14" r="3.2" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.3" />
        <circle cx="15" cy="13.5" r="2.6" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.2" />
      </svg>

      {/* Subtle floating sparkles */}
      <svg className="sb-jrn-doodle sb-jrn-doodle-1" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2L14 9.5L21.5 12L14 14.5L12 22L10 14.5L2.5 12L10 9.5L12 2Z"
          fill="#FCC4C4"
          stroke="#6B1F2B"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>

      <svg className="sb-jrn-doodle sb-jrn-doodle-2" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2L14 9.5L21.5 12L14 14.5L12 22L10 14.5L2.5 12L10 9.5L12 2Z"
          fill="#BCE4F4"
          stroke="#052C65"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/**
 * Illustrated Sari character with synchronized anatomical pivots so legs, arms,
 * tote bag, torso, and head move as a single cohesive figure along the path.
 */
export const SariTravelerIllustration: React.FC = () => {
  return (
    <svg
      className="sb-jrn-sari-svg"
      viewBox="0 0 96 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Back leg pivoted cleanly inside hip socket */}
      <g className="sb-jrn-sari-leg-back">
        <rect x="43" y="75" width="9" height="27" rx="4.5" fill="#04224F" stroke="#052C65" strokeWidth="2" />
        <path
          d="M42 100H54C56.2 100 58 101.8 58 104C58 105.5 56.8 106.5 55.2 106.5H42.5C41 106.5 40 105.3 40 103.8V101.5C40 100.7 40.9 100 42 100Z"
          fill="#591722"
          stroke="#052C65"
          strokeWidth="1.8"
        />
      </g>

      {/* Back arm pivoted cleanly at shoulder */}
      <g className="sb-jrn-sari-arm-back">
        <path
          d="M45 48C42 55 41 62 43 68"
          stroke="#BCE4F4"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <path
          d="M45 48C42 55 41 62 43 68"
          stroke="#052C65"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="43.5" cy="70.5" r="4" fill="#FDE1CF" stroke="#052C65" strokeWidth="1.8" />
      </g>

      {/* Upper body / tunic / skirt overlapping hip & shoulder sockets */}
      <g className="sb-jrn-sari-body">
        {/* Flowing pleated tunic in Baby Blue */}
        <path
          d="M36 45C36 41 58 41 58 45L62 79C55 82 40 82 33 79L36 45Z"
          fill="#BCE4F4"
          stroke="#052C65"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Soft tunic pocket & belt trim */}
        <path d="M35.5 64H59.5" stroke="#6B1F2B" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="44" y="61.5" width="7" height="5" rx="1.6" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.5" />
        {/* Pink Salmon collar bow */}
        <path
          d="M42 44.5L47.5 47.5L53 44.5"
          stroke="#6B1F2B"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="47.5" cy="46.5" r="2.4" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.4" />

        {/* Front leg pivoted inside hip */}
        <g className="sb-jrn-sari-leg-front">
          <rect x="43.5" y="75" width="9.5" height="27.5" rx="4.7" fill="#052C65" stroke="#052C65" strokeWidth="2" />
          <path
            d="M42.5 100.5H55.5C57.8 100.5 59.5 102.3 59.5 104.5C59.5 106 58.3 107 56.6 107H43C41.5 107 40.5 105.8 40.5 104.3V102C40.5 101.1 41.4 100.5 42.5 100.5Z"
            fill="#6B1F2B"
            stroke="#052C65"
            strokeWidth="1.9"
          />
        </g>

        {/* Head & Hair Group */}
        <g className="sb-jrn-sari-head">
          {/* Neck */}
          <rect x="44" y="36" width="7" height="8" rx="3" fill="#FDE1CF" stroke="#052C65" strokeWidth="1.8" />
          {/* Hair back bun */}
          <circle cx="33" cy="23" r="8" fill="#2B1B1B" stroke="#052C65" strokeWidth="2" />
          {/* Ribbon bow on bun */}
          <circle cx="37.5" cy="21" r="3.4" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.5" />
          {/* Face */}
          <circle cx="48" cy="24" r="14" fill="#FDE1CF" stroke="#052C65" strokeWidth="2.2" />
          {/* Hair bangs & crown */}
          <path
            d="M34.5 22C35 12 43 8.5 52 9.5C58 10.2 61.8 14.5 62 20C57.5 18 53 16 49 16.5C44.5 17 40 21 34.5 22Z"
            fill="#2B1B1B"
            stroke="#052C65"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Rosy cheeks */}
          <ellipse cx="44" cy="27.5" rx="2.6" ry="1.5" fill="#FCC4C4" />
          <ellipse cx="56" cy="27.5" rx="2.6" ry="1.5" fill="#FCC4C4" />
          {/* Friendly eyes & warm smile */}
          <circle cx="46.5" cy="23.5" r="1.7" fill="#052C65" className="sb-jrn-sari-eye" />
          <circle cx="55.5" cy="23.5" r="1.7" fill="#052C65" className="sb-jrn-sari-eye" />
          <path
            d="M48 29C50 31.2 53.5 31.2 55.2 29"
            stroke="#6B1F2B"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </g>

        {/* Front arm & carried Pink Salmon SobatBunda mini tote */}
        <g className="sb-jrn-sari-arm-front">
          {/* Sleeve & arm */}
          <path
            d="M48 48C50 56 52 63 54 69"
            stroke="#DDF3FC"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M48 48C50 56 52 63 54 69"
            stroke="#052C65"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Shoulder cap seam */}
          <circle cx="48" cy="48" r="4.6" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.8" />
          {/* Hand */}
          <circle cx="54" cy="70.5" r="4" fill="#FDE1CF" stroke="#052C65" strokeWidth="1.8" />
          {/* Cute Pink Salmon tote bag */}
          <path
            d="M52 72.5C52 69 57 69 57 72.5"
            stroke="#6B1F2B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M47 73.5H62L63.5 87H45.5L47 73.5Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="54.5" cy="80.5" r="2.3" fill="#FFF7E8" />
        </g>
      </g>
    </svg>
  );
};

interface StopIllustrationProps {
  stage: JourneyStageId;
  active: boolean;
}

/**
 * Enlarged storybook destination landmarks, each with its distinct signature animation:
 * - Discover: phone screen glow + animated typing search bar + result card pop
 * - Explore: opening MPASI book cover & flipping pages + nutrition/product info reveal
 * - Shop: hinged storefront door swinging open + jar & pouch dropping into shopping bag
 * - Return: glowing cozy house window + gentle blooming heart + steam warmth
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
        <ellipse cx="72" cy="102" rx="54" ry="6.5" fill="#BCE4F4" fillOpacity="0.7" />

        {/* Screen glow halo when active */}
        <circle className="sb-jrn-phone-halo" cx="48" cy="54" r="36" fill="#BCE4F4" fillOpacity="0.45" />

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

        {/* Animated Google-like MPASI Search Bar */}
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
        <circle cx="34.5" cy="32" r="3" stroke="#052C65" strokeWidth="1.6" />
        <path d="M36.8 34.2L39 36.4" stroke="#052C65" strokeWidth="1.6" strokeLinecap="round" />
        <rect className="sb-jrn-search-type" x="41.5" y="30.2" width="22" height="3.4" rx="1.7" fill="#052C65" />
        <rect className="sb-jrn-search-cursor" x="65" y="27.8" width="2" height="8.2" rx="1" fill="#6B1F2B" />

        {/* Video / article preview inside phone */}
        <rect
          x="28"
          y="46"
          width="44"
          height="21"
          rx="5"
          fill="#FCC4C4"
          fillOpacity="0.7"
          stroke="#6B1F2B"
          strokeWidth="1.5"
        />
        <path d="M46.5 52L55.5 56.5L46.5 61V52Z" fill="#6B1F2B" />
        <path d="M29 74H68M29 81H57" stroke="#052C65" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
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
        <ellipse cx="74" cy="104" rx="58" ry="6.5" fill="#FCC4C4" fillOpacity="0.6" />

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
          {/* Nutrition badge circle */}
          <circle cx="81" cy="30" r="6" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.6" />
          <path d="M78.5 30L80.2 31.8L83.8 28.2" stroke="#6B1F2B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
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
        <ellipse cx="74" cy="104" rx="58" ry="6.5" fill="#BCE4F4" fillOpacity="0.7" />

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

        {/* Striped Awning */}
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
      <ellipse cx="74" cy="104" rx="58" ry="6.5" fill="#FCC4C4" fillOpacity="0.65" />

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

      {/* Warm MPASI Bowl with Spoon */}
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
          className="sb-jrn-steam"
          d="M72 66C71 62 73 60 72 56M80 65C79 61 81 59 80 55"
          stroke="#6B1F2B"
          strokeOpacity="0.6"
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
