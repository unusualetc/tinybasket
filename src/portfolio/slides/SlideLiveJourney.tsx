import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Camera, Crown, RefreshCw, Sparkles } from 'lucide-react';
import {
  computeAdaptiveJourneyLayout,
  formatMetricShort,
  type LiveEnrichedSession,
} from '../liveChronicleEngine';
import { useLiveChronicle } from '../useLiveChronicle';
import { LiveEvidenceProbeImg, LivePerformancePassport } from './LivePerformancePassport';
import type { SlideRenderProps } from './EditorialShared';
import './liveChronicle.css';

const RECORD_STARS = [
  { id: 's1', x: '-14%', y: '-18%', delay: '0s', size: 11 },
  { id: 's2', x: '108%', y: '-12%', delay: '0.6s', size: 9 },
  { id: 's3', x: '-10%', y: '72%', delay: '1.1s', size: 8 },
  { id: 's4', x: '105%', y: '66%', delay: '1.7s', size: 10 },
];

export const SlideLiveJourney: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [activeMonthFilter, setActiveMonthFilter] = useState<string>('all');
  const triggerRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const activeReturnRef = useRef<HTMLElement | null>(null);

  const { status, derived, isStale, errorMessage, refresh } = useLiveChronicle();

  const completedSessions = derived.completedSessions;
  const useMonthNav = completedSessions.length > 21 && derived.monthBuckets.length > 1;

  // Determine displayed subset only when user explicitly selects a month tab in 22+ mode;
  // default 'all' keeps every completed session rendered and accessible simultaneously.
  const displayedSessions = useMemo(() => {
    if (activeMonthFilter === 'all') return completedSessions;
    const filtered = completedSessions.filter((cs) => cs.monthBucket === activeMonthFilter);
    return filtered.length > 0 ? filtered : completedSessions;
  }, [completedSessions, activeMonthFilter]);

  const layout = useMemo(
    () => computeAdaptiveJourneyLayout(displayedSessions),
    [displayedSessions]
  );

  const selectedEnriched: LiveEnrichedSession | null = useMemo(
    () =>
      selectedSessionId
        ? completedSessions.find((cs) => cs.session.id === selectedSessionId) || null
        : null,
    [completedSessions, selectedSessionId]
  );

  const handleOpenCheckpoint = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    activeReturnRef.current = triggerRefs.current.get(id) ?? e.currentTarget;
    setSelectedSessionId(id);
  };

  return (
    <div
      className="sb-lj-shell"
      data-interactive="true"
      data-live={isActive ? 'true' : 'false'}
    >
      <header className="sb-lj-head">
        <div>
          <p className="sb-lj-eyebrow">14 · The LIVE Chronicle · November 2026 — January 2027</p>
          <h2 className="sb-lj-title">Beyond the Exam.</h2>
          <p className="sb-lj-sub">Every session. Every milestone. Every lesson.</p>
        </div>

        <div className="sb-lj-head-right">
          {useMonthNav && (
            <div className="sb-lj-month-tabs" role="tablist" aria-label="Navigasi bulan perjalanan LIVE">
              <button
                type="button"
                role="tab"
                aria-selected={activeMonthFilter === 'all'}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMonthFilter('all');
                }}
                className={activeMonthFilter === 'all' ? 'is-active' : ''}
              >
                Semua ({completedSessions.length})
              </button>
              {derived.monthBuckets.map((m) => (
                <button
                  key={m.bucket}
                  type="button"
                  role="tab"
                  aria-selected={activeMonthFilter === m.bucket}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveMonthFilter(m.bucket);
                  }}
                  className={activeMonthFilter === m.bucket ? 'is-active' : ''}
                >
                  {m.label} ({m.count})
                </button>
              ))}
            </div>
          )}

          <div className="sb-lj-summary" aria-label="Ringkasan status perjalanan LIVE">
            <span className="sb-lj-summary-item">
              <span className="sb-lj-swatch is-done" aria-hidden="true" />
              <span className="portfolio-tabular">{completedSessions.length} sesi selesai</span>
            </span>
            {derived.rankingActive && (
              <span className="sb-lj-summary-item">
                <span className="sb-lj-swatch is-record" aria-hidden="true" />
                <span>{derived.recordUncertain ? 'Peringkat belum pasti' : 'Rekor aktif'}</span>
              </span>
            )}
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
                <span>{isStale ? 'Data terakhir' : 'Muat ulang'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Miniature Road-Trip Diorama & Adaptive Scrapbook */}
      <div
        className={`sb-lj-map-wrap is-tier-${layout.tier} ${layout.compactMode ? 'is-compact-pins' : ''}`}
      >
        {/* Drifting pastel clouds */}
        <div className="sb-lj-clouds" aria-hidden="true">
          <svg
            viewBox="0 0 120 46"
            className="sb-lj-cloud"
            style={{ left: '5%', top: '7%', width: '10.5%', '--c-dur': '24s', '--c-delay': '-2s' } as React.CSSProperties}
          >
            <path d="M18 38h82a14 14 0 0 0 4-27.5A18 18 0 0 0 70 8a15 15 0 0 0-27 4A13 13 0 0 0 18 38Z" />
          </svg>
          <svg
            viewBox="0 0 120 46"
            className="sb-lj-cloud"
            style={{ left: '43%', top: '4%', width: '9%', '--c-dur': '29s', '--c-delay': '-9s' } as React.CSSProperties}
          >
            <path d="M18 38h82a14 14 0 0 0 4-27.5A18 18 0 0 0 70 8a15 15 0 0 0-27 4A13 13 0 0 0 18 38Z" />
          </svg>
          <svg
            viewBox="0 0 120 46"
            className="sb-lj-cloud"
            style={{ left: '79%', top: '9%', width: '11%', '--c-dur': '26s', '--c-delay': '-4s' } as React.CSSProperties}
          >
            <path d="M18 38h82a14 14 0 0 0 4-27.5A18 18 0 0 0 70 8a15 15 0 0 0-27 4A13 13 0 0 0 18 38Z" />
          </svg>
        </div>

        {/* Layered pastel hills, miniature trees & continuous adaptive SVG highway */}
        <svg
          viewBox={`0 0 ${layout.viewBoxWidth} ${layout.viewBoxHeight}`}
          preserveAspectRatio="none"
          className="sb-lj-landscape-svg"
          aria-hidden="true"
        >
          <path
            d={`M0 ${layout.viewBoxHeight * 0.64} Q 220 ${layout.viewBoxHeight * 0.44} 470 ${layout.viewBoxHeight * 0.59} T 960 ${layout.viewBoxHeight * 0.5} T 1200 ${layout.viewBoxHeight * 0.56} L 1200 ${layout.viewBoxHeight} L 0 ${layout.viewBoxHeight} Z`}
            fill="#d9edf2"
          />
          <path
            d={`M0 ${layout.viewBoxHeight * 0.74} Q 280 ${layout.viewBoxHeight * 0.56} 560 ${layout.viewBoxHeight * 0.71} T 1200 ${layout.viewBoxHeight * 0.62} L 1200 ${layout.viewBoxHeight} L 0 ${layout.viewBoxHeight} Z`}
            fill="#f7ebd8"
          />
          <path
            d={`M0 ${layout.viewBoxHeight * 0.85} Q 340 ${layout.viewBoxHeight * 0.73} 720 ${layout.viewBoxHeight * 0.84} T 1200 ${layout.viewBoxHeight * 0.78} L 1200 ${layout.viewBoxHeight} L 0 ${layout.viewBoxHeight} Z`}
            fill="#fce0de"
            opacity="0.72"
          />

          {/* Tiny miniature trees */}
          {[
            { x: 64, y: layout.viewBoxHeight * 0.63, s: 0.85 },
            { x: 248, y: layout.viewBoxHeight * 0.72, s: 0.76 },
            { x: 545, y: layout.viewBoxHeight * 0.7, s: 0.92 },
            { x: 865, y: layout.viewBoxHeight * 0.61, s: 0.8 },
            { x: 1128, y: layout.viewBoxHeight * 0.66, s: 0.88 },
          ].map((tree, idx) => (
            <g key={idx} transform={`translate(${tree.x}, ${tree.y}) scale(${tree.s})`}>
              <rect x="-2.5" y="0" width="5" height="12" rx="1.5" fill="#791f30" opacity="0.52" />
              <circle cx="0" cy="-8" r="11" fill="#89bcc4" opacity="0.88" />
              <circle cx="-5" cy="-12" r="5" fill="#b5e1ef" opacity="0.75" />
            </g>
          ))}

          {/* Dotted future continuation route toward January horizon */}
          {layout.futurePathD && <path d={layout.futurePathD} className="sb-lj-road-future" />}

          {/* Paved solid serpentine highway covering completed sessions */}
          {layout.pavedPathD && (
            <>
              <path d={layout.pavedPathD} className="sb-lj-road-shoulder" />
              <path
                d={layout.pavedPathD}
                className="sb-lj-road-solid"
                style={{ strokeWidth: layout.compactMode ? 16 : 22 }}
              />
              <path d={layout.pavedPathD} className="sb-lj-road-dash" />
            </>
          )}
        </svg>

        {/* Month mile-signs */}
        {layout.monthMarkers.map((m) => (
          <div
            key={`${m.bucket}-${m.leftPct.toFixed(1)}`}
            className="sb-lj-month-sign"
            style={{ left: `${m.leftPct}%`, top: `${m.topPct}%` }}
            aria-hidden="true"
          >
            {m.label}
          </div>
        ))}

        {/* Honest "To be continued..." continuation label at end of dotted tail */}
        <div
          className="sb-lj-tbc-sign"
          style={{
            left: `${layout.futureLabelPos.leftPct}%`,
            top: `${layout.futureLabelPos.topPct}%`,
          }}
          aria-hidden="true"
        >
          To be continued...
        </div>

        {/* Empty / Loading / Error overlay state when zero completed sessions exist */}
        {completedSessions.length === 0 && (
          <div className="sb-lj-empty-state" role="status">
            {status === 'loading' ? (
              <>
                <strong>Menyiapkan peta perjalanan LIVE...</strong>
                <span>Mengambil catatan sesi resmi dari penyimpanan.</span>
              </>
            ) : status === 'error' ? (
              <>
                <AlertCircle className="w-6 h-6 text-[#791F30]" aria-hidden="true" />
                <strong>Gagal memuat perjalanan LIVE</strong>
                <span>{errorMessage || 'Koneksi ke server sedang terganggu.'}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    refresh();
                  }}
                  className="sb-lj-retry-btn"
                >
                  Muat ulang
                </button>
              </>
            ) : (
              <>
                <Camera className="w-6 h-6 text-[#791F30]" aria-hidden="true" />
                <strong>Perjalanan siap dimulai</strong>
                <span>
                  Setiap sesi TikTok LIVE yang selesai diproses akan otomatis muncul sebagai checkpoint di sepanjang jalur ini.
                </span>
              </>
            )}
          </div>
        )}

        {/* Dynamic interactive checkpoints placed strictly chronologically */}
        {completedSessions.length > 0 && (
          <div className="sb-lj-stops">
            {layout.checkpoints.map((pt, idx) => {
              const enriched = displayedSessions[idx];
              if (!enriched) return null;
              const { session, classification } = enriched;
              const isUts = session.isOfficialUtsSession;
              const isRecord = classification.tier === 'record_holder';
              const isHigh = classification.tier === 'high_performer';
              const likesMetric = session.metrics.likes;
              const likesText =
                likesMetric.value !== null && !likesMetric.conflict
                  ? formatMetricShort('likes', likesMetric.value, likesMetric.precision)
                  : '—';

              const stopClasses = [
                'sb-lj-stop',
                pt.compact ? 'is-compact' : '',
                pt.topPct < 36 ? 'preview-below' : '',
                pt.leftPct < 15 ? 'preview-align-left' : pt.leftPct > 85 ? 'preview-align-right' : '',
                isUts ? 'is-uts' : '',
                isRecord ? 'is-record' : '',
                isHigh ? 'is-high' : '',
                `label-${pt.labelPlacement}`,
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={session.id}
                  ref={(el) => {
                    triggerRefs.current.set(session.id, el);
                  }}
                  type="button"
                  data-interactive="true"
                  data-session-id={session.id}
                  data-tier={classification.tier}
                  data-uts={isUts ? 'true' : 'false'}
                  onClick={(e) => handleOpenCheckpoint(session.id, e)}
                  className={stopClasses}
                  style={
                    {
                      left: `${pt.leftPct}%`,
                      top: `${pt.topPct}%`,
                      '--stop-delay': `${Math.min(idx * 0.045, 0.9)}s`,
                    } as React.CSSProperties
                  }
                  aria-label={`Buka Passport ${session.liveTitle || enriched.displayLabel}${isUts ? ' (UTS Milestone)' : ''}${isRecord ? ' (Current Record Holder)' : isHigh ? ' (High Performer)' : ''} — ${likesText} likes`}
                >
                  {/* Floating sparkle stars for Current Record Holder (overlay only, zero layout shift) */}
                  {isRecord && (
                    <span className="sb-lj-record-aura" aria-hidden="true">
                      {RECORD_STARS.map((st) => (
                        <span
                          key={st.id}
                          className="sb-lj-star"
                          style={
                            {
                              left: st.x,
                              top: st.y,
                              width: `${st.size}px`,
                              height: `${st.size}px`,
                              animationDelay: st.delay,
                            } as React.CSSProperties
                          }
                        >
                          ★
                        </span>
                      ))}
                    </span>
                  )}

                  {pt.compact ? (
                    <>
                      {/* Compact LIVE camera pin for large datasets (15+ sessions) */}
                      <span className="sb-lj-compact-date">{enriched.displayLabel}</span>
                      <span className="sb-lj-pin sb-lj-pin-lg" aria-hidden="true">
                        {isRecord ? (
                          <Crown className="w-3.5 h-3.5" />
                        ) : isUts ? (
                          <Sparkles className="w-3.5 h-3.5" />
                        ) : (
                          <Camera className="w-3 h-3" />
                        )}
                      </span>
                      {/* Enlarged preview card appears cleanly on hover / keyboard focus */}
                      <span className="sb-lj-hover-card" aria-hidden="true">
                        <span className="sb-lj-hover-thumb">
                          <LiveEvidenceProbeImg
                            src={session.publicThumbnailUrl}
                            alt=""
                            fallback={<Camera className="w-5 h-5" />}
                          />
                        </span>
                        <span className="sb-lj-hover-meta">
                          <strong>{isUts ? 'UTS Milestone · ' : ''}{enriched.displayLabel}</strong>
                          <span className="portfolio-tabular">
                            {likesText} likes
                          </span>
                        </span>
                      </span>
                    </>
                  ) : (
                    <>
                      {isUts && (
                        <span className="sb-lj-uts-flag">UTS Milestone</span>
                      )}
                      {isRecord && !isUts && (
                        <span className="sb-lj-record-flag">
                          <Crown className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Record</span>
                        </span>
                      )}

                      <div
                        className="sb-lj-polaroid"
                        style={{ '--tilt': `${pt.tiltDeg}deg` } as React.CSSProperties}
                      >
                        <span className="sb-lj-tape" aria-hidden="true" />
                        {isRecord && (
                          <span className="sb-lj-crown-badge" aria-hidden="true">
                            <Crown className="w-3 h-3" />
                          </span>
                        )}
                        <div className="sb-lj-thumb-box">
                          <LiveEvidenceProbeImg
                            src={session.publicThumbnailUrl}
                            alt={`Thumbnail ${enriched.displayLabel}`}
                            fallback={
                              <>
                                <Camera className="w-4 h-4" aria-hidden="true" />
                                <span className="sb-lj-thumb-code">
                                  {isUts ? 'UTS' : `S${enriched.orderIndex + 1}`}
                                </span>
                              </>
                            }
                          />
                        </div>
                        <div className="sb-lj-polaroid-cap">
                          <span>{enriched.displayLabel}</span>
                          <span className="portfolio-tabular" style={{ opacity: 0.78 }}>
                            {likesText}
                          </span>
                        </div>
                      </div>

                      <span className="sb-lj-pin" aria-hidden="true">
                        {isRecord ? (
                          <Crown className="w-3 h-3" />
                        ) : isUts ? (
                          <Sparkles className="w-3.5 h-3.5" />
                        ) : (
                          <Camera className="w-3 h-3" />
                        )}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <footer className="sb-lj-foot">
        <span>
          Jalur padat = sesi selesai · Jalur putus-putus = perjalanan lanjutan menuju Januari 2027.
        </span>
        <span>
          {derived.rankingActive
            ? 'Kilau emas = rekor likes tertinggi · Glow merah muda = 25% teratas (min. 3 sesi tervalidasi).'
            : 'Pemeringkatan performa aktif otomatis setelah minimal 3 sesi memiliki data likes tervalidasi.'}
        </span>
      </footer>

      <LivePerformancePassport
        enriched={selectedEnriched}
        onClose={() => setSelectedSessionId(null)}
        returnFocusRef={activeReturnRef}
      />
    </div>
  );
};
