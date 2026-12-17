"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BACKEND_ORIGIN, BANNERS_PATH, loadCached, warnFetchFailed } from "../../lib/api";

// Branded intro: shown every time the home page mounts (first load and
// client-side navigations back to "/"), long enough to read the brand.
const PRELOADER_MAX_MS = 1500;

interface IBanner {
  _id: string;
  title: string;
  description: string;
  image: string;
  mobileImage?: string;
  status: string;
}

interface ISlide {
  id: string;
  image: string;
  mobileImage: string | null;
  alt: string;
  headline: string;
  subheadline: string;
}

export default function HeroSection() {
  // No static fallback: the hero stays plain white until real banners load.
  const [allSlides, setAllSlides] = useState<ISlide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [bannersSettled, setBannersSettled] = useState(false);
  // The slide image has no intrinsic size until it downloads, so the banner-shaped
  // placeholder stays until the first one has loaded (avoids a 0px -> full jump).
  const [imageReady, setImageReady] = useState(false);
  const showPlaceholder = !imageReady;
  const pulsing = showPlaceholder && !(bannersSettled && allSlides.length === 0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);


  const minSwipeDistance = 50;


  useEffect(() => {
    const baseUrl = BACKEND_ORIGIN; // uploaded images are served by the backend
    loadCached(BANNERS_PATH, (data: any) => {
      if (data?.success && data.data && data.data.length > 0) {
        const activeBanners: IBanner[] = data.data.filter(
          (b: IBanner) => b.status === "ACTIVE"
        );
        if (activeBanners.length > 0) {
          const mapped = activeBanners.map((b) => ({
            id: b._id,
            image: b.image.startsWith("/")
              ? `${baseUrl}${b.image}`
              : b.image,
            mobileImage: b.mobileImage
              ? (b.mobileImage.startsWith("/") ? `${baseUrl}${b.mobileImage}` : b.mobileImage)
              : null,
            alt: b.title || "Banner",
            headline: b.title || "",
            subheadline: b.description || "",
          }));
          setAllSlides(mapped);
        }
      }
    }).catch((err) => {
      warnFetchFailed("banners", err);
    }).finally(() => setBannersSettled(true));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), PRELOADER_MAX_MS);
    return () => clearTimeout(timer);
  }, []);

  // Every banner shows on every screen size (phones use the full artwork too).
  const finalSlides = allSlides;

  useEffect(() => {
    if (currentSlide >= finalSlides.length) {
      setCurrentSlide(0);
    }
  }, [finalSlides.length, currentSlide]);

  useEffect(() => {
    if (isLoading || finalSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % finalSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isLoading, finalSlides.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % finalSlides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? finalSlides.length - 1 : prev - 1));
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      nextSlide();
    }
    if (isRightSwipe) {
      prevSlide();
    }
  };

  return (
    <section
      // Full-width banner. Artwork keeps its natural shape (full width, auto
      // height); on tablet/desktop the height is capped at 47vw (a 1920x900
      // image), so wide 16:9 art only loses thin top/bottom background strips,
      // never its sides. Slides share one grid cell so they can cross-fade.
      className={`relative w-full mt-24 lg:mt-28 grid overflow-hidden bg-parchment touch-pan-y ${showPlaceholder ? `aspect-[32/15] ${pulsing ? "animate-pulse motion-reduce:animate-none" : ""}` : ""}`}
      aria-label="Hero section"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Preloader: purely visual (pointer-events-none), unmounted after exit. */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            key="preloader"
            aria-hidden="true"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-brand-800 px-6 pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-5 p-2.5 rounded-2xl bg-cream shadow-lg shadow-black/20"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20">
                <Image src="/logo-mark.png" alt="" fill priority sizes="80px" className="object-contain" />
              </div>
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 12, letterSpacing: "0.32em" }}
              animate={{ opacity: 1, y: 0, letterSpacing: "0.18em" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              className="font-serif text-cream text-[clamp(1.75rem,7vw,3.75rem)] uppercase leading-none text-center"
            >
              Choose Me
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-3 font-sans font-semibold text-[11px] sm:text-xs tracking-[0.5em] uppercase text-brand-300"
            >
              Natural
            </motion.p>
            <div className="mt-8 w-40 sm:w-56 h-px bg-cream/20 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: PRELOADER_MAX_MS / 1000, ease: "easeInOut" }}
                className="h-full w-full origin-left bg-brand-400"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background & Content Layer */}
      <AnimatePresence mode="sync">
        {finalSlides.map((slide, index) =>
          index === currentSlide ? (
            <motion.div
              key={slide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="relative col-start-1 row-start-1 overflow-hidden"
              style={{ willChange: "opacity" }}
            >
              {/* The full (desktop) artwork on every screen: full width, natural
                  height. Phones get it at ~16:9 (about 240px tall) so the whole
                  scene shows without side clipping; the separate phone image was a
                  tighter 2:3 crop of the scene that ran ~650px tall. Tablet and
                  desktop cap the height at 47vw (see section comment). */}
              <Image
                src={slide.image}
                alt={slide.alt}
                width={0}
                height={0}
                priority={index === 0}
                sizes="100vw"
                className="w-full h-auto md:max-h-[47vw] object-cover object-center"
                unoptimized={slide.image.startsWith("http://localhost")}
                onLoad={() => setImageReady(true)}
              />

              {/* Scrim keeps text legible over busy product photography */}
              {(slide.headline || slide.subheadline) && (
                <div className="absolute inset-0 bg-gradient-to-b from-brand-950/10 via-brand-950/30 to-brand-950/55" />
              )}

              {/* Content specific to this slide */}
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6 sm:px-10 pointer-events-none">

                {/* Headline (optional) */}
                {slide.headline && (
                  <h1 className="mb-3 md:mb-5 max-w-5xl text-white font-serif font-normal text-[clamp(2rem,7vw,5.5rem)] leading-[1.05] tracking-[0.08em] uppercase [text-shadow:0_2px_24px_rgb(20_23_21/0.35)] pointer-events-auto">
                    {slide.headline}
                  </h1>
                )}

                {/* Subheadline (optional) */}
                {slide.subheadline && (
                  <p className="text-white/95 max-w-xl font-sans font-normal text-[clamp(0.95rem,2.2vw,1.25rem)] leading-relaxed tracking-wide [text-shadow:0_1px_12px_rgb(20_23_21/0.4)] pointer-events-auto">
                    {slide.subheadline}
                  </p>
                )}
              </div>
            </motion.div>
          ) : null
        )}
      </AnimatePresence>

      {/* Navigation Layer - show only if multiple slides */}
      {finalSlides.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            aria-label="Previous slide"
            className="flex absolute left-4 md:left-6 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/20 backdrop-blur-sm items-center justify-center text-white hover:bg-white/30 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black z-20"
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <button
            onClick={nextSlide}
            aria-label="Next slide"
            className="flex absolute right-4 md:right-6 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/20 backdrop-blur-sm items-center justify-center text-white hover:bg-white/30 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black z-20"
          >
            <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          {/* Dots Indicator */}
          <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex gap-2" role="tablist">
            {finalSlides.map((slide, index) => (
              <button
                key={slide.id}
                role="tab"
                aria-selected={currentSlide === index}
                aria-label={`Go to slide ${index + 1}`}
                onClick={() => goToSlide(index)}
                className={`transition-colors duration-300 motion-reduce:transition-none focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-black ${currentSlide === index
                    ? "w-6 h-2.5 rounded-full bg-white"
                    : "w-2.5 h-2.5 rounded-full bg-white/50"
                  }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
