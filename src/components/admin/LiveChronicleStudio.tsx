import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileImage,
  Flag,
  GitMerge,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Scissors,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  LIVE_METRIC_DEFINITIONS,
  LIVE_METRIC_KEYS,
  type LiveChronicleConfiguration,
  type LiveEvidenceType,
  type LiveEvidenceVisibility,
  type LiveExtractionResult,
  type LiveMetricKey,
  type LiveProcessingStage,
  type LiveRankingMetricKey,
  type LiveSessionRecord,
  type LiveValidationIssue,
} from '../../lib/liveChronicleTypes';
import {
  formatLiveMetricValue,
  getDateSourceLabel,
  getPhaseClassificationLabel,
  getQualityStatusLabel,
} from '../../lib/liveChroniclePresentation';
import { invalidateLiveChronicleCache } from '../../portfolio/useLiveChronicle';
import { SellerCenterManager } from './SellerCenterManager';

interface AdminEvidenceItem {
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  widthPx: number;
  heightPx: number;
  contentHash: string;
  storageProvider: 'local-dev' | 'vercel-blob';
  visibility: LiveEvidenceVisibility;
  hasPrivateInfo: boolean;
  hasRedactedCopy: boolean;
  sessionId: string | null;
  evidenceType: LiveEvidenceType;
  processingStatus: LiveProcessingStage;
  validationStatus: string;
  extraction: LiveExtractionResult | null;
  validationIssues: LiveValidationIssue[];
  duplicateOfEvidenceId?: string | null;
  nearDuplicateOfEvidenceId?: string | null;
  lastError?: string | null;
  attemptCount: number;
  uploadedAtIso: string;
  updatedAtIso: string;
  previewUrl: string;
  publicImageUrl: string | null;
}

interface StorageHealthInfo {
  mode: 'local-dev' | 'vercel-kv+blob' | 'unconfigured';
  ready: boolean;
  dbConfigured: boolean;
  blobConfigured: boolean;
  isVercel: boolean;
  missingRequirements: string[];
  notes: string;
}

interface AuthStatusPayload {
  ok: boolean;
  authenticated: boolean;
  mode: 'env_secret' | 'claimed_password' | 'setup_required';
  setupAllowed: boolean;
  message: string;
  storage: StorageHealthInfo;
  geminiConfigured: boolean;
}

interface UploadQueueItem {
  clientId: string;
  filename: string;
  sizeBytes: number;
  stage: LiveProcessingStage;
  message?: string;
  duplicate?: boolean;
  sessionId?: string | null;
  error?: string;
}

const STAGE_LABEL: Record<LiveProcessingStage, string> = {
  uploading: 'Uploading…',
  extracting: 'Extracting…',
  identifying: 'Identifying session…',
  validating: 'Validating…',
  saving: 'Saving…',
  completed: 'Completed',
  duplicate_skipped: 'Duplicate skipped',
  needs_attention: 'Needs attention',
  failed: 'Failed',
};

const ALLOWED_EXTENSIONS = /\.(png|jpe?g|webp)$/i;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result);
    };
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDisplayDate(iso: string | null): string {
  if (!iso) return 'Date unavailable';
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Fetches private admin evidence previews using the in-memory Bearer token
 * so credentials never appear in query strings or browser caches.
 */
const ProtectedEvidenceImage: React.FC<{
  url: string;
  token: string;
  alt: string;
  className?: string;
}> = ({ url, token, alt, className }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let created: string | null = null;
    setFailed(false);
    setBlobUrl(null);

    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [url, token]);

  if (failed) {
    return (
      <div className={`flex flex-col items-center justify-center bg-[#E7F6FA] text-[#092B58]/60 ${className || ''}`}>
        <FileImage className="w-5 h-5" />
      </div>
    );
  }
  if (!blobUrl) {
    return (
      <div className={`flex items-center justify-center bg-[#E7F6FA]/70 ${className || ''}`}>
        <Loader2 className="w-4 h-4 animate-spin text-[#092B58]/50" />
      </div>
    );
  }
  return <img src={blobUrl} alt={alt} className={className} />;
};

function qualityToneClasses(status: string): string {
  switch (status) {
    case 'automatically_processed':
      return 'bg-[#B5E1EF]/45 text-[#092B58] border-[#092B58]/20';
    case 'manually_confirmed':
      return 'bg-[#E2F4DF] text-[#1F5A1A] border-[#1F5A1A]/25';
    case 'conflicting_evidence':
      return 'bg-[#FCC4C4]/65 text-[#791F30] border-[#791F30]/35';
    case 'needs_attention':
      return 'bg-[#FFF0D6] text-[#7A4300] border-[#7A4300]/30';
    default:
      return 'bg-[#F3ECE0] text-[#092B58]/80 border-[#092B58]/18';
  }
}

function phaseToneClasses(phase: string): string {
  switch (phase) {
    case 'uts_milestone':
      return 'bg-[#791F30] text-[#FCF7E8] border-[#791F30]';
    case 'before_uts':
      return 'bg-[#092B58] text-[#FCF7E8] border-[#092B58]';
    case 'after_uts':
      return 'bg-[#FCC4C4] text-[#791F30] border-[#791F30]/25';
    default:
      return 'bg-[#FCF7E8] text-[#092B58]/75 border-[#092B58]/25 border-dashed';
  }
}

export interface LiveChronicleStudioProps {
  onNavigate: (href: string) => void;
}

