import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Loader2, ShieldCheck, X } from 'lucide-react';

interface RectBox {
  x: number; // normalized 0..1 relative to rendered image
  y: number;
  w: number;
  h: number;
}

export interface EvidenceRedactorModalProps {
  open: boolean;
  evidenceId: string;
  filename: string;
  previewUrl: string;
  token: string;
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Zero-dependency browser <canvas> crop & redaction editor.
 * Allows admins to mask sensitive PII (viewer usernames, avatars, order IDs, addresses)
 * or crop viewer lists, preview the exact public-safe copy, and upload it safely.
 */
export const EvidenceRedactorModal: React.FC<EvidenceRedactorModalProps> = ({
  open,
  evidenceId,
  filename,
  previewUrl,
  token,
  onClose,
  onSaved,
}) => {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [loadingImg, setLoadingImg] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [masks, setMasks] = useState<RectBox[]>([]);
  const [drawing, setDrawing] = useState<{ startX: number; startY: number; currX: number; currY: number } | null>(null);
  const [cropBottomPct, setCropBottomPct] = useState(100);
  const [cropTopPct, setCropTopPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    let objectUrl: string | null = null;
    setLoadingImg(true);
    setLoadError('');
    setSaveError('');
    setMasks([]);
    setCropTopPct(0);
    setCropBottomPct(100);
    setImgEl(null);

    fetch(previewUrl, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          if (active) {
            setImgEl(img);
            setLoadingImg(false);
          }
        };
        img.onerror = () => {
          if (active) {
            setLoadError('Gambar tidak dapat dibuka untuk diedit.');
            setLoadingImg(false);
          }
        };
        img.src = objectUrl;
      })
      .catch(() => {
        if (active) {
          setLoadError('Gagal memuat gambar asli dari penyimpanan privat.');
          setLoadingImg(false);
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, previewUrl, token]);

  // Render interactive mask canvas
  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const maxW = 540;
    const scale = Math.min(1, maxW / imgEl.naturalWidth);
    const w = Math.max(1, Math.round(imgEl.naturalWidth * scale));
    const h = Math.max(1, Math.round(imgEl.naturalHeight * scale));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(imgEl, 0, 0, w, h);

    // Dim cropped-out top/bottom areas
    const topPx = Math.round((cropTopPct / 100) * h);
    const botPx = Math.round((cropBottomPct / 100) * h);
    ctx.fillStyle = 'rgba(9, 43, 88, 0.55)';
    if (topPx > 0) ctx.fillRect(0, 0, w, topPx);
    if (botPx < h) ctx.fillRect(0, botPx, w, h - botPx);

    // Draw masks
    ctx.fillStyle = '#092B58';
    for (const m of masks) {
      ctx.fillRect(m.x * w, m.y * h, m.w * w, m.h * h);
    }

    // Active drag box
    if (drawing) {
      const rx = Math.min(drawing.startX, drawing.currX) * w;
      const ry = Math.min(drawing.startY, drawing.currY) * h;
      const rw = Math.abs(drawing.currX - drawing.startX) * w;
      const rh = Math.abs(drawing.currY - drawing.startY) * h;
      ctx.fillStyle = 'rgba(121, 31, 48, 0.45)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#791F30';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
    }
  }, [imgEl, masks, drawing, cropTopPct, cropBottomPct]);

  // Render exact public-safe preview canvas
  useEffect(() => {
    if (!imgEl || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const srcW = imgEl.naturalWidth;
    const srcH = imgEl.naturalHeight;
    const topY = Math.round((cropTopPct / 100) * srcH);
    const botY = Math.round((cropBottomPct / 100) * srcH);
    const cropH = Math.max(64, botY - topY);

    const outScale = Math.min(1, 380 / srcW);
    canvas.width = Math.max(1, Math.round(srcW * outScale));
    canvas.height = Math.max(1, Math.round(cropH * outScale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(imgEl, 0, topY, srcW, cropH, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#092B58';
    for (const m of masks) {
      const my = m.y * srcH - topY;
      const mh = m.h * srcH;
      if (my + mh < 0 || my > cropH) continue;
      ctx.fillRect(m.x * canvas.width, my * outScale, m.w * canvas.width, mh * outScale);
    }
  }, [imgEl, masks, cropTopPct, cropBottomPct]);

  if (!open) return null;

  const getNormCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getNormCoords(e);
    setDrawing({ startX: x, startY: y, currX: x, currY: y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const { x, y } = getNormCoords(e);
    setDrawing((prev) => (prev ? { ...prev, currX: x, currY: y } : null));
  };

  const handleMouseUp = () => {
    if (!drawing) return;
    const x = Math.min(drawing.startX, drawing.currX);
    const y = Math.min(drawing.startY, drawing.currY);
    const w = Math.abs(drawing.currX - drawing.startX);
    const h = Math.abs(drawing.currY - drawing.startY);
    if (w > 0.015 && h > 0.015) {
      setMasks((prev) => [...prev, { x, y, w, h }]);
    }
    setDrawing(null);
  };

  const handleSaveAndApprove = async () => {
    if (!imgEl) return;
    setSaving(true);
    setSaveError('');
    try {
      const srcW = imgEl.naturalWidth;
      const srcH = imgEl.naturalHeight;
      const topY = Math.round((cropTopPct / 100) * srcH);
      const botY = Math.round((cropBottomPct / 100) * srcH);
      const cropH = Math.max(64, botY - topY);

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = srcW;
      exportCanvas.height = cropH;
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) throw new Error('Kanvas tidak tersedia di browser ini.');

      ctx.drawImage(imgEl, 0, topY, srcW, cropH, 0, 0, srcW, cropH);
      ctx.fillStyle = '#092B58';
      for (const m of masks) {
        const my = m.y * srcH - topY;
        const mh = m.h * srcH;
        if (my + mh < 0 || my > cropH) continue;
        ctx.fillRect(Math.round(m.x * srcW), Math.round(my), Math.round(m.w * srcW), Math.round(mh));
      }

      const dataUrl = exportCanvas.toDataURL('image/png');
      const res = await fetch(`/api/live/evidence/${evidenceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          redactedDataBase64: dataUrl,
          visibility: 'public_safe',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyimpan salinan aman.');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setSaveError(err?.message || 'Gagal menyimpan salinan aman.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#092B58]/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-[#FCF7E8] rounded-3xl border border-[#092B58]/20 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#092B58] text-[#FCF7E8] px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-base truncate flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#B5E1EF]" />
              Buat Salinan Aman Publik
            </h3>
            <p className="text-[11px] text-[#B5E1EF]/85 truncate">{filename}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Tutup editor sensor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left: Draw redaction boxes */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-[#092B58]">
              1. Seret di gambar untuk menutup info pribadi (nama penonton, foto profil, ID pesanan)
            </p>
            {loadingImg ? (
              <div className="h-64 rounded-2xl bg-white border border-[#092B58]/15 flex items-center justify-center text-xs text-[#092B58]/65 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Memuat screenshot asli…
              </div>
            ) : loadError ? (
              <div className="h-64 rounded-2xl bg-[#FCC4C4]/35 border border-[#791F30]/30 flex items-center justify-center text-xs font-semibold text-[#791F30] p-4 text-center">
                {loadError}
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-[#092B58]/15 p-2 flex justify-center">
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  className="max-w-full max-h-[52vh] rounded-lg cursor-crosshair select-none"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-[11px] font-semibold text-[#092B58]/80">
              <label className="space-y-1">
                <span>Potong Atas: {cropTopPct}%</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, cropBottomPct - 20)}
                  value={cropTopPct}
                  onChange={(e) => setCropTopPct(Number(e.target.value))}
                  className="w-full accent-[#791F30]"
                />
              </label>
              <label className="space-y-1">
                <span>Potong Bawah: {cropBottomPct}%</span>
                <input
                  type="range"
                  min={Math.min(100, cropTopPct + 20)}
                  max={100}
                  value={cropBottomPct}
                  onChange={(e) => setCropBottomPct(Number(e.target.value))}
                  className="w-full accent-[#791F30]"
                />
              </label>
            </div>

            {masks.length > 0 && (
              <button
                type="button"
                onClick={() => setMasks([])}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#791F30] hover:underline cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                Hapus semua kotak sensor ({masks.length})
              </button>
            )}
          </div>

          {/* Right: Exact preview before approval */}
          <div className="space-y-3 flex flex-col">
            <p className="text-xs font-bold text-[#092B58]">
              2. Pratinjau yang akan tampil di portfolio publik
            </p>
            <div className="flex-1 rounded-2xl bg-white border border-[#092B58]/15 p-3 flex items-center justify-center min-h-[200px]">
              {imgEl ? (
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full max-h-[48vh] rounded-lg shadow-sm border border-[#092B58]/10"
                />
              ) : (
                <span className="text-xs text-[#092B58]/50">Pratinjau akan muncul di sini.</span>
              )}
            </div>
            <p className="text-[11px] text-[#092B58]/70 leading-relaxed">
              Gambar asli tetap tersimpan <strong>privat</strong>. Hanya salinan aman di atas yang diizinkan tampil pada slide portfolio.
            </p>
            {saveError && (
              <div className="rounded-xl bg-[#FCC4C4]/50 border border-[#791F30]/30 px-3 py-2 text-xs font-semibold text-[#791F30]">
                {saveError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#092B58]/20 text-xs font-bold text-[#092B58] hover:bg-white cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!imgEl || saving}
                onClick={() => void handleSaveAndApprove()}
                className="px-4 py-2 rounded-xl bg-[#1F5A1A] hover:bg-[#174613] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Simpan &amp; Setujui untuk Portfolio
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
