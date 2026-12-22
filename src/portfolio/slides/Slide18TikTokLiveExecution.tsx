import React from 'react';
import {
  AlertCircle,
  Award,
  Heart,
  Maximize2,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

/**
 * Easy-to-update TikTok Live session configuration.
 * Keep actual unverified metrics strictly as placeholders until Live Center export is attached.
 */
export const TIKTOK_LIVE_EXECUTION_DATA = {
  account: '@sobatbunda.ofc',
  liveTitle: 'Demo Tekstur MPASI 6M+ & 8M+',
  evidenceScreenshotUrl: undefined as string | undefined,
  metrics: [
    { id: 'duration', value: '60 Menit', label: 'Durasi Siaran' },
    { id: 'format', value: 'Demo Tekstur', label: 'Abon 6M+ & Kremesan 8M+' },
    { id: 'export', value: 'Pending Export', label: 'Bukti Live Center' },
  ],
} as const;

interface LiveCommentItem {
  user: string;
  text: string;
  tone?: 'pink' | 'blue' | 'cream';
}

const LIVE_AUDIENCE_COMMENTS: LiveCommentItem[] = [
  { user: '@bunda.nadia', text: 'Ini aman buat bayi 6 bulan ya kak?', tone: 'cream' },
  { user: '@mamiraka', text: 'Kalau anakku GTM cocok varian yang mana?', tone: 'pink' },
  { user: '@dina_mpasi', text: 'Kremesan sama abon bedanya apa sih?', tone: 'blue' },
  { user: '@ibu.hana', text: 'Ini teksturnya gampang lumer gak?', tone: 'cream' },
  { user: '@ayra.mom', text: 'Ada MSG atau pengawetnya gak?', tone: 'pink' },
  { user: '@kia_little', text: 'Kalau buat booster BB enaknya pilih yang mana?', tone: 'blue' },
  { user: '@bundakei', text: 'Anakku susah makan, yang paling aman coba yang mana?', tone: 'cream' },
  { user: '@mamanathan', text: 'Bisa buat campuran bubur gak?', tone: 'blue' },
  { user: '@tania.r', text: 'Ini amis nggak kak jujur aja', tone: 'pink' },
  { user: '@lala_mpasi', text: 'Kalau baru mulai MPASI cocoknya abon atau kremesan dulu?', tone: 'cream' },
  { user: '@bundazayn', text: 'Yang 6 bulan boleh varian ikan?', tone: 'blue' },
  { user: '@fitri_home', text: 'Ini awet berapa lama setelah dibuka?', tone: 'cream' },
  { user: '@mommyleo', text: 'Kalau alergi ikan gimana?', tone: 'pink' },
  { user: '@nisa.parenting', text: 'Yang paling laku yang mana kak?', tone: 'blue' },
  { user: '@vivi_k', text: 'Bedanya ukuran 80g sama 125g apa cuma banyaknya aja?', tone: 'cream' },
  { user: '@bundarafi', text: 'Buat anak yang suka pilih-pilih makanan cocok yang mana?', tone: 'pink' },
];

const INSIGHT_CARDS = [
  {
    key: 'A',
    title: 'Konsep Siaran',
    tone: 'blue',
    icon: Sparkles,
    items: [
      'Visual studio baby blue & soft pink yang konsisten',
      'Properti mangkuk & sendok bayi agar terasa relevan',
      'Fokus demo tekstur Abon (6M+) vs Kremesan (8M+)',
    ],
  },
  {
    key: 'B',
    title: 'Tantangan Audiens',
    tone: 'cream',
    icon: AlertCircle,
    items: [
      'Banyak pertanyaan spontan soal alergi & batas usia',
      'Jawaban keberatan harga perlu lebih konsisten',
      'Beda tekstur produk harus dijelaskan lebih ringkas',
    ],
  },
  {
    key: 'C',
    title: 'Evaluasi Utama',
    tone: 'pink',
    icon: Award,
    items: [
      'Host komunikatif & menjaga interaksi kolom komentar',
      'Penguasaan detail gizi & SKU masih perlu diperkuat',
      'Alur closing & arah ke etalase harus lebih tegas',
    ],
  },
] as const;

const FLOATING_HEARTS = [
  { id: 'h1', color: '#FCC4C4', delay: '0s', duration: '3.6s', x: '4px' },
  { id: 'h2', color: '#BCE4F4', delay: '0.9s', duration: '4.1s', x: '-6px' },
  { id: 'h3', color: '#F59A9A', delay: '1.8s', duration: '3.8s', x: '7px' },
  { id: 'h4', color: '#FFF7E8', delay: '2.6s', duration: '4.3s', x: '-4px' },
  { id: 'h5', color: '#FCC4C4', delay: '3.2s', duration: '3.9s', x: '3px' },
];

export const Slide18TikTokLiveExecution: React.FC<SlideRenderProps> = ({
  isActive,
  onOpenLightbox,
}) => {
  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const openEvidenceLightbox = (e: React.MouseEvent) => {
    e.stopPropagation();
    onOpenLightbox({
      title: 'TikTok Live Execution — 60-Minute Practical Exam',
      subtitle: `${TIKTOK_LIVE_EXECUTION_DATA.account} · Live Center Documentation`,
      tier: TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl ? 'verified' : 'pending',
      image: TIKTOK_LIVE_EXECUTION_DATA.evidenceScreenshotUrl,
      bodyParagraphs: [
        'Sesi siaran langsung praktikum UTS 60 menit @sobatbunda.ofc menguji demonstrasi tekstur produk Abon (6M+) & Kremesan (8M+) dengan setup studio pink & biru serta interaksi langsung terhadap pertanyaan spontan orang tua.',
        'Angka Views, Avg Watch Time, dan Product Clicks tetap menunggu ekspor resmi TikTok Live Center sebelum ditampilkan sebagai data terverifikasi.',
      ],
      metaPairs: [
        { label: 'Durasi Sesi', value: '60 Menit Live' },
        { label: 'Akun Resmi', value: TIKTOK_LIVE_EXECUTION_DATA.account },
        { label: 'Status Data', value: 'Menunggu Ekspor Live Center' },
      ],
    });
  };

  return (
    <div
      className="sb-tlive-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      {/* Minimal Editorial Header */}
      <header className="sb-tlive-head">
        <div>
          <div className="sb-tlive-eyebrow">04 / TIKTOK LIVE EXECUTION</div>
          <h2 className="sb-tlive-title">
            <span className="maskword">
              <span>Sixty Unscripted Minutes on TikTok LIVE</span>
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={openEvidenceLightbox}
          className="sb-tlive-proof-trigger"
          aria-label="Buka dokumentasi TikTok Live Center"
        >
          <span>{TIKTOK_LIVE_EXECUTION_DATA.account}</span>
          <span aria-hidden="true">·</span>
          <span>Live Center Notes</span>
          <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </header>

      {/* Main 2-Zone Breathable Stage: Left Phone Mockup + Right 3 Insight Cards */}
      <div className="sb-tlive-main" onClick={stopBubble}>
        {/* LEFT — Large Dominant Smartphone Mockup (TikTok Live Screen) */}
        <div className="sb-tlive-phone-col">
          <div className="sb-tlive-phone-glow" aria-hidden="true" />

          <div
            className="sb-tlive-phone"
            role="region"
            aria-label="Simulasi layar siaran langsung TikTok Live SobatBunda"
          >
            {/* Speaker Notch */}
            <div className="sb-tlive-notch" aria-hidden="true" />

            {/* Live Video Feed Visual */}
            <div className="sb-tlive-screen">
              <img
                src={KEYNOTE_ASSETS.heroBundaBayi}
                alt="Visual sesi TikTok Live SobatBunda demonstrasi produk MPASI"
                className="sb-tlive-video-img"
              />
              <div className="sb-tlive-video-scrim" aria-hidden="true" />

              {/* Top Broadcast Bar */}
              <div className="sb-tlive-top-overlay">
                <div className="sb-tlive-host-pill">
                  <span className="sb-tlive-avatar-dot" aria-hidden="true">SB</span>
                  <div className="sb-tlive-host-meta">
                    <strong>{TIKTOK_LIVE_EXECUTION_DATA.account}</strong>
                    <span>{TIKTOK_LIVE_EXECUTION_DATA.liveTitle}</span>
                  </div>
                </div>

                <div className="sb-tlive-live-pill">
                  <span className="sb-tlive-live-tag">LIVE</span>
                  <span className="sb-tlive-live-min">60m</span>
                </div>
              </div>

              {/* Subtle Prop Visual Accent Tag */}
              <div className="sb-tlive-prop-note" aria-hidden="true">
                <span className="sb-tlive-prop-bow" />
                <span>Setup pink &amp; biru · demo mangkuk bayi</span>
              </div>

              {/* Bottom Live Chat + Floating Hearts + Basket UI */}
              <div className="sb-tlive-bottom-overlay">
                <div className="sb-tlive-chat-row">
                  {/* Continuous Seamless Upward-Scrolling Audience Comments */}
                  <div
                    className="sb-tlive-chat-viewport"
                    aria-label="Komentar audiens saat sesi TikTok Live"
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
                              className={`sb-tlive-chat-bubble is-${c.tone || 'cream'}`}
                            >
                              <span className="sb-tlive-chat-user">{c.user}</span>{' '}
                              <span className="sb-tlive-chat-text">{c.text}</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Subtle Floating Hearts Ambience */}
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

                {/* TikTok Live Footer Interaction Bar */}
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

        {/* RIGHT — Clean Breathable Story Summary (3 Concise Insight Cards + Small Metric Chips) */}
        <div className="sb-tlive-summary-col">
          <div className="sb-tlive-summary-kicker">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Tiga Catatan Utama dari Ruang Siaran</span>
          </div>
          <div className="sb-tlive-cards-stack">
            {INSIGHT_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.key}
                  className={`sb-tlive-card is-tone-${card.tone}`}
                  style={{ '--card-delay': `${0.14 + idx * 0.1}s` } as React.CSSProperties}
                >
                  <div className="sb-tlive-card-head">
                    <span className="sb-tlive-card-badge" aria-hidden="true">
                      {card.key}
                    </span>
                    <h3 className="sb-tlive-card-title">{card.title}</h3>
                    <Icon className="sb-tlive-card-icon" aria-hidden="true" />
                  </div>
                  <ul className="sb-tlive-card-list">
                    {card.items.map((phrase) => (
                      <li key={phrase}>{phrase}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          {/* Optional Minimalist Metric Chips Supporting the Story */}
          <div className="sb-tlive-chips-row" aria-label="Ringkasan metrik sesi Live">
            {TIKTOK_LIVE_EXECUTION_DATA.metrics.map((metric) => (
              <div key={metric.id} className="sb-tlive-chip">
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
