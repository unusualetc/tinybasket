import React, { useState, useEffect } from 'react';
import { Search, ShoppingBag, Menu, X, ChevronDown, ArrowRight, Sparkles, Calculator, Heart } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { navigationConfig } from '../../data/navigation';
import { Doodle } from './Doodle';

interface HeaderProps {
  currentPath: string;
  onNavigate: (href: string) => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
  cartCount: number;
  favoritesCount?: number;
  onOpenAiConsultation?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  onNavigate,
  onOpenSearch,
  onOpenCart,
  cartCount,
  favoritesCount = 0,
  onOpenAiConsultation,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMobileAccordion, setOpenMobileAccordion] = useState<string | null>('Belanja');

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpenDesktopMenu(null);
    setMobileMenuOpen(false);
    onNavigate(href);
  };

  const isCompactMobileArticle = currentPath.startsWith('/artikel/');

  return (
    <div data-site-header="true" className="sticky top-0 z-40 w-full">
      {/* Top Announcement Bar (Magenta, Continuous Running Text Marquee) */}
      <div
        style={{ backgroundColor: 'var(--color-magenta)' }}
        className={`w-full max-w-full text-white font-medium tracking-tight marquee-container ${
          isCompactMobileArticle
            ? 'h-6 flex items-center text-[11px] sm:h-auto sm:block sm:py-2 sm:text-sm'
            : 'text-xs sm:text-sm py-2'
        }`}
      >
        <div className="marquee-track">
          {[0, 1].map((dupIndex) => (
            <div key={dupIndex} className="inline-flex items-center shrink-0">
              {[0, 1, 2, 3].map((itemIdx) => (
                <React.Fragment key={itemIdx}>
                  <span className="mx-8 sm:mx-12">
                    {siteConfig.announcementText}
                  </span>
                  <span className="text-[#FFD84D] font-bold" aria-hidden="true">
                    ✦
                  </span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Main Navigation Header */}
      <header
        style={{
          backgroundColor: isScrolled ? 'rgba(255, 247, 232, 0.96)' : 'var(--color-cream)',
        }}
        className={`w-full transition-shadow duration-150 ${
          isScrolled ? 'shadow-sm backdrop-blur-md border-b border-[#4A2525]/10' : ''
        }`}
        onMouseLeave={() => setOpenDesktopMenu(null)}
      >
        <div
          className={`max-w-[1240px] mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-1.5 sm:gap-4 min-w-0 ${
            isCompactMobileArticle ? 'h-12 sm:h-20' : 'h-16 sm:h-20'
          }`}
        >
          {/* Zone 1: Brand Wordmark + Custom Baby Head Icon */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label="SobatBunda Beranda"
            className={`font-display font-bold tracking-tight text-[#6B1F2B] min-w-0 shrink flex items-center gap-1.5 sm:gap-2 group ${
              isCompactMobileArticle
                ? 'text-base min-[360px]:text-lg sm:text-3xl'
                : 'text-lg min-[360px]:text-xl sm:text-3xl'
            }`}
          >
            <Doodle
              name="baby-head"
              size={38}
              className={`shrink-0 group-hover:scale-105 transition-transform duration-150 ${
                isCompactMobileArticle
                  ? 'w-6 h-6 sm:w-[38px] sm:h-[38px]'
                  : 'w-7 h-7 min-[360px]:w-8 min-[360px]:h-8 sm:w-[38px] sm:h-[38px]'
              }`}
            />
            <span className="truncate">SobatBunda</span>
          </a>

          {/* Zone 2: Center Navigation Links (5 links, clean typography with subtle hover underline) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-7"
          >
            {navigationConfig.map((item) => {
              const isActive =
                currentPath === item.href ||
                (item.href !== '/' && currentPath.startsWith(item.href));
              const isDropdownOpen = openDesktopMenu === item.label;

              return (
                <div
                  key={item.label}
                  className="relative py-2"
                  onMouseEnter={() =>
                    setOpenDesktopMenu(item.children ? item.label : null)
                  }
                >
                  <a
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.href)}
                    aria-expanded={isDropdownOpen}
                    className={`inline-flex items-center gap-1.5 text-[15px] font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#D9008B] underline decoration-2 underline-offset-4'
                        : 'text-[#4A2525] hover:text-[#6B1F2B] hover:underline decoration-2 underline-offset-4'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.children && (
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${
                          isDropdownOpen ? 'rotate-180 text-[#D9008B]' : 'opacity-70'
                        }`}
                      />
                    )}
                  </a>
                </div>
              );
            })}
          </nav>

          {/* Zone 3: Primary Actions (Search + Wishlist + Cart + Mobile Hamburger) */}
          <div className="flex items-center gap-0.5 min-[360px]:gap-1.5 sm:gap-2.5 shrink-0">

            {onOpenAiConsultation && (
              <button
                type="button"
                onClick={onOpenAiConsultation}
                aria-label="Konsultasi MPASI dengan AI"
                title="Tanya Konselor AI SobatBunda"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCC4C4]/60 hover:bg-[#FCC4C4] text-[#6B1F2B] border border-[#D9008B]/30 text-xs font-bold transition-all cursor-pointer hover:scale-105"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D9008B]" />
                <span>Konselor AI</span>
              </button>
            )}

            {favoritesCount > 0 && (
              <a
                href="/shop?favorit=true"
                onClick={(e) => handleLinkClick(e, '/shop?favorit=true')}
                aria-label={`Produk Favorit (${favoritesCount})`}
                title="Lihat Produk Favorit yang Disimpan"
                className="relative w-8 h-8 min-[360px]:w-9 min-[360px]:h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#E94B35] hover:bg-[#FCC4C4]/50 transition-colors cursor-pointer shrink-0"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5 fill-[#E94B35]" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#6B1F2B] text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                  {favoritesCount}
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Cari produk atau artikel MPASI"
              className="w-8 h-8 min-[360px]:w-9 min-[360px]:h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#4A2525] hover:bg-[#4A2525]/8 transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Tas Belanja SobatBunda (${cartCount} item)`}
              className="btn-playful px-2.5 min-[360px]:px-3 sm:px-4 py-1.5 sm:py-2 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-xs sm:text-sm font-semibold inline-flex items-center gap-1 sm:gap-2 whitespace-nowrap cursor-pointer shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Tas Bunda</span>
              <span className="tabular-nums font-bold">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-8 h-8 min-[360px]:w-9 min-[360px]:h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#4A2525] hover:bg-[#4A2525]/8 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
            </button>
          </div>
        </div>

        {/* Desktop Mega-Menu Dropdown */}
        {openDesktopMenu && (
          <div
            onMouseEnter={() => setOpenDesktopMenu(openDesktopMenu)}
            onMouseLeave={() => setOpenDesktopMenu(null)}
            className="hidden lg:block w-full bg-[#FFFDF8] border-t border-b border-[#4A2525]/10 shadow-lg"
          >
            {navigationConfig
              .filter((nav) => nav.label === openDesktopMenu && nav.children)
              .map((activeNav) => (
                <div
                  key={activeNav.label}
                  className="max-w-[1240px] mx-auto px-8 py-7 grid grid-cols-12 gap-8 items-center"
                >
                  {/* Left Editorial Callout in Mega Menu */}
                  <div className="col-span-4 bg-[#FFF7E8] p-6 organic-card relative overflow-hidden">
                    <div className="relative z-10">
                      <p className="font-display text-xl text-[#6B1F2B] mb-2">
                        {activeNav.label}
                      </p>
                      <p className="text-sm text-[#4A2525]/80 leading-relaxed mb-4">
                        {activeNav.description}
                      </p>
                      <a
                        href={activeNav.href}
                        onClick={(e) => handleLinkClick(e, activeNav.href)}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D9008B] hover:underline whitespace-nowrap"
                      >
                        <span>Lihat Semua {activeNav.label}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>
                    <Doodle
                      name="star"
                      size={44}
                      className="absolute -bottom-2 -right-2 opacity-60"
                    />
                  </div>

                  {/* Right Menu Links Grid */}
                  <div className="col-span-8 grid grid-cols-2 gap-4">
                    {activeNav.children?.map((child) => (
                      <a
                        key={child.label}
                        href={child.href}
                        onClick={(e) => handleLinkClick(e, child.href)}
                        className="group p-4 rounded-2xl hover:bg-[#FFF7E8] transition-colors flex items-start gap-3.5"
                      >
                        <div className="w-11 h-11 rounded-2xl bg-[#BCE4F4]/45 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Doodle name={child.doodle || 'spoon'} size={30} />
                        </div>
                        <div>
                          <div className="font-display text-base font-semibold text-[#4A2525] group-hover:text-[#D9008B] transition-colors">
                            {child.label}
                          </div>
                          <p className="text-xs text-[#4A2525]/75 leading-relaxed mt-0.5">
                            {child.description}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </header>

      {/* Mobile Drawer Menu with Accordion Categories */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Mobile"
          className={`lg:hidden fixed inset-x-0 bottom-0 bg-[#FFF7E8] z-50 overflow-y-auto px-5 py-6 border-t border-[#4A2525]/10 ${
            isCompactMobileArticle ? 'top-[72px] sm:top-[116px]' : 'top-[96px]'
          }`}
        >
          <div className="max-w-lg mx-auto space-y-3">
            {navigationConfig.map((item) => {
              const isExpanded = openMobileAccordion === item.label;
              return (
                <div
                  key={item.label}
                  className="bg-[#FFFDF8] rounded-2xl border border-[#4A2525]/10 overflow-hidden"
                >
                  <div className="flex items-center justify-between px-4 py-3.5">
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className="font-display text-lg font-bold text-[#6B1F2B]"
                    >
                      {item.label}
                    </a>
                    {item.children && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMobileAccordion(isExpanded ? null : item.label)
                        }
                        aria-label={`Buka sub-menu ${item.label}`}
                        className="p-2 text-[#4A2525]"
                      >
                        <ChevronDown
                          className={`w-5 h-5 transition-transform ${
                            isExpanded ? 'rotate-180 text-[#D9008B]' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {item.children && isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-1.5 space-y-1 border-t border-[#4A2525]/8">
                      {item.children.map((child) => (
                        <a
                          key={child.label}
                          href={child.href}
                          onClick={(e) => handleLinkClick(e, child.href)}
                          className="flex items-center gap-3 py-2 px-2.5 rounded-xl hover:bg-[#FFF7E8] transition-colors"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#FFF7E8] flex items-center justify-center shrink-0">
                            <Doodle name={child.doodle || 'star'} size={20} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-[#4A2525] leading-tight">
                              {child.label}
                            </div>
                            <div className="text-[11px] text-[#4A2525]/65 truncate mt-0.5">
                              {child.description}
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-3 flex flex-col gap-2.5">
              {onOpenAiConsultation && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAiConsultation();
                  }}
                  className="btn-playful w-full py-2.5 px-6 bg-[#FCC4C4] text-[#6B1F2B] font-display text-sm font-bold text-center inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-4 h-4 text-[#D9008B]" />
                  <span>Tanya Konselor AI MPASI</span>
                </button>
              )}
              <a
                href="/shop"
                onClick={(e) => handleLinkClick(e, '/shop')}
                className="btn-playful w-full py-3 px-6 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold text-center cursor-pointer block"
              >
                Belanja Semua Produk (12 Varian)
              </a>
              <a
                href="/artikel"
                onClick={(e) => handleLinkClick(e, '/artikel')}
                className="btn-playful w-full py-2.5 px-6 bg-[#BCE4F4] text-[#052C65] font-display text-sm font-bold text-center cursor-pointer block"
              >
                Baca Blog SobatBunda
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
