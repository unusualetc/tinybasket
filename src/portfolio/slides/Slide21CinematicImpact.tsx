import React, { useMemo } from 'react';
import { CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { TIKTOK_LIVE_RECAP, getVerifiedArticlePortfolio } from '../portfolioData';
import { HISTORICAL_LIVE_BASELINE } from '../../lib/liveChronicleTypes';
import { formatMetricShort } from '../liveChronicleEngine';
import { useLiveChronicle, type LiveChronicleFetchStatus } from '../useLiveChronicle';
import { KeynoteModal, useCountUp, type SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './slide21Cinematic.css';

const SCENE_META = [
  { id: 0, code: '01', label: 'Consistency' },
  { id: 1, code: '02', label: 'Discovery' },
  { id: 2, code: '03', label: 'Engagement' },
  { id: 3, code: '04', label: 'Commerce' },
] as const;

type PhaseKey = 'before_uts' | 'uts_milestone' | 'after_uts';

const PHASE_TONE_CLASS: Record<PhaseKey, string> = {
  before_uts: 'is-blue',
  uts_milestone: 'is-pink',
  after_uts: 'is-cream',
};

function formatDurationFullId(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} menit`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} menit`;
}

function getMissingDataCopy(
  status: LiveChronicleFetchStatus,
  sessionCount: number,
  metricContext: 'sessions' | 'views' | 'likes' | 'commerce'
): string {
  if (status === 'loading' && sessionCount === 0) {
    return 'Memuat data sesi LIVE dari server...';
  }
  if (status === 'error' && sessionCount === 0) {
    return 'Gagal memuat data dari server. Silakan coba muat ulang.';
  }
  if (status === 'unconfigured' && sessionCount === 0) {
    return 'Penyimpanan bukti LIVE belum dikonfigurasi.';
  }
  if (sessionCount === 0) {
    if (metricContext === 'views') return 'Belum ada sesi LIVE tervalidasi untuk menampilkan tayangan.';
    if (metricContext === 'likes') return 'Belum ada sesi LIVE tervalidasi untuk menampilkan likes.';
    if (metricContext === 'commerce') return 'Belum ada sesi LIVE tervalidasi dengan data penjualan.';
    return 'Belum ada sesi LIVE tervalidasi yang diunggah.';
  }
  if (metricContext === 'views') return 'Data tayangan belum tersedia pada sesi yang tervalidasi.';
  if (metricContext === 'likes') return 'Data likes belum tersedia pada sesi yang tervalidasi.';
  if (metricContext === 'commerce') return `Belum ada laporan transaksi pada ${sessionCount} sesi selesai yang tercatat.`;
  return 'Durasi siaran belum tercatat pada sesi yang tervalidasi.';
}

/** Minimalist isometric shipping package illustration (NOT transaction proof) */
const EditorialPackageIllustration: React.FC = () => (
  <svg
    className="sb-s21-pkg-svg"
    viewBox="0 0 360 310"
    fill="none"
    role="img"
    aria-label="Ilustrasi kemasan pengiriman SobatBunda — bukan bukti transaksi aktual"
  >
    <defs>
      <linearGradient id="s21BoxTop" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFBF2" />
        <stop offset="100%" stopColor="#F5E5C8" />
      </linearGradient>
      <linearGradient id="s21BoxLeft" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#F2DFBE" />
        <stop offset="100%" stopColor="#E5CCA2" />
      </linearGradient>
      <linearGradient id="s21BoxRight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E7CFA7" />
        <stop offset="100%" stopColor="#D6B587" />
      </linearGradient>
      <linearGradient id="s21Tape" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FBD1D4" />
        <stop offset="100%" stopColor="#F4AEB4" />
      </linearGradient>
      <radialGradient id="s21FloorShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#6B1F2B" stopOpacity="0.22" />
        <stop offset="65%" stopColor="#092B58" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#092B58" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Soft ambient spotlight ring behind package */}
    <circle cx="180" cy="148" r="118" fill="#FCC4C4" opacity="0.22" />
    <circle cx="180" cy="148" r="88" fill="#FFFFFF" opacity="0.46" />

    {/* Grounded editorial contact shadow */}
    <ellipse cx="182" cy="256" rx="118" ry="22" fill="url(#s21FloorShadow)" />

    {/* Box geometry */}
    <g className="sb-s21-pkg-body">
      {/* Top face */}
      <polygon points="180,62 292,112 180,164 68,112" fill="url(#s21BoxTop)" />
      {/* Left face */}
      <polygon points="68,112 180,164 180,250 68,196" fill="url(#s21BoxLeft)" />
      {/* Right face */}
      <polygon points="292,112 180,164 180,250 292,196" fill="url(#s21BoxRight)" />

      {/* Center seam on top */}
      <line x1="124" y1="87" x2="236" y2="138" stroke="#C8A679" strokeWidth="1.5" opacity="0.55" />

      {/* Soft pink SobatBunda packing tape */}
      <polygon points="159,72 201,91 201,154 159,135" fill="url(#s21Tape)" opacity="0.95" />
      <polygon points="159,154 180,164 180,214 159,204" fill="#F2AEB5" opacity="0.92" />

      {/* Baby blue shipping label on right face */}
      <polygon points="204,174 268,144 268,186 204,216" fill="#CBEAF7" stroke="#092B58" strokeWidth="1.2" strokeOpacity="0.22" />
      <line x1="214" y1="181" x2="246" y2="166" stroke="#092B58" strokeWidth="2.5" strokeLinecap="round" opacity="0.72" />
      <line x1="214" y1="191" x2="256" y2="171" stroke="#092B58" strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
      <line x1="214" y1="199" x2="238" y2="188" stroke="#791F30" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />

      {/* Minimal burgundy seal badge on left face */}
      <circle cx="122" cy="182" r="22" fill="#791F30" />
      <circle cx="122" cy="182" r="17" fill="none" stroke="#FFF7E8" strokeWidth="1.2" opacity="0.55" />
      {/* Gentle SobatBunda smile mark */}
      <circle cx="116" cy="178" r="1.8" fill="#FFF7E8" />
      <circle cx="128" cy="178" r="1.8" fill="#FFF7E8" />
      <path d="M114.5 184.5C116.8 189.2 127.2 189.2 129.5 184.5" stroke="#FFF7E8" strokeWidth="2.2" strokeLinecap="round" />

      {/* Subtle box edge highlight */}
      <polyline points="68,112 180,164 292,112" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.65" />
      <line x1="180" y1="164" x2="180" y2="250" stroke="#B69062" strokeWidth="1.2" opacity="0.45" />
    </g>

    {/* Two minimal pastel accent diamonds */}
    <path d="M298 78 L302 86 L310 90 L302 94 L298 102 L294 94 L286 90 L294 86 Z" fill="#FCC4C4" className="sb-s21-pkg-spark" />
    <path d="M56 142 L59 148 L65 151 L59 154 L56 160 L53 154 L47 151 L53 148 Z" fill="#BCE4F4" className="sb-s21-pkg-spark is-d2" />
  </svg>
);

/**
 * SLIDE 21/32 — THE LIVE CHRONICLE: CINEMATIC DATA REVEAL
 * Four distinct fullscreen storytelling scenes controlled by presenter (no mandatory autoplay):
 *   01 Consistency — Cinematic Timeline (Midnight Navy)
 *   02 Discovery   — Broadcast Expansion (Baby Blue)
 *   03 Engagement  — Dynamic Data Reveal (Deep Burgundy)
 *   04 Commerce    — Editorial Product Showcase (Warm Cream + Soft Pink)
 */
export const Slide21CinematicImpact: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
  activeStep = 0,
  onSelectStep,
}) => {
  const [ledgerOpen, setLedgerOpen] = useSyncedState<boolean>('ledgerOpen', false);
  const { status, derived, isStale, errorMessage, refresh } = useLiveChronicle();

  const step = Math.max(0, Math.min(3, Math.floor(activeStep)));
  const triggerKey = visitEpoch * 10 + step;
  const totals = derived.totals;
  const sessionCount = totals.sessionCount;

  // Distinguish genuinely validated zero vs loading/error/unconfigured/empty
  const hasSessionCount = status === 'ready' || sessionCount > 0;
  const totalDuration = totals.totalDurationMinutes;

  // Animated count-ups strictly driven by live derived values (never hardcoded)
  const animatedSessions = useCountUp(
    sessionCount,
    isActive && step === 0 && sessionCount > 0,
    triggerKey,
    950
  );

  const animatedDurationMinutes = useCountUp(
    totalDuration ?? 0,
    isActive && step === 0 && totalDuration !== null && totalDuration > 0,
    triggerKey,
    1100
  );

  const viewsTotal = totals.views.total;
  const animatedViews = useCountUp(
    viewsTotal ?? 0,
    isActive && step === 1 && viewsTotal !== null && viewsTotal > 0,
    triggerKey,
    1200
  );

  const likesTotal = totals.likes.total;
  const animatedLikes = useCountUp(
    likesTotal ?? 0,
    isActive && step === 2 && likesTotal !== null && likesTotal > 0,
    triggerKey,
    1300
  );

  const unitsTotal = totals.unitsSold.total;
  const animatedUnits = useCountUp(
    unitsTotal ?? 0,
    isActive && step === 3 && unitsTotal !== null && unitsTotal > 0,
    triggerKey,
    1050
  );

  const publishedCount = useMemo(
    () => getVerifiedArticlePortfolio(liveArticles).length,
    [liveArticles]
  );

  // Scene 01 — Group validated LIVE sessions by Before UTS / UTS Milestone / After UTS
  const timelineGroups = useMemo(() => {
    const order: PhaseKey[] = ['before_uts', 'uts_milestone', 'after_uts'];
    const labels: Record<PhaseKey, string> = {
      before_uts: 'Before UTS',
      uts_milestone: 'UTS Milestone',
      after_uts: 'After UTS',
    };
    return order.map((phaseKey) => {
      const sessions = derived.completedSessions.filter((cs) => cs.session.phase === phaseKey);
      return {
        phase: phaseKey,
        label: labels[phaseKey],
        toneClass: PHASE_TONE_CLASS[phaseKey],
        sessions,
      };
    });
  }, [derived.completedSessions]);

  // Flat session index for sequential marker reveal across the timeline
  const markerDelayMap = useMemo(() => {
    const map = new Map<string, number>();
    let cursor = 0;
    for (const group of timelineGroups) {
      for (const cs of group.sessions) {
        map.set(cs.session.id, cursor++);
      }
    }
    return map;
  }, [timelineGroups]);

  // Scene 02 optional supporting discovery metrics (hide null, keep verified 0)
  const discoveryExtras = useMemo(() => {
    const items: Array<{ label: string; value: string; coverage: string | null }> = [];
    if (totals.uniqueViewers.total !== null) {
      items.push({
        label: 'penonton unik',
        value: formatMetricShort(
          'uniqueViewers',
          totals.uniqueViewers.total,
          totals.uniqueViewers.approximateIncluded ? 'approximate' : 'exact'
        ),
        coverage:
          sessionCount > 0 && totals.uniqueViewers.includedSessions < sessionCount
            ? `${totals.uniqueViewers.includedSessions}/${sessionCount} sesi`
            : null,
      });
    }
    if (totals.liveImpressions.total !== null) {
      items.push({
        label: 'impresi siaran',
        value: formatMetricShort(
          'liveImpressions',
          totals.liveImpressions.total,
          totals.liveImpressions.approximateIncluded ? 'approximate' : 'exact'
        ),
        coverage:
          sessionCount > 0 && totals.liveImpressions.includedSessions < sessionCount
            ? `${totals.liveImpressions.includedSessions}/${sessionCount} sesi`
            : null,
      });
    }
    return items;
  }, [totals.uniqueViewers, totals.liveImpressions, sessionCount]);

  // Scene 03 supporting engagement metrics (strictly hide null, keep verified 0)
  const engagementSupport = useMemo(() => {
    const candidates = [
      { key: 'comments' as const, label: 'komentar', metric: totals.comments },
      { key: 'newFollowers' as const, label: 'pengikut baru', metric: totals.newFollowers },
      { key: 'diamonds' as const, label: 'diamonds', metric: totals.diamonds },
    ];
    return candidates
      .filter((c) => c.metric.total !== null)
      .map((c) => ({
        key: c.key,
        label: c.label,
        value: formatMetricShort(
          c.key,
          c.metric.total,
          c.metric.approximateIncluded ? 'approximate' : 'exact'
        ),
        coverage:
          sessionCount > 0 && c.metric.includedSessions < sessionCount
            ? `${c.metric.includedSessions}/${sessionCount} sesi`
            : null,
      }));
  }, [totals.comments, totals.newFollowers, totals.diamonds, sessionCount]);

  // Scene 03 proportional horizontal bars (Before UTS = baby blue, UTS Milestone = soft pink, After UTS = cream)
  const phaseBars = useMemo(() => {
    const hasAnyPhaseLikes = derived.phases.some((p) => p.likes !== null);
    const maxLikes = Math.max(
      1,
      ...derived.phases.map((p) => (typeof p.likes === 'number' && p.likes > 0 ? p.likes : 0))
    );
    const maxSessions = Math.max(1, ...derived.phases.map((p) => p.sessionCount));

    return {
      mode: hasAnyPhaseLikes ? ('likes' as const) : ('sessions' as const),
      rows: derived.phases.map((p, idx) => {
        const toneClass = PHASE_TONE_CLASS[p.phase as PhaseKey] || 'is-blue';
        if (hasAnyPhaseLikes) {
          const hasValue = typeof p.likes === 'number';
          const ratio = hasValue && p.likes! > 0 ? Math.max(0.03, p.likes! / maxLikes) : 0;
          return {
            id: p.phase,
            idx,
            toneClass,
            label: p.label,
            ratio,
            displayValue: hasValue
              ? `${formatMetricShort('likes', p.likes, p.likesApproximate ? 'approximate' : 'exact')} likes`
              : p.sessionCount > 0
              ? 'Belum lengkap'
              : '—',
            isEmpty: !hasValue,
            meta:
              p.sessionCount > 0
                ? `${p.eligibleLikesSessions}/${p.sessionCount} sesi tervalidasi`
                : 'Belum ada sesi selesai',
          };
        }

        const ratio = p.sessionCount > 0 ? Math.max(0.06, p.sessionCount / maxSessions) : 0;
        return {
          id: p.phase,
          idx,
          toneClass,
          label: p.label,
          ratio,
          displayValue: p.sessionCount > 0 ? `${p.sessionCount} sesi` : '—',
          isEmpty: p.sessionCount === 0,
          meta: p.sessionCount > 0 ? 'Data likes fase belum lengkap' : 'Belum ada sesi selesai',
        };
      }),
    };
  }, [derived.phases]);

  // Scene 04 commerce supporting metrics (hide unavailable, keep verified 0)
  const commerceMetrics = useMemo(() => {
    const candidates = [
      { key: 'orders' as const, label: 'pesanan', metric: totals.orders },
      { key: 'productClicks' as const, label: 'klik produk', metric: totals.productClicks },
      { key: 'gmvIdr' as const, label: 'GMV bruto', metric: totals.gmvIdr },
    ];
    return candidates
      .filter((c) => c.metric.total !== null)
      .map((c) => ({
        key: c.key,
        label: c.label,
        value: formatMetricShort(
          c.key,
          c.metric.total,
          c.metric.approximateIncluded ? 'approximate' : 'exact'
        ),
        coverage:
          sessionCount > 0
            ? `${c.metric.includedSessions}/${sessionCount} sesi`
            : null,
      }));
  }, [totals.orders, totals.productClicks, totals.gmvIdr, sessionCount]);

  const maxSalesCoverage = Math.max(
    totals.unitsSold.includedSessions,
    totals.orders.includedSessions,
    totals.productClicks.includedSessions,
    totals.gmvIdr.includedSessions
  );

  // Audit Sumber Data ledger (preserves separation between live sessions and historical baseline)
  const ledger = [
    {
      layer: 'LIVE Chronicle (Otomatis dari Bukti)',
      ready:
        sessionCount > 0
          ? `${sessionCount} sesi selesai · ${likesTotal !== null ? `${formatMetricShort('likes', likesTotal, totals.likes.approximateIncluded ? 'approximate' : 'exact')} likes` : 'Likes belum tersedia'} · ${totals.validatedSessionCount} tervalidasi`
          : status === 'loading'
          ? 'Sedang memuat snapshot sesi LIVE...'
          : status === 'error'
          ? 'Gagal memuat snapshot dari server'
          : status === 'unconfigured'
          ? 'Penyimpanan bukti LIVE belum dikonfigurasi'
          : 'Belum ada sesi terproses dari penyimpanan bukti',
      pending: 'Peak viewers, avg watch time & demografi tidak dijumlahkan/dirata-rata lintas sesi',
    },
    {
      layer: 'Rekap Tim Historis (Terpisah)',
      ready: `${HISTORICAL_LIVE_BASELINE.sessions} sesi · ${HISTORICAL_LIVE_BASELINE.totalLikes.toLocaleString('id-ID')} likes (${HISTORICAL_LIVE_BASELINE.period})`,
      pending: 'Disimpan terpisah dari hitungan otomatis per sesi untuk mencegah penghitungan ganda',
    },
    {
      layer: 'Organic SEO & Blog Content',
      ready: `${publishedCount} Artikel Terbit + Dynamic XML Sitemap + Prerender`,
      pending: 'Impressions, Organic Clicks & posisi pencarian dievaluasi pasca-rilis',
    },
    {
      layer: 'Paid Media (TikTok Ads Only)',
      ready: 'Rencana 3 sudut kreatif TikTok Ads (tanpa Google Ads)',
      pending: 'Spend, CTR, CPC & ROAS menunggu ekspor resmi TikTok Ads',
    },
  ];

  const activeMeta = SCENE_META[step] || SCENE_META[0];
  const statusText =
    status === 'loading' && sessionCount === 0
      ? 'Memuat data sesi LIVE...'
      : status === 'unconfigured' && sessionCount === 0
      ? 'Belum dikonfigurasi'
      : status === 'empty' && sessionCount === 0
      ? 'Menunggu data bukti'
      : isStale
      ? 'Snapshot terakhir tersimpan'
      : status === 'error'
      ? 'Koneksi server terganggu'
      : '';

  return (
    <>
      <div
        className={`sb-s21-stage scene-${step}`}
        data-scene-step={step}
        data-live={isActive ? 'true' : 'false'}
      >
        {/* Ambient phase-specific cinematic lighting layer */}
        <div className="sb-s21-ambient" aria-hidden="true" />

        {/* Minimalist hairline progress bar */}
        <div className="sb-s21-top-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${(step + 1) / 4})` }} />
        </div>

        {/* Quiet architectural framing rules */}
        <div className="sb-s21-grid-lines" aria-hidden="true">
          <i />
          <i />
        </div>

        {/* Top scene eyebrow & optional sync refresh */}
        <header className="sb-s21-meta">
          <div className="sb-s21-eyebrow">
            <span>{activeMeta.code} / 04</span>
            <span className="sb-s21-eyebrow-sep">—</span>
            <span>{activeMeta.label}</span>
            <span className="sb-s21-eyebrow-sep">·</span>
            <span className="sb-s21-eyebrow-period">{derived.periodLabel}</span>
          </div>

          <div className="sb-s21-meta-right">
            {statusText && <span>{statusText}</span>}
            {(isStale || status === 'error') && (
              <button
                type="button"
                className="sb-s21-refresh-btn"
                data-interactive="true"
                onClick={(e) => {
                  e.stopPropagation();
                  refresh();
                }}
                title={errorMessage || 'Muat ulang data LIVE Chronicle'}
              >
                <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Muat ulang</span>
              </button>
            )}
          </div>
        </header>

        {/* Central kinetic scene theater */}
        <div className="sb-s21-center">
          {/* FASE 01 — CONSISTENCY: Cinematic Timeline (Midnight Navy) */}
          {step === 0 && (
            <div key={`s0-${visitEpoch}`} className="sb-s21-scene-frame is-consistency">
              <div className="sb-s21-consistency-grid">
                <div className="sb-s21-consistency-left">
                  <div className="sb-s21-hero-row">
                    <span className={`sb-s21-hero-num ${!hasSessionCount ? 'is-empty' : ''}`}>
                      {hasSessionCount
                        ? Math.round(animatedSessions).toLocaleString('id-ID')
                        : '—'}
                    </span>
                    {hasSessionCount && <span className="sb-s21-hero-unit">sesi LIVE</span>}
                  </div>

                  <h2 className="sb-s21-headline">Showing Up.</h2>

                  {totalDuration !== null ? (
                    <p className="sb-s21-supporting">
                      {formatDurationFullId(animatedDurationMinutes)} total siaran
                      {sessionCount > 0 && totals.durationSessions < sessionCount && (
                        <span className="sb-s21-supporting-sub">
                          · cakupan {totals.durationSessions}/{sessionCount} sesi
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="sb-s21-supporting is-muted">
                      {getMissingDataCopy(status, sessionCount, 'sessions')}
                    </p>
                  )}
                </div>

                {/* Horizontal Grouped Timeline: Before UTS · UTS Milestone · After UTS */}
                <div
                  className="sb-s21-timeline-panel"
                  aria-label="Linimasa sesi LIVE dikelompokkan berdasarkan Before UTS, UTS Milestone, dan After UTS"
                >
                  <div className="sb-s21-timeline-head">
                    Linimasa Sesi Tervalidasi
                  </div>

                  <div className="sb-s21-timeline-rail-wrap">
                    <div className="sb-s21-timeline-axis" aria-hidden="true" />
                    <div className="sb-s21-timeline-groups">
                      {timelineGroups.map((group) => (
                        <div key={group.phase} className={`sb-s21-tl-group ${group.toneClass}`}>
                          <div className="sb-s21-tl-markers">
                            {group.sessions.length > 0 ? (
                              group.sessions.map((cs) => {
                                const orderIdx = markerDelayMap.get(cs.session.id) ?? 0;
                                return (
                                  <span
                                    key={cs.session.id}
                                    className={`sb-s21-tl-node ${group.toneClass} ${cs.session.isOfficialUtsSession ? 'is-uts-pin' : ''}`}
                                    style={{ '--m-idx': orderIdx } as React.CSSProperties}
                                    title={`${cs.displayLabel} · ${cs.dateLabel} · ${cs.session.liveTitle || 'TikTok LIVE'}`}
                                  />
                                );
                              })
                            ) : (
                              <span className="sb-s21-tl-empty-dash" aria-hidden="true" />
                            )}
                          </div>
                          <div className="sb-s21-tl-meta">
                            <span className="sb-s21-tl-label">{group.label}</span>
                            <span className="sb-s21-tl-count">
                              {group.sessions.length > 0
                                ? `${group.sessions.length} sesi`
                                : hasSessionCount
                                ? '0 sesi'
                                : 'Menunggu data'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="sb-s21-timeline-caption">
                    {sessionCount > 0
                      ? 'Setiap titik mewakili 1 sesi LIVE selesai yang unik & tervalidasi.'
                      : status === 'loading'
                      ? 'Sedang memeriksa daftar sesi tervalidasi...'
                      : 'Titik sesi akan muncul otomatis setelah bukti siaran diproses.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* FASE 02 — DISCOVERY: Broadcast Expansion (Baby Blue) */}
          {step === 1 && (
            <div key={`s1-${visitEpoch}`} className="sb-s21-scene-frame is-discovery">
              <div className="sb-s21-discovery-grid">
                <div className="sb-s21-discovery-left">
                  <div className="sb-s21-hero-row">
                    <span className={`sb-s21-hero-num ${viewsTotal === null ? 'is-empty' : ''}`}>
                      {viewsTotal !== null
                        ? `${totals.views.approximateIncluded ? '≈ ' : ''}${Math.round(animatedViews).toLocaleString('id-ID')}`
                        : '—'}
                    </span>
                    {viewsTotal !== null && <span className="sb-s21-hero-unit">tayangan</span>}
                  </div>

                  <h2 className="sb-s21-headline">Reaching More.</h2>

                  <p className="sb-s21-supporting">
                    {viewsTotal !== null
                      ? 'Total Views adalah jumlah tayangan kumulatif seluruh sesi — bukan penonton unik.'
                      : getMissingDataCopy(status, sessionCount, 'views')}
                    {viewsTotal !== null && sessionCount > 0 && totals.views.includedSessions < sessionCount && (
                      <span className="sb-s21-supporting-sub">
                        · cakupan {totals.views.includedSessions}/{sessionCount} sesi
                      </span>
                    )}
                  </p>

                  {discoveryExtras.length > 0 && (
                    <div className="sb-s21-inline-metrics">
                      {discoveryExtras.map((item) => (
                        <div key={item.label} className="sb-s21-inline-metric">
                          <strong>{item.value}</strong>
                          <span>
                            {item.label}
                            {item.coverage ? ` (${item.coverage})` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3 Layered Perspective Play Symbols (Burgundy, Soft Pink, Cream) — Broadcast Metaphor */}
                <div className="sb-s21-broadcast-visual" aria-hidden="true">
                  <div className="sb-s21-play-stack">
                    {/* Back layer — Cream */}
                    <svg className="sb-s21-play-layer is-cream" viewBox="0 0 120 120" fill="none">
                      <rect x="6" y="6" width="108" height="108" rx="30" fill="#FCF7E8" />
                      <path d="M47 36L85 60L47 84V36Z" fill="#092B58" opacity="0.16" />
                    </svg>
                    {/* Middle layer — Soft Pink */}
                    <svg className="sb-s21-play-layer is-pink" viewBox="0 0 120 120" fill="none">
                      <rect x="6" y="6" width="108" height="108" rx="30" fill="#FCC4C4" />
                      <path d="M47 36L85 60L47 84V36Z" fill="#791F30" opacity="0.32" />
                    </svg>
                    {/* Front hero layer — Burgundy */}
                    <svg className="sb-s21-play-layer is-burgundy" viewBox="0 0 120 120" fill="none">
                      <rect x="6" y="6" width="108" height="108" rx="30" fill="#791F30" />
                      <path d="M47 36L85 60L47 84V36Z" fill="#FCF7E8" />
                    </svg>
                  </div>
                  <span className="sb-s21-visual-caption">
                    Metafora ekspansi siaran — bukan jumlah penonton
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* FASE 03 — ENGAGEMENT: Dynamic Data Reveal (Deep Burgundy) */}
          {step === 2 && (
            <div key={`s2-${visitEpoch}`} className="sb-s21-scene-frame is-engagement">
              <div className="sb-s21-engagement-grid">
                <div className="sb-s21-engagement-left">
                  <div className="sb-s21-hero-row">
                    <span className={`sb-s21-hero-num ${likesTotal === null ? 'is-empty' : ''}`}>
                      {likesTotal !== null
                        ? `${totals.likes.approximateIncluded ? '≈ ' : ''}${Math.round(animatedLikes).toLocaleString('id-ID')}`
                        : '—'}
                    </span>
                    {likesTotal !== null && <span className="sb-s21-hero-unit">likes</span>}
                  </div>

                  <h2 className="sb-s21-headline">Making an Impact.</h2>

                  {likesTotal === null ? (
                    <p className="sb-s21-phase-meta">
                      {getMissingDataCopy(status, sessionCount, 'likes')}
                    </p>
                  ) : sessionCount > 0 && totals.likes.includedSessions < sessionCount ? (
                    <p className="sb-s21-phase-meta">
                      Cakupan likes: {totals.likes.includedSessions}/{sessionCount} sesi selesai
                      {totals.likes.approximateIncluded ? ' · memuat nilai perkiraan (≈)' : ''}
                    </p>
                  ) : null}

                  {engagementSupport.length > 0 && (
                    <dl className="sb-s21-support-strip" aria-label="Metrik pendukung engagement">
                      {engagementSupport.map((item, idx) => (
                        <div
                          key={item.key}
                          className="sb-s21-support-stat"
                          style={{ '--s-idx': idx } as React.CSSProperties}
                        >
                          <dt>{item.label}</dt>
                          <dd>{item.value}</dd>
                          {item.coverage && <small>{item.coverage}</small>}
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                {/* Proportional horizontal bar chart: Before UTS · UTS Milestone · After UTS */}
                <div className="sb-s21-phase-compare" aria-label="Perbandingan fase Before UTS, UTS Milestone, dan After UTS">
                  <div className="sb-s21-phase-head">
                    {phaseBars.mode === 'likes'
                      ? 'Likes Kumulatif per Fase'
                      : 'Jumlah Sesi per Fase'}
                  </div>

                  {phaseBars.rows.map((row) => (
                    <div
                      key={row.id}
                      className="sb-s21-phase-row"
                      style={{ '--p-idx': row.idx } as React.CSSProperties}
                    >
                      <div className="sb-s21-phase-label-row">
                        <span className="sb-s21-phase-name">{row.label}</span>
                        <span className={`sb-s21-phase-value ${row.isEmpty ? 'is-empty' : ''}`}>
                          {row.displayValue}
                        </span>
                      </div>
                      <div className="sb-s21-phase-track">
                        <span
                          className={`sb-s21-phase-fill ${row.toneClass}`}
                          style={{ '--bar-ratio': row.ratio } as React.CSSProperties}
                        />
                      </div>
                      <span className="sb-s21-phase-meta">{row.meta}</span>
                    </div>
                  ))}

                  {derived.pendingUtsConfigCount > 0 && (
                    <p className="sb-s21-pending-note">
                      {derived.pendingUtsConfigCount} sesi selesai menunggu penentuan sesi resmi UTS.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* FASE 04 — COMMERCE: Editorial Product Showcase (Warm Cream + Soft Pink) */}
          {step === 3 && (
            <div key={`s3-${visitEpoch}`} className="sb-s21-scene-frame is-commerce">
              <div className="sb-s21-commerce-grid">
                <div className="sb-s21-commerce-left">
                  <div className="sb-s21-hero-row">
                    <span className={`sb-s21-hero-num ${unitsTotal === null ? 'is-empty' : ''}`}>
                      {unitsTotal !== null
                        ? `${totals.unitsSold.approximateIncluded ? '≈ ' : ''}${Math.round(animatedUnits).toLocaleString('id-ID')}`
                        : '—'}
                    </span>
                    {unitsTotal !== null && <span className="sb-s21-hero-unit">unit terjual</span>}
                  </div>

                  <h2 className="sb-s21-headline">Turning Interaction Into Action.</h2>

                  <p className="sb-s21-supporting">
                    {sessionCount > 0
                      ? maxSalesCoverage > 0
                        ? `Cakupan data penjualan tersedia pada ${maxSalesCoverage}/${sessionCount} sesi selesai.`
                        : `Belum ada laporan transaksi pada ${sessionCount} sesi selesai yang tercatat.`
                      : getMissingDataCopy(status, sessionCount, 'commerce')}
                  </p>

                  {commerceMetrics.length > 0 && (
                    <dl className="sb-s21-commerce-strip" aria-label="Cakupan metrik penjualan LIVE">
                      {commerceMetrics.map((item, idx) => (
                        <div
                          key={item.key}
                          className="sb-s21-commerce-stat"
                          style={{ '--c-idx': idx } as React.CSSProperties}
                        >
                          <dt>{item.label}</dt>
                          <dd>{item.value}</dd>
                          {item.coverage && <small>Cakupan: {item.coverage}</small>}
                        </div>
                      ))}
                    </dl>
                  )}

                  <p className="sb-s21-honesty-note">
                    Data interaksi (likes, komentar, tayangan) dan data transaksi dicatat terpisah — slide ini tidak mengasumsikan konversi langsung antara keduanya.
                  </p>
                </div>

                {/* Minimalist Shipping Package Illustration (Not Transaction Proof) */}
                <figure className="sb-s21-pkg-showcase">
                  <EditorialPackageIllustration />
                  <figcaption className="sb-s21-pkg-caption">
                    Ilustrasi kemasan — bukan bukti transaksi aktual.
                  </figcaption>
                </figure>
              </div>
            </div>
          )}
        </div>

        {/* Bottom minimalist 01 — 04 progress indicator + quiet Audit Sumber Data */}
        <footer className="sb-s21-footer">
          <nav
            className="sb-s21-stepper"
            aria-label="Navigasi scene Slide 21"
            data-interactive="true"
          >
            {SCENE_META.map((item, idx) => (
              <React.Fragment key={item.id}>
                <button
                  type="button"
                  className="sb-s21-step-btn"
                  aria-current={step === item.id ? 'step' : undefined}
                  aria-label={`Scene ${item.code}: ${item.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectStep?.(item.id);
                  }}
                >
                  <span>{item.code}</span>
                  <span className="sb-s21-step-label">{item.label}</span>
                </button>
                {idx < SCENE_META.length - 1 && (
                  <span
                    className={`sb-s21-step-rule ${step > idx ? 'is-filled' : ''}`}
                    aria-hidden="true"
                  >
                    <span />
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>

          <button
            type="button"
            className="sb-s21-audit-btn"
            data-interactive="true"
            onClick={(e) => {
              e.stopPropagation();
              setLedgerOpen(true);
            }}
          >
            Audit Sumber Data ↗
          </button>
        </footer>
      </div>

      {/* Existing Data Integrity Audit Modal */}
      <KeynoteModal
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        kicker="Data Source Integrity"
        title="Pemisahan Bukti Per Sesi, Rekap Historis & Penjualan"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-[#2B1B1B]/85 leading-relaxed">
            {TIKTOK_LIVE_RECAP.disclaimer} Slide utama hanya menampilkan akumulasi dari sesi selesai yang unik dan tervalidasi. Angka rekap tim historis ({HISTORICAL_LIVE_BASELINE.period}) disimpan terpisah dan tidak pernah dijumlahkan ulang ke dalam total per sesi.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#6B1F2B]/20 text-[11px] uppercase text-[#6B1F2B]">
                  <th className="py-2 px-2.5">Lapisan Kanal</th>
                  <th className="py-2 px-2.5">Data Tercatat</th>
                  <th className="py-2 px-2.5">Batas &amp; Catatan Integritas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6B1F2B]/12">
                {ledger.map((row) => (
                  <tr key={row.layer} className="align-top">
                    <td className="py-2.5 px-2.5 font-bold text-[#052C65]">{row.layer}</td>
                    <td className="py-2.5 px-2.5 text-xs text-[#2D6E26] font-semibold">
                      <span className="inline-flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{row.ready}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-xs text-[#6B1F2B] font-semibold">
                      <span className="inline-flex items-start gap-1.5">
                        <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{row.pending}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </KeynoteModal>
    </>
  );
};
