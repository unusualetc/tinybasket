import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import {
  formatSellerCenterCount,
  formatSellerCenterIdrCompact,
  formatSellerCenterPercent,
} from '../../lib/sellerCenterTypes';
import { useLiveChronicle } from '../useLiveChronicle';
import { useSellerCenter } from '../useSellerCenter';
import { PORTFOLIO_SLIDES } from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
import './finalSlides.css';

type FunnelId = 'traffic' | 'content' | 'conversion';

interface FunnelStageSpec {
  id: FunnelId;
  num: string;
  tierClass: 'is-tier-1' | 'is-tier-2' | 'is-tier-3';
  title: string;
  subtitle: string;
  statusLabel: string;
  statusKind: 'verified' | 'hypothesis';
  points: string[];
  evidenceNote: string;
}

const FUNNEL_STAGES: FunnelStageSpec[] = [
  {
    id: 'traffic',
    num: '01',
    tierClass: 'is-tier-1',
    title: 'Traffic & Discovery',
    subtitle: 'Impresi organik & performa konten berbayar',
    statusLabel: 'Hipotesis · Perlu Validasi Ekspor Aktual',
    statusKind: 'hypothesis',
    points: [
      'Evaluasi impresi dan klik organik melalui Google Search Console.',
      'Evaluasi CTR, CPC, dan performa konten TikTok Ads berdasarkan data aktual.',
    ],
    evidenceNote:
      'Instrumen GSC & GA4 telah terhubung, namun ekspor impresi pencarian serta laporan CTR/CPC TikTok Ads aktual masih perlu dilengkapi sebelum menyimpulkan bottleneck trafik.',
  },
  {
    id: 'content',
    num: '02',
    tierClass: 'is-tier-2',
    title: 'Content & Trust',
    subtitle: 'Keterbacaan produk & edukasi berbasis bukti',
    statusLabel: 'Temuan Parsial · Perlu Validasi Perilaku',
    statusKind: 'verified',
    points: [
      'Evaluasi keterbacaan informasi produk.',
      'Pantau interaksi artikel dan klik menuju katalog.',
      'Perkuat transparansi komposisi, usia, dan informasi produk.',
    ],
    evidenceNote:
      'Temuan terverifikasi di katalog & lapangan: terdapat ketidakselarasan label usia (8M+ vs 9M+) dan kebutuhan jawaban cepat soal alergi/tekstur. Pengukuran klik artikel → katalog tetap perlu dipantau di GA4.',
  },
  {
    id: 'conversion',
    num: '03',
    tierClass: 'is-tier-3',
    title: 'Conversion & Sales',
    subtitle: 'Performa TikTok Shop, LIVE & laporan transaksi',
    statusLabel: 'Hipotesis · Menunggu Laporan Lengkap',
    statusKind: 'hypothesis',
    points: [
      'Evaluasi konversi TikTok Shop.',
      'Analisis klik produk dan pesanan dari sesi LIVE.',
      'Identifikasi hambatan berdasarkan laporan Seller Center.',
    ],
    evidenceNote:
      'Jumlah sesi dan likes LIVE tercatat pada LIVE Chronicle, namun kesimpulan bottleneck konversi baru dapat dipastikan setelah ekspor penuh Live Center dan Seller Center disetujui.',
  },
];

interface TikTokAdsPreview {
  connected: boolean;
  hasRows: boolean;
  ctrPct: string | null;
  cpcIdr: string | null;
}

