import React, { useState } from 'react';
import { X, Sparkles, MessageCircle, Calculator, ChevronUp, Bot } from 'lucide-react';
import { WhatsAppIcon } from './Icons';
import { getWhatsAppCheckoutUrl } from '../../lib/utils';

interface FloatingWhatsAppConsultationProps {
  onOpenAiConsultation?: () => void;
  onOpenQuiz?: () => void;
  onOpenCalculator?: () => void;
}

export const FloatingWhatsAppConsultation: React.FC<FloatingWhatsAppConsultationProps> = ({
  onOpenAiConsultation,
  onOpenQuiz,
  onOpenCalculator,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [bubbleDismissed, setBubbleDismissed] = useState(false);

  const consultationMessage = encodeURIComponent(
    'Halo Mama Care Teman Mama, saya mau konsultasi rekomendasi varian MPASI yang cocok untuk si kecil saya (usia: ... bulan).'
  );
  const whatsappUrl = getWhatsAppCheckoutUrl(consultationMessage);

  return (
    <aside
      aria-label="Menu Bantuan & Konsultasi MPASI"
      className="fixed bottom-4 right-3.5 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5 pointer-events-auto"
    >
      {/* Speech Prompt Bubble */}
      {!bubbleDismissed && !menuOpen && (
        <div className="relative max-w-[270px] bg-[#FFFDF8] border-2 border-[#6B1F2B] rounded-2xl p-3 shadow-xl transform transition-all duration-200 animate-in fade-in slide-in-from-bottom-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBubbleDismissed(true);
            }}
            aria-label="Tutup pesan konsultasi"
            className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-[#6B1F2B] text-white flex items-center justify-center text-xs hover:bg-[#D9008B] transition-colors cursor-pointer shadow-xs"
          >
            <X className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              setBubbleDismissed(true);
              setMenuOpen(true);
            }}
            className="block text-left group cursor-pointer w-full"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#D9008B] mb-0.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Mama Care & Konselor Gizi</span>
            </div>
            <p className="text-xs text-[#4A2525] font-medium leading-snug group-hover:text-[#6B1F2B]">
              Bingung pilih varian atau si kecil lagi GTM? Klik untuk <strong>konsultasi cerdas</strong> &amp; kuis MPASI!
            </p>
          </button>

          {/* Tiny Speech Bubble Tail */}
          <div className="absolute -bottom-1.5 right-6 w-3 h-3 bg-[#FFFDF8] border-r-2 border-b-2 border-[#6B1F2B] transform rotate-45" />
        </div>
      )}

      {/* Floating Action Menu Popover */}
      {menuOpen && (
        <div className="bg-[#FFFDF8] border-2 border-[#6B1F2B] rounded-3xl p-3.5 shadow-2xl w-64 space-y-2 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-[#4A2525]/10 px-1">
            <span className="font-display text-xs font-bold text-[#6B1F2B]">
              Pusat Panduan Mama
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="text-[#4A2525]/60 hover:text-[#4A2525]"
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
                Solusi cepat GTM, BB & tekstur
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenQuiz?.();
            }}
            className="w-full p-2.5 rounded-2xl bg-[#FFF7E8] hover:bg-[#FFD84D]/40 border border-[#4A2525]/8 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-[#FFD84D] text-[#4A2525] flex items-center justify-center shrink-0 font-bold text-xs">
              ✦
            </div>
            <div>
              <p className="font-display text-xs font-bold text-[#6B1F2B]">
                Kuis Cari Varian MPASI
              </p>
              <p className="text-[10px] text-[#4A2525]/75">
                Rekomendasi pas dalam 30 detik
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenCalculator?.();
            }}
            className="w-full p-2.5 rounded-2xl bg-[#FFF7E8] hover:bg-[#BCE4F4]/50 border border-[#4A2525]/8 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-[#052C65] text-white flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <p className="font-display text-xs font-bold text-[#6B1F2B]">
                Kalkulator Nutrisi Mangkuk
              </p>
              <p className="text-[10px] text-[#4A2525]/75">
                Cek asupan gizi harian si kecil
              </p>
            </div>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="w-full p-2.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebd5b] text-white flex items-center gap-2.5 text-left transition-colors cursor-pointer"
          >
            <WhatsAppIcon className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-display text-xs font-bold leading-tight">
                Chat WhatsApp Mama Care
              </p>
              <p className="text-[10px] text-white/90">
                Terhubung langsung via WA
              </p>
            </div>
          </a>
        </div>
      )}

      {/* Main Trigger Pill Button */}
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Buka menu panduan & konsultasi MPASI"
        className="group inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-[#6B1F2B] hover:bg-[#D9008B] text-white shadow-xl hover:shadow-2xl border-2 border-white transition-all duration-200 hover:scale-105 cursor-pointer"
      >
        <span className="relative flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-[#FFD84D]" />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#25D366] animate-ping" />
        </span>
        <div className="flex flex-col text-left">
          <span className="font-display text-xs sm:text-sm font-bold leading-tight">
            Konsultasi & Kuis MPASI
          </span>
          <span className="hidden sm:inline text-[10px] text-white/90 leading-none">
            Panduan Gizi &amp; Varian Si Kecil
          </span>
        </div>
      </button>
    </aside>
  );
};
