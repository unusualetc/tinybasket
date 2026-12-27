import React, { useEffect, useRef, useState } from 'react';
import {
  getArticleStockFallback,
  resolveArticleCoverImage,
} from '../../data/articleStockImages';

export interface ResilientImageState {
  activeSrc: string;
  retryCount: number;
  usingFallback: boolean;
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
    sourceKey: `${primarySrc}::${fallbackSrc}`,
  };
}

export function resolveResilientImageTransition(
  current: ResilientImageState,
  event:
    | { type: 'props_changed'; coverImage?: string | null; category?: string; slug?: string }
    | { type: 'load_error'; maxRetries?: number; category?: string; slug?: string }
): { nextState: ResilientImageState; action: 'none' | 'retry' | 'fallback' | 'reset' } {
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
      },
      action: 'fallback',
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

  useEffect(() => {
    if (retryTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setState((prev) => {
      const transition = resolveResilientImageTransition(prev, {
        type: 'props_changed',
        coverImage,
        category,
        slug,
      });
      if (transition.action === 'reset') {
        setRetryNonce(0);
        return transition.nextState;
      }
      return prev;
    });
  }, [coverImage, category, slug]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const handleError = () => {
    const transition = resolveResilientImageTransition(state, {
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

    if (transition.action === 'fallback') {
      setState(transition.nextState);
    }
  };

  return (
    <img
      key={`${state.sourceKey}:${retryNonce}`}
      src={state.activeSrc}
      alt={alt}
      title={title}
      referrerPolicy={referrerPolicy}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={handleError}
      className={className}
    />
  );
};
