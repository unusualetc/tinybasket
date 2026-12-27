import React, { useEffect, useRef, useState } from 'react';
import {
  getArticleStockFallback,
  resolveArticleCoverImage,
} from '../../data/articleStockImages';
import { canonicalizeArticleCategory } from '../../lib/articlesData';
import { Doodle } from './Doodle';

export interface ResilientImageState {
  activeSrc: string;
  retryCount: number;
  usingFallback: boolean;
  exhausted?: boolean;
  sourceKey: string;
}

export function createResilientImageState(
  coverImage?: string | null,
  category?: string,
  slug?: string
): ResilientImageState {
  const primarySrc = resolveArticleCoverImage(coverImage, category, slug);
  const fallbackSrc = getArticleStockFallback(category, slug);
  return {
    activeSrc: primarySrc,
    retryCount: 0,
    usingFallback: Boolean(
      primarySrc === fallbackSrc && (!coverImage || primarySrc !== coverImage.trim())
    ),
    exhausted: false,
    sourceKey: `${primarySrc}::${fallbackSrc}`,
  };
}

export function resolveResilientImageTransition(
  current: ResilientImageState,
  event:
    | { type: 'props_changed'; coverImage?: string | null; category?: string; slug?: string }
    | { type: 'load_error'; maxRetries?: number; category?: string; slug?: string }
): {
  nextState: ResilientImageState;
  action: 'none' | 'retry' | 'fallback' | 'branded_fallback' | 'reset';
} {
  if (event.type === 'props_changed') {
    const fresh = createResilientImageState(event.coverImage, event.category, event.slug);
    if (fresh.sourceKey === current.sourceKey) {
      return { nextState: current, action: 'none' };
    }
    return { nextState: fresh, action: 'reset' };
  }

  const maxRetries = event.maxRetries ?? 1;
  const fallbackSrc = getArticleStockFallback(event.category, event.slug);

  if (!current.usingFallback && current.retryCount < maxRetries) {
    return {
      nextState: {
        ...current,
        retryCount: current.retryCount + 1,
      },
      action: 'retry',
    };
  }

  if (fallbackSrc && current.activeSrc !== fallbackSrc) {
    return {
      nextState: {
        ...current,
        activeSrc: fallbackSrc,
        usingFallback: true,
        exhausted: false,
      },
      action: 'fallback',
    };
  }

  if (!current.exhausted) {
    return {
      nextState: {
        ...current,
        exhausted: true,
      },
      action: 'branded_fallback',
    };
  }

  return { nextState: current, action: 'none' };
}

export interface ResilientArticleImageProps {
  coverImage?: string | null;
  category?: string;
  slug?: string;
  alt: string;
  title?: string;
  width?: number;
  height?: number;
  className?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  retryDelayMs?: number;
  maxRetries?: number;
}

export const ResilientArticleImage: React.FC<ResilientArticleImageProps> = ({
  coverImage,
  category,
  slug,
  alt,
  title,
  width,
  height,
  className,
  loading,
  decoding,
  fetchPriority,
  referrerPolicy = 'no-referrer',
  retryDelayMs = 700,
  maxRetries = 1,
}) => {
  const [state, setState] = useState<ResilientImageState>(() =>
    createResilientImageState(coverImage, category, slug)
  );
  const [retryNonce, setRetryNonce] = useState(0);
  const retryTimerRef = useRef<number | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const expectedSourceKey = createResilientImageState(coverImage, category, slug).sourceKey;

  useEffect(() => {
    if (retryTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    const transition = resolveResilientImageTransition(stateRef.current, {
      type: 'props_changed',
      coverImage,
      category,
      slug,
    });
    if (transition.action === 'reset') {
      setState(transition.nextState);
      setRetryNonce(0);
    }
  }, [expectedSourceKey, coverImage, category, slug]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const triggerErrorTransition = () => {
    const transition = resolveResilientImageTransition(stateRef.current, {
      type: 'load_error',
      maxRetries,
      category,
      slug,
    });

    if (transition.action === 'retry') {
      setState(transition.nextState);
      if (typeof window !== 'undefined') {
        if (retryTimerRef.current !== null) {
          window.clearTimeout(retryTimerRef.current);
        }
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          setRetryNonce((n) => n + 1);
        }, retryDelayMs);
      } else {
        setRetryNonce((n) => n + 1);
      }
      return;
    }

    if (
      transition.action === 'fallback' ||
      transition.action === 'branded_fallback'
    ) {
      setState(transition.nextState);
    }
  };

  // Recover from cached-error or pre-hydration broken image races (common in Safari/Chrome).
  // Require non-empty currentSrc so unstarted lazy-loaded images in WebKit are never treated as failed.
  useEffect(() => {
    if (state.exhausted) return;
    const img = imgRef.current;
    if (!img) return;
    if (img.complete && img.naturalWidth === 0 && Boolean(img.currentSrc)) {
      triggerErrorTransition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sourceKey, state.activeSrc, state.exhausted, retryNonce]);

  if (state.exhausted) {
    const displayCategory = category ? canonicalizeArticleCategory(category) : 'Jurnal Bunda';
    const containerClass = (className || '')
      .replace(/\b(?:block|inline-block|object-cover|object-contain)\b/g, '')
      .trim();
    return (
      <div
        role="img"
        aria-label={alt}
        title={title || alt}
        className={`${containerClass} flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#FFF7E8] via-[#FDEBD8] to-[#FCC4C4]/45 text-center p-4 select-none`}
      >
        <Doodle name="baby-head" size={40} className="w-9 h-9 sm:w-11 sm:h-11 opacity-90" />
        <span className="font-display text-sm sm:text-base font-bold text-[#6B1F2B] leading-tight">
          SobatBunda
        </span>
        <span className="font-body text-[11px] font-semibold text-[#4A2525]/70 line-clamp-1">
          {displayCategory}
        </span>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      key={`${state.sourceKey}:${retryNonce}`}
      src={state.activeSrc}
      alt={alt}
      title={title}
      width={width}
      height={height}
      referrerPolicy={referrerPolicy}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={triggerErrorTransition}
      className={className}
    />
  );
};
