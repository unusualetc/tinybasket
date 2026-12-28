import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createEmptyPresentationSnapshot,
  fetchLivePresentationSnapshot,
  normalizePresentationSnapshot,
} from '../lib/liveChroniclePresentation';
import type { LivePresentationSnapshot } from '../lib/liveChronicleTypes';
import { deriveLiveChronicle, type LiveChronicleDerived } from './liveChronicleEngine';

/**
 * Shared client-side store/hook for Slides 13, 14, and 15.
 * - Single authoritative source: GET /api/live/presentation (Batch 01 backend)
 * - Zero Gemini API calls on slide load
 * - Retains clearly flagged last-known-good snapshot when network fails
 *   (never silently presents stale data as current)
 */

const CACHE_TTL_MS = 30_000;
const LAST_KNOWN_GOOD_KEY = 'sobatbunda:live-chronicle:last-known-good:v1';

export type LiveChronicleFetchStatus = 'loading' | 'ready' | 'empty' | 'unconfigured' | 'error';

interface ChronicleStoreState {
  status: LiveChronicleFetchStatus;
  snapshot: LivePresentationSnapshot | null;
  lastKnownGoodAtIso: string | null;
  isStale: boolean;
  errorMessage: string | null;
  fetchedAtMs: number;
}

const listeners = new Set<() => void>();
let inflightPromise: Promise<void> | null = null;
let sharedState: ChronicleStoreState = {
  status: 'loading',
  snapshot: null,
  lastKnownGoodAtIso: null,
  isStale: false,
  errorMessage: null,
  fetchedAtMs: 0,
};

function notifyListeners() {
  for (const fn of listeners) fn();
}

function readPersistedLastKnownGood(): {
  snapshot: LivePresentationSnapshot;
  savedAtIso: string;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_KNOWN_GOOD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      snapshot?: LivePresentationSnapshot;
      savedAtIso?: string;
    };
    const normalized = normalizePresentationSnapshot(parsed?.snapshot);
    if (normalized && typeof parsed?.savedAtIso === 'string') {
      return { snapshot: normalized, savedAtIso: parsed.savedAtIso };
    }
    return null;
  } catch {
    return null;
  }
}

function writePersistedLastKnownGood(snapshot: LivePresentationSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      LAST_KNOWN_GOOD_KEY,
      JSON.stringify({ snapshot, savedAtIso: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

export async function refreshLiveChronicle(force = false): Promise<void> {
  const now = Date.now();
  if (
    !force &&
    sharedState.snapshot &&
    !sharedState.isStale &&
    now - sharedState.fetchedAtMs < CACHE_TTL_MS
  ) {
    return;
  }
  if (inflightPromise) return inflightPromise;

  if (!sharedState.snapshot) {
    sharedState = { ...sharedState, status: 'loading', errorMessage: null };
    notifyListeners();
  }

  inflightPromise = (async () => {
    try {
      const snapshot = await fetchLivePresentationSnapshot();
      const nextStatus: LiveChronicleFetchStatus =
        snapshot.source === 'unconfigured'
          ? 'unconfigured'
          : snapshot.sessions.length === 0
          ? 'empty'
          : 'ready';

      if (snapshot.source === 'backend_live' || snapshot.source === 'empty') {
        writePersistedLastKnownGood(snapshot);
      }

      sharedState = {
        status: nextStatus,
        snapshot,
        lastKnownGoodAtIso: snapshot.generatedAtIso,
        isStale: false,
        errorMessage: null,
        fetchedAtMs: Date.now(),
      };
    } catch (err) {
      const fallback = sharedState.snapshot
        ? { snapshot: sharedState.snapshot, savedAtIso: sharedState.lastKnownGoodAtIso || sharedState.snapshot.generatedAtIso }
        : readPersistedLastKnownGood();

      const msg =
        err instanceof Error ? err.message : 'Gagal terhubung ke server LIVE Chronicle.';

      sharedState = {
        status: 'error',
        snapshot: fallback?.snapshot ?? null,
        lastKnownGoodAtIso: fallback?.savedAtIso ?? null,
        isStale: Boolean(fallback?.snapshot),
        errorMessage: msg,
        fetchedAtMs: Date.now(),
      };
    } finally {
      inflightPromise = null;
      notifyListeners();
    }
  })();

  return inflightPromise;
}

export function resetLiveChronicleCacheForTests(): void {
  sharedState = {
    status: 'loading',
    snapshot: null,
    lastKnownGoodAtIso: null,
    isStale: false,
    errorMessage: null,
    fetchedAtMs: 0,
  };
  inflightPromise = null;
}

/**
 * Forces the next presentation render (Slides 13–15) to fetch fresh data
 * immediately after an upload, edit, merge, delete, or UTS config update.
 */
export function invalidateLiveChronicleCache(): void {
  sharedState = { ...sharedState, fetchedAtMs: 0 };
  if (listeners.size > 0) {
    void refreshLiveChronicle(true);
  }
}

export interface UseLiveChronicleResult {
  status: LiveChronicleFetchStatus;
  snapshot: LivePresentationSnapshot;
  derived: LiveChronicleDerived;
  isStale: boolean;
  lastKnownGoodAtIso: string | null;
  errorMessage: string | null;
  refresh: () => void;
}

export function useLiveChronicle(): UseLiveChronicleResult {
  const [state, setState] = useState<ChronicleStoreState>(sharedState);

  useEffect(() => {
    const sync = () => setState({ ...sharedState });
    listeners.add(sync);
    void refreshLiveChronicle(false);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const refresh = useCallback(() => {
    void refreshLiveChronicle(true);
  }, []);

  const safeSnapshot = useMemo(() => {
    const normalized = state.snapshot ? normalizePresentationSnapshot(state.snapshot) : null;
    return (
      normalized ??
      createEmptyPresentationSnapshot(state.status === 'unconfigured' ? 'unconfigured' : 'empty')
    );
  }, [state.snapshot, state.status]);

  const derived = useMemo(() => deriveLiveChronicle(safeSnapshot), [safeSnapshot]);

  return {
    status: state.status,
    snapshot: safeSnapshot,
    derived,
    isStale: state.isStale,
    lastKnownGoodAtIso: state.lastKnownGoodAtIso,
    errorMessage: state.errorMessage,
    refresh,
  };
}
