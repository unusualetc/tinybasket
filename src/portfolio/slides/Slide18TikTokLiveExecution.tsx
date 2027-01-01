import React, { useRef } from 'react';
import { Heart, Lightbulb, Maximize2, RefreshCw, ShoppingBag, Target } from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import {
  ACADEMIC_UTS_REQUIREMENT_MINUTES,
  formatDurationMinutes,
  formatMetricShort,
} from '../liveChronicleEngine';
import { useLiveChronicle } from '../useLiveChronicle';
import {
  LiveEvidenceProbeImg,
  LivePerformancePassport,
} from './LivePerformancePassport';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './liveChronicle.css';

interface LiveCommentItem {
  user: string;
  text: string;
  tone: 'cream' | 'pink' | 'blue';
}

const LIVE_AUDIENCE_COMMENTS: LiveCommentItem[] = [
  { user: '@bunda.nadia', text: 'Ini aman buat bayi 6 bulan ya kak?', tone: 'cream' },
  { user: '@mamiraka', text: 'Kalau anak GTM cocok varian mana?', tone: 'pink' },
  { user: '@dina_mpasi', text: 'Beda abon sama kremesan apa sih?', tone: 'blue' },
  { user: '@ibu.hana', text: 'Teksturnya gampang lumer gak?', tone: 'cream' },
  { user: '@ayra.mom', text: 'Ada MSG atau pengawetnya gak?', tone: 'pink' },
  { user: '@kia_little', text: 'Buat booster BB enaknya pilih mana?', tone: 'blue' },
  { user: '@bundakei', text: 'Anak susah makan, mulai dari varian apa?', tone: 'cream' },
  { user: '@mamanathan', text: 'Bisa dicampur bubur hangat?', tone: 'blue' },
  { user: '@tania.r', text: 'Ini amis nggak kak jujur aja?', tone: 'pink' },
  { user: '@lala_mpasi', text: 'Baru mulai MPASI cocok abon dulu?', tone: 'cream' },
  { user: '@fitri_home', text: 'Awet berapa lama setelah dibuka?', tone: 'cream' },
  { user: '@mommyleo', text: 'Kalau alergi ikan gimana?', tone: 'pink' },
];

// Soft pink & cream hearts rising inside phone right column
const FLOATING_HEARTS = [
  { id: 'h1', color: '#FCC4C4', delay: '0s', duration: '4.1s', x: '4px' },
  { id: 'h2', color: '#FFF7E8', delay: '1.1s', duration: '4.6s', x: '-6px' },
  { id: 'h3', color: '#F59A9A', delay: '2.2s', duration: '4.3s', x: '6px' },
  { id: 'h4', color: '#FCC4C4', delay: '3.2s', duration: '4.9s', x: '-4px' },
];

// Ambient floating soft pink & cream hearts orbiting beside the phone on the navy side
const EXTERIOR_HEARTS = [
  { id: 'eh1', color: '#F58C96', size: 22, left: '16px', bottom: '46%', delay: '0s', dur: '7.4s', drift: '6px' },
  { id: 'eh2', color: '#FFF2DC', size: 17, left: '28px', bottom: '32%', delay: '-2.1s', dur: '6.8s', drift: '-5px' },
  { id: 'eh3', color: '#FCC4C4', size: 13, left: '42px', bottom: '58%', delay: '-3.8s', dur: '8.2s', drift: '5px' },
  { id: 'eh4', color: '#FFF7E8', size: 19, left: '22px', bottom: '66%', delay: '-1.3s', dur: '7.6s', drift: '-6px' },
  { id: 'eh5', color: '#F49EA7', size: 12, left: '8px', bottom: '24%', delay: '-4.4s', dur: '6.6s', drift: '7px' },
  { id: 'eh6', color: '#FCC4C4', size: 15, left: '-12px', bottom: '40%', delay: '-2.9s', dur: '7.9s', drift: '-5px' },
];