export const LiveChronicleStudio: React.FC<LiveChronicleStudioProps> = ({ onNavigate }) => {
  // Token lives strictly in React memory — never localStorage/sessionStorage
  const [authToken, setAuthToken] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<AuthStatusPayload | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authInput, setAuthInput] = useState<string>('');
  const [authConfirmInput, setAuthConfirmInput] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  const [sessions, setSessions] = useState<LiveSessionRecord[]>([]);
  const [evidence, setEvidence] = useState<AdminEvidenceItem[]>([]);
  const [config, setConfig] = useState<LiveChronicleConfiguration | null>(null);
  const [storageHealth, setStorageHealth] = useState<StorageHealthInfo | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(true);
  const [loadingState, setLoadingState] = useState<boolean>(false);
  const [bannerError, setBannerError] = useState<string>('');
  const [bannerNotice, setBannerNotice] = useState<string>('');
  const [activeStudioTab, setActiveStudioTab] = useState<'live' | 'seller-center'>('live');

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [treatAsBroadcastPhoto, setTreatAsBroadcastPhoto] = useState<boolean>(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [mergeTargetId, setMergeTargetId] = useState<string>('');
  const [editMode, setEditMode] = useState<boolean>(false);
  const [editDraft, setEditDraft] = useState<{
    broadcastDateIso: string;
    startTimeLocal: string;
    endTimeLocal: string;
    durationMinutes: string;
    liveTitle: string;
    accountHandle: string;
    summaryNote: string;
    metrics: Record<string, string>;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<string>('');
  const [selectedReviewIds, setSelectedReviewIds] = useState<Record<string, boolean>>({});
  const [reviewDateDrafts, setReviewDateDrafts] = useState<Record<string, string>>({});
  const [editingReviewDateId, setEditingReviewDateId] = useState<string | null>(null);
  const redactInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const checkAuthStatus = useCallback(async (tokenToUse?: string) => {
    setAuthLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (tokenToUse) headers.Authorization = `Bearer ${tokenToUse}`;
      const res = await fetch('/api/live/auth/status', { headers, cache: 'no-store' });
      const data = (await res.json()) as AuthStatusPayload;
      setAuthStatus(data);
      setStorageHealth(data.storage);
      setGeminiConfigured(data.geminiConfigured);
    } catch {
      setAuthError('Tidak dapat terhubung ke server LIVE Chronicle.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  const loadStudioState = useCallback(
    async (token: string) => {
      if (!token) return;
      setLoadingState(true);
      setBannerError('');
      try {
        const res = await fetch('/api/live/state', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (res.status === 401) {
          setAuthToken('');
          setAuthError('Sesi berakhir. Silakan masuk kembali.');
          return;
        }
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        setSessions(Array.isArray(data.sessions) ? data.sessions : []);
        setEvidence(Array.isArray(data.evidence) ? data.evidence : []);
        setConfig(data.config || null);
        setStorageHealth(data.storage || null);
        setGeminiConfigured(Boolean(data.geminiConfigured));
      } catch (err: any) {
        setBannerError(err?.message || 'Gagal memuat data sesi LIVE.');
      } finally {
        setLoadingState(false);
      }
    },
    []
  );

  useEffect(() => {
    if (authToken) {
      void loadStudioState(authToken);
    }
  }, [authToken, loadStudioState]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const isSetup = authStatus?.setupAllowed;
    if (!authInput.trim()) {
      setAuthError('Masukkan kata sandi terlebih dahulu.');
      return;
    }
    if (isSetup) {
      if (authInput.length < 8) {
        setAuthError('Kata sandi admin minimal 8 karakter.');
        return;
      }
      if (authInput !== authConfirmInput) {
        setAuthError('Konfirmasi kata sandi tidak sama.');
        return;
      }
    }
    setAuthSubmitting(true);
    try {
      const endpoint = isSetup ? '/api/live/auth/setup' : '/api/live/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: authInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        throw new Error(data.error || 'Autentikasi gagal.');
      }
      setAuthToken(data.token);
      setAuthInput('');
      setAuthConfirmInput('');
      await checkAuthStatus(data.token);
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal masuk.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    setAuthToken('');
    setSessions([]);
    setEvidence([]);
    setSelectedSessionId(null);
    setUploadQueue([]);
    void checkAuthStatus();
  };

  const updateQueueItem = (clientId: string, patch: Partial<UploadQueueItem>) => {
    setUploadQueue((prev) =>
      prev.map((item) => (item.clientId === clientId ? { ...item, ...patch } : item))
    );
  };

  /**
   * Uploads each file sequentially through SSE so the UI displays genuine backend stages:
   * Uploading -> Extracting -> Identifying session -> Validating -> Saving -> Completed / Needs attention.
   */
  const uploadSingleFileWithSse = async (file: File, clientId: string) => {
    updateQueueItem(clientId, { stage: 'uploading', message: 'Mengirim gambar ke server…' });
    const dataBase64 = await readFileAsBase64(file);
    const res = await fetch('/api/live/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        filename: file.name,
        dataBase64,
        hintBroadcastPhoto: treatAsBroadcastPhoto,
      }),
    });

    if (res.status === 413) {
      throw new Error('Ukuran file terlalu besar untuk batas payload server (coba kompres di bawah 3,5 MB di Vercel).');
    }
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP ${res.status}`);
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/event-stream') && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const rawEvent of events) {
          const lines = rawEvent.split('\n');
          const evType = lines.find((l) => l.startsWith('event:'))?.slice(6).trim();
          const dataStr = lines.find((l) => l.startsWith('data:'))?.slice(5).trim();
          if (!evType || !dataStr) continue;
          const payload = JSON.parse(dataStr);
          if (evType === 'stage' && payload.stage) {
            updateQueueItem(clientId, { stage: payload.stage as LiveProcessingStage });
          } else if (evType === 'done' && payload.result) {
            const r = payload.result;
            const finalStage: LiveProcessingStage = r.duplicate
              ? 'duplicate_skipped'
              : r.status === 'failed'
              ? 'failed'
              : r.evidence?.processingStatus === 'needs_attention'
              ? 'needs_attention'
              : 'completed';
            updateQueueItem(clientId, {
              stage: finalStage,
              duplicate: Boolean(r.duplicate),
              sessionId: r.session?.id || null,
              message: r.message,
            });
          } else if (evType === 'error') {
            updateQueueItem(clientId, {
              stage: 'failed',
              error: payload.error || 'Pemrosesan gagal.',
            });
          }
        }
      }
      return;
    }

    // Fallback plain JSON response
    const data = await res.json();
    const first = data?.results?.[0];
    if (!first || !first.ok) {
      throw new Error(first?.error || data?.error || 'Pemrosesan gagal.');
    }
    updateQueueItem(clientId, {
      stage: first.duplicate ? 'duplicate_skipped' : first.evidence?.processingStatus || 'completed',
      duplicate: Boolean(first.duplicate),
      sessionId: first.session?.id || null,
      message: first.message,
    });
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const rawFiles = Array.from(fileList);
    if (rawFiles.length === 0) return;
    setBannerError('');
    setBannerNotice('');

    const accepted: File[] = [];
    const rejectedItems: UploadQueueItem[] = [];
    for (const f of rawFiles) {
      const okType =
        ['image/png', 'image/jpeg', 'image/webp'].includes(f.type) ||
        ALLOWED_EXTENSIONS.test(f.name);
      if (!okType) {
        rejectedItems.push({
          clientId: `${Date.now()}-${Math.random()}`,
          filename: f.name,
          sizeBytes: f.size,
          stage: 'failed',
          error: 'Format tidak didukung. Gunakan PNG, JPG, JPEG, atau WEBP.',
        });
      } else if (f.size > 8 * 1024 * 1024) {
        rejectedItems.push({
          clientId: `${Date.now()}-${Math.random()}`,
          filename: f.name,
          sizeBytes: f.size,
          stage: 'failed',
          error: 'Ukuran file melebihi batas 8 MB.',
        });
      } else {
        accepted.push(f);
      }
    }

    const queued: UploadQueueItem[] = accepted.slice(0, 12).map((f, idx) => ({
      clientId: `up-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      filename: f.name,
      sizeBytes: f.size,
      stage: 'uploading',
    }));

    setUploadQueue((prev) => [...rejectedItems, ...queued, ...prev].slice(0, 24));

    if (accepted.length > 12) {
      setBannerNotice('Maksimal 12 file diproses per batch. Sisanya dapat diunggah pada batch berikutnya.');
    }

    for (let i = 0; i < Math.min(accepted.length, 12); i += 1) {
      const f = accepted[i];
      const item = queued[i];
      try {
        await uploadSingleFileWithSse(f, item.clientId);
      } catch (err: any) {
        updateQueueItem(item.clientId, {
          stage: 'failed',
          error: err?.message || 'Gagal mengunggah file.',
        });
      }
    }

    await loadStudioState(authToken);
  };

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  const selectedSessionEvidence = useMemo(
    () =>
      selectedSession
        ? evidence.filter((e) => selectedSession.evidenceIds.includes(e.id))
        : [],
    [evidence, selectedSession]
  );

  const unresolvedEvidence = useMemo(
    () => evidence.filter((e) => e.sessionId === null),
    [evidence]
  );

  const pendingReviewSessions = useMemo(
    () =>
      sessions.filter(
        (s) =>
          Boolean(s.dateNeedsConfirmation) ||
          s.dateConfidence === 'provisional' ||
          s.dateConfidence === 'missing'
      ),
    [sessions]
  );

  const REVIEW_METRIC_KEYS: LiveMetricKey[] = [
    'gmvIdr',
    'unitsSold',
    'liveImpressions',
    'views',
    'comments',
    'newFollowers',
    'liveGifts',
    'likes',
    'orders',
  ];

  const handleConfirmSessions = async (
    items: Array<{ sessionId: string; broadcastDateIso?: string | null }>
  ) => {
    if (items.length === 0) return;
    setBusyAction(items.length === 1 ? `confirm:${items[0].sessionId}` : 'confirm-batch');
    setBannerError('');
    setBannerNotice('');
    try {
      const res = await fetch('/api/live/sessions/confirm-batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengonfirmasi sesi.');
      }
      const confirmedCount = Array.isArray(data.confirmed) ? data.confirmed.length : 0;
      const skippedCount = Array.isArray(data.skipped) ? data.skipped.length : 0;
      setEditingReviewDateId(null);
      setSelectedReviewIds((prev) => {
        const next = { ...prev };
        for (const c of data.confirmed || []) {
          delete next[c.id];
        }
        return next;
      });
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      if (skippedCount > 0) {
        const reasons = (data.skipped as Array<{ reason: string }>)
          .map((s) => s.reason)
          .slice(0, 2)
          .join(' ');
        setBannerNotice(
          `${confirmedCount} sesi dikonfirmasi & disinkronkan ke portfolio. ${skippedCount} dilewati: ${reasons}`
        );
      } else {
        setBannerNotice(
          `${confirmedCount} sesi berhasil dikonfirmasi dan langsung disinkronkan ke LIVE Journey & Performance Passport.`
        );
      }
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal mengonfirmasi sesi.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBatchConfirmSelected = () => {
    const ready = pendingReviewSessions.filter((s) => {
      const explicitSel = selectedReviewIds[s.id];
      const isSelected = explicitSel !== undefined ? explicitSel : Boolean(s.broadcastDateIso);
      const effectiveDate = reviewDateDrafts[s.id] ?? s.broadcastDateIso ?? '';
      return isSelected && /^\d{4}-\d{2}-\d{2}$/.test(effectiveDate);
    });
    void handleConfirmSessions(
      ready.map((s) => ({
        sessionId: s.id,
        broadcastDateIso: reviewDateDrafts[s.id] ?? s.broadcastDateIso ?? null,
      }))
    );
  };

  const openEditForSession = (s: LiveSessionRecord) => {
    const metricsDraft: Record<string, string> = {};
    for (const key of LIVE_METRIC_KEYS) {
      const v = s.metrics[key]?.value;
      metricsDraft[key] = typeof v === 'number' ? String(v) : '';
    }
    setEditDraft({
      broadcastDateIso: s.broadcastDateIso || '',
      startTimeLocal: s.startTimeLocal || '',
      endTimeLocal: s.endTimeLocal || '',
      durationMinutes: s.durationMinutes !== null ? String(s.durationMinutes) : '',
      liveTitle: s.liveTitle || '',
      accountHandle: s.accountHandle || '',
      summaryNote: s.summaryNote || '',
      metrics: metricsDraft,
    });
    setEditMode(true);
  };

  const saveSessionCorrection = async (confirmValidated: boolean) => {
    if (!selectedSession || !editDraft) return;
    setBusyAction('save-edit');
    setBannerError('');
    try {
      const metricsPatch: Partial<Record<LiveMetricKey, number | null>> = {};
      for (const key of LIVE_METRIC_KEYS) {
        const raw = editDraft.metrics[key]?.trim() || '';
        metricsPatch[key] = raw === '' ? null : Number(raw);
      }
      const res = await fetch(`/api/live/sessions/${selectedSession.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          broadcastDateIso: editDraft.broadcastDateIso.trim() || null,
          startTimeLocal: editDraft.startTimeLocal.trim() || null,
          endTimeLocal: editDraft.endTimeLocal.trim() || null,
          durationMinutes: editDraft.durationMinutes.trim()
            ? Number(editDraft.durationMinutes)
            : null,
          liveTitle: editDraft.liveTitle.trim() || null,
          accountHandle: editDraft.accountHandle.trim() || null,
          summaryNote: editDraft.summaryNote.trim() || null,
          metrics: metricsPatch,
          confirmValidated,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menyimpan koreksi.');
      setEditMode(false);
      invalidateLiveChronicleCache();
      setBannerNotice(confirmValidated ? 'Sesi dikonfirmasi dan diperbarui.' : 'Koreksi sesi tersimpan.');
      await loadStudioState(authToken);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menyimpan koreksi.');
    } finally {
      setBusyAction('');
    }
  };

  const runEvidenceAction = async (
    evidenceId: string,
    action: 'retry' | 'split-new' | 'delete' | 'toggle-visibility',
    payload?: { targetSessionId?: string; visibility?: LiveEvidenceVisibility }
  ) => {
    setBusyAction(`${action}:${evidenceId}`);
    setBannerError('');
    try {
      let res: Response;
      if (action === 'retry') {
        res = await fetch(`/api/live/evidence/${evidenceId}/retry`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } else if (action === 'split-new') {
        res = await fetch(`/api/live/evidence/${evidenceId}/split`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ targetSessionId: payload?.targetSessionId || null }),
        });
      } else if (action === 'toggle-visibility') {
        res = await fetch(`/api/live/evidence/${evidenceId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ visibility: payload?.visibility }),
        });
      } else {
        res = await fetch(`/api/live/evidence/${evidenceId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Aksi gagal.');
      await loadStudioState(authToken);
      if (action === 'split-new' && data.session?.id) {
        setSelectedSessionId(data.session.id);
      }
      setBannerNotice(
        action === 'retry'
          ? 'Ekstraksi ulang selesai.'
          : action === 'split-new'
          ? 'Bukti dipindahkan ke sesi tersendiri.'
          : action === 'toggle-visibility'
          ? 'Visibilitas bukti diperbarui.'
          : 'Bukti berhasil dihapus.'
      );
    } catch (err: any) {
      setBannerError(err?.message || 'Aksi pada bukti gagal.');
    } finally {
      setBusyAction('');
    }
  };

  const handleAttachRedactedCopy = async (evidenceId: string, file: File) => {
    setBusyAction(`redact:${evidenceId}`);
    setBannerError('');
    try {
      const redactedDataBase64 = await readFileAsBase64(file);
      const res = await fetch(`/api/live/evidence/${evidenceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          redactedDataBase64,
          visibility: 'public_safe',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal mengunggah salinan ter-redaksi.');
      await loadStudioState(authToken);
      setBannerNotice('Salinan ter-redaksi tersimpan dan aman untuk ditampilkan di presentasi.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal mengunggah salinan ter-redaksi.');
    } finally {
      setBusyAction('');
    }
  };

  const handleMergeSession = async () => {
    if (!selectedSession || !mergeTargetId) return;
    setBusyAction('merge');
    setBannerError('');
    try {
      const res = await fetch('/api/live/sessions/merge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          sourceSessionId: selectedSession.id,
          targetSessionId: mergeTargetId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menggabungkan sesi.');
      setSelectedSessionId(data.session.id);
      setMergeTargetId('');
      await loadStudioState(authToken);
      setBannerNotice('Kedua sesi berhasil digabungkan dan divalidasi ulang.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menggabungkan sesi.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setBusyAction(`del-session:${sessionId}`);
    setBannerError('');
    try {
      const res = await fetch(`/api/live/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menghapus sesi.');
      if (selectedSessionId === sessionId) setSelectedSessionId(null);
      await loadStudioState(authToken);
      setBannerNotice('Sesi dan bukti terkait berhasil dihapus.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menghapus sesi.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSaveConfig = async (next: Partial<LiveChronicleConfiguration>) => {
    setBusyAction('save-config');
    setBannerError('');
    try {
      const res = await fetch('/api/live/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(next),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menyimpan konfigurasi.');
      setConfig(data.config);
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      setConfigOpen(false);
      setBannerNotice('Konfigurasi UTS & rentang perjalanan tersimpan. Klasifikasi sesi diperbarui otomatis.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menyimpan konfigurasi.');
    } finally {
      setBusyAction('');
    }
  };

  // ---------------- Auth Gate ----------------
  if (!authToken) {
    return (
      <div
        className="min-h-screen bg-[#FCF7E8] text-[#092B58] flex flex-col items-center justify-center px-5 py-12"
        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
      >
        <div className="w-full max-w-md bg-white/95 border border-[#092B58]/15 rounded-3xl shadow-[0_28px_70px_-24px_rgba(9,43,88,0.28)] overflow-hidden">
          <div className="bg-[#092B58] text-[#FCF7E8] px-7 py-6">
            <div className="flex items-center gap-2 text-[#B5E1EF] text-xs font-bold uppercase tracking-[0.14em] mb-2">
              <Lock className="w-3.5 h-3.5" />
              SobatBunda Admin
            </div>
            <h1
              className="text-3xl font-semibold tracking-tight leading-tight"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              LIVE Chronicle Studio
            </h1>
            <p className="text-sm text-[#B5E1EF]/90 mt-1.5">
              Unggah screenshot TikTok LIVE Center dan biarkan server mengekstrak serta menata sesinya secara otomatis.
            </p>
          </div>

          <div className="p-7 space-y-5">
            {authLoading ? (
              <div className="py-8 flex flex-col items-center gap-2 text-sm text-[#092B58]/70">
                <Loader2 className="w-5 h-5 animate-spin text-[#791F30]" />
                Memeriksa status akses server…
              </div>
            ) : (
              <>
                {storageHealth && !storageHealth.ready && (
                  <div className="rounded-2xl border border-[#791F30]/35 bg-[#FCC4C4]/35 p-3.5 text-xs text-[#791F30] space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      Penyimpanan Permanen Belum Lengkap
                    </div>
                    <p>{storageHealth.notes}</p>
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#092B58]/75">
                      {authStatus?.setupAllowed
                        ? 'Buat Kata Sandi Admin Pertama'
                        : authStatus?.mode === 'env_secret'
                        ? 'ADMIN_API_SECRET'
                        : 'Kata Sandi Admin'}
                    </label>
                    <input
                      type="password"
                      autoComplete={authStatus?.setupAllowed ? 'new-password' : 'current-password'}
                      value={authInput}
                      onChange={(e) => setAuthInput(e.target.value)}
                      placeholder={
                        authStatus?.setupAllowed
                          ? 'Minimal 8 karakter'
                          : 'Masukkan kredensial admin'
                      }
                      className="w-full rounded-xl border border-[#092B58]/20 bg-[#FCF7E8]/60 px-4 py-2.5 text-sm text-[#092B58] focus:outline-none focus:ring-2 focus:ring-[#791F30]/40 focus:border-[#791F30]"
                    />
                  </div>

                  {authStatus?.setupAllowed && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#092B58]/75">
                        Ulangi Kata Sandi Admin
                      </label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={authConfirmInput}
                        onChange={(e) => setAuthConfirmInput(e.target.value)}
                        placeholder="Ulangi kata sandi yang sama"
                        className="w-full rounded-xl border border-[#092B58]/20 bg-[#FCF7E8]/60 px-4 py-2.5 text-sm text-[#092B58] focus:outline-none focus:ring-2 focus:ring-[#791F30]/40 focus:border-[#791F30]"
                      />
                      <p className="text-[11px] text-[#092B58]/70 leading-relaxed">
                        Konfigurasi satu kali: kata sandi di-hash (scrypt) dan disimpan di server. Menetapkan <code className="font-mono text-[#791F30]">ADMIN_API_SECRET</code> di server selalu memprioritaskan secret tersebut.
                      </p>
                    </div>
                  )}

                  {authError && (
                    <div className="rounded-xl bg-[#FCC4C4]/50 border border-[#791F30]/30 px-3.5 py-2.5 text-xs font-semibold text-[#791F30]">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] font-bold text-sm py-3 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {authSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    {authStatus?.setupAllowed ? 'Tetapkan & Buka Studio' : 'Masuk ke Studio'}
                  </button>
                </form>

                <div className="pt-3 border-t border-[#092B58]/10 flex items-center justify-between text-xs text-[#092B58]/65">
                  <button
                    type="button"
                    onClick={() => onNavigate('/portfolio')}
                    className="inline-flex items-center gap-1 hover:text-[#791F30] font-semibold cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Kembali ke Portfolio
                  </button>
                  <span>Akses terlindungi</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- Authenticated Studio Shell ----------------
  return (
    <div
      className="min-h-screen bg-[#FCF7E8] text-[#092B58]"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#092B58] text-[#FCF7E8] border-b border-[#B5E1EF]/20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                invalidateLiveChronicleCache();
                onNavigate('/portfolio');
              }}
              className="text-[#B5E1EF] hover:text-white transition-colors inline-flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Portfolio
            </button>
            <div className="h-5 w-px bg-[#B5E1EF]/25 shrink-0" />
            <div className="min-w-0">
              <h1
                className="text-lg sm:text-xl font-semibold tracking-tight truncate leading-none"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                LIVE Chronicle Studio
              </h1>
              <p className="text-[11px] text-[#B5E1EF]/85 truncate mt-0.5">
                {config ? `${config.journeyStartMonth} – ${config.journeyEndMonth}` : 'Nov 2026 – Jan 2027'}
                {config?.officialUtsSessionId ? ' · UTS Milestone terkonfigurasi' : ' · UTS belum dipilih'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B5E1EF]/15 hover:bg-[#B5E1EF]/25 text-[#FCF7E8] border border-[#B5E1EF]/30 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">UTS Config</span>
            </button>
            <button
              type="button"
              onClick={() => void loadStudioState(authToken)}
              className="inline-flex items-center justify-center rounded-xl bg-[#B5E1EF]/15 hover:bg-[#B5E1EF]/25 text-[#FCF7E8] border border-[#B5E1EF]/30 p-2 transition-colors cursor-pointer"
              title="Muat ulang data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingState ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#791F30] hover:bg-[#93283C] text-[#FCF7E8] px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* Truthful environment readiness notices (only when attention needed) */}
        {storageHealth && (!storageHealth.ready || storageHealth.mode === 'local-dev') && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs flex items-start gap-2.5 ${
              !storageHealth.ready
                ? 'bg-[#FCC4C4]/45 border-[#791F30]/35 text-[#791F30]'
                : 'bg-[#B5E1EF]/30 border-[#092B58]/15 text-[#092B58]'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{storageHealth.notes}</p>
          </div>
        )}

        {!geminiConfigured && (
          <div className="rounded-2xl border border-[#791F30]/35 bg-[#FFF0D6] px-4 py-3 text-xs text-[#7A4300] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Ekstraksi otomatis Gemini membutuhkan variabel server <code className="font-mono font-bold">GEMINI_API_KEY</code>. Screenshot tetap dapat diunggah dan disimpan, lalu diproses ulang setelah konfigurasi tersedia.
            </p>
          </div>
        )}

        {bannerError && (
          <div className="rounded-2xl border border-[#791F30]/35 bg-[#FCC4C4]/55 px-4 py-3 text-xs font-semibold text-[#791F30] flex items-center justify-between gap-3">
            <span>{bannerError}</span>
            <button type="button" onClick={() => setBannerError('')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {bannerNotice && (
          <div className="rounded-2xl border border-[#1F5A1A]/25 bg-[#E2F4DF] px-4 py-3 text-xs font-semibold text-[#1F5A1A] flex items-center justify-between gap-3">
            <span>{bannerNotice}</span>
            <button type="button" onClick={() => setBannerNotice('')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Studio Module Switcher (reuses the same authenticated session) */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white border border-[#092B58]/15 shadow-sm"
          role="tablist"
          aria-label="Modul Admin SobatBunda"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeStudioTab === 'live'}
            onClick={() => setActiveStudioTab('live')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeStudioTab === 'live'
                ? 'bg-[#092B58] text-[#FCF7E8]'
                : 'text-[#092B58]/75 hover:text-[#092B58]'
            }`}
          >
            LIVE Sessions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeStudioTab === 'seller-center'}
            onClick={() => setActiveStudioTab('seller-center')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeStudioTab === 'seller-center'
                ? 'bg-[#791F30] text-[#FCF7E8]'
                : 'text-[#092B58]/75 hover:text-[#092B58]'
            }`}
          >
            Seller Center (Slide 21)
          </button>
        </div>

        {activeStudioTab === 'seller-center' ? (
          <SellerCenterManager
            token={authToken}
            geminiConfigured={geminiConfigured}
            onNavigate={onNavigate}
          />
        ) : (
        <>
        {/* Prominent Drag & Drop Upload Zone */}
        <section
          aria-label="Upload TikTok LIVE Center screenshots"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              void handleFilesSelected(e.dataTransfer.files);
            }
          }}
          className={`relative rounded-[28px] border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
            isDragging
              ? 'border-[#791F30] bg-[#FCC4C4]/35 scale-[1.005]'
              : 'border-[#092B58]/25 bg-gradient-to-b from-white via-[#FCF7E8] to-[#E7F6FA]/70 hover:border-[#791F30]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }
            }}
          />

          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#092B58] text-[#FCF7E8] flex items-center justify-center shadow-lg shadow-[#092B58]/20 mb-4">
            <Upload className="w-6 h-6" />
          </div>

          <h2
            className="text-2xl sm:text-4xl font-semibold text-[#092B58] tracking-tight"
            style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
          >
            Drop your LIVE screenshots here.
          </h2>
          <p className="text-sm sm:text-base text-[#092B58]/78 mt-2 max-w-xl mx-auto">
            Upload your TikTok LIVE Center screenshots. We&apos;ll organize the rest.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] font-bold text-sm px-6 py-3 shadow-md shadow-[#791F30]/20 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Pilih Screenshot
            </button>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#092B58]/80 cursor-pointer select-none px-3 py-2 rounded-xl bg-white/80 border border-[#092B58]/15">
              <input
                type="checkbox"
                checked={treatAsBroadcastPhoto}
                onChange={(e) => setTreatAsBroadcastPhoto(e.target.checked)}
                className="accent-[#791F30]"
              />
              Foto dokumentasi siaran (opsional)
            </label>
          </div>

          <p className="text-[11.5px] font-medium text-[#092B58]/58 mt-4">
            PNG, JPG, JPEG, WEBP · Multi-file (hingga 12/batch, maks 8 MB/file) · Nama file bebas
          </p>
        </section>

        {/* Live Genuine Processing Queue */}
        {uploadQueue.length > 0 && (
          <section className="bg-white rounded-2xl border border-[#092B58]/12 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#092B58]/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#092B58]">Status Pemrosesan Unggahan</h3>
              <button
                type="button"
                onClick={() => setUploadQueue([])}
                className="text-xs font-semibold text-[#092B58]/60 hover:text-[#791F30] cursor-pointer"
              >
                Bersihkan daftar
              </button>
            </div>
            <ul className="divide-y divide-[#092B58]/8">
              {uploadQueue.map((item) => {
                const isActive = ['uploading', 'extracting', 'identifying', 'validating', 'saving'].includes(
                  item.stage
                );
                return (
                  <li key={item.clientId} className="px-5 py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#092B58] truncate">{item.filename}</p>
                      <p className="text-[11px] text-[#092B58]/65 truncate mt-0.5">
                        {formatBytes(item.sizeBytes)}
                        {item.error ? ` · ${item.error}` : item.message ? ` · ${item.message}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                        item.stage === 'completed'
                          ? 'bg-[#E2F4DF] text-[#1F5A1A] border-[#1F5A1A]/20'
                          : item.stage === 'duplicate_skipped'
                          ? 'bg-[#B5E1EF]/40 text-[#092B58] border-[#092B58]/20'
                          : item.stage === 'failed'
                          ? 'bg-[#FCC4C4]/60 text-[#791F30] border-[#791F30]/30'
                          : item.stage === 'needs_attention'
                          ? 'bg-[#FFF0D6] text-[#7A4300] border-[#7A4300]/25'
                          : 'bg-[#FCF7E8] text-[#092B58] border-[#092B58]/20'
                      }`}
                    >
                      {isActive && <Loader2 className="w-3 h-3 animate-spin" />}
                      {item.stage === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                      {(item.stage === 'failed' || item.stage === 'needs_attention') && (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      {STAGE_LABEL[item.stage]}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Compact Confirmation Review Cards for provisional-date / awaiting-confirmation uploads */}
        {pendingReviewSessions.length > 0 && (() => {
          const readyCount = pendingReviewSessions.filter((s) => {
            const explicitSel = selectedReviewIds[s.id];
            const isSelected = explicitSel !== undefined ? explicitSel : Boolean(s.broadcastDateIso);
            const effectiveDate = reviewDateDrafts[s.id] ?? s.broadcastDateIso ?? '';
            return isSelected && /^\d{4}-\d{2}-\d{2}$/.test(effectiveDate);
          }).length;
          return (
            <section className="bg-white rounded-2xl border border-[#791F30]/25 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-[#FCF7E8] border-b border-[#791F30]/15 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    className="text-base font-semibold text-[#092B58] flex items-center gap-2"
                    style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
                  >
                    <Calendar className="w-4 h-4 text-[#791F30]" />
                    Konfirmasi Cepat ({pendingReviewSessions.length})
                  </h3>
                  <p className="text-[11px] text-[#092B58]/70">
                    Periksa tanggal siaran &amp; hasil ekstraksi. Sesi belum masuk ke total portfolio sampai dikonfirmasi.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={readyCount === 0 || Boolean(busyAction)}
                  onClick={handleBatchConfirmSelected}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5A1A] hover:bg-[#174613] disabled:opacity-45 text-white text-xs font-bold px-3.5 py-2 transition-colors cursor-pointer"
                >
                  {busyAction === 'confirm-batch' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Konfirmasi Terpilih ({readyCount})
                </button>
              </div>
              <div className="divide-y divide-[#092B58]/10">
                {pendingReviewSessions.map((s) => {
                  const thumbEv =
                    evidence.find((e) => e.id === s.thumbnailEvidenceId) ||
                    evidence.find((e) => s.evidenceIds.includes(e.id));
                  const isEditingDate = editingReviewDateId === s.id;
                  const draftDate = reviewDateDrafts[s.id] ?? s.broadcastDateIso ?? '';
                  const isSelected =
                    selectedReviewIds[s.id] !== undefined
                      ? selectedReviewIds[s.id]
                      : Boolean(s.broadcastDateIso);
                  const canConfirm = /^\d{4}-\d{2}-\d{2}$/.test(draftDate);
                  const hasNearDup = Boolean(thumbEv?.nearDuplicateOfEvidenceId);
                  const dupLabel = hasNearDup
                    ? 'Mirip — perlu dicek'
                    : s.evidenceIds.length > 1
                    ? `${s.evidenceIds.length} bukti tergabung`
                    : 'Sesi baru';

                  return (
                    <div key={s.id} className="p-4 flex flex-col lg:flex-row gap-4">
                      <div className="flex items-start gap-3 shrink-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) =>
                            setSelectedReviewIds((prev) => ({ ...prev, [s.id]: e.target.checked }))
                          }
                          aria-label={`Pilih sesi ${s.liveTitle || s.id}`}
                          className="mt-1 accent-[#791F30] cursor-pointer"
                        />
                        {thumbEv ? (
                          <ProtectedEvidenceImage
                            url={thumbEv.previewUrl}
                            token={authToken}
                            alt={thumbEv.originalFilename}
                            className="w-20 h-28 rounded-xl object-cover bg-[#FCF7E8] border border-[#092B58]/15 shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-28 rounded-xl bg-[#E7F6FA] flex items-center justify-center shrink-0">
                            <FileImage className="w-5 h-5 text-[#092B58]/35" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#092B58]">
                                {draftDate ? formatDisplayDate(draftDate) : 'Tanggal belum ditemukan'}
                              </span>
                              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-[#FFF0D6] text-[#7A4300] border border-[#7A4300]/25">
                                {getDateSourceLabel(s.dateSource, s.dateConfidence)}
                              </span>
                              <span
                                className={`text-[10.5px] font-bold px-2 py-0.5 rounded border ${
                                  hasNearDup
                                    ? 'bg-[#FCC4C4]/50 text-[#791F30] border-[#791F30]/30'
                                    : 'bg-[#E7F6FA] text-[#092B58] border-[#092B58]/15'
                                }`}
                              >
                                {dupLabel}
                              </span>
                            </div>
                            {thumbEv?.originalFilename && (
                              <p className="text-[11px] text-[#092B58]/60 truncate">
                                File: {thumbEv.originalFilename}
                              </p>
                            )}
                            {s.ignoredFutureScheduleText && (
                              <p className="text-[10.5px] text-[#1F5A1A]">
                                Jadwal LIVE berikutnya diabaikan: &ldquo;{s.ignoredFutureScheduleText}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingDate) {
                                  setEditingReviewDateId(null);
                                } else {
                                  setReviewDateDrafts((prev) => ({
                                    ...prev,
                                    [s.id]: prev[s.id] ?? s.broadcastDateIso ?? '',
                                  }));
                                  setEditingReviewDateId(s.id);
                                }
                              }}
                              className="rounded-lg bg-white border border-[#092B58]/20 hover:border-[#092B58] text-[#092B58] text-xs font-bold px-3 py-1.5 cursor-pointer"
                            >
                              {isEditingDate ? 'Tutup' : 'Edit Date'}
                            </button>
                            <button
                              type="button"
                              disabled={!canConfirm || Boolean(busyAction)}
                              onClick={() =>
                                void handleConfirmSessions([
                                  { sessionId: s.id, broadcastDateIso: draftDate || null },
                                ])
                              }
                              className="rounded-lg bg-[#1F5A1A] hover:bg-[#174613] disabled:opacity-45 text-white text-xs font-bold px-3.5 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {busyAction === `confirm:${s.id}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              Confirm
                            </button>
                          </div>
                        </div>

                        {isEditingDate && (
                          <div className="flex flex-wrap items-center gap-2 bg-[#FCF7E8] border border-[#092B58]/15 rounded-xl px-3 py-2">
                            <label className="text-[11px] font-bold text-[#092B58]">
                              Tanggal Siaran (WIB):
                            </label>
                            <input
                              type="date"
                              value={draftDate}
                              onChange={(e) =>
                                setReviewDateDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))
                              }
                              className="rounded-lg border border-[#092B58]/25 bg-white px-2.5 py-1 text-xs font-semibold text-[#092B58]"
                            />
                            {!canConfirm && (
                              <span className="text-[11px] text-[#791F30] font-semibold">
                                Pilih tanggal valid sebelum konfirmasi.
                              </span>
                            )}
                          </div>
                        )}

                        {/* Compact extracted metrics preview (zero shown as 0, missing shown as —) */}
                        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
                          {REVIEW_METRIC_KEYS.map((key) => {
                            const m = s.metrics[key];
                            const hasValue = m && m.value !== null;
                            return (
                              <div
                                key={key}
                                className={`rounded-lg border px-2 py-1.5 ${
                                  hasValue
                                    ? 'bg-[#FCF7E8]/70 border-[#092B58]/12'
                                    : 'bg-white border-dashed border-[#092B58]/12 opacity-65'
                                }`}
                              >
                                <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#092B58]/60 truncate">
                                  {LIVE_METRIC_DEFINITIONS[key].shortLabel}
                                </div>
                                <div className="text-xs font-bold text-[#092B58] tabular-nums truncate">
                                  {hasValue
                                    ? formatLiveMetricValue(key, m.value, m.precision)
                                    : '—'}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Unresolved Evidence Queue (only shown when items exist) */}
        {unresolvedEvidence.length > 0 && (
          <section className="bg-[#FFF8EB] rounded-2xl border border-[#7A4300]/25 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#7A4300]/15 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#7A4300]">
                <AlertTriangle className="w-4 h-4" />
                <h3 className="text-sm font-bold">
                  Antrean Bukti Belum Teridentifikasi ({unresolvedEvidence.length})
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-[#7A4300]/80">
                Tanggal atau identitas sesi belum pasti
              </span>
            </div>
            <div className="divide-y divide-[#7A4300]/12">
              {unresolvedEvidence.map((ev) => (
                <div key={ev.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <ProtectedEvidenceImage
                    url={ev.previewUrl}
                    token={authToken}
                    alt={ev.originalFilename}
                    className="w-16 h-16 rounded-xl object-cover border border-[#7A4300]/20 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-[#092B58] truncate">{ev.originalFilename}</p>
                    <p className="text-[11px] text-[#7A4300]">
                      {ev.lastError ||
                        ev.validationIssues.map((i) => i.message).join(' ') ||
                        'Menunggu identitas sesi yang jelas.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void runEvidenceAction(ev.id, 'retry')}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white border border-[#092B58]/20 text-[#092B58] hover:border-[#092B58] cursor-pointer"
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void runEvidenceAction(ev.id, 'split-new')}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#092B58] text-[#FCF7E8] cursor-pointer"
                    >
                      Buat Sesi Baru
                    </button>
                    {sessions.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            void runEvidenceAction(ev.id, 'split-new', {
                              targetSessionId: e.target.value,
                            });
                            e.target.value = '';
                          }
                        }}
                        className="text-[11px] font-semibold rounded-lg border border-[#092B58]/20 bg-white px-2 py-1.5 text-[#092B58]"
                      >
                        <option value="">Gabung ke sesi…</option>
                        {sessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {formatDisplayDate(s.broadcastDateIso)} · {s.liveTitle || s.id}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void runEvidenceAction(ev.id, 'delete')}
                      className="p-1.5 rounded-lg text-[#791F30] hover:bg-[#FCC4C4]/40 cursor-pointer"
                      title="Hapus bukti"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Compact Session Management Interface */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                className="text-2xl font-semibold text-[#092B58] tracking-tight"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                LIVE Sessions ({sessions.length})
              </h2>
              <p className="text-xs text-[#092B58]/70 mt-0.5">
                Klik baris sesi untuk meninjau screenshot sumber, nilai asli, validasi, koreksi, penggabungan, atau redaksi publik.
              </p>
            </div>
            <div className="text-[11px] font-semibold text-[#092B58]/65">
              {evidence.length} total bukti tersimpan
            </div>
          </div>

          {sessions.length === 0 ? (
            <div className="bg-white/85 rounded-2xl border border-[#092B58]/12 p-10 text-center space-y-2">
              <FileImage className="w-8 h-8 mx-auto text-[#092B58]/30" />
              <p className="text-sm font-bold text-[#092B58]">Belum ada sesi LIVE dari unggahan</p>
              <p className="text-xs text-[#092B58]/65 max-w-md mx-auto">
                Seret screenshot TikTok LIVE Center ke area di atas. Sistem otomatis mengekstrak tanggal, durasi, metrik, serta mengelompokkan screenshot per sesi.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#092B58]/14 shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#092B58]/12 bg-[#FCF7E8]/70 text-[10.5px] uppercase tracking-wider text-[#092B58]/65">
                    <th className="py-3 px-4">Sesi &amp; Tanggal</th>
                    <th className="py-3 px-3">Fase</th>
                    <th className="py-3 px-3 text-right">Views</th>
                    <th className="py-3 px-3 text-right">Likes</th>
                    <th className="py-3 px-3 text-right">Orders</th>
                    <th className="py-3 px-3 text-right">GMV</th>
                    <th className="py-3 px-3 text-center">Bukti</th>
                    <th className="py-3 px-4">Status Validasi</th>
                    <th className="py-3 px-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#092B58]/8">
                  {sessions.map((s) => {
                    const thumbEv =
                      evidence.find((e) => e.id === s.thumbnailEvidenceId) ||
                      evidence.find((e) => s.evidenceIds.includes(e.id));
                    return (
                      <tr
                        key={s.id}
                        onClick={() => {
                          setSelectedSessionId(s.id);
                          setEditMode(false);
                        }}
                        className="hover:bg-[#E7F6FA]/40 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {thumbEv ? (
                              <ProtectedEvidenceImage
                                url={thumbEv.previewUrl}
                                token={authToken}
                                alt={s.liveTitle || s.id}
                                className="w-11 h-11 rounded-lg object-cover border border-[#092B58]/15 shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-[#E7F6FA] flex items-center justify-center shrink-0">
                                <FileImage className="w-4 h-4 text-[#092B58]/40" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-[#092B58] truncate max-w-[220px]">
                                {s.liveTitle || 'TikTok LIVE Session'}
                              </p>
                              <p className="text-[11px] text-[#092B58]/68 flex flex-wrap items-center gap-1.5 mt-0.5">
                                <Clock className="w-3 h-3" />
                                <span>{formatDisplayDate(s.broadcastDateIso)}</span>
                                {s.startTimeLocal ? ` · ${s.startTimeLocal}` : ''}
                                {s.durationMinutes ? ` (${s.durationMinutes} mnt)` : ''}
                                {s.dateNeedsConfirmation && (
                                  <span className="text-[10px] font-bold text-[#7A4300]">
                                    · {getDateSourceLabel(s.dateSource, s.dateConfidence)}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border ${phaseToneClasses(
                              s.phase
                            )}`}
                          >
                            {s.isOfficialUtsSession && <Flag className="w-2.5 h-2.5" />}
                            {getPhaseClassificationLabel(s.phase)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums">
                          {formatLiveMetricValue('views', s.metrics.views.value, s.metrics.views.precision)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums">
                          {formatLiveMetricValue('likes', s.metrics.likes.value, s.metrics.likes.precision)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums">
                          {formatLiveMetricValue('orders', s.metrics.orders.value, s.metrics.orders.precision)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatLiveMetricValue('gmvIdr', s.metrics.gmvIdr.value, s.metrics.gmvIdr.precision)}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-[#092B58]">
                          {s.evidenceIds.length}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center text-[10.5px] font-bold px-2 py-0.5 rounded border ${qualityToneClasses(
                              s.dataQualityStatus
                            )}`}
                          >
                            {getQualityStatusLabel(s.dataQualityStatus)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <ChevronRight className="w-4 h-4 text-[#092B58]/40 inline" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        </>
        )}
      </main>

      {/* Session Detail & Exception-Handling Drawer */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 bg-[#092B58]/55 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedSessionId(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#FCF7E8] h-full overflow-y-auto shadow-2xl border-l border-[#092B58]/15 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-6 py-4 border-b border-[#092B58]/12 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border ${phaseToneClasses(
                      selectedSession.phase
                    )}`}
                  >
                    {getPhaseClassificationLabel(selectedSession.phase)}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border ${qualityToneClasses(
                      selectedSession.dataQualityStatus
                    )}`}
                  >
                    {getQualityStatusLabel(selectedSession.dataQualityStatus)}
                  </span>
                </div>
                <h3
                  className="text-xl font-semibold text-[#092B58] truncate"
                  style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
                >
                  {selectedSession.liveTitle || 'TikTok LIVE Session'}
                </h3>
                <p className="text-xs text-[#092B58]/70 mt-0.5">
                  {formatDisplayDate(selectedSession.broadcastDateIso)}
                  {selectedSession.startTimeLocal ? ` · ${selectedSession.startTimeLocal}` : ''}
                  {selectedSession.endTimeLocal ? `–${selectedSession.endTimeLocal}` : ''}
                  {selectedSession.durationMinutes ? ` · ${selectedSession.durationMinutes} mnt` : ''}
                  {selectedSession.accountHandle ? ` · ${selectedSession.accountHandle}` : ''}
                  {selectedSession.dateSource
                    ? ` · Sumber tanggal: ${getDateSourceLabel(selectedSession.dateSource, selectedSession.dateConfidence)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="p-2 rounded-xl hover:bg-[#092B58]/8 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Validation issues */}
              {selectedSession.validationIssues.length > 0 && (
                <div className="rounded-2xl border border-[#791F30]/30 bg-[#FCC4C4]/30 p-4 space-y-1.5">
                  <p className="text-xs font-bold text-[#791F30] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Catatan Validasi
                  </p>
                  <ul className="list-disc pl-5 text-xs text-[#092B58]/85 space-y-1">
                    {selectedSession.validationIssues.map((iss, i) => (
                      <li key={i}>{iss.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quick actions */}
              <div className="flex flex-wrap items-center gap-2">
                {!editMode ? (
                  <button
                    type="button"
                    onClick={() => openEditForSession(selectedSession)}
                    className="rounded-xl bg-[#092B58] text-[#FCF7E8] text-xs font-bold px-3.5 py-2 cursor-pointer"
                  >
                    Koreksi Data
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="rounded-xl bg-white border border-[#092B58]/20 text-[#092B58] text-xs font-bold px-3.5 py-2 cursor-pointer"
                  >
                    Batal Edit
                  </button>
                )}

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() =>
                    void handleSaveConfig({
                      officialUtsSessionId: selectedSession.isOfficialUtsSession
                        ? null
                        : selectedSession.id,
                    })
                  }
                  className={`rounded-xl text-xs font-bold px-3.5 py-2 border inline-flex items-center gap-1.5 cursor-pointer ${
                    selectedSession.isOfficialUtsSession
                      ? 'bg-[#791F30] text-[#FCF7E8] border-[#791F30]'
                      : 'bg-white text-[#791F30] border-[#791F30]/35 hover:bg-[#FCC4C4]/30'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {selectedSession.isOfficialUtsSession ? 'UTS Milestone Aktif' : 'Tandai UTS Resmi'}
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleDeleteSession(selectedSession.id)}
                  className="rounded-xl bg-white border border-[#791F30]/30 text-[#791F30] hover:bg-[#FCC4C4]/35 text-xs font-bold px-3.5 py-2 inline-flex items-center gap-1.5 ml-auto cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Sesi
                </button>
              </div>

              {/* Edit Form vs Read-only Metrics Grid */}
              {editMode && editDraft ? (
                <div className="bg-white rounded-2xl border border-[#092B58]/15 p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1 col-span-2">
                      <span className="font-bold text-[#092B58]/75">Judul LIVE</span>
                      <input
                        value={editDraft.liveTitle}
                        onChange={(e) => setEditDraft({ ...editDraft, liveTitle: e.target.value })}
                        className="w-full rounded-lg border border-[#092B58]/20 px-3 py-1.5"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#092B58]/75">Tanggal (YYYY-MM-DD)</span>
                      <input
                        type="date"
                        value={editDraft.broadcastDateIso}
                        onChange={(e) => setEditDraft({ ...editDraft, broadcastDateIso: e.target.value })}
                        className="w-full rounded-lg border border-[#092B58]/20 px-3 py-1.5"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#092B58]/75">Akun</span>
                      <input
                        value={editDraft.accountHandle}
                        onChange={(e) => setEditDraft({ ...editDraft, accountHandle: e.target.value })}
                        className="w-full rounded-lg border border-[#092B58]/20 px-3 py-1.5"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#092B58]/75">Mulai (HH:mm)</span>
                      <input
                        value={editDraft.startTimeLocal}
                        onChange={(e) => setEditDraft({ ...editDraft, startTimeLocal: e.target.value })}
                        className="w-full rounded-lg border border-[#092B58]/20 px-3 py-1.5"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#092B58]/75">Durasi (menit)</span>
                      <input
                        type="number"
                        value={editDraft.durationMinutes}
                        onChange={(e) => setEditDraft({ ...editDraft, durationMinutes: e.target.value })}
                        className="w-full rounded-lg border border-[#092B58]/20 px-3 py-1.5"
                      />
                    </label>
                  </div>

                  <div className="border-t border-[#092B58]/10 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/65 mb-2">
                      Metrik (kosongkan jika tidak tersedia)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      {LIVE_METRIC_KEYS.map((key) => (
                        <label key={key} className="space-y-1">
                          <span className="font-semibold text-[#092B58]/80">
                            {LIVE_METRIC_DEFINITIONS[key].shortLabel}
                          </span>
                          <input
                            type="number"
                            step="any"
                            value={editDraft.metrics[key]}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                metrics: { ...editDraft.metrics, [key]: e.target.value },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void saveSessionCorrection(false)}
                      className="rounded-xl bg-[#092B58] text-[#FCF7E8] text-xs font-bold px-4 py-2 cursor-pointer"
                    >
                      Simpan Koreksi
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void saveSessionCorrection(true)}
                      className="rounded-xl bg-[#1F5A1A] text-white text-xs font-bold px-4 py-2 cursor-pointer"
                    >
                      Simpan &amp; Tandai Confirmed
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {LIVE_METRIC_KEYS.map((key) => {
                    const def = LIVE_METRIC_DEFINITIONS[key];
                    const m = selectedSession.metrics[key];
                    return (
                      <div
                        key={key}
                        title={def.definition}
                        className={`rounded-xl border p-3 ${
                          m.conflict
                            ? 'bg-[#FCC4C4]/40 border-[#791F30]/35'
                            : m.value !== null
                            ? 'bg-white border-[#092B58]/14'
                            : 'bg-white/60 border-dashed border-[#092B58]/18'
                        }`}
                      >
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/60">
                          {def.shortLabel}
                        </div>
                        <div className="text-base font-bold text-[#092B58] mt-1 tabular-nums">
                          {formatLiveMetricValue(key, m.value, m.precision)}
                        </div>
                        <div className="text-[10px] text-[#092B58]/58 mt-0.5 truncate">
                          {m.rawText
                            ? `Asli: "${m.rawText}" (${m.precision})`
                            : 'Tidak tersedia'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Merge Session Control */}
              {sessions.length > 1 && (
                <div className="bg-white rounded-2xl border border-[#092B58]/12 p-4 flex flex-wrap items-center gap-2">
                  <GitMerge className="w-4 h-4 text-[#092B58]/70 shrink-0" />
                  <select
                    value={mergeTargetId}
                    onChange={(e) => setMergeTargetId(e.target.value)}
                    className="flex-1 min-w-[180px] text-xs font-semibold rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                  >
                    <option value="">Gabungkan sesi ini ke…</option>
                    {sessions
                      .filter((s) => s.id !== selectedSession.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {formatDisplayDate(s.broadcastDateIso)} · {s.liveTitle || s.id}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!mergeTargetId || Boolean(busyAction)}
                    onClick={() => void handleMergeSession()}
                    className="rounded-lg bg-[#092B58] text-[#FCF7E8] text-xs font-bold px-3 py-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    Merge
                  </button>
                </div>
              )}

              {/* Attached Evidence Gallery */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#092B58]/70">
                  Screenshot &amp; Bukti Terlampir ({selectedSessionEvidence.length})
                </h4>
                <div className="space-y-3">
                  {selectedSessionEvidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="bg-white rounded-2xl border border-[#092B58]/14 p-3.5 flex flex-col sm:flex-row gap-4"
                    >
                      <ProtectedEvidenceImage
                        url={ev.previewUrl}
                        token={authToken}
                        alt={ev.originalFilename}
                        className="w-full sm:w-28 h-40 sm:h-28 rounded-xl object-contain bg-[#FCF7E8] border border-[#092B58]/10 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div>
                          <p className="text-xs font-bold text-[#092B58] truncate">{ev.originalFilename}</p>
                          <p className="text-[11px] text-[#092B58]/65">
                            {ev.evidenceType} · {ev.widthPx}×{ev.heightPx}px · {formatBytes(ev.sizeBytes)}
                          </p>
                          <p className="text-[10.5px] font-mono text-[#092B58]/50 truncate">
                            SHA-256: {ev.contentHash.slice(0, 16)}…
                          </p>
                        </div>

                        {ev.hasPrivateInfo && (
                          <div className="text-[11px] font-semibold text-[#791F30] bg-[#FCC4C4]/40 border border-[#791F30]/25 rounded-lg px-2.5 py-1">
                            Mengandung info akun pribadi — wajib unggah salinan ter-redaksi sebelum dipublikasikan.
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() =>
                              void runEvidenceAction(ev.id, 'toggle-visibility', {
                                visibility: ev.visibility === 'public_safe' ? 'private' : 'public_safe',
                              })
                            }
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                              ev.visibility === 'public_safe'
                                ? 'bg-[#E2F4DF] text-[#1F5A1A] border-[#1F5A1A]/25'
                                : 'bg-[#FCF7E8] text-[#092B58] border-[#092B58]/20'
                            }`}
                          >
                            {ev.visibility === 'public_safe' ? (
                              <>
                                <Eye className="w-3 h-3" /> Public-safe
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" /> Private
                              </>
                            )}
                          </button>

                          <input
                            ref={(el) => {
                              redactInputRefs.current[ev.id] = el;
                            }}
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                void handleAttachRedactedCopy(ev.id, f);
                                e.target.value = '';
                              }
                            }}
                          />
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => redactInputRefs.current[ev.id]?.click()}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] cursor-pointer"
                          >
                            {ev.hasRedactedCopy ? 'Ganti Redaksi' : 'Unggah Redaksi'}
                          </button>

                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void runEvidenceAction(ev.id, 'retry')}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Reprocess
                          </button>

                          {selectedSession.evidenceIds.length > 1 && (
                            <button
                              type="button"
                              disabled={Boolean(busyAction)}
                              onClick={() => void runEvidenceAction(ev.id, 'split-new')}
                              className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Scissors className="w-3 h-3" /> Split
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void runEvidenceAction(ev.id, 'delete')}
                            className="text-[11px] font-bold px-2 py-1 rounded-lg text-[#791F30] hover:bg-[#FCC4C4]/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* One-time UTS & Journey Configuration Modal */}
      {configOpen && config && (
        <div
          className="fixed inset-0 z-50 bg-[#092B58]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfigOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#FCF7E8] rounded-3xl border border-[#092B58]/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#092B58] text-[#FCF7E8] px-6 py-4 flex items-center justify-between">
              <h3
                className="text-xl font-semibold"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                UTS Milestone &amp; Journey Config
              </h3>
              <button type="button" onClick={() => setConfigOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ConfigForm
              initial={config}
              sessions={sessions}
              saving={busyAction === 'save-config'}
              onSave={(patch) => void handleSaveConfig(patch)}
              onCancel={() => setConfigOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const ConfigForm: React.FC<{
  initial: LiveChronicleConfiguration;
  sessions: LiveSessionRecord[];
  saving: boolean;
  onSave: (patch: Partial<LiveChronicleConfiguration>) => void;
  onCancel: () => void;
}> = ({ initial, sessions, saving, onSave, onCancel }) => {
  const [startMonth, setStartMonth] = useState(initial.journeyStartMonth);
  const [endMonth, setEndMonth] = useState(initial.journeyEndMonth);
  const [utsSessionId, setUtsSessionId] = useState(initial.officialUtsSessionId || '');
  const [rankingMetric, setRankingMetric] = useState<LiveRankingMetricKey>(
    initial.defaultRankingMetric
  );
  const [showUnverified, setShowUnverified] = useState(initial.showUnverifiedMetricsOnPublic);

  return (
    <div className="p-6 space-y-4 text-xs">
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="font-bold text-[#092B58]/80">Mulai Journey</span>
          <input
            type="month"
            value={startMonth}
            onChange={(e) => setStartMonth(e.target.value)}
            className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2"
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-[#092B58]/80">Akhir Journey</span>
          <input
            type="month"
            value={endMonth}
            onChange={(e) => setEndMonth(e.target.value)}
            className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="font-bold text-[#092B58]/80">Sesi Resmi UTS (Milestone)</span>
        <select
          value={utsSessionId}
          onChange={(e) => setUtsSessionId(e.target.value)}
          className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2"
        >
          <option value="">Belum dipilih (pending UTS config)</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {formatDisplayDate(s.broadcastDateIso)}
              {s.startTimeLocal ? ` ${s.startTimeLocal}` : ''} — {s.liveTitle || s.id}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-[#092B58]/65">
          Setelah dipilih, seluruh sesi otomatis dikelompokkan ke Before UTS, UTS Milestone, atau After UTS berdasarkan waktu siaran asli.
        </p>
      </label>

      <label className="block space-y-1">
        <span className="font-bold text-[#092B58]/80">Metrik Peringkat Default</span>
        <select
          value={rankingMetric}
          onChange={(e) => setRankingMetric(e.target.value as LiveRankingMetricKey)}
          className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2"
        >
          {(
            [
              'views',
              'uniqueViewers',
              'likes',
              'comments',
              'peakConcurrentViewers',
              'avgWatchSeconds',
              'productClicks',
              'orders',
              'gmvIdr',
            ] as LiveRankingMetricKey[]
          ).map((k) => (
            <option key={k} value={k}>
              {LIVE_METRIC_DEFINITIONS[k].label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-2 font-semibold text-[#092B58]/85 cursor-pointer">
        <input
          type="checkbox"
          checked={showUnverified}
          onChange={(e) => setShowUnverified(e.target.checked)}
          className="accent-[#791F30]"
        />
        Izinkan metrik incomplete/needs_attention tampil di API presentasi publik
      </label>

      <div className="flex justify-end gap-2 pt-3 border-t border-[#092B58]/10">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl bg-white border border-[#092B58]/20 text-[#092B58] font-bold px-4 py-2 cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            onSave({
              journeyStartMonth: startMonth,
              journeyEndMonth: endMonth,
              officialUtsSessionId: utsSessionId || null,
              defaultRankingMetric: rankingMetric,
              showUnverifiedMetricsOnPublic: showUnverified,
            })
          }
          className="rounded-xl bg-[#791F30] text-[#FCF7E8] font-bold px-4 py-2 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Menyimpan…' : 'Simpan Konfigurasi'}
        </button>
      </div>
    </div>
  );
};
