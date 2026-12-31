import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CloudDownload,
  Eye,
  EyeOff,
  FileImage,
  Filter,
  Flag,
  FlaskConical,
  GitMerge,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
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
  type LiveAiQuotaState,
  type LiveBlobInboxItem,
  type LiveChronicleConfiguration,
  type LiveEvidenceType,
  type LiveEvidenceVisibility,
  type LiveExtractionResult,
  type LiveMetricKey,
  type LiveProcessingStage,
  type LiveRankingMetricKey,
  type LiveReconciliationPreview,
  type LiveSessionCategory,
  type LiveSessionRecord,
  type LiveValidationIssue,
} from '../../lib/liveChronicleTypes';
import {
  formatLiveMetricValue,
  getDateSourceLabel,
  getEvidenceTypeLabel,
  getPhaseClassificationLabel,
  getQualityStatusLabel,
} from '../../lib/liveChroniclePresentation';
import { invalidateLiveChronicleCache } from '../../portfolio/useLiveChronicle';
import { SellerCenterManager } from './SellerCenterManager';
import { EvidenceRedactorModal } from './EvidenceRedactorModal';
import {
  BlobInboxModal,
  createInitialBlobInboxQueueState,
  type BlobInboxQueueState,
} from './BlobInboxModal';
import {
  ManualSessionModal,
  type ManualModalEvidenceItem,
} from './ManualSessionModal';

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
  sessionIds?: string[];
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
  sessionSecretConfigured?: boolean;
  sessionSecretSource?: string;
  sessionSecretMessage?: string | null;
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
  const [reconciliation, setReconciliation] = useState<LiveReconciliationPreview | null>(null);
  const [duplicateSkippedCount, setDuplicateSkippedCount] = useState<number>(0);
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

  // Lifted Vercel Blob inbox state (strictly in React memory so HTTP 401 pauses & resumes cleanly after re-login)
  const [blobModalOpen, setBlobModalOpen] = useState<boolean>(false);
  const [blobItems, setBlobItems] = useState<LiveBlobInboxItem[]>([]);
  const [blobNextCursor, setBlobNextCursor] = useState<string | null>(null);
  const [blobHasMore, setBlobHasMore] = useState<boolean>(false);
  const [blobSelectedMap, setBlobSelectedMap] = useState<Record<string, boolean>>({});
  const [blobQueueState, setBlobQueueState] = useState<BlobInboxQueueState>(() =>
    createInitialBlobInboxQueueState()
  );

  // Hybrid automatic-manual workflow state
  const [aiQuotaState, setAiQuotaState] = useState<LiveAiQuotaState | null>(null);
  const [selectedUnresolvedIds, setSelectedUnresolvedIds] = useState<Record<string, boolean>>({});
  const [bulkMergeTargetSessionId, setBulkMergeTargetSessionId] = useState<string>('');
  const [bulkRetryStatus, setBulkRetryStatus] = useState<string>('');
  const [manualModalState, setManualModalState] = useState<
    | { mode: 'create'; evidenceItems: ManualModalEvidenceItem[] }
    | { mode: 'edit'; session: LiveSessionRecord; evidenceItems: ManualModalEvidenceItem[] }
    | null
  >(null);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [activeEvidenceIndex, setActiveEvidenceIndex] = useState<number>(0);
  const [redactTarget, setRedactTarget] = useState<AdminEvidenceItem | null>(null);
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [mergeTargetId, setMergeTargetId] = useState<string>('');
  const [confirmMergeOpen, setConfirmMergeOpen] = useState<boolean>(false);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [confirmDeleteEvidenceId, setConfirmDeleteEvidenceId] = useState<string | null>(null);
  const [confirmMergeProposalId, setConfirmMergeProposalId] = useState<string | null>(null);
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
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'needs_review' | 'confirmed' | 'test'>('all');
  const [selectedTableIds, setSelectedTableIds] = useState<Record<string, boolean>>({});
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
        const incomingEvidence = Array.isArray(data.evidence) ? (data.evidence as AdminEvidenceItem[]) : [];
        setSessions(Array.isArray(data.sessions) ? data.sessions : []);
        setEvidence(incomingEvidence);
        setConfig(data.config || null);
        setReconciliation(data.reconciliation || null);
        setAiQuotaState(data.aiQuotaState || null);
        setDuplicateSkippedCount(Number(data.stats?.duplicateSkippedCount || 0));
        setStorageHealth(data.storage || null);
        setGeminiConfigured(Boolean(data.geminiConfigured));
        setSelectedUnresolvedIds((prev) => {
          const unresolvedSet = new Set(
            incomingEvidence.filter((item) => item.sessionId === null).map((item) => item.id)
          );
          const next: Record<string, boolean> = {};
          for (const [id, checked] of Object.entries(prev)) {
            if (checked && unresolvedSet.has(id)) next[id] = true;
          }
          return next;
        });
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
    setBlobModalOpen(false);
    setBlobItems([]);
    setBlobNextCursor(null);
    setBlobHasMore(false);
    setBlobSelectedMap({});
    setBlobQueueState(createInitialBlobInboxQueueState());
    void checkAuthStatus();
  };

  const handleBlobUnauthorized = useCallback((message: string) => {
    setAuthToken('');
    setBlobModalOpen(false);
    setAuthError(message || 'Sesi berakhir. Silakan masuk kembali untuk melanjutkan antrean import.');
  }, []);

  const handleBlobImportBatchComplete = useCallback(async () => {
    invalidateLiveChronicleCache();
    if (authToken) {
      await loadStudioState(authToken);
    }
  }, [authToken, loadStudioState]);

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

  const selectedUnresolvedList = useMemo(
    () => unresolvedEvidence.filter((ev) => Boolean(selectedUnresolvedIds[ev.id])),
    [unresolvedEvidence, selectedUnresolvedIds]
  );

  const allUnresolvedSelected =
    unresolvedEvidence.length > 0 && selectedUnresolvedList.length === unresolvedEvidence.length;

  const isQuotaErrorMessage = (text?: string | null): boolean =>
    Boolean(
      text &&
        /\b429\b|RESOURCE_EXHAUSTED|rate limit exceeded|quota exceeded|kuota gemini/i.test(text)
    );

  const getCompactUnresolvedReason = (ev: AdminEvidenceItem): string => {
    if (isQuotaErrorMessage(ev.lastError)) {
      return 'Kuota Gemini sedang habis (HTTP 429). Buat sesi secara manual atau coba lagi nanti.';
    }
    if (ev.lastError) return ev.lastError;
    const issueText = ev.validationIssues.map((i) => i.message).join(' ');
    return issueText || 'Tanggal atau identitas sesi belum terbaca dari gambar.';
  };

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

  const evidenceAwaitingPublicCount = useMemo(
    () => evidence.filter((e) => e.visibility !== 'public_safe').length,
    [evidence]
  );

  const testSessionCount = useMemo(
    () => sessions.filter((s) => s.sessionCategory === 'test').length,
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filterStatus === 'needs_review') {
        const needsReview =
          Boolean(s.dateNeedsConfirmation) ||
          s.dateConfidence === 'provisional' ||
          s.dateConfidence === 'missing' ||
          s.dataQualityStatus === 'needs_attention' ||
          s.dataQualityStatus === 'conflicting_evidence' ||
          s.sessionStatus === 'needs_review';
        if (!needsReview) return false;
      } else if (filterStatus === 'confirmed') {
        if (s.dataQualityStatus !== 'manually_confirmed' && s.dataQualityStatus !== 'automatically_processed') {
          return false;
        }
        if (s.sessionCategory === 'test') return false;
      } else if (filterStatus === 'test') {
        if (s.sessionCategory !== 'test') return false;
      }

      if (filterDateFrom && (!s.broadcastDateIso || s.broadcastDateIso < filterDateFrom)) {
        return false;
      }
      if (filterDateTo && (!s.broadcastDateIso || s.broadcastDateIso > filterDateTo)) {
        return false;
      }

      if (q) {
        const hay = `${s.liveTitle || ''} ${s.broadcastDateIso || ''} ${s.accountHandle || ''} ${s.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, searchQuery, filterDateFrom, filterDateTo, filterStatus]);

  const selectedTableSessionIds = useMemo(
    () => Object.keys(selectedTableIds).filter((id) => selectedTableIds[id] && sessions.some((s) => s.id === id)),
    [selectedTableIds, sessions]
  );

  useEffect(() => {
    setActiveEvidenceIndex(0);
    setConfirmMergeOpen(false);
    setConfirmDeleteSessionId(null);
    setConfirmDeleteEvidenceId(null);
    setMergeTargetId('');
  }, [selectedSessionId]);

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
      ready.map((s) => {
        const draft = reviewDateDrafts[s.id];
        const changed = draft !== undefined && draft !== (s.broadcastDateIso ?? '');
        return {
          sessionId: s.id,
          ...(changed ? { broadcastDateIso: draft || null } : {}),
        };
      })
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
      if (res.status === 429 || data?.code === 'GEMINI_QUOTA_EXHAUSTED') {
        const msg =
          data?.error ||
          'Kuota Gemini sedang habis (HTTP 429). Ekstraksi AI dihentikan sementara — Anda tetap dapat membuat sesi secara manual.';
        setAiQuotaState({
          exhausted: true,
          code: 'GEMINI_QUOTA_EXHAUSTED',
          message: msg,
          detectedAtIso: new Date().toISOString(),
        });
        await loadStudioState(authToken);
        setBannerError(msg);
        return;
      }
      if (!res.ok || !data.ok) throw new Error(data.error || 'Aksi gagal.');
      invalidateLiveChronicleCache();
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

  const handleClearQuotaBanner = async () => {
    setBusyAction('quota-clear');
    setBannerError('');
    try {
      const res = await fetch('/api/live/ai-quota/clear', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Gagal mereset status kuota AI.');
      setAiQuotaState(null);
      setBannerNotice('Penanda kuota AI direset. Anda dapat mencoba Retry AI saat kuota sudah pulih.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal mereset status kuota AI.');
    } finally {
      setBusyAction('');
    }
  };

  const handleOpenCreateManualModal = (items: AdminEvidenceItem[]) => {
    if (items.length === 0) return;
    setManualModalState({
      mode: 'create',
      evidenceItems: items.map((ev) => ({
        id: ev.id,
        originalFilename: ev.originalFilename,
        previewUrl: ev.previewUrl,
        lastError: ev.lastError,
      })),
    });
  };

  const handleOpenEditManualModal = (session: LiveSessionRecord) => {
    const linked = evidence.filter((ev) => session.evidenceIds.includes(ev.id));
    setManualModalState({
      mode: 'edit',
      session,
      evidenceItems: linked.map((ev) => ({
        id: ev.id,
        originalFilename: ev.originalFilename,
        previewUrl: ev.previewUrl,
        lastError: ev.lastError,
      })),
    });
  };

  const handleManualModalSaved = async (message: string, savedSession: LiveSessionRecord) => {
    invalidateLiveChronicleCache();
    setSelectedUnresolvedIds({});
    await loadStudioState(authToken);
    setSelectedSessionId(savedSession.id);
    setBannerNotice(message);
  };

  const handleBulkAttachToSession = async (targetSessionId: string, evidenceIds: string[]) => {
    if (!targetSessionId || evidenceIds.length === 0) return;
    setBusyAction('bulk-attach');
    setBannerError('');
    try {
      const res = await fetch(
        `/api/live/sessions/${encodeURIComponent(targetSessionId)}/attach-evidence`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ evidenceIds }),
        }
      );
      if (res.status === 401) {
        setAuthToken('');
        setAuthError('Sesi admin berakhir. Silakan login kembali.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || 'Gagal menggabungkan screenshot ke sesi tujuan.');
      }
      invalidateLiveChronicleCache();
      setSelectedUnresolvedIds({});
      setBulkMergeTargetSessionId('');
      await loadStudioState(authToken);
      setSelectedSessionId(targetSessionId);
      setBannerNotice(`${evidenceIds.length} screenshot berhasil digabungkan ke sesi yang dipilih.`);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menggabungkan screenshot.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBulkRetryAi = async (evidenceIds: string[]) => {
    if (evidenceIds.length === 0) return;
    setBusyAction('bulk-retry');
    setBannerError('');
    setBannerNotice('');
    let okCount = 0;
    let failCount = 0;
    let haltedByQuota = false;
    let quotaMsg = '';

    try {
      for (let i = 0; i < evidenceIds.length; i += 1) {
        const id = evidenceIds[i];
        setBulkRetryStatus(`Memproses ulang ${i + 1} / ${evidenceIds.length}…`);
        const res = await fetch(`/api/live/evidence/${encodeURIComponent(id)}/retry`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          setAuthToken('');
          setAuthError('Sesi admin berakhir. Silakan masuk kembali.');
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (res.status === 429 || data?.code === 'GEMINI_QUOTA_EXHAUSTED') {
          haltedByQuota = true;
          quotaMsg =
            data?.error ||
            'Kuota Gemini sedang habis (HTTP 429). Retry AI dihentikan otomatis — gunakan pengelolaan manual.';
          setAiQuotaState({
            exhausted: true,
            code: 'GEMINI_QUOTA_EXHAUSTED',
            message: quotaMsg,
            detectedAtIso: new Date().toISOString(),
          });
          break;
        }
        if (res.ok && data.ok) okCount += 1;
        else failCount += 1;
      }
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      if (haltedByQuota) {
        setBannerError(`${quotaMsg} (${okCount} berhasil sebelum berhenti).`);
      } else {
        setBannerNotice(
          `Retry AI selesai: ${okCount} berhasil${failCount > 0 ? `, ${failCount} gagal` : ''}.`
        );
      }
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menjalankan Retry AI.');
    } finally {
      setBulkRetryStatus('');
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

  const handleApplyReconciliation = async (
    actions: Array<{
      proposalId: string;
      action: 'merge' | 'apply_date' | 'confirm_new' | 'dismiss';
      sourceSessionId?: string | null;
      targetSessionId?: string | null;
      proposedDateIso?: string | null;
    }>,
    successMsg: string
  ) => {
    setBusyAction(`recon:${actions[0]?.proposalId || 'bulk'}`);
    setBannerError('');
    setBannerNotice('');
    try {
      const res = await fetch('/api/live/reconciliation/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ actions }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menerapkan rekonsiliasi.');
      setConfirmMergeProposalId(null);
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      setBannerNotice(successMsg);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menerapkan rekonsiliasi.');
    } finally {
      setBusyAction('');
    }
  };

  const handleToggleSessionCategory = async (session: LiveSessionRecord) => {
    const nextCategory: LiveSessionCategory = session.sessionCategory === 'test' ? 'official' : 'test';
    setBusyAction(`category:${session.id}`);
    setBannerError('');
    try {
      const res = await fetch(`/api/live/sessions/${session.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ sessionCategory: nextCategory }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal mengubah kategori sesi.');
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      setBannerNotice(
        nextCategory === 'test'
          ? 'Sesi ditandai sebagai siaran Uji Coba dan dikeluarkan dari total resmi.'
          : 'Sesi ditandai sebagai siaran Resmi.'
      );
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal mengubah kategori sesi.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBulkSetCategory = async (category: LiveSessionCategory) => {
    if (selectedTableSessionIds.length === 0) return;
    setBusyAction(`bulk-cat:${category}`);
    setBannerError('');
    try {
      const res = await fetch('/api/live/sessions/bulk-category', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ sessionIds: selectedTableSessionIds, category }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal memperbarui kategori massal.');
      setSelectedTableIds({});
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      setBannerNotice(
        `${data.updatedCount || selectedTableSessionIds.length} sesi ditandai sebagai ${category === 'test' ? 'Uji Coba' : 'Resmi'}.`
      );
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal memperbarui kategori massal.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBulkApproveSafeEvidence = async () => {
    if (selectedTableSessionIds.length === 0) return;
    const evIds = Array.from(
      new Set(
        sessions
          .filter((s) => selectedTableSessionIds.includes(s.id))
          .flatMap((s) => s.evidenceIds)
      )
    );
    if (evIds.length === 0) {
      setBannerNotice('Tidak ada bukti pada sesi yang dipilih.');
      return;
    }
    setBusyAction('bulk-approve-ev');
    setBannerError('');
    try {
      const res = await fetch('/api/live/evidence/bulk-approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ evidenceIds: evIds }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menyetujui bukti aman.');
      const approved = Array.isArray(data.approvedIds) ? data.approvedIds.length : 0;
      const blocked = Array.isArray(data.blocked) ? data.blocked.length : 0;
      setSelectedTableIds({});
      invalidateLiveChronicleCache();
      await loadStudioState(authToken);
      setBannerNotice(
        blocked > 0
          ? `${approved} bukti disetujui untuk publik. ${blocked} bukti diblokir karena masih mengandung info pribadi (perlu sensor terlebih dahulu).`
          : `${approved} bukti aman disetujui untuk tampil di portfolio.`
      );
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menyetujui bukti aman.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBulkConfirmTableSessions = () => {
    const ready = sessions.filter(
      (s) => selectedTableIds[s.id] && s.broadcastDateIso && /^\d{4}-\d{2}-\d{2}$/.test(s.broadcastDateIso)
    );
    if (ready.length === 0) {
      setBannerError('Pilih sesi yang sudah memiliki tanggal valid untuk dikonfirmasi massal.');
      return;
    }
    void handleConfirmSessions(
      ready.map((s) => ({ sessionId: s.id, broadcastDateIso: s.broadcastDateIso }))
    ).then(() => setSelectedTableIds({}));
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

                {authStatus && authStatus.sessionSecretConfigured === false && (
                  <div className="rounded-2xl border border-[#791F30]/40 bg-[#FFF0D6] p-3.5 text-xs text-[#7A4300] space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      LIVE_SESSION_SECRET Belum Ditetapkan
                    </div>
                    <p>
                      {authStatus.sessionSecretMessage ||
                        'Tetapkan variabel lingkungan LIVE_SESSION_SECRET yang stabil di Vercel agar sesi admin tidak terputus antar instance.'}
                    </p>
                  </div>
                )}

                {blobQueueState.pausedByAuth && blobQueueState.pendingPathnames.length > 0 && (
                  <div className="rounded-2xl border border-[#092B58]/20 bg-[#B5E1EF]/35 p-3.5 text-xs text-[#092B58]">
                    <p className="font-bold">
                      Antrean Import Blob tersimpan ({blobQueueState.pendingPathnames.length} file tersisa).
                    </p>
                    <p className="opacity-85 mt-0.5">
                      Masuk kembali untuk melanjutkan proses tanpa mengulang file yang sudah selesai.
                    </p>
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

        {authStatus && authStatus.sessionSecretConfigured === false && (
          <div className="rounded-2xl border border-[#791F30]/35 bg-[#FFF0D6] px-4 py-3 text-xs text-[#7A4300] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {authStatus.sessionSecretMessage ||
                'LIVE_SESSION_SECRET belum dikonfigurasi di Vercel. Tetapkan secret yang stabil lalu redeploy.'}
            </p>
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
        {/* Compact Indonesian Upload Bar (supports click & drag-and-drop) */}
        <section
          aria-label="Unggah screenshot TikTok LIVE"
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
          className={`rounded-2xl border-2 border-dashed px-5 py-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isDragging
              ? 'border-[#791F30] bg-[#FCC4C4]/30'
              : 'border-[#092B58]/22 bg-white/95 hover:border-[#791F30]/55'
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

          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#092B58] text-[#FCF7E8] flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                className="text-lg font-semibold text-[#092B58] leading-tight"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                Unggah Screenshot TikTok LIVE
              </h2>
              <p className="text-[11.5px] text-[#092B58]/68 truncate">
                Mendukung riwayat siaran, ringkasan sesi, metrik utama, dan “LIVE luar biasa!” · PNG/JPG/WEBP (maks 12 file, 8 MB)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#092B58]/80 cursor-pointer select-none px-2.5 py-2 rounded-xl bg-[#FCF7E8] border border-[#092B58]/15">
              <input
                type="checkbox"
                checked={treatAsBroadcastPhoto}
                onChange={(e) => setTreatAsBroadcastPhoto(e.target.checked)}
                className="accent-[#791F30]"
              />
              Foto dokumentasi
            </label>
            <button
              type="button"
              onClick={() => setBlobModalOpen(true)}
              className="rounded-xl bg-[#092B58] hover:bg-[#0D3873] text-[#FCF7E8] font-bold text-xs px-4 py-2.5 shadow-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              Import from Blob
              {blobQueueState.pausedByAuth && blobQueueState.pendingPathnames.length > 0 && (
                <span className="ml-0.5 rounded-full bg-[#FCC4C4] text-[#791F30] px-1.5 py-0.5 text-[10px] leading-none font-bold">
                  {blobQueueState.pendingPathnames.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] font-bold text-xs px-4 py-2.5 shadow-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Pilih Screenshot
            </button>
          </div>
        </section>

        {/* 4 Summary Counters */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Ringkasan status data LIVE">
          <div className="rounded-2xl bg-white border border-[#092B58]/12 px-4 py-3.5 shadow-xs">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/60">
              Total Sesi
            </p>
            <p
              className="text-2xl font-semibold text-[#092B58] mt-1 tabular-nums"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              {sessions.length}
            </p>
            <p className="text-[10.5px] text-[#092B58]/60 mt-0.5">
              {testSessionCount > 0 ? `${sessions.length - testSessionCount} resmi · ${testSessionCount} uji coba` : `${evidence.length} file bukti`}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#092B58]/12 px-4 py-3.5 shadow-xs">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/60">
              Menunggu Tinjauan
            </p>
            <p
              className={`text-2xl font-semibold mt-1 tabular-nums ${
                pendingReviewSessions.length + unresolvedEvidence.length > 0 ? 'text-[#7A4300]' : 'text-[#092B58]'
              }`}
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              {pendingReviewSessions.length + unresolvedEvidence.length}
            </p>
            <p className="text-[10.5px] text-[#092B58]/60 mt-0.5">
              {pendingReviewSessions.length} sesi · {unresolvedEvidence.length} bukti belum teridentifikasi
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#092B58]/12 px-4 py-3.5 shadow-xs">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/60">
              Duplikat Dilewati
            </p>
            <p
              className="text-2xl font-semibold text-[#092B58] mt-1 tabular-nums"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              {duplicateSkippedCount}
            </p>
            <p className="text-[10.5px] text-[#092B58]/60 mt-0.5">
              File identik dicegah otomatis
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#092B58]/12 px-4 py-3.5 shadow-xs">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/60">
              Bukti Menunggu Publikasi
            </p>
            <p
              className={`text-2xl font-semibold mt-1 tabular-nums ${
                evidenceAwaitingPublicCount > 0 ? 'text-[#791F30]' : 'text-[#1F5A1A]'
              }`}
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              {evidenceAwaitingPublicCount}
            </p>
            <p className="text-[10.5px] text-[#092B58]/60 mt-0.5">
              Masih privat atau perlu sensor
            </p>
          </div>
        </section>

        {/* Unified Reconciliation & Unresolved Evidence Panel (Hybrid Automatic-Manual) */}
        {(() => {
          const dateProposals = reconciliation?.suggestedDateCorrections || [];
          const dupProposals = reconciliation?.potentialDuplicates || [];
          const newDetected = reconciliation?.newSessionsDetected || [];
          const hasAnyItem =
            Boolean(aiQuotaState?.exhausted) ||
            dateProposals.length > 0 ||
            dupProposals.length > 0 ||
            newDetected.length > 0 ||
            unresolvedEvidence.length > 0;
          if (!hasAnyItem) return null;

          const totalIssuesCount =
            dateProposals.length + dupProposals.length + newDetected.length + unresolvedEvidence.length;

          return (
            <section className="bg-white rounded-2xl border border-[#092B58]/18 shadow-sm overflow-hidden">
              {/* Compact Panel Header */}
              <div className="px-5 py-3.5 bg-[#FFF8EB] border-b border-[#7A4300]/18 flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <h3
                    className="text-base font-semibold text-[#092B58] flex items-center gap-2"
                    style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
                  >
                    <GitMerge className="w-4 h-4 text-[#791F30] shrink-0" />
                    Antrean Rekonsiliasi & Bukti Belum Teridentifikasi ({totalIssuesCount})
                  </h3>
                  <p className="text-[11px] text-[#092B58]/72">
                    Semua screenshot tersimpan aman. Pilih satu atau beberapa bukti untuk dibuat jadi sesi baru, digabung ke sesi existing, atau diisi manual.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10.5px] font-bold shrink-0">
                  {unresolvedEvidence.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF0D6] border border-[#7A4300]/25 text-[#7A4300]">
                      {unresolvedEvidence.length} belum teridentifikasi
                    </span>
                  )}
                  {newDetected.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#E7F6FA] border border-[#092B58]/15 text-[#092B58]">
                      {newDetected.length} sesi baru
                    </span>
                  )}
                  {dateProposals.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF0D6] border border-[#7A4300]/20 text-[#7A4300]">
                      {dateProposals.length} koreksi tanggal
                    </span>
                  )}
                  {dupProposals.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FCC4C4]/55 border border-[#791F30]/25 text-[#791F30]">
                      {dupProposals.length} dugaan duplikat
                    </span>
                  )}
                </div>
              </div>

              {/* Gemini Quota Exhausted (HTTP 429) Banner */}
              {aiQuotaState?.exhausted && (
                <div className="px-5 py-3 bg-[#FFF0F2] border-b border-[#791F30]/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 text-xs text-[#791F30]">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Kuota Gemini sedang habis (HTTP 429) — Ekstraksi AI dijeda</p>
                      <p className="text-[11px] opacity-90 mt-0.5">
                        {aiQuotaState.message ||
                          'Seluruh screenshot tetap tersimpan. Gunakan tombol Buat Sesi Manual atau Gabung ke Sesi Existing untuk melanjutkan tanpa menunggu kuota pulih.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleClearQuotaBanner()}
                    className="rounded-lg bg-white hover:bg-[#FCC4C4]/35 border border-[#791F30]/30 text-[#791F30] text-[11px] font-bold px-3 py-1.5 shrink-0 cursor-pointer"
                  >
                    Tandai Kuota Pulih
                  </button>
                </div>
              )}

              {/* Compact Reconciliation Proposals (Non-duplicate) */}
              {(dateProposals.length > 0 || dupProposals.length > 0 || newDetected.length > 0) && (
                <div className="divide-y divide-[#092B58]/10 text-xs border-b border-[#092B58]/12">
                  {dateProposals.map((p) => (
                    <div
                      key={p.id}
                      className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#E7F6FA]/35"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-[#7A4300] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          Usulan koreksi tanggal → {formatDisplayDate(p.proposedDateIso || null)}
                        </div>
                        <p className="text-[11px] text-[#092B58]/72">{p.reason}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() =>
                            void handleApplyReconciliation(
                              [
                                {
                                  proposalId: p.id,
                                  action: 'apply_date',
                                  sourceSessionId: p.sourceSessionId || p.targetSessionId,
                                  targetSessionId: p.targetSessionId,
                                  proposedDateIso: p.proposedDateIso,
                                },
                              ],
                              'Usulan tanggal berhasil diterapkan.'
                            )
                          }
                          className="rounded-lg bg-[#1F5A1A] hover:bg-[#174613] text-white text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                        >
                          Terapkan
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() =>
                            void handleApplyReconciliation(
                              [{ proposalId: p.id, action: 'dismiss' }],
                              'Usulan diabaikan.'
                            )
                          }
                          className="rounded-lg bg-white border border-[#092B58]/20 text-[#092B58] text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                        >
                          Abaikan
                        </button>
                      </div>
                    </div>
                  ))}

                  {dupProposals.map((p) => {
                    const isConfirming = confirmMergeProposalId === p.id;
                    return (
                      <div
                        key={p.id}
                        className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FFF5F5]/55"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-bold text-[#791F30] flex items-center gap-1.5">
                            <GitMerge className="w-3.5 h-3.5" />
                            Dugaan sesi duplikat
                          </div>
                          <p className="text-[11px] text-[#092B58]/75">{p.reason}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!isConfirming ? (
                            <button
                              type="button"
                              disabled={Boolean(busyAction)}
                              onClick={() => setConfirmMergeProposalId(p.id)}
                              className="rounded-lg bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                            >
                              Gabungkan
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() =>
                                  void handleApplyReconciliation(
                                    [
                                      {
                                        proposalId: p.id,
                                        action: 'merge',
                                        sourceSessionId: p.sourceSessionId,
                                        targetSessionId: p.targetSessionId,
                                      },
                                    ],
                                    'Kedua sesi berhasil digabungkan.'
                                  )
                                }
                                className="rounded-lg bg-[#791F30] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                              >
                                Yakin Gabung?
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmMergeProposalId(null)}
                                className="rounded-lg bg-white border border-[#092B58]/20 text-[#092B58] text-[11px] font-bold px-2.5 py-1.5 cursor-pointer"
                              >
                                Batal
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() =>
                              void handleApplyReconciliation(
                                [{ proposalId: p.id, action: 'dismiss' }],
                                'Dugaan duplikat diabaikan.'
                              )
                            }
                            className="rounded-lg bg-white border border-[#092B58]/20 text-[#092B58] text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                          >
                            Abaikan
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {newDetected.length > 0 && (
                    <div className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FCF7E8]/60">
                      <p className="text-[11px] text-[#092B58]/80">
                        <strong>{newDetected.length} sesi baru</strong> terdeteksi dan menunggu konfirmasi pada daftar sesi di bawah.
                      </p>
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => setFilterStatus('needs_review')}
                        className="rounded-lg bg-[#092B58] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 shrink-0 cursor-pointer"
                      >
                        Tampilkan yang perlu ditinjau
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Bulk Selection Toolbar & Unresolved Evidence Queue */}
              {unresolvedEvidence.length > 0 && (
                <>
                  <div className="px-5 py-2.5 bg-[#FCF7E8] border-b border-[#092B58]/12 flex flex-wrap items-center justify-between gap-2.5 sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#092B58] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={allUnresolvedSelected}
                          onChange={() => {
                            if (allUnresolvedSelected) {
                              setSelectedUnresolvedIds({});
                            } else {
                              const next: Record<string, boolean> = {};
                              for (const ev of unresolvedEvidence) next[ev.id] = true;
                              setSelectedUnresolvedIds(next);
                            }
                          }}
                          disabled={Boolean(busyAction)}
                          className="accent-[#791F30] w-4 h-4 rounded"
                        />
                        Pilih Semua ({selectedUnresolvedList.length}/{unresolvedEvidence.length})
                      </label>
                      {bulkRetryStatus && (
                        <span className="text-[11px] font-semibold text-[#791F30] inline-flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          {bulkRetryStatus}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(busyAction) || selectedUnresolvedList.length === 0}
                        onClick={() => handleOpenCreateManualModal(selectedUnresolvedList)}
                        className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Buat Sesi LIVE Baru ({selectedUnresolvedList.length})
                      </button>

                      {sessions.length > 0 && (
                        <div className="inline-flex items-center gap-1.5">
                          <select
                            value={bulkMergeTargetSessionId}
                            onChange={(e) => setBulkMergeTargetSessionId(e.target.value)}
                            disabled={Boolean(busyAction) || selectedUnresolvedList.length === 0}
                            className="text-[11px] font-semibold rounded-xl border border-[#092B58]/20 bg-white px-2.5 py-1.5 text-[#092B58] disabled:opacity-45 max-w-[200px]"
                          >
                            <option value="">Gabung ke sesi existing…</option>
                            {sessions.map((s) => (
                              <option key={s.id} value={s.id}>
                                {formatDisplayDate(s.broadcastDateIso)} · {s.liveTitle || s.id}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={
                              Boolean(busyAction) ||
                              selectedUnresolvedList.length === 0 ||
                              !bulkMergeTargetSessionId
                            }
                            onClick={() =>
                              void handleBulkAttachToSession(
                                bulkMergeTargetSessionId,
                                selectedUnresolvedList.map((e) => e.id)
                              )
                            }
                            className="rounded-xl bg-[#092B58] hover:bg-[#0D3873] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 disabled:opacity-45 cursor-pointer"
                          >
                            Gabungkan
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={Boolean(busyAction) || selectedUnresolvedList.length === 0}
                        onClick={() =>
                          void handleBulkRetryAi(selectedUnresolvedList.map((e) => e.id))
                        }
                        className="rounded-xl bg-white hover:bg-[#E7F6FA] border border-[#092B58]/25 text-[#092B58] text-[11px] font-bold px-3 py-1.5 inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry AI ({selectedUnresolvedList.length})
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#092B58]/10 max-h-[520px] overflow-y-auto">
                    {unresolvedEvidence.map((ev) => {
                      const isChecked = Boolean(selectedUnresolvedIds[ev.id]);
                      const isQuotaErr = isQuotaErrorMessage(ev.lastError);
                      return (
                        <div
                          key={ev.id}
                          className={`px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                            isChecked ? 'bg-[#B5E1EF]/20' : 'hover:bg-[#FCF7E8]/55'
                          }`}
                        >
                          <div className="flex items-center gap-3 shrink-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setSelectedUnresolvedIds((prev) => ({
                                  ...prev,
                                  [ev.id]: !prev[ev.id],
                                }))
                              }
                              disabled={Boolean(busyAction)}
                              aria-label={`Pilih ${ev.originalFilename}`}
                              className="accent-[#791F30] w-4 h-4 rounded"
                            />
                            <button
                              type="button"
                              onClick={() => handleOpenCreateManualModal([ev])}
                              className="rounded-xl overflow-hidden border border-[#092B58]/15 hover:border-[#791F30] transition-colors shrink-0 cursor-pointer"
                              title="Klik untuk lihat & buat sesi manual"
                            >
                              <ProtectedEvidenceImage
                                url={ev.previewUrl}
                                token={authToken}
                                alt={ev.originalFilename}
                                className="w-14 h-14 object-cover"
                              />
                            </button>
                          </div>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs font-bold text-[#092B58] truncate max-w-[300px]">
                                {ev.originalFilename}
                              </p>
                              {isQuotaErr && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FCC4C4]/75 text-[#791F30] border border-[#791F30]/30">
                                  Kuota AI Habis (429)
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#7A4300] leading-snug">
                              {getCompactUnresolvedReason(ev)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={Boolean(busyAction)}
                              onClick={() => handleOpenCreateManualModal([ev])}
                              className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit Manual
                            </button>
                            {sessions.length > 0 && (
                              <select
                                defaultValue=""
                                disabled={Boolean(busyAction)}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void handleBulkAttachToSession(e.target.value, [ev.id]);
                                    e.target.value = '';
                                  }
                                }}
                                className="text-[11px] font-semibold rounded-lg border border-[#092B58]/20 bg-white px-2 py-1.5 text-[#092B58] max-w-[140px]"
                              >
                                <option value="">Gabung…</option>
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
                              onClick={() => void runEvidenceAction(ev.id, 'retry')}
                              className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white border border-[#092B58]/20 text-[#092B58] hover:border-[#092B58] cursor-pointer"
                            >
                              Retry AI
                            </button>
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
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          );
        })()}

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
                            {!s.broadcastDateIso && s.dateRawEvidence && (
                              <p className="text-[11px] font-semibold text-[#791F30]">
                                Tertulis di gambar: &ldquo;{s.dateRawEvidence}&rdquo; — lengkapi tanggal &amp; tahun siaran.
                              </p>
                            )}
                            {(s.dateSource === 'filename' || s.dateSource === 'exif_metadata') && (
                              <p className="text-[10.5px] text-[#7A4300]">
                                Tanggal ini diambil dari nama file/info foto (bukan dari isi laporan TikTok) — pastikan sesuai tanggal LIVE asli.
                              </p>
                            )}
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
                              onClick={() => {
                                const changed = draftDate !== (s.broadcastDateIso ?? '');
                                void handleConfirmSessions([
                                  {
                                    sessionId: s.id,
                                    ...(changed ? { broadcastDateIso: draftDate || null } : {}),
                                  },
                                ]);
                              }}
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

        {/* Redundant unresolved evidence queue merged into unified panel above */}

        {/* Compact Filtered Session Management Table */}
        <section className="space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h2
                className="text-2xl font-semibold text-[#092B58] tracking-tight"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                Daftar Sesi LIVE ({filteredSessions.length}
                {filteredSessions.length !== sessions.length ? ` / ${sessions.length}` : ''})
              </h2>
              <p className="text-xs text-[#092B58]/68 mt-0.5">
                Klik baris untuk membuka detail sesi, bukti sumber, sensor privasi, atau koreksi data.
              </p>
            </div>

            {/* Search, Date Range, and Status Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#092B58]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau tanggal…"
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-[#092B58]/20 text-xs text-[#092B58] w-44 sm:w-52 focus:outline-none focus:border-[#791F30]"
                />
              </div>
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                aria-label="Dari tanggal"
                className="px-2.5 py-1.5 rounded-xl bg-white border border-[#092B58]/20 text-[11px] text-[#092B58]"
              />
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                aria-label="Sampai tanggal"
                className="px-2.5 py-1.5 rounded-xl bg-white border border-[#092B58]/20 text-[11px] text-[#092B58]"
              />
              <div className="inline-flex items-center gap-1 rounded-xl bg-white border border-[#092B58]/20 px-2.5 py-1.5">
                <Filter className="w-3 h-3 text-[#092B58]/55" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="bg-transparent text-xs font-semibold text-[#092B58] focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Status</option>
                  <option value="needs_review">Menunggu Tinjauan</option>
                  <option value="confirmed">Terkonfirmasi (Resmi)</option>
                  <option value="test">Uji Coba</option>
                </select>
              </div>
              {(searchQuery || filterDateFrom || filterDateTo || filterStatus !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterDateFrom('');
                    setFilterDateTo('');
                    setFilterStatus('all');
                  }}
                  className="text-[11px] font-bold text-[#791F30] hover:underline px-1 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedTableSessionIds.length > 0 && (
            <div className="rounded-2xl bg-[#092B58] text-[#FCF7E8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-sm">
              <span className="font-bold">
                {selectedTableSessionIds.length} sesi dipilih
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={handleBulkConfirmTableSessions}
                  className="rounded-lg bg-[#1F5A1A] hover:bg-[#174613] text-white font-bold px-3 py-1.5 cursor-pointer"
                >
                  Konfirmasi Sesi
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleBulkApproveSafeEvidence()}
                  className="rounded-lg bg-[#B5E1EF] hover:bg-white text-[#092B58] font-bold px-3 py-1.5 cursor-pointer"
                >
                  Setujui Bukti Aman
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleBulkSetCategory('test')}
                  className="rounded-lg bg-white/15 hover:bg-white/25 text-[#FCF7E8] font-bold px-3 py-1.5 cursor-pointer"
                >
                  Tandai Uji Coba
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleBulkSetCategory('official')}
                  className="rounded-lg bg-white/15 hover:bg-white/25 text-[#FCF7E8] font-bold px-3 py-1.5 cursor-pointer"
                >
                  Tandai Resmi
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTableIds({})}
                  className="text-[11px] font-semibold text-[#B5E1EF] hover:text-white px-2 cursor-pointer"
                >
                  Batal Pilih
                </button>
              </div>
            </div>
          )}

          {sessions.length === 0 ? (
            <div className="bg-white/85 rounded-2xl border border-[#092B58]/12 p-10 text-center space-y-2">
              <FileImage className="w-8 h-8 mx-auto text-[#092B58]/30" />
              <p className="text-sm font-bold text-[#092B58]">Belum ada sesi LIVE dari unggahan</p>
              <p className="text-xs text-[#092B58]/65 max-w-md mx-auto">
                Seret atau pilih screenshot TikTok LIVE di atas untuk mengekstrak dan mengelompokkan data secara otomatis.
              </p>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="bg-white/85 rounded-2xl border border-[#092B58]/12 p-8 text-center text-xs text-[#092B58]/70">
              Tidak ada sesi yang cocok dengan filter pencarian.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#092B58]/14 shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#092B58]/12 bg-[#FCF7E8]/70 text-[10.5px] uppercase tracking-wider text-[#092B58]/65">
                    <th className="py-3 pl-4 pr-2 w-9">
                      <input
                        type="checkbox"
                        checked={
                          filteredSessions.length > 0 &&
                          filteredSessions.every((s) => Boolean(selectedTableIds[s.id]))
                        }
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSelectedTableIds((prev) => {
                            const next = { ...prev };
                            for (const s of filteredSessions) {
                              if (checked) next[s.id] = true;
                              else delete next[s.id];
                            }
                            return next;
                          });
                        }}
                        aria-label="Pilih semua sesi yang tampil"
                        className="accent-[#791F30] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3">Tanggal</th>
                    <th className="py-3 px-2">Mulai</th>
                    <th className="py-3 px-2">Durasi</th>
                    <th className="py-3 px-2.5 text-right">Tayangan</th>
                    <th className="py-3 px-2.5 text-right">Komentar</th>
                    <th className="py-3 px-2.5 text-right">Terjual</th>
                    <th className="py-3 px-3">Status Validasi</th>
                    <th className="py-3 px-3">Visibilitas Bukti</th>
                    <th className="py-3 pr-4 pl-2 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#092B58]/8">
                  {filteredSessions.map((s) => {
                    const sessionEvs = evidence.filter((e) => s.evidenceIds.includes(e.id));
                    const publicCount = sessionEvs.filter((e) => e.visibility === 'public_safe').length;
                    const needsRedactionCount = sessionEvs.filter(
                      (e) => e.hasPrivateInfo && !e.hasRedactedCopy
                    ).length;
                    const isChecked = Boolean(selectedTableIds[s.id]);
                    return (
                      <tr
                        key={s.id}
                        onClick={() => {
                          setSelectedSessionId(s.id);
                          setEditMode(false);
                        }}
                        className={`hover:bg-[#E7F6FA]/40 transition-colors cursor-pointer ${
                          s.sessionCategory === 'test' ? 'bg-[#F6F2E9]/60' : ''
                        }`}
                      >
                        <td
                          className="py-3 pl-4 pr-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              setSelectedTableIds((prev) => ({ ...prev, [s.id]: e.target.checked }))
                            }
                            aria-label={`Pilih sesi ${s.liveTitle || s.id}`}
                            className="accent-[#791F30] cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-bold text-[#092B58] flex items-center gap-1.5">
                            <span>{formatDisplayDate(s.broadcastDateIso)}</span>
                            {s.isOfficialUtsSession && (
                              <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#791F30] text-[#FCF7E8]">
                                <Flag className="w-2.5 h-2.5" /> UTS
                              </span>
                            )}
                            {s.sessionCategory === 'test' && (
                              <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#092B58]/10 text-[#092B58]">
                                <FlaskConical className="w-2.5 h-2.5" /> Uji Coba
                              </span>
                            )}
                          </div>
                          {s.liveTitle && (
                            <p className="text-[10.5px] text-[#092B58]/62 truncate max-w-[190px]">
                              {s.liveTitle}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap tabular-nums text-[#092B58]/80">
                          {s.startTimeLocal || '—'}
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap tabular-nums text-[#092B58]/80">
                          {s.durationMinutes !== null ? `${s.durationMinutes} mnt` : '—'}
                        </td>
                        <td className="py-3 px-2.5 text-right font-semibold tabular-nums">
                          {formatLiveMetricValue('views', s.metrics.views.value, s.metrics.views.precision)}
                        </td>
                        <td className="py-3 px-2.5 text-right font-semibold tabular-nums">
                          {formatLiveMetricValue('comments', s.metrics.comments.value, s.metrics.comments.precision)}
                        </td>
                        <td className="py-3 px-2.5 text-right font-semibold tabular-nums">
                          {formatLiveMetricValue('unitsSold', s.metrics.unitsSold.value, s.metrics.unitsSold.precision)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center text-[10.5px] font-bold px-2 py-0.5 rounded border ${qualityToneClasses(
                              s.dataQualityStatus
                            )}`}
                          >
                            {getQualityStatusLabel(s.dataQualityStatus)}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {sessionEvs.length === 0 ? (
                            <span className="text-[11px] text-[#092B58]/45">—</span>
                          ) : needsRedactionCount > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded border bg-[#FCC4C4]/45 text-[#791F30] border-[#791F30]/25">
                              <ShieldAlert className="w-3 h-3" /> Perlu sensor ({needsRedactionCount})
                            </span>
                          ) : publicCount === sessionEvs.length ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded border bg-[#E2F4DF] text-[#1F5A1A] border-[#1F5A1A]/20">
                              <Eye className="w-3 h-3" /> Publik ({publicCount})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded border bg-[#FCF7E8] text-[#092B58]/80 border-[#092B58]/18">
                              <EyeOff className="w-3 h-3" /> {publicCount}/{sessionEvs.length} publik
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 pl-2 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#791F30]">
                            Buka <ChevronRight className="w-3.5 h-3.5" />
                          </span>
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

      {/* Compact Centered Session Detail Modal */}
      {selectedSession && (() => {
        const clampedIdx = Math.min(activeEvidenceIndex, Math.max(0, selectedSessionEvidence.length - 1));
        const activeEv = selectedSessionEvidence[clampedIdx] || null;
        const availableMetricKeys = LIVE_METRIC_KEYS.filter(
          (k) => typeof selectedSession.metrics?.[k]?.value === 'number'
        );
        const missingMetricKeys = LIVE_METRIC_KEYS.filter(
          (k) => typeof selectedSession.metrics?.[k]?.value !== 'number'
        );
        const provenanceEntries = Object.entries(selectedSession.metricProvenance || {}).filter(
          ([, list]) => Array.isArray(list) && list.length > 1
        ) as Array<[LiveMetricKey, NonNullable<LiveSessionRecord['metricProvenance']>[LiveMetricKey]]>;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#092B58]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
            onClick={() => setSelectedSessionId(null)}
          >
            <div
              className="w-full max-w-5xl max-h-[90vh] bg-[#FCF7E8] rounded-3xl shadow-2xl border border-[#092B58]/18 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-white px-5 py-3.5 border-b border-[#092B58]/12 flex items-start justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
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
                    {selectedSession.sessionCategory === 'test' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-[#092B58]/10 text-[#092B58] border-[#092B58]/20">
                        Uji Coba (Di luar total resmi)
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-lg sm:text-xl font-semibold text-[#092B58] truncate"
                    style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
                  >
                    {selectedSession.liveTitle || 'Sesi TikTok LIVE'}
                  </h3>
                  <p className="text-[11.5px] text-[#092B58]/70 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                    <span>{formatDisplayDate(selectedSession.broadcastDateIso)}</span>
                    {selectedSession.startTimeLocal ? <span>· {selectedSession.startTimeLocal}</span> : null}
                    {selectedSession.endTimeLocal ? <span>–{selectedSession.endTimeLocal}</span> : null}
                    {selectedSession.durationMinutes !== null ? <span>· {selectedSession.durationMinutes} mnt</span> : null}
                    {selectedSession.accountHandle ? <span>· {selectedSession.accountHandle}</span> : null}
                    {selectedSession.dateSource ? (
                      <span>· {getDateSourceLabel(selectedSession.dateSource, selectedSession.dateConfidence)}</span>
                    ) : null}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSessionId(null)}
                  className="p-2 rounded-xl hover:bg-[#092B58]/8 cursor-pointer shrink-0"
                  aria-label="Tutup detail sesi"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body: Desktop 2-column grid */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Left Column: Evidence Preview & Thumbnails & Privacy Actions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/70">
                      Bukti Screenshot ({selectedSessionEvidence.length})
                    </h4>
                    {activeEv && (
                      <span className="text-[10.5px] font-semibold text-[#092B58]/65">
                        {getEvidenceTypeLabel(activeEv.evidenceType)}
                      </span>
                    )}
                  </div>

                  {!activeEv ? (
                    <div className="h-56 rounded-2xl bg-white border border-dashed border-[#092B58]/20 flex flex-col items-center justify-center text-xs text-[#092B58]/50 gap-2">
                      <FileImage className="w-6 h-6" />
                      <span>Belum ada screenshot terlampir</span>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-[#092B58]/14 p-3 space-y-3">
                      <div className="rounded-xl bg-[#FCF7E8] border border-[#092B58]/10 flex items-center justify-center overflow-hidden max-h-[340px]">
                        <ProtectedEvidenceImage
                          url={activeEv.previewUrl}
                          token={authToken}
                          alt={activeEv.originalFilename}
                          className="max-h-[340px] w-full object-contain"
                        />
                      </div>

                      {selectedSessionEvidence.length > 1 && (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {selectedSessionEvidence.map((ev, idx) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => {
                                setActiveEvidenceIndex(idx);
                                setConfirmDeleteEvidenceId(null);
                              }}
                              className={`shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                                idx === clampedIdx
                                  ? 'border-[#791F30] ring-2 ring-[#791F30]/20'
                                  : 'border-[#092B58]/15 opacity-75 hover:opacity-100'
                              }`}
                              title={ev.originalFilename}
                            >
                              <ProtectedEvidenceImage
                                url={ev.previewUrl}
                                token={authToken}
                                alt={ev.originalFilename}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="text-[11px] text-[#092B58]/68 space-y-0.5">
                        <p className="font-bold text-[#092B58] truncate">{activeEv.originalFilename}</p>
                        <p>
                          {activeEv.widthPx}×{activeEv.heightPx}px · {formatBytes(activeEv.sizeBytes)}
                          {Array.isArray(activeEv.sessionIds) && activeEv.sessionIds.length > 1
                            ? ` · Dipakai di ${activeEv.sessionIds.length} sesi`
                            : ''}
                        </p>
                      </div>

                      {activeEv.hasPrivateInfo && !activeEv.hasRedactedCopy && (
                        <div className="text-[11px] font-semibold text-[#791F30] bg-[#FCC4C4]/45 border border-[#791F30]/25 rounded-lg px-2.5 py-2 flex items-start gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            Mengandung data pribadi. Buat salinan aman terlebih dahulu sebelum dipublikasikan ke portfolio.
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => setRedactTarget(activeEv)}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#092B58] hover:bg-[#0B356D] text-[#FCF7E8] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {activeEv.hasRedactedCopy ? 'Edit Salinan Aman' : 'Sensor / Salinan Aman'}
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() =>
                            void runEvidenceAction(activeEv.id, 'toggle-visibility', {
                              visibility: activeEv.visibility === 'public_safe' ? 'private' : 'public_safe',
                            })
                          }
                          className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                            activeEv.visibility === 'public_safe'
                              ? 'bg-[#E2F4DF] text-[#1F5A1A] border-[#1F5A1A]/25'
                              : 'bg-[#FCF7E8] text-[#092B58] border-[#092B58]/20'
                          }`}
                        >
                          {activeEv.visibility === 'public_safe' ? (
                            <>
                              <Eye className="w-3 h-3" /> Jadikan Privat
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Setujui Publik
                            </>
                          )}
                        </button>

                        <input
                          ref={(el) => {
                            redactInputRefs.current[activeEv.id] = el;
                          }}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void handleAttachRedactedCopy(activeEv.id, f);
                              e.target.value = '';
                            }
                          }}
                        />
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => redactInputRefs.current[activeEv.id]?.click()}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] cursor-pointer"
                        >
                          Unggah File Sensor
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void runEvidenceAction(activeEv.id, 'retry')}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Ekstrak Ulang
                        </button>

                        {selectedSession.evidenceIds.length > 1 && (
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void runEvidenceAction(activeEv.id, 'split-new')}
                            className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Scissors className="w-3 h-3" /> Pisahkan
                          </button>
                        )}

                        {confirmDeleteEvidenceId === activeEv.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={Boolean(busyAction)}
                              onClick={() => {
                                setConfirmDeleteEvidenceId(null);
                                void runEvidenceAction(activeEv.id, 'delete');
                              }}
                              className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#791F30] text-[#FCF7E8] cursor-pointer"
                            >
                              Yakin Hapus?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEvidenceId(null)}
                              className="text-[11px] font-bold px-2 py-1.5 rounded-lg border border-[#092B58]/20 bg-white text-[#092B58] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => setConfirmDeleteEvidenceId(activeEv.id)}
                            className="p-1.5 rounded-lg text-[#791F30] hover:bg-[#FCC4C4]/40 cursor-pointer ml-auto"
                            title="Hapus bukti"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Session Identity, Available Metrics, Provenance & Collapsed Missing Metrics */}
                <div className="space-y-4">
                  {selectedSession.validationIssues.length > 0 && (
                    <div className="rounded-2xl border border-[#791F30]/30 bg-[#FCC4C4]/30 p-3.5 space-y-1">
                      <p className="text-[11.5px] font-bold text-[#791F30] flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Catatan Validasi
                      </p>
                      <ul className="list-disc pl-4 text-[11px] text-[#092B58]/85 space-y-0.5">
                        {selectedSession.validationIssues.map((iss, i) => (
                          <li key={i}>{iss.message}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {editMode && editDraft ? (
                    <div className="bg-white rounded-2xl border border-[#092B58]/15 p-4 space-y-3.5">
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <label className="space-y-1 col-span-2">
                          <span className="font-bold text-[#092B58]/75">Judul LIVE</span>
                          <input
                            value={editDraft.liveTitle}
                            onChange={(e) => setEditDraft({ ...editDraft, liveTitle: e.target.value })}
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/75">Tanggal</span>
                          <input
                            type="date"
                            value={editDraft.broadcastDateIso}
                            onChange={(e) => setEditDraft({ ...editDraft, broadcastDateIso: e.target.value })}
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/75">Akun</span>
                          <input
                            value={editDraft.accountHandle}
                            onChange={(e) => setEditDraft({ ...editDraft, accountHandle: e.target.value })}
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/75">Mulai (HH:mm)</span>
                          <input
                            value={editDraft.startTimeLocal}
                            onChange={(e) => setEditDraft({ ...editDraft, startTimeLocal: e.target.value })}
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/75">Durasi (mnt)</span>
                          <input
                            type="number"
                            value={editDraft.durationMinutes}
                            onChange={(e) => setEditDraft({ ...editDraft, durationMinutes: e.target.value })}
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                      </div>

                      <div className="border-t border-[#092B58]/10 pt-3">
                        <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/65 mb-2">
                          Metrik (kosongkan jika tidak tersedia; 0 tetap valid)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                          {LIVE_METRIC_KEYS.map((key) => (
                            <label key={key} className="space-y-0.5">
                              <span className="text-[11px] font-semibold text-[#092B58]/80">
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
                                className="w-full rounded-lg border border-[#092B58]/20 px-2 py-1 tabular-nums"
                              />
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void saveSessionCorrection(false)}
                          className="rounded-xl bg-[#092B58] text-[#FCF7E8] text-xs font-bold px-3.5 py-2 cursor-pointer"
                        >
                          Simpan Koreksi
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void saveSessionCorrection(true)}
                          className="rounded-xl bg-[#1F5A1A] text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
                        >
                          Simpan &amp; Konfirmasi
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditMode(false)}
                          className="rounded-xl bg-white border border-[#092B58]/20 text-[#092B58] text-xs font-bold px-3.5 py-2 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/70">
                        Metrik Tersedia ({availableMetricKeys.length})
                      </h4>
                      {availableMetricKeys.length === 0 ? (
                        <div className="rounded-xl bg-white border border-dashed border-[#092B58]/20 p-4 text-xs text-[#092B58]/60">
                          Belum ada metrik angka yang berhasil dibaca dari bukti sesi ini.
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {availableMetricKeys.map((key) => {
                            const def = LIVE_METRIC_DEFINITIONS[key];
                            const m = selectedSession.metrics[key];
                            return (
                              <div
                                key={key}
                                title={def.definition}
                                className={`rounded-xl border px-3 py-2.5 ${
                                  m.conflict
                                    ? 'bg-[#FCC4C4]/40 border-[#791F30]/35'
                                    : 'bg-white border-[#092B58]/14'
                                }`}
                              >
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#092B58]/60">
                                  {def.shortLabel}
                                </div>
                                <div className="text-base font-bold text-[#092B58] mt-0.5 tabular-nums">
                                  {formatLiveMetricValue(key, m.value, m.precision)}
                                </div>
                                {m.rawText && (
                                  <div className="text-[10px] text-[#092B58]/55 truncate">
                                    Asli: &ldquo;{m.rawText}&rdquo;
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Metric Provenance Summary (only when multiple sources reported values) */}
                      {provenanceEntries.length > 0 && (
                        <div className="rounded-xl bg-[#E7F6FA]/55 border border-[#092B58]/12 p-3 space-y-1.5">
                          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#092B58]/70">
                            Riwayat Sumber Metrik
                          </p>
                          <ul className="space-y-1 text-[11px] text-[#092B58]/80">
                            {provenanceEntries.map(([key, list]) => (
                              <li key={key}>
                                <strong>{LIVE_METRIC_DEFINITIONS[key].shortLabel}:</strong>{' '}
                                {(list || [])
                                  .map(
                                    (entry) =>
                                      `${formatLiveMetricValue(key, entry.value, entry.precision)} (${getEvidenceTypeLabel(entry.evidenceType)}${entry.selected ? ' ✓' : ''})`
                                  )
                                  .join(' · ')}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Collapsed Missing Metrics */}
                      {missingMetricKeys.length > 0 && (
                        <details className="rounded-xl bg-white/75 border border-[#092B58]/12">
                          <summary className="px-3 py-2 text-[11px] font-bold text-[#092B58]/70 cursor-pointer flex items-center justify-between list-none">
                            <span>Metrik lainnya ({missingMetricKeys.length} belum tersedia)</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </summary>
                          <div className="px-3 pb-3 pt-1 flex flex-wrap gap-1.5">
                            {missingMetricKeys.map((k) => (
                              <span
                                key={k}
                                className="text-[10.5px] px-2 py-0.5 rounded bg-[#FCF7E8] border border-dashed border-[#092B58]/18 text-[#092B58]/55"
                              >
                                {LIVE_METRIC_DEFINITIONS[k].shortLabel}: —
                              </span>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  )}

                  {/* Merge Session Control */}
                  {sessions.length > 1 && (
                    <div className="bg-white rounded-2xl border border-[#092B58]/12 p-3 flex flex-wrap items-center gap-2">
                      <GitMerge className="w-3.5 h-3.5 text-[#092B58]/65 shrink-0" />
                      <select
                        value={mergeTargetId}
                        onChange={(e) => {
                          setMergeTargetId(e.target.value);
                          setConfirmMergeOpen(false);
                        }}
                        className="flex-1 min-w-[160px] text-xs font-semibold rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                      >
                        <option value="">Gabungkan Sesi ke…</option>
                        {sessions
                          .filter((s) => s.id !== selectedSession.id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {formatDisplayDate(s.broadcastDateIso)} · {s.liveTitle || s.id}
                            </option>
                          ))}
                      </select>
                      {!confirmMergeOpen ? (
                        <button
                          type="button"
                          disabled={!mergeTargetId || Boolean(busyAction)}
                          onClick={() => setConfirmMergeOpen(true)}
                          className="rounded-lg bg-[#092B58] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 disabled:opacity-40 cursor-pointer"
                        >
                          Gabungkan Sesi
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => {
                              setConfirmMergeOpen(false);
                              void handleMergeSession();
                            }}
                            className="rounded-lg bg-[#791F30] text-[#FCF7E8] text-[11px] font-bold px-3 py-1.5 cursor-pointer"
                          >
                            Yakin Gabung?
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmMergeOpen(false)}
                            className="rounded-lg bg-white border border-[#092B58]/20 text-[#092B58] text-[11px] font-bold px-2.5 py-1.5 cursor-pointer"
                          >
                            Batal
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="bg-white px-5 py-3 border-t border-[#092B58]/12 flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenEditManualModal(selectedSession)}
                  className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] text-xs font-bold px-3.5 py-2 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Data Manual
                </button>

                <button
                  type="button"
                  onClick={() => (editMode ? setEditMode(false) : openEditForSession(selectedSession))}
                  className="rounded-xl bg-[#092B58] text-[#FCF7E8] text-xs font-bold px-3.5 py-2 cursor-pointer"
                >
                  {editMode ? 'Tutup Edit' : 'Koreksi Cepat'}
                </button>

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
                  {selectedSession.isOfficialUtsSession ? 'UTS Aktif' : 'Tandai UTS'}
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleToggleSessionCategory(selectedSession)}
                  className={`rounded-xl text-xs font-bold px-3.5 py-2 border inline-flex items-center gap-1.5 cursor-pointer ${
                    selectedSession.sessionCategory === 'test'
                      ? 'bg-[#092B58] text-[#FCF7E8] border-[#092B58]'
                      : 'bg-white text-[#092B58] border-[#092B58]/25 hover:bg-[#E7F6FA]/50'
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  {selectedSession.sessionCategory === 'test' ? 'Jadikan Resmi' : 'Tandai Uji Coba'}
                </button>

                {activeEv && activeEv.visibility !== 'public_safe' && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => {
                      if (activeEv.hasPrivateInfo && !activeEv.hasRedactedCopy) {
                        setRedactTarget(activeEv);
                      } else {
                        void runEvidenceAction(activeEv.id, 'toggle-visibility', {
                          visibility: 'public_safe',
                        });
                      }
                    }}
                    className="rounded-xl bg-[#1F5A1A] hover:bg-[#174613] text-white text-xs font-bold px-3.5 py-2 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Setujui Bukti
                  </button>
                )}

                {confirmDeleteSessionId === selectedSession.id ? (
                  <div className="inline-flex items-center gap-1.5 ml-auto">
                    <span className="text-[11px] font-bold text-[#791F30]">Hapus sesi ini?</span>
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => {
                        setConfirmDeleteSessionId(null);
                        void handleDeleteSession(selectedSession.id);
                      }}
                      className="rounded-xl bg-[#791F30] text-[#FCF7E8] text-xs font-bold px-3 py-2 cursor-pointer"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSessionId(null)}
                      className="rounded-xl bg-white border border-[#092B58]/20 text-[#092B58] text-xs font-bold px-3 py-2 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => setConfirmDeleteSessionId(selectedSession.id)}
                    className="rounded-xl bg-white border border-[#791F30]/30 text-[#791F30] hover:bg-[#FCC4C4]/35 text-xs font-bold px-3.5 py-2 inline-flex items-center gap-1.5 ml-auto cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Sesi
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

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
      {/* Zero-dependency Canvas Crop & Redaction Modal */}
      {redactTarget && (
        <EvidenceRedactorModal
          open={Boolean(redactTarget)}
          evidenceId={redactTarget.id}
          filename={redactTarget.originalFilename}
          previewUrl={redactTarget.previewUrl}
          token={authToken}
          onClose={() => setRedactTarget(null)}
          onSaved={() => {
            invalidateLiveChronicleCache();
            setBannerNotice('Salinan aman publik tersimpan dan disetujui untuk ditampilkan di portfolio.');
            void loadStudioState(authToken);
          }}
        />
      )}
      {/* Import from Vercel Blob Inbox Modal */}
      <BlobInboxModal
        open={blobModalOpen}
        token={authToken}
        items={blobItems}
        setItems={setBlobItems}
        nextCursor={blobNextCursor}
        setNextCursor={setBlobNextCursor}
        hasMore={blobHasMore}
        setHasMore={setBlobHasMore}
        selectedMap={blobSelectedMap}
        setSelectedMap={setBlobSelectedMap}
        queueState={blobQueueState}
        setQueueState={setBlobQueueState}
        hintBroadcastPhoto={treatAsBroadcastPhoto}
        setHintBroadcastPhoto={setTreatAsBroadcastPhoto}
        onClose={() => setBlobModalOpen(false)}
        onImportBatchComplete={handleBlobImportBatchComplete}
        onUnauthorized={handleBlobUnauthorized}
      />
      {/* Hybrid Manual Session Create/Edit Modal */}
      {manualModalState && (
        <ManualSessionModal
          open={Boolean(manualModalState)}
          mode={manualModalState.mode}
          token={authToken}
          evidenceItems={manualModalState.evidenceItems}
          session={manualModalState.mode === 'edit' ? manualModalState.session : null}
          onClose={() => setManualModalState(null)}
          onSaved={handleManualModalSaved}
          onUnauthorized={handleBlobUnauthorized}
        />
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
