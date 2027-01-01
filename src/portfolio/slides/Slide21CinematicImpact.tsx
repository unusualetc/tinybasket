import React, { useMemo } from 'react';
import { CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { TIKTOK_LIVE_RECAP, getVerifiedArticlePortfolio } from '../portfolioData';
import { HISTORICAL_LIVE_BASELINE } from '../../lib/liveChronicleTypes';
import { formatMetricShort } from '../liveChronicleEngine';
import { useLiveChronicle } from '../useLiveChronicle';
import { KeynoteModal, useCountUp, type SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './slide21Cinematic.css';

const SCENE_META = [
  { id: 0, code: '01', label: 'Consistency' },
  { id: 1, code: '02', label: 'Discovery' },
  { id: 2, code: '03', label: 'Engagement' },
  { id: 3, code: '04', label: 'Commerce' },
] as const;

function formatDurationFullId(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} menit`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} menit`;
}

/**
 * SLIDE 21/32 — THE LIVE CHRONICLE: CINEMATIC DATA REVEAL
 * Four fullscreen internal scenes controlled by presenter (no mandatory autoplay):
 *   01 Consistency (Deep Navy #092B58)
 *   02 Discovery   (Baby Blue #B5E1EF)
 *   03 Engagement  (Burgundy  #791F30)
 *   04 Commerce    (Warm Cream #FCF7E8)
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

  // Animated count-ups strictly driven by live derived values (never hardcoded)
  const animatedSessions = useCountUp(
    sessionCount,
    isActive && step === 0 && sessionCount > 0,
    triggerKey,
    950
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

  // Scene 03 proportional phase bars (Before UTS, UTS Milestone, After UTS)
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
        if (hasAnyPhaseLikes) {
          const hasValue = typeof p.likes === 'number';
          const ratio = hasValue && p.likes! > 0 ? Math.max(0.03, p.likes! / maxLikes) : 0;
          return {
            id: p.phase,
            idx,
            tone: p.tone,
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
                ? `${p.eligibleLikesSessions}/${p.sessionCount} sesi terdata`
                : 'Belum ada sesi selesai',
          };
        }

        const ratio = p.sessionCount > 0 ? Math.max(0.06, p.sessionCount / maxSessions) : 0;
        return {
          id: p.phase,
          idx,
          tone: p.tone,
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
      : isStale
      ? 'Snapshot terakhir tersimpan'
      : status === 'error'
      ? 'Koneksi server terganggu'
      : '';

  const rhythmSessions = derived.completedSessions.slice(0, 20);

  return (
    <>
      <div className={`sb-s21-stage scene-${step}`} data-scene-step={step}>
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
          {/* SCENE 01 — CONSISTENCY (Deep Navy) */}
          {step === 0 && (
            <div key={`s0-${visitEpoch}`} className="sb-s21-scene-frame is-consistency">
              <div className="sb-s21-hero-row">
                <span className="sb-s21-hero-num">
                  {sessionCount > 0 ? Math.round(animatedSessions).toLocaleString('id-ID') : '0'}
                </span>
                <span className="sb-s21-hero-unit">sesi LIVE</span>
              </div>

              <h2 className="sb-s21-headline">Showing Up.</h2>

              {totals.totalDurationMinutes !== null ? (
                <p className="sb-s21-supporting">
                  {formatDurationFullId(totals.totalDurationMinutes)} total siaran
                  {sessionCount > 0 && totals.durationSessions < sessionCount && (
                    <span className="sb-s21-supporting-sub">
                      · cakupan {totals.durationSessions}/{sessionCount} sesi
                    </span>
                  )}
                </p>
              ) : sessionCount === 0 && status !== 'loading' ? (
                <p className="sb-s21-supporting">Menunggu sesi LIVE tervalidasi.</p>
              ) : null}

              {rhythmSessions.length > 0 && (
                <div className="sb-s21-rhythm" aria-label={`${sessionCount} sesi LIVE tercatat`}>
                  {rhythmSessions.map((cs, idx) => (
                    <span
                      key={cs.session.id}
                      className={`sb-s21-rhythm-tick ${cs.session.isOfficialUtsSession ? 'is-uts' : ''}`}
                      style={{ '--t-idx': idx } as React.CSSProperties}
                      title={`${cs.displayLabel} · ${cs.session.liveTitle || 'TikTok LIVE'}`}
                    />
                  ))}
                  <span className="sb-s21-rhythm-caption">
                    {sessionCount > 20 ? `+${sessionCount - 20} sesi lainnya` : 'Setiap sesi dihitung sekali'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* SCENE 02 — DISCOVERY (Baby Blue) */}
          {step === 1 && (
            <div key={`s1-${visitEpoch}`} className="sb-s21-scene-frame is-discovery">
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
                  ? 'Tayangan kumulatif seluruh sesi — bukan penonton unik.'
                  : 'Data tayangan belum tersedia pada sesi yang tervalidasi.'}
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
          )}

          {/* SCENE 03 — ENGAGEMENT (Burgundy) */}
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

                  {likesTotal !== null && sessionCount > 0 && totals.likes.includedSessions < sessionCount && (
                    <p className="sb-s21-phase-meta">
                      Cakupan likes: {totals.likes.includedSessions}/{sessionCount} sesi selesai
                      {totals.likes.approximateIncluded ? ' · memuat nilai perkiraan (≈)' : ''}
                    </p>
                  )}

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

                {/* Animated proportional comparison bars: Before UTS · UTS Milestone · After UTS */}
                <div className="sb-s21-phase-compare" aria-label="Perbandingan fase Before UTS, UTS Milestone, dan After UTS">
                  <div className="sb-s21-phase-head">
                    Perbandingan Fase · {phaseBars.mode === 'likes' ? 'Proporsi Likes' : 'Proporsi Sesi'}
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
                          className={`sb-s21-phase-fill is-${row.tone}`}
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

          {/* SCENE 04 — COMMERCE (Warm Cream) */}
          {step === 3 && (
            <div key={`s3-${visitEpoch}`} className="sb-s21-scene-frame is-commerce">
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
                  : 'Menunggu bukti sesi LIVE dengan data penjualan.'}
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
                Data interaksi (likes, komentar, tayangan) dan data transaksi dicatat terpisah dari bukti resmi — slide ini tidak mengasumsikan konversi langsung antara keduanya.
              </p>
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
