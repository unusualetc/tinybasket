import React from 'react';

export type NutritionIllustrationType =
  | 'fish-omega'
  | 'iron-meat'
  | 'bb-booster'
  | 'calcium-anchovy'
  | 'albumin-broth'
  | 'fluffy-abon';

interface NutritionIllustrationProps {
  type: NutritionIllustrationType;
  className?: string;
}

/**
 * Hand-drawn playful storybook & packaging illustrations with paper-sticker cutout borders
 * for the 6 Animal Protein & Nutrition groups of SobatBunda.
 */
export const NutritionIllustration: React.FC<NutritionIllustrationProps> = ({
  type,
  className = '',
}) => {
  switch (type) {
    case 'fish-omega':
      return (
        <svg
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper sticker cutout backing */}
          <path
            d="M22 55C22 25 58 10 96 14C130 18 164 26 166 55C168 84 132 96 96 98C56 100 22 85 22 55Z"
            fill="#FFFDF8"
          />
          {/* Cute Mackerel / Tenggiri Fish Body */}
          <path
            d="M32 56C44 33 82 28 116 42C129 47 142 33 150 28C148 44 148 66 150 82C141 77 129 63 116 68C82 82 44 77 32 56Z"
            fill="#55C9E8"
            stroke="#052C65"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Fish Stripes */}
          <path
            d="M72 37C75 48 75 62 72 72M88 39C91 49 91 61 88 70M104 42C106 50 106 60 104 66"
            stroke="#052C65"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Happy Eye & Smile */}
          <circle cx="52" cy="50" r="3.5" fill="#052C65" />
          <circle cx="53" cy="49" r="1.2" fill="#FFFDF8" />
          <path
            d="M44 60C48 64 55 63 57 59"
            stroke="#052C65"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Golden Omega-3 Droplets & Sparkle */}
          <circle
            cx="134"
            cy="24"
            r="10"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2.2"
          />
          <text
            x="134"
            y="27"
            textAnchor="middle"
            fontFamily="Fredoka, sans-serif"
            fontWeight="700"
            fontSize="8"
            fill="#4A2525"
          >
            Ω3
          </text>
          <circle cx="24" cy="34" r="5" fill="#FFD84D" stroke="#4A2525" strokeWidth="2" />
        </svg>
      );

    case 'iron-meat':
      return (
        <svg
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper sticker cutout backing */}
          <path
            d="M24 54C24 22 60 10 94 12C132 14 162 28 162 56C162 84 130 98 92 98C54 98 24 86 24 54Z"
            fill="#FFFDF8"
          />
          {/* Hand-drawn Prime Beef / Liver Cut */}
          <path
            d="M38 56C36 36 58 24 88 26C118 28 138 40 136 60C134 78 110 86 80 84C52 82 40 74 38 56Z"
            fill="#E94B35"
            stroke="#6B1F2B"
            strokeWidth="3"
          />
          {/* Marbling / Inner Detail */}
          <ellipse
            cx="68"
            cy="55"
            rx="14"
            ry="11"
            fill="#FFF7E8"
            stroke="#6B1F2B"
            strokeWidth="2.5"
          />
          <circle cx="68" cy="55" r="5" fill="#FCC4C4" />
          <path
            d="M92 42C102 45 112 52 116 64M94 64C102 62 110 56 114 46"
            stroke="#FCC4C4"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Iron Fe Badge */}
          <circle
            cx="136"
            cy="32"
            r="14"
            fill="#FFD84D"
            stroke="#6B1F2B"
            strokeWidth="2.5"
          />
          <text
            x="136"
            y="36"
            textAnchor="middle"
            fontFamily="Fredoka, sans-serif"
            fontWeight="700"
            fontSize="11"
            fill="#6B1F2B"
          >
            Fe+
          </text>
        </svg>
      );

    case 'bb-booster':
      return (
        <svg
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper sticker cutout backing */}
          <path
            d="M24 56C24 24 56 12 94 12C132 12 162 28 162 56C162 84 132 98 94 98C56 98 24 88 24 56Z"
            fill="#FFFDF8"
          />
          {/* Warm Bowl with Creamy Golden Broth & Duck/Brain Protein */}
          <path
            d="M42 52H138C138 75 118 88 90 88C62 88 42 75 42 52Z"
            fill="#FF8A00"
            stroke="#4A2525"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Fluffy Golden Kremesan Top */}
          <path
            d="M46 52C46 40 58 34 68 38C74 28 92 26 102 36C114 30 132 36 134 52H46Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Sparkle Stars for Energy / BB Booster */}
          <path
            d="M142 20L145 28L153 30L146 35L148 43L142 38L135 43L137 35L131 30L139 28L142 20Z"
            fill="#FFD84D"
            stroke="#FF8A00"
            strokeWidth="2"
          />
          <circle cx="34" cy="38" r="5" fill="#FCC4C4" stroke="#4A2525" strokeWidth="2" />
        </svg>
      );

    case 'calcium-anchovy':
      return (
        <svg
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper sticker cutout backing */}
          <path
            d="M20 55C20 24 54 12 92 12C132 12 164 26 164 55C164 84 132 98 92 98C54 98 20 86 20 55Z"
            fill="#FFFDF8"
          />
          {/* Pair of Cute Little Teri Nasi Fish */}
          <path
            d="M34 44C46 34 70 34 86 42C92 45 98 38 102 35C101 43 101 51 102 58C98 55 92 49 86 52C70 58 46 56 34 44Z"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="46" cy="43" r="2.2" fill="#052C65" />

          <path
            d="M52 70C64 60 88 60 104 68C110 71 116 64 120 61C119 69 119 77 120 84C116 81 110 75 104 78C88 84 64 82 52 70Z"
            fill="#55C9E8"
            stroke="#052C65"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="64" cy="69" r="2.2" fill="#052C65" />

          {/* Calcium Strong Tooth / Bone Badge */}
          <circle
            cx="138"
            cy="42"
            r="16"
            fill="#55A64B"
            stroke="#4A2525"
            strokeWidth="2.5"
          />
          <text
            x="138"
            y="46"
            textAnchor="middle"
            fontFamily="Fredoka, sans-serif"
            fontWeight="700"
            fontSize="11"
            fill="#FFFFFF"
          >
            Ca+
          </text>
        </svg>
      );

    case 'albumin-broth':
      return (
        <svg
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper sticker cutout backing */}
          <path
            d="M24 55C24 24 56 12 94 12C132 12 162 26 162 55C162 84 132 98 94 98C56 98 24 86 24 55Z"
            fill="#FFFDF8"
          />
          {/* Cozy Broth Pot with Fresh Herbs */}
          <rect
            x="48"
            y="42"
            width="84"
            height="44"
            rx="16"
            fill="#8E00C8"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M38 52H48M132 52H142"
            stroke="#4A2525"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Lid & Green Herb Leaves */}
          <path
            d="M52 42C56 30 124 30 128 42H52Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M86 28C86 20 96 18 96 26C96 18 106 20 104 28"
            stroke="#55A64B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Heart on Pot */}
          <path
            d="M90 72C90 72 78 64 78 56C78 52 82 49 86 49C88 49 90 51 90 53C90 51 92 49 94 49C98 49 102 52 102 56C102 64 90 72 90 72Z"
            fill="#FCC4C4"
          />
        </svg>
      );

    case 'fluffy-abon':
    default:
      return (
        <svg
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper sticker cutout backing */}
          <path
            d="M24 55C24 24 56 12 94 12C132 12 162 26 162 55C162 84 132 98 94 98C56 98 24 86 24 55Z"
            fill="#FFFDF8"
          />
          {/* Fluffy Golden-Brown Abon Cloud on Baby Spoon & Bowl */}
          <path
            d="M44 58C38 50 44 38 56 38C62 26 80 24 90 32C102 24 120 28 124 40C136 42 138 56 128 64C120 72 54 72 44 58Z"
            fill="#D97724"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Soft Floss Texture Curls */}
          <path
            d="M64 46C68 42 74 42 76 46M92 44C96 40 102 40 104 45M78 56C84 52 92 52 96 56"
            stroke="#FFF7E8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Pastel Pink Baby Bowl Base */}
          <path
            d="M48 62H126C124 78 108 86 87 86C66 86 50 78 48 62Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.8"
          />
        </svg>
      );
  }
};
