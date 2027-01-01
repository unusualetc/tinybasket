import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, LineChart, RotateCcw, ShoppingBag } from 'lucide-react';
import {
  TIKTOK_LIVE_RECAP,
  getArticleCategorySummary,
} from '../portfolioData';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';

interface SynthStar {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
}

// Deterministic starfield echoing Slide 04's celestial canvas (calm behind hub & headline)
const SYNTH_STARS: SynthStar[] = (() => {
  let seed = 202623;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const colors = ['#FFF7E8', '#FFF7E8', '#BCE4F4', '#BCE4F4', '#FCC4C4'];
  const stars: SynthStar[] = [];
  let attempts = 0;
  while (stars.length < 78 && attempts < 320) {
    attempts += 1;
    const x = 3 + rand() * 94;
    const y = 4 + rand() * 92;
    const inHeader = y < 18 && x > 22 && x < 78;
    const inCenter = Math.hypot((x - 50) * 1.1, y - 51) < 16;
    if (inHeader || inCenter) continue;
    stars.push({
      id: stars.length,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      size: Number((1.1 + rand() * 1.7).toFixed(2)),
      opacity: Number((0.22 + rand() * 0.56).toFixed(2)),
      color: colors[Math.floor(rand() * colors.length)],
    });
  }
  return stars;
})();

const SYNTH_SPARKS = [
  { x: 8, y: 20, size: 15, color: '#BCE4F4' },
  { x: 92, y: 21, size: 15, color: '#FCC4C4' },
  { x: 10, y: 78, size: 14, color: '#FCC4C4' },
  { x: 90, y: 77, size: 14, color: '#FFF7E8' },
  { x: 24, y: 14, size: 9, color: '#FFF7E8' },
  { x: 76, y: 15, size: 9, color: '#BCE4F4' },
];

