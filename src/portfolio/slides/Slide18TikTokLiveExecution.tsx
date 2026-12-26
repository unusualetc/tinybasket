import React, { useRef, useState } from 'react';
import { Heart, Maximize2, RefreshCw, ShoppingBag } from 'lucide-react';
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

const FLOATING_HEARTS = [
  { id: 'h1', color: '#FCC4C4', delay: '0s', duration: '3.6s', x: '4px' },
  { id: 'h2', color: '#BCE4F4', delay: '0.85s', duration: '4.1s', x: '-7px' },
  { id: 'h3', color: '#F59A9A', delay: '1.7s', duration: '3.8s', x: '8px' },
  { id: 'h4', color: '#FFF7E8', delay: '2.5s', duration: '4.4s', x: '-5px' },
  { id: 'h5', color: '#FCC4C4', delay: '3.15s', duration: '3.9s', x: '3px' },
];

const EDITORIAL_BEATS = [
  {
    id: 'concept',
    label: 'Concept',
    tag: 'Demo Tekstur',
    line: 'Demo tekstur langsung — mangkuk bayi, tanpa skrip kaku.',
  },
  {
    id: 'execution',
    label: 'Execution',
    tag: 'Tanya Jawab Live',
    line: 'Format praktikum 60 menit dengan tanya jawab spontan soal usia, alergi, dan rasa.',
  },
  {
    id: 'takeaway',
    label: 'Takeaway',
    tag: 'Alur Etalase',
    line: 'Interaksi hangat kuat; alur menuju etalase perlu diperjelas.',
  },
] as const;

