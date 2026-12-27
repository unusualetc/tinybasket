import React, { useEffect, useLayoutEffect, useState } from 'react';
import { getStickyHeaderHeight } from '../../lib/articleToc';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface ArticleReadingProgressProps {
  targetRef: React.RefObject<HTMLElement | null>;
  resetKey?: string;
}

export const ArticleReadingProgress: React.FC<ArticleReadingProgressProps> = ({
  targetRef,
  resetKey,
}) => {
  const [progress, setProgress] = useState(0);
  const [headerOffset, setHeaderOffset] = useState<number>(96);

  useIsomorphicLayoutEffect(() => {
    setProgress(0);
  }, [resetKey]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let rafId: number | null = null;

    const measureAndUpdate = () => {
      rafId = null;
      const topOffset = getStickyHeaderHeight();
      setHeaderOffset((prev) => (prev === topOffset ? prev : topOffset));
      document.documentElement.style.setProperty(
        '--article-sticky-offset',
        `${topOffset}px`
      );

      const contentEl = targetRef.current;
      if (!contentEl) {
        setProgress(0);
        return;
      }

      const rect = contentEl.getBoundingClientRect();
      const viewportH = window.innerHeight || document.documentElement.clientHeight;
      const readableStart = rect.top - topOffset;
      const readableSpan = Math.max(1, rect.height - Math.min(rect.height, viewportH * 0.65));

      let nextProgress = 0;
      if (readableStart >= 0) {
        nextProgress = 0;
      } else if (rect.bottom <= viewportH) {
        nextProgress = 1;
      } else {
        nextProgress = Math.min(1, Math.max(0, -readableStart / readableSpan));
      }

      setProgress((prev) => (Math.abs(prev - nextProgress) < 0.002 ? prev : nextProgress));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(measureAndUpdate);
    };

    measureAndUpdate();

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.visualViewport?.addEventListener('resize', scheduleUpdate, { passive: true });

    let headerObserver: ResizeObserver | null = null;
    const headerEl = document.querySelector<HTMLElement>('[data-site-header="true"]');
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      headerObserver = new ResizeObserver(scheduleUpdate);
      headerObserver.observe(headerEl);
    }

    let contentObserver: ResizeObserver | null = null;
    if (targetRef.current && typeof ResizeObserver !== 'undefined') {
      contentObserver = new ResizeObserver(scheduleUpdate);
      contentObserver.observe(targetRef.current);
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('resize', scheduleUpdate);
      headerObserver?.disconnect();
      contentObserver?.disconnect();
    };
  }, [targetRef, resetKey]);

  const percent = Math.round(progress * 100);

  return (
    <div
      role="progressbar"
      aria-label="Progres membaca artikel"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={{ top: `${headerOffset}px` }}
      className="article-reading-progress-track"
    >
      <div
        style={{ transform: `scaleX(${progress})` }}
        className="article-reading-progress-fill"
      />
    </div>
  );
};