export const SlideProjectSynthesis: React.FC<SlideRenderProps> = ({
  isActive,
  visitEpoch,
  liveArticles,
  isLiveArticles,
}) => {
  const [phase, setPhase] = useState<'outer' | 'converged'>('converged');
  const [replayCount, setReplayCount] = useSyncedState<number>('replayCount', 0);
  const [focusedCourse, setFocusedCourse] = useSyncedState<string | null>('focusedCourse', null);
  const timerRef = useRef<number | null>(null);

  const articleSummary = useMemo(
    () => getArticleCategorySummary(liveArticles),
    [liveArticles]
  );

  const activeCategoryCount = useMemo(
    () => articleSummary.categories.filter((c) => c.count > 0).length,
    [articleSummary.categories]
  );

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const runChoreography = useCallback(() => {
    clearTimer();
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('converged');
      return;
    }
    setPhase('outer');
    timerRef.current = window.setTimeout(() => {
      setPhase('converged');
      timerRef.current = null;
    }, 620);
  }, [clearTimer]);

  useEffect(() => {
    if (!isActive) {
      clearTimer();
      setFocusedCourse(null);
      return;
    }
    runChoreography();
    return () => clearTimer();
  }, [isActive, visitEpoch, replayCount, runChoreography, clearTimer]);

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFocusedCourse(null);
    setReplayCount((c) => c + 1);
  };

  const resultGroups = useMemo(
    () => [
      {
        id: 'ecommerce',
        subject: 'E-Commerce',
        sks: '3 SKS',
        accent: 'blue' as const,
        stroke: '#BCE4F4',
        icon: 'bag' as const,
        posClass: 'is-top-left',
        deliverables: [
          'Storefront SobatBunda aktif',
          'Katalog 12 varian / 24 SKU Momacy',
          '6 paket bundling patuh MAP',
          `${TIKTOK_LIVE_RECAP.sessions} sesi TikTok LIVE terlaksana`,
        ],
      },
      {
        id: 'content',
        subject: 'Content Marketing: Blog',
        sks: '3 SKS',
        accent: 'pink' as const,
        stroke: '#FCC4C4',
        icon: 'book' as const,
        posClass: 'is-top-right',
        deliverables: [
          `${articleSummary.total} artikel terpublikasi (${isLiveArticles ? 'Live CMS' : 'fallback'})`,
          `${activeCategoryCount} kategori edukasi terstruktur`,
          'Fondasi SEO teknis & tautan internal',
          'Alur editorial terkurasi',
        ],
      },
      {
        id: 'analytics',
        subject: 'Google Ads & Analytics',
        sks: '3 SKS',
        accent: 'cream' as const,
        stroke: '#FFF7E8',
        icon: 'chart' as const,
        posClass: 'is-bottom',
        deliverables: [
          'Rencana kampanye TikTok Ads (kanal iklan tunggal)',
          'Struktur evaluasi funnel & unit economics',
          'Audit sumber data & transparansi bukti',
          'GA4 terpasang · tanpa kampanye Google Ads atau klaim hasil GSC',
        ],
      },
    ],
    [articleSummary.total, activeCategoryCount, isLiveArticles]
  );

  return (
    <>
      {/* Celestial Starfield Callback to Slide 04 */}
      <div className="sb-synth-sky" aria-hidden="true">
        <div className="sb-synth-nebula sb-synth-nebula-1" />
        <div className="sb-synth-nebula sb-synth-nebula-2" />
        {SYNTH_STARS.map((star) => (
          <span
            key={star.id}
            className="sb-synth-star"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              opacity: star.opacity,
            }}
          />
        ))}
        {SYNTH_SPARKS.map((sp, i) => (
          <svg
            key={`ss-${i}`}
            viewBox="0 0 28 28"
            className="sb-synth-spark"
            style={{
              left: `${sp.x}%`,
              top: `${sp.y}%`,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
            }}
          >
            <path
              d="M14 2 C14.8 9.2, 18.8 13.2, 26 14 C18.8 14.8, 14.8 18.8, 14 26 C13.2 18.8, 9.2 14.8, 2 14 C9.2 13.2, 13.2 9.2, 14 2 Z"
              fill={sp.color}
            />
          </svg>
        ))}
      </div>

      <div
        className={`sb-synth-canvas sb-synth-constellation ${
          phase === 'converged' ? 'is-converged' : 'is-outer'
        }`}
        data-interactive="true"
      >
        <header className="sb-synth-head">
          <div>
            <div className="sb-synth-eyebrow">05 · Grand Synthesis · Callback to Slide 04</div>
            <h2 className="sb-synth-title">
              <span className="maskword">
                <span>Three Courses. One Storefront.</span>
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={handleReplay}
            className="sb-synth-replay pf-no-print"
            aria-label="Ulangi animasi sintesis"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ulangi sintesis</span>
          </button>
        </header>

        <div
          className="sb-synth-stage"
          role="region"
          aria-label="Konstelasi sintesis tiga mata kuliah menyatu ke storefront SobatBunda"
        >
          {/* Orbital Rings & Connecting Energy Paths (echoing Slide 04 colors) */}
          <svg
            viewBox="0 0 1120 460"
            preserveAspectRatio="xMidYMid meet"
            className="sb-synth-orbit-svg"
            aria-hidden="true"
          >
            <ellipse
              cx="560"
              cy="226"
              rx="368"
              ry="162"
              fill="none"
              stroke="#BCE4F4"
              strokeOpacity="0.22"
              strokeWidth="1.5"
              strokeDasharray="6 9"
              className="sb-synth-ring-outer"
            />
            <ellipse
              cx="560"
              cy="226"
              rx="212"
              ry="96"
              fill="none"
              stroke="#FCC4C4"
              strokeOpacity="0.24"
              strokeWidth="1.3"
              className="sb-synth-ring-inner"
            />

            {/* Connecting curved orbital arcs from each result group to central SobatBunda hub */}
            <path
              d="M 270 118 Q 418 118 504 206"
              fill="none"
              stroke="#BCE4F4"
              strokeWidth={focusedCourse === 'ecommerce' ? '3.4' : '2.4'}
              strokeOpacity={focusedCourse && focusedCourse !== 'ecommerce' ? '0.2' : '0.82'}
              strokeLinecap="round"
              pathLength={100}
              className="sb-synth-arc is-blue"
            />
            <path
              d="M 850 118 Q 702 118 616 206"
              fill="none"
              stroke="#FCC4C4"
              strokeWidth={focusedCourse === 'content' ? '3.4' : '2.4'}
              strokeOpacity={focusedCourse && focusedCourse !== 'content' ? '0.2' : '0.82'}
              strokeLinecap="round"
              pathLength={100}
              className="sb-synth-arc is-pink"
            />
            <path
              d="M 560 356 L 560 286"
              fill="none"
              stroke="#FFF7E8"
              strokeWidth={focusedCourse === 'analytics' ? '3.4' : '2.4'}
              strokeOpacity={focusedCourse && focusedCourse !== 'analytics' ? '0.2' : '0.85'}
              strokeLinecap="round"
              pathLength={100}
              className="sb-synth-arc is-cream"
            />
          </svg>

          {/* Central Assembled Sun Hub */}
          <div className="sb-synth-hub" aria-label="SobatBunda Storefront — 9 SKS Terpadu">
            <span className="sb-synth-hub-corona" aria-hidden="true" />
            <img
              src="/images/brand/logo.svg#svgView(viewBox(0,0,56,60))"
              alt=""
              className="sb-synth-hub-logo"
            />
            <strong>SobatBunda</strong>
            <span>Storefront</span>
            <small>9 SKS Terpadu</small>
          </div>

          {/* Three Verified Result Groups */}
          <div className="sb-synth-groups">
            {resultGroups.map((group, idx) => {
              const isFocused = focusedCourse === group.id;
              const isDimmed = focusedCourse !== null && !isFocused;
              return (
                <article
                  key={group.id}
                  style={{ '--syn-i': idx } as React.CSSProperties}
                  className={`sb-synth-group is-${group.accent} ${group.posClass} ${
                    isFocused ? 'is-focused' : ''
                  } ${isDimmed ? 'is-dimmed' : ''}`}
                  onMouseEnter={() => setFocusedCourse(group.id)}
                  onMouseLeave={() =>
                    setFocusedCourse((prev) => (prev === group.id ? null : prev))
                  }
                  onFocus={() => setFocusedCourse(group.id)}
                  onBlur={() =>
                    setFocusedCourse((prev) => (prev === group.id ? null : prev))
                  }
                  tabIndex={0}
                >
                  <div className="sb-synth-group-head">
                    <span className={`sb-synth-badge is-${group.accent}`} aria-hidden="true">
                      {group.icon === 'bag' ? (
                        <ShoppingBag className="w-4 h-4" strokeWidth={2.2} />
                      ) : group.icon === 'book' ? (
                        <BookOpen className="w-4 h-4" strokeWidth={2.2} />
                      ) : (
                        <LineChart className="w-4 h-4" strokeWidth={2.2} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <span className="sb-synth-sks">{group.sks}</span>
                      <h3>{group.subject}</h3>
                    </div>
                  </div>
                  <ul className="sb-synth-deliv-list">
                    {group.deliverables.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>

        <footer className="sb-synth-footer">
          <p className="sb-synth-takeaway">
            Berawal dari tiga mata kuliah terpisah — bermuara pada satu ekosistem digital SobatBunda yang jujur dan terukur.
          </p>
        </footer>
      </div>
    </>
  );
};
