import React from 'react';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';
import { WaveDivider } from './WaveDivider';

interface FooterProps {
  onNavigate: (href: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const linkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <footer className="relative text-white">
      {/* Top Magenta Strip (Continuous Running Text Marquee) */}
      <div
        style={{ backgroundColor: 'var(--color-magenta)' }}
        className="w-full py-2.5 text-xs sm:text-sm font-medium marquee-container"
      >
        <div className="marquee-track">
          {[0, 1].map((dupIndex) => (
            <div key={dupIndex} className="inline-flex items-center shrink-0">
              {[0, 1, 2, 3].map((itemIdx) => (
                <React.Fragment key={itemIdx}>
                  <span className="mx-8 sm:mx-12">{siteConfig.announcementText}</span>
                  <span className="text-[#FFD84D] font-bold" aria-hidden="true">
                    ✦
                  </span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Main Deep Purple Brand Footer */}
      <div style={{ backgroundColor: 'var(--color-purple)' }} className="pt-14 pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Well-spaced Floating Food Doodles in Footer (Far apart, diagonal balance) */}
        <Doodle
          name="fish"
          size={54}
          className="block scale-75 sm:scale-100 absolute top-4 right-4 lg:top-6 lg:right-12 rotate-12 opacity-80"
        />
        <Doodle
          name="carrot"
          size={52}
          className="block scale-75 sm:scale-100 absolute bottom-4 left-4 lg:bottom-6 lg:left-12 -rotate-12 opacity-75"
        />

        <div className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 relative z-10">
          {/* Column 1: SobatBunda Logo & Warm Brand Statement */}
          <div className="lg:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => linkClick(e, '/')}
              className="inline-flex items-center gap-2.5 font-display text-3xl font-bold text-white tracking-tight"
            >
              <Doodle name="baby-head" size={40} className="shrink-0" />
              <span>SobatBunda</span>
            </a>
            <p className="text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-sm">
              Di SobatBunda, kami ingin menemani Bunda di setiap perjalanan MPASI si kecil—agar waktu makan di rumah terasa lebih hangat, praktis, dan menyenangkan setiap harinya.
            </p>
          </div>

          {/* Column 2: Belanja */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="font-display text-xl text-[#FFD84D]">belanja</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/"
                  onClick={(e) => linkClick(e, '/')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Beranda
                </a>
              </li>
              <li>
                <a
                  href="/shop"
                  onClick={(e) => linkClick(e, '/shop')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Semua Produk (12 Varian)
                </a>
              </li>
              <li>
                <a
                  href="/shop/kremesan"
                  onClick={(e) => linkClick(e, '/shop/kremesan')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Kremesan Bayi (10 Varian)
                </a>
              </li>
              <li>
                <a
                  href="/shop/abon"
                  onClick={(e) => linkClick(e, '/shop/abon')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Abon SobatBunda (2 Varian)
                </a>
              </li>
              <li>
                <a
                  href="/shop/paket"
                  onClick={(e) => linkClick(e, '/shop/paket')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Paket Pilihan Bunda
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Blog */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="font-display text-xl text-[#FFD84D]">blog</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/artikel"
                  onClick={(e) => linkClick(e, '/artikel')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Semua Artikel Blog
                </a>
              </li>
              <li>
                <a
                  href="/artikel?kategori=Resep+MPASI"
                  onClick={(e) => linkClick(e, '/artikel?kategori=Resep+MPASI')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Ide Resep MPASI
                </a>
              </li>
              <li>
                <a
                  href="/artikel?kategori=Tips+Bunda"
                  onClick={(e) => linkClick(e, '/artikel?kategori=Tips+Bunda')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Tips Makan Si Kecil
                </a>
              </li>
              <li>
                <a
                  href="/filosofi"
                  onClick={(e) => linkClick(e, '/filosofi')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Filosofi SobatBunda
                </a>
              </li>
              <li>
                <a
                  href="/yang-kami-lakukan"
                  onClick={(e) => linkClick(e, '/yang-kami-lakukan')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Yang Kami Lakukan Dengan Serius
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Bantuan */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="font-display text-xl text-[#FFD84D]">bantuan</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/faq"
                  onClick={(e) => linkClick(e, '/faq')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Tanya Jawab (FAQ)
                </a>
              </li>
              <li>
                <a
                  href="/kontak"
                  onClick={(e) => linkClick(e, '/kontak')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Hubungi Kami
                </a>
              </li>
              <li>
                <a
                  href="/faq#pengiriman"
                  onClick={(e) => linkClick(e, '/faq#pengiriman')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Info Pengiriman
                </a>
              </li>
              <li>
                <a
                  href="/kebijakan-privasi"
                  onClick={(e) => linkClick(e, '/kebijakan-privasi')}
                  className="text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                >
                  Kebijakan Privasi
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Wavy Transition into Cream Bottom Legal & Social Strip (Just like the reference footer) */}
      <WaveDivider fill="#FFF7E8" bg="#8E00C8" variant="gentle" />

      <div
        style={{ backgroundColor: 'var(--color-cream)' }}
        className="text-[#4A2525] pt-4 pb-10 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-[1240px] mx-auto flex flex-col items-center gap-6">
          {/* Playful Center Sticker Emblem */}
          <div className="-mt-12 sticker-badge bg-[#052C65] text-white px-6 py-4 text-center border-4 border-[#FCC4C4]">
            <div className="flex items-center justify-center gap-1.5 mb-0.5">
              <Doodle name="heart" size={18} />
              <span className="font-display text-sm text-[#FFD84D]">teman makan</span>
            </div>
            <p className="font-display text-base leading-tight">
              si kecil &amp; Bunda!
            </p>
          </div>

          {/* Social Links Row */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={siteConfig.socialLinks.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-playful px-4 py-2 bg-[#052C65] text-white text-xs font-bold hover:bg-[#FF8A00] hover:text-white transition-all"
            >
              TikTok: {siteConfig.contact.tiktok}
            </a>
            <a
              href={siteConfig.socialLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-playful px-4 py-2 bg-[#25D366] text-[#052C65] text-xs font-bold hover:bg-[#128C7E] hover:text-white transition-all shadow-xs"
            >
              WhatsApp Bunda Care: {siteConfig.contact.whatsapp}
            </a>
          </div>

          {/* Bottom Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#4A2525]/80">
            <a
              href="/syarat-ketentuan"
              onClick={(e) => linkClick(e, '/syarat-ketentuan')}
              className="hover:text-[#D9008B] hover:underline"
            >
              Syarat &amp; Ketentuan
            </a>
            <span aria-hidden="true">|</span>
            <a
              href="/kebijakan-privasi"
              onClick={(e) => linkClick(e, '/kebijakan-privasi')}
              className="hover:text-[#D9008B] hover:underline"
            >
              Kebijakan Privasi
            </a>
            <span aria-hidden="true">|</span>
            <a
              href="/faq#pengiriman"
              onClick={(e) => linkClick(e, '/faq#pengiriman')}
              className="hover:text-[#D9008B] hover:underline"
            >
              Kebijakan Pengiriman
            </a>
            <span aria-hidden="true">|</span>
            <a
              href="/kontak"
              onClick={(e) => linkClick(e, '/kontak')}
              className="hover:text-[#D9008B] hover:underline"
            >
              Hubungi SobatBunda
            </a>
          </div>

          <p className="text-xs text-[#4A2525]/65 text-center">
            Hak Cipta &copy; {new Date().getFullYear()} {siteConfig.brandName}. Menemani Bunda di setiap perjalanan MPASI si kecil.
          </p>
        </div>
      </div>
    </footer>
  );
};
