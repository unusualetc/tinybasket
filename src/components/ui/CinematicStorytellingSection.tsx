import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Pause, Play } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';

interface StorySlide {
  src: string;
  alt: string;
  objectPosition?: string;
}

interface CinematicStorytellingSectionProps {
  onNavigate: (href: string) => void;
}

const STORY_INTERVAL_MS = 3000;
const SWIPE_THRESHOLD_PX = 40;

export const CinematicStorytellingSection: React.FC<
  CinematicStorytellingSectionProps
> = ({ onNavigate }) => {
  const slides: StorySlide[] = [
    {
      src: siteConfig.ugcGalleryImages[0],
      alt: 'Momen si kecil lahap menyantap suapan pertama MPASI',
      objectPosition: 'object-[center_35%]',
    },
    {
      src: siteConfig.ugcGalleryImages[1],
      alt: 'Bunda dengan penuh kasih mendampingi si kecil di kursi makan',
      objectPosition: 'object-[center_30%]',
    },
    {
      src: siteConfig.ugcGalleryImages[2],
      alt: 'Keceriaan si kecil makan sendiri dengan mangkuk makan',
      objectPosition: 'object-[center_35%]',
    },
    {
      src: siteConfig.ugcGalleryImages[3],
      alt: 'Suasana hangat keluarga berkumpul di meja makan saat jam MPASI',
      objectPosition: 'object-[center_35%]',
    },
  ];

  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const shouldAutoplay =
    !isUserPaused && isInViewport && isTabVisible && !prefersReducedMotion;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      setActiveIndex((current) => {
        const normalized =
          ((nextIndex % slides.length) + slides.length) % slides.length;
        if (normalized !== current) {
          setPrevIndex(current);
        }
        return normalized;
      });
    },
    [slides.length]
  );

  // Detect prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Pause autoplay cleanly when section scrolls out of viewport
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !sectionRef.current) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0.25 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Pause autoplay when browser tab becomes inactive
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Seamless infinite loop strictly on a 3,000 ms interval
  useEffect(() => {
    if (!shouldAutoplay) return;
    const timer = window.setInterval(() => {
      goToSlide(activeIndex + 1);
    }, STORY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [shouldAutoplay, activeIndex, goToSlide]);

  // Preload upcoming photo once section enters viewport without burdening initial load
  useEffect(() => {
    if (!isInViewport || typeof window === 'undefined') return;
    const nextIdx = (activeIndex + 1) % slides.length;
    const preloadImg = new window.Image();
    preloadImg.referrerPolicy = 'no-referrer';
    preloadImg.src = slides[nextIdx].src;
  }, [isInViewport, activeIndex, slides]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length === 0) return;

    const deltaX = e.changedTouches[0].clientX - start.x;
    const deltaY = e.changedTouches[0].clientY - start.y;

    // Require clear horizontal gesture so vertical scrolling never triggers unintended swipes
    if (Math.abs(deltaX) >= SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        goToSlide(activeIndex + 1);
      } else {
        goToSlide(activeIndex - 1);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(activeIndex - 1);
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="cinematic-story-heading"
      className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]"
    >
      <div className="max-w-[1240px] mx-auto bg-[#FFFDF8] organic-panel p-3.5 sm:p-6 shadow-xs relative">
        <div className="bg-[#FCC4C4] rounded-3xl p-4 min-[375px]:p-5 sm:p-8 lg:p-10 relative overflow-hidden">
          {/* 1. Static Headline */}
          <div className="max-w-xl mx-auto text-center">
            <h2
              id="cinematic-story-heading"
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6B1F2B] leading-tight transform -rotate-1 inline-block"
            >
              <span>momen kecil,</span>
              <span className="inline-flex items-center gap-1.5 ml-1.5">
                berarti
                <Doodle name="heart" size={32} />
              </span>
              <span className="block">besar setiap</span>
              <span className="inline-flex items-center gap-1">
                h
                <Doodle name="star" size={30} />
                rinya!
              </span>
            </h2>
          </div>

          {/* 2. Cinematic Single-Frame Storytelling Stage */}
          <div className="my-5 sm:my-7 relative max-w-2xl lg:max-w-[720px] mx-auto">
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label="Cerita momen makan hangat SobatBunda"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative w-full aspect-[4/3] sm:aspect-[16/10] sm:max-h-[420px] rounded-[24px] sm:rounded-[28px] overflow-hidden bg-[#FFF7E8] border-4 border-[#FFFDF8] shadow-md focus:outline-none focus-visible:ring-3 focus-visible:ring-[#6B1F2B]"
            >
              {slides.map((slide, idx) => {
                const isActive = idx === activeIndex;
                const isPrevious = idx === prevIndex && idx !== activeIndex;

                return (
                  <div
                    key={slide.src}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 overflow-hidden ${
                      isActive
                        ? 'z-20 opacity-100 sobat-story-crossfade'
                        : isPrevious
                        ? 'z-10 opacity-100 pointer-events-none'
                        : 'z-0 opacity-0 pointer-events-none'
                    }`}
                  >
                    <img
                      src={slide.src}
                      alt={slide.alt}
                      referrerPolicy="no-referrer"
                      loading={idx === 0 || isInViewport ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`w-full h-full object-cover ${slide.objectPosition || 'object-center'} ${
                        isActive && !isUserPaused && !prefersReducedMotion
                          ? 'sobat-ken-burns'
                          : isPrevious && !prefersReducedMotion
                          ? 'scale-[1.04]'
                          : 'scale-100'
                      }`}
                    />
                  </div>
                );
              })}

              {/* Subtle bottom gradient scrim purely for control legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#4A2525]/35 via-[#4A2525]/10 to-transparent z-30"
              />

              {/* Minimalist Pause / Play Control */}
              <button
                type="button"
                onClick={() => setIsUserPaused((prev) => !prev)}
                aria-label={
                  isUserPaused
                    ? 'Putar pergantian foto otomatis'
                    : 'Jeda pergantian foto otomatis'
                }
                aria-pressed={isUserPaused}
                className="absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 z-40 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] px-2.5 rounded-full bg-[#4A2525]/70 hover:bg-[#6B1F2B] text-white backdrop-blur-xs border border-white/35 flex items-center justify-center gap-1.5 text-[11px] font-display font-semibold cursor-pointer transition-colors duration-150 shadow-sm"
              >
                {isUserPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-white shrink-0" />
                    <span className="hidden sm:inline">Putar</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Jeda</span>
                  </>
                )}
              </button>
            </div>

            {/* Minimalist 4 Pagination Dots */}
            <div
              role="tablist"
              aria-label="Pilih foto cerita SobatBunda"
              className="flex items-center justify-center gap-1.5 mt-3 relative z-20"
            >
              {slides.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.src}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Foto ${idx + 1} dari ${slides.length}: ${slide.alt}`}
                    onClick={() => goToSlide(idx)}
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1F2B]"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-6 bg-[#6B1F2B]'
                          : 'w-2 bg-[#6B1F2B]/30 hover:bg-[#6B1F2B]/55'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <Doodle
              name="carrot"
              size={48}
              className="block scale-75 sm:scale-100 absolute -top-3 -left-2 sm:-left-4 -rotate-12 z-30"
            />
            <Doodle
              name="banana"
              size={52}
              className="block scale-75 sm:scale-100 absolute bottom-7 -right-2 sm:bottom-8 sm:-right-4 z-30"
            />
          </div>

          {/* 3. Refined Concise Warm Copywriting */}
          <p className="text-sm sm:text-base text-[#4A2525]/90 leading-relaxed max-w-xl mx-auto text-center [text-wrap:pretty]">
            Dari suapan Abon halus usia 6 bulan hingga tekstur renyah lembut Kremesan di usia 8 bulan, setiap taburan SobatBunda hadir menemani momen makan hangat bersama si kecil.
          </p>

          {/* 4. Static CTA Button */}
          <div className="pt-5 relative z-10 flex flex-col items-center justify-center">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#6B1F2B] mb-2.5 font-display bg-white/70 px-3.5 py-1.5 rounded-full shadow-2xs">
              <span>Yuk ngobrol bareng kami di sosial media</span>
              <ArrowDown className="w-4 h-4 text-[#FF8A00] animate-bounce shrink-0" />
            </div>
            <a
              href="/kontak"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                onNavigate('/kontak');
              }}
              className="btn-playful inline-flex items-center gap-2.5 px-6 sm:px-8 py-3.5 bg-[#FFB81C] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm sm:text-base font-bold cursor-pointer shadow-md group transition-all"
            >
              <span>Sapa Kami di Sosial Media</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </a>
          </div>

          <Doodle
            name="strawberry"
            size={56}
            className="block scale-75 sm:scale-100 absolute -bottom-2 -right-2 opacity-90"
          />
        </div>
      </div>
    </section>
  );
};
