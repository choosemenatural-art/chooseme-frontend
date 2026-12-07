"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES_PATH, loadCached, warnFetchFailed } from "../../lib/api";

interface ICategoryCard {
  id: string;
  label: string;
  image: string;
  alt: string;
}

// No static images: plain white placeholder cards until real categories load.
const PLACEHOLDER_CATEGORIES: ICategoryCard[] = [0, 1, 2].map((i) => ({
  id: `placeholder-${i}`,
  label: '',
  image: '',
  alt: '',
}));

export default function CategorySection() {
  const [categories, setCategories] = useState<ICategoryCard[]>(PLACEHOLDER_CATEGORIES);
  const [isVisible, setIsVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const currentIndexRef = useRef(0);

  useEffect(() => {
    loadCached(CATEGORIES_PATH, (data: any) => {
      if (data?.success && data.data) {
        const activeCats = data.data.filter((c: any) => c.status === 'ACTIVE').slice(0, 3);

        if (activeCats.length > 0) {
          const formatted = activeCats.map((c: any) => ({
            id: c.name.toLowerCase().replace(/\s+/g, '-'),
            label: c.name,
            image: c.image || '',
            alt: `${c.name} category`
          }));
          setCategories(formatted);
        }
      }
    }).catch((err) => {
      warnFetchFailed("categories", err);
      // Keep cached categories if we had them; otherwise drop the placeholders.
      setCategories((prev) => (prev[0]?.id.startsWith('placeholder-') ? [] : prev));
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (window.innerWidth >= 768 || categories.length === 0) return;

      const container = scrollRef.current;
      if (container) {
        const nextIndex = (currentIndexRef.current + 1) % categories.length;
        const scrollBehavior = nextIndex === 0 ? 'auto' : 'smooth';

        currentIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
        container.scrollTo({
          left: currentIndexRef.current * container.clientWidth,
          behavior: scrollBehavior
        });
      }
    }, 3000);

    const handleScroll = () => {
      if (scrollRef.current && window.innerWidth < 768) {
        const index = Math.round(
          scrollRef.current.scrollLeft / scrollRef.current.clientWidth
        );
        currentIndexRef.current = index;
        setActiveIndex(index);
      }
    };

    const container = scrollRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      clearInterval(interval);
      if (container) {
        container.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  if (categories.length === 0) return null;

  return (
    <section ref={sectionRef} id="collections" className="bg-cream pt-10 md:pt-12 lg:pt-14 w-full scroll-mt-24 lg:scroll-mt-28">
      {/* Section Header */}
      <div className="text-center px-5 sm:px-8 md:px-12 max-w-4xl mx-auto mb-6 sm:mb-8">
        <p
          className={`font-sans font-semibold text-xs tracking-[0.3em] uppercase text-brand-600 mb-3 md:mb-4 transition-all duration-700 ease-[cubic-bezier(0.25,0.1,0.25,1)] motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
        >
          THE COLLECTION
        </p>
        <h2
          className={`font-serif font-normal text-[clamp(2.25rem,6vw,4.5rem)] text-ink-950 leading-tight mb-3 md:mb-6 transition-all duration-700 delay-100 ease-[cubic-bezier(0.25,0.1,0.25,1)] motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
        >
          Find Your Favourite
        </h2>
        <p
          className={`font-sans font-normal text-[clamp(1rem,2vw,1.25rem)] text-ink-600 leading-relaxed max-w-[34ch] sm:max-w-xl md:max-w-3xl mx-auto transition-all duration-700 delay-200 ease-[cubic-bezier(0.25,0.1,0.25,1)] motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
        >
          Explore our natural care range, where pure ingredients meet everyday indulgence.
        </p>
      </div>

      {/* Collection cards: rounded swipe cards on phones, a full-width 3-column
          row with small gaps on tablet+. Cards are 3:4, exactly the shape of the
          collection photos, so a 3:4 photo fills its card with nothing cropped.
          A photo of another shape still fills the card (object-cover), trimming
          only its sides, never the top text (object-top). The name is a single
          label below the card. On desktop the row width is capped so a card is
          at most ~64% of the screen height (3:4 card: width = 0.48 x 100svh),
          and never wider than 80rem: shorter cards without cropping. */}
      <div
        ref={scrollRef}
        className="w-full flex items-start overflow-x-auto snap-x snap-mandatory md:grid md:grid-cols-3 gap-0 md:gap-3 px-0 md:px-6 md:max-w-[min(80rem,calc(144svh+3rem+1.5rem))] md:mx-auto pb-4 md:pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category, index) => category.id.startsWith('placeholder-') ? (
          <div key={category.id} aria-hidden="true" className="w-full flex-shrink-0 snap-center px-6 md:px-0 py-4 md:py-0 md:w-auto">
            <div className="aspect-[3/4] max-w-[22rem] md:max-w-none mx-auto rounded-[2.5rem] md:rounded-none bg-parchment animate-pulse motion-reduce:animate-none" />
            <div className="mx-auto mt-6 h-3 w-1/3 rounded bg-ink-100" />
          </div>
        ) : (
          <div
            key={category.id}
            className={`w-full flex-shrink-0 snap-center px-6 md:px-0 py-4 md:py-0 md:w-auto transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12"}`}
            style={{ transitionDelay: `${index * 150}ms` }}
          >
            <Link
              href={`/products?category=${category.id}`}
              aria-label={`Browse ${category.label}`}
              className="group block max-w-[22rem] md:max-w-none mx-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2.5rem] md:rounded-none shadow-xl shadow-black/10 md:shadow-none bg-parchment">
                {category.image && (
                  <Image
                    src={category.image}
                    alt={category.alt}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                )}
              </div>
              <div className="pt-4 pb-1 md:pt-4 md:pb-2 text-center">
                <span className="font-sans font-bold text-xs tracking-[0.2em] uppercase text-ink-900 group-hover:text-brand-600 transition-colors duration-300 px-2">
                  {category.label}
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Pagination Dots (Mobile Only) */}
      <div className="flex justify-center items-center gap-1 mt-1 pb-3 md:hidden">
        {categories.map((_, index) => (
          <button
            key={index}
            onClick={() => {
              if (scrollRef.current) {
                scrollRef.current.scrollTo({
                  left: index * scrollRef.current.clientWidth,
                  behavior: 'smooth'
                });
                setActiveIndex(index);
                currentIndexRef.current = index;
              }
            }}
            className="h-8 min-w-8 px-1.5 flex items-center justify-center"
            aria-label={`Go to slide ${index + 1}`}
            aria-current={activeIndex === index ? 'true' : undefined}
          >
            <span className={`block h-2.5 rounded-full transition-all duration-300 ${activeIndex === index ? 'bg-brand-600 w-5' : 'bg-ink-200 w-2.5'}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
