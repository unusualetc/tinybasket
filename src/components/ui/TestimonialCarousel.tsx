import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import type { Testimonial } from '../../data/testimonials';
import { Doodle } from './Doodle';

interface TestimonialCarouselProps {
  testimonials: Testimonial[];
  onNavigate?: (href: string) => void;
}

/**
 * Hand-drawn illustrated Mother & Baby Avatar for the testimonial scrapbook cards.
 */
const MamaAvatarIllustration: React.FC<{
  variant: Testimonial['avatarVariant'];
  size?: number;
}> = ({ variant, size = 42 }) => {
  const bgByVariant = {
    'bunda-1': '#FCC4C4',
    'bunda-2': '#BCE4F4',
    'bunda-3': '#FFD84D',
    'bunda-4': '#E2F7E1',
  };
  const headscarfByVariant = {
    'bunda-1': '#D9008B',
    'bunda-2': '#052C65',
    'bunda-3': '#6B1F2B',
    'bunda-4': '#55A64B',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        fill={bgByVariant[variant]}
        stroke="#4A2525"
        strokeWidth="2.5"
      />
      {/* Warm Hijab / Hair Silhouette */}
      <path
        d="M14 48C14 30 20 14 32 14C44 14 50 30 50 48"
        fill={headscarfByVariant[variant]}
        stroke="#4A2525"
        strokeWidth="2.4"
      />
      {/* Face */}
      <circle
        cx="32"
        cy="31"
        r="12"
        fill="#FFE4D0"
        stroke="#4A2525"
        strokeWidth="2.2"
      />
      {/* Smiling Eyes */}
      <path
        d="M26 29C27 27.5 29 27.5 30 29M34 29C35 27.5 37 27.5 38 29"
        stroke="#4A2525"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Warm Smile */}
      <path
        d="M28 35C30 37.5 34 37.5 36 35"
        stroke="#4A2525"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Rosy Cheeks */}
      <circle cx="25" cy="33" r="2.2" fill="#E94B35" opacity="0.45" />
      <circle cx="39" cy="33" r="2.2" fill="#E94B35" opacity="0.45" />
    </svg>
  );
};

/**
 * Hand-drawn Highchair & Happy Bowl Illustration for the Left Column.
 */
const HighchairDoodleBadge: React.FC = () => (
  <svg
    width={140}
    height={110}
    viewBox="0 0 160 120"
    fill="none"
    aria-hidden="true"
    className="select-none pointer-events-none"
  >
    {/* Paper Sticker Backing */}
    <path
      d="M18 62C18 26 52 10 86 12C122 14 148 30 146 64C144 96 114 110 80 110C44 110 18 94 18 62Z"
      fill="#FFFDF8"
    />
    {/* Highchair Tray & Bowl */}
    <rect
      x="34"
      y="68"
      width="92"
      height="14"
      rx="7"
      fill="#BCE4F4"
      stroke="#4A2525"
      strokeWidth="2.6"
    />
    <path
      d="M52 82L44 106M108 82L116 106"
      stroke="#4A2525"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    {/* Baby Bowl on Tray */}
    <path
      d="M56 48H104C104 62 94 68 80 68C66 68 56 62 56 48Z"
      fill="#FFD84D"
      stroke="#4A2525"
      strokeWidth="2.6"
    />
    {/* Spoon & Heart Steam */}
    <path
      d="M96 48L112 32"
      stroke="#D9008B"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M78 36C78 36 68 29 68 23C68 19.5 71 17 74 17C76 17 78 18.5 78 20C78 18.5 80 17 82 17C85 17 88 19.5 88 23C88 29 78 36 78 36Z"
      fill="#E94B35"
    />
  </svg>
);

