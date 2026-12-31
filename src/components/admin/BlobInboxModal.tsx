import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudDownload,
  CopyCheck,
  FileImage,
  Loader2,
  PauseCircle,
  Play,
  RefreshCw,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { LiveBlobInboxItem, LiveBlobInboxStatus } from '../../lib/liveChronicleTypes';

export type BlobQueueEntryState =
  | 'queued'
  | 'processing'
  | 'imported'
  | 'duplicate'
  | 'failed'
  | 'paused';

export interface BlobInboxQueueState {
  running: boolean;
  pausedByAuth: boolean;
  pausedReason: string | null;
  pendingPathnames: string[];
  totalCount: number;
  completedCount: number;
  entryStatus: Record<string, { state: BlobQueueEntryState; message?: string }>;
}

export function createInitialBlobInboxQueueState(): BlobInboxQueueState {
  return {
    running: false,
    pausedByAuth: false,
    pausedReason: null,
    pendingPathnames: [],
    totalCount: 0,
    completedCount: 0,
    entryStatus: {},
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusBadgeMeta(status: LiveBlobInboxStatus): { label: string; className: string } {
  switch (status) {
    case 'imported':
      return {
        label: 'Imported',
        className: 'bg-[#E2F4DF] text-[#1F5A1A] border-[#1F5A1A]/25',
      };
    case 'duplicate':
      return {
        label: 'Duplicate',
        className: 'bg-[#B5E1EF]/45 text-[#092B58] border-[#092B58]/20',
      };
    case 'failed':
      return {
        label: 'Failed',
        className: 'bg-[#FCC4C4]/70 text-[#791F30] border-[#791F30]/35',
      };
    default:
      return {
        label: 'New',
        className: 'bg-[#FCF7E8] text-[#092B58] border-[#092B58]/20',
      };
  }
}

/**
 * Lazy-loaded authenticated thumbnail fetched strictly with Bearer token
 * and only once the row scrolls into the viewport.
 */
const LazyBlobThumbnail: React.FC<{
  url: string;
  token: string;
  alt: string;
  onUnauthorized: (message: string) => void;
}> = ({ url, token, alt, onUnauthorized }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState<boolean>(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  useEffect(() => {
    if (!inView || !token) return;
    let active = true;
    let objectUrl: string | null = null;
    setLoading(true);
    setFailed(false);

    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized('Sesi admin berakhir saat memuat thumbnail. Silakan masuk kembali.');
          throw new Error('Unauthorized');
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [inView, url, token, onUnauthorized]);

  return (
    <div
      ref={containerRef}
      className="w-12 h-12 rounded-xl overflow-hidden border border-[#092B58]/15 bg-[#E7F6FA]/70 flex items-center justify-center shrink-0"
    >
      {blobUrl ? (
        <img
          src={blobUrl}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
        />
      ) : failed ? (
        <FileImage className="w-4 h-4 text-[#092B58]/45" />
      ) : loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#092B58]/45" />
      ) : (
        <FileImage className="w-4 h-4 text-[#092B58]/30" />
      )}
    </div>
  );
};

export interface BlobInboxModalProps {
  open: boolean;
  token: string;
  items: LiveBlobInboxItem[];
  setItems: React.Dispatch<React.SetStateAction<LiveBlobInboxItem[]>>;
  nextCursor: string | null;
  setNextCursor: React.Dispatch<React.SetStateAction<string | null>>;
  hasMore: boolean;
  setHasMore: React.Dispatch<React.SetStateAction<boolean>>;
  selectedMap: Record<string, boolean>;
  setSelectedMap: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  queueState: BlobInboxQueueState;
  setQueueState: React.Dispatch<React.SetStateAction<BlobInboxQueueState>>;
  hintBroadcastPhoto: boolean;
  setHintBroadcastPhoto: (next: boolean) => void;
  onClose: () => void;
  onImportBatchComplete: () => Promise<void>;
  onUnauthorized: (message: string) => void;
}

const PAGE_LIMIT = 20;
const BATCH_CONCURRENCY = 1;

export const BlobInboxModal: React.FC<BlobInboxModalProps> = ({
  open,
  token,
  items,
  setItems,
  nextCursor,
  setNextCursor,
  hasMore,
  setHasMore,
  selectedMap,
  setSelectedMap,
  queueState,
  setQueueState,
  hintBroadcastPhoto,
  setHintBroadcastPhoto,
  onClose,
  onImportBatchComplete,
  onUnauthorized,
}) => {
  const [loadingList, setLoadingList] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [listError, setListError] = useState<string>('');
  const [listNotice, setListNotice] = useState<string>('');
  const [providerLabel, setProviderLabel] = useState<string>('');
  const [hasLoadedOnce, setHasLoadedOnce] = useState<boolean>(false);

  const authHaltedRef = useRef<boolean>(false);
  const tokenRef = useRef<string>(token);
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const fetchInboxPage = useCallback(
    async (opts: { cursor?: string | null; append?: boolean }) => {
      const currentToken = tokenRef.current;
      if (!currentToken) return;
      if (opts.append) setLoadingMore(true);
      else setLoadingList(true);
      setListError('');

      try {
        const qs = new URLSearchParams({ limit: String(PAGE_LIMIT) });
        if (opts.cursor) qs.set('cursor', opts.cursor);
        const res = await fetch(`/api/live/blob-inbox?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${currentToken}` },
          cache: 'no-store',
        });
        if (res.status === 401) {
          const data = await res.json().catch(() => ({}));
          onUnauthorized(
            data?.error || 'Sesi berakhir saat memuat daftar Vercel Blob. Silakan masuk kembali.'
          );
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data?.error || `HTTP ${res.status}`);
        }
        const incoming = Array.isArray(data.items) ? (data.items as LiveBlobInboxItem[]) : [];
        setProviderLabel(data.provider === 'local-dev' ? 'Local preview inbox' : 'Vercel Blob');
        setItems((prev) => {
          if (!opts.append) return incoming;
          const byPath = new Map(prev.map((i) => [i.pathname, i]));
          for (const item of incoming) byPath.set(item.pathname, item);
          return Array.from(byPath.values());
        });
        setNextCursor(typeof data.nextCursor === 'string' ? data.nextCursor : null);
        setHasMore(Boolean(data.hasMore && data.nextCursor));
        setHasLoadedOnce(true);
      } catch (err: any) {
        setListError(err?.message || 'Gagal memuat daftar screenshot dari Vercel Blob.');
      } finally {
        setLoadingList(false);
        setLoadingMore(false);
      }
    },
    [onUnauthorized, setHasMore, setItems, setNextCursor]
  );

  useEffect(() => {
    if (open && token && !hasLoadedOnce && !loadingList && items.length === 0) {
      void fetchInboxPage({ append: false });
    }
  }, [open, token, hasLoadedOnce, loadingList, items.length, fetchInboxPage]);

  const counts = useMemo(() => {
    let newCount = 0;
    let importedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;
    for (const item of items) {
      if (item.status === 'imported') importedCount += 1;
      else if (item.status === 'duplicate') duplicateCount += 1;
      else if (item.status === 'failed') failedCount += 1;
      else newCount += 1;
    }
    return { newCount, importedCount, duplicateCount, failedCount };
  }, [items]);

  const selectedPathnames = useMemo(
    () => items.filter((item) => selectedMap[item.pathname]).map((item) => item.pathname),
    [items, selectedMap]
  );

  const allVisibleSelected = items.length > 0 && selectedPathnames.length === items.length;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedMap({});
    } else {
      const next: Record<string, boolean> = {};
      for (const item of items) next[item.pathname] = true;
      setSelectedMap(next);
    }
  };

  const toggleSelectOne = (pathname: string) => {
    setSelectedMap((prev) => ({ ...prev, [pathname]: !prev[pathname] }));
  };

  const runQueue = useCallback(
    async (pathnamesToProcess: string[], isResume = false) => {
      const uniquePaths = Array.from(new Set(pathnamesToProcess.filter(Boolean)));
      if (uniquePaths.length === 0) {
        setListNotice('Tidak ada file yang perlu diproses.');
        return;
      }

      authHaltedRef.current = false;
      setListError('');
      setListNotice('');

      setQueueState((prev) => {
        const nextEntries: BlobInboxQueueState['entryStatus'] = isResume ? { ...prev.entryStatus } : {};
        for (const p of uniquePaths) {
          nextEntries[p] = { state: 'queued', message: 'Menunggu antrean…' };
        }
        return {
          running: true,
          pausedByAuth: false,
          pausedReason: null,
          pendingPathnames: [...uniquePaths],
          totalCount: isResume ? prev.totalCount : uniquePaths.length,
          completedCount: isResume ? prev.completedCount : 0,
          entryStatus: nextEntries,
        };
      });

      const pendingSet = new Set(uniquePaths);
      let cursorIdx = 0;
      let importedOk = 0;
      let dupCount = 0;
      let failCount = 0;
      let haltedByAuth = false;
      let haltedByQuota = false;
      let quotaMessage = '';

      const worker = async () => {
        while (!authHaltedRef.current && !haltedByQuota) {
          const myIdx = cursorIdx;
          cursorIdx += 1;
          if (myIdx >= uniquePaths.length) break;
          const pathname = uniquePaths[myIdx];

          setQueueState((prev) => ({
            ...prev,
            entryStatus: {
              ...prev.entryStatus,
              [pathname]: { state: 'processing', message: 'Memvalidasi & mengekstrak…' },
            },
          }));

          try {
            const res = await fetch('/api/live/blob-inbox/import', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${tokenRef.current}`,
              },
              body: JSON.stringify({
                pathname,
                hintBroadcastPhoto,
              }),
            });

            if (res.status === 401) {
              const errData = await res.json().catch(() => ({}));
              const reason =
                errData?.error ||
                'Sesi admin berakhir. Antrean import dijeda dan dapat dilanjutkan setelah masuk kembali.';
              authHaltedRef.current = true;
              haltedByAuth = true;
              const remaining = Array.from(pendingSet);
              setQueueState((prev) => {
                const pausedEntries = { ...prev.entryStatus };
                for (const p of remaining) {
                  pausedEntries[p] = { state: 'paused', message: 'Dijeda — perlu login ulang' };
                }
                return {
                  ...prev,
                  running: false,
                  pausedByAuth: true,
                  pausedReason: reason,
                  pendingPathnames: remaining,
                  entryStatus: pausedEntries,
                };
              });
              onUnauthorized(reason);
              return;
            }

            const data = await res.json().catch(() => ({}));
            if (res.status === 429 || data?.code === 'GEMINI_QUOTA_EXHAUSTED') {
              const errMsg =
                data?.error ||
                'Kuota Gemini sedang habis (HTTP 429). Ekstraksi otomatis dihentikan sementara — Anda tetap dapat membuat sesi secara manual.';
              haltedByQuota = true;
              quotaMessage = errMsg;
              failCount += 1;
              pendingSet.delete(pathname);
              const updatedQuotaItem = data?.item as LiveBlobInboxItem | undefined;
              if (updatedQuotaItem) {
                setItems((prev) =>
                  prev.map((item) => (item.pathname === pathname ? updatedQuotaItem : item))
                );
              } else {
                setItems((prev) =>
                  prev.map((item) =>
                    item.pathname === pathname
                      ? { ...item, status: 'failed', lastError: errMsg }
                      : item
                  )
                );
              }
              const remaining = Array.from(pendingSet);
              setQueueState((prev) => {
                const nextEntries = {
                  ...prev.entryStatus,
                  [pathname]: { state: 'failed' as BlobQueueEntryState, message: errMsg },
                };
                for (const p of remaining) {
                  nextEntries[p] = {
                    state: 'paused',
                    message: 'Dihentikan — kuota Gemini habis (HTTP 429)',
                  };
                }
                return {
                  ...prev,
                  completedCount: prev.completedCount + 1,
                  pendingPathnames: remaining,
                  entryStatus: nextEntries,
                };
              });
              return;
            }

            if (!res.ok || !data.ok) {
              const errMsg =
                res.status === 504
                  ? 'Server timeout (HTTP 504) saat mengekstrak gambar. Coba klik Retry untuk memproses ulang file ini.'
                  : data?.error || `HTTP ${res.status}`;
              failCount += 1;
              pendingSet.delete(pathname);
              setItems((prev) =>
                prev.map((item) =>
                  item.pathname === pathname
                    ? { ...item, status: 'failed', lastError: errMsg }
                    : item
                )
              );
              setQueueState((prev) => ({
                ...prev,
                completedCount: prev.completedCount + 1,
                pendingPathnames: Array.from(pendingSet),
                entryStatus: {
                  ...prev.entryStatus,
                  [pathname]: { state: 'failed', message: errMsg },
                },
              }));
              continue;
            }

            const updatedItem = data.item as LiveBlobInboxItem | undefined;
            const outcome: 'imported' | 'duplicate' | 'failed' =
              data.outcome === 'duplicate'
                ? 'duplicate'
                : data.outcome === 'failed'
                ? 'failed'
                : 'imported';

            if (outcome === 'imported') importedOk += 1;
            else if (outcome === 'duplicate') dupCount += 1;
            else failCount += 1;

            pendingSet.delete(pathname);
            if (updatedItem) {
              setItems((prev) =>
                prev.map((item) => (item.pathname === pathname ? updatedItem : item))
              );
            }
            setQueueState((prev) => ({
              ...prev,
              completedCount: prev.completedCount + 1,
              pendingPathnames: Array.from(pendingSet),
              entryStatus: {
                ...prev.entryStatus,
                [pathname]: {
                  state: outcome,
                  message:
                    data.message ||
                    (outcome === 'imported'
                      ? updatedItem?.needsAttention
                        ? 'Diimpor (Needs Attention — cek tanggal LIVE)'
                        : 'Berhasil diimpor'
                      : outcome === 'duplicate'
                      ? 'Duplikat dilewati'
                      : 'Gagal diproses'),
                },
              },
            }));
          } catch (err: any) {
            const errMsg = err?.message || 'Koneksi terputus saat mengimpor file.';
            failCount += 1;
            pendingSet.delete(pathname);
            setQueueState((prev) => ({
              ...prev,
              completedCount: prev.completedCount + 1,
              pendingPathnames: Array.from(pendingSet),
              entryStatus: {
                ...prev.entryStatus,
                [pathname]: { state: 'failed', message: errMsg },
              },
            }));
          }
        }
      };

      const workers: Array<Promise<void>> = [];
      const count = Math.min(BATCH_CONCURRENCY, uniquePaths.length);
      for (let i = 0; i < count; i += 1) {
        workers.push(worker());
      }
      await Promise.all(workers);

      if (!haltedByAuth) {
        setQueueState((prev) => ({
          ...prev,
          running: false,
          pausedByAuth: false,
          pausedReason: haltedByQuota ? quotaMessage : null,
          pendingPathnames: haltedByQuota ? Array.from(pendingSet) : [],
        }));
        if (haltedByQuota) {
          setListError(
            `${quotaMessage} (${importedOk} berhasil diimpor sebelum berhenti, ${pendingSet.size} file antrean ditahan).`
          );
        } else {
          setListNotice(
            `Proses selesai: ${importedOk} diimpor, ${dupCount} duplikat dilewati${failCount > 0 ? `, ${failCount} gagal` : ''}.`
          );
        }
        await onImportBatchComplete();
      }
    },
    [hintBroadcastPhoto, onImportBatchComplete, onUnauthorized, setItems, setQueueState]
  );

  const handleImportSelected = () => {
    void runQueue(selectedPathnames, false);
  };

  const handleImportAllNew = () => {
    const newPaths = items.filter((i) => i.status === 'new').map((i) => i.pathname);
    void runQueue(newPaths, false);
  };

  const handleRetryFailed = () => {
    const failedPaths = items.filter((i) => i.status === 'failed').map((i) => i.pathname);
    void runQueue(failedPaths, false);
  };

  const handleResumeQueue = () => {
    void runQueue(queueState.pendingPathnames, true);
  };

  if (!open) return null;

  const progressPercent =
    queueState.totalCount > 0
      ? Math.min(100, Math.round((queueState.completedCount / queueState.totalCount) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#092B58]/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import screenshot dari Vercel Blob"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl bg-[#FCF7E8] border border-[#092B58]/20 shadow-[0_32px_90px_-24px_rgba(9,43,88,0.45)] overflow-hidden">
        {/* Header */}
        <div className="bg-[#092B58] text-[#FCF7E8] px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#B5E1EF] uppercase tracking-[0.12em]">
              <CloudDownload className="w-3.5 h-3.5" />
              <span>Import from Vercel Blob</span>
              {providerLabel && (
                <span className="px-2 py-0.5 rounded-full bg-[#B5E1EF]/15 text-[#FCF7E8] text-[10px] normal-case tracking-normal">
                  {providerLabel}
                </span>
              )}
            </div>
            <h2
              className="text-xl font-semibold mt-1 leading-tight"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              Folder Blob: <code className="font-mono text-[15px] text-[#B5E1EF]">live-chronicle/evidence/</code>
            </h2>
            <p className="text-[11.5px] text-[#B5E1EF]/85 mt-0.5">
              File sumber tetap aman (tidak dipindahkan/dihapus). Tanggal LIVE selalu dibaca dari isi screenshot, bukan tanggal upload Blob.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchInboxPage({ append: false })}
              disabled={loadingList || queueState.running}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B5E1EF]/15 hover:bg-[#B5E1EF]/25 border border-[#B5E1EF]/30 text-[#FCF7E8] px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              title="Refresh daftar file"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-[#B5E1EF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Tutup dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="bg-white border-b border-[#092B58]/12 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#092B58] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAll}
                disabled={items.length === 0 || queueState.running}
                className="accent-[#791F30] w-4 h-4 rounded"
              />
              Select All ({selectedPathnames.length}/{items.length})
            </label>

            <div className="h-4 w-px bg-[#092B58]/15 hidden sm:block" />

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-[#FCF7E8] border border-[#092B58]/20 text-[#092B58]">
                New: {counts.newCount}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#E2F4DF] border border-[#1F5A1A]/25 text-[#1F5A1A]">
                Imported: {counts.importedCount}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#B5E1EF]/45 border border-[#092B58]/20 text-[#092B58]">
                Duplicate: {counts.duplicateCount}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FCC4C4]/70 border border-[#791F30]/35 text-[#791F30]">
                Failed: {counts.failedCount}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#092B58]/80 cursor-pointer select-none px-2.5 py-1.5 rounded-xl bg-[#FCF7E8] border border-[#092B58]/15">
              <input
                type="checkbox"
                checked={hintBroadcastPhoto}
                onChange={(e) => setHintBroadcastPhoto(e.target.checked)}
                disabled={queueState.running}
                className="accent-[#791F30]"
              />
              Foto dokumentasi
            </label>

            <button
              type="button"
              onClick={handleImportSelected}
              disabled={queueState.running || selectedPathnames.length === 0}
              className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] font-bold text-xs px-3.5 py-2 transition-colors inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              Import Selected ({selectedPathnames.length})
            </button>

            <button
              type="button"
              onClick={handleImportAllNew}
              disabled={queueState.running || counts.newCount === 0}
              className="rounded-xl bg-[#092B58] hover:bg-[#0D3873] text-[#FCF7E8] font-bold text-xs px-3.5 py-2 transition-colors inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Import All New ({counts.newCount})
            </button>

            <button
              type="button"
              onClick={handleRetryFailed}
              disabled={queueState.running || counts.failedCount === 0}
              className="rounded-xl bg-[#FCC4C4]/70 hover:bg-[#FCC4C4] text-[#791F30] border border-[#791F30]/30 font-bold text-xs px-3 py-2 transition-colors inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry Failed ({counts.failedCount})
            </button>
          </div>
        </div>

        {/* Status / Queue Progress Banners */}
        <div className="px-6 pt-3 space-y-2 shrink-0">
          {queueState.pausedByAuth && queueState.pendingPathnames.length > 0 && (
            <div className="rounded-2xl border border-[#7A4300]/35 bg-[#FFF0D6] px-4 py-3 text-xs text-[#7A4300] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <PauseCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    Antrean dijeda ({queueState.pendingPathnames.length} file tersisa)
                  </p>
                  <p className="opacity-90 mt-0.5">
                    {queueState.pausedReason || 'Sesi berakhir. Klik Lanjutkan Antrean setelah login kembali.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResumeQueue}
                className="rounded-xl bg-[#7A4300] hover:bg-[#5E3300] text-white font-bold text-xs px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Lanjutkan Antrean
              </button>
            </div>
          )}

          {queueState.running && (
            <div className="rounded-2xl border border-[#092B58]/15 bg-white px-4 py-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#092B58]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#791F30]" />
                  Memproses screenshot dari Vercel Blob satu per satu…
                </span>
                <span className="tabular-nums">
                  {queueState.completedCount} / {queueState.totalCount} ({progressPercent}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E7F6FA] overflow-hidden">
                <div
                  className="h-full bg-[#791F30] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {listError && (
            <div className="rounded-2xl border border-[#791F30]/35 bg-[#FCC4C4]/55 px-4 py-2.5 text-xs font-semibold text-[#791F30] flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {listError}
              </span>
              <button type="button" onClick={() => setListError('')} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {listNotice && (
            <div className="rounded-2xl border border-[#1F5A1A]/25 bg-[#E2F4DF] px-4 py-2.5 text-xs font-semibold text-[#1F5A1A] flex items-center justify-between gap-2">
              <span>{listNotice}</span>
              <button type="button" onClick={() => setListNotice('')} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
          {loadingList && items.length === 0 ? (
            <div className="py-16 flex flex-col items-center gap-2 text-sm text-[#092B58]/70">
              <Loader2 className="w-6 h-6 animate-spin text-[#791F30]" />
              Memuat daftar file dari live-chronicle/evidence/…
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#092B58]/20 bg-white/80 py-14 px-6 text-center space-y-2">
              <CloudDownload className="w-8 h-8 text-[#092B58]/35 mx-auto" />
              <p className="text-sm font-bold text-[#092B58]">
                Belum ada screenshot di folder live-chronicle/evidence/
              </p>
              <p className="text-xs text-[#092B58]/65 max-w-md mx-auto leading-relaxed">
                Unggah screenshot PNG, JPG, atau WEBP ke prefix <code className="font-mono font-semibold text-[#791F30]">live-chronicle/evidence/</code> melalui dashboard Vercel Blob, lalu klik Refresh.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const badge = statusBadgeMeta(item.status);
              const qEntry = queueState.entryStatus[item.pathname];
              const isChecked = Boolean(selectedMap[item.pathname]);

              return (
                <div
                  key={item.pathname}
                  className={`rounded-2xl border px-3.5 py-2.5 flex items-center gap-3 transition-colors ${
                    qEntry?.state === 'processing'
                      ? 'bg-[#B5E1EF]/20 border-[#092B58]/35'
                      : isChecked
                      ? 'bg-white border-[#791F30]/40'
                      : 'bg-white/90 border-[#092B58]/12 hover:border-[#092B58]/28'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelectOne(item.pathname)}
                    disabled={queueState.running}
                    aria-label={`Pilih ${item.filename}`}
                    className="accent-[#791F30] w-4 h-4 shrink-0"
                  />

                  <LazyBlobThumbnail
                    url={item.thumbnailUrl}
                    token={token}
                    alt={item.filename}
                    onUnauthorized={onUnauthorized}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#092B58] truncate max-w-[320px]">
                        {item.filename}
                      </span>
                      <span
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {item.status === 'imported' && item.needsAttention && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF0D6] text-[#7A4300] border border-[#7A4300]/30">
                          Needs Attention
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#092B58]/65 mt-0.5">
                      <span className="tabular-nums font-medium">{formatBytes(item.sizeBytes)}</span>
                      {item.attemptCount > 0 && <span>Percobaan: {item.attemptCount}</span>}
                      {item.sessionId && (
                        <span className="font-mono text-[10.5px] text-[#092B58]/70">
                          {item.sessionId}
                        </span>
                      )}
                    </div>

                    {qEntry && (
                      <div
                        className={`mt-1 text-[11px] font-semibold flex items-center gap-1.5 ${
                          qEntry.state === 'processing'
                            ? 'text-[#092B58]'
                            : qEntry.state === 'imported'
                            ? 'text-[#1F5A1A]'
                            : qEntry.state === 'duplicate'
                            ? 'text-[#092B58]/80'
                            : qEntry.state === 'failed'
                            ? 'text-[#791F30]'
                            : qEntry.state === 'paused'
                            ? 'text-[#7A4300]'
                            : 'text-[#092B58]/60'
                        }`}
                      >
                        {qEntry.state === 'processing' && <Loader2 className="w-3 h-3 animate-spin" />}
                        {qEntry.state === 'imported' && <CheckCircle2 className="w-3 h-3" />}
                        {qEntry.state === 'duplicate' && <CopyCheck className="w-3 h-3" />}
                        {qEntry.state === 'failed' && <XCircle className="w-3 h-3" />}
                        {qEntry.state === 'paused' && <PauseCircle className="w-3 h-3" />}
                        <span className="truncate">{qEntry.message || qEntry.state}</span>
                      </div>
                    )}

                    {!qEntry && item.lastError && item.status === 'failed' && (
                      <p className="mt-1 text-[11px] font-medium text-[#791F30] truncate">
                        {item.lastError}
                      </p>
                    )}
                  </div>

                  {item.status === 'failed' && !queueState.running && (
                    <button
                      type="button"
                      onClick={() => void runQueue([item.pathname], false)}
                      className="rounded-lg bg-[#FCC4C4]/60 hover:bg-[#FCC4C4] text-[#791F30] border border-[#791F30]/30 px-2.5 py-1.5 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </div>
              );
            })
          )}

          {hasMore && (
            <div className="pt-2 pb-1 flex justify-center">
              <button
                type="button"
                onClick={() => void fetchInboxPage({ cursor: nextCursor, append: true })}
                disabled={loadingMore || queueState.running}
                className="rounded-xl bg-white hover:bg-[#E7F6FA] border border-[#092B58]/20 text-[#092B58] text-xs font-bold px-4 py-2 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Muat Halaman Berikutnya
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
