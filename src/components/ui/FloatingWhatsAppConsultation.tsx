import React, { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { WhatsAppIcon } from './Icons';
import { getWhatsAppCheckoutUrl } from '../../lib/utils';

export const FloatingWhatsAppConsultation: React.FC = () => {
  const [bubbleDismissed, setBubbleDismissed] = useState(false);

  const consultationMessage = encodeURIComponent(
    'Halo Bunda Care SobatBunda, saya mau konsultasi rekomendasi varian MPASI yang cocok untuk si kecil saya (usia: ... bulan).'
  );
  const whatsappUrl = getWhatsAppCheckoutUrl(consultationMessage);

  return (
    <aside
      aria-label="Konsultasi MPASI via WhatsApp"
      className="fixed bottom-4 right-3.5 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2 pointer-events-auto"
    >
      {/* Playful Consultation Prompt Speech Bubble */}
      {!bubbleDismissed && (
        <div className="relative max-w-[260px] sm:max-w-[290px] bg-[#FFFDF8] border-2 border-[#6B1F2B] rounded-2xl p-3 shadow-lg transform transition-all duration-200 animate-in fade-in slide-in-from-bottom-2">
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

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block group cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#D9008B] mb-1">
              <Sparkles className="w-3 h-3" />
              <span>Bunda Care Surakarta</span>
            </div>
            <p className="text-xs text-[#4A2525] font-medium leading-snug group-hover:text-[#6B1F2B]">
              Bingung pilih varian untuk si kecil? Yuk, <strong>konsultasi gratis</strong> seputar MPASI di sini!
            </p>
          </a>

          {/* Tiny Speech Bubble Tail */}
          <div className="absolute -bottom-1.5 right-6 w-3 h-3 bg-[#FFFDF8] border-r-2 border-b-2 border-[#6B1F2B] transform rotate-45" />
        </div>
      )}

      {/* Main WhatsApp Floating Pill Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat WhatsApp Bunda Care SobatBunda"
        className="group inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-[#25D366] hover:bg-[#1ebd5b] text-white shadow-xl hover:shadow-2xl border-2 border-white transition-all duration-200 hover:scale-105 cursor-pointer"
      >
        <span className="relative flex items-center justify-center">
          <WhatsAppIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FFD84D] animate-ping" />
        </span>
        <div className="flex flex-col text-left">
          <span className="font-display text-xs sm:text-sm font-bold leading-tight drop-shadow-2xs">
            Konsultasi MPASI
          </span>
          <span className="hidden sm:inline text-[10px] text-white/90 leading-none">
            Online · Balas Cepat
          </span>
        </div>
      </a>
    </aside>
  );
};
