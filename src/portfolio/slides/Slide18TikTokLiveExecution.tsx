import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Maximize2,
  MessageSquareQuote,
  Sparkles,
  Target,
} from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';

/**
 * Easy-to-swap UTS TikTok Live configuration.
 * Replace placeholder strings or provide `evidenceScreenshotUrl` when Live Center export is ready.
 */
export interface LiveMetricBubbleItem {
  id: string;
  label: string;
  value: string;
  micro?: string;
  scale: 'xl' | 'lg' | 'md-lg' | 'md' | 'sm-md' | 'sm';
  tone: 'blue' | 'pink' | 'ivory' | 'blue-soft' | 'pink-soft' | 'cream-navy' | 'navy-tint';
  slotClass: string;
}

export const TIKTOK_LIVE_UTS_DATA = {
  account: '@sobatbunda.ofc',
  durationLabel: '60 Menit Praktikum UTS',
  evidenceScreenshotUrl: undefined as string | undefined,
  metrics: [
    {
      id: 'views',
      label: 'Total Views',
      value: '[Total Views]',
      micro: 'Jangkauan tayangan sesi Live 60 menit',
      scale: 'xl',
      tone: 'blue',
      slotClass: 'is-b-views',
    },
    {
      id: 'likes',
      label: 'Likes',
      value: '[Likes]',
      micro: 'Interaksi apresiasi layar oleh penonton',
      scale: 'lg',
      tone: 'pink',
      slotClass: 'is-b-likes',
    },
    {
      id: 'pcv',
      label: 'PCV',
      value: '[PCV]',
      micro: 'Peak Concurrent Viewers · puncak penonton aktif',
      scale: 'md-lg',
      tone: 'ivory',
      slotClass: 'is-b-pcv',
    },
    {
      id: 'clicks',
      label: 'Product Clicks',
      value: '[Product Clicks]',
      micro: 'Klik Keranjang Kuning saat demo varian',
      scale: 'md',
      tone: 'blue-soft',
      slotClass: 'is-b-clicks',
    },
    {
      id: 'watch',
      label: 'Avg Watch Time',
      value: '[Avg Watch Time]',
      micro: 'Rata-rata durasi tonton per penonton',
      scale: 'md',
      tone: 'pink-soft',
      slotClass: 'is-b-watch',
    },
    {
      id: 'comments',
      label: 'Comments',
      value: '[Comments]',
      micro: 'Pertanyaan aktif di kolom chat Live',
      scale: 'sm-md',
      tone: 'cream-navy',
      slotClass: 'is-b-comments',
    },
    {
      id: 'orders',
      label: 'Orders / GMV',
      value: '[Orders / GMV]',
      micro: 'Data transaksi menunggu ekspor Seller Center',
      scale: 'sm',
      tone: 'navy-tint',
      slotClass: 'is-b-orders',
    },
  ] as LiveMetricBubbleItem[],
};

const CRITICAL_AUDIENCE_QUESTIONS = [
  {
    q: '“Ini aman untuk bayi 6 bulan ya?”',
    guide: 'Arahkan 6M+ ke Abon berserat halus (Ayam/Lele); Kremesan mulai usia 8M+.',
  },
  {
    q: '“Kalau anak lagi GTM, varian mana yang paling cocok?”',
    guide: 'Rekomendasikan rotasi 3 rasa gurih alami (Otak Sapi, Hati Ayam, Ikan Kembung).',
  },
  {
    q: '“Ini ada MSG atau pengawet nggak?”',
    guide: '0% MSG sintetis & tanpa pengawet; kering awet suhu ruang dalam ziplock.',
  },
  {
    q: '“Teksturnya gampang lumer nggak?”',
    guide: 'Abon langsung menyatu di bubur hangat; Kremesan renyah lembut lalu lumer.',
  },
  {
    q: '“Bedanya kremesan dan abon apa?”',
    guide: 'Abon berserat daging lembut (6M+); Kremesan butiran kriuk ringan (8M+).',
  },
  {
    q: '“Kalau buat booster berat badan, varian mana yang biasa dipilih?”',
    guide: 'Kremesan Otak Sapi, Daging Sapi, dan Ikan Gabus sebagai variasi protein harian.',
  },
  {
    q: '“Produk ini amis nggak?”',
    guide: 'Diolah bersih dengan bumbu rempah alami dan tiris minyak oil-spinner.',
  },
] as const;

