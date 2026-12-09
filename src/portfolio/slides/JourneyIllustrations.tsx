import React from 'react';

export type JourneyStageId = 'discover' | 'explore' | 'shop' | 'return';

/**
 * Custom SobatBunda storybook ambient scenery behind the winding path:
 * drifting cream/white clouds, gentle storybook hills, swaying miniature trees,
 * wildflowers, and playful subtle doodles.
 */
export const JourneyAmbientScenery: React.FC = () => {
  return (
    <div className="sb-jrn-scenery" aria-hidden="true">
      {/* Gentle drifting storybook clouds */}
      <svg
        className="sb-jrn-cloud sb-jrn-cloud-1"
        viewBox="0 0 180 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M28 56H150C162 56 170 47 170 37C170 28 162 20 152 20C149 9 138 2 126 3C117 3 109 8 105 15C100 10 92 7 84 8C71 9 61 18 59 30C47 28 36 35 34 45C24 46 20 51 28 56Z"
          fill="#FFFFFF"
          fillOpacity="0.82"
          stroke="#052C65"
          strokeOpacity="0.14"
          strokeWidth="1.8"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-2"
        viewBox="0 0 140 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M20 46H118C127 46 134 39 134 31C134 24 128 18 120 18C117 9 109 4 99 5C91 5 84 10 81 16C76 12 69 10 62 12C53 14 47 22 47 30C37 29 29 35 28 42C22 43 18 45 20 46Z"
          fill="#BCE4F4"
          fillOpacity="0.34"
          stroke="#052C65"
          strokeOpacity="0.12"
          strokeWidth="1.6"
        />
      </svg>

      <svg
        className="sb-jrn-cloud sb-jrn-cloud-3"
        viewBox="0 0 130 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M18 42H110C119 42 124 36 124 29C124 22 118 17 111 17C107 9 98 5 89 6C82 7 76 11 73 16C66 13 58 14 53 19C43 19 36 25 35 33C26 33 19 37 18 42Z"
          fill="#FCC4C4"
          fillOpacity="0.28"
          stroke="#6B1F2B"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
      </svg>

      {/* Soft rolling meadow contour */}
      <svg
        className="sb-jrn-hills"
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 164C160 112 310 128 465 158C635 190 790 105 975 124C1075 134 1150 156 1200 168V220H0V164Z"
          fill="#BCE4F4"
          fillOpacity="0.24"
        />
        <path
          d="M0 186C190 150 385 186 580 172C765 158 940 138 1200 182V220H0V186Z"
          fill="#FCC4C4"
          fillOpacity="0.18"
        />
      </svg>

      {/* Swaying miniature storybook tree left */}
      <svg
        className="sb-jrn-tree sb-jrn-tree-left"
        viewBox="0 0 64 82"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M32 76V46" stroke="#6B1F2B" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M32 58L24 51" stroke="#6B1F2B" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="32" cy="30" r="17" fill="#BCE4F4" stroke="#052C65" strokeWidth="2" />
        <circle cx="20" cy="36" r="11" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.8" />
        <circle cx="44" cy="37" r="10" fill="#DDF3FC" stroke="#052C65" strokeWidth="1.8" />
        <circle cx="28" cy="24" r="3" fill="#FFF7E8" />
        <circle cx="38" cy="33" r="2.5" fill="#FCC4C4" />
      </svg>

      {/* Swaying miniature storybook tree right */}
      <svg
        className="sb-jrn-tree sb-jrn-tree-right"
        viewBox="0 0 58 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M29 70V42" stroke="#6B1F2B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="29" cy="28" r="15" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2" />
        <circle cx="18" cy="34" r="9.5" fill="#FCE0E0" stroke="#6B1F2B" strokeWidth="1.8" />
        <circle cx="40" cy="33" r="9.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.8" />
        <circle cx="26" cy="23" r="2.6" fill="#FFF7E8" />
      </svg>

      {/* Small storybook flowers */}
      <svg className="sb-jrn-flower sb-jrn-flower-1" viewBox="0 0 28 36" fill="none">
        <path d="M14 34V16" stroke="#052C65" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14" cy="9" r="3.4" fill="#FCC4C4" stroke="#052C65" strokeWidth="1.3" />
        <circle cx="9.5" cy="13" r="3.4" fill="#FCC4C4" stroke="#052C65" strokeWidth="1.3" />
        <circle cx="18.5" cy="13" r="3.4" fill="#FCC4C4" stroke="#052C65" strokeWidth="1.3" />
        <circle cx="14" cy="12.5" r="2.6" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.2" />
      </svg>

      <svg className="sb-jrn-flower sb-jrn-flower-2" viewBox="0 0 28 36" fill="none">
        <path d="M14 34V16" stroke="#052C65" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14" cy="9" r="3.4" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.3" />
        <circle cx="9.5" cy="13" r="3.4" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.3" />
        <circle cx="18.5" cy="13" r="3.4" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.3" />
        <circle cx="14" cy="12.5" r="2.6" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.2" />
      </svg>

      {/* Gentle storybook sparkle doodles */}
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

interface StopIllustrationProps {
  stage: JourneyStageId;
  active: boolean;
}

/**
 * Custom playful storybook SVG landmarks for each of the 4 stops.
 * Each stop contains dedicated CSS targets for stage-specific microanimations.
 */
export const StopIllustration: React.FC<StopIllustrationProps> = ({ stage, active }) => {
  if (stage === 'discover') {
    // 01 Discover: smartphone, search bar (typing animation), educational content card
    return (
      <svg
        className={`sb-jrn-illu is-discover ${active ? 'is-stage-active' : ''}`}
        viewBox="0 0 118 92"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Ground shadow pad */}
        <ellipse cx="59" cy="84" rx="44" ry="5.5" fill="#BCE4F4" fillOpacity="0.65" />

        {/* Educational article card popping beside phone */}
        <g className="sb-jrn-edu-card">
          <rect
            x="64"
            y="18"
            width="44"
            height="46"
            rx="7"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2"
          />
          <rect x="70" y="24" width="32" height="14" rx="3" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.3" />
          <circle cx="77" cy="31" r="3" fill="#BCE4F4" />
          <path d="M83 29H97M83 33H94" stroke="#6B1F2B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M70 45H101M70 51H96M70 57H89" stroke="#6B1F2B" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Smartphone body */}
        <rect
          x="16"
          y="10"
          width="52"
          height="72"
          rx="10"
          fill="#052C65"
          stroke="#052C65"
          strokeWidth="2"
        />
        <rect x="20" y="16" width="44" height="58" rx="6" fill="#FFF7E8" />
        <rect x="36" y="12.5" width="12" height="2.2" rx="1.1" fill="#BCE4F4" />

        {/* Animated Search Bar inside phone */}
        <rect
          x="23.5"
          y="22"
          width="37"
          height="13"
          rx="6.5"
          fill="#BCE4F4"
          stroke="#052C65"
          strokeWidth="1.4"
        />
        <circle cx="29.5" cy="28.5" r="2.6" stroke="#052C65" strokeWidth="1.4" />
        <path d="M31.4 30.4L33.2 32.2" stroke="#052C65" strokeWidth="1.4" strokeLinecap="round" />
        {/* Typing dots/line inside search bar */}
        <rect className="sb-jrn-search-type" x="35.5" y="27.2" width="17" height="2.6" rx="1.3" fill="#052C65" />
        <rect className="sb-jrn-search-cursor" x="54.2" y="25.2" width="1.6" height="6.5" rx="0.8" fill="#6B1F2B" />

        {/* Video/article preview thumbnails inside phone */}
        <rect x="24" y="40" width="36" height="16" rx="4" fill="#FCC4C4" fillOpacity="0.6" stroke="#6B1F2B" strokeWidth="1.3" />
        <path d="M39 44.5L46 48L39 51.5V44.5Z" fill="#6B1F2B" />
        <path d="M25 61H57M25 66H48" stroke="#052C65" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (stage === 'explore') {
    // 02 Explore: MPASI education book, product packaging (jar/pouch), TikTok LIVE smartphone
    return (
      <svg
        className={`sb-jrn-illu is-explore ${active ? 'is-stage-active' : ''}`}
        viewBox="0 0 124 94"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <ellipse cx="62" cy="86" rx="48" ry="5.5" fill="#FCC4C4" fillOpacity="0.55" />

        {/* Open MPASI Education Book */}
        <g className="sb-jrn-book-group">
          <path
            d="M12 40C24 35 37 36 45 42V76C36 71 23 70 12 75V40Z"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            className="sb-jrn-book-page"
            d="M45 42C53 36 66 35 78 40V75C67 70 54 71 45 76V42Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M18 49H38M18 55H36M18 61H33" stroke="#052C65" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="61.5" cy="52" r="6" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.5" />
          <path d="M52 64H71" stroke="#052C65" strokeWidth="1.7" strokeLinecap="round" />
        </g>

        {/* TikTok LIVE mini smartphone on right */}
        <g>
          <rect x="82" y="14" width="32" height="54" rx="7" fill="#052C65" />
          <rect x="85" y="19" width="26" height="44" rx="4" fill="#FFF7E8" />
          <rect x="88" y="22" width="15" height="6.5" rx="2" fill="#6B1F2B" />
          <circle className="sb-jrn-live-dot" cx="91.5" cy="25.2" r="1.6" fill="#FCC4C4" />
          <path d="M95 25.2H100" stroke="#FFF7E8" strokeWidth="1.3" strokeLinecap="round" />
          {/* Host silhouette inside LIVE */}
          <circle cx="98" cy="40" r="6" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.4" />
          <path d="M90 56C91 50 105 50 106 56" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Popping Product Jar & Pouch center-top */}
        <g className="sb-jrn-pkg-pop">
          {/* Jar */}
          <rect x="44" y="16" width="24" height="27" rx="5" fill="#FFF7E8" stroke="#052C65" strokeWidth="2" />
          <rect x="42" y="12" width="28" height="6.5" rx="3" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.8" />
          <rect x="47.5" y="23.5" width="17" height="12" rx="2.5" fill="#BCE4F4" />
          <path d="M50 28.5H62M52 32H60" stroke="#052C65" strokeWidth="1.4" strokeLinecap="round" />

          {/* Small Pouch beside jar */}
          <path
            d="M65 25H81L83 45H63L65 25Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="73" cy="35" r="3.4" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.2" />
        </g>
      </svg>
    );
  }

  if (stage === 'shop') {
    // 03 Shop: mini storefront SobatBunda, shopping bag, jar, and pouch dropping in
    return (
      <svg
        className={`sb-jrn-illu is-shop ${active ? 'is-stage-active' : ''}`}
        viewBox="0 0 124 94"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <ellipse cx="62" cy="86" rx="48" ry="5.5" fill="#BCE4F4" fillOpacity="0.65" />

        {/* Mini Storefront */}
        <rect x="14" y="34" width="60" height="46" rx="5" fill="#FFF7E8" stroke="#052C65" strokeWidth="2" />
        {/* Storefront window & door */}
        <rect x="21" y="45" width="25" height="20" rx="3" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.6" />
        <rect x="51" y="45" width="16" height="35" rx="2.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.6" />
        <circle cx="63" cy="63" r="1.6" fill="#6B1F2B" />

        {/* Striped Awning */}
        <path
          d="M10 34L17 18H71L78 34H10Z"
          fill="#FCC4C4"
          stroke="#6B1F2B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M24 18L21 34M38 18L36 34M51 18L53 34M64 18L67 34" stroke="#FFF7E8" strokeWidth="3.5" />
        <path
          d="M10 34C10 38 18 38 19 34C20 38 28 38 29 34C30 38 38 38 39 34C40 38 48 38 49 34C50 38 58 38 59 34C60 38 68 38 69 34C70 38 78 38 78 34"
          stroke="#6B1F2B"
          strokeWidth="2"
          fill="#FFF7E8"
        />

        {/* Dropping Jar & Pouch into Shopping Bag */}
        <g className="sb-jrn-drop-jar">
          <rect x="78" y="13" width="16" height="19" rx="3.5" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.7" />
          <rect x="76.5" y="10" width="19" height="4.5" rx="2" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.4" />
        </g>
        <g className="sb-jrn-drop-pouch">
          <path
            d="M97 15H111L113 32H95L97 15Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </g>

        {/* Shopping Bag */}
        <g className="sb-jrn-bag-sway">
          <path
            d="M84 40C84 32 104 32 104 40"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M74 40H114L110 80H78L74 40Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Heart emblem on bag */}
          <path
            d="M94 64C94 64 87 59 87 54.5C87 52 89 50.5 91 50.5C92.5 50.5 93.5 51.4 94 52.5C94.5 51.4 95.5 50.5 97 50.5C99 50.5 101 52 101 54.5C101 59 94 64 94 64Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.4"
          />
        </g>
      </svg>
    );
  }

  // 04 Return: home, MPASI bowl, product package, heart symbol
  return (
    <svg
      className={`sb-jrn-illu is-return ${active ? 'is-stage-active' : ''}`}
      viewBox="0 0 124 94"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <ellipse cx="62" cy="86" rx="48" ry="5.5" fill="#FCC4C4" fillOpacity="0.6" />

      {/* Cozy Home Frame */}
      <path
        d="M22 44V80H86V44"
        fill="#FFF7E8"
        stroke="#052C65"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M14 46L54 18L94 46"
        fill="#FCC4C4"
        stroke="#6B1F2B"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Window inside home */}
      <rect x="30" y="47" width="17" height="16" rx="3" fill="#BCE4F4" stroke="#052C65" strokeWidth="1.6" />
      <path d="M38.5 47V63M30 55H47" stroke="#052C65" strokeWidth="1.2" />

      {/* Warm MPASI Bowl with Spoon */}
      <g>
        <path
          d="M52 63H80C79 73 73 78 66 78C59 78 53 73 52 63Z"
          fill="#BCE4F4"
          stroke="#052C65"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M56 63C59 58 73 58 76 63" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.4" />
        <path d="M72 54L77 48" stroke="#6B1F2B" strokeWidth="2.2" strokeLinecap="round" />
        {/* Soft steam */}
        <path
          className="sb-jrn-steam"
          d="M61 55C60 52 62 50 61 47M67 54C66 51 68 49 67 46"
          stroke="#6B1F2B"
          strokeOpacity="0.55"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* Restock Momacy Jar beside house */}
      <g>
        <rect x="86" y="52" width="22" height="27" rx="4.5" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.9" />
        <rect x="84" y="48" width="26" height="5.5" rx="2.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.7" />
        <rect x="89.5" y="59" width="15" height="10" rx="2" fill="#BCE4F4" />
      </g>

      {/* Blooming Heart Symbol */}
      <g className="sb-jrn-heart-bloom">
        <path
          d="M99 35C99 35 88 27 88 20.5C88 17 90.8 14.5 94 14.5C96.2 14.5 98 15.8 99 17.6C100 15.8 101.8 14.5 104 14.5C107.2 14.5 110 17 110 20.5C110 27 99 35 99 35Z"
          fill="#FCC4C4"
          stroke="#6B1F2B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};
