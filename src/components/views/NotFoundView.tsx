import React from 'react';
import { ArrowLeft, ShoppingBag, Home } from 'lucide-react';
import { Doodle } from '../ui/Doodle';

interface NotFoundViewProps {
  onNavigate: (href: string) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-[60vh] flex items-center justify-center">
      <div className="max-w-xl w-full mx-auto bg-[#FFFDF8] organic-panel p-8 sm:p-12 text-center shadow-xs border border-[#4A2525]/10 space-y-5">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#FFF6CC] mx-auto">
          <Doodle name="bowl" size={52} />
        </div>

        <p className="text-xs font-bold uppercase tracking-wider text-[#D9008B]">
          Halaman 404
        </p>

        <h1 className="heading-section text-[#6B1F2B]">
          Oops! Halaman Tidak Ditemukan
        </h1>

        <p className="text-sm sm:text-base text-[#4A2525]/80 leading-relaxed">
          Maaf Bunda, halaman yang Bunda tuju tidak tersedia atau tautannya sudah berubah. Yuk kembali ke halaman utama atau lihat pilihan produk MPASI SobatBunda.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="btn-playful w-full sm:w-auto px-6 py-3 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </a>
          <a
            href="/shop"
            onClick={(e) => handleLinkClick(e, '/shop')}
            className="btn-playful w-full sm:w-auto px-6 py-3 bg-[#BCE4F4] hover:bg-[#052C65] hover:text-white text-[#052C65] font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Belanja Semua Produk</span>
          </a>
        </div>

        <div className="pt-2">
          <a
            href="/artikel"
            onClick={(e) => handleLinkClick(e, '/artikel')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B1F2B] hover:text-[#D9008B] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Baca Blog &amp; Panduan MPASI SobatBunda</span>
          </a>
        </div>
      </div>
    </section>
  );
};
