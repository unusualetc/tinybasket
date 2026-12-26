import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';
import { WaveDivider } from './WaveDivider';

interface FooterProps {
  onNavigate: (href: string) => void;
}

interface FooterLinkItem {
  label: string;
  href: string;
}

interface FooterNavGroup {
  id: 'belanja' | 'blog' | 'bantuan';
  title: string;
  colSpanClass: string;
  links: FooterLinkItem[];
}

const FOOTER_NAV_GROUPS: FooterNavGroup[] = [
  {
    id: 'belanja',
    title: 'belanja',
    colSpanClass: 'lg:col-span-3',
    links: [
      { label: 'Beranda', href: '/' },
      { label: 'Semua Produk (12 Varian)', href: '/shop' },
      { label: 'Kremesan Bayi (10 Varian)', href: '/shop/kremesan' },
      { label: 'Abon SobatBunda (2 Varian)', href: '/shop/abon' },
      { label: 'Paket Pilihan Bunda', href: '/shop/paket' },
    ],
  },
  {
    id: 'blog',
    title: 'blog',
    colSpanClass: 'lg:col-span-3',
    links: [
      { label: 'Semua Artikel Blog', href: '/artikel' },
      { label: 'Ide Resep MPASI', href: '/artikel?kategori=Resep+MPASI' },
      { label: 'Tips Makan Si Kecil', href: '/artikel?kategori=Tips+Bunda' },
      { label: 'Filosofi SobatBunda', href: '/filosofi' },
      { label: 'Yang Kami Lakukan Dengan Serius', href: '/yang-kami-lakukan' },
    ],
  },
  {
    id: 'bantuan',
    title: 'bantuan',
    colSpanClass: 'lg:col-span-2',
    links: [
      { label: 'Tanya Jawab (FAQ)', href: '/faq' },
      { label: 'Hubungi Kami', href: '/kontak' },
      { label: 'Info Pengiriman', href: '/faq#pengiriman' },
      { label: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
    ],
  },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  // Default collapsed on mobile (< md); desktop always displays multi-column layout via md: utilities
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const linkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <footer className="relative text-white">
      {/* Top Magenta Strip (Continuous Running Text Marquee) */}
      <div
        style={{ backgroundColor: 'var(--color-magenta)' }}
        className="w-full max-w-full py-2.5 text-xs sm:text-sm font-medium marquee-container"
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
      <div
        style={{ backgroundColor: 'var(--color-purple)' }}
        className="pt-9 pb-12 md:pt-14 md:pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      >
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

        <div className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 md:gap-10 relative z-10">
          {/* Column 1: SobatBunda Logo & Warm Brand Statement (Always Visible) */}
          <div className="lg:col-span-4 space-y-3 md:space-y-4">
            <a
              href="/"
              onClick={(e) => linkClick(e, '/')}
              className="inline-flex items-center gap-2.5 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight"
            >
              <Doodle name="baby-head" size={40} className="shrink-0" />
              <span>SobatBunda</span>
            </a>
            <p className="text-xs sm:text-sm md:text-[15px] text-white/90 leading-relaxed max-w-sm">
              Menemani perjalanan MPASI si kecil agar setiap waktu makan terasa lebih hangat, praktis, dan menyenangkan.
            </p>
          </div>

          {/* Columns 2-4: Accessible Collapsed Accordion on Mobile (< md), Preserved Multi-Column Nav on Tablet/Desktop */}
          <div className="md:contents divide-y divide-white/15 border-y border-white/15 md:border-y-0 md:divide-y-0">
            {FOOTER_NAV_GROUPS.map((group) => {
              const isOpen = Boolean(openGroups[group.id]);
              const panelId = `footer-nav-panel-${group.id}`;

              return (
                <nav
                  key={group.id}
                  aria-label={`Navigasi ${group.title}`}
                  className={`${group.colSpanClass} md:space-y-3`}
                >
                  {/* Mobile Accordion Button */}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleGroup(group.id)}
                    className="md:hidden w-full min-h-[44px] py-2 flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD84D] rounded-lg"
                  >
                    <span className="font-display text-lg font-bold text-[#FFD84D]">
                      {group.title}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#FFD84D] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Tablet / Desktop Heading */}
                  <h2 className="hidden md:block font-display text-xl text-[#FFD84D]">
                    {group.title}
                  </h2>

                  {/* Collapsible Links Container (Default collapsed on mobile, always open on md+) */}
                  <div
                    id={panelId}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out md:grid-rows-[1fr] md:opacity-100 md:visible ${
                      isOpen
                        ? 'grid-rows-[1fr] opacity-100 visible pb-3 md:pb-0'
                        : 'grid-rows-[0fr] opacity-0 invisible'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <ul className="space-y-2 text-sm pt-0.5 md:pt-0">
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <a
                              href={link.href}
                              onClick={(e) => linkClick(e, link.href)}
                              className="inline-block py-0.5 text-white/90 hover:text-[#FFD84D] hover:underline transition-colors"
                            >
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </nav>
              );
            })}
          </div>
        </div>
      </div>

      {/* Wavy Transition into Cream Bottom Legal & Social Strip */}
      <WaveDivider fill="#FFF7E8" bg="#8E00C8" variant="gentle" className="relative z-0" />

      <div
        style={{ backgroundColor: 'var(--color-cream)' }}
        className="relative z-10 text-[#4A2525] pt-5 sm:pt-4 pb-10 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-[1240px] mx-auto flex flex-col items-center gap-5 sm:gap-6">
          {/* Playful Center Sticker Emblem */}
          <div className="relative z-20 -mt-12 sticker-badge bg-[#052C65] text-white px-6 py-4 text-center border-4 border-[#FCC4C4]">
            <div className="flex items-center justify-center gap-1.5 mb-0.5">
              <Doodle name="heart" size={18} />
              <span className="font-display text-sm text-[#FFD84D]">teman makan</span>
            </div>
            <p className="font-display text-base leading-tight">
              si kecil &amp; Bunda!
            </p>
          </div>

          {/* Social Links & WhatsApp Bunda Care (Always Visible) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full">
            <a
              href={siteConfig.socialLinks.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-playful min-h-[42px] max-w-full px-4 py-2 bg-[#052C65] text-white text-xs font-bold hover:bg-[#FF8A00] hover:text-white transition-all inline-flex items-center text-center"
            >
              TikTok: {siteConfig.contact.tiktok}
            </a>
            <a
              href={siteConfig.socialLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-playful min-h-[42px] max-w-full px-4 py-2 bg-[#25D366] text-[#052C65] text-xs font-bold hover:bg-[#128C7E] hover:text-white transition-all shadow-xs inline-flex items-center text-center"
            >
              WhatsApp Bunda Care: {siteConfig.contact.whatsapp}
            </a>
          </div>

          {/* Bottom Legal Links (Always Visible) */}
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

          <p className="text-xs text-[#4A2525]/70 text-center">
            Hak Cipta &copy; {new Date().getFullYear()} {siteConfig.brandName}.{' '}
            {siteConfig.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
};
