import React, { useEffect, useRef, useState } from 'react';
import { useSyncedState } from '../SlideSyncContext';
import {
  AlertTriangle,
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  FileImage,
  Maximize2,
  ShieldCheck,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LIVE_METRIC_DEFINITIONS, type LiveMetricKey } from '../../lib/liveChronicleTypes';
import {
  ACADEMIC_UTS_REQUIREMENT_MINUTES,
  formatDurationMinutes,
  formatMetricShort,
  getPresentationPhaseLabel,
  getPresentationQualityLabel,
  type LiveEnrichedSession,
} from '../liveChronicleEngine';
import './liveChronicle.css';

/**
 * Safely renders an authentic image asset with resilient fallback.
 * Never shows broken image icons and preserves original proportions.
 */
export const LiveEvidenceProbeImg: React.FC<{
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}> = ({ src, alt, className, fallback }) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'missing'>(
    src ? 'loading' : 'missing'
  );

  useEffect(() => {
    if (!src) {
      setStatus('missing');
      return;
    }
    setStatus('loading');
    let active = true;
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => {
      if (active) setStatus(probe.naturalWidth > 0 ? 'loaded' : 'missing');
    };
    probe.onerror = () => {
      if (active) setStatus('missing');
    };
    probe.src = src;
    return () => {
      active = false;
      probe.onload = null;
      probe.onerror = null;
    };
  }, [src]);

  if (src && status === 'loaded') {
    return <img src={src} alt={alt} referrerPolicy="no-referrer" className={className} />;
  }

  return <>{fallback}</>;
};

const PASSPORT_METRIC_ORDER: LiveMetricKey[] = [
  'views',
  'uniqueViewers',
  'likes',
  'comments',
  'shares',
  'peakConcurrentViewers',
  'avgWatchSeconds',
  'newFollowers',
  'liveImpressions',
  'liveGifts',
  'diamonds',
  'productImpressions',
  'productClicks',
  'orders',
  'unitsSold',
  'gmvIdr',
];

const PASSPORT_METRIC_LABELS: Partial<Record<LiveMetricKey, string>> = {
  views: 'Tayangan',
  uniqueViewers: 'Penonton Unik',
  peakConcurrentViewers: 'Puncak Penonton',
  avgWatchSeconds: 'Rata-rata Waktu Tonton',
  newFollowers: 'Pengikut Baru',
  shares: 'Dibagikan',
};

const EVIDENCE_TYPE_LABELS: Record<string, string> = {
  live_streams_history: 'Riwayat LIVE Analytics',
  live_analysis_overview: 'Ringkasan LIVE analysis',
  key_metrics_viewership: 'Metrik Penonton',
  key_metrics_engagement: 'Metrik Interaksi',
  key_metrics_diamonds: 'Metrik Diamonds',
  live_center_screenshot: 'Ringkasan Pasca-LIVE',
  live_analytics_commerce: 'Analitik Produk & GMV',
  audience_demographics: 'Demografi Audiens',
  broadcast_photo: 'Dokumentasi Siaran',
  redacted_copy: 'Salinan Aman Publik',
  unknown: 'Bukti Sesi',
};

