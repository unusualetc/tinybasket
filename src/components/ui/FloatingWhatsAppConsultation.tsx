import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Sparkles, X } from 'lucide-react';
import { WhatsAppIcon } from './Icons';
import { getWhatsAppCheckoutUrl } from '../../lib/utils';

interface FloatingWhatsAppConsultationProps {
  onOpenAiConsultation?: () => void;
  showBackToTop: boolean;
  onBackToTop: () => void;
  isOverlayOpen?: boolean;
  isArticleDetail?: boolean;
}

const EXPAND_DELAY_MS = 2000;
const EXPANDED_PILL_ESTIMATED_WIDTH = 196;
const BUTTON_HEIGHT = 46;

export const FloatingWhatsAppConsultation: React.FC<
  FloatingWhatsAppConsultationProps
> = ({
  onOpenAiConsultation,
  showBackToTop,
  onBackToTop,
  isOverlayOpen = false,
  isArticleDetail = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isNarrowMobile, setIsNarrowMobile] = useState(false);

  const containerRef = useRef<HTMLElement | null>(null);
  const consultBtnRef = useRef<HTMLButtonElement | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const rafPendingRef = useRef(false);
  const isCompactRef = useRef(false);
  const menuOpenRef = useRef(false);

  const setCompactState = useCallback((nextCompact: boolean) => {
    if (isCompactRef.current !== nextCompact) {
      isCompactRef.current = nextCompact;
      setIsCompact(nextCompact);
    }
  }, []);

  // Evaluates once after scroll idle whether expanding the pill would collide with a CTA or form field
  const wouldOverlapImportantControl = useCallback((): boolean => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    const activeEl = document.activeElement as HTMLElement | null;
    if (
      activeEl &&
      (activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.tagName === 'SELECT' ||
        activeEl.isContentEditable)
    ) {
      return true;
    }

    const btn = consultBtnRef.current;
    if (!btn) return false;

    const btnRect = btn.getBoundingClientRect();
    const expandedRect = {
      top: btnRect.top - 4,
      bottom: btnRect.bottom + 4,
      right: btnRect.right,
      left: btnRect.right - EXPANDED_PILL_ESTIMATED_WIDTH,
    };

    const candidates = document.querySelectorAll<HTMLElement>(
      'main a, main button, main input, main textarea, main select, footer a, footer button'
    );

    for (let i = 0; i < candidates.length; i += 1) {
      const el = candidates[i];
      if (containerRef.current?.contains(el)) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;

      const overlaps =
        rect.right > expandedRect.left &&
        rect.left < expandedRect.right &&
        rect.bottom > expandedRect.top &&
        rect.top < expandedRect.bottom;

      if (overlaps) {
        return true;
      }
    }

    return false;
  }, []);

  const scheduleExpandCheck = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (menuOpenRef.current) return;

    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (menuOpenRef.current) return;
      if (!wouldOverlapImportantControl()) {
        setCompactState(false);
      } else {
        setCompactState(true);
      }
    }, EXPAND_DELAY_MS);
  }, [setCompactState, wouldOverlapImportantControl]);

  const prevMenuOpenRef = useRef(false);

  useEffect(() => {
    const wasOpen = prevMenuOpenRef.current;
    prevMenuOpenRef.current = menuOpen;
    menuOpenRef.current = menuOpen;
    if (menuOpen) {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      setCompactState(false);
    } else if (wasOpen) {
      scheduleExpandCheck();
    }
  }, [menuOpen, scheduleExpandCheck, setCompactState]);

  // Close consultation popover whenever any page modal/drawer opens
  useEffect(() => {
    if (isOverlayOpen && menuOpen) {
      setMenuOpen(false);
    }
  }, [isOverlayOpen, menuOpen]);

  // Track mobile viewport (< 640px) so article detail keeps the trigger compact 46px icon-only
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsNarrowMobile(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Adaptive scroll collapsing & 2,000 ms post-scroll expansion
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onScrollActivity = () => {
      if (rafPendingRef.current) return;
      rafPendingRef.current = true;
      window.requestAnimationFrame(() => {
        rafPendingRef.current = false;
        if (menuOpenRef.current) return;
        setCompactState(true);
        scheduleExpandCheck();
      });
    };

    window.addEventListener('scroll', onScrollActivity, {
      passive: true,
      capture: true,
    });
    window.addEventListener('touchmove', onScrollActivity, {
      passive: true,
      capture: true,
    });

    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      window.removeEventListener('scroll', onScrollActivity, { capture: true });
      window.removeEventListener('touchmove', onScrollActivity, {
        capture: true,
      });
    };
  }, [scheduleExpandCheck, setCompactState]);

  // Virtual keyboard & form focus detection so floating layer yields cleanly during typing
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkKeyboard = () => {
      const vv = window.visualViewport;
      const viewportShrunk = vv ? vv.height < window.innerHeight * 0.76 : false;
      const activeEl = document.activeElement as HTMLElement | null;
      const isTextFocused = Boolean(
        activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.tagName === 'SELECT' ||
            activeEl.isContentEditable)
      );
      setIsKeyboardOpen(viewportShrunk && isTextFocused);
      if (isTextFocused && !menuOpenRef.current) {
        setCompactState(true);
      }
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', checkKeyboard, { passive: true });
    window.addEventListener('focusin', checkKeyboard, { passive: true });
    window.addEventListener('focusout', checkKeyboard, { passive: true });

    return () => {
      vv?.removeEventListener('resize', checkKeyboard);
      window.removeEventListener('focusin', checkKeyboard);
      window.removeEventListener('focusout', checkKeyboard);
    };
  }, [setCompactState]);

  // Close menu on outside click or Escape key
  useEffect(() => {
    if (!menuOpen || typeof document === 'undefined') return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        consultBtnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, {
      passive: true,
    });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const consultationMessage = encodeURIComponent(
    'Halo Bunda Care SobatBunda, saya mau konsultasi rekomendasi varian MPASI yang cocok untuk si kecil saya (usia: ... bulan).'
  );
  const whatsappUrl = getWhatsAppCheckoutUrl(consultationMessage);

  const shouldHideFloatingLayer = isOverlayOpen || isKeyboardOpen;
  const isBackToTopVisible = showBackToTop && !menuOpen && !shouldHideFloatingLayer;
  const forceCompactOnMobileArticle = isArticleDetail && isNarrowMobile && !menuOpen;
  const isButtonExpanded = menuOpen || (!isCompact && !forceCompactOnMobileArticle);

  return (
    <aside
      ref={containerRef}
      aria-label="Navigasi cepat dan konsultasi MPASI"
      style={{
        bottom:
          isArticleDetail && isNarrowMobile
            ? 'calc(0.75rem + env(safe-area-inset-bottom, 0px))'
            : 'calc(1rem + env(safe-area-inset-bottom, 0px))',
      }}
      className={`fixed z-40 max-w-[calc(100vw-1.5rem)] flex flex-col items-end transition-opacity duration-200 pointer-events-none ${
        isArticleDetail ? 'right-3 sm:right-6' : 'right-3.5 sm:right-6'
      } ${shouldHideFloatingLayer ? 'opacity-0' : 'opacity-100'}`}
    >
      {/* Back to Top Button — Fixed right-aligned above consultation button when menu is closed */}
      <div
        aria-hidden={!isBackToTopVisible}
        className={`${isArticleDetail ? 'mb-2.5 sm:mb-3' : 'mb-3'} z-10 transition-all duration-200 ${
          isBackToTopVisible
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-2 scale-90 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onBackToTop}
          tabIndex={isBackToTopVisible ? 0 : -1}
          aria-label="Kembali ke atas halaman"
          title="Kembali ke atas"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFD84D] hover:bg-[#6B1F2B] text-[#6B1F2B] hover:text-white border-2 border-[#6B1F2B] flex items-center justify-center shadow-lg transition-colors duration-150 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5 stroke-[2.6]" />
        </button>
      </div>

      {/* Shared Anchor Container strictly pairing Consultation Popover + Trigger Button */}
      <div className="relative z-20 flex flex-col items-end">
        {/* Anchored Consultation Popover — Exactly 10px above trigger (bottom-full mb-2.5), flush right (right-0) */}
        {menuOpen && !shouldHideFloatingLayer && (
          <div
            id="sobat-consultation-panel"
            role="dialog"
            aria-label="Pilihan Konsultasi MPASI"
            style={{
              maxHeight:
                'calc(100dvh - 104px - env(safe-area-inset-bottom, 0px))',
            }}
            className="pointer-events-auto absolute bottom-full right-0 mb-2.5 w-[min(16.5rem,calc(100vw-1.75rem))] bg-[#FFFDF8] border-2 border-[#6B1F2B] rounded-3xl p-3.5 shadow-2xl space-y-2 overflow-y-auto sobat-consult-panel-enter"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#4A2525]/10 px-1">
              <span className="font-display text-xs font-bold text-[#6B1F2B]">
                Konsultasi MPASI Si Kecil
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu konsultasi"
                className="min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center text-[#4A2525]/70 hover:text-[#6B1F2B] hover:bg-[#FFF7E8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAiConsultation?.();
              }}
              className="w-full p-2.5 rounded-2xl bg-[#FFF7E8] hover:bg-[#FCC4C4]/50 border border-[#4A2525]/8 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-[#D9008B] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="font-display text-xs font-bold text-[#6B1F2B]">
                  Tanya Konselor AI
                </p>
                <p className="text-[10px] text-[#4A2525]/75">
                  Solusi cepat GTM, BB &amp; tekstur
                </p>
              </div>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="w-full p-2.5 rounded-2xl bg-[#1F9D4F] hover:bg-[#198240] text-white flex items-center gap-2.5 text-left transition-colors cursor-pointer"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-display text-xs font-bold leading-tight">
                  Chat WhatsApp Bunda Care
                </p>
                <p className="text-[10px] text-white/95">
                  Konsultasi langsung dengan tim kami
                </p>
              </div>
            </a>
          </div>
        )}

        {/* Adaptive Konsultasi MPASI / Tutup Konsultasi Trigger Button — Constant 46px height */}
        <button
          ref={consultBtnRef}
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={
            menuOpen ? 'Tutup menu konsultasi MPASI' : 'Buka menu konsultasi MPASI'
          }
          aria-expanded={menuOpen}
          aria-controls="sobat-consultation-panel"
          style={{ height: `${BUTTON_HEIGHT}px` }}
          className={`pointer-events-auto inline-flex items-center justify-center rounded-full bg-[#6B1F2B] hover:bg-[#D9008B] text-white shadow-xl border-2 border-white overflow-hidden cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isButtonExpanded
              ? 'min-w-[46px] max-w-[215px] px-4 gap-2'
              : 'w-[46px] min-w-[46px] max-w-[46px] px-0 gap-0'
          }`}
        >
          {menuOpen ? (
            <X className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFD84D] shrink-0" aria-hidden="true" />
          ) : (
            <Sparkles className="w-5 h-5 text-[#FFD84D] shrink-0" aria-hidden="true" />
          )}
          <span
            className={`font-display text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isButtonExpanded
                ? 'max-w-[160px] opacity-100'
                : 'max-w-0 opacity-0'
            }`}
          >
            {menuOpen ? 'Tutup Konsultasi' : 'Konsultasi MPASI'}
          </span>
        </button>
      </div>
    </aside>
  );
};