export const Slide18TikTokLiveExecution: React.FC<SlideRenderProps> = ({
  isActive,
  onOpenLightbox,
}) => {
  const [stageView, setStageView] = useState<'moment' | 'display'>('moment');
  const [hoveredBubbleId, setHoveredBubbleId] = useState<string>('views');
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);

  const activeBubble =
    TIKTOK_LIVE_UTS_DATA.metrics.find((m) => m.id === hoveredBubbleId) ||
    TIKTOK_LIVE_UTS_DATA.metrics[0];

  const activeQuestion =
    CRITICAL_AUDIENCE_QUESTIONS[activeQuestionIdx] || CRITICAL_AUDIENCE_QUESTIONS[0];

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="sb-tlive-canvas"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      {/* Editorial Top Header */}
      <header className="sb-tlive-head">
        <div>
          <div className="sb-tlive-eyebrow">
            UTS MILESTONE · 60-MINUTE PRACTICAL EXAM
          </div>
          <h2 className="sb-tlive-title">
            <span className="maskword">
              <span>TikTok Live Execution.</span>
            </span>
          </h2>
        </div>

        <div className="sb-tlive-meta-line">
          <span>{TIKTOK_LIVE_UTS_DATA.account}</span>
          <span aria-hidden="true">·</span>
          <span>Live Selling &amp; Audience Engagement</span>
          <span aria-hidden="true">·</span>
          <span className="is-accent">Menunggu Ekspor Live Center</span>
        </div>
      </header>

      {/* Main 3-Part Integrated Stage Composition */}
      <div className="sb-tlive-showcase">
        {/* 1. LEFT SIDE — Official Proof Panel */}
        <section
          className="sb-tlive-proof-board"
          aria-label="Panel Bukti Resmi TikTok Live Center"
        >
          <span className="sb-tlive-pin-tape" aria-hidden="true" />
          <div className="sb-tlive-proof-top">
            <div>
              <h3 className="sb-tlive-proof-title">TikTok Live Center Evidence</h3>
              <p className="sb-tlive-proof-sub">
                Area dokumentasi tangkapan layar resmi performa sesi siaran langsung.
              </p>
            </div>
            {TIKTOK_LIVE_UTS_DATA.evidenceScreenshotUrl && onOpenLightbox && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenLightbox({
                    title: 'TikTok Live Center Official Screenshot',
                    subtitle: 'UTS Live Execution Proof · @sobatbunda.ofc',
                    tier: 'verified',
                    image: TIKTOK_LIVE_UTS_DATA.evidenceScreenshotUrl,
                    bodyParagraphs: [
                      'Tangkapan layar resmi performa sesi Praktikum UTS TikTok Live 60 menit @sobatbunda.ofc.',
                    ],
                    metaPairs: [
                      { label: 'Durasi', value: '60 Menit' },
                      { label: 'Kanal', value: 'TikTok LIVE @sobatbunda.ofc' },
                    ],
                  });
                }}
                className="sb-tlive-zoom-btn"
                aria-label="Perbesar bukti TikTok Live Center"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {TIKTOK_LIVE_UTS_DATA.evidenceScreenshotUrl ? (
            <div className="sb-tlive-proof-img-wrap">
              <img
                src={TIKTOK_LIVE_UTS_DATA.evidenceScreenshotUrl}
                alt="Tangkapan layar resmi performa TikTok Live Center SobatBunda"
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="sb-tlive-proof-placeholder">
              <div className="sb-tlive-proof-bar">
                <span className="sb-tlive-proof-domain">livecenter.tiktok.com</span>
                <span className="sb-tlive-proof-status">Siap Unggah</span>
              </div>

              <div className="sb-tlive-proof-grid">
                <div className="sb-tlive-proof-cell">
                  <small>Durasi Sesi</small>
                  <strong>60:00 mnt</strong>
                </div>
                <div className="sb-tlive-proof-cell">
                  <small>Total Views</small>
                  <strong>[Total Views]</strong>
                </div>
                <div className="sb-tlive-proof-cell">
                  <small>Peak Viewers</small>
                  <strong>[PCV]</strong>
                </div>
                <div className="sb-tlive-proof-cell">
                  <small>Keranjang Kuning</small>
                  <strong>[Product Clicks]</strong>
                </div>
              </div>

              <div className="sb-tlive-proof-slot">
                <span>Slot Tangkapan Layar Resmi TikTok Live Center</span>
                <small>Ganti `evidenceScreenshotUrl` saat ekspor tim dilampirkan</small>
              </div>
            </div>
          )}
        </section>

        {/* 2. CENTER — Live Moment Showcase ("The Main Stage") */}
        <section
          className="sb-tlive-stage-wrap"
          aria-label="Panggung Momen Siaran Langsung SobatBunda"
        >
          <div className="sb-tlive-stage-halo" aria-hidden="true" />

          <div className="sb-tlive-vertical-stage">
            {/* Soft Studio Top Broadcast Strip */}
            <div className="sb-tlive-stage-bar">
              <div className="sb-tlive-host-tag">
                <span className="sb-tlive-live-badge">LIVE · 60M</span>
                <strong>@sobatbunda.ofc</strong>
              </div>
              <div className="sb-tlive-stage-switch" onClick={stopBubble}>
                <button
                  type="button"
                  onClick={() => setStageView('moment')}
                  className={stageView === 'moment' ? 'is-active' : ''}
                >
                  Live Visual
                </button>
                <button
                  type="button"
                  onClick={() => setStageView('display')}
                  className={stageView === 'display' ? 'is-active' : ''}
                >
                  Set Produk
                </button>
              </div>
            </div>

            {/* Portrait Main Visual Showcase */}
            <div className="sb-tlive-stage-media">
              <img
                src={
                  stageView === 'moment'
                    ? KEYNOTE_ASSETS.heroBaby
                    : KEYNOTE_ASSETS.paketBundlingShowcase
                }
                alt={
                  stageView === 'moment'
                    ? 'Suasana demonstrasi hangat SobatBunda saat siaran langsung MPASI'
                    : 'Susunan produk kemasan Momacy Abon dan Kremesan saat siaran langsung'
                }
                className="sb-tlive-stage-img"
              />
              <div className="sb-tlive-stage-scrim" aria-hidden="true" />

              {/* Cute Brand Styling Props Accents (Utensils + Headband Bow + Pink & Blue Props) */}
              <div className="sb-tlive-props-overlay">
                <div className="sb-tlive-props-caption">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {stageView === 'moment'
                      ? 'Demo tekstur MPASI · properti pink & biru + alat makan bayi'
                      : 'Display produk Momacy 6M+ Abon & 8M+ Kremesan siap etalase'}
                  </span>
                </div>

                {/* Clean Vector Illustration Strip: Headband Bow + Feeding Bowl & Spoon + Packaging Accent */}
                <svg
                  className="sb-tlive-props-svg"
                  viewBox="0 0 240 46"
                  aria-hidden="true"
                >
                  {/* Cute Pink Headband Bow Prop */}
                  <g transform="translate(26 23)">
                    <path
                      d="M-12 6 C-12 -6, 12 -6, 12 6"
                      fill="none"
                      stroke="#FFF7E8"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-2 -4 C-11 -11, -13 -1, -2 -1 Z"
                      fill="#FCC4C4"
                      stroke="#6B1F2B"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M2 -4 C11 -11, 13 -1, 2 -1 Z"
                      fill="#FCC4C4"
                      stroke="#6B1F2B"
                      strokeWidth="1.2"
                    />
                    <circle cx="0" cy="-2" r="2.6" fill="#6B1F2B" />
                  </g>

                  {/* Soft Baby Blue Feeding Bowl + Pastel Spoon Prop */}
                  <g transform="translate(116 24)">
                    <path
                      d="M-18 -2 L18 -2 C18 11, -18 11, -18 -2 Z"
                      fill="#BCE4F4"
                      stroke="#052C65"
                      strokeWidth="1.4"
                    />
                    <ellipse cx="0" cy="-2" rx="18" ry="4" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.2" />
                    <path
                      d="M8 -2 L21 -14 C23 -16, 26 -13, 24 -11 L13 -1"
                      fill="#FCC4C4"
                      stroke="#6B1F2B"
                      strokeWidth="1.2"
                    />
                  </g>

                  {/* Momacy Dual Sample Jars (Pink + Blue Prop Tags) */}
                  <g transform="translate(200 22)">
                    <rect x="-15" y="-10" width="13" height="20" rx="3" fill="#FFF7E8" stroke="#052C65" strokeWidth="1.2" />
                    <rect x="-15" y="-13" width="13" height="4" rx="1.5" fill="#BCE4F4" stroke="#052C65" strokeWidth="1" />
                    <rect x="2" y="-8" width="13" height="18" rx="3" fill="#FFF7E8" stroke="#6B1F2B" strokeWidth="1.2" />
                    <rect x="2" y="-11" width="13" height="4" rx="1.5" fill="#FCC4C4" stroke="#6B1F2B" strokeWidth="1" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* 3. RIGHT / UPPER AREA — Animated Floating Bubble Performance Metrics */}
        <section
          className="sb-tlive-bubbles-panel"
          aria-label="Visualisasi gelembung metrik performa TikTok Live"
          onClick={stopBubble}
        >
          <div className="sb-tlive-bubbles-header">
            <span className="sb-tlive-panel-kicker">LIVE PERFORMANCE METRICS</span>
            <span className="sb-tlive-panel-hint">Arahkan kursor untuk sorot metrik</span>
          </div>

          <div className="sb-tlive-bubble-field">
            {/* Sparse subtle ambient accent dots */}
            <span className="sb-tlive-ambient-dot is-dot-1" aria-hidden="true" />
            <span className="sb-tlive-ambient-dot is-dot-2" aria-hidden="true" />
            <span className="sb-tlive-ambient-dot is-dot-3" aria-hidden="true" />

            {TIKTOK_LIVE_UTS_DATA.metrics.map((metric) => {
              const isFocused = hoveredBubbleId === metric.id;
              return (
                <button
                  key={metric.id}
                  type="button"
                  onMouseEnter={() => setHoveredBubbleId(metric.id)}
                  onFocus={() => setHoveredBubbleId(metric.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredBubbleId(metric.id);
                  }}
                  aria-pressed={isFocused}
                  className={`sb-tlive-bubble is-scale-${metric.scale} is-tone-${metric.tone} ${metric.slotClass} ${
                    isFocused ? 'is-focused' : ''
                  }`}
                >
                  <strong className="sb-tlive-bubble-val">{metric.value}</strong>
                  <span className="sb-tlive-bubble-lbl">{metric.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Focused Bubble Readout */}
          <div className="sb-tlive-bubble-readout">
            <strong>{activeBubble.label}:</strong>{' '}
            <span>{activeBubble.micro}</span>
          </div>
        </section>
      </div>

      {/* Bottom 3 Supporting Insight Blocks */}
      <div className="sb-tlive-bottom-grid" onClick={stopBubble}>
        {/* BLOCK A — Live Concept & Props */}
        <article className="sb-tlive-block is-block-a">
          <div className="sb-tlive-block-head">
            <ClipboardList className="w-4 h-4 shrink-0 text-[#6B1F2B]" aria-hidden="true" />
            <h3>Block A · Live Concept &amp; Props</h3>
          </div>
          <ul className="sb-tlive-concept-list">
            <li>
              <strong>Ujian Praktik 60 Menit:</strong> Simulasi siaran langsung terstruktur @sobatbunda.ofc.
            </li>
            <li>
              <strong>Set Pink &amp; Blue + Produk:</strong> Penataan meja selaras branding dan display kemasan Momacy.
            </li>
            <li>
              <strong>Alat Makan &amp; Bando Lucu:</strong> Sendok-mangkok bayi untuk demo tekstur + aksesori host agar mudah diingat.
            </li>
          </ul>
        </article>

        {/* BLOCK B — Critical Audience Questions */}
        <article className="sb-tlive-block is-block-b">
          <div className="sb-tlive-block-head">
            <MessageSquareQuote className="w-4 h-4 shrink-0 text-[#052C65]" aria-hidden="true" />
            <h3>Block B · Critical Audience Questions</h3>
          </div>

          <div className="sb-tlive-q-wall" role="listbox" aria-label="Pertanyaan kritis penonton">
            {CRITICAL_AUDIENCE_QUESTIONS.map((item, idx) => {
              const isSelected = idx === activeQuestionIdx;
              return (
                <button
                  key={item.q}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveQuestionIdx(idx);
                  }}
                  className={`sb-tlive-q-bubble ${isSelected ? 'is-selected' : ''}`}
                >
                  {item.q}
                </button>
              );
            })}
          </div>

          <p className="sb-tlive-q-guide">
            <strong>Arah Jawaban:</strong> {activeQuestion.guide}
          </p>
        </article>

        {/* BLOCK C — Host Evaluation */}
        <article className="sb-tlive-block is-block-c">
          <div className="sb-tlive-block-head">
            <Target className="w-4 h-4 shrink-0 text-[#6B1F2B]" aria-hidden="true" />
            <h3>Block C · Host Evaluation</h3>
          </div>

          <div className="sb-tlive-eval-wrap">
            <div className="sb-tlive-eval-positive">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#5E8366]" aria-hidden="true" />
              <p>
                <strong>Kekuatan:</strong> Host komunikatif, visual selaras merek, mampu membuka interaksi &amp; menjelaskan gambaran umum produk.
              </p>
            </div>
            <div className="sb-tlive-eval-focus">
              <strong>Area Penguatan Product Knowledge:</strong>
              <span>
                Manfaat tiap varian · kesesuaian usia (6M+ vs 8M+) · objection handling · perbedaan <em>Kremesan vs Abon</em> · ketepatan jawaban gizi MPASI.
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
