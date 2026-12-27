import React from 'react';

export type ScrapbookDoodleKind =
  | 'briefcase'
  | 'clock'
  | 'smartphone-blue'
  | 'bento'
  | 'bowl'
  | 'spoon'
  | 'toy'
  | 'smartphone-pink';

export const ScrapbookDoodle: React.FC<{
  kind: ScrapbookDoodleKind;
  className?: string;
}> = ({ kind, className = '' }) => {
  const cls = `sb-sc-doodle-svg select-none pointer-events-none ${className}`;

  switch (kind) {
    case 'briefcase':
      // Tas kerja (Working Mom)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <path
            d="M23 22V17C23 14.5 25 13 28 13H36C39 13 41 14.5 41 17V22"
            stroke="#052C65"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <rect
            x="11"
            y="22"
            width="42"
            height="28"
            rx="7"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <path
            d="M12 31C24 37 40 37 52 31"
            stroke="#052C65"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect
            x="28"
            y="31"
            width="8"
            height="7"
            rx="2.5"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'clock':
      // Jam (Keterbatasan waktu pagi)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <circle cx="32" cy="34" r="21" fill="#FFF7E8" stroke="#052C65" strokeWidth="2.7" />
          <circle cx="32" cy="34" r="15.5" fill="#BCE4F4" fillOpacity="0.48" />
          <path
            className="sb-doodle-clock-bells"
            d="M15 17L20 12M49 17L44 12"
            stroke="#6B1F2B"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="34"
            x2="39"
            y2="38"
            stroke="#052C65"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line
            className="sb-doodle-clock-hand"
            x1="32"
            y1="34"
            x2="32"
            y2="22"
            stroke="#6B1F2B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="32" cy="34" r="2.4" fill="#6B1F2B" />
        </svg>
      );

    case 'smartphone-blue':
      // Smartphone (Perilaku digital Sari)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <rect
            x="18"
            y="9"
            width="28"
            height="46"
            rx="6"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="2.7"
          />
          <rect x="22" y="16" width="20" height="29" rx="2.5" fill="#BCE4F4" />
          <path d="M28 13H36" stroke="#052C65" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="50" r="2" fill="#052C65" />
          {/* Playful Notification Heart */}
          <path
            className="sb-doodle-heart-beat"
            d="M32 34C32 34 26 30 26 26C26 23.8 27.8 22.5 29.7 22.5C30.9 22.5 31.6 23.2 32 24C32.4 23.2 33.1 22.5 34.3 22.5C36.2 22.5 38 23.8 38 26C38 30 32 34 32 34Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'bento':
      // Bekal MPASI praktis (Sari)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <path
            className="sb-doodle-steam"
            d="M25 14C24 11 27 9 27 6M37 14C36 11 39 9 39 6"
            stroke="#052C65"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.6"
          />
          <rect
            x="11"
            y="22"
            width="42"
            height="28"
            rx="9"
            fill="#FFF7E8"
            stroke="#052C65"
            strokeWidth="2.7"
          />
          <path
            d="M11 29H53"
            stroke="#052C65"
            strokeWidth="2.3"
          />
          <rect
            x="16"
            y="18"
            width="32"
            height="7"
            rx="3.5"
            fill="#BCE4F4"
            stroke="#052C65"
            strokeWidth="2.4"
          />
          {/* Cute compartment food dots */}
          <circle cx="24" cy="39" r="5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="2" />
          <path d="M35 37H45M35 42H43" stroke="#052C65" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'bowl':
      // Mangkuk MPASI hangat (Zahra)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <path
            className="sb-doodle-steam"
            d="M24 17C23 14 26 12 25 9M33 15C32 12 35 10 34 7M41 17C40 14 43 12 42 9"
            stroke="#6B1F2B"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M11 29H53C53 43 43.5 51 32 51C20.5 51 11 43 11 29Z"
            fill="#FCC4C4"
            stroke="#6B1F2B"
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <path
            d="M23 51H41"
            stroke="#6B1F2B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M18 35C21 41 26 44 31 45"
            stroke="#FFF7E8"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'spoon':
      // Sendok bayi lembut (Zahra)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <g className="sb-doodle-spoon-tilt">
            <path
              d="M42 13C49 13 54 19 52 27C50 34 42 37 36 34L17 53C14 56 9 52 12 48L31 29C28 23 33 13 42 13Z"
              fill="#FFF7E8"
              stroke="#6B1F2B"
              strokeWidth="2.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <ellipse
              cx="42"
              cy="23"
              rx="6"
              ry="4.5"
              transform="rotate(-35 42 23)"
              fill="#FCC4C4"
            />
          </g>
        </svg>
      );

    case 'toy':
      // Mainan anak — stacked playful wooden blocks / baby rattle (Zahra)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          {/* Lower Block */}
          <rect
            x="12"
            y="34"
            width="20"
            height="19"
            rx="4"
            fill="#BCE4F4"
            stroke="#6B1F2B"
            strokeWidth="2.5"
          />
          <circle cx="22" cy="43.5" r="3.5" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.9" />
          {/* Right Block */}
          <rect
            x="32"
            y="34"
            width="20"
            height="19"
            rx="4"
            fill="#FFF7E8"
            stroke="#6B1F2B"
            strokeWidth="2.5"
          />
          <path d="M38 43.5H46M42 39.5V47.5" stroke="#6B1F2B" strokeWidth="2.1" strokeLinecap="round" />
          {/* Top Block */}
          <g className="sb-doodle-toy-top">
            <rect
              x="22"
              y="15"
              width="20"
              height="19"
              rx="4"
              transform="rotate(-5 32 24.5)"
              fill="#FCC4C4"
              stroke="#6B1F2B"
              strokeWidth="2.5"
            />
            <path
              d="M32 20L33.5 23.2L37 23.6L34.4 25.8L35 29.2L32 27.5L29 29.2L29.6 25.8L27 23.6L30.5 23.2L32 20Z"
              fill="#FFF7E8"
            />
          </g>
        </svg>
      );

    case 'smartphone-pink':
    default:
      // Smartphone komunitas WhatsApp & TikTok Live (Zahra)
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={cls}>
          <rect
            x="18"
            y="9"
            width="28"
            height="46"
            rx="6"
            fill="#FFF7E8"
            stroke="#6B1F2B"
            strokeWidth="2.7"
          />
          <rect x="22" y="16" width="20" height="29" rx="2.5" fill="#FCC4C4" fillOpacity="0.65" />
          <path d="M28 13H36" stroke="#6B1F2B" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="50" r="2" fill="#6B1F2B" />
          {/* Chat / Live Bubble inside Screen */}
          <rect
            className="sb-doodle-chat-1"
            x="24"
            y="21"
            width="14"
            height="8"
            rx="3"
            fill="#FFF7E8"
            stroke="#6B1F2B"
            strokeWidth="1.7"
          />
          <rect
            className="sb-doodle-chat-2"
            x="27"
            y="32"
            width="13"
            height="7"
            rx="3"
            fill="#BCE4F4"
            stroke="#6B1F2B"
            strokeWidth="1.7"
          />
        </svg>
      );
  }
};