export const TestimonialCarousel: React.FC<TestimonialCarouselProps> = ({
  testimonials,
  onNavigate,
}) => {
  const [activeFilter, setActiveFilter] = useState<'semua' | '6-8m' | '9-11m' | '12m+' | 'gtm'>('semua');
  const [startIndex, setStartIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const filteredTestimonials = React.useMemo(() => {
    if (activeFilter === 'semua') return testimonials;
    if (activeFilter === '9-11m') {
      return testimonials.filter((t) => t.childAge.includes('9') || t.childAge.includes('10') || t.childAge.includes('11'));
    }
    if (activeFilter === '12m+') {
      return testimonials.filter((t) => t.childAge.includes('12') || t.childAge.includes('14') || t.childAge.includes('tahun'));
    }
    if (activeFilter === 'gtm') {
      return testimonials.filter((t) => t.stampLabel === 'Piring Bersih!' || t.quote.toLowerCase().includes('tutup mulut') || t.quote.toLowerCase().includes('gtm'));
    }
    if (activeFilter === '6-8m') {
      return testimonials.filter((t) => t.childAge.includes('6') || t.childAge.includes('7') || t.childAge.includes('8') || t.favoriteProductName.includes('Abon'));
    }
    return testimonials;
  }, [testimonials, activeFilter]);

  const list = filteredTestimonials.length > 0 ? filteredTestimonials : testimonials;

  const handlePrev = () => {
    setStartIndex((prev) => (prev === 0 ? list.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % list.length);
  };

  // Auto-slide every 4.8 seconds unless paused by touch/hover
  React.useEffect(() => {
    if (isPaused || list.length <= 1) return;
    const timer = window.setInterval(() => {
      setStartIndex((prev) => (prev + 1) % list.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [isPaused, list.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX !== null) {
      const deltaX = e.changedTouches[0].clientX - touchStartX;
      if (deltaX > 40) {
        handlePrev();
      } else if (deltaX < -40) {
        handleNext();
      }
    }
    setTouchStartX(null);
    setTimeout(() => setIsPaused(false), 2500);
  };

  const currentIdx = startIndex % list.length;
  const visiblePair = [
    list[currentIdx],
    list[(currentIdx + 1) % list.length],
  ];

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="max-w-[1240px] mx-auto bg-[#F4ECE1] organic-panel p-6 sm:p-10 lg:p-12 relative overflow-hidden">
        {/* Well-Spaced Decorative Food Doodles (3 total across wide container) */}
        <Doodle
          name="broccoli"
          size={52}
          className="block scale-75 sm:scale-100 absolute top-3 right-4 lg:top-5 lg:right-10 rotate-12 opacity-80"
        />
        <Doodle
          name="corn"
          size={50}
          className="block scale-75 sm:scale-100 absolute bottom-3 left-4 lg:bottom-5 lg:left-10 -rotate-12 opacity-80"
        />
        <Doodle
          name="chicken"
          size={48}
          className="hidden md:block absolute top-4 left-1/3 rotate-6 opacity-75"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center relative z-10">
          {/* LEFT COLUMN: Expressive Title + Highchair Illustration + Interactive Avatar Switcher */}
          <div className="lg:col-span-4 space-y-5">
            <div className="inline-flex items-center gap-2">
              <Doodle name="heart" size={26} />
              <span className="font-display text-sm font-bold text-[#D9008B]">
                cerita dari kursi makan
              </span>
            </div>

            <h2 className="heading-section text-[#6B1F2B]">
              kata para
              <br />
              <span className="relative inline-block">
                Mama
                <span
                  aria-hidden="true"
                  className="block h-1.5 bg-[#FFB81C] rounded-full mt-1"
                />
              </span>
            </h2>

            <p className="text-sm text-[#4A2525]/85 leading-relaxed max-w-xs">
              Cerita hangat tentang mangkuk tandas, si kecil lahap makan, dan tenangnya hati Mama di setiap jam makan.
            </p>

            {/* Illustrated Highchair Visual Card */}
            <div className="bg-[#FFF7E8] rounded-3xl p-4 flex items-center gap-3.5 border border-[#4A2525]/8 max-w-xs shadow-2xs">
              <HighchairDoodleBadge />
              <div className="space-y-1">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Doodle key={star} name="star" size={16} />
                  ))}
                </div>
                <p className="font-display text-sm font-bold text-[#6B1F2B] leading-snug">
                  Teman setia MPASI di meja makan rumah
                </p>
                <p className="text-[11px] text-[#4A2525]/70">
                  12 Pilihan Taburan Protein Hewani Asli (Mulai 6M+ &amp; 8M+)
                </p>
              </div>
            </div>

            {/* Filter Testimoni Berdasarkan Usia & Kondisi */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-bold text-[#6B1F2B] uppercase tracking-wider block">
                Filter Cerita Berdasarkan:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'semua', label: 'Semua' },
                  { id: '6-8m', label: '6–8 Bulan' },
                  { id: '9-11m', label: '9–11 Bulan' },
                  { id: '12m+', label: '12+ Bulan' },
                  { id: 'gtm', label: 'Lolos GTM' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setActiveFilter(f.id as any);
                      setStartIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      activeFilter === f.id
                        ? 'bg-[#D9008B] text-white shadow-xs'
                        : 'bg-white hover:bg-[#FFD84D]/50 text-[#4A2525] border border-[#4A2525]/10'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Desktop Interactive Controls: Prev/Next + Clickable Indicators */}
            <div className="hidden lg:flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Cerita Mama sebelumnya"
                className="w-11 h-11 rounded-2xl bg-[#FFB81C] hover:bg-[#FF8A00] text-[#4A2525] hover:text-white flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Cerita Mama selanjutnya"
                className="w-11 h-11 rounded-2xl bg-[#FFB81C] hover:bg-[#FF8A00] text-[#4A2525] hover:text-white flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-1.5 ml-2">
                {list.map((t, idx) => {
                  const isActive = idx === startIndex % list.length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStartIndex(idx)}
                      aria-label={`Lihat cerita ${t.name}`}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        isActive
                          ? 'w-7 bg-[#D9008B]'
                          : 'w-2.5 bg-[#4A2525]/25 hover:bg-[#4A2525]/45'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: 1 Card on Mobile (Swipeable + Auto-Slide), 2 Cards on Desktop */}
          <div
            className="lg:col-span-8 space-y-4"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-7">
              {visiblePair.map((item, idx) => (
                <article
                  key={`${item.id}-${idx}`}
                  style={{ backgroundColor: item.cardTint }}
                  className={`organic-card p-5 sm:p-6 shadow-sm flex-col justify-between relative border border-[#4A2525]/8 ${
                    idx === 1 ? 'hidden md:flex md:rotate-1' : 'flex md:-rotate-1'
                  }`}
                >
                  {/* Top Washi-Tape Scrapbook Strip */}
                  <div
                    style={{ backgroundColor: item.tapeColor }}
                    aria-hidden="true"
                    className="w-24 h-5 rounded-sm opacity-85 absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-2 shadow-2xs"
                  />

                  {/* Top-Right Stamp Sticker Badge */}
                  <div
                    style={{ backgroundColor: item.stampColor }}
                    className="sticker-badge absolute -top-3 -right-2 z-20 px-3 py-2 text-white font-display text-xs font-bold transform rotate-6"
                  >
                    {item.stampLabel}
                  </div>

                  <div>
                    {/* Visual Top Row: Mini Polaroid Mealtime Photo + Hand-Drawn Mama Profile */}
                    <div className="flex items-center gap-3.5 mb-4 pt-1">
                      {/* Mini Tilted Polaroid Snapshot (Unobstructed) */}
                      <div className="w-20 bg-white p-1.5 pb-2.5 rounded-xl shadow-xs border border-[#4A2525]/10 transform -rotate-3 shrink-0">
                        <img
                          src={item.momentImage}
                          alt={item.momentCaption}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-14 object-cover rounded-lg"
                        />
                        <p className="text-[8.5px] font-display text-center text-[#6B1F2B] leading-tight mt-1">
                          {item.childName} ({item.childAge})
                        </p>
                      </div>

                      {/* Right Profile Block: Top Row (Avatar + Stars/Name), Bottom Row (Full-width Child & Location) */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <MamaAvatarIllustration
                            variant={item.avatarVariant}
                            size={40}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-0.5 mb-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Doodle key={s} name="star" size={13} />
                              ))}
                            </div>
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#6B1F2B] leading-tight">
                              {item.name}
                            </h3>
                          </div>
                        </div>
                        <p className="text-xs text-[#4A2525]/80 leading-snug mt-1.5">
                          Mama dari <strong>{item.childName}</strong> ({item.childAge}) · {item.location}
                        </p>
                      </div>
                    </div>

                    {/* Highlight Headline Quote (Scannable & Expressive) */}
                    <div className="bg-[#FFF7E8] rounded-2xl p-3.5 mb-3 relative">
                      <p className="font-display text-base sm:text-[17px] font-bold text-[#6B1F2B] leading-snug">
                        {item.headline}
                      </p>
                      <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed mt-1.5">
                        {item.quote}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Interactive "Varian Favorit Si Kecil" Mini Product Strip */}
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate && onNavigate(`/product/${item.favoriteProductSlug}`)
                      }
                      className="w-full p-2.5 rounded-2xl bg-white hover:bg-[#FFD84D]/35 border border-[#4A2525]/10 flex items-center justify-between gap-2.5 transition-colors cursor-pointer group text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.favoriteProductImage}
                          alt={item.favoriteProductName}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-10 h-10 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                        />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold text-[#D9008B]">
                            Varian Favorit {item.childName}:
                          </span>
                          <span className="font-display text-xs sm:text-sm font-bold text-[#4A2525] group-hover:text-[#6B1F2B] truncate block">
                            {item.favoriteProductName}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#6B1F2B] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>

                  {/* Corner Food Doodle Sticker */}
                  <Doodle
                    name={item.doodle}
                    size={40}
                    className="absolute -bottom-3 -left-3 opacity-90"
                  />
                </article>
              ))}
            </div>

            {/* Mobile & Tablet Clean Slide Controls (Icon-Only Arrows + Dots, No Text) */}
            <div className="flex lg:hidden items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Geser testimoni sebelumnya"
                className="w-9 h-9 rounded-full bg-[#FFB81C] hover:bg-[#FF8A00] text-[#4A2525] hover:text-white flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 px-1">
                {list.map((t, idx) => {
                  const isActive = idx === startIndex % list.length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStartIndex(idx)}
                      aria-label={`Slide cerita ${t.name}`}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        isActive
                          ? 'w-6 bg-[#D9008B]'
                          : 'w-2.5 bg-[#4A2525]/25'
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Geser testimoni selanjutnya"
                className="w-9 h-9 rounded-full bg-[#FFB81C] hover:bg-[#FF8A00] text-[#4A2525] hover:text-white flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
