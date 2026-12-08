import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import {
  ACADEMIC_METADATA,
  AGENCY_ROLES,
  KEYNOTE_ASSETS,
  MEET_THE_TEAM_MEMBERS,
  type TeamMemberProfile,
  getVerifiedArticlePortfolio,
} from '../portfolioData';
import { EvidenceStatusText, KeynoteModal, type SlideRenderProps } from './EditorialShared';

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
        <div className="kicker">An integrated digital marketing project</div>
        <h1>
          <span className="maskword">
            <span style={{ '--i': 0 } as React.CSSProperties}>From a little</span>
          </span>
          <span className="maskword">
            <span style={{ '--i': 1 } as React.CSSProperties}>spoon to a</span>
          </span>
          <span className="maskword">
            <span style={{ '--i': 2 } as React.CSSProperties}>
              <span className="accent">bigger story.</span>
            </span>
          </span>
        </h1>
        <p>Merangkai bisnis, cerita, dan teknologi dalam satu pengalaman.</p>
      </div>

      <div className="stamp">
        <small>SEMESTER 5</small>
        <b>9</b>
        <small>SKS TERPADU</small>
      </div>
      <div className="academic">STIE SURAKARTA · 2026/2027</div>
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
          {/* Hair Back */}
          <path
            d="M66 124 C62 66, 94 46, 120 46 C146 46, 178 66, 174 124 L182 214 L58 214 Z"
            fill="#052C65"
          />
          {/* Top / Pink Salmon & Burgundy */}
          <path
            d="M32 310 C38 232, 72 204, 120 204 C168 204, 202 232, 208 310 Z"
            fill="#FCC4C4"
          />
          <path d="M88 204 C104 234, 136 234, 152 204 L152 310 L88 310 Z" fill="#6B1F2B" opacity="0.16" />
          {/* Neck */}
          <rect x="104" y="168" width="32" height="42" rx="14" fill="#EBBF9E" />
          {/* Head */}
          <rect x="81" y="76" width="78" height="100" rx="39" fill="#F2C7A7" />
          {/* Bangs & Headband */}
          <path
            d="M78 108 C86 72, 154 72, 162 108 C144 92, 126 90, 120 90 C106 90, 90 96, 78 108 Z"
            fill="#052C65"
          />
          <path
            d="M76 92 Q120 68 164 92"
            fill="none"
            stroke="#6B1F2B"
            strokeWidth="7"
            strokeLinecap="round"
          />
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
 * SLIDE 02 — Meet the Team (Baby Blue Editorial Portrait Showcase)
 */
export const Slide02MeetTeam: React.FC<SlideRenderProps> = () => {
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
        <div className="kicker sb-team-eyebrow">MEET THE TEAM</div>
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

      <div className="sb-team-grid" role="list" aria-label="Anggota tim SobatBunda">
        {MEET_THE_TEAM_MEMBERS.map((member, index) => (
          <figure
            key={member.id}
            role="listitem"
            className="sb-team-member"
            style={
              {
                '--i': index,
                '--offset-y': `${member.offsetY}px`,
              } as React.CSSProperties
            }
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
            <figcaption
              className={`sb-team-name ${member.isPlaceholder ? 'is-placeholder' : ''}`}
            >
              {member.name}
            </figcaption>
          </figure>
        ))}
      </div>

      <footer className="sb-team-foot">
        <span className="sb-team-rule" aria-hidden="true" />
        <p className="sb-team-closing">Different minds. One shared vision.</p>
      </footer>
    </div>
    </>
  );
};

/**
 * SLIDE 03 — Executive Summary (V2-Lite .s2 Signature Composition)
 */
