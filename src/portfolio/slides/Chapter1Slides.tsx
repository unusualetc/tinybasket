import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from 'lucide-react';
import {
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
  type TeamMemberProfile,
} from '../portfolioData';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 01 — Opening (V2-Lite .s1 Signature Composition)
 */
export const Slide01Cover: React.FC<SlideRenderProps> = () => {
  return (
    <>
      <div className="hero-photo">
        <img
          className="photo"
          src={KEYNOTE_ASSETS.heroBundaBayi}
          alt="Ibu menyuapi MPASI bayi dengan hangat"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="intro">
        <div className="cover-identity" aria-label="Tim UNUSUAL dan proyek SobatBunda">
          <span className="team-tag">UNUSUAL</span>
          <span className="brand-sep" aria-hidden="true">·</span>
          <span className="brand-name">SobatBunda</span>
        </div>
        <div className="kicker">An Integrated Digital Marketing Project</div>
        <h1>
          <span className="maskword">
            <span style={{ '--i': 0 } as React.CSSProperties}>A Little Spoon,</span>
          </span>
          <span className="maskword">
            <span style={{ '--i': 1 } as React.CSSProperties}>A Shared</span>
          </span>
          <span className="maskword">
            <span style={{ '--i': 2 } as React.CSSProperties}>
              <span className="accent">Family Story</span>
            </span>
          </span>
        </h1>
        <p>Merangkai strategi digital marketing, cerita keluarga, dan teknologi dalam satu ekosistem.</p>
      </div>

      <div className="stamp">
        <small>SEMESTER 5</small>
        <b>9</b>
        <small>SKS TERPADU</small>
      </div>
      <div className="academic">STIE Surakarta · 2026/2027</div>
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

/**
 * SLIDE 02 — Meet the Team (Baby Blue Editorial Portrait Showcase + Profile Spotlight)
 */
export const Slide02MeetTeam: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
      {/* Subtle Warm Cream Drifting Clouds (Primary Upper-Right Sky Space) */}
      <div className="sb-team-clouds" aria-hidden="true">
        {/* Cloud 1: Foreground wide cumulus (upper-right) */}
        <svg viewBox="0 0 260 110" className="sb-team-cloud sb-cloud-1">
          <path
            d="M32 94 H222 C240 94 250 82 250 68 C250 53 237 42 221 43 C215 21 193 6 168 6 C144 6 123 19 115 39 C108 35 99 33 90 33 C69 33 52 48 49 67 C34 68 22 76 22 86 C22 91 26 94 32 94 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 2: Midground sculpted puff (far upper-right edge) */}
        <svg viewBox="0 0 210 92" className="sb-team-cloud sb-cloud-2">
          <path
            d="M24 78 H182 C196 78 204 68 204 56 C204 44 194 35 181 36 C176 17 158 5 137 5 C119 5 103 15 96 31 C88 26 78 24 68 25 C50 27 37 41 35 58 C23 59 14 65 14 72 C14 76 18 78 24 78 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 3: Distant elongated wisp (upper center-right horizon) */}
        <svg viewBox="0 0 240 72" className="sb-team-cloud sb-cloud-3">
          <path
            d="M18 58 H218 C229 58 235 51 235 43 C235 35 227 29 216 30 C210 18 195 10 177 10 C161 10 147 16 140 27 C131 20 119 16 105 17 C87 18 73 29 69 42 C57 38 42 40 32 47 C22 48 12 52 12 56 C12 57 15 58 18 58 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 4: Mid-far soft twin-puff (upper-right mid-altitude) */}
        <svg viewBox="0 0 180 86" className="sb-team-cloud sb-cloud-4">
          <path
            d="M24 74 H154 C166 74 174 65 174 54 C174 44 165 36 153 36 C149 20 134 9 116 9 C99 9 85 18 79 32 C72 28 63 27 55 29 C40 32 30 44 29 58 C20 59 14 64 14 69 C14 72 18 74 24 74 Z"
            fill="#FFF7E8"
          />
        </svg>

        {/* Cloud 5: Far delicate accent puff (gentle upper-center depth balance) */}
        <svg viewBox="0 0 150 68" className="sb-team-cloud sb-cloud-5">
          <path
            d="M20 58 H128 C138 58 144 51 144 42 C144 33 136 27 126 28 C122 15 109 6 93 6 C78 6 65 14 60 27 C53 24 44 25 37 30 C28 36 24 44 23 50 C16 51 12 54 12 56 C12 57 15 58 20 58 Z"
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

        <div className="sb-team-grid" role="list" aria-label="Anggota tim UNUSUAL SobatBunda">
          {MEET_THE_TEAM_MEMBERS.map((member, index) => {
            const isSelected = activeMember?.id === member.id && !isClosing;
            return (
              <div
                key={member.id}
                role="listitem"
                className={`sb-team-member ${isSelected ? 'is-selected' : ''}`}
                style={
                  {
                    '--i': index,
                    '--offset-y': `${member.offsetY}px`,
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
                  <div className="sb-team-portrait">
                    {member.photoSrc ? (
                      <img
                        src={member.photoSrc}
                        alt={member.name}
                        referrerPolicy="no-referrer"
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
          <span className="sb-team-hint" aria-hidden="true">
            Klik anggota untuk melihat kontribusi ↗
          </span>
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
              <div className="sb-team-spot-portrait">
                {activeMember.photoSrc ? (
                  <img
                    src={activeMember.photoSrc}
                    alt={activeMember.name}
                    referrerPolicy="no-referrer"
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
 * SLIDE 04 — Brand Audit: Momacy Supplier & Legal Compliance (Midnight Navy)
 */
export const Slide04BrandAudit: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#BCE4F4]/25 pb-4">
        <div>
          <div className="kicker text-[#BCE4F4]">01C / Brand &amp; legal audit</div>
          <h2 className="sb-stage-title text-[#FFF7E8]">Drop frozen. Ship dry.</h2>
          <p className="sb-stage-sub text-[#BCE4F4]">
            Wawancara mitra Momacy (Mas Angga) mengunci model dropship direct-fulfillment khusus 24 SKU kering suhu ruang.
          </p>
        </div>
        <EvidenceStatusText tier="verified" dark />
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left: Bold Contrast Statement */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-4">
            <div className="border-l-2 border-[#FCC4C4]/45 pl-5 py-1">
              <span className="kicker text-[#FCC4C4]">Dieliminasi · Risiko Rantai Dingin</span>
              <p className="portfolio-display text-3xl sm:text-5xl font-bold text-[#FFF7E8]/45 line-through mt-1">
                Kategori Frozen
              </p>
              <p className="text-xs sm:text-sm text-[#BCE4F4]/78 mt-1.5">
                Ditolak kebijakan pengiriman etalase TikTok Shop karena berisiko rusak selama ekspedisi reguler.
              </p>
            </div>

            <div className="border-l-2 border-[#BCE4F4] pl-5 py-1">
              <span className="kicker text-[#BCE4F4]">Fokus Resmi Ekosistem</span>
              <p className="portfolio-display text-4xl sm:text-6xl font-bold text-[#BCE4F4] mt-1">
                24 SKU Kering
              </p>
              <p className="text-xs sm:text-sm text-[#FFF7E8]/88 mt-1.5 leading-relaxed">
                10 varian Kremesan (20 SKU) + 2 varian Abon (4 SKU) stabil suhu ruang ke seluruh Indonesia.
              </p>
            </div>
          </div>
        </div>

        {/* Right: 3 Open Compliance Rows */}
        <div className="lg:col-span-6 divide-y divide-[#BCE4F4]/20 border-t border-b border-[#BCE4F4]/25">
          <div className="py-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="portfolio-display text-xl font-bold text-[#BCE4F4]">
                01 · Anti-Dumping MAP Supplier
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#BCE4F4]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#FFF7E8]/82 leading-relaxed">
              Harga eceran web &amp; TikTok Shop dijaga <strong>&ge; harga resmi Momacy</strong>.
              Insentif harga hanya diberikan via Paket Bundling 3 varian (hemat 14–15%).
            </p>
          </div>

          <div className="py-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="portfolio-display text-xl font-bold text-[#FCC4C4]">
                02 · Legalitas P-IRT &amp; Halal Momacy
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FCC4C4]">
                <Clock className="w-3.5 h-3.5" /> Menunggu Lampiran
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#FFF7E8]/82 leading-relaxed">
              Brief mitra mencatat kepemilikan izin UMKM. Nomor registrasi dan foto sertifikat fisik tidak
              ditulis sebelum bukti visual asli diunggah tim.
            </p>
          </div>

          <div className="py-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="portfolio-display text-xl font-bold text-[#FCC4C4]">
                03 · Skrining Merek PDKI Kelas 29 &amp; 30
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FCC4C4]">
                <Clock className="w-3.5 h-3.5" /> Belum Terdaftar
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#FFF7E8]/82 leading-relaxed">
              Merek SobatBunda masih pada tahap penelusuran awal dan belum berstatus sertifikat merek terdaftar DJKI.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenLightbox({
                  title: 'Checklist Kelengkapan Bukti Kepatuhan Sidang',
                  subtitle: 'Dokumen yang Wajib Dilampirkan Sebelum Uji Publik',
                  tier: 'pending',
                  bodyParagraphs: [
                    '1. Tangkapan layar pencarian "SobatBunda" di portal resmi pdki-indonesia.dgip.go.id untuk Kelas 29 dan Kelas 30.',
                    '2. Foto belakang kemasan asli Momacy yang memperlihatkan nomor izin edar P-IRT dan logo Halal.',
                    '3. Daftar harga resmi dari Mas Angga (Momacy) sebagai acuan batas bawah Anti-Dumping MAP.',
                  ],
                })
              }
              className="sb-quiet-action text-[#BCE4F4]"
            >
              Checklist Kelengkapan Lampiran ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
