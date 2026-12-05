"use client";

import { useState, useEffect } from "react";
import { ArrowUp, MessageCircle } from "lucide-react";

export default function FloatingActions() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] md:right-6 md:bottom-6 z-40 flex flex-col items-center gap-2 md:gap-3 pointer-events-none">
      {/* Scroll to Top */}
      <button
        onClick={scrollToTop}
        className={`pointer-events-auto w-10 h-10 md:w-12 md:h-12 rounded-full bg-white text-brand-800 border border-ink-200 shadow-lg shadow-brand-950/10 hover:bg-brand-50 hover:scale-110 transition-all duration-300 flex items-center justify-center ${
          showScrollTop ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 !pointer-events-none"
        } motion-reduce:transition-none motion-reduce:transform-none`}
        aria-label="Scroll to top"
      >
        <ArrowUp size={20} />
      </button>

      {/* WhatsApp */}
      <a
        href="https://wa.me/917510638367"
        target="_blank"
        rel="noopener noreferrer"
        className="pointer-events-auto w-11 h-11 md:w-14 md:h-14 rounded-full bg-brand-600 text-white shadow-lg shadow-brand-950/20 hover:bg-brand-700 hover:scale-110 transition-all duration-200 flex items-center justify-center motion-reduce:transition-none motion-reduce:transform-none"
        aria-label="Contact us on WhatsApp"
      >
        <MessageCircle size={20} />
      </a>


    </div>
  );
}
