import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from 'motion/react';

export const KEYNOTE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SLIDE_TRANSITION: Transition = {
  duration: 0.52,
  ease: KEYNOTE_EASE,
};

export const CONTENT_TRANSITION: Transition = {
  duration: 0.42,
  ease: KEYNOTE_EASE,
};

/**
 * Masked editorial headline reveal using compositor transforms & clip-path.
 * Instantly visible when prefers-reduced-motion is active or during print.
 */
export const MaskedHeadline: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
}> = ({ children, className = '', delay = 0, as = 'h2' }) => {
  const reduced = useReducedMotion();
  const Tag = motion[as] as React.ComponentType<any>;

  if (reduced) {
    const PlainTag = as;
    return <PlainTag className={className}>{children}</PlainTag>;
  }

  return (
    <div className="overflow-hidden">
      <Tag
        initial={{ opacity: 0, y: '28%' }}
        animate={{ opacity: 1, y: '0%' }}
        transition={{ duration: 0.54, delay, ease: KEYNOTE_EASE }}
        className={className}
      >
        {children}
      </Tag>
    </div>
  );
};

/**
 * Editorial clip-path image reveal with subtle photographic zoom settle (1.06 -> 1.0).
 */
export const ClipImageReveal: React.FC<{
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  delay?: number;
  aspectClass?: string;
  children?: React.ReactNode;
}> = ({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  delay = 0.08,
  aspectClass = '',
  children,
}) => {
  const reduced = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.div
      initial={
        reduced
          ? false
          : { opacity: 0, clipPath: 'inset(8% 0% 8% 0% round 18px)' }
      }
      animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 18px)' }}
      transition={{ duration: 0.62, delay, ease: KEYNOTE_EASE }}
      className={`relative overflow-hidden pf-print-visible ${aspectClass} ${className}`}
    >
      {!imgFailed ? (
        <motion.img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          initial={reduced ? false : { scale: 1.07 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.72, delay, ease: KEYNOTE_EASE }}
          className={imgClassName}
        />
      ) : (
        <div className="w-full h-full min-h-[160px] flex flex-col items-center justify-center p-4 text-center bg-[#F6EFE2] text-[#6B1F2B]">
          <span className="portfolio-display text-sm font-bold">{alt}</span>
        </div>
      )}
      {children}
    </motion.div>
  );
};

/**
 * Step-gated narrative reveal block. Keeps interactive accessibility intact,
 * honors revealAll & prefers-reduced-motion, and never uses layout-blocking positioning.
 */
export const NarrativeStage: React.FC<{
  visible: boolean;
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left' | 'none';
  'data-interactive'?: string;
}> = ({
  visible,
  children,
  className = '',
  delay = 0,
  direction = 'up',
  'data-interactive': dataInteractive,
}) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <div
        data-interactive={dataInteractive}
        className={`${className} ${visible ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}
        aria-hidden={!visible}
      >
        {children}
      </div>
    );
  }

  const offset =
    direction === 'up'
      ? { y: 18, x: 0 }
      : direction === 'left'
      ? { x: 20, y: 0 }
      : { x: 0, y: 0 };

  return (
    <motion.div
      data-interactive={dataInteractive}
      initial={false}
      animate={
        visible
          ? { opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }
          : { opacity: 0.14, ...offset, filter: 'blur(1.5px)' }
      }
      transition={{ duration: 0.44, delay: visible ? delay : 0, ease: KEYNOTE_EASE }}
      className={`pf-print-visible ${className} ${
        visible ? '' : 'pointer-events-none select-none'
      }`}
      aria-hidden={!visible}
    >
      {children}
    </motion.div>
  );
};

/**
 * Smooth animated numerical counter for verified stats & financial waterfall changes.
 */
export const AnimatedCounter: React.FC<{
  value: number;
  formatter?: (val: number) => string;
  durationMs?: number;
  className?: string;
}> = ({
  value,
  formatter = (v) => Math.round(v).toLocaleString('id-ID'),
  durationMs = 420,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);
  const prevRef = useRef<number>(value);

  useEffect(() => {
    if (reduced || typeof window === 'undefined') {
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    const startVal = prevRef.current;
    const delta = value - startVal;
    if (Math.abs(delta) < 0.001) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + delta * eased;
      setDisplay(current);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
        setDisplay(value);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, reduced]);

  return <span className={`portfolio-tabular ${className}`}>{formatter(display)}</span>;
};

/**
 * SVG path drawing helper for custom architectural & funnel diagrams.
 */
export const AnimatedSvgPath: React.FC<{
  d: string;
  stroke: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  delay?: number;
  duration?: number;
  opacity?: number;
  active?: boolean;
}> = ({
  d,
  stroke,
  strokeWidth = 2,
  strokeDasharray,
  delay = 0.1,
  duration = 0.7,
  opacity = 1,
  active = true,
}) => {
  const reduced = useReducedMotion();
  if (reduced) {
    return (
      <path
        d={d}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        strokeLinecap="round"
        opacity={active ? opacity : 0.2}
      />
    );
  }
  return (
    <motion.path
      d={d}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={strokeDasharray}
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: active ? 1 : 0.35, opacity: active ? opacity : 0.25 }}
      transition={{ duration, delay, ease: KEYNOTE_EASE }}
    />
  );
};

/**
 * Slide transition wrapper using directional keynote choreography.
 */
export const KeynoteSlideStage: React.FC<{
  slideKey: string;
  direction: 'next' | 'prev';
  children: React.ReactNode;
}> = ({ slideKey, direction, children }) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className="w-full h-full flex flex-col min-h-0">{children}</div>;
  }

  const xOffset = direction === 'next' ? 36 : -36;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={slideKey}
        initial={{ opacity: 0, x: xOffset, scale: 0.992 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: -xOffset * 0.6, scale: 0.994 }}
        transition={SLIDE_TRANSITION}
        className="w-full h-full flex flex-col min-h-0 pf-print-visible"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
