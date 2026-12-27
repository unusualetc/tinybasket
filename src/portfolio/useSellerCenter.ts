import { useCallback, useEffect, useState } from 'react';
import {
  createEmptySellerCenterSnapshot,
  type SellerCenterPresentationSnapshot,
} from '../lib/sellerCenterTypes';

let cachedSnapshot: SellerCenterPresentationSnapshot | null = null;
let cachedAtMs = 0;
let inflightPromise: Promise<SellerCenterPresentationSnapshot> | null = null;
const CACHE_TTL_MS = 30_000;

export function invalidateSellerCenterCache(): void {
  cachedSnapshot = null;
  cachedAtMs = 0;
}

async function fetchSellerCenterPresentation(
  force = false
): Promise<SellerCenterPresentationSnapshot> {
  const now = Date.now();
  if (!force && cachedSnapshot && now - cachedAtMs < CACHE_TTL_MS) {
    return cachedSnapshot;
  }
  if (!force && inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      const res = await fetch('/api/live/seller-center/presentation', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        return createEmptySellerCenterSnapshot();
      }
      const data = (await res.json()) as SellerCenterPresentationSnapshot;
      if (!data || data.ok !== true) {
        return createEmptySellerCenterSnapshot();
      }
      cachedSnapshot = data;
      cachedAtMs = Date.now();
      return data;
    } catch {
      return createEmptySellerCenterSnapshot();
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export function useSellerCenter(active = true): {
  snapshot: SellerCenterPresentationSnapshot;
  loading: boolean;
  refresh: () => void;
} {
  const [snapshot, setSnapshot] = useState<SellerCenterPresentationSnapshot>(
    () => cachedSnapshot || createEmptySellerCenterSnapshot()
  );
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const next = await fetchSellerCenterPresentation(force);
      setSnapshot(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    void load(false);
  }, [active, load]);

  return {
    snapshot,
    loading,
    refresh: () => {
      void load(true);
    },
  };
}