const ConversationBubblesIcon: React.FC = () => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M5.5 11.2C5.5 7.9 8.9 5.5 13.2 5.5C17.5 5.5 21 7.9 21 11.2C21 14.5 17.5 17 13.2 17C11.9 17 10.6 16.7 9.6 16.3L5.8 18L6.8 14.6C5.9 13.6 5.5 12.5 5.5 11.2Z"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <circle cx="10.2" cy="11.2" r="1.15" fill="currentColor" />
    <circle cx="13.4" cy="11.2" r="1.15" fill="currentColor" />
    <circle cx="16.6" cy="11.2" r="1.15" fill="currentColor" />
    <path
      d="M19.8 13.5C23.5 13.7 26.5 16 26.5 19.1C26.5 20.4 26 21.6 25.1 22.6L26 25.8L22.3 24.1C21.3 24.5 20.1 24.7 18.8 24.7C14.8 24.7 11.8 22.6 11.5 19.8"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LIVE_STORY_ROWS = [
  {
    code: '01 — KONSEP LIVE',
    title: 'Demo & Edukasi MPASI',
    description: 'Demonstrasi tekstur dan cara penyajian produk.',
    tone: 'blue',
    icon: 'bulb',
  },
  {
    code: '02 — TOPIK PERTANYAAN',
    title: 'Apa yang Ditanyakan Bunda?',
    description: 'Usia, komposisi, tekstur, dan pilihan varian.',
    tone: 'pink',
    icon: 'chat',
  },
  {
    code: '03 — TANTANGAN LIVE',
    title: 'Menjaga Interaksi',
    description: 'Menghindari jeda dan menjawab secara spontan.',
    tone: 'cream',
    icon: 'target',
  },
] as const;

