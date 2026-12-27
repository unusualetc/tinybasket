import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileImage,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SELLER_CENTER_PRODUCT_CATALOG,
  SELLER_CENTER_REPORT_LABELS,
  formatSellerCenterCount,
  formatSellerCenterIdr,
  formatSellerCenterPercent,
  formatSellerCenterPeriodRange,
  formatSellerCenterRating,
  type SellerCenterApprovalStatus,
  type SellerCenterPeriodMetrics,
  type SellerCenterPresentationSnapshot,
  type SellerCenterProductRow,
  type SellerCenterReportType,
  type SellerCenterReviewFlag,
  type SellerCenterStoreHealth,
  type SellerCenterVisibility,
} from '../../lib/sellerCenterTypes';
import { invalidateSellerCenterCache } from '../../portfolio/useSellerCenter';

interface AdminSellerCenterEvidence {
  id: string;
  originalFilename: string;
  widthPx: number;
  heightPx: number;
  sizeBytes: number;
  reportType: SellerCenterReportType;
  approvalStatus: SellerCenterApprovalStatus;
  visibility: SellerCenterVisibility;
  hasPrivateInfo: boolean;
  hasRedactedCopy: boolean;
  period: SellerCenterPeriodMetrics;
  products: SellerCenterProductRow[];
  storeHealth: SellerCenterStoreHealth | null;
  reviewFlags: SellerCenterReviewFlag[];
  notes: string | null;
  uploadedAtIso: string;
  approvedAtIso: string | null;
  previewUrl: string;
  publicImageUrl: string | null;
}

const REPORT_TYPE_OPTIONS: SellerCenterReportType[] = [
  'unknown',
  'pra_uts',
  'pasca_uts',
  'full_semester',
  'product_performance',
  'store_health',
];

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
  });
}

function parseNullableNumber(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const num = Number(cleaned.replace(/,/g, '.'));
  return Number.isFinite(num) && num >= 0 ? num : null;
}

const AuthPreviewImage: React.FC<{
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
      <div className={`flex items-center justify-center bg-[#E7F6FA] text-[#092B58]/50 ${className || ''}`}>
        <FileImage className="w-5 h-5" />
      </div>
    );
  }
  if (!blobUrl) {
    return (
      <div className={`flex items-center justify-center bg-[#E7F6FA]/60 ${className || ''}`}>
        <Loader2 className="w-4 h-4 animate-spin text-[#092B58]/50" />
      </div>
    );
  }
  return <img src={blobUrl} alt={alt} className={className} />;
};

export interface SellerCenterManagerProps {
  token: string;
  geminiConfigured: boolean;
  onNavigate: (href: string) => void;
}

