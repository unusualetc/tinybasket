import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  LineChart,
  Pause,
  Play,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
  type TeamMemberProfile,
} from '../portfolioData';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

/**
 * SLIDE 01 — Opening (V2-Lite .s1 Signature Composition + Cinematic Film Reveal)
 */
export const Slide01Cover: React.FC<SlideRenderProps> = ({ isActive }) => {
  const photoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = photoRef.current;
    if (!el || !isActive) return;

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq?.matches) {
      el.style.setProperty('--s01-px', '0px');
      el.style.setProperty('--s01-py', '0px');
      return;
    }

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;

    const commit = () => {
      el.style.setProperty('--s01-px', `${targetX.toFixed(2)}px`);
      el.style.setProperty('--s01-py', `${targetY.toFixed(2)}px`);
      rafId = null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = e.clientX / Math.max(window.innerWidth, 1) - 0.5;
      const ny = e.clientY / Math.max(window.innerHeight, 1) - 0.5;
      targetX = Math.max(-7, Math.min(7, nx * -12));
      targetY = Math.max(-5, Math.min(5, ny * -8));
      if (rafId === null) {
        rafId = window.requestAnimationFrame(commit);
      }
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(commit);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      el.style.setProperty('--s01-px', '0px');
      el.style.setProperty('--s01-py', '0px');
    };
  }, [isActive]);

  return (
    <>
      {/* Subtle warm editorial paper atmosphere behind the integrated composition */}
      <div className="s01-paper-bg" aria-hidden="true">
        <div className="s01-paper-wash" />
        <div className="s01-paper-grain" />
      </div>

      {/* Mother-and-child photograph integrated seamlessly into the cream editorial spread */}
      <div className="hero-photo" ref={photoRef}>
        <div className="s01-photo-depth">
          <img
            className="photo"
            src={KEYNOTE_ASSETS.heroBundaBayi}
            alt="Ibu menyuapi MPASI bayi dengan hangat"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="s01-photo-warmth" aria-hidden="true" />
      </div>

      {/* Hand-drawn pastel doodles placed strictly in negative space (never over faces/feeding) */}
      <svg
        className="s01-editorial-doodles"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        {/* Top-left delicate organic brush arc framing the opening spread */}
        <path
          className="s01-doodle-stroke s01-doodle-draw"
          d="M66 132 C112 92, 178 96, 224 122"
          stroke="#FCC4C4"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <g transform="translate(52, 148)">
          <g className="s01-doodle s01-float-a">
            <path
              d="M11 1 C11.6 6.4 14.6 9.4 20 10 C14.6 10.6 11.6 13.6 11 19 C10.4 13.6 7.4 10.6 2 10 C7.4 9.4 10.4 6.4 11 1 Z"
              fill="#F5DDA0"
              fillOpacity="0.88"
              stroke="#6B1F2B"
              strokeOpacity="0.34"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Soft pastel hearts drifting in the upper-middle bridge between text and photo */}
        <g transform="translate(658, 166)">
          <g className="s01-doodle s01-heart-a">
            <path
              d="M15 25 C15 25 3 16.2 3 9 C3 5 6.2 2.5 9.6 2.5 C11.9 2.5 13.9 3.8 15 5.6 C16.1 3.8 18.1 2.5 20.4 2.5 C23.8 2.5 27 5 27 9 C27 16.2 15 25 15 25 Z"
              fill="#FCC4C4"
              fillOpacity="0.82"
              stroke="#6B1F2B"
              strokeOpacity="0.38"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        </g>
        <g transform="translate(702, 134)">
          <g className="s01-doodle s01-heart-b">
            <path
              d="M9 15 C9 15 2 10 2 5.8 C2 3.4 3.9 2 6 2 C7.3 2 8.4 2.7 9 3.7 C9.6 2.7 10.7 2 12 2 C14.1 2 16 3.4 16 5.8 C16 10 9 15 9 15 Z"
              fill="#BCE4F4"
              fillOpacity="0.86"
              stroke="#052C65"
              strokeOpacity="0.3"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Subtle curved connector loop bridging headline toward photograph */}
        <path
          className="s01-doodle-stroke s01-doodle-draw-2"
          d="M618 258 C652 246, 682 268, 704 244"
          stroke="#052C65"
          strokeOpacity="0.24"
          strokeWidth="1.9"
          strokeDasharray="5 6"
          strokeLinecap="round"
        />

        {/* Lower-left gentle organic ribbon stroke beneath supporting copy */}
        <path
          className="s01-doodle-stroke s01-doodle-draw-3"
          d="M88 656 C174 676, 268 642, 344 662"
          stroke="#BCE4F4"
          strokeOpacity="0.85"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle className="s01-doodle s01-float-b" cx="364" cy="656" r="4" fill="#FCC4C4" fillOpacity="0.9" />
        <circle className="s01-doodle s01-float-a" cx="378" cy="664" r="2.6" fill="#052C65" fillOpacity="0.22" />

        {/* Quiet outer-right corner twinkle star (strictly clear of mother & child) */}
        <g transform="translate(1366, 118)">
          <g className="s01-doodle s01-float-b">
            <path
              d="M12 1 C12.7 7 15.8 10.1 22 11 C15.8 11.7 12.7 14.8 12 21 C11.3 14.8 8.2 11.7 2 11 C8.2 10.1 11.3 7 12 1 Z"
              fill="#FFFDF8"
              fillOpacity="0.9"
              stroke="#6B1F2B"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Small curved accent hugging left edge of the 9 SKS stamp zone */}
        <path
          className="s01-doodle-stroke s01-doodle-draw-2"
          d="M1146 720 C1126 704, 1122 680, 1134 660"
          stroke="#FFFDF8"
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle className="s01-doodle s01-float-a" cx="1158" cy="646" r="4" fill="#FCC4C4" fillOpacity="0.92" />

        {/* Soft bottom-left margin star near academic footer */}
        <g transform="translate(302, 742)">
          <g className="s01-doodle s01-float-a">
            <path
              d="M8 1 C8.5 4.8 10.4 6.7 14 7.2 C10.4 7.7 8.5 9.6 8 13.4 C7.5 9.6 5.6 7.7 2 7.2 C5.6 6.7 7.5 4.8 8 1 Z"
              fill="#BCE4F4"
              fillOpacity="0.9"
              stroke="#052C65"
              strokeOpacity="0.24"
              strokeWidth="1.1"
            />
          </g>
        </g>
      </svg>

      {/* Primary editorial typography lockup — vertically balanced around SobatBunda. */}
      <div className="intro">
        <div className="s01-eyebrow" aria-label="UNUSUAL, STIE Surakarta">
          <span className="s01-eyebrow-rule" aria-hidden="true" />
          <span>UNUSUAL</span>
          <span className="s01-dot" aria-hidden="true">·</span>
          <span>STIE SURAKARTA</span>
        </div>

        <h1 className="s01-headline">
          <span className="accent s01-brand-accent">
            <span className="maskword">
              <span style={{ '--i': 0 } as React.CSSProperties}>Sobat</span>
            </span>
            <span className="maskword">
              <span style={{ '--i': 1 } as React.CSSProperties}>Bunda</span>
            </span>
          </span>
          <span className="s01-period" aria-hidden="true">.</span>
        </h1>

        <p className="s01-subtitle">Integrated Digital Marketing Project</p>

        <p className="s01-courses">
          <span>E-Commerce</span>
          <span className="s01-sep" aria-hidden="true">·</span>
          <span>Content Marketing</span>
          <span className="s01-sep" aria-hidden="true">·</span>
          <span>Google Ads &amp; Analytics</span>
        </p>
      </div>

      {/* Preserved 9 SKS Stamp with playful bounce entrance + gentle idle sway */}
      <div className="stamp">
        <div className="s01-stamp-inner">
          <small>SEMESTER 5</small>
          <b>9</b>
          <small>SKS TERPADU</small>
        </div>
      </div>

      <div className="academic">Semester 5 · 2026/2027</div>
    </>
  );
};

