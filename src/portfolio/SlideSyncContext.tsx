import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PresentationMode, SlideActionEvent } from './presenterSync';

export interface SlideSyncContextValue {
  mode: PresentationMode;
  slideId: string;
  slideState: Record<string, unknown>;
  setSlideValue: (slideId: string, key: string, value: unknown) => void;
  lastAction: SlideActionEvent | null;
  triggerAction: (slideId: string, name: string, payload?: unknown) => void;
}

const DEFAULT_CONTEXT: SlideSyncContextValue = {
  mode: 'normal',
  slideId: '',
  slideState: {},
  setSlideValue: () => {},
  lastAction: null,
  triggerAction: () => {},
};

const SlideSyncContext = createContext<SlideSyncContextValue>(DEFAULT_CONTEXT);

export interface SlideSyncProviderProps {
  mode: PresentationMode;
  slideId: string;
  slideState?: Record<string, unknown>;
  setSlideValue?: (slideId: string, key: string, value: unknown) => void;
  lastAction?: SlideActionEvent | null;
  triggerAction?: (slideId: string, name: string, payload?: unknown) => void;
  children: React.ReactNode;
}

const NOOP_SET = () => {};
const NOOP_ACTION = () => {};
const EMPTY_OBJ: Record<string, unknown> = {};

export const SlideSyncProvider: React.FC<SlideSyncProviderProps> = ({
  mode,
  slideId,
  slideState = EMPTY_OBJ,
  setSlideValue = NOOP_SET,
  lastAction = null,
  triggerAction = NOOP_ACTION,
  children,
}) => {
  const value = useMemo<SlideSyncContextValue>(
    () => ({
      mode,
      slideId,
      slideState,
      setSlideValue,
      lastAction,
      triggerAction,
    }),
    [mode, slideId, slideState, setSlideValue, lastAction, triggerAction]
  );

  return <SlideSyncContext.Provider value={value}>{children}</SlideSyncContext.Provider>;
};

export function useSlideSyncMode(): PresentationMode {
  return useContext(SlideSyncContext).mode;
}

export function useSlideSyncContext(): SlideSyncContextValue {
  return useContext(SlideSyncContext);
}

function resolveInitial<T>(initialValue: T | (() => T)): T {
  return typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
}

/**
 * Drop-in semantic state synchronization hook replacing local `useState` inside
 * interactive portfolio slides.
 *
 * - `normal` mode: behaves identically to `React.useState`.
 * - `presenter` mode: updates local state immediately and emits a semantic delta
 *   (`PATCH_SLIDE_STATE`) to Audience View (authoritative source).
 * - `audience` mode: reads strictly from Presenter View's authoritative synced state
 *   and suppresses outbound writes to guarantee zero echo loops or drift.
 */
export function useSyncedState<T>(
  key: string,
  initialValue: T | (() => T)
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const ctx = useContext(SlideSyncContext);
  const { mode, slideId, slideState, setSlideValue } = ctx;

  const hasSyncedValue =
    mode !== 'normal' &&
    Boolean(slideId) &&
    Object.prototype.hasOwnProperty.call(slideState, key);

  const syncedValue = hasSyncedValue ? (slideState[key] as T) : undefined;

  const [localValue, setLocalValue] = useState<T>(() => {
    if (hasSyncedValue) return syncedValue as T;
    return resolveInitial(initialValue);
  });

  // Keep a ref to the latest authoritative value so sequential functional updaters
  // in the same event tick stay accurate.
  const latestRef = useRef<T>(hasSyncedValue ? (syncedValue as T) : localValue);
  if (mode === 'audience') {
    latestRef.current = hasSyncedValue ? (syncedValue as T) : localValue;
  } else if (mode === 'presenter' && hasSyncedValue) {
    latestRef.current = syncedValue as T;
  } else {
    latestRef.current = localValue;
  }

  // When Presenter View remounts or hydrates a different snapshot, sync local copy.
  const prevSyncedRef = useRef<unknown>(syncedValue);
  useEffect(() => {
    if (mode !== 'presenter' || !hasSyncedValue) return;
    if (!Object.is(prevSyncedRef.current, syncedValue)) {
      prevSyncedRef.current = syncedValue;
      latestRef.current = syncedValue as T;
      setLocalValue(syncedValue as T);
    }
  }, [mode, hasSyncedValue, syncedValue]);

  const setValue = useCallback<React.Dispatch<React.SetStateAction<T>>>(
    (action) => {
      if (mode === 'audience') {
        // Audience View never originates or echoes interactive state mutations.
        return;
      }

      const prev = latestRef.current;
      const next =
        typeof action === 'function'
          ? (action as (prevState: T) => T)(prev)
          : action;

      latestRef.current = next;
      prevSyncedRef.current = next;
      setLocalValue(next);

      if (mode === 'presenter' && slideId) {
        setSlideValue(slideId, key, next);
      }
    },
    [mode, slideId, key, setSlideValue]
  );

  if (mode === 'audience' && hasSyncedValue) {
    return [syncedValue as T, setValue];
  }

  return [localValue, setValue];
}

/**
 * Subscribe to and emit semantic one-shot slide actions (e.g. animation replay,
 * trigger pulse, reset walkthrough) with actionId deduplication so Audience View
 * never double-fires an action.
 */
export function useSlideAction(
  name: string,
  handler: (payload?: unknown) => void
): (payload?: unknown) => void {
  const { mode, slideId, lastAction, triggerAction } = useContext(SlideSyncContext);
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const lastHandledIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (mode !== 'audience' || !lastAction) return;
    if (lastAction.slideId !== slideId || lastAction.name !== name) return;
    if (lastHandledIdRef.current === lastAction.actionId) return;
    lastHandledIdRef.current = lastAction.actionId;
    handlerRef.current(lastAction.payload);
  }, [mode, slideId, name, lastAction]);

  return useCallback(
    (payload?: unknown) => {
      if (mode === 'audience') return;
      handlerRef.current(payload);
      if (mode === 'presenter' && slideId) {
        triggerAction(slideId, name, payload);
      }
    },
    [mode, slideId, name, triggerAction]
  );
}
