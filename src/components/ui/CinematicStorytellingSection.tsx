import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';

interface StorySlide {
  src: string;
  alt: string;
  objectPositionClass: string;
  originClass: string;
  motionClass: string;
}

interface CinematicStorytellingSectionProps {
  onNavigate: (href: string) => void;
}

const STORY_INTERVAL_MS = 3000;
const INTERACTION_PAUSE_MS = 4500;
const SWIPE_THRESHOLD_PX = 40;

const STORY_SLIDES: StorySlide[] = [
  {
    src: siteConfig.ugcGalleryImages[0],
    alt: 'Momen si kecil lahap menyantap suapan pertama MPASI',
    objectPositionClass: 'object-[50%_32%]',
    originClass: 'origin-[50%_42%]',
    motionClass: 'sobat-ken-burns-zoom-in',
  },
  {
    src: siteConfig.ugcGalleryImages[1],
    alt: 'Bunda dengan penuh kasih mendampingi si kecil di kursi makan',
    objectPositionClass: 'object-[50%_40%]',
    originClass: 'origin-[50%_44%]',
    motionClass: 'sobat-ken-burns-pan-x',
  },
  {
    src: siteConfig.ugcGalleryImages[2],
    alt: 'Keceriaan si kecil makan sendiri dengan mangkuk makan',
    objectPositionClass: 'object-[50%_44%]',
    originClass: 'origin-[50%_45%]',
    motionClass: 'sobat-ken-burns-zoom-out',
  },
  {
    src: siteConfig.ugcGalleryImages[3],
    alt: 'Suasana hangat keluarga berkumpul di meja makan saat jam MPASI',
    objectPositionClass: 'object-[50%_42%]',
    originClass: 'origin-[50%_45%]',
    motionClass: 'sobat-ken-burns-pan-diagonal',
  },
];

export const CinematicStorytellingSection: React.FC<
  CinematicStorytellingSectionProps