export const Slide18TikTokLiveExecution: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [passportOpen, setPassportOpen] = useSyncedState<boolean>('passportOpen', false);
  const passportTriggerRef = useRef<HTMLButtonElement | null>(null);

  const { status, derived, isStale, errorMessage, refresh } = useLiveChronicle();
  const uts = derived.utsSession;

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const utsDuration = uts?.session.durationMinutes ?? null;
  const utsTargetMet =
    typeof utsDuration === 'number' && utsDuration >= ACADEMIC_UTS_REQUIREMENT_MINUTES;

  const buildUtsMetric = (
    label: string,
    key: 'views' | 'likes' | 'comments' | 'avgWatchSeconds' | 'peakConcurrentViewers' | 'productClicks'
  ) => {
    const m = uts?.session.metrics?.[key];
    return {
      label,
      value: m ? formatMetricShort(key, m.value, m.precision) : '—',
      pending: !m || m.value === null || m.conflict,
    };
  };

  const utsMetricItems = [
    buildUtsMetric('Views', 'views'),
    buildUtsMetric('Likes', 'likes'),
    buildUtsMetric('Comments', 'comments'),
    buildUtsMetric('Avg Watch', 'avgWatchSeconds'),
    buildUtsMetric('Peak Viewers', 'peakConcurrentViewers'),
    buildUtsMetric('Product Clicks', 'productClicks'),
  ];

  const actualDurationText =
    status === 'loading' && !uts
      ? 'memuat...'
      : status === 'error' && !uts
      ? 'gagal memuat'
      : utsDuration !== null
      ? `${formatDurationMinutes(utsDuration)}${utsTargetMet ? ' (terpenuhi)' : ' (belum mencapai 60 menit)'}`
      : 'menunggu verifikasi';

  const handleOpenPassport = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!uts) return;
    setPassportOpen(true);
  };

  return (
    <div
      className="sb-tlive-split-root"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      {/* Split-Atmosphere Organic Wave Background (Navy/Ocean Left ↔ Cream/Soft Pink Right) */}
      <div className="sb-tlive-bg" aria-hidden="true">
        <div className="sb-tlive-bg-right" />
        <svg
          className="sb-tlive-wave-svg"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            <linearGradient id="sbTliveNavyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#021536" />
              <stop offset="48%" stopColor="#052C65" />
              <stop offset="100%" stopColor="#0D4B9A" />
            </linearGradient>
            <radialGradient id="sbTliveOceanGlow" cx="62%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#3B8CD4" stopOpacity="0.42" />
              <stop offset="60%" stopColor="#16539B" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#052C65" stopOpacity="0" />
            </radialGradient>
            <filter id="sbTliveWaveSoft" x="-10%" y="-5%" width="120%" height="110%">
              <feGaussianBlur stdDeviation="20" />
            </filter>
          </defs>
          {/* Soft feathered edge transition */}
          <path
            d="M0 0 H742 C676 168 622 252 608 424 C594 596 632 748 566 900 H0 Z"
            fill="#69A7D6"
            opacity="0.34"
            filter="url(#sbTliveWaveSoft)"
          />
          <path
            d="M0 0 H720 C658 176 608 262 592 432 C576 602 612 752 544 900 H0 Z"
            fill="url(#sbTliveNavyGrad)"
          />
          <path
            d="M0 0 H720 C658 176 608 262 592 432 C576 602 612 752 544 900 H0 Z"
            fill="url(#sbTliveOceanGlow)"
          />
        </svg>
      </div>

      <div className="sb-tlive-canvas">
        <header className="sb-tlive-head">
          <h2 className="sb-tlive-title">
            <span className="maskword">
              <span>The Day We Went LIVE.</span>
            </span>
          </h2>

          <div className="sb-live-head-actions">
            {(isStale || status === 'error') && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  refresh();
                }}
                className="sb-live-sync-note"
                title={errorMessage || 'Menampilkan snapshot terakhir yang tersimpan'}
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isStale ? 'Snapshot tersimpan · Muat ulang' : 'Coba muat ulang'}</span>
              </button>
            )}
            <button
              ref={passportTriggerRef}
              type="button"
              onClick={handleOpenPassport}
              disabled={!uts}
              className="sb-tlive-proof-trigger"
              aria-label={
                uts
                  ? `Buka LIVE Performance Passport sesi resmi UTS (${uts.displayLabel})`
                  : 'Menunggu penentuan sesi resmi UTS'
              }
            >
              <span>{uts ? 'UTS LIVE Passport' : 'Menunggu Sesi UTS'}</span>
              <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="sb-tlive-main" onClick={stopBubble}>
          {/* LEFT — Midnight Navy Broadcast Zone + Phone Mockup + Exterior Hearts & LIVE Badge */}
          <div className="sb-tlive-phone-col">
            <div className="sb-tlive-phone-glow" aria-hidden="true" />
            <div className="sb-tlive-phone-floor-glow" aria-hidden="true" />

            <figure className="sb-tlive-figure">
              <div className="sb-tlive-phone-wrap">
                {/* Glowing pulsing LIVE indicator beside upper-right of phone */}
                <div className="sb-tlive-outer-live" aria-hidden="true">
                  <span className="sb-tlive-outer-live-dot" />
                  <span>LIVE</span>
                </div>

                {/* Soft pink & cream floating hearts rising outside the phone */}
                <div className="sb-tlive-outer-hearts" aria-hidden="true">
                  {EXTERIOR_HEARTS.map((h) => (
                    <span
                      key={h.id}
                      className="sb-tlive-outer-heart"
                      style={
                        {
                          left: h.left,
                          bottom: h.bottom,
                          color: h.color,
                          '--eh-delay': h.delay,
                          '--eh-dur': h.dur,
                          '--eh-drift': h.drift,
                        } as React.CSSProperties
                      }
                    >
                      <Heart
                        style={{ width: h.size, height: h.size }}
                        className="fill-current"
                      />
                    </span>
                  ))}
                </div>

                <div
                  className="sb-tlive-phone"
                  role="region"
                  aria-label="Presentasi sesi resmi UTS TikTok LIVE SobatBunda"
                >
                  <div className="sb-tlive-notch" aria-hidden="true" />

                  <div className="sb-tlive-screen">
                    <LiveEvidenceProbeImg
                      src={uts?.session.publicThumbnailUrl}
                      alt="Dokumentasi asli sesi resmi UTS TikTok LIVE SobatBunda"
                      className="sb-tlive-video-img"
                      fallback={
                        <img
                          src={KEYNOTE_ASSETS.heroBundaBayi}
                          alt="Ilustrasi suasana sesi UTS TikTok LIVE SobatBunda"
                          referrerPolicy="no-referrer"
                          className="sb-tlive-video-img"
                        />
                      }
                    />
                    <div className="sb-tlive-video-scrim" aria-hidden="true" />

                    {/* Top Broadcast Overlay */}
                    <div className="sb-tlive-top-overlay">
                      <div className="sb-tlive-host-pill">
                        <span className="sb-tlive-avatar-dot" aria-hidden="true">SB</span>
                        <div className="sb-tlive-host-meta">
                          <strong>{uts?.session.accountHandle || '@sobatbunda.ofc'}</strong>
                          <span>{uts ? uts.dateLabel : 'Official UTS · Menunggu bukti'}</span>
                        </div>
                      </div>

                      <div className="sb-tlive-live-pill">
                        <span className="sb-tlive-live-dot" aria-hidden="true" />
                        <span className="sb-tlive-live-tag">LIVE</span>
                        <span className="sb-tlive-live-min">
                          {utsDuration !== null ? formatDurationMinutes(utsDuration) : 'UTS'}
                        </span>
                      </div>
                    </div>

                    {/* Subtle topic tag inside phone */}
                    <div className="sb-tlive-focus-moment">
                      <span>Demo Tekstur</span>
                    </div>

                    {/* Animated Scrolling Comments + Floating Hearts */}
                    <div className="sb-tlive-bottom-overlay">
                      <div className="sb-tlive-chat-row">
                        <div
                          className="sb-tlive-chat-viewport"
                          aria-label="Contoh pertanyaan audiens berjalan saat siaran LIVE"
                        >
                          <div className="sb-tlive-chat-track">
                            {[0, 1].map((dupIdx) => (
                              <div
                                key={dupIdx}
                                className="sb-tlive-chat-group"
                                aria-hidden={dupIdx === 1}
                              >
                                {LIVE_AUDIENCE_COMMENTS.map((c, idx) => (
                                  <div
                                    key={`${dupIdx}-${idx}`}
                                    className={`sb-tlive-chat-bubble is-${c.tone}`}
                                  >
                                    <span className="sb-tlive-chat-user">{c.user}</span>{' '}
                                    <span className="sb-tlive-chat-text">{c.text}</span>
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="sb-tlive-hearts-col" aria-hidden="true">
                          {FLOATING_HEARTS.map((h) => (
                            <span
                              key={h.id}
                              className="sb-tlive-heart-item"
                              style={
                                {
                                  '--h-delay': h.delay,
                                  '--h-dur': h.duration,
                                  '--h-x': h.x,
                                  color: h.color,
                                } as React.CSSProperties
                              }
                            >
                              <Heart className="w-4 h-4 fill-current" />
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="sb-tlive-input-bar" aria-hidden="true">
                        <div className="sb-tlive-input-fake">Tanya seputar MPASI...</div>
                        <div className="sb-tlive-bag-btn">
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <figcaption className="sb-tlive-caption">
                {uts?.session.publicThumbnailUrl
                  ? 'Dokumentasi asli sesi resmi UTS · komentar berjalan ilustratif'
                  : 'Ilustrasi LIVE UTS · bukan ekspor chat aktual'}
              </figcaption>
            </figure>
          </div>

          {/* RIGHT — Three Clean Non-Interactive Editorial Storytelling Rows */}
          <div className="sb-tlive-summary-col">
            <div className="sb-tlive-editorial-list">
              {LIVE_STORY_ROWS.map((row, idx) => (
                <div
                  key={row.code}
                  className="sb-tlive-editorial-row"
                  style={{ '--item-delay': `${0.14 + idx * 0.1}s` } as React.CSSProperties}
                >
                  <div className={`sb-tlive-icon-sq is-${row.tone}`} aria-hidden="true">
                    {row.icon === 'bulb' && <Lightbulb className="w-7 h-7" strokeWidth={2.1} />}
                    {row.icon === 'chat' && <ConversationBubblesIcon />}
                    {row.icon === 'target' && <Target className="w-7 h-7" strokeWidth={2.1} />}
                  </div>
                  <div className="sb-tlive-editorial-copy">
                    <span className="sb-tlive-row-code">{row.code}</span>
                    <h3 className="sb-tlive-row-title">{row.title}</h3>
                    <p className="sb-tlive-row-desc">{row.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="sb-tlive-meta-block">
              <p className="sb-tlive-draft-note">
                Contoh narasi · <em>perlu konfirmasi pengalaman tim.</em>
              </p>
              <p className="sb-tlive-duration-line portfolio-tabular">
                <span>
                  Target praktikum: <strong>{ACADEMIC_UTS_REQUIREMENT_MINUTES} menit</strong>
                </span>
                <span className="sb-tlive-dur-sep" aria-hidden="true">|</span>
                <span>
                  Durasi aktual:{' '}
                  <strong className={utsDuration !== null ? (utsTargetMet ? 'is-met' : 'is-warn') : 'is-pending'}>
                    {actualDurationText}
                  </strong>
                </span>
              </p>
            </div>

            {/* Compact validated backend metrics strip only when an official UTS session exists */}
            {uts && (
              <div
                className="sb-tlive-uts-facts is-grid-6"
                aria-label="Ringkasan metrik tervalidasi sesi resmi UTS"
              >
                {utsMetricItems.map((item) => (
                  <div key={item.label} className="sb-tlive-uts-fact">
                    <span>{item.label}</span>
                    <strong className={`portfolio-tabular ${item.pending ? 'is-pending' : ''}`}>
                      {item.value}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <LivePerformancePassport
        enriched={passportOpen ? uts : null}
        onClose={() => setPassportOpen(false)}
        returnFocusRef={passportTriggerRef}
      />
    </div>
  );
};