export const TornPaperScrapSvg: React.FC<{
  variant: 'blue' | 'pink';
  className?: string;
}> = ({ variant, className = '' }) => {
  const fill = variant === 'blue' ? '#BCE4F4' : '#FCC4C4';
  const stroke = variant === 'blue' ? 'rgba(5, 44, 101, 0.16)' : 'rgba(107, 31, 43, 0.16)';

  if (variant === 'blue') {
    return (
      <svg
        viewBox="0 0 260 360"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className={className}
      >
        <path
          d="M14 18 L40 10 L68 16 L98 8 L130 15 L164 8 L198 16 L228 10 L248 18 L252 54 L245 96 L253 142 L246 188 L254 236 L244 282 L251 324 L244 348 L214 353 L182 344 L148 354 L112 345 L78 353 L44 345 L14 350 L9 314 L16 270 L8 224 L16 176 L9 128 L16 80 L10 42 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 260 360"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M15 14 L46 9 L78 17 L112 8 L146 16 L180 8 L214 16 L245 11 L252 46 L244 88 L253 136 L245 184 L254 232 L246 278 L252 322 L245 346 L216 352 L182 344 L146 353 L110 345 L74 354 L40 346 L14 351 L17 310 L9 266 L16 220 L8 172 L15 124 L9 78 L16 38 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

export const HandwrittenArrowSvg: React.FC<{
  direction: 'sari' | 'zahra';
  className?: string;
}> = ({ direction, className = '' }) => {
  const isSari = direction === 'sari';
  const stroke = isSari ? '#052C65' : '#6B1F2B';
  // Symmetrical organic curves aimed cleanly at the outer third of each note card
  // (clear of the centered masking tape) with balanced gap above the rotated top edge.
  const shaftD = isSari
    ? 'M18 3 C16 26, 44 28, 48 51.5'
    : 'M70 3 C72 26, 44 28, 40 51.5';
  const headD = isSari
    ? 'M41 44 L48 51.5 L53 42.5'
    : 'M47 44 L40 51.5 L35 42.5';

  return (
    <svg
      viewBox="0 0 88 56"
      fill="none"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        className="sb-hw-arrow-shaft"
        d={shaftD}
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        className="sb-hw-arrow-head"
        d={headD}
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const TwinkleStarSvg: React.FC<{
  color?: string;
  className?: string;
}> = ({ color = '#6B1F2B', className = '' }) => (
  <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" focusable="false" className={className}>
    <path
      d="M14 2 C14.6 9.5, 18.5 13.4, 26 14 C18.5 14.6, 14.6 18.5, 14 26 C13.4 18.5, 9.5 14.6, 2 14 C9.5 13.4, 13.4 9.5, 14 2 Z"
      fill={color}
      stroke={color}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);
