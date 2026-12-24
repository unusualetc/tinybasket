import React from 'react';
import { Heart, Maximize2, ShoppingBag } from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

/**
 * Easy-to-update TikTok Live session configuration.
 * Keep actual unverified metrics strictly in presenter notes until Live Center export is attached.
 */
export const TIKTOK_LIVE_EXECUTION_DATA = {
  account: '@sobatbunda.ofc',
  liveTitle: 'Demo Tekstur MPASI 6M+ & 8M+',
  evidenceScreenshotUrl: undefined as string | undefined,
} as const;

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
    line: '60 menit tanya jawab spontan soal usia, alergi, dan rasa.',
  },
  {
    id: 'takeaway',
    label: 'Takeaway',
    tag: 'Alur Etalase',
    line: 'Interaksi hangat kuat; alur menuju etalase perlu diperjelas.',
  },
] as const;

export const Slide18TikTokLiveExecution: React.FC<SlideRenderProps> = ({
  isActive,
  onOpenLightbox,
}) => {
  const [activeBeatId, setActiveBeatId] = React.useState<(typeof EDITORIAL_BEATS)[number]['id']>('concept');
  const activeBeat = EDITORIAL_BEATS.find((b) => b.id === activeBeatId) || EDITORIAL_BEATS[0];

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const openEvidenceLightbox = (e: React.MouseEvent) => {
    e.stopPropagation();
    onOpenLightbox({
      title: 'TikTok LIVE Execution — Praktikum 60 Menit',
      subtitle: `${TIKTOK_LIVE_EXECUTION_DATA.account} · Catatan Live Center`,
      tier: TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl ? 'verified' : 'pending',
      image: TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl,
      bodyParagraphs: [
        'Sesi siaran langsung praktikum UTS berdurasi 60 menit di @sobatbunda.ofc menguji demonstrasi tekstur Abon (6M+) dan Kremesan (8M+) dengan properti mangkuk dan sendok bayi.',
        'Visual studio dan komentar berjalan di dalam frame ponsel merupakan ilustrasi rekonstruksi untuk menggambarkan dinamika siaran, bukan tangkapan layar asli maupun ekspor chat.',
        'Metrik Views, Avg Watch Time, dan Product Clicks menunggu lampiran ekspor resmi TikTok Live Center.',
      ],
      metaPairs: [
        { label: 'Durasi', value: '60 Menit Live' },
        { label: 'Akun', value: TIKTOK_LIVE_EXECUTION_DATA.account },
        { label: 'Bukti Live Center', value: 'Menunggu Ekspor' },
      ],
    });
  };

  return (
    <div
      className="sb-tlive-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      <header className="sb-tlive-head">
        <div>
          <div className="sb-tlive-eyebrow">04 · TikTok LIVE Execution</div>
          <h2 className="sb-tlive-title">
            <span className="maskword">
              <span>Sixty Unscripted Minutes</span>
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={openEvidenceLightbox}
          className="sb-tlive-proof-trigger"
          aria-label="Buka catatan dokumentasi TikTok Live Center"
        >
          <span>Live Center Notes</span>
          <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </header>

      <div className="sb-tlive-main" onClick={stopBubble}>
        {/* LEFT — Dominant Animated Smartphone Mockup */}
        <div className="sb-tlive-phone-col">
          <div className="sb-tlive-phone-glow" aria-hidden="true" />

          <figure className="sb-tlive-figure">
            <div
              className="sb-tlive-phone"
              role="region"
              aria-label="Simulasi animasi siaran langsung TikTok LIVE SobatBunda"
            >
              <div className="sb-tlive-notch" aria-hidden="true" />

              <div className="sb-tlive-screen">
                <img
                  src={TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl || KEYNOTE_ASSETS.heroBundaBayi}
                  alt={
                    TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl
                      ? 'Dokumentasi asli siaran TikTok LIVE SobatBunda'
                      : 'Visual rekonstruksi studio TikTok LIVE SobatBunda'
                  }
                  referrerPolicy="no-referrer"
                  className="sb-tlive-video-img"
                />
                <div className="sb-tlive-video-scrim" aria-hidden="true" />

                {/* Top Broadcast Overlay */}
                <div className="sb-tlive-top-overlay">
                  <div className="sb-tlive-host-pill">
                    <span className="sb-tlive-avatar-dot" aria-hidden="true">SB</span>
                    <div className="sb-tlive-host-meta">
                      <strong>{TIKTOK_LIVE_EXECUTION_DATA.account}</strong>
                      <span>{TIKTOK_LIVE_EXECUTION_DATA.liveTitle}</span>
                    </div>
                  </div>

                  <div className="sb-tlive-live-pill">
                    <span className="sb-tlive-live-dot" aria-hidden="true" />
                    <span className="sb-tlive-live-tag">LIVE</span>
                    <span className="sb-tlive-live-min">60m</span>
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

            {/* Single concise honest disclaimer */}
            <figcaption className="sb-tlive-caption">
              {TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl
                ? 'Tangkapan layar asli TikTok LIVE · komentar berjalan ilustratif'
                : 'Simulasi visual & komentar — belum ada rekaman asli Live Center'}
            </figcaption>
          </figure>
        </div>

        {/* RIGHT — Interactive Campaign Case-Study Statements */}
        <div className="sb-tlive-summary-col">
          <p className="sb-tlive-pullquote">
            Belajar menjawab keraguan Bunda <em>secara langsung, tanpa jeda.</em>
          </p>

          <div className="sb-tlive-beats" role="tablist" aria-label="Tahapan utama TikTok LIVE">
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
        </div>
      </div>
    </div>
  );
};
