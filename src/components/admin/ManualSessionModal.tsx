import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  Loader2,
  Save,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  LiveMetricKey,
  LiveSessionCategory,
  LiveSessionRecord,
} from '../../lib/liveChronicleTypes';

export interface ManualModalEvidenceItem {
  id: string;
  originalFilename: string;
  previewUrl: string;
  lastError?: string | null;
}

export interface ManualSessionModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  token: string;
  evidenceItems: ManualModalEvidenceItem[];
  session?: LiveSessionRecord | null;
  onClose: () => void;
  onSaved: (message: string, savedSession: LiveSessionRecord) => Promise<void>;
  onUnauthorized: (message: string) => void;
}

interface MetricFieldConfig {
  key: LiveMetricKey;
  label: string;
  placeholder: string;
  hint?: string;
}

const PRIMARY_METRICS: MetricFieldConfig[] = [
  { key: 'views', label: 'Views', placeholder: 'null (kosong)' },
  { key: 'uniqueViewers', label: 'Unique viewers', placeholder: 'null (kosong)' },
  { key: 'comments', label: 'Comments', placeholder: 'null (kosong)' },
  { key: 'likes', label: 'Likes', placeholder: 'null (kosong)' },
  { key: 'newFollowers', label: 'New followers', placeholder: 'null (kosong)' },
  { key: 'diamonds', label: 'Diamonds', placeholder: 'null (kosong)' },
  {
    key: 'avgWatchSeconds',
    label: 'Average watch duration (detik)',
    placeholder: 'cth. 45',
    hint: 'Dalam detik',
  },
  { key: 'peakConcurrentViewers', label: 'Peak concurrent viewers', placeholder: 'null (kosong)' },
  { key: 'unitsSold', label: 'Produk terjual', placeholder: 'null (kosong)' },
  { key: 'gmvIdr', label: 'GMV (Rp)', placeholder: 'null (kosong)', hint: 'Angka penuh tanpa titik' },
];

const EXTRA_METRICS: MetricFieldConfig[] = [
  { key: 'shares', label: 'Shares', placeholder: 'null (kosong)' },
  { key: 'liveImpressions', label: 'LIVE impressions', placeholder: 'null (kosong)' },
  { key: 'liveGifts', label: 'LIVE gifts', placeholder: 'null (kosong)' },
  { key: 'productImpressions', label: 'Product impressions', placeholder: 'null (kosong)' },
  { key: 'productClicks', label: 'Product clicks', placeholder: 'null (kosong)' },
  { key: 'orders', label: 'Orders', placeholder: 'null (kosong)' },
];

const ALL_MANUAL_METRIC_KEYS: LiveMetricKey[] = [
  ...PRIMARY_METRICS.map((m) => m.key),
  ...EXTRA_METRICS.map((m) => m.key),
];

function numToInput(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

/**
 * Strictly maps empty/whitespace strings to `null`, while preserving explicit `"0"` as `0`.
 */
function parseOptionalNonNegativeNumber(raw: string): { ok: true; value: number | null } | { ok: false } {
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: true, value: null };
  const cleaned = trimmed.replace(/[,\s]/g, '');
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return { ok: false };
  return { ok: true, value: n };
}