export const Slide02ExecSummary: React.FC<SlideRenderProps> = ({ liveArticles }) => {
  const [detailOpen, setDetailOpen] = useState(false);
  const articleCount = getVerifiedArticlePortfolio(liveArticles).length;

  return (
    <>
      <div className="orbit" aria-hidden="true" />
      <div className="section-head">
        <div className="kicker">01 / The big idea</div>
        <h2>
          Three disciplines.
          <br />
          <em>One brand.</em>
        </h2>
        <div className="flex flex-wrap items-center gap-4 mt-3">
          <span className="subline">Satu ekosistem pemasaran digital.</span>
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="sb-quiet-action"
          >
            <span>Rincian 9 SKS &amp; Dosen ↗</span>
          </button>
        </div>
      </div>

      <div className="disciplines">
        <article
          className="discipline"
          style={
            {
              '--i': 0,
              '--tx': '-50px',
              '--r': '-4deg',
            } as React.CSSProperties
          }
        >
          <div className="n">01</div>
          <h3>E-Commerce</h3>
          <p>Build the store.</p>
        </article>
        <article
          className="discipline"
          style={
            {
              '--i': 1,
              '--tx': '0px',
              '--r': '0deg',
            } as React.CSSProperties
          }
        >
          <div className="n">02</div>
          <h3>
            Content
            <br />
            Marketing
          </h3>
          <p>Earn the trust.</p>
        </article>
        <article
          className="discipline"
          style={
            {
              '--i': 2,
              '--tx': '50px',
              '--r': '4deg',
            } as React.CSSProperties
          }
        >
          <div className="n">03</div>
          <h3>
            Ads &amp;
            <br />
            Analytics
          </h3>
          <p>Measure the growth.</p>
        </article>
      </div>

      <KeynoteModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        kicker="STIE Surakarta · 9 SKS Terpadu"
        title="Integrasi 3 Mata Kuliah & Dosen Pengampu"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#6B1F2B]/15 pb-3 text-xs">
            <EvidenceStatusText tier="verified" />
            <span className="font-semibold text-[#052C65] portfolio-tabular">
              24 SKU Kering · {articleCount} Artikel Aktif · 6 Bundling Hemat 15%
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ACADEMIC_METADATA.courses.map((course, i) => (
              <div key={course.name} className="border-t-2 border-[#6B1F2B] pt-3 space-y-1.5">
                <span className="portfolio-display text-2xl font-bold text-[#052C65]">
                  0{i + 1}
                </span>
                <h4 className="portfolio-display text-lg font-bold text-[#6B1F2B]">
                  {course.name} ({course.sks} SKS)
                </h4>
                <p className="text-xs font-bold text-[#052C65]">{course.lecturer}</p>
                <p className="text-xs text-[#2B1B1B]/80 leading-relaxed">{course.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </KeynoteModal>
    </>
  );
};

/**
 * SLIDE 03 — Agency Team Structure (Asymmetric Typographic Directory)
 */
export const Slide03TeamGovernance: React.FC<SlideRenderProps> = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const activeRole = AGENCY_ROLES[selectedIdx] || AGENCY_ROLES[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">01B / Agency governance</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Five roles. Shared ownership.</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Struktur lima peran inti agensi mahasiswa lintas mata kuliah beserta ritme kontrol mingguan.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EvidenceStatusText tier="pending" />
          <button
            type="button"
            onClick={() => setMatrixOpen(true)}
            className="sb-quiet-action"
          >
            Matriks 5 Peran ↗
          </button>
        </div>
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left Oversized Index Directory */}
        <div className="lg:col-span-6 divide-y divide-[#6B1F2B]/15 border-t border-b border-[#6B1F2B]/15">
          {AGENCY_ROLES.map((slot, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={slot.no}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-full text-left py-2.5 px-3 flex items-baseline gap-4 transition-colors ${
                  active
                    ? 'bg-[#6B1F2B] text-[#FFF7E8]'
                    : 'hover:bg-[#FCC4C4]/35 text-[#6B1F2B]'
                }`}
              >
                <span
                  className={`portfolio-display text-2xl sm:text-3xl font-bold portfolio-tabular shrink-0 ${
                    active ? 'text-[#FCC4C4]' : 'text-[#052C65]'
                  }`}
                >
                  {slot.no}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="portfolio-display text-base sm:text-xl font-bold truncate">
                    {slot.role}
                  </p>
                  <p className={`text-[11px] truncate ${active ? 'text-white/80' : 'text-[#2B1B1B]/65'}`}>
                    {slot.primaryCourses} · {slot.memberNamePlaceholder}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Spotlight Dossier */}
        <div className="lg:col-span-6 border-t-2 border-[#052C65] pt-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="portfolio-display text-6xl sm:text-7xl font-bold text-[#052C65] leading-none">
                {activeRole.no}
              </span>
              <span className="kicker text-[#6B1F2B]">{activeRole.primaryCourses}</span>
            </div>

            <h3 className="portfolio-display text-3xl sm:text-4xl font-bold text-[#6B1F2B] mt-3">
              {activeRole.role}
            </h3>
            <p className="text-xs font-bold text-[#052C65] mt-1">
              {activeRole.memberNamePlaceholder} · {activeRole.nimPlaceholder}
            </p>
          </div>

          <ul className="space-y-2.5 border-t border-[#6B1F2B]/15 pt-4 text-sm text-[#2B1B1B]/88">
            {activeRole.deliverables.map((d) => (
              <li key={d} className="flex items-start gap-2.5">
                <ArrowRight className="w-4 h-4 text-[#6B1F2B] mt-1 shrink-0" />
                <span>{d}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-[#052C65]/20 pt-3 text-xs text-[#052C65] font-semibold">
            Ritme Operasional: <span className="text-[#2B1B1B]">{activeRole.weeklyRhythm}</span>
          </div>
        </div>
      </div>

      <KeynoteModal
        open={matrixOpen}
        onClose={() => setMatrixOpen(false)}
        kicker="Tata Kelola Tim Agensi"
        title="Matriks Lengkap 5 Peran Mahasiswa (Slot Resmi Terbuka)"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#6B1F2B]/25 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
                <th className="py-2.5 px-3">No</th>
                <th className="py-2.5 px-3">Peran &amp; Slot Mahasiswa</th>
                <th className="py-2.5 px-3">Keluaran Terukur</th>
                <th className="py-2.5 px-3">Ritme Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6B1F2B]/12">
              {AGENCY_ROLES.map((r) => (
                <tr key={r.no} className="align-top">
                  <td className="py-3 px-3 font-bold portfolio-tabular text-[#052C65]">{r.no}</td>
                  <td className="py-3 px-3">
                    <p className="font-bold text-[#052C65]">{r.role}</p>
                    <p className="text-[11px] text-[#6B1F2B]">
                      {r.memberNamePlaceholder} · {r.nimPlaceholder}
                    </p>
                    <p className="text-[11px] text-[#2B1B1B]/65">{r.primaryCourses}</p>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#2B1B1B]/85">
                    <ul className="space-y-1">
                      {r.deliverables.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#2B1B1B]/75">{r.weeklyRhythm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </KeynoteModal>
    </div>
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