export const SellerCenterManager: React.FC<SellerCenterManagerProps> = ({
  token,
  geminiConfigured,
  onNavigate,
}) => {
  const [evidence, setEvidence] = useState<AdminSellerCenterEvidence[]>([]);
  const [snapshot, setSnapshot] = useState<SellerCenterPresentationSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reportTypeHint, setReportTypeHint] = useState<SellerCenterReportType>('unknown');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AdminSellerCenterEvidence | null>(null);
  const [busyId, setBusyId] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const redactInputRef = useRef<HTMLInputElement | null>(null);
  const redactTargetIdRef = useRef<string | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/live/seller-center/state', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal memuat data Seller Center.');
      }
      setEvidence(data.evidence || []);
      setSnapshot(data.snapshot || null);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat data Seller Center.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => /\.(png|jpe?g|webp)$/i.test(f.name));
    if (files.length === 0) {
      setError('Gunakan file gambar PNG, JPG, JPEG, atau WEBP.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const payloadFiles = await Promise.all(
        files.slice(0, 12).map(async (f) => ({
          filename: f.name,
          dataBase64: await readFileAsBase64(f),
          reportTypeHint,
        }))
      );
      const res = await fetch('/api/live/seller-center/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ files: payloadFiles }),
      });
      const data = await res.json();
      const results = Array.isArray(data.results) ? data.results : [];
      const okCount = results.filter((r: any) => r.ok && !r.duplicate).length;
      const dupCount = results.filter((r: any) => r.ok && r.duplicate).length;
      const failMsgs = results.filter((r: any) => !r.ok).map((r: any) => `${r.filename}: ${r.error}`);

      if (failMsgs.length > 0) {
        setError(failMsgs.join(' · '));
      }
      if (okCount > 0 || dupCount > 0) {
        setNotice(
          `${okCount} screenshot diekstrak & menunggu tinjauan${dupCount > 0 ? `, ${dupCount} duplikat dilewati` : ''}.`
        );
      }
      invalidateSellerCenterCache();
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Gagal mengunggah screenshot Seller Center.');
    } finally {
      setUploading(false);
    }
  };

  const patchEvidence = async (
    id: string,
    body: Record<string, unknown>,
    successMsg: string
  ) => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/live/seller-center/evidence/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyimpan perubahan.');
      }
      invalidateSellerCenterCache();
      setNotice(successMsg);
      setEditingId(null);
      setDraft(null);
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan perubahan.');
    } finally {
      setBusyId('');
    }
  };

  const handleRetry = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`/api/live/seller-center/evidence/${id}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengekstrak ulang.');
      }
      invalidateSellerCenterCache();
      setNotice('Ekstraksi ulang selesai. Silakan periksa kembali angkanya.');
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Gagal mengekstrak ulang.');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`/api/live/seller-center/evidence/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menghapus bukti.');
      }
      invalidateSellerCenterCache();
      setNotice('Bukti Seller Center dihapus.');
      if (editingId === id) {
        setEditingId(null);
        setDraft(null);
      }
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Gagal menghapus bukti.');
    } finally {
      setBusyId('');
    }
  };

  const handleUploadRedacted = async (id: string, file: File) => {
    const b64 = await readFileAsBase64(file);
    await patchEvidence(
      id,
      { redactedDataBase64: b64 },
      'Salinan teredaksi berhasil diunggah.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <section className="rounded-3xl bg-white border border-[#092B58]/15 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2
            className="text-2xl font-semibold text-[#092B58]"
            style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
          >
            Our Store, In Numbers. — Seller Center
          </h2>
          <p className="text-xs sm:text-sm text-[#092B58]/72 mt-1">
            Unggah tangkapan layar TikTok Shop Seller Center. Hanya data yang disetujui (dan teredaksi bila memuat info pribadi) yang tampil di /portfolio.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadState()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#092B58]/20 px-3 py-2 text-xs font-bold text-[#092B58] hover:bg-[#E7F6FA] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
          <button
            type="button"
            onClick={() => {
              invalidateSellerCenterCache();
              onNavigate('/portfolio#slide-21');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] px-4 py-2 text-xs font-bold cursor-pointer"
          >
            Buka Slide 21 ↗
          </button>
        </div>
      </section>

      {/* Current Approved Snapshot Preview */}
      {snapshot && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white border border-[#092B58]/12 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/60">Total GMV Publik</div>
            <div className="text-lg font-extrabold text-[#791F30] mt-1 tabular-nums">
              {formatSellerCenterIdr(snapshot.totalGmvIdr)}
            </div>
            <div className="text-[11px] text-[#092B58]/65 mt-0.5 truncate">{snapshot.totalGmvLabel}</div>
          </div>
          <div className="rounded-2xl bg-white border border-[#092B58]/12 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/60">SKU Terlaris Disetujui</div>
            <div className="text-lg font-extrabold text-[#092B58] mt-1 tabular-nums">
              {snapshot.bestsellers.length} / 3
            </div>
            <div className="text-[11px] text-[#092B58]/65 mt-0.5 truncate">
              {snapshot.bestsellers[0]?.productName || 'Belum ada'}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-[#092B58]/12 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/60">Rating / Retur</div>
            <div className="text-lg font-extrabold text-[#092B58] mt-1 tabular-nums">
              {snapshot.storeHealth?.rating != null
                ? formatSellerCenterRating(snapshot.storeHealth.rating, snapshot.storeHealth.ratingScale)
                : '—'}{' '}
              ·{' '}
              {snapshot.storeHealth?.returnRatePct != null
                ? formatSellerCenterPercent(snapshot.storeHealth.returnRatePct, 1)
                : '—'}
            </div>
            <div className="text-[11px] text-[#092B58]/65 mt-0.5">Skala 5</div>
          </div>
          <div className="rounded-2xl bg-white border border-[#092B58]/12 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#092B58]/60">Bukti Publik Aman</div>
            <div className="text-lg font-extrabold text-[#092B58] mt-1 tabular-nums">
              {snapshot.publicEvidence.length} file
            </div>
            <div className="text-[11px] text-[#092B58]/65 mt-0.5">Teredaksi bila sensitif</div>
          </div>
        </section>
      )}

      {!geminiConfigured && (
        <div className="rounded-2xl border border-[#791F30]/30 bg-[#FFF0D6] px-4 py-3 text-xs text-[#7A4300] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            Ekstraksi otomatis membutuhkan <code className="font-mono font-bold">GEMINI_API_KEY</code> di server. Pastikan variabel tersebut tersedia di Settings → Secrets.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-[#791F30]/35 bg-[#FCC4C4]/50 px-4 py-3 text-xs font-semibold text-[#791F30]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-[#1F5A1A]/25 bg-[#E2F4DF] px-4 py-3 text-xs font-semibold text-[#1F5A1A]">
          {notice}
        </div>
      )}

      {/* Upload Box */}
      <section className="rounded-[26px] border-2 border-dashed border-[#092B58]/25 bg-white/90 p-7 text-center space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#791F30] text-[#FCF7E8] flex items-center justify-center">
          {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
        </div>
        <div>
          <h3 className="text-lg font-bold text-[#092B58]">Unggah Screenshot Seller Center</h3>
          <p className="text-xs text-[#092B58]/70 mt-1">
            Mendukung Pra-UTS, Pasca-UTS, Satu Semester, Performa Produk, serta Rating &amp; Retur.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <select
            value={reportTypeHint}
            onChange={(e) => setReportTypeHint(e.target.value as SellerCenterReportType)}
            className="rounded-xl border border-[#092B58]/20 bg-[#FCF7E8] px-3 py-2 text-xs font-semibold text-[#092B58]"
            aria-label="Jenis laporan Seller Center"
          >
            <option value="unknown">Deteksi Otomatis</option>
            <option value="pra_uts">Pra-UTS</option>
            <option value="pasca_uts">Pasca-UTS</option>
            <option value="full_semester">Satu Semester</option>
            <option value="product_performance">Performa Produk</option>
            <option value="store_health">Rating &amp; Retur</option>
          </select>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl bg-[#791F30] hover:bg-[#5E1624] text-[#FCF7E8] px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Mengekstrak…' : 'Pilih Screenshot'}
          </button>
        </div>
      </section>

      {/* Shared hidden file input for redacted screenshot uploads */}
      <input
        ref={redactInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          const targetId = redactTargetIdRef.current;
          if (f && targetId) void handleUploadRedacted(targetId, f);
          e.target.value = '';
          redactTargetIdRef.current = null;
        }}
      />

      {/* Evidence Queue */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-[#092B58] uppercase tracking-wider">
          Antrean &amp; Arsip Bukti Seller Center ({evidence.length})
        </h3>

        {evidence.length === 0 ? (
          <div className="rounded-2xl border border-[#092B58]/12 bg-white p-10 text-center text-sm text-[#092B58]/65">
            Belum ada screenshot Seller Center yang diunggah. Slide 21 menampilkan status kosong jujur (&ldquo;—&rdquo;).
          </div>
        ) : (
          <div className="space-y-4">
            {evidence.map((ev) => {
              const isEditing = editingId === ev.id && draft;
              const isBusy = busyId === ev.id;
              return (
                <article
                  key={ev.id}
                  className="rounded-2xl bg-white border border-[#092B58]/15 p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-36 h-28 rounded-xl overflow-hidden border border-[#092B58]/15 shrink-0 bg-[#FCF7E8]">
                      <AuthPreviewImage
                        url={ev.previewUrl}
                        token={token}
                        alt={ev.originalFilename}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-[#092B58] truncate">
                            {ev.originalFilename}
                          </div>
                          <div className="text-xs text-[#092B58]/65">
                            {SELLER_CENTER_REPORT_LABELS[ev.reportType]}
                            {formatSellerCenterPeriodRange(ev.period.startDate, ev.period.endDate)
                              ? ` · ${formatSellerCenterPeriodRange(ev.period.startDate, ev.period.endDate)}`
                              : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <span
                            className={
                              ev.approvalStatus === 'approved'
                                ? 'text-[#1F5A1A]'
                                : ev.approvalStatus === 'flagged'
                                ? 'text-[#9E2A2B]'
                                : 'text-[#7A4300]'
                            }
                          >
                            {ev.approvalStatus === 'approved'
                              ? 'Disetujui'
                              : ev.approvalStatus === 'flagged'
                              ? 'Perlu Tinjauan'
                              : 'Menunggu Validasi'}
                          </span>
                          <span className="text-[#092B58]/40">·</span>
                          <span className="text-[#092B58]/75">
                            {ev.visibility === 'public_safe' ? 'Publik Aman' : 'Privat'}
                          </span>
                        </div>
                      </div>

                      {/* Review flags */}
                      {ev.reviewFlags.length > 0 && (
                        <div className="space-y-1">
                          {ev.reviewFlags.map((flag, i) => (
                            <div
                              key={`${ev.id}-f-${i}`}
                              className={`text-[11px] rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 ${
                                flag.severity === 'error'
                                  ? 'bg-[#FCC4C4]/50 text-[#791F30]'
                                  : 'bg-[#FFF0D6] text-[#7A4300]'
                              }`}
                            >
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{flag.message}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Extracted quick summary */}
                      {!isEditing && (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs pt-1">
                          <div>
                            <span className="text-[#092B58]/55 block text-[10px] font-bold uppercase">Pengunjung</span>
                            <strong className="tabular-nums">{formatSellerCenterCount(ev.period.visitors)}</strong>
                          </div>
                          <div>
                            <span className="text-[#092B58]/55 block text-[10px] font-bold uppercase">Produk Dilihat</span>
                            <strong className="tabular-nums">{formatSellerCenterCount(ev.period.productViews)}</strong>
                          </div>
                          <div>
                            <span className="text-[#092B58]/55 block text-[10px] font-bold uppercase">Konversi</span>
                            <strong className="tabular-nums">{formatSellerCenterPercent(ev.period.conversionRatePct)}</strong>
                          </div>
                          <div>
                            <span className="text-[#092B58]/55 block text-[10px] font-bold uppercase">Pesanan</span>
                            <strong className="tabular-nums">{formatSellerCenterCount(ev.period.ordersShipped)}</strong>
                          </div>
                          <div>
                            <span className="text-[#092B58]/55 block text-[10px] font-bold uppercase">GMV</span>
                            <strong className="tabular-nums">{formatSellerCenterIdr(ev.period.gmvIdr)}</strong>
                          </div>
                        </div>
                      )}

                      {ev.products.length > 0 && !isEditing && (
                        <div className="text-xs text-[#092B58]/75 pt-1">
                          <strong>{ev.products.length} baris produk</strong>:{' '}
                          {ev.products
                            .slice(0, 3)
                            .map((p) => `${p.matchedName || p.rawName} (${p.matchedSize || p.rawSize || '?'}: ${formatSellerCenterCount(p.unitsSold)})`)
                            .join(' · ')}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            if (isEditing) {
                              setEditingId(null);
                              setDraft(null);
                            } else {
                              setEditingId(ev.id);
                              setDraft(JSON.parse(JSON.stringify(ev)));
                            }
                          }}
                          className="rounded-lg border border-[#092B58]/20 px-3 py-1.5 text-xs font-bold text-[#092B58] hover:bg-[#E7F6FA] cursor-pointer"
                        >
                          {isEditing ? 'Batal Edit' : 'Verifikasi / Edit'}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void patchEvidence(
                              ev.id,
                              {
                                approvalStatus:
                                  ev.approvalStatus === 'approved' ? 'pending_review' : 'approved',
                              },
                              ev.approvalStatus === 'approved'
                                ? 'Persetujuan dibatalkan.'
                                : 'Data disetujui dan langsung diperbarui ke /portfolio.'
                            )
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                            ev.approvalStatus === 'approved'
                              ? 'bg-[#E2F4DF] text-[#1F5A1A] border border-[#1F5A1A]/25'
                              : 'bg-[#791F30] text-[#FCF7E8] hover:bg-[#5E1624]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {ev.approvalStatus === 'approved' ? 'Disetujui' : 'Setujui ke Portfolio'}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void patchEvidence(
                              ev.id,
                              {
                                visibility:
                                  ev.visibility === 'public_safe' ? 'private' : 'public_safe',
                              },
                              ev.visibility === 'public_safe'
                                ? 'Disembunyikan dari galeri bukti publik.'
                                : 'Ditampilkan di galeri Bukti Seller Center publik.'
                            )
                          }
                          className="rounded-lg border border-[#092B58]/20 px-3 py-1.5 text-xs font-bold text-[#092B58] inline-flex items-center gap-1 hover:bg-[#FCF7E8] cursor-pointer"
                        >
                          {ev.visibility === 'public_safe' ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                          {ev.visibility === 'public_safe' ? 'Publik' : 'Privat'}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            redactTargetIdRef.current = ev.id;
                            redactInputRef.current?.click();
                          }}
                          className="rounded-lg border border-[#092B58]/20 px-3 py-1.5 text-xs font-bold text-[#092B58] inline-flex items-center gap-1 hover:bg-[#FCF7E8] cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {ev.hasRedactedCopy ? 'Ganti Redaksi' : 'Unggah Redaksi'}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRetry(ev.id)}
                          className="rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 text-xs font-bold text-[#092B58] hover:bg-[#FCF7E8] cursor-pointer"
                          title="Ekstrak ulang dengan Gemini"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(ev.id)}
                          className="rounded-lg border border-[#791F30]/25 px-2.5 py-1.5 text-xs font-bold text-[#791F30] hover:bg-[#FCC4C4]/45 cursor-pointer"
                          title="Hapus bukti"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Inline Editor */}
                  {isEditing && draft && (
                    <div className="border-t border-[#092B58]/10 pt-4 space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Jenis Laporan</span>
                          <select
                            value={draft.reportType}
                            onChange={(e) =>
                              setDraft({ ...draft, reportType: e.target.value as SellerCenterReportType })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          >
                            {REPORT_TYPE_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {SELLER_CENTER_REPORT_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Tanggal Mulai</span>
                          <input
                            type="date"
                            value={draft.period.startDate || ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: { ...draft.period, startDate: e.target.value || null },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Tanggal Selesai</span>
                          <input
                            type="date"
                            value={draft.period.endDate || ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: { ...draft.period, endDate: e.target.value || null },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Pengunjung</span>
                          <input
                            type="number"
                            min={0}
                            value={draft.period.visitors ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: { ...draft.period, visitors: parseNullableNumber(e.target.value) },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Produk Dilihat</span>
                          <input
                            type="number"
                            min={0}
                            value={draft.period.productViews ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: {
                                  ...draft.period,
                                  productViews: parseNullableNumber(e.target.value),
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Konversi (%)</span>
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={100}
                            value={draft.period.conversionRatePct ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: {
                                  ...draft.period,
                                  conversionRatePct: parseNullableNumber(e.target.value),
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Pesanan Terkirim</span>
                          <input
                            type="number"
                            min={0}
                            value={draft.period.ordersShipped ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: {
                                  ...draft.period,
                                  ordersShipped: parseNullableNumber(e.target.value),
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">GMV (Rp)</span>
                          <input
                            type="number"
                            min={0}
                            value={draft.period.gmvIdr ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                period: { ...draft.period, gmvIdr: parseNullableNumber(e.target.value) },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                      </div>

                      {draft.products.length > 0 && (
                        <div className="space-y-2">
                          <div className="font-bold text-[#092B58]/75">Pemetaan SKU Produk</div>
                          {draft.products.map((prod, pIdx) => (
                            <div
                              key={prod.id}
                              className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center bg-[#FCF7E8] p-2 rounded-lg"
                            >
                              <div className="truncate font-semibold">{prod.rawName}</div>
                              <select
                                value={prod.matchedSlug || ''}
                                onChange={(e) => {
                                  const next = [...draft.products];
                                  next[pIdx] = { ...prod, matchedSlug: e.target.value || null };
                                  setDraft({ ...draft, products: next });
                                }}
                                className="rounded-lg border border-[#092B58]/20 bg-white px-2 py-1"
                              >
                                <option value="">— Belum dicocokkan —</option>
                                {SELLER_CENTER_PRODUCT_CATALOG.map((c) => (
                                  <option key={c.slug} value={c.slug}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={prod.matchedSize || ''}
                                onChange={(e) => {
                                  const next = [...draft.products];
                                  next[pIdx] = {
                                    ...prod,
                                    matchedSize: (e.target.value || null) as SellerCenterProductRow['matchedSize'],
                                  };
                                  setDraft({ ...draft, products: next });
                                }}
                                className="rounded-lg border border-[#092B58]/20 bg-white px-2 py-1"
                              >
                                <option value="">Ukuran —</option>
                                <option value="80g">80g</option>
                                <option value="125g">125g</option>
                                <option value="50g">50g</option>
                                <option value="100g">100g</option>
                              </select>
                              <input
                                type="number"
                                min={0}
                                placeholder="Unit terjual"
                                value={prod.unitsSold ?? ''}
                                onChange={(e) => {
                                  const next = [...draft.products];
                                  next[pIdx] = { ...prod, unitsSold: parseNullableNumber(e.target.value) };
                                  setDraft({ ...draft, products: next });
                                }}
                                className="rounded-lg border border-[#092B58]/20 bg-white px-2 py-1 tabular-nums"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Rating Toko (0–5)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={5}
                            value={draft.storeHealth?.rating ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                storeHealth: {
                                  rating: parseNullableNumber(e.target.value),
                                  ratingScale: 5,
                                  reviewCount: draft.storeHealth?.reviewCount ?? null,
                                  returnRatePct: draft.storeHealth?.returnRatePct ?? null,
                                  returnCount: draft.storeHealth?.returnCount ?? null,
                                  totalOrdersForReturn: draft.storeHealth?.totalOrdersForReturn ?? null,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#092B58]/70">Tingkat Retur (%)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={100}
                            value={draft.storeHealth?.returnRatePct ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                storeHealth: {
                                  rating: draft.storeHealth?.rating ?? null,
                                  ratingScale: 5,
                                  reviewCount: draft.storeHealth?.reviewCount ?? null,
                                  returnRatePct: parseNullableNumber(e.target.value),
                                  returnCount: draft.storeHealth?.returnCount ?? null,
                                  totalOrdersForReturn: draft.storeHealth?.totalOrdersForReturn ?? null,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#092B58]/20 px-2.5 py-1.5 tabular-nums"
                          />
                        </label>
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setDraft(null);
                          }}
                          className="rounded-lg border border-[#092B58]/20 px-4 py-2 font-bold text-[#092B58] cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void patchEvidence(
                              ev.id,
                              {
                                reportType: draft.reportType,
                                period: draft.period,
                                products: draft.products,
                                storeHealth: draft.storeHealth,
                              },
                              'Hasil ekstraksi berhasil disimpan.'
                            )
                          }
                          className="rounded-lg bg-[#092B58] text-[#FCF7E8] px-4 py-2 font-bold cursor-pointer"
                        >
                          Simpan Validasi
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
