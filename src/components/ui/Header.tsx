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
  onOpenQuiz?: () => void;
  onOpenCalculator?: () => void;
  onOpenAiConsultation?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  onNavigate,
  onOpenSearch,
  onOpenCart,
  cartCount,
  favoritesCount = 0,
  onOpenQuiz,
  onOpenCalculator,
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

  return (
    <div className="sticky top-0 z-40 w-full">
      {/* Top Announcement Bar (Magenta, Continuous Running Text Marquee) */}
      <div
        style={{ backgroundColor: 'var(--color-magenta)' }}
        className="w-full text-white text-xs sm:text-sm py-2 font-medium tracking-tight marquee-container"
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
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark + Custom Baby Head Icon */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label="Teman Mama Beranda"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#6B1F2B] shrink-0 flex items-center gap-2 group"
          >
            <Doodle
              name="baby-head"
              size={38}
              className="shrink-0 group-hover:scale-105 transition-transform duration-150"
            />
            <span>Teman Mama</span>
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

          {/* Zone 3: Primary Actions (Tools + Search + Cart/Shop CTA + Mobile Hamburger) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {onOpenQuiz && (
              <button
                type="button"
                onClick={onOpenQuiz}
                aria-label="Kuis Cari Varian MPASI Pas"
                title="Kuis Cari Varian MPASI Pas"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF8] hover:bg-[#FFD84D] border border-[#4A2525]/12 text-[#6B1F2B] text-xs font-bold transition-all shadow-2xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D9008B]" />
                <span>Kuis Varian</span>
              </button>
            )}

            {onOpenCalculator && (
              <button
                type="button"
                onClick={onOpenCalculator}
                aria-label="Kalkulator Nutrisi Mangkuk MPASI"
                title="Kalkulator Nutrisi Mangkuk MPASI"
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF8] hover:bg-[#BCE4F4] border border-[#4A2525]/12 text-[#052C65] text-xs font-bold transition-all shadow-2xs cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 text-[#052C65]" />
                <span>Kalkulator Gizi</span>
              </button>
            )}

            {favoritesCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('/shop?favorit=true')}
                aria-label={`Produk Favorit (${favoritesCount})`}
                title="Lihat Produk Favorit yang Disimpan"
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#E94B35] hover:bg-[#FCC4C4]/50 transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5 fill-[#E94B35]" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#6B1F2B] text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                  {favoritesCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Cari produk atau artikel MPASI"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#4A2525] hover:bg-[#4A2525]/8 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Tas Belanja Teman Mama (${cartCount} item)`}
              className="btn-playful px-3 sm:px-4 py-2 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Tas Mama</span>
              <span className="tabular-nums font-bold">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#4A2525] hover:bg-[#4A2525]/8 transition-colors cursor-pointer"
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
          className="lg:hidden fixed inset-x-0 top-[96px] bottom-0 bg-[#FFF7E8] z-50 overflow-y-auto px-5 py-6 border-t border-[#4A2525]/10"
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
              {onOpenQuiz && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenQuiz();
                  }}
                  className="btn-playful w-full py-3 px-4 bg-[#FFFDF8] border-2 border-[#D9008B] text-[#6B1F2B] font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-4 h-4 text-[#D9008B]" />
                  <span>Kuis Cari Varian MPASI Pas (30 Detik)</span>
                </button>
              )}

              {onOpenCalculator && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenCalculator();
                  }}
                  className="btn-playful w-full py-3 px-4 bg-[#FFFDF8] border-2 border-[#052C65] text-[#052C65] font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Calculator className="w-4 h-4 text-[#052C65]" />
                  <span>Kalkulator Nutrisi Mangkuk MPASI</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('/shop');
                }}
                className="btn-playful w-full py-3 px-6 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold text-center cursor-pointer"
              >
                Belanja Semua Produk (12 Varian)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('/artikel');
                }}
                className="btn-playful w-full py-2.5 px-6 bg-[#BCE4F4] text-[#052C65] font-display text-sm font-bold text-center cursor-pointer"
              >
                Baca Blog Teman Mama
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