export const SlideProjectEvaluation: React.FC<SlideRenderProps> = ({
  isActive,
  liveArticles,
  onGoToSlide,
}) => {
  const [selectedId, setSelectedId] = useSyncedState<FunnelId>('selectedFunnelId', 'traffic');
  const { derived: liveDerived } = useLiveChronicle();
  const { snapshot: sellerSnapshot } = useSellerCenter(isActive);
  const [adsState, setAdsState] = useState<TikTokAdsPreview>({
    connected: false,
    hasRows: false,
    ctrPct: null,
    cpcIdr: null,
  });

  useEffect(() => {
    if (!isActive) return;
    const ctrl = new AbortController();
    fetch('/api/analytics/tiktok-ads?range=all&campaign=all', { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((json) => {
        if (!json) return;
        const dailySeries = Array.isArray(json.dailySeries) ? json.dailySeries : [];
        const creatives = Array.isArray(json.creatives) ? json.creatives : [];
        const summary = json.summary || null;
        const ctr =
          typeof summary?.ctrPercent === 'number'
            ? `${summary.ctrPercent.toFixed(2).replace('.', ',')}%`
            : null;
        const cpc =
          typeof summary?.cpcIdr === 'number'
            ? formatSellerCenterIdrCompact(summary.cpcIdr)
            : null;
        const hasData =
          dailySeries.length > 0 ||
          creatives.length > 0 ||
          typeof summary?.spendIdr === 'number' ||
          typeof summary?.impressions === 'number';
        setAdsState({
          connected: Boolean(json.syncState && json.syncState !== 'unconfigured' && json.syncState !== 'error'),
          hasRows: hasData,
          ctrPct: ctr,
          cpcIdr: cpc,
        });
      })
      .catch(() => {
        // Keep honest empty state when endpoint isn't configured
      });
    return () => ctrl.abort();
  }, [isActive]);

  const activeStage =
    FUNNEL_STAGES.find((s) => s.id === selectedId) || FUNNEL_STAGES[0];

  const liveSessionsCount = liveDerived.totals.sessionCount;
  const liveLikes = liveDerived.totals.likes.total;
  const articleCount = liveArticles?.length ?? 0;

  const evidenceMetricsByStage: Record<FunnelId, Array<{ label: string; value: string }>> = {
    traffic: [
      {
        label: 'Google Search Console',
        value: 'Terhubung · tunggu ekspor',
      },
      {
        label: 'TikTok Ads (CTR / CPC)',
        value:
          adsState.hasRows && (adsState.ctrPct || adsState.cpcIdr)
            ? `${adsState.ctrPct ?? '—'} / ${adsState.cpcIdr ?? '—'}`
            : 'Menunggu data aktual',
      },
    ],
    content: [
      {
        label: 'Artikel Edukasi Terbit',
        value: articleCount > 0 ? `${articleCount} artikel` : 'Tarik dari CMS',
      },
      {
        label: 'Katalog Produk Aktif',
        value: '12 varian / 24 SKU',
      },
    ],
    conversion: [
      {
        label: 'Sesi TikTok LIVE (Chronicle)',
        value:
          liveSessionsCount > 0
            ? `${liveSessionsCount} sesi${liveLikes !== null ? ` · ${formatSellerCenterCount(liveLikes)} likes` : ''}`
            : '8 sesi historis · tunggu ekspor',
      },
      {
        label: 'Seller Center (GMV / Konversi)',
        value: sellerSnapshot.hasApprovedData
          ? `${formatSellerCenterIdrCompact(sellerSnapshot.totalGmvIdr)} · ${formatSellerCenterPercent(
              sellerSnapshot.pascaUts?.conversionRatePct ?? sellerSnapshot.praUts?.conversionRatePct
            )}`
          : 'Menunggu laporan resmi',
      },
    ],
  };

  const metrics = evidenceMetricsByStage[activeStage.id];

  return (
    <div className="sb-bn-slide" data-interactive="true">
      <header className="sb-fs-head">
        <div>
          <p className="sb-fs-kicker">Bottleneck Audit · Ecosystem Review</p>
          <h2 className="sb-fs-title">Where Can We Improve?</h2>
          <p className="sb-fs-sub">
            Evaluasi hambatan dalam ekosistem digital SobatBunda.
          </p>
        </div>
      </header>

      <div className="sb-bn-layout">
        {/* LEFT — Interactive Visual Tapered Funnel */}
        <div
          className="sb-bn-funnel-col"
          role="tablist"
          aria-label="Tiga tahap audit bottleneck"
        >
          {FUNNEL_STAGES.map((stage, idx) => {
            const isSelected = stage.id === selectedId;
            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={[
                    'sb-bn-stage-btn',
                    stage.tierClass,
                    isSelected ? 'is-active' : 'is-dimmed',
                  ].join(' ')}
                  onClick={() => setSelectedId(stage.id)}
                >
                  <div className="sb-bn-stage-left">
                    <span className="sb-bn-stage-num">{stage.num}</span>
                    <div>
                      <p className="sb-bn-stage-name">{stage.title}</p>
                      <span className="sb-bn-stage-sub">{stage.subtitle}</span>
                    </div>
                  </div>
                </button>

                {idx < FUNNEL_STAGES.length - 1 && (
                  <ChevronDown className="sb-bn-funnel-chevron" aria-hidden="true" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* RIGHT — Supporting Bottleneck Detail & Live Evidence Status */}
        <section
          className="sb-bn-detail"
          aria-live="polite"
          aria-label={`Detail evaluasi ${activeStage.title}`}
        >
          <div>
            <div className="sb-bn-detail-top">
              <span className="sb-bn-detail-num">Tahap {activeStage.num}</span>
              <span
                className={`sb-bn-status-text ${
                  activeStage.statusKind === 'verified' ? 'is-verified' : 'is-hypothesis'
                }`}
              >
                {activeStage.statusLabel}
              </span>
            </div>
            <h3 className="sb-bn-detail-title">{activeStage.title}</h3>
          </div>

          <ul className="sb-bn-points">
            {activeStage.points.map((pt) => (
              <li key={pt}>
                <span className="sb-bn-point-dash" aria-hidden="true" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <div className="sb-bn-evidence-strip">
            <span className="sb-bn-evidence-label">Ketersediaan Bukti Saat Ini</span>
            <dl className="sb-bn-evidence-grid">
              {metrics.map((m) => (
                <div key={m.label} className="sb-bn-ev-metric">
                  <dt>{m.label}</dt>
                  <dd>{m.value}</dd>
                </div>
              ))}
            </dl>
            <p className="sb-bn-ev-note">{activeStage.evidenceNote}</p>
          </div>
        </section>
      </div>

      <footer className="sb-bn-footer">
        <span>
          Klik tiap tahap corong untuk melihat bukti yang tersedia. Hambatan tanpa data pendukung tidak diklaim sebagai temuan terkonfirmasi.
        </span>
        <button
          type="button"
          className="sb-bn-next-link"
          onClick={() => {
            const recIdx = PORTFOLIO_SLIDES.findIndex((s) => s.id === 'slide-19-rec');
            if (recIdx >= 0) onGoToSlide(recIdx);
          }}
        >
          <span>Lihat Rekomendasi</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
};