const AuthenticatedPreviewThumb: React.FC<{
  url: string;
  token: string;
  alt: string;
  active?: boolean;
  isThumbnail?: boolean;
  onClick: () => void;
  onUnauthorized: (msg: string) => void;
}> = ({ url, token, alt, active, isThumbnail, onClick, onUnauthorized }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    if (!token || !url) return;
    let activeFlag = true;
    let objectUrl: string | null = null;
    setFailed(false);

    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized('Sesi admin berakhir saat memuat screenshot. Silakan masuk kembali.');
          throw new Error('Unauthorized');
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!activeFlag) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (activeFlag) setFailed(true);
      });

    return () => {
      activeFlag = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, token, onUnauthorized]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 bg-[#E7F6FA] transition-all cursor-pointer group ${
        active
          ? 'border-[#791F30] ring-2 ring-[#791F30]/25'
          : 'border-[#092B58]/15 hover:border-[#092B58]/45'
      }`}
      title={alt}
    >
      {blobUrl ? (
        <img
          src={blobUrl}
          alt={alt}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      ) : failed ? (
        <div className="w-full h-full flex items-center justify-center">
          <FileImage className="w-5 h-5 text-[#092B58]/40" />
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-[#092B58]/45" />
        </div>
      )}
      <span className="absolute inset-0 bg-[#092B58]/0 group-hover:bg-[#092B58]/25 flex items-center justify-center transition-colors">
        <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100" />
      </span>
      {isThumbnail && (
        <span className="absolute bottom-1 left-1 right-1 text-[9px] font-bold bg-[#092B58]/85 text-[#FCF7E8] rounded px-1 py-0.5 leading-none truncate">
          Cover
        </span>
      )}
    </button>
  );
};

export const ManualSessionModal: React.FC<ManualSessionModalProps> = ({
  open,
  mode,
  token,
  evidenceItems,
  session,
  onClose,
  onSaved,
  onUnauthorized,
}) => {
  const [liveTitle, setLiveTitle] = useState('');
  const [broadcastDateIso, setBroadcastDateIso] = useState('');
  const [startTimeLocal, setStartTimeLocal] = useState('');
  const [endTimeLocal, setEndTimeLocal] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [accountHandle, setAccountHandle] = useState('');
  const [summaryNote, setSummaryNote] = useState('');
  const [sessionCategory, setSessionCategory] = useState<LiveSessionCategory>('official');
  const [thumbnailEvidenceId, setThumbnailEvidenceId] = useState<string>('');
  const [metricInputs, setMetricInputs] = useState<Record<string, string>>({});
  const [showExtraMetrics, setShowExtraMetrics] = useState(false);
  const [confirmValidated, setConfirmValidated] = useState(true);

  const [focusedEvidenceId, setFocusedEvidenceId] = useState<string | null>(null);
  const [focusedBlobUrl, setFocusedBlobUrl] = useState<string | null>(null);
  const [focusedLoading, setFocusedLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (mode === 'edit' && session) {
      setLiveTitle(session.liveTitle || '');
      // Never fill upload date — use broadcastDateIso strictly
      setBroadcastDateIso(session.broadcastDateIso || '');
      setStartTimeLocal(session.startTimeLocal || '');
      setEndTimeLocal(session.endTimeLocal || '');
      setDurationMinutes(numToInput(session.durationMinutes));
      setAccountHandle(session.accountHandle || '');
      setSummaryNote(session.summaryNote || '');
      setSessionCategory(session.sessionCategory === 'test' ? 'test' : 'official');
      setThumbnailEvidenceId(session.thumbnailEvidenceId || evidenceItems[0]?.id || '');
      const nextMetrics: Record<string, string> = {};
      for (const key of ALL_MANUAL_METRIC_KEYS) {
        nextMetrics[key] = numToInput(session.metrics?.[key]?.value);
      }
      setMetricInputs(nextMetrics);
      setConfirmValidated(session.dataQualityStatus === 'manually_confirmed' || Boolean(session.broadcastDateIso));
      const hasAnyExtra = EXTRA_METRICS.some((m) => session.metrics?.[m.key]?.value !== null && session.metrics?.[m.key]?.value !== undefined);
      setShowExtraMetrics(hasAnyExtra);
    } else {
      // Create mode: keep EVERY unknown field strictly empty (maps to null, never 0, never upload date)
      setLiveTitle('');
      setBroadcastDateIso('');
      setStartTimeLocal('');
      setEndTimeLocal('');
      setDurationMinutes('');
      setAccountHandle('');
      setSummaryNote('');
      setSessionCategory('official');
      setThumbnailEvidenceId(evidenceItems[0]?.id || '');
      const emptyMetrics: Record<string, string> = {};
      for (const key of ALL_MANUAL_METRIC_KEYS) emptyMetrics[key] = '';
      setMetricInputs(emptyMetrics);
      setShowExtraMetrics(false);
      setConfirmValidated(true);
    }
    setFocusedEvidenceId(evidenceItems[0]?.id || null);
  }, [open, mode, session, evidenceItems]);

  const focusedItem = useMemo(
    () => evidenceItems.find((e) => e.id === focusedEvidenceId) || evidenceItems[0] || null,
    [evidenceItems, focusedEvidenceId]
  );

  useEffect(() => {
    if (!open || !focusedItem || !token) {
      setFocusedBlobUrl(null);
      return;
    }
    let activeFlag = true;
    let objectUrl: string | null = null;
    setFocusedLoading(true);
    fetch(focusedItem.previewUrl, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!activeFlag) return;
        objectUrl = URL.createObjectURL(blob);
        setFocusedBlobUrl(objectUrl);
      })
      .catch(() => {
        if (activeFlag) setFocusedBlobUrl(null);
      })
      .finally(() => {
        if (activeFlag) setFocusedLoading(false);
      });
    return () => {
      activeFlag = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, focusedItem, token]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanDate = broadcastDateIso.trim();
    if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      setErrorMsg('Format Tanggal LIVE harus YYYY-MM-DD.');
      return;
    }
    if (confirmValidated && !cleanDate) {
      setErrorMsg(
        'Tanggal LIVE wajib diisi untuk memverifikasi & menyinkronkan ke Live Chronicle (Slide 20). Atau matikan centang verifikasi untuk menyimpan sementara.'
      );
      return;
    }

    const cleanStart = startTimeLocal.trim();
    const cleanEnd = endTimeLocal.trim();
    if (cleanStart && !/^([01]\d|2[0-3]):[0-5]\d$/.test(cleanStart)) {
      setErrorMsg('Format jam mulai harus HH:mm.');
      return;
    }
    if (cleanEnd && !/^([01]\d|2[0-3]):[0-5]\d$/.test(cleanEnd)) {
      setErrorMsg('Format jam selesai harus HH:mm.');
      return;
    }

    const parsedDuration = parseOptionalNonNegativeNumber(durationMinutes);
    if (!parsedDuration.ok || (parsedDuration.value !== null && parsedDuration.value > 1440)) {
      setErrorMsg('Durasi harus berupa angka 0–1440 menit atau kosongkan.');
      return;
    }

    const metricsPayload: Partial<Record<LiveMetricKey, number | null>> = {};
    for (const def of [...PRIMARY_METRICS, ...EXTRA_METRICS]) {
      const parsed = parseOptionalNonNegativeNumber(metricInputs[def.key] || '');
      if (!parsed.ok) {
        setErrorMsg(`Nilai "${def.label}" tidak valid. Gunakan angka >= 0 atau kosongkan agar tersimpan sebagai null.`);
        return;
      }
      metricsPayload[def.key] = parsed.value;
    }

    const payload: Record<string, any> = {
      liveTitle: liveTitle.trim() || null,
      broadcastDateIso: cleanDate || null,
      startTimeLocal: cleanStart || null,
      endTimeLocal: cleanEnd || null,
      durationMinutes: parsedDuration.value,
      accountHandle: accountHandle.trim() || null,
      summaryNote: summaryNote.trim() || null,
      sessionCategory,
      thumbnailEvidenceId: thumbnailEvidenceId || null,
      metrics: metricsPayload,
      confirmValidated,
    };

    const url =
      mode === 'create'
        ? '/api/live/sessions/create-from-evidence'
        : `/api/live/sessions/${encodeURIComponent(session?.id || '')}`;
    const method = mode === 'create' ? 'POST' : 'PATCH';
    if (mode === 'create') {
      payload.evidenceIds = evidenceItems.map((item) => item.id);
    }

    setSaving(true);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onUnauthorized('Sesi admin berakhir. Silakan login ulang untuk menyimpan sesi.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.session) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      const successMsg =
        mode === 'create'
          ? confirmValidated
            ? `Sesi LIVE baru dibuat dari ${evidenceItems.length} screenshot & disinkronkan ke Live Chronicle.`
            : `Sesi LIVE baru dibuat dari ${evidenceItems.length} screenshot (belum diverifikasi).`
          : confirmValidated
          ? 'Data manual sesi diperbarui & disinkronkan ke Live Chronicle.'
          : 'Data manual sesi diperbarui.';
      await onSaved(successMsg, data.session as LiveSessionRecord);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menyimpan sesi LIVE.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#092B58]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Buat Sesi LIVE Baru secara Manual' : 'Edit Data Manual Sesi LIVE'}
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-3xl bg-[#FCF7E8] border border-[#092B58]/20 shadow-[0_32px_90px_-24px_rgba(9,43,88,0.5)] overflow-hidden">
        {/* Header */}
        <div className="bg-[#092B58] text-[#FCF7E8] px-5 sm:px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#B5E1EF]">
              {mode === 'create'
                ? `Hybrid Manual · ${evidenceItems.length} Screenshot Terpilih`
                : `Edit Data Manual · ${session?.id || ''}`}
            </p>
            <h2
              className="text-xl font-semibold mt-0.5 leading-tight"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              {mode === 'create' ? 'Buat Sesi LIVE Baru' : 'Edit Data Manual Sesi LIVE'}
            </h2>
            <p className="text-[11.5px] text-[#B5E1EF]/85 mt-0.5">
              Kosongkan field yang tidak diketahui — disimpan sebagai <code className="font-mono font-bold text-[#FCF7E8]">null</code>, bukan 0. Tanggal LIVE tidak pernah diisi dari tanggal upload.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#B5E1EF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col lg:flex-row min-h-0">
          {/* Left: Screenshot Reference Inspector */}
          {evidenceItems.length > 0 && (
            <div className="lg:w-[38%] border-b lg:border-b-0 lg:border-r border-[#092B58]/12 bg-white/75 p-4 flex flex-col gap-3 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#092B58]">
                  Bukti Screenshot ({evidenceItems.length})
                </span>
                {focusedItem && evidenceItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setThumbnailEvidenceId(focusedItem.id)}
                    className={`text-[10.5px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      thumbnailEvidenceId === focusedItem.id
                        ? 'bg-[#092B58] text-[#FCF7E8] border-[#092B58]'
                        : 'bg-[#FCF7E8] text-[#092B58] border-[#092B58]/20 hover:bg-[#E7F6FA]'
                    }`}
                  >
                    {thumbnailEvidenceId === focusedItem.id ? 'Cover Sesi' : 'Jadikan Cover'}
                  </button>
                )}
              </div>

              {/* Strip */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {evidenceItems.map((item) => (
                  <AuthenticatedPreviewThumb
                    key={item.id}
                    url={item.previewUrl}
                    token={token}
                    alt={item.originalFilename}
                    active={focusedItem?.id === item.id}
                    isThumbnail={thumbnailEvidenceId === item.id}
                    onClick={() => setFocusedEvidenceId(item.id)}
                    onUnauthorized={onUnauthorized}
                  />
                ))}
              </div>

              {/* Active Screenshot Viewer */}
              <div className="flex-1 min-h-[220px] max-h-[420px] lg:max-h-none rounded-2xl border border-[#092B58]/15 bg-[#092B58]/5 flex flex-col overflow-hidden">
                <div className="px-3 py-1.5 bg-white/90 border-b border-[#092B58]/10 text-[11px] font-semibold text-[#092B58] truncate">
                  {focusedItem?.originalFilename || 'Screenshot'}
                </div>
                <div className="flex-1 overflow-auto flex items-center justify-center p-2">
                  {focusedLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-[#092B58]/50" />
                  ) : focusedBlobUrl ? (
                    <img
                      src={focusedBlobUrl}
                      alt={focusedItem?.originalFilename || 'Screenshot bukti'}
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-center text-xs text-[#092B58]/55">
                      <FileImage className="w-7 h-7 mx-auto mb-1 opacity-50" />
                      Pratinjau tidak tersedia
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Right: Manual Entry Fields */}
          <div className="flex-1 p-5 space-y-5 overflow-y-auto">
            {errorMsg && (
              <div className="rounded-2xl border border-[#791F30]/35 bg-[#FCC4C4]/55 px-4 py-2.5 text-xs font-semibold text-[#791F30] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Identitas Sesi */}
            <section className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#791F30]">
                1. Identitas & Jadwal Sesi
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="sm:col-span-2 block">
                  <span className="text-[11px] font-bold text-[#092B58] block mb-1">Judul LIVE</span>
                  <input
                    type="text"
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                    placeholder="Kosongkan jika tidak diketahui (null)"
                    maxLength={180}
                    className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-bold text-[#092B58] block mb-1">
                    Tanggal LIVE <span className="text-[#791F30]">*</span>
                  </span>
                  <input
                    type="date"
                    value={broadcastDateIso}
                    onChange={(e) => setBroadcastDateIso(e.target.value)}
                    className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-bold text-[#092B58] block mb-1">Kategori Sesi</span>
                  <select
                    value={sessionCategory}
                    onChange={(e) => setSessionCategory(e.target.value === 'test' ? 'test' : 'official')}
                    className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                  >
                    <option value="official">Official (Masuk Live Chronicle)</option>
                    <option value="test">Test / Latihan (Kecualikan dari total)</option>
                  </select>
                </label>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <label className="block">
                    <span className="text-[11px] font-bold text-[#092B58] block mb-1">Jam Mulai</span>
                    <input
                      type="time"
                      value={startTimeLocal}
                      onChange={(e) => setStartTimeLocal(e.target.value)}
                      className="w-full rounded-xl border border-[#092B58]/20 bg-white px-2.5 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-bold text-[#092B58] block mb-1">Jam Selesai</span>
                    <input
                      type="time"
                      value={endTimeLocal}
                      onChange={(e) => setEndTimeLocal(e.target.value)}
                      className="w-full rounded-xl border border-[#092B58]/20 bg-white px-2.5 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-bold text-[#092B58] block mb-1">Durasi (menit)</span>
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      step="any"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      placeholder="null"
                      className="w-full rounded-xl border border-[#092B58]/20 bg-white px-2.5 py-2 text-xs text-[#092B58] tabular-nums focus:outline-none focus:border-[#791F30]"
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* Metrik Utama */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#791F30]">
                  2. Metrik Performa (Kosong = null, ketik 0 hanya jika benar-benar nol)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowExtraMetrics((v) => !v)}
                  className="text-[11px] font-bold text-[#092B58] hover:text-[#791F30] underline underline-offset-2 cursor-pointer"
                >
                  {showExtraMetrics ? 'Sembunyikan metrik tambahan' : 'Tampilkan metrik tambahan'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PRIMARY_METRICS.map((field) => (
                  <label key={field.key} className="block">
                    <span className="text-[11px] font-bold text-[#092B58] block mb-1 leading-tight">
                      {field.label}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={metricInputs[field.key] ?? ''}
                      onChange={(e) =>
                        setMetricInputs((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] tabular-nums focus:outline-none focus:border-[#791F30]"
                    />
                  </label>
                ))}
              </div>

              {showExtraMetrics && (
                <div className="pt-2 border-t border-[#092B58]/10 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {EXTRA_METRICS.map((field) => (
                    <label key={field.key} className="block">
                      <span className="text-[11px] font-bold text-[#092B58]/85 block mb-1 leading-tight">
                        {field.label}
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={metricInputs[field.key] ?? ''}
                        onChange={(e) =>
                          setMetricInputs((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] tabular-nums focus:outline-none focus:border-[#791F30]"
                      />
                    </label>
                  ))}
                </div>
              )}
            </section>

            {/* Catatan & Verifikasi */}
            <section className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] font-bold text-[#092B58] block mb-1">Akun TikTok (opsional)</span>
                  <input
                    type="text"
                    value={accountHandle}
                    onChange={(e) => setAccountHandle(e.target.value)}
                    placeholder="cth. @sobatbunda"
                    maxLength={80}
                    className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#092B58] block mb-1">Catatan (opsional)</span>
                  <input
                    type="text"
                    value={summaryNote}
                    onChange={(e) => setSummaryNote(e.target.value)}
                    placeholder="Catatan singkat sesi"
                    maxLength={600}
                    className="w-full rounded-xl border border-[#092B58]/20 bg-white px-3 py-2 text-xs text-[#092B58] focus:outline-none focus:border-[#791F30]"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 rounded-2xl border border-[#1F5A1A]/25 bg-[#E2F4DF]/65 px-3.5 py-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmValidated}
                  onChange={(e) => setConfirmValidated(e.target.checked)}
                  className="accent-[#1F5A1A] w-4 h-4 mt-0.5 shrink-0"
                />
                <div className="text-xs text-[#1F5A1A]">
                  <span className="font-bold block">
                    Verifikasi & sinkronkan ke Live Chronicle (/portfolio Slide 20)
                  </span>
                  <span className="opacity-85 text-[11px]">
                    Otomatis diurutkan berdasarkan Tanggal LIVE (memerlukan Tanggal LIVE valid).
                  </span>
                </div>
              </label>
            </section>

            {/* Footer actions */}
            <div className="pt-2 border-t border-[#092B58]/12 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl bg-white hover:bg-[#E7F6FA] border border-[#092B58]/20 text-[#092B58] text-xs font-bold px-4 py-2.5 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] text-xs font-bold px-5 py-2.5 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Menyimpan…
                  </>
                ) : confirmValidated ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {mode === 'create' ? 'Simpan & Verifikasi Sesi' : 'Simpan & Sinkronkan'}
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {mode === 'create' ? 'Simpan sebagai Draft' : 'Simpan Perubahan'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
