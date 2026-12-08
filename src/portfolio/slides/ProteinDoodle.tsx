import React from 'react';

interface ProteinDoodleProps {
  slug: string;
  className?: string;
}

/**
 * Hand-drawn, rounded, playful protein companion SVGs tailored per SKU variant
 * on Slide 08 (Floating Product Shelf), styled after SobatBunda's brand doodles.
 */
export const ProteinDoodle: React.FC<ProteinDoodleProps> = ({ slug, className = '' }) => {
  const baseClass = `sb-shelf-doodle-svg select-none pointer-events-none ${className}`;

  switch (slug) {
    case 'kremesan-ikan-kembung':
      // Chubby mackerel (Ikan Kembung) with wavy dorsal stripes & happy face
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M11 33C15 19 34 17 46 26C51 23 56 18 58 17C56 26 56 38 58 47C56 46 51 41 46 38C34 47 15 45 11 33Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M11 33C15 19 34 17 46 26C51 23 56 18 58 17C56 26 56 38 58 47C56 46 51 41 46 38C34 47 15 45 11 33Z"
            fill="#7CCCE8"
            stroke="#052C65"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Cream Belly Highlight */}
          <path
            d="M14 35C20 42 34 43 43 36C34 39 21 38 14 35Z"
            fill="#FFF7E8"
            opacity="0.88"
          />
          {/* Mackerel Back Stripes */}
          <path
            d="M27 23C28 26 26 29 28 32M34 23C35 26 33 29 35 32M41 25C42 27 40 30 41 32"
            stroke="#052C65"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Little Dorsal Fin */}
          <path
            d="M30 21C32 15 37 15 38 22"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Cute Eye & Smile */}
          <circle cx="19.5" cy="30" r="2.1" fill="#052C65" />
          <circle cx="18.9" cy="29.4" r="0.7" fill="#FFF7E8" />
          <path d="M14.5 34.5C16.2 36 18.5 35.8 19.5 34.6" stroke="#052C65" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'kremesan-ikan-tenggiri':
      // Sleek streamlined King Mackerel (Ikan Tenggiri) with pointed snout, chevron marks & V-tail
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M7 33C15 24 34 22 47 28L57 18L53 32L57 46L47 36C34 42 15 40 7 33Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M7 33C15 24 34 22 47 28L57 18L53 32L57 46L47 36C34 42 15 40 7 33Z"
            fill="#5FAAD9"
            stroke="#052C65"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Silver-Cream Belly */}
          <path
            d="M12 34C20 39 36 39 45 34C35 35.5 21 35.5 12 34Z"
            fill="#FFF7E8"
          />
          {/* Tenggiri Chevron Bars & Top Finlets */}
          <path
            d="M27 26L25 32L27 36M34 26L32 32L34 36M41 27L39.5 32L41 35"
            stroke="#052C65"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 24L27 17L32 23"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="30.5" r="2" fill="#052C65" />
          <circle cx="15" cy="30" r="0.65" fill="#FFF7E8" />
        </svg>
      );

    case 'kremesan-ikan-gabus':
      // Elongated Snakehead (Ikan Gabus) with broad rounded paddle tail, long dorsal fin & spotted markings
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M9 34C10 25 22 22 39 24C45 25 50 22 54 24C59 27 59 39 54 42C50 44 45 41 39 42C22 44 10 41 9 34Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Long Continuous Gabus Dorsal Crest */}
          <path
            d="M23 23C27 17 40 17 45 24"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Rounded Gabus Body & Broad Paddle Tail */}
          <path
            d="M9 34C10 25 22 22 39 24C45 25 50 22 54 24C59 27 59 39 54 42C50 44 45 41 39 42C22 44 10 41 9 34Z"
            fill="#8FC5D1"
            stroke="#052C65"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Gabus Mottled Blotches */}
          <circle cx="27" cy="31" r="2.4" fill="#052C65" opacity="0.24" />
          <circle cx="35" cy="34" r="2.8" fill="#052C65" opacity="0.24" />
          <circle cx="43" cy="31" r="2.2" fill="#052C65" opacity="0.24" />
          {/* Cute Rounded Eye & Cheek */}
          <circle cx="16.5" cy="30.5" r="2.1" fill="#052C65" />
          <circle cx="16" cy="30" r="0.65" fill="#FFF7E8" />
          <circle cx="18.5" cy="35.5" r="2.2" fill="#FCC4C4" opacity="0.7" />
        </svg>
      );

    case 'kremesan-ikan-lele':
    case 'abon-ikan-lele':
      // Catfish (Ikan Lele) with prominent long curved whiskers (sungut)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          {/* Paper cutout halo around silhouette */}
          <path
            d="M14 34C14 23 27 21 41 25C47 26 52 24 56 27C59 31 59 37 56 40C52 43 47 40 41 41C27 45 14 43 14 34Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Prominent Curved Whiskers (Sungut) */}
          <path
            d="M15 31C9 27 6 22 7 18M14 34C7 34 4 38 5 43M16 37C11 41 9 47 12 50"
            stroke="#052C65"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {/* Little Dorsal Spine */}
          <path
            d="M27 23C29 17 34 18 35 23"
            fill="#A6D9B8"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Plump Catfish Body */}
          <path
            d="M14 34C14 23 27 21 41 25C47 26 52 24 56 27C59 31 59 37 56 40C52 43 47 40 41 41C27 45 14 43 14 34Z"
            fill={slug === 'abon-ikan-lele' ? '#9FD3B2' : '#8CC4A8'}
            stroke="#052C65"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Cream Belly & Side Fin */}
          <path
            d="M18 37C24 41 34 41 40 38"
            stroke="#FFF7E8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M25 36C27 39 30 40 32 37"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Happy Dot Eyes */}
          <circle cx="20.5" cy="30" r="2" fill="#052C65" />
          <circle cx="20" cy="29.4" r="0.65" fill="#FFF7E8" />
        </svg>
      );

    case 'kremesan-teri-nasi':
      // Cluster of 3 tiny cute anchovies (sekumpulan ikan teri kecil)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          {/* Fish 1 (Top Left) */}
          <g transform="translate(0, -1)">
            <path
              d="M9 21C14 16 25 16 31 20L36 16L35 24L31 21C25 25 14 25 9 21Z"
              fill="#FFF7E8"
              stroke="#052C65"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <circle cx="14.5" cy="20" r="1.4" fill="#052C65" />
          </g>
          {/* Fish 2 (Middle Right) */}
          <g transform="translate(2, 1)">
            <path
              d="M23 32C28 27 41 27 48 31L54 27L53 36L48 33C41 37 28 37 23 32Z"
              fill="#BCE4F4"
              stroke="#052C65"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="29" cy="31" r="1.5" fill="#052C65" />
          </g>
          {/* Fish 3 (Bottom Left) */}
          <g transform="translate(0, 1)">
            <path
              d="M12 45C17 40 30 40 36 44L42 40L41 48L36 45C30 49 17 49 12 45Z"
              fill="#FFF7E8"
              stroke="#052C65"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <circle cx="17.5" cy="44" r="1.4" fill="#052C65" />
          </g>
        </svg>
      );

    case 'kremesan-hati-ayam':
      // Playful storybook bi-lobed heart-bean buddy (Hati Ayam, non-realistic)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M32 52C22 50 13 40 13 28C13 19 21 14 28 18C30 19 32 21 33 22C35 17 43 13 49 18C55 23 53 36 46 44C41 49 36 53 32 52Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M32 52C22 50 13 40 13 28C13 19 21 14 28 18C30 19 32 21 33 22C35 17 43 13 49 18C55 23 53 36 46 44C41 49 36 53 32 52Z"
            fill="#E5838E"
            stroke="#6B1F2B"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Warm Highlight Curve */}
          <path
            d="M19 27C19 22 23 20 26 21"
            stroke="#FFF7E8"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {/* Gentle Cute Face */}
          <circle cx="25.5" cy="32" r="1.9" fill="#6B1F2B" />
          <circle cx="38.5" cy="31" r="1.9" fill="#6B1F2B" />
          <circle cx="22.5" cy="35.5" r="2.2" fill="#FCC4C4" opacity="0.7" />
          <circle cx="41.5" cy="34.5" r="2.2" fill="#FCC4C4" opacity="0.7" />
          <path
            d="M29.5 35.5C31 37.6 33.5 37.6 35 35.5"
            stroke="#6B1F2B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'kremesan-otak-sapi':
      // Cute rounded storybook cloud-brain buddy (Otak Sapi, non-realistic)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M18 46C12 45 9 38 12 32C10 25 16 17 24 18C27 13 37 13 40 18C48 17 54 25 52 32C55 38 52 45 46 46C39 48 25 48 18 46Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M18 46C12 45 9 38 12 32C10 25 16 17 24 18C27 13 37 13 40 18C48 17 54 25 52 32C55 38 52 45 46 46C39 48 25 48 18 46Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Playful Rounded Squiggle Lines */}
          <path
            d="M32 18V27M21 25C25 25 27 28 24 31M43 25C39 25 37 28 40 31"
            stroke="#6B1F2B"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Happy Little Eyes & Blush */}
          <circle cx="25" cy="36" r="1.9" fill="#6B1F2B" />
          <circle cx="39" cy="36" r="1.9" fill="#6B1F2B" />
          <path
            d="M29 39.5C30.8 41.5 33.2 41.5 35 39.5"
            stroke="#6B1F2B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'kremesan-daging-sapi':
      // Playful rounded baby cow (Sapi) with cute pink muzzle, spots & little horns
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          {/* Paper backing */}
          <circle cx="32" cy="34" r="22" fill="#FFF7E8" />
          {/* Little Cream Horns */}
          <path
            d="M19 20C16 14 20 11 24 16M45 20C48 14 44 11 40 16"
            fill="#F5DCB0"
            stroke="#6B1F2B"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Floppy Ears */}
          <ellipse cx="13" cy="27" rx="5.5" ry="3.5" transform="rotate(-20 13 27)" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="2.3" />
          <ellipse cx="51" cy="27" rx="5.5" ry="3.5" transform="rotate(20 51 27)" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="2.3" />
          {/* Cow Face */}
          <rect x="15" y="17" width="34" height="32" rx="15" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="2.5" />
          {/* Cute Cow Spot */}
          <path
            d="M36 18C43 18 48 23 48 29C44 30 39 27 36 18Z"
            fill="#6B1F2B"
            opacity="0.82"
          />
          {/* Eyes */}
          <circle cx="24" cy="29" r="2.2" fill="#052C65" />
          <circle cx="40" cy="29" r="2.2" fill="#052C65" />
          {/* Pink Salmon Snout */}
          <rect x="19" y="34" width="26" height="15" rx="7.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2.3" />
          <circle cx="26.5" cy="40.5" r="1.6" fill="#6B1F2B" />
          <circle cx="37.5" cy="40.5" r="1.6" fill="#6B1F2B" />
        </svg>
      );

    case 'kremesan-bebek':
      // Cute plump duckling (Bebek) with warm coral-orange beak
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M21 26C21 16 37 15 41 24C48 25 53 31 52 40C51 48 42 52 30 52C19 52 14 45 16 37C17 32 20 30 21 26Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Plump Duck Body */}
          <path
            d="M21 26C21 16 37 15 41 24C48 25 53 31 52 40C51 48 42 52 30 52C19 52 14 45 16 37C17 32 20 30 21 26Z"
            fill="#FCE2A6"
            stroke="#6B1F2B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Cute Rounded Orange Beak */}
          <path
            d="M21 27C14 27 11 31 14 34C17 36 22 34 23 31"
            fill="#E3824A"
            stroke="#6B1F2B"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Wing Curve */}
          <path
            d="M32 36C38 34 45 37 44 43C40 46 33 45 31 41"
            fill="#FFF7E8"
            stroke="#6B1F2B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Happy Eye & Cheek */}
          <circle cx="27.5" cy="24.5" r="2.1" fill="#052C65" />
          <circle cx="31.5" cy="28" r="2.2" fill="#FCC4C4" opacity="0.8" />
        </svg>
      );

    case 'kremesan-ayam-kampung':
    case 'abon-ayam':
    default:
      // Plump playful chicken (Ayam Kampung / Abon Ayam) with cute red comb & wing
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={baseClass}>
          <path
            d="M20 27C21 18 35 17 38 26C45 27 52 31 53 39C53 47 44 52 31 52C20 52 15 46 16 37C16 32 19 30 20 27Z"
            fill="#FFF7E8"
            stroke="#FFF7E8"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Cute 3-Bump Red Comb */}
          <path
            d="M23 20C21 14 26 12 28 16C30 11 35 12 34 17C37 15 39 18 36 21"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Rounded Chicken Body */}
          <path
            d="M20 27C21 18 35 17 38 26C45 27 52 31 53 39C53 47 44 52 31 52C20 52 15 46 16 37C16 32 19 30 20 27Z"
            fill={slug === 'abon-ayam' ? '#FCE7BA' : '#FFF7E8'}
            stroke="#6B1F2B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Little Golden Beak */}
          <path
            d="M19 28L12 31L19 34Z"
            fill="#E5A235"
            stroke="#6B1F2B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Little Pink Wattle */}
          <circle cx="19.5" cy="36" r="2.3" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1.8" />
          {/* Wing Curve */}
          <path
            d="M30 37C36 35 42 38 41 43C38 46 31 45 29 41"
            fill="#BCE4F4"
            fillOpacity="0.45"
            stroke="#6B1F2B"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Happy Eye */}
          <circle cx="25.5" cy="26" r="2" fill="#052C65" />
          <circle cx="25" cy="25.4" r="0.65" fill="#FFF7E8" />
        </svg>
      );
  }
};