export const Slide18TikTokLiveExecution: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [activeBeatId, setActiveBeatId] = useState<(typeof EDITORIAL_BEATS)[number]['id']>('concept');
  const [passportOpen, setPassportOpen] = useState(false);
  const passportTriggerRef = useRef<HTMLButtonElement | null>(null);

  const { status, derived, isStale, errorMessage, refresh } = useLiveChronicle();
  const uts = derived.utsSession;
  const activeBeat = EDITORIAL_BEATS.find((b) => b.id === activeBeatId) || EDITORIAL_BEATS[0];

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const utsDuration = uts?.session.durationMinutes ?? null;
  const utsTargetMet =
    typeof utsDuration === 'number' && utsDuration >= ACADEMIC_UTS_REQUIREMENT_MINUTES;

  const utsMetricItems = [
    {
      label: 'Views',
      value: uts ? formatMetricShort('views', uts.session.metrics.views.value, uts.session.metrics.views.precision) : '—',
      pending: !uts || uts.session.metrics.views.value === null || uts.session.metrics.views.conflict,
    },
    {
      label: 'Likes',
      value: uts ? formatMetricShort('likes', uts.session.metrics.likes.value, uts.session.metrics.likes.precision) : '—',
      pending: !uts || uts.session.metrics.likes.value === null || uts.session.metrics.likes.conflict,
    },
    {
      label: 'Comments',
      value: uts ? formatMetricShort('comments', uts.session.metrics.comments.value, uts.session.metrics.comments.precision) : '—',
      pending: !uts || uts.session.metrics.comments.value === null || uts.session.metrics.comments.conflict,
    },
    {
      label: 'Avg Watch',
      value: uts
        ? formatMetricShort('avgWatchSeconds', uts.session.metrics.avgWatchSeconds.value, uts.session.metrics.avgWatchSeconds.precision)
        : '—',
      pending: !uts || uts.session.metrics.avgWatchSeconds.value === null || uts.session.metrics.avgWatchSeconds.conflict,
    },
    {
      label: 'Peak Viewers',
      value: uts
        ? formatMetricShort(
            'peakConcurrentViewers',
            uts.session.metrics.peakConcurrentViewers.value,
            uts.session.metrics.peakConcurrentViewers.precision
          )
        : '—',
      pending:
        !uts ||
        uts.session.metrics.peakConcurrentViewers.value === null ||
        uts.session.metrics.peakConcurrentViewers.conflict,
    },
    {
      label: 'Product Clicks',
      value: uts
        ? formatMetricShort('productClicks', uts.session.metrics.productClicks.value, uts.session.metrics.productClicks.precision)
        : '—',
      pending:
        !uts || uts.session.metrics.productClicks.value === null || uts.session.metrics.productClicks.conflict,
    },
  ];

  const handleOpenPassport = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!uts) return;
    setPassportOpen(true);
  };

  return (
    <div
      className="sb-tlive-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      <header className="sb-tlive-head">
        <div>
          <div className="sb-tlive-eyebrow">13 · The LIVE Chronicle · Official UTS Session</div>
          <h2 className="sb-tlive-title">
            <span className="maskword">
              <span>The Day We Went LIVE.</span>
            </span>
          </h2>
        </div>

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
        {/* LEFT — Preserved Animated Smartphone Presentation */}
        <div className="sb-tlive-phone-col">
          <div className="sb-tlive-phone-glow" aria-hidden="true" />

          <figure className="sb-tlive-figure">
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

                {/* Contextual Active Beat Moment Ribbon */}
                <div key={activeBeat.id} className="sb-tlive-focus-moment" aria-live="polite">
                  <span>{activeBeat.tag}</span>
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

            <figcaption className="sb-tlive-caption">
              {uts?.session.publicThumbnailUrl
                ? 'Dokumentasi asli sesi resmi UTS · komentar berjalan ilustratif'
                : 'Ilustrasi panggung UTS · komentar berjalan bukan ekspor chat'}
            </figcaption>
          </figure>
        </div>

        {/* RIGHT — Interactive UTS Case-Study Statements & Validated Backend Facts */}
        <div className="sb-tlive-summary-col">
          <p className="sb-tlive-pullquote">
            Belajar menjawab keraguan Bunda <em>secara langsung, tanpa jeda.</em>
          </p>

          <div className="sb-tlive-beats" role="tablist" aria-label="Tahapan sesi resmi UTS TikTok LIVE">
            {EDITORIAL_BEATS.map((beat, idx) => {
              const selected = beat.id === activeBeatId;
              return (
                <button
                  key={beat.label}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveBeatId(beat.id)}
                  className={`sb-tlive-beat sb-tlive-beat-btn ${selected ? 'is-selected' : ''}`}
                  style={{ '--item-delay': `${0.16 + idx * 0.09}s` } as React.CSSProperties}
                >
                  <span className="sb-tlive-beat-label">{beat.label}</span>
                  <span className="sb-tlive-beat-line">{beat.line}</span>
                </button>
              );
            })}
          </div>

          {/* Academic Requirement vs Actual Broadcast Duration */}
          <div className="sb-tlive-duration-compare" aria-label="Perbandingan target akademik dan durasi aktual UTS">
            <div className="sb-tlive-dur-pair">
              <span>Target Akademik</span>
              <strong className="portfolio-tabular">{ACADEMIC_UTS_REQUIREMENT_MINUTES} menit</strong>
            </div>
            <div className="sb-tlive-dur-divider" aria-hidden="true" />
            <div className="sb-tlive-dur-pair">
              <span>Durasi Aktual (Bukti)</span>
              <strong className={`portfolio-tabular ${utsDuration === null ? 'is-pending' : utsTargetMet ? 'is-met' : ''}`}>
                {utsDuration !== null ? formatDurationMinutes(utsDuration) : 'Menunggu bukti'}
              </strong>
            </div>
            <span className="sb-tlive-dur-status">
              {utsDuration === null
                ? 'Belum terverifikasi'
                : utsTargetMet
                ? 'Terpenuhi berdasarkan bukti'
                : 'Belum mencapai 60 menit'}
            </span>
          </div>

          {/* Validated UTS Metrics Grid or Honest Waiting State */}
          {status === 'loading' && !uts ? (
            <div className="sb-tlive-wait-box" role="status">
              Memuat data resmi sesi UTS...
            </div>
          ) : !uts ? (
            <div className="sb-tlive-wait-box" role="status">
              {status === 'error'
                ? 'Data sesi UTS belum dapat dimuat dari server. Periksa koneksi lalu muat ulang.'
                : 'Sesi resmi UTS belum ditandai atau buktinya belum diunggah. Metrik akan tampil otomatis setelah bukti diproses dan dipilih sebagai sesi UTS.'}
            </div>
          ) : (
            <div className="sb-tlive-uts-facts is-grid-6" aria-label="Ringkasan metrik tervalidasi sesi resmi UTS">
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

      <LivePerformancePassport
        enriched={passportOpen ? uts : null}
        onClose={() => setPassportOpen(false)}
        returnFocusRef={passportTriggerRef}
      />
    </div>
  );
};