export interface LivePerformancePassportProps {
  enriched: LiveEnrichedSession | null;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

export const LivePerformancePassport: React.FC<LivePerformancePassportProps> = ({
  enriched,
  onClose,
  returnFocusRef,
}) => {
  const [evidenceIdx, setEvidenceIdx] = useSyncedState<number>('passportEvidenceIdx', 0);
  const [zoomOpen, setZoomOpen] = useSyncedState<boolean>('passportZoomOpen', false);
  const [zoomLevel, setZoomLevel] = useSyncedState<number>('passportZoomLevel', 1);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  // Reset gallery index & zoom when switching session
  useEffect(() => {
    setEvidenceIdx(0);
    setZoomOpen(false);
    setZoomLevel(1);
  }, [enriched?.session.id]);

  // Focus close button on open and restore focus to triggering checkpoint on close
  useEffect(() => {
    if (enriched && !wasOpenRef.current) {
      wasOpenRef.current = true;
      window.setTimeout(() => closeBtnRef.current?.focus(), 0);
    } else if (!enriched && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = returnFocusRef?.current;
      if (target && typeof target.focus === 'function') {
        window.setTimeout(() => target.focus(), 0);
      }
    }
  }, [enriched, returnFocusRef]);

  const evidenceList = enriched?.session.publicEvidence ?? [];
  const activeEvidence = evidenceList[evidenceIdx] ?? null;

  // Capture-phase keyboard handler: Escape, Left/Right arrows never leak to slide deck
  useEffect(() => {
    if (!enriched) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (zoomOpen) {
          setZoomOpen(false);
          setZoomLevel(1);
        } else {
          onClose();
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.stopPropagation();
        if (evidenceList.length > 1) {
          e.preventDefault();
          setEvidenceIdx((prev) =>
            e.key === 'ArrowRight'
              ? (prev + 1) % evidenceList.length
              : (prev - 1 + evidenceList.length) % evidenceList.length
          );
          setZoomLevel(1);
        }
        return;
      }
      if (e.key === ' ' && zoomOpen) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [enriched, zoomOpen, evidenceList.length, onClose]);

  if (!enriched) return null;

  const { session, classification, achievements } = enriched;
  const isUts = session.isOfficialUtsSession;
  const phaseTone = isUts
    ? 'wine'
    : session.phase === 'before_uts'
    ? 'blue'
    : session.phase === 'after_uts'
    ? 'pink'
    : 'cream';
  const phaseLabel = getPresentationPhaseLabel(session.phase);
  const qualityLabel = getPresentationQualityLabel(session.dataQualityStatus);
  const timeRange =
    session.startTimeLocal && session.endTimeLocal
      ? `${session.startTimeLocal}–${session.endTimeLocal} WIB`
      : session.startTimeLocal
      ? `${session.startTimeLocal} WIB`
      : null;

  const handlePrevEvidence = () => {
    setEvidenceIdx((prev) => (prev - 1 + evidenceList.length) % evidenceList.length);
    setZoomLevel(1);
  };

  const handleNextEvidence = () => {
    setEvidenceIdx((prev) => (prev + 1) % evidenceList.length);
    setZoomLevel(1);
  };

  const cycleZoom = () => {
    setZoomLevel((prev) => (prev === 1 ? 1.75 : prev === 1.75 ? 2.5 : 1));
  };

  const tierLabel =
    classification.tier === 'record_holder'
      ? classification.isTiedRecord
        ? 'Rekor Tertinggi (Seri)'
        : 'Current Record Holder'
      : classification.tier === 'high_performer'
      ? 'High Performer (Top 25%)'
      : 'Regular LIVE';

  const utsFulfilled =
    isUts &&
    typeof session.durationMinutes === 'number' &&
    session.durationMinutes >= ACADEMIC_UTS_REQUIREMENT_MINUTES;

  return (
    <div
      className="sb-modal-backdrop pf-no-print sb-passport-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`LIVE Performance Passport: ${session.liveTitle || enriched.displayLabel}`}
      data-interactive="true"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="sb-passport-card" onClick={(e) => e.stopPropagation()}>
        <header className={`sb-passport-head is-${phaseTone}`}>
          <div className="sb-passport-head-copy">
            <div className="sb-passport-stamp-row">
              <span className={`sb-passport-stamp ${isUts ? 'is-uts' : ''}`}>
                {isUts && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                {phaseLabel}
              </span>
              {classification.tier === 'record_holder' && (
                <span className="sb-passport-tier-note is-record">
                  <Crown className="w-3 h-3" aria-hidden="true" />
                  {tierLabel}
                </span>
              )}
              {classification.tier === 'high_performer' && (
                <span className="sb-passport-tier-note is-high">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  {tierLabel}
                </span>
              )}
              <span className="sb-passport-status">{qualityLabel}</span>
            </div>
            <h3>{session.liveTitle || `TikTok LIVE · ${enriched.displayLabel}`}</h3>
            <div className="sb-passport-meta">
              <span>
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {enriched.dateLabel}
                {timeRange ? ` · ${timeRange}` : ''}
              </span>
              <span>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {session.durationMinutes !== null
                  ? `Durasi aktual ${formatDurationMinutes(session.durationMinutes)}`
                  : 'Durasi aktual belum tercatat'}
              </span>
              {session.accountHandle && <span>{session.accountHandle}</span>}
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="sb-modal-close"
            onClick={onClose}
            aria-label="Tutup LIVE Performance Passport"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="sb-passport-body pf-scroll-subtle">
          <div className="sb-passport-grid">
            {/* Left — Authentic TikTok LIVE Center Evidence Gallery */}
            <div className="sb-passport-shot-panel">
              <div className="sb-passport-section-head">
                <div className="sb-passport-section-label">
                  Bukti Sesi ({evidenceList.length > 0 ? `${evidenceIdx + 1} / ${evidenceList.length}` : '0'})
                </div>
                {activeEvidence && (
                  <div className="sb-passport-shot-tools">
                    <span className="sb-passport-shot-type">
                      {EVIDENCE_TYPE_LABELS[activeEvidence.evidenceType] || 'Bukti Sesi'}
                      {activeEvidence.isRedacted ? ' · Ter-redaksi' : ''}
                    </span>
                    <button
                      type="button"
                      className="sb-passport-tool-btn"
                      onClick={() => {
                        setZoomLevel(1);
                        setZoomOpen(true);
                      }}
                      aria-label="Perbesar screenshot bukti"
                    >
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Perbesar</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="sb-passport-shot-frame">
                {activeEvidence ? (
                  <LiveEvidenceProbeImg
                    src={activeEvidence.publicImageUrl}
                    alt={`Bukti autentik ${EVIDENCE_TYPE_LABELS[activeEvidence.evidenceType] || 'sesi LIVE'} untuk ${enriched.displayLabel}`}
                    className="sb-passport-shot-img"
                    fallback={
                      <div className="sb-passport-empty-shot">
                        <FileImage className="w-8 h-8" aria-hidden="true" />
                        <strong>Gambar tidak dapat dimuat</strong>
                        <p>Pastikan salinan bukti yang aman untuk presentasi sudah tersedia.</p>
                      </div>
                    }
                  />
                ) : (
                  <div className="sb-passport-empty-shot">
                    <FileImage className="w-8 h-8" aria-hidden="true" />
                    <strong>
                      {session.evidenceCount > 0
                        ? 'Bukti masih berstatus privat'
                        : 'Belum ada screenshot publik untuk sesi ini'}
                    </strong>
                    <p>
                      {session.evidenceCount > 0
                        ? `Terdapat ${session.evidenceCount} berkas tersimpan yang menunggu persetujuan aman publik di studio pengelolaan.`
                        : 'Presentasi hanya menampilkan dokumentasi asli tanpa substitusi gambar buatan.'}
                    </p>
                  </div>
                )}
              </div>

              {evidenceList.length > 1 && (
                <div className="sb-passport-gallery-nav">
                  <button
                    type="button"
                    onClick={handlePrevEvidence}
                    className="sb-passport-nav-btn"
                    aria-label="Bukti sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </button>
                  <div className="sb-passport-gallery-dots" aria-label="Pilih bukti">
                    {evidenceList.map((ev, idx) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          setEvidenceIdx(idx);
                          setZoomLevel(1);
                        }}
                        className={`sb-passport-gallery-dot ${idx === evidenceIdx ? 'is-active' : ''}`}
                        aria-label={`Tampilkan bukti ${idx + 1}`}
                        aria-current={idx === evidenceIdx ? 'true' : undefined}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextEvidence}
                    className="sb-passport-nav-btn"
                    aria-label="Bukti berikutnya"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Automatic Achievements earned by this session */}
              {achievements.length > 0 && (
                <div className="sb-passport-awards" aria-label="Pencapaian otomatis sesi">
                  <div className="sb-passport-section-label">Pencapaian Otomatis</div>
                  <div className="sb-passport-award-list">
                    {achievements.map((award) => (
                      <div key={award.id} className="sb-passport-award-item">
                        <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <div>
                          <strong>
                            {award.label}
                            {award.isTied ? ` (Seri ${award.tiedCount} sesi)` : ''}
                            {award.uncertainDueToApproximate ? ' · Perlu verifikasi' : ''}
                          </strong>
                          <span className="portfolio-tabular">
                            {award.metricLabel}: {award.displayValue} · dari {award.comparableCount} sesi sebanding
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right — Validated Metrics, UTS Check & Data Quality */}
            <div className="sb-passport-details">
              {(() => {
                const visibleMetrics = PASSPORT_METRIC_ORDER.map((key) => {
                  const def = LIVE_METRIC_DEFINITIONS[key];
                  const metric = session.metrics?.[key];
                  const isConflict = Boolean(metric?.conflict);
                  const hasNumericValue =
                    Boolean(metric) &&
                    typeof metric.value === 'number' &&
                    Number.isFinite(metric.value);
                  if (!isConflict && !hasNumericValue) return null;

                  const display = isConflict
                    ? 'Perlu tinjau'
                    : formatMetricShort(key, metric!.value, metric!.precision);
                  const trimmedDisplay = String(display ?? '').trim();
                  if (!isConflict && (!trimmedDisplay || trimmedDisplay === '—')) return null;

                  return {
                    key,
                    label: PASSPORT_METRIC_LABELS[key] ?? def.shortLabel,
                    isConflict,
                    isApproximate: !isConflict && metric?.precision === 'approximate',
                    display: trimmedDisplay,
                  };
                }).filter((item): item is NonNullable<typeof item> => item !== null);

                if (visibleMetrics.length === 0) return null;

                return (
                  <div>
                    <div className="sb-passport-section-head">
                      <div className="sb-passport-section-label">Performa LIVE</div>
                    </div>
                    <dl className="sb-passport-metrics">
                      {visibleMetrics.map((item) => (
                        <div
                          key={item.key}
                          className={`sb-passport-metric ${item.isConflict ? 'is-conflict' : ''}`}
                        >
                          <dt>
                            {item.label}
                            {item.isApproximate ? ' (≈)' : ''}
                          </dt>
                          <dd className="portfolio-tabular">{item.display}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                );
              })()}

              {isUts && (
                <div className={`sb-passport-uts-box ${utsFulfilled ? 'is-met' : ''}`}>
                  <strong>Persyaratan Akademik UTS: 60 menit</strong>
                  <p>
                    {session.durationMinutes === null
                      ? 'Durasi siaran aktual belum tercatat dari bukti resmi sehingga pemenuhan target belum dapat diklaim.'
                      : utsFulfilled
                      ? `Bukti durasi aktual mencatat ${formatDurationMinutes(session.durationMinutes)} (memenuhi target 60 menit).`
                      : `Bukti durasi aktual mencatat ${formatDurationMinutes(session.durationMinutes)} (di bawah target 60 menit).`}
                  </p>
                </div>
              )}

              <div className="sb-passport-notes">
                <div className="sb-passport-section-label">Kualitas &amp; Integritas Data</div>
                <div className="sb-passport-quality-row">
                  {enriched.hasConflict ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#791F30]" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 shrink-0 text-[#092B58]" aria-hidden="true" />
                  )}
                  <p>
                    Status: <strong>{qualityLabel}</strong> · {classification.reason}
                  </p>
                </div>
                {enriched.hasApproximate && (
                  <p className="sb-passport-integrity">
                    Tanda (≈) menunjukkan angka ringkasan/perkiraan dari tampilan layar asli — bukan hasil estimasi AI.
                  </p>
                )}
                {session.metrics?.views?.value !== null && session.metrics?.views?.value !== undefined && (
                  <p className="sb-passport-integrity">
                    Total Views menghitung tayangan ulang; tidak sama dengan jumlah penonton unik. Likes adalah metrik interaksi, terpisah dari penjualan atau GMV.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Zoomable Original Evidence Overlay */}
      {zoomOpen && activeEvidence && (
        <div
          className="sb-passport-zoom-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau diperbesar bukti TikTok LIVE Center"
          onClick={(e) => {
            e.stopPropagation();
            setZoomOpen(false);
            setZoomLevel(1);
          }}
        >
          <div className="sb-passport-zoom-bar" onClick={(e) => e.stopPropagation()}>
            <span>
              {EVIDENCE_TYPE_LABELS[activeEvidence.evidenceType] || 'Bukti Sesi'} · {evidenceIdx + 1}/{evidenceList.length}
            </span>
            <div className="sb-passport-zoom-controls">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                aria-label="Perkecil gambar"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={cycleZoom}
                className="portfolio-tabular"
                aria-label="Ganti tingkat perbesaran"
              >
                {Math.round(zoomLevel * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(3, Number((z + 0.5).toFixed(2))))}
                aria-label="Perbesar gambar"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomOpen(false);
                  setZoomLevel(1);
                }}
                aria-label="Tutup pratinjau diperbesar"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="sb-passport-zoom-stage" onClick={(e) => e.stopPropagation()}>
            <img
              src={activeEvidence.publicImageUrl}
              alt={`Tampilan diperbesar bukti sesi ${enriched.displayLabel}`}
              referrerPolicy="no-referrer"
              style={{ transform: `scale(${zoomLevel})` }}
              className="sb-passport-zoom-img"
              onClick={cycleZoom}
            />
          </div>
        </div>
      )}
    </div>
  );
};
