import React from 'react';

export type DoodleType =
  | 'carrot'
  | 'tomato'
  | 'onion'
  | 'spoon'
  | 'bowl'
  | 'apple'
  | 'broccoli'
  | 'star'
  | 'heart'
  | 'flower'
  | 'cloud'
  | 'arrow-curve'
  | 'underline-wave'
  | 'strawberry'
  | 'banana'
  | 'fish'
  | 'chicken'
  | 'Beef'
  | 'beef'
  | 'corn'
  | 'egg'
  | 'baby-head';

interface DoodleProps {
  name: DoodleType;
  className?: string;
  size?: number;
}

/**
 * Hand-drawn playful food & scrapbook doodles with paper-sticker cutout borders,
 * including vegetables, fruits, fish, chicken, beef, corn, and egg.
 */
export const Doodle: React.FC<DoodleProps> = ({ name, className = '', size = 48 }) => {
  switch (name) {
    case 'baby-head':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Soft pastel halo circle */}
          <circle
            cx="32"
            cy="33"
            r="26"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.8"
          />
          {/* Left & Right Baby Ears */}
          <circle
            cx="11"
            cy="35"
            r="5"
            fill="#FFE4D0"
            stroke="#6B1F2B"
            strokeWidth="2.6"
          />
          <circle
            cx="53"
            cy="35"
            r="5"
            fill="#FFE4D0"
            stroke="#6B1F2B"
            strokeWidth="2.6"
          />
          {/* Baby Head */}
          <circle
            cx="32"
            cy="35"
            r="20"
            fill="#FFE4D0"
            stroke="#6B1F2B"
            strokeWidth="2.8"
          />
          {/* Cute Baby Top Hair Curl */}
          <path
            d="M31 15C28 9 36 7 37 12C38 16 32 18 30 15"
            stroke="#6B1F2B"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Happy Arched Baby Eyes */}
          <path
            d="M23 33C24.2 30.8 26.8 30.8 28 33M36 33C37.2 30.8 39.8 30.8 41 33"
            stroke="#6B1F2B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Rosy Baby Cheeks */}
          <circle cx="21.5" cy="38" r="3.2" fill="#E94B35" opacity="0.45" />
          <circle cx="42.5" cy="38" r="3.2" fill="#E94B35" opacity="0.45" />
          {/* Sweet Baby Smile */}
          <path
            d="M27.5 40C29.5 43.2 34.5 43.2 36.5 40"
            stroke="#6B1F2B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'carrot':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M54 10C62 11 70 19 67 28C65 34 60 37 56 41L27 69C20 75 10 68 13 59L36 24C39 18 46 9 54 10Z"
            fill="#FFFDF8"
          />
          <path
            d="M52 24C54 15 61 13 63 16C65 18 59 24 55 26M55 26C61 21 66 23 65 27C64 30 57 29 54 27"
            stroke="#55A64B"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M46 23C51 23 56 28 54 34L24 64C20 67 16 63 18 59L41 25C42 23.5 44 23 46 23Z"
            fill="#FF8A00"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M39 33L44 37M31 43L36 46M25 52L29 55"
            stroke="#4A2525"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'tomato':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <circle cx="40" cy="42" r="30" fill="#FFFDF8" />
          <path
            d="M40 20C54 20 63 29 63 42C63 55 53 64 40 64C27 64 17 55 17 42C17 29 26 20 40 20Z"
            fill="#E94B35"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M32 21C35 16 40 14 40 21C40 14 46 16 48 21C44 22 36 22 32 21Z"
            fill="#55A64B"
            stroke="#4A2525"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M26 35C25 40 27 46 31 49"
            stroke="#FFF7E8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'onion':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M40 8C50 8 68 25 68 45C68 62 55 72 40 72C25 72 12 62 12 45C12 25 30 8 40 8Z"
            fill="#FFFDF8"
          />
          <path
            d="M40 16C47 24 60 32 60 46C60 58 51 65 40 65C29 65 20 58 20 46C20 32 33 24 40 16Z"
            fill="#A64B79"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M34 26C29 34 28 48 33 58M46 26C51 34 52 48 47 58"
            stroke="#FCC4C4"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'broccoli':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <circle cx="40" cy="40" r="31" fill="#FFFDF8" />
          <path
            d="M34 44L32 61C32 63 35 65 40 65C45 65 48 63 48 61L46 44"
            fill="#A7D489"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M25 43C18 42 16 33 22 28C22 20 31 16 38 20C44 15 55 18 56 26C63 29 63 40 55 43C48 46 32 46 25 43Z"
            fill="#55A64B"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'fish':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper cutout backing */}
          <path
            d="M8 40C8 20 26 12 46 14C62 16 74 24 74 40C74 56 62 64 46 66C26 68 8 60 8 40Z"
            fill="#FFFDF8"
          />
          {/* Cute Fish Body */}
          <path
            d="M14 40C22 24 44 22 58 33C64 36 68 26 72 24C70 34 70 46 72 56C68 54 64 44 58 47C44 58 22 56 14 40Z"
            fill="#55C9E8"
            stroke="#052C65"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="26" cy="37" r="2.6" fill="#052C65" />
          <path
            d="M38 29C40 36 40 44 38 51M48 31C50 37 50 43 48 49"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'chicken':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper cutout backing */}
          <circle cx="40" cy="40" r="31" fill="#FFFDF8" />
          {/* Bone handle */}
          <path
            d="M24 54L15 63C12 66 10 62 13 59C10 56 14 54 17 57L26 48"
            fill="#FFF7E8"
            stroke="#4A2525"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Golden Roasted Drumstick Meat */}
          <path
            d="M25 46C22 34 34 18 49 20C62 22 66 36 56 48C46 59 28 56 25 46Z"
            fill="#FF8A00"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M38 28C44 26 51 28 53 33"
            stroke="#FFD84D"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'beef':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Paper cutout backing */}
          <circle cx="40" cy="40" r="31" fill="#FFFDF8" />
          {/* Prime Beef Steak Cut */}
          <path
            d="M18 42C16 26 32 18 50 20C64 22 68 36 62 50C56 62 36 64 24 56C19 52 19 47 18 42Z"
            fill="#E94B35"
            stroke="#6B1F2B"
            strokeWidth="2.8"
          />
          {/* Marbling & Bone Circle */}
          <circle
            cx="34"
            cy="40"
            r="7"
            fill="#FFF7E8"
            stroke="#6B1F2B"
            strokeWidth="2.4"
          />
          <path
            d="M46 30C51 34 54 42 52 50M44 46L54 38"
            stroke="#FCC4C4"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'corn':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <circle cx="40" cy="40" r="30" fill="#FFFDF8" />
          {/* Sweet Corn Cob */}
          <path
            d="M30 48C26 34 32 16 42 16C52 16 56 34 50 48C46 58 34 58 30 48Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2.6"
          />
          {/* Green Husks */}
          <path
            d="M28 42C20 44 22 58 36 62C40 56 34 46 28 42ZM52 42C60 44 58 58 44 62C40 56 46 46 52 42Z"
            fill="#55A64B"
            stroke="#4A2525"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Corn Kernel Grid */}
          <path
            d="M36 26H46M34 34H48M36 42H46"
            stroke="#FF8A00"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'egg':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M40 14C54 14 64 32 62 48C60 62 50 68 38 66C24 64 16 52 18 36C20 22 28 14 40 14Z"
            fill="#FFFDF8"
            stroke="#4A2525"
            strokeWidth="2.6"
          />
          <circle
            cx="41"
            cy="43"
            r="11"
            fill="#FFD84D"
            stroke="#FF8A00"
            strokeWidth="2.4"
          />
          <circle cx="38" cy="40" r="3" fill="#FFFDF8" />
        </svg>
      );

    case 'spoon':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M52 16C60 16 66 23 64 32C62 40 53 44 45 41L22 64C18 68 13 63 17 59L40 36C37 28 42 16 52 16Z"
            fill="#BCE4F4"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'bowl':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M14 36H66C66 52 55 62 40 62C25 62 14 52 14 36Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M28 62H52"
            stroke="#4A2525"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M22 35C25 28 33 28 37 35C42 29 52 29 57 35"
            stroke="#FF8A00"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'apple':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <circle cx="40" cy="42" r="30" fill="#FFFDF8" />
          <path
            d="M40 24C32 18 18 23 18 38C18 53 29 64 37 64C40 64 40 62 43 64C51 64 62 53 62 38C62 23 48 18 40 24Z"
            fill="#E94B35"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M40 23C40 16 45 13 48 12"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M42 17C47 14 53 16 51 21C49 24 44 21 42 17Z"
            fill="#55A64B"
          />
        </svg>
      );

    case 'strawberry':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <circle cx="40" cy="42" r="29" fill="#FFFDF8" />
          <path
            d="M24 30C24 21 56 21 56 30C56 45 47 62 40 62C33 62 24 45 24 30Z"
            fill="#E94B35"
            stroke="#4A2525"
            strokeWidth="2.8"
          />
          <path
            d="M30 23C34 17 46 17 50 23C44 25 36 25 30 23Z"
            fill="#55A64B"
            stroke="#4A2525"
            strokeWidth="2.4"
          />
          <circle cx="35" cy="36" r="1.6" fill="#FFD84D" />
          <circle cx="45" cy="37" r="1.6" fill="#FFD84D" />
          <circle cx="40" cy="45" r="1.6" fill="#FFD84D" />
          <circle cx="35" cy="51" r="1.6" fill="#FFD84D" />
          <circle cx="44" cy="50" r="1.6" fill="#FFD84D" />
        </svg>
      );

    case 'banana':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <circle cx="40" cy="40" r="29" fill="#FFFDF8" />
          <path
            d="M57 17C62 34 49 56 24 61C19 62 17 57 21 54C39 45 47 31 50 16C51 12 56 13 57 17Z"
            fill="#FFD84D"
            stroke="#4A2525"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'star':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M32 7L38.8 22.4L55.5 24.2L43 35.4L46.5 51.8L32 43.3L17.5 51.8L21 35.4L8.5 24.2L25.2 22.4L32 7Z"
            fill="#FFD84D"
            stroke="#FF8A00"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'heart':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M32 54C32 54 10 40 10 23C10 14.5 17 9 24.5 9C28.8 9 32 11.8 32 14.8C32 11.8 35.2 9 39.5 9C47 9 54 14.5 54 23C54 40 32 54 32 54Z"
            fill="none"
            stroke="#E94B35"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'flower':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M32 12C36 12 38 18 35 22C39 19 45 21 45 26C45 31 39 33 35 31C39 34 38 41 33 42C28 43 26 37 28 33C24 36 18 33 18 28C18 23 24 21 28 23C26 18 28 12 32 12Z"
            stroke="#D9008B"
            strokeWidth="2.5"
            fill="#FCC4C4"
            fillOpacity="0.45"
          />
          <circle cx="31.5" cy="27.5" r="4" fill="#FFD84D" />
        </svg>
      );

    case 'cloud':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 54"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M22 42H58C65 42 69 37 68 31C67 25 61 23 58 24C56 15 46 11 38 15C31 11 21 15 20 24C14 24 10 29 11 35C12 40 17 42 22 42Z"
            fill="#BCE4F4"
            fillOpacity="0.55"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'arrow-curve':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 72 72"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          {/* Hand-drawn arrow swooping down from top-right towards the button on the left */}
          <path
            d="M54 14C46 22 36 34 20 46"
            stroke="#4A2525"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M28 36L18 46L27 56"
            stroke="#4A2525"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'underline-wave':
    default:
      return (
        <svg
          width={size * 3}
          height={18}
          viewBox="0 0 180 18"
          fill="none"
          aria-hidden="true"
          className={`select-none pointer-events-none ${className}`}
        >
          <path
            d="M4 12C42 5 96 15 176 7"
            stroke="#FF8A00"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
