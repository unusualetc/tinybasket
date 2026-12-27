import React, { useEffect, useState, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';

const isEditableElement = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    target.isContentEditable
  );
};

const isSearchEngineCrawler = (): boolean => {
  if (typeof navigator === 'undefined') return true;
  if (navigator.webdriver) return true;
  const ua = (navigator.userAgent || '').toLowerCase();
  return /googlebot|google-inspectiontool|adsbot-google|mediapartners-google|bingbot|slurp|duckduckbot|baiduspider|yandex|chrome-lighthouse|petalbot|applebot/.test(
    ua
  );
};

export interface ContentProtectionProps {
  disabled?: boolean;
}

export const ContentProtection: React.FC<ContentProtectionProps> = ({
  disabled = false,
}) => {
  const [shieldActive, setShieldActive] = useState(false);
  const [shieldReason, setShieldReason] = useState<string>(
    'Konten website SobatBunda dilindungi dari penyalinan dan tangkapan layar.'
  );
  const timerRef = useRef<number | null>(null);

  const triggerTemporaryShield = (reason: string, durationMs = 2500) => {
    setShieldReason(reason);
    setShieldActive(true);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setShieldActive(false);
      timerRef.current = null;
    }, durationMs);
  };

  useEffect(() => {
    if (disabled) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setShieldActive(false);
      return;
    }

    if (isSearchEngineCrawler()) {
      return;
    }

    const clearClipboardBestEffort = () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText('').catch(() => {});
        }
      } catch {
        // Ignore clipboard permission errors
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
      clearClipboardBestEffort();
      triggerTemporaryShield('Fitur salin (copy/cut) dinonaktifkan di website ini.', 1600);
    };

    const handleSelectStart = (e: Event) => {
      if (!isEditableElement(e.target)) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const hasCtrlOrMeta = e.ctrlKey || e.metaKey;
      const inEditable = isEditableElement(e.target);

      // Detect PrintScreen or Mac/Windows screenshot shortcuts
      if (
        e.key === 'PrintScreen' ||
        e.code === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && ['s', '3', '4', '5'].includes(key))
      ) {
        e.preventDefault();
        clearClipboardBestEffort();
        triggerTemporaryShield('Tangkapan layar (screenshot) dinonaktifkan di website ini.', 3000);
        return;
      }

      // Block Print (Ctrl/Cmd + P)
      if (hasCtrlOrMeta && key === 'p') {
        e.preventDefault();
        triggerTemporaryShield('Fitur cetak halaman dinonaktifkan di website ini.', 2500);
        return;
      }

      // Block Copy (Ctrl/Cmd + C), Cut (Ctrl/Cmd + X), Save (Ctrl/Cmd + S), View Source (Ctrl/Cmd + U)
      if (hasCtrlOrMeta && ['c', 'x', 's', 'u'].includes(key)) {
        e.preventDefault();
        clearClipboardBestEffort();
        return;
      }

      // Block Select All (Ctrl/Cmd + A) outside input fields
      if (hasCtrlOrMeta && key === 'a' && !inEditable) {
        e.preventDefault();
        return;
      }

      // Block common DevTools shortcuts
      if (
        e.key === 'F12' ||
        (hasCtrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key))
      ) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        clearClipboardBestEffort();
        triggerTemporaryShield('Tangkapan layar (screenshot) dinonaktifkan di website ini.', 3000);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setShieldReason('Konten disembunyikan sementara untuk perlindungan layar.');
        setShieldActive(true);
      } else if (!timerRef.current) {
        setShieldActive(false);
      }
    };

    // Only apply window blur shield when running top-level (live site), not inside preview iframes
    const isTopLevelWindow = (() => {
      try {
        return window.self === window.top;
      } catch {
        return false;
      }
    })();

    const handleWindowBlur = () => {
      if (isTopLevelWindow) {
        setShieldReason('Layar dilindungi saat jendela tidak aktif.');
        setShieldActive(true);
      }
    };

    const handleWindowFocus = () => {
      if (isTopLevelWindow && !timerRef.current) {
        setShieldActive(false);
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('dragstart', handleDragStart);
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('dragstart', handleDragStart);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [disabled]);

  if (disabled || !shieldActive) return null;

  return (
    <div
      onClick={() => setShieldActive(false)}
      role="alert"
      aria-live="assertive"
      className="fixed inset-0 z-[9999] bg-[#6B1F2B]/95 backdrop-blur-2xl flex items-center justify-center p-6 text-center select-none cursor-pointer"
    >
      <div className="max-w-sm bg-[#FFF7E8] text-[#4A2525] rounded-3xl p-6 border-2 border-[#FFD84D] shadow-2xl space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#FCC4C4] text-[#6B1F2B] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-[#6B1F2B]">
          Konten Dilindungi — SobatBunda
        </h2>
        <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
          {shieldReason}
        </p>
        <p className="text-[11px] text-[#4A2525]/60">
          Klik di mana saja untuk kembali ke halaman.
        </p>
      </div>
    </div>
  );
};