> = ({ onNavigate }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const interactionTimerRef = useRef<number | null>(null);

  const [{ activeIndex, prevIndex }, setSlideState] = useState<{
    activeIndex: number;
    prevIndex: number | null;
  }>({
    activeIndex: 0,
    prevIndex: null,
  });

  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isInteractionPaused, setIsInteractionPaused] = useState(false);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const isMotionActive =
    !prefersReducedMotion && isInViewport && isTabVisible && !isUserPaused;

  const shouldAutoplay =
    isMotionActive && !isInteractionPaused && !isHoverPaused;

  const pauseTemporarilyAfterInteraction = useCallback(() => {
    setIsInteractionPaused(true);
    if (interactionTimerRef.current !== null) {
      window.clearTimeout(interactionTimerRef.current);
    }
    interactionTimerRef.current = window.setTimeout(() => {
      setIsInteractionPaused(false);
      interactionTimerRef.current = null;
    }, INTERACTION_PAUSE_MS);
  }, []);

  const goToSlide = useCallback((nextIndex: number) => {
    setSlideState((curr) => {
      const normalized =
        ((nextIndex % STORY_SLIDES.length) + STORY_SLIDES.length) %
        STORY_SLIDES.length;
      if (normalized === curr.activeIndex) {
        return curr;
      }
      return {
        activeIndex: normalized,
        prevIndex: curr.activeIndex,
      };
    });
  }, []);

  const handleManualGoToSlide = useCallback(
    (nextIndex: number) => {
      goToSlide(nextIndex);
      pauseTemporarilyAfterInteraction();
    },
    [goToSlide, pauseTemporarilyAfterInteraction]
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

  // Pause autoplay & camera animation cleanly when section leaves viewport
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !sectionRef.current) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Pause autoplay & camera animation when browser tab becomes inactive
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Clean up interaction pause timer on unmount
  useEffect(() => {
    return () => {
      if (interactionTimerRef.current !== null) {
        window.clearTimeout(interactionTimerRef.current);
      }
    };
  }, []);

  // Seamless infinite loop on a 3,000 ms interval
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
    const nextIdx = (activeIndex + 1) % STORY_SLIDES.length;
    const preloadImg = new window.Image();
    preloadImg.referrerPolicy = 'no-referrer';
    preloadImg.src = STORY_SLIDES[nextIdx].src;
  }, [isInViewport, activeIndex]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    pauseTemporarilyAfterInteraction();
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
    if (
      Math.abs(deltaX) >= SWIPE_THRESHOLD_PX &&
      Math.abs(deltaX) > Math.abs(deltaY)
    ) {
      if (deltaX < 0) {
        handleManualGoToSlide(activeIndex + 1);
      } else {
        handleManualGoToSlide(activeIndex - 1);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleManualGoToSlide(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleManualGoToSlide(activeIndex - 1);
    } else if (e.key === ' ') {
      e.preventDefault();
      setIsUserPaused((prev) => !prev);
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
          {/* 1. Static Editorial Headline */}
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

          {/* 2. Unobstructed Cinematic Single-Frame Storytelling Stage */}
          <div
            className="my-5 sm:my-7 relative max-w-2xl lg:max-w-[720px] mx-auto"
            onMouseEnter={() => setIsHoverPaused(true)}
            onMouseLeave={() => setIsHoverPaused(false)}
          >
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label="Cerita momen makan hangat SobatBunda"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative w-full aspect-[4/3] sm:aspect-[16/10] sm:max-h-[420px] rounded-[24px] sm:rounded-[28px] overflow-hidden bg-[#4A2525] border-4 border-[#FFFDF8] shadow-md focus:outline-none focus-visible:ring-3 focus-visible:ring-[#6B1F2B]"
            >
              {STORY_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                const isPrevious = idx === prevIndex && idx !== activeIndex;
                const hasAnimatedMotion =
                  (isActive || isPrevious) && !prefersReducedMotion;
                const shouldPauseKeyframe = !isMotionActive;

                return (
                  <div
                    key={slide.src}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 overflow-hidden ${
                      isActive
                        ? `z-20 opacity-100 ${prevIndex !== null ? 'sobat-story-crossfade' : ''}`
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
                      className={`w-full h-full object-cover ${slide.objectPositionClass} ${slide.originClass} ${
                        hasAnimatedMotion
                          ? `${slide.motionClass} ${
                              shouldPauseKeyframe ? 'sobat-motion-paused' : ''
                            }`
                          : 'scale-100'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Minimalist Pagination Strip + Integrated Accessible Pause/Resume Control */}
            <div className="flex items-center justify-center gap-2 mt-3 relative z-20">
              <div
                role="tablist"
                aria-label="Pilih foto cerita SobatBunda"
                className="flex items-center justify-center gap-1"
              >
                {STORY_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Foto ${idx + 1} dari ${STORY_SLIDES.length}: ${slide.alt}`}
                      onClick={() => handleManualGoToSlide(idx)}
                      className="min-w-[30px] min-h-[32px] flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1F2B]"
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

              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => setIsUserPaused((prev) => !prev)}
                  aria-label={
                    isUserPaused
                      ? 'Lanjutkan pemutaran cerita foto otomatis'
                      : 'Jeda pemutaran cerita foto otomatis'
                  }
                  aria-pressed={isUserPaused}
                  title={
                    isUserPaused
                      ? 'Lanjutkan cerita foto'
                      : 'Jeda cerita foto'
                  }
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B1F2B]/75 hover:text-[#6B1F2B] hover:bg-[#6B1F2B]/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1F2B]"
                >
                  {isUserPaused ? (
                    <Play
                      className="w-3.5 h-3.5 fill-current"
                      aria-hidden="true"
                    />
                  ) : (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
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

          {/* 3. Static Warm Editorial Copywriting */}
          <p className="text-sm sm:text-base text-[#4A2525]/90 leading-relaxed max-w-xl mx-auto text-center [text-wrap:pretty]">
            Dari suapan Abon halus usia 6 bulan hingga tekstur renyah lembut Kremesan di usia 8 bulan, setiap taburan SobatBunda hadir menemani momen makan hangat bersama si kecil.
          </p>

          {/* 4. Single Static Yellow Primary CTA */}
          <div className="pt-5 sm:pt-6 relative z-10 flex items-center justify-center">
            <a
              href="/kontak"
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                ) {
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