const EditorialMemberPortrait: React.FC<{ variant: TeamMemberProfile['avatarVariant'] }> = ({
  variant,
}) => {
  switch (variant) {
    case 1:
      return (
        <svg
          viewBox="0 0 240 310"
          className="sb-team-svg"
          role="img"
          aria-hidden="true"
        >
          {/* Warm editorial arch backdrop */}
          <rect width="240" height="310" fill="#FFF7E8" />
          <circle cx="182" cy="74" r="38" fill="#FCC4C4" opacity="0.65" />
          <path
            d="M16 74 C44 54, 72 86, 102 68"
            fill="none"
            stroke="#BCE4F4"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Shoulders / Burgundy Knit */}
          <path
            d="M28 310 C32 232, 68 202, 120 202 C172 202, 208 232, 212 310 Z"
            fill="#6B1F2B"
          />
          {/* Collar Shirt */}
          <path d="M96 202 L120 232 L144 202 Z" fill="#FFF7E8" />
          {/* Neck */}
          <rect x="103" y="168" width="34" height="42" rx="14" fill="#F2C6AA" />
          {/* Ears */}
          <circle cx="77" cy="132" r="11" fill="#EAA886" />
          <circle cx="163" cy="132" r="11" fill="#EAA886" />
          {/* Head */}
          <rect x="78" y="72" width="84" height="106" rx="42" fill="#F6CEB4" />
          {/* Hair */}
          <path
            d="M74 120 C70 72, 102 48, 134 52 C164 56, 170 86, 164 120 C156 96, 140 88, 120 88 C98 88, 84 98, 74 120 Z"
            fill="#052C65"
          />
          {/* Brows & Glasses */}
          <path
            d="M92 108 Q103 103 112 107 M128 107 Q138 103 148 108"
            fill="none"
            stroke="#052C65"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect
            x="87"
            y="115"
            width="28"
            height="20"
            rx="7"
            fill="#FFF7E8"
            fillOpacity="0.28"
            stroke="#6B1F2B"
            strokeWidth="2.8"
          />
          <rect
            x="125"
            y="115"
            width="28"
            height="20"
            rx="7"
            fill="#FFF7E8"
            fillOpacity="0.28"
            stroke="#6B1F2B"
            strokeWidth="2.8"
          />
          <line x1="115" y1="124" x2="125" y2="124" stroke="#6B1F2B" strokeWidth="2.8" />
          {/* Eyes & Smile */}
          <circle cx="101" cy="125" r="3.4" fill="#052C65" />
          <circle cx="139" cy="125" r="3.4" fill="#052C65" />
          <path
            d="M118 128 L115 141 L122 142"
            fill="none"
            stroke="#D99573"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M107 153 Q120 163 133 153"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Subtle cheeks */}
          <circle cx="93" cy="143" r="6" fill="#FCC4C4" opacity="0.65" />
          <circle cx="147" cy="143" r="6" fill="#FCC4C4" opacity="0.65" />
        </svg>
      );

    case 2:
      return (
        <svg
          viewBox="0 0 240 310"
          className="sb-team-svg"
          role="img"
          aria-hidden="true"
        >
          <rect width="240" height="310" fill="#FCC4C4" />
          <circle cx="56" cy="64" r="28" fill="#FFF7E8" opacity="0.65" />
          <circle cx="192" cy="196" r="30" fill="#BCE4F4" opacity="0.6" />
          {/* Navy Blouse */}
          <path
            d="M30 310 C34 228, 70 198, 120 198 C170 198, 206 228, 210 310 Z"
            fill="#052C65"
          />
          {/* Hijab Draping */}
          <path
            d="M64 132 C64 68, 92 50, 120 50 C148 50, 176 68, 176 132 L182 224 C156 244, 84 244, 58 224 Z"
            fill="#FFF7E8"
          />
          <path
            d="M74 202 Q120 226 166 202"
            fill="none"
            stroke="#FCC4C4"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Face */}
          <rect x="83" y="84" width="74" height="94" rx="37" fill="#F5CBAF" />
          {/* Eyes & Warm Smile */}
          <path
            d="M95 117 Q103 112 110 117 M130 117 Q137 112 145 117"
            fill="none"
            stroke="#052C65"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="102" cy="128" r="3.4" fill="#052C65" />
          <circle cx="138" cy="128" r="3.4" fill="#052C65" />
          <circle cx="93" cy="142" r="6" fill="#FCC4C4" opacity="0.8" />
          <circle cx="147" cy="142" r="6" fill="#FCC4C4" opacity="0.8" />
          <path
            d="M108 152 Q120 162 132 152"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Hijab Pin Accent */}
          <circle cx="144" cy="196" r="5" fill="#6B1F2B" />
        </svg>
      );

    case 3:
      return (
        <svg
          viewBox="0 0 240 310"
          className="sb-team-svg"
          role="img"
          aria-hidden="true"
        >
          <rect width="240" height="310" fill="#FFF7E8" />
          <path
            d="M28 188 C52 152, 82 184, 108 158"
            fill="none"
            stroke="#FCC4C4"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.7"
          />
          <circle cx="184" cy="64" r="24" fill="#BCE4F4" />
          {/* Top / Pink Salmon & Burgundy Collar Accent */}
          <path
            d="M32 310 C38 232, 72 204, 120 204 C168 204, 202 232, 208 310 Z"
            fill="#FCC4C4"
          />
          <path d="M88 204 C104 234, 136 234, 152 204 L152 310 L88 310 Z" fill="#6B1F2B" opacity="0.14" />
          {/* Navy Hijab Draping (#052C65) */}
          <path
            d="M64 132 C64 66, 92 48, 120 48 C148 48, 176 66, 176 132 L183 226 C155 246, 85 246, 57 226 Z"
            fill="#052C65"
          />
          {/* Subtle Inner Underscarf Trim & Fold */}
          <path
            d="M78 122 C78 78, 97 64, 120 64 C143 64, 162 78, 162 122"
            fill="none"
            stroke="#BCE4F4"
            strokeWidth="3"
            opacity="0.45"
          />
          <path
            d="M74 202 Q120 227 166 202"
            fill="none"
            stroke="#FCC4C4"
            strokeWidth="3.6"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Face */}
          <rect x="83" y="84" width="74" height="94" rx="37" fill="#F2C7A7" />
          {/* Face Details */}
          <circle cx="102" cy="126" r="3.4" fill="#052C65" />
          <circle cx="138" cy="126" r="3.4" fill="#052C65" />
          <path
            d="M93 114 Q102 110 110 114 M130 114 Q138 110 147 114"
            fill="none"
            stroke="#052C65"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="94" cy="141" r="6" fill="#FCC4C4" opacity="0.8" />
          <circle cx="146" cy="141" r="6" fill="#FCC4C4" opacity="0.8" />
          <path
            d="M107 151 Q120 161 133 151"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Hijab Pin Accent */}
          <circle cx="96" cy="196" r="4.8" fill="#FCC4C4" />
          <circle cx="96" cy="196" r="2.2" fill="#6B1F2B" />
        </svg>
      );

    case 4:
      return (
        <svg
          viewBox="0 0 240 310"
          className="sb-team-svg"
          role="img"
          aria-hidden="true"
        >
          <rect width="240" height="310" fill="#FCC4C4" />
          <circle cx="62" cy="86" r="34" fill="#FFF7E8" opacity="0.6" />
          <path
            d="M150 60 L194 60"
            stroke="#052C65"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.14"
          />
          {/* Navy Jacket / Cream Turtleneck */}
          <path
            d="M26 310 C32 228, 70 200, 120 200 C170 200, 208 228, 214 310 Z"
            fill="#052C65"
          />
          <path d="M92 200 L120 264 L148 200 Z" fill="#FFF7E8" />
          {/* Neck */}
          <rect x="103" y="166" width="34" height="44" rx="14" fill="#EBBF9E" />
          {/* Ears */}
          <circle cx="78" cy="130" r="10.5" fill="#DFAF8D" />
          <circle cx="162" cy="130" r="10.5" fill="#DFAF8D" />
          {/* Head */}
          <rect x="79" y="72" width="82" height="104" rx="40" fill="#F2C8AA" />
          {/* Hair */}
          <path
            d="M75 114 C75 68, 102 48, 134 50 C160 52, 168 78, 164 114 C150 96, 136 86, 110 88 C94 89, 82 98, 75 114 Z"
            fill="#6B1F2B"
          />
          {/* Eyes & Smile */}
          <path
            d="M93 111 Q102 106 111 110 M129 110 Q138 106 147 111"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="102" cy="125" r="3.4" fill="#052C65" />
          <circle cx="138" cy="125" r="3.4" fill="#052C65" />
          <path
            d="M119 126 L116 140 L123 141"
            fill="none"
            stroke="#D69572"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M108 153 Q120 161 132 153"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 5:
    default:
      return (
        <svg
          viewBox="0 0 240 310"
          className="sb-team-svg"
          role="img"
          aria-hidden="true"
        >
          <rect width="240" height="310" fill="#FFF7E8" />
          <circle cx="52" cy="184" r="28" fill="#BCE4F4" opacity="0.7" />
          <circle cx="186" cy="96" r="24" fill="#FCC4C4" opacity="0.75" />
          {/* Top Bun */}
          <circle cx="120" cy="48" r="26" fill="#052C65" />
          {/* Shoulders / Burgundy */}
          <path
            d="M32 310 C38 232, 74 202, 120 202 C166 202, 202 232, 208 310 Z"
            fill="#6B1F2B"
          />
          <path d="M84 204 Q120 232 156 204 L144 242 Q120 252 96 242 Z" fill="#FCC4C4" />
          {/* Neck */}
          <rect x="104" y="168" width="32" height="42" rx="14" fill="#F0C2A2" />
          {/* Head */}
          <rect x="81" y="76" width="78" height="100" rx="39" fill="#F7D0B5" />
          {/* Hair Front */}
          <path
            d="M78 118 C78 72, 108 58, 122 58 C148 58, 162 76, 162 118 C148 96, 134 88, 120 92 C104 96, 88 98, 78 118 Z"
            fill="#052C65"
          />
          {/* Round Spectacles */}
          <circle
            cx="102"
            cy="126"
            r="13"
            fill="#FFF7E8"
            fillOpacity="0.24"
            stroke="#052C65"
            strokeWidth="2.5"
          />
          <circle
            cx="138"
            cy="126"
            r="13"
            fill="#FFF7E8"
            fillOpacity="0.24"
            stroke="#052C65"
            strokeWidth="2.5"
          />
          <line x1="115" y1="126" x2="125" y2="126" stroke="#052C65" strokeWidth="2.5" />
          <circle cx="102" cy="126" r="3.2" fill="#052C65" />
          <circle cx="138" cy="126" r="3.2" fill="#052C65" />
          <circle cx="92" cy="143" r="5.5" fill="#FCC4C4" opacity="0.78" />
          <circle cx="148" cy="143" r="5.5" fill="#FCC4C4" opacity="0.78" />
          <path
            d="M108 152 Q120 162 132 152"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

const PortraitFrameDecor: React.FC<{
  variant: TeamMemberProfile['avatarVariant'];
  accent: string;
  isPinkFrame: boolean;
}> = ({ variant, accent, isPinkFrame }) => {
  const lineStroke = isPinkFrame ? '#FFF7E8' : '#BCE4F4';
  const dotFill = isPinkFrame ? '#BCE4F4' : '#FCC4C4';
  return (
    <svg
      viewBox="0 0 240 296"
      className="sb-team-frame-decor"
      aria-hidden="true"
    >
      {variant % 2 === 1 ? (
        <>
          <circle cx="186" cy="64" r="36" fill={accent} opacity="0.52" />
          <path
            d="M14 96 C48 68, 86 108, 126 84"
            fill="none"
            stroke={lineStroke}
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.62"
          />
          <circle cx="44" cy="214" r="18" fill={dotFill} opacity="0.46" />
        </>
      ) : (
        <>
          <circle cx="52" cy="70" r="30" fill={accent} opacity="0.55" />
          <circle cx="192" cy="206" r="28" fill={dotFill} opacity="0.5" />
          <path
            d="M142 54 C168 38, 196 58, 224 44"
            fill="none"
            stroke={lineStroke}
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.55"
          />
        </>
      )}
    </svg>
  );
};

/**
 * SLIDE 02 — Meet the Team (Baby Blue Editorial Portrait Showcase + Profile Spotlight)
 */
export const Slide02MeetTeam: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [selectedId, setSelectedId] = useSyncedState<string | null>('selectedMemberId', null);
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const closeTimerRef = useRef<number | null>(null);

  const activeIndex = MEET_THE_TEAM_MEMBERS.findIndex((m) => m.id === selectedId);
  const activeMember = activeIndex >= 0 ? MEET_THE_TEAM_MEMBERS[activeIndex] : null;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openSpotlight = useCallback(
    (memberId: string) => {
      clearCloseTimer();
      setIsClosing(false);
      setSelectedId(memberId);
    },
    [clearCloseTimer]
  );

  const closeSpotlight = useCallback(() => {
    if (!selectedId || isClosing) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setSelectedId(null);
      setIsClosing(false);
      return;
    }
    setIsClosing(true);
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setSelectedId(null);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 220);
  }, [selectedId, isClosing, clearCloseTimer]);

  const stepMember = useCallback(
    (delta: number) => {
      if (activeIndex < 0) return;
      const nextIdx =
        (activeIndex + delta + MEET_THE_TEAM_MEMBERS.length) %
        MEET_THE_TEAM_MEMBERS.length;
      setSelectedId(MEET_THE_TEAM_MEMBERS[nextIdx].id);
      setIsClosing(false);
    },
    [activeIndex]
  );

  useEffect(() => {
    if (!isActive) {
      clearCloseTimer();
      setSelectedId(null);
      setIsClosing(false);
    }
  }, [isActive, clearCloseTimer]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  // Capture-phase Escape & Left/Right arrow handling while spotlight is open
  useEffect(() => {
    if (!activeMember) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        closeSpotlight();
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        e.preventDefault();
        stepMember(1);
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        e.preventDefault();
        stepMember(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeMember, closeSpotlight, stepMember]);

  return (
    <>
      {/* 8 Layered Warm Cream Parallax Clouds Across the Pastel Sky */}
      <div className="sb-team-clouds" aria-hidden="true">
        {/* Cloud 1: Wide upper-right foreground cumulus */}
        <svg viewBox="0 0 260 110" className="sb-team-cloud sb-cloud-1">
          <path
            d="M32 94 H222 C240 94 250 82 250 68 C250 53 237 42 221 43 C215 21 193 6 168 6 C144 6 123 19 115 39 C108 35 99 33 90 33 C69 33 52 48 49 67 C34 68 22 76 22 86 C22 91 26 94 32 94 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 2: Upper-left soft drift puff */}
        <svg viewBox="0 0 210 92" className="sb-team-cloud sb-cloud-2">
          <path
            d="M24 78 H182 C196 78 204 68 204 56 C204 44 194 35 181 36 C176 17 158 5 137 5 C119 5 103 15 96 31 C88 26 78 24 68 25 C50 27 37 41 35 58 C23 59 14 65 14 72 C14 76 18 78 24 78 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 3: Distant upper-center horizon wisp */}
        <svg viewBox="0 0 240 72" className="sb-team-cloud sb-cloud-3">
          <path
            d="M18 58 H218 C229 58 235 51 235 43 C235 35 227 29 216 30 C210 18 195 10 177 10 C161 10 147 16 140 27 C131 20 119 16 105 17 C87 18 73 29 69 42 C57 38 42 40 32 47 C22 48 12 52 12 56 C12 57 15 58 18 58 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 4: Mid-left cloud behind portraits */}
        <svg viewBox="0 0 220 90" className="sb-team-cloud sb-cloud-4">
          <path
            d="M26 76 H192 C205 76 212 66 212 54 C212 42 201 33 187 34 C182 16 164 6 144 6 C124 6 108 17 102 33 C92 27 80 25 69 27 C50 30 37 44 35 59 C22 60 12 66 12 72 C12 75 18 76 26 76 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 5: Mid-center soft cloud gliding between arches */}
        <svg viewBox="0 0 250 96" className="sb-team-cloud sb-cloud-5">
          <path
            d="M28 82 H218 C232 82 242 71 242 58 C242 45 230 35 216 36 C210 19 192 8 171 8 C150 8 132 19 125 36 C115 30 103 28 92 30 C72 33 58 46 56 62 C40 62 28 68 20 75 C14 80 19 82 28 82 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 6: Mid-right layered cumulus behind portraits */}
        <svg viewBox="0 0 195 84" className="sb-team-cloud sb-cloud-6">
          <path
            d="M24 72 H170 C182 72 189 63 189 52 C189 41 180 33 168 34 C163 18 148 8 130 8 C113 8 98 18 92 32 C84 27 74 26 65 28 C48 31 36 44 35 57 C23 58 14 63 14 68 C14 71 18 72 24 72 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 7: Distant small sky puff upper-mid */}
        <svg viewBox="0 0 150 68" className="sb-team-cloud sb-cloud-7">
          <path
            d="M20 58 H128 C138 58 144 51 144 42 C144 33 136 27 126 28 C122 15 109 6 93 6 C78 6 65 14 60 27 C53 24 44 25 37 30 C28 36 24 44 23 50 C16 51 12 54 12 56 C12 57 15 58 20 58 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 8: Soft lower-horizon distant puff */}
        <svg viewBox="0 0 210 74" className="sb-team-cloud sb-cloud-8">
          <path
            d="M22 60 H186 C197 60 204 52 204 43 C204 34 196 27 185 28 C180 15 166 7 149 7 C134 7 120 14 114 26 C106 21 96 19 86 21 C71 24 59 34 57 45 C42 44 28 48 18 54 C12 58 15 60 22 60 Z"
            fill="#FFF7E8"
          />
        </svg>
      </div>

      <div className="sb-team-canvas">
        <header className="sb-team-head">
          <div className="kicker sb-team-eyebrow">TEAM UNUSUAL · MEET THE TEAM</div>
          <h2>
            <span className="maskword">
              <span style={{ '--i': 0 } as React.CSSProperties}>The people</span>
            </span>
            <span className="maskword">
              <span style={{ '--i': 1 } as React.CSSProperties}>
                behind the <span className="sb-team-spoon">spoon.</span>
              </span>
            </span>
          </h2>
        </header>

        <div
          className={`sb-team-grid ${activeMember && !isClosing ? 'has-selection' : ''}`}
          role="list"
          aria-label="Anggota tim UNUSUAL SobatBunda"
        >
          {MEET_THE_TEAM_MEMBERS.map((member, index) => {
            const isSelected = activeMember?.id === member.id && !isClosing;
            const isPinkFrame = member.frameBg.toLowerCase() === '#f7b8c4';
            return (
              <div
                key={member.id}
                role="listitem"
                className={`sb-team-member ${isSelected ? 'is-selected' : ''}`}
                style={
                  {
                    '--i': index,
                    '--offset-y': `${member.offsetY}px`,
                    '--frame-bg': member.frameBg,
                  } as React.CSSProperties
                }
              >
                <button
                  type="button"
                  data-interactive="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    openSpotlight(member.id);
                  }}
                  aria-expanded={isSelected}
                  aria-label={`Lihat profil dan kontribusi ${member.name}, NIM ${member.nim}, ${member.role}`}
                  className="sb-team-card-btn"
                >
                  <div
                    className={`sb-team-portrait ${isPinkFrame ? 'is-pink-frame' : 'is-blue-frame'}`}
                    style={{ backgroundColor: member.frameBg }}
                  >
                    <PortraitFrameDecor
                      variant={member.avatarVariant}
                      accent={member.frameAccent}
                      isPinkFrame={isPinkFrame}
                    />
                    {member.photoSrc ? (
                      <img
                        src={member.photoSrc}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="sb-team-cutout-img"
                        style={
                          {
                            '--photo-scale': member.photoScale,
                            '--photo-bottom': `${member.photoBottomPct}%`,
                            '--photo-shift-x': `${member.photoShiftXPct}%`,
                          } as React.CSSProperties
                        }
                      />
                    ) : (
                      <EditorialMemberPortrait variant={member.avatarVariant} />
                    )}
                  </div>
                  <div className="sb-team-meta">
                    <span className="sb-team-name">{member.name}</span>
                    <span className="sb-team-nim portfolio-tabular">NIM · {member.nim}</span>
                    <span className="sb-team-role">{member.role}</span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <footer className="sb-team-foot">
          <span className="sb-team-rule" aria-hidden="true" />
          <p className="sb-team-closing">Lima peran berbeda, satu visi untuk SobatBunda.</p>
        </footer>
      </div>

      {/* Animated Profile Spotlight */}
      {activeMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Profil kontribusi ${activeMember.name}`}
          data-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            closeSpotlight();
          }}
          className={`sb-team-spotlight-backdrop pf-no-print ${
            isClosing ? 'is-closing' : ''
          }`}
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className={`sb-team-spotlight ${isClosing ? 'is-closing' : ''}`}
          >
            {/* Left Portrait Column */}
            <div className="sb-team-spot-left">
              <div
                className="sb-team-spot-portrait"
                style={{ backgroundColor: activeMember.frameBg }}
              >
                <PortraitFrameDecor
                  variant={activeMember.avatarVariant}
                  accent={activeMember.frameAccent}
                  isPinkFrame={activeMember.frameBg.toLowerCase() === '#f7b8c4'}
                />
                {activeMember.photoSrc ? (
                  <img
                    src={activeMember.photoSrc}
                    alt={activeMember.name}
                    referrerPolicy="no-referrer"
                    className="sb-team-cutout-img"
                    style={
                      {
                        '--photo-scale': activeMember.photoScale,
                        '--photo-bottom': `${activeMember.photoBottomPct}%`,
                        '--photo-shift-x': `${activeMember.photoShiftXPct}%`,
                      } as React.CSSProperties
                    }
                  />
                ) : (
                  <EditorialMemberPortrait variant={activeMember.avatarVariant} />
                )}
              </div>
              <div key={activeMember.id} className="sb-team-spot-id sb-team-spot-swap">
                <span className="sb-team-spot-nim portfolio-tabular">
                  NIM · {activeMember.nim}
                </span>
                <h3>{activeMember.name}</h3>
                <p className="sb-team-spot-role">{activeMember.role}</p>
              </div>
            </div>

            {/* Right Contributions Column (Realized vs Planned) */}
            <div className="sb-team-spot-right">
              <header className="sb-team-spot-topbar">
                <div className="sb-team-spot-nav">
                  <button
                    type="button"
                    onClick={() => stepMember(-1)}
                    aria-label="Anggota sebelumnya"
                    className="sb-team-spot-arrow"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="sb-team-spot-counter portfolio-tabular">
                    {String(activeIndex + 1).padStart(2, '0')} /{' '}
                    {String(MEET_THE_TEAM_MEMBERS.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepMember(1)}
                    aria-label="Anggota berikutnya"
                    className="sb-team-spot-arrow"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={closeSpotlight}
                  aria-label="Tutup profil anggota"
                  className="sb-team-spot-close"
                >
                  <X className="w-4 h-4" />
                </button>
              </header>

              <div
                key={`body-${activeMember.id}`}
                className="sb-team-spot-body pf-scroll-subtle sb-team-spot-swap"
              >
                <section className="sb-team-spot-section is-realized">
                  <div className="sb-team-spot-label is-realized">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Aktivitas Sudah Terealisasi</span>
                  </div>
                  <ul>
                    {activeMember.realizedActivities.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>

                <section className="sb-team-spot-section is-planned">
                  <div className="sb-team-spot-label is-planned">
                    <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Tanggung Jawab Direncanakan</span>
                  </div>
                  <ul>
                    {activeMember.plannedResponsibilities.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <footer className="sb-team-spot-foot">
                <span>STIE Surakarta · S1 Manajemen Digital Marketing · 9 SKS Terpadu</span>
              </footer>
            </div>
          </article>
        </div>
      )}
    </>
  );
};

/**
 * SLIDE 04 — Project Objectives: "Three Subjects. One Mission." (SobatBunda Solar System)
 */
const OBJ_VIEWBOX_W = 1060;
const OBJ_VIEWBOX_H = 480;
const OBJ_CX = 530;
const OBJ_CY = 240;
const OBJ_RX = 320;
const OBJ_RY = 152;
const OBJ_ORBIT_DURATION_MS = 30000;

interface OrbitSubjectNode {
  id: 'ecommerce' | 'analytics' | 'content';
  baseAngleDeg: number;
  title: string;
  subtitle: string;
  stroke: string;
  dotClass: string;
  badgeClass: string;
  icon: 'bag' | 'chart' | 'book';
}

const OBJ_ORBIT_NODES: OrbitSubjectNode[] = [
  {
    id: 'ecommerce',
    baseAngleDeg: -90,
    title: 'E-Commerce',
    subtitle: 'Katalog & TikTok Shop',
    stroke: '#BCE4F4',
    dotClass: 'is-blue',
    badgeClass: 'is-blue',
    icon: 'bag',
  },
  {
    id: 'analytics',
    baseAngleDeg: 30,
    title: 'Google Ads & Analytics',
    subtitle: 'Pengukuran & evaluasi',
    stroke: '#FFF7E8',
    dotClass: 'is-cream',
    badgeClass: 'is-cream',
    icon: 'chart',
  },
  {
    id: 'content',
    baseAngleDeg: 150,
    title: 'Content Marketing',
    subtitle: 'Blog & SEO organik',
    stroke: '#FCC4C4',
    dotClass: 'is-pink',
    badgeClass: 'is-pink',
    icon: 'book',
  },
];

interface StarSpec {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
  duration: number;
  delay: number;
}

// Deterministic pseudo-random starfield (quiet behind headline, hub, and footer)
const CELESTIAL_STARS: StarSpec[] = (() => {
  let seed = 202604;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const colors = ['#FFF7E8', '#FFF7E8', '#BCE4F4', '#BCE4F4', '#FCC4C4'];
  const stars: StarSpec[] = [];
  let attempts = 0;
  while (stars.length < 104 && attempts < 400) {
    attempts += 1;
    const x = 2 + rand() * 96;
    const y = 3 + rand() * 94;
    // Keep title band and exact central hub visually calm
    const inTitleBand = y < 22 && x > 22 && x < 78;
    const inCenterHub = Math.hypot((x - 50) * 1.15, (y - 54)) < 16;
    if (inTitleBand || inCenterHub) continue;
    stars.push({
      id: stars.length,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      size: Number((1.1 + rand() * 1.8).toFixed(2)),
      opacity: Number((0.26 + rand() * 0.62).toFixed(2)),
      color: colors[Math.floor(rand() * colors.length)],
      duration: Number((3.8 + rand() * 4.4).toFixed(2)),
      delay: Number((-rand() * 7).toFixed(2)),
    });
  }
  return stars;
})();

const HAND_DRAWN_STARS = [
  { x: 9, y: 18, size: 16, color: '#BCE4F4', duration: 5.4, delay: -1.1 },
  { x: 15, y: 40, size: 11, color: '#FFF7E8', duration: 6.2, delay: -3.2 },
  { x: 10, y: 74, size: 15, color: '#FCC4C4', duration: 4.9, delay: -0.8 },
  { x: 24, y: 86, size: 10, color: '#BCE4F4', duration: 5.8, delay: -2.4 },
  { x: 89, y: 19, size: 15, color: '#FCC4C4', duration: 5.1, delay: -2.1 },
  { x: 84, y: 43, size: 11, color: '#BCE4F4', duration: 6.6, delay: -4.0 },
  { x: 91, y: 72, size: 16, color: '#FFF7E8', duration: 5.6, delay: -1.7 },
  { x: 76, y: 86, size: 10, color: '#FCC4C4', duration: 4.7, delay: -3.6 },
];

const OrbitSubjectIcon: React.FC<{ icon: OrbitSubjectNode['icon'] }> = ({ icon }) => {
  if (icon === 'bag') return <ShoppingBag className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />;
  if (icon === 'book') return <BookOpen className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />;
  return <LineChart className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />;
};

function computeOrbitState(angleRad: number) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const x = OBJ_CX + OBJ_RX * cos;
  const y = OBJ_CY + OBJ_RY * sin;

  const mx = (OBJ_CX + x) * 0.5 - sin * 22;
  const my = (OBJ_CY + y) * 0.5 + cos * 14;
  const pathD = `M ${OBJ_CX} ${OBJ_CY} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;

  const labelShiftX = cos * 62;
  const labelShiftY = sin * 40;

  const depth = (sin + 1) * 0.5;
  const scale = 0.92 + depth * 0.12;
  const opacity = 0.82 + depth * 0.18;
  const zIndex = sin >= 0 ? 6 : 2;

  return {
    x,
    y,
    xPct: (x / OBJ_VIEWBOX_W) * 100,
    yPct: (y / OBJ_VIEWBOX_H) * 100,
    pathD,
    labelShiftX,
    labelShiftY,
    scale,
    opacity,
    zIndex,
    sin,
  };
}

export const Slide03Objectives: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useSyncedState<string | null>('selectedObjectiveId', null);
  const [manualPaused, setManualPaused] = useSyncedState<boolean>('manualPaused', false);

  const isPaused = manualPaused || hoveredId !== null || selectedId !== null;
  const emphasizedId = selectedId ?? hoveredId;

  const isPausedRef = useRef<boolean>(false);
  const emphasizedIdRef = useRef<string | null>(null);
  const angleOffsetRef = useRef<number>(0);

  const lineRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const glowRefs = useRef<(SVGCircleElement | null)[]>([]);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const applyOrbitFrame = useCallback((offsetRad: number) => {
    const activeEmphasis = emphasizedIdRef.current;

    OBJ_ORBIT_NODES.forEach((node, idx) => {
      const rad = (node.baseAngleDeg * Math.PI) / 180 + offsetRad;
      const s = computeOrbitState(rad);
      const isEmphasized = activeEmphasis === node.id;
      const isDimmed = activeEmphasis !== null && !isEmphasized;

      const lineEl = lineRefs.current[idx];
      if (lineEl) {
        lineEl.setAttribute('d', s.pathD);
        const baseOpacity = 0.44 + ((s.sin + 1) * 0.5) * 0.42;
        lineEl.setAttribute(
          'stroke-opacity',
          String((isEmphasized ? 1 : isDimmed ? 0.2 : baseOpacity).toFixed(2))
        );
        lineEl.setAttribute('stroke-width', isEmphasized ? '3.4' : '2.2');
      }

      const dotEl = dotRefs.current[idx];
      if (dotEl) {
        dotEl.setAttribute('cx', s.x.toFixed(1));
        dotEl.setAttribute('cy', s.y.toFixed(1));
        const baseR = 5.6 + ((s.sin + 1) * 0.5) * 1.6;
        dotEl.setAttribute('r', (isEmphasized ? baseR + 2.4 : baseR).toFixed(2));
        dotEl.setAttribute('opacity', isDimmed ? '0.42' : '1');
      }

      const glowEl = glowRefs.current[idx];
      if (glowEl) {
        glowEl.setAttribute('cx', s.x.toFixed(1));
        glowEl.setAttribute('cy', s.y.toFixed(1));
        const baseGlowR = 12 + ((s.sin + 1) * 0.5) * 4;
        glowEl.setAttribute('r', (isEmphasized ? baseGlowR + 8 : baseGlowR).toFixed(2));
        glowEl.setAttribute(
          'opacity',
          (isEmphasized ? 0.48 : isDimmed ? 0.06 : 0.14 + ((s.sin + 1) * 0.5) * 0.16).toFixed(2)
        );
      }

      const nodeEl = nodeRefs.current[idx];
      if (nodeEl) {
        nodeEl.style.left = `${s.xPct.toFixed(3)}%`;
        nodeEl.style.top = `${s.yPct.toFixed(3)}%`;
        const effScale = isEmphasized ? Math.max(1.06, s.scale * 1.07) : s.scale;
        const effOpacity = isEmphasized ? 1 : isDimmed ? 0.44 : s.opacity;
        nodeEl.style.transform = `translate(calc(-50% + ${s.labelShiftX.toFixed(1)}px), calc(-50% + ${s.labelShiftY.toFixed(1)}px)) scale(${effScale.toFixed(3)})`;
        nodeEl.style.opacity = effOpacity.toFixed(3);
        nodeEl.style.zIndex = String(isEmphasized ? 8 : s.zIndex);
      }
    });
  }, []);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    emphasizedIdRef.current = emphasizedId;
    applyOrbitFrame(angleOffsetRef.current);
  }, [emphasizedId, applyOrbitFrame]);

  useEffect(() => {
    if (!isActive) {
      setHoveredId(null);
      setSelectedId(null);
      setManualPaused(false);
    }
  }, [isActive]);

  useEffect(() => {
    applyOrbitFrame(angleOffsetRef.current);

    if (!isActive) return;

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (mq?.matches) {
      angleOffsetRef.current = 0;
      applyOrbitFrame(0);
      return;
    }

    let rafId: number | null = null;
    let lastTime: number | null = null;

    const tick = (now: number) => {
      if (lastTime === null) lastTime = now;
      const delta = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      if (!isPausedRef.current) {
        angleOffsetRef.current =
          (angleOffsetRef.current + (delta / OBJ_ORBIT_DURATION_MS) * Math.PI * 2) %
          (Math.PI * 2);
        applyOrbitFrame(angleOffsetRef.current);
      }

      rafId = requestAnimationFrame(tick);
    };

    const handleMotionPref = (e: MediaQueryListEvent) => {
      if (e.matches) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        angleOffsetRef.current = 0;
        applyOrbitFrame(0);
      }
    };

    mq?.addEventListener('change', handleMotionPref);
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      mq?.removeEventListener('change', handleMotionPref);
    };
  }, [isActive, applyOrbitFrame]);

  const handleTogglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedId) {
      setSelectedId(null);
      setHoveredId(null);
      setManualPaused(false);
    } else {
      setManualPaused((prev) => !prev);
    }
  };

  return (
    <>
      {/* Subtle Celestial Illustrated Starfield Atmosphere */}
      <div className="sb-obj-sky" aria-hidden="true">
        <div className="sb-obj-nebula sb-obj-nebula-1" />
        <div className="sb-obj-nebula sb-obj-nebula-2" />
        {CELESTIAL_STARS.map((star) => (
          <span
            key={star.id}
            className="sb-obj-star"
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: star.color,
                '--star-base-op': star.opacity,
                '--star-dur': `${star.duration}s`,
                '--star-delay': `${star.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
        {HAND_DRAWN_STARS.map((star, idx) => (
          <svg
            key={`spark-${idx}`}
            viewBox="0 0 28 28"
            className="sb-obj-spark"
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                '--star-dur': `${star.duration}s`,
                '--star-delay': `${star.delay}s`,
              } as React.CSSProperties
            }
          >
            <path
              d="M14 2 C14.8 9.2, 18.8 13.2, 26 14 C18.8 14.8, 14.8 18.8, 14 26 C13.2 18.8, 9.2 14.8, 2 14 C9.2 13.2, 13.2 9.2, 14 2 Z"
              fill={star.color}
            />
          </svg>
        ))}
      </div>

      <div className="sb-obj-canvas">
        <header className="sb-obj-head">
          <h2 className="sb-obj-title">
            Three Subjects.{' '}
            <span className="sb-obj-accent">One Mission.</span>
          </h2>
          <p className="sb-obj-sub">
            Ekosistem e-commerce produk MPASI Momacy · 9 SKS STIE Surakarta
          </p>
        </header>

        <div
          className={`sb-obj-diagram ${isPaused ? 'is-orbit-paused' : ''}`}
          role="region"
          aria-label="Diagram orbit tata surya ekosistem SobatBunda menghubungkan E-Commerce, Content Marketing, dan Google Ads & Analytics"
          onMouseLeave={() => setHoveredId(null)}
        >
          <div className="sb-obj-stage">
            <svg
              className="sb-obj-svg"
              viewBox={`0 0 ${OBJ_VIEWBOX_W} ${OBJ_VIEWBOX_H}`}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <ellipse
                cx={OBJ_CX}
                cy={OBJ_CY}
                rx={OBJ_RX}
                ry={OBJ_RY}
                fill="none"
                stroke="#BCE4F4"
                strokeOpacity="0.24"
                strokeWidth="1.5"
                strokeDasharray="6 9"
                className="sb-obj-orbit-track"
              />
              <ellipse
                cx={OBJ_CX}
                cy={OBJ_CY}
                rx="184"
                ry="88"
                fill="none"
                stroke="#FCC4C4"
                strokeOpacity="0.2"
                strokeWidth="1.2"
              />

              {OBJ_ORBIT_NODES.map((node, idx) => {
                const init = computeOrbitState((node.baseAngleDeg * Math.PI) / 180);
                return (
                  <path
                    key={`line-${node.id}`}
                    ref={(el) => {
                      lineRefs.current[idx] = el;
                    }}
                    d={init.pathD}
                    fill="none"
                    stroke={node.stroke}
                    strokeOpacity="0.72"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    className="sb-obj-orbit-line"
                  />
                );
              })}

              {OBJ_ORBIT_NODES.map((node, idx) => {
                const init = computeOrbitState((node.baseAngleDeg * Math.PI) / 180);
                return (
                  <g key={`dot-${node.id}`}>
                    <circle
                      ref={(el) => {
                        glowRefs.current[idx] = el;
                      }}
                      cx={init.x.toFixed(1)}
                      cy={init.y.toFixed(1)}
                      r="14"
                      fill={node.stroke}
                      opacity="0.2"
                    />
                    <circle
                      ref={(el) => {
                        dotRefs.current[idx] = el;
                      }}
                      cx={init.x.toFixed(1)}
                      cy={init.y.toFixed(1)}
                      r="6"
                      fill={node.stroke}
                      stroke="#052C65"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Stationary Central Sun Hub (SobatBunda Storefront) */}
            <div className="sb-obj-hub" aria-label="SobatBunda Storefront — pusat ekosistem">
              <span className="sb-obj-hub-corona" aria-hidden="true" />
              <img
                src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))"
                alt=""
                className="sb-obj-hub-logo"
              />
              <strong>SobatBunda</strong>
              <span>Storefront</span>
            </div>

            {/* Three Interactive Orbiting Subject Nodes */}
            {OBJ_ORBIT_NODES.map((node, idx) => {
              const init = computeOrbitState((node.baseAngleDeg * Math.PI) / 180);
              const isSelected = selectedId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  data-interactive="true"
                  ref={(el) => {
                    nodeRefs.current[idx] = el;
                  }}
                  className={`sb-obj-node is-orbit-node is-${node.id} ${
                    emphasizedId === node.id ? 'is-emphasized' : ''
                  }`}
                  style={{
                    left: `${init.xPct.toFixed(3)}%`,
                    top: `${init.yPct.toFixed(3)}%`,
                    transform: `translate(calc(-50% + ${init.labelShiftX.toFixed(1)}px), calc(-50% + ${init.labelShiftY.toFixed(1)}px)) scale(${init.scale.toFixed(3)})`,
                    opacity: init.opacity,
                    zIndex: init.zIndex,
                  }}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onFocus={() => setHoveredId(node.id)}
                  onBlur={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId((prev) => (prev === node.id ? null : node.id));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                    }
                  }}
                >
                  <span className={`sb-obj-node-badge ${node.badgeClass}`} aria-hidden="true">
                    <OrbitSubjectIcon icon={node.icon} />
                  </span>
                  <h3>{node.title}</h3>
                  <p>{node.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="sb-obj-footer">
          <p className="sb-obj-footnote">
            Tim UNUSUAL · Memasarkan produk MPASI Momacy
          </p>
          <button
            type="button"
            data-interactive="true"
            onClick={handleTogglePause}
            aria-pressed={manualPaused || selectedId !== null}
            className="sb-obj-orbit-toggle pf-no-print"
          >
            {manualPaused || selectedId !== null ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lanjutkan orbit</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Jeda orbit</span>
              </>
            )}
          </button>
        </footer>
      </div>
    </>
  );
};
