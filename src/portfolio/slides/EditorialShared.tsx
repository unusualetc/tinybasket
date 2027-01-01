import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Layers, X } from 'lucide-react';
import type { EvidenceTier } from '../portfolioData';
import type { Article } from '../../lib/articlesData';

export interface LightboxPayload {
  title: string;
  subtitle: string;
  tier: EvidenceTier;
  image?: string;
  bodyParagraphs: string[];
  metaPairs?: Array<{ label: string; value: string }>;
}

export interface SlideRenderProps {
  isActive: boolean;
  visitEpoch: number;
  onGoToSlide: (slideNumber: number) => void;
  onOpenLightbox: (payload: LightboxPayload) => void;
  liveArticles: Article[];
  isLiveArticles?: boolean;
  flowRunning?: boolean;
  onRunFlow?: () => void;
  isLightboxOpen?: boolean;
  activeStep?: number;
  onSelectStep?: (step: number) => void;
}

export function formatIdr(value: number): string {
  const abs = Math.abs(Math.round(value));
  const prefix = value < 0 ? '−Rp' : 'Rp';
  return `${prefix}${abs.toLocaleString('id-ID')}`;
}

export function useCountUp(
  target: number,
  active: boolean,
  triggerKey: number,
  durationMs = 1200
): number {
  const [value, setValue] = useState<number>(target);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setValue(target);
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!active || reduced) {
      setValue(target);
      return;
    }

    let raf = 0;
    const startVal = 0;
    const began = performance.now();
    setValue(0);

    const frame = (now: number) => {
      const p = Math.min(1, (now - began) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(startVal + (target - startVal) * eased);
      if (p < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        setValue(target);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target, active, triggerKey, durationMs]);

  return value;
}

/**
 * Animated number interpolation for reactive calculators (such as Slide 18 sliders).
 */
export const SmoothCounter: React.FC<{
  value: number;
  formatter?: (v: number) => string;
  durationMs?: number;
  className?: string;
}> = ({
  value,
  formatter = (v) => Math.round(v).toLocaleString('id-ID'),
  durationMs = 340,
  className = '',
}) => {
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(value);
      return;
    }
    const startVal = display;
    const delta = value - startVal;
    if (Math.abs(delta) < 0.001) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(startVal + delta * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setDisplay(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, durationMs]);

  return <span className={`portfolio-tabular ${className}`}>{formatter(display)}</span>;
};

/**
 * Unboxed typographic status label honoring zero-pill discipline.
 */
export const EvidenceStatusText: React.FC<{
  tier: EvidenceTier;
  dark?: boolean;
  className?: string;
}> = ({ tier, dark = false, className = '' }) => {
  if (tier === 'verified') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide whitespace-nowrap ${
          dark ? 'text-[#BCE4F4]' : 'text-[#2D6E26]'
        } ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Terverifikasi di Sistem</span>
      </span>
    );
  }
  if (tier === 'conceptual') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide whitespace-nowrap ${
          dark ? 'text-[#FCC4C4]' : 'text-[#8C4C00]'
        } ${className}`}
      >
        <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Konsep / Model Simulasi</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide whitespace-nowrap ${
        dark ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]'
      } ${className}`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Menunggu Bukti Tim</span>
    </span>
  );
};

/**
 * Clean accessible modal for inspecting dense tables/matrices without polluting the stage.
 */
export const KeynoteModal: React.FC<{
  open: boolean;
  onClose: () => void;
  kicker?: string;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, kicker, title, children }) => {
  if (!open) return null;
  return (
    <div
      className="sb-modal-backdrop pf-no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-interactive="true"
      onClick={onClose}
    >
      <div className="sb-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sb-modal-head">
          <div>
            {kicker && <p className="kicker opacity-75">{kicker}</p>}
            <h3 className="sb-modal-title">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela detail"
            className="sb-modal-close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="sb-modal-body pf-scroll-subtle">{children}</div>
      </div>
    </div>
  );
};
