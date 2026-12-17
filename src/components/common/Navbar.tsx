"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { PRODUCTS_PATH, loadCached, BACKEND_ORIGIN, warnFetchFailed } from "../../lib/api";
import { Search, User, ShoppingBag, X, Menu, LogOut } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "../../context/CartContext";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { cartCount, clearCart } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [liveResults, setLiveResults] = useState<any[]>([]);
  const [isDesktopSearchFocused, setIsDesktopSearchFocused] = useState(false);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const wantsProducts = isSearchOpen || isDesktopSearchFocused;

  // Fetch products when search opens
  useEffect(() => {
    if (wantsProducts && allProducts.length === 0) {
      loadCached(PRODUCTS_PATH, (data: any) => {
        if (data?.success && data.data) {
          setAllProducts(data.data);
        }
      }).catch((err) => {
        warnFetchFailed("search products", err);
      });
    }
  }, [wantsProducts, allProducts.length]);

  // Update live results when query changes
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase();
      const filtered = allProducts.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.keyFeatures && p.keyFeatures.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
      ).slice(0, 5);
      setLiveResults(filtered);
    } else {
      setLiveResults([]);
    }
  }, [searchQuery, allProducts]);

  const getImageUrl = (url: string) => {
    if (!url) return null;
    if (url.startsWith('/uploads/')) {
      const BASE_URL = BACKEND_ORIGIN;
      return `${BASE_URL}${url}`;
    }
    return url;
  };

  const handleResultClick = (id: string) => {
    router.push(`/products/${id}`);
    setIsSearchOpen(false);
    setSearchQuery("");
    desktopSearchRef.current?.blur();
  };

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("chooseme_user"));
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem("chooseme_user");
    localStorage.removeItem("chooseme_cart");
    setIsLoggedIn(false);
    clearCart();
    router.push("/sign-in");
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Auto-focus input when search opens
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  const handleToggleSearch = () => {
    if (!isSearchOpen) {
      setIsMobileMenuOpen(false);
    }
    setIsSearchOpen(!isSearchOpen);
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
      setSearchQuery("");
      desktopSearchRef.current?.blur();
    }
  };

  const toggleMobileMenu = () => {
    if (!isMobileMenuOpen) {
      setIsSearchOpen(false);
    }
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 h-24 lg:h-28 px-6 lg:px-12 flex items-center justify-between border-b ${scrolled ? "bg-brand-900/95 backdrop-blur-md shadow-md shadow-black/30 border-brand-600" : "bg-brand-900 border-brand-600"
        }`}
    >
      {/* ── Mobile Menu Toggle & Profile (Left on Mobile) ── */}
      <div className="flex md:hidden flex-1 justify-start items-center gap-1 relative z-20 pointer-events-none">
        <button
          onClick={toggleMobileMenu}
          className="p-2 -ml-2 text-cream hover:text-brand-300 transition-colors duration-200 pointer-events-auto"
          aria-label="Toggle mobile menu"
        >
          {isMobileMenuOpen ? <X size={24} strokeWidth={2} /> : <Menu size={24} strokeWidth={2} />}
        </button>
        <Link
          href={isLoggedIn ? "/profile" : "/sign-in"}
          className="p-2 text-cream hover:text-brand-300 transition-colors duration-200 pointer-events-auto"
          aria-label="Account"
        >
          <User size={22} strokeWidth={2} />
        </Link>
      </div>

      {/* ── Logo (Center on Mobile, Left on Desktop) ── */}
      <div className="absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0 flex items-center z-10">
        <Link href="/" className="flex-shrink-0 block p-1.5 rounded-2xl bg-cream shadow-md shadow-black/20" aria-label="Choose me natural soap home">
          <div className="relative h-[3.25rem] lg:h-[4.25rem] aspect-[769/664]">
            <Image
              src="/logo-transparent.png"
              alt="Choose me natural soap"
              fill
              sizes="80px"
              className="object-contain"
              priority
            />
          </div>
        </Link>
      </div>

      {/* ── Center: Nav links (Hidden on mobile) ── */}
      <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-8 lg:gap-12">
        <Link
          href="/"
          className="font-sans font-black text-base tracking-[0.15em] uppercase text-cream hover:text-brand-300 transition-colors duration-200"
        >
          HOME
        </Link>
        <Link
          href="/products"
          className="font-sans font-black text-base tracking-[0.15em] uppercase text-cream hover:text-brand-300 transition-colors duration-200"
        >
          SHOP
        </Link>
      </nav>

      {/* ── Right: Search & Utilities ── */}
      <div className="flex items-center justify-end gap-2 md:gap-4 flex-1 md:flex-none relative z-20 pointer-events-none md:pointer-events-auto">

        {/* --- Mobile Always Visible Icons --- */}
        <div className="flex md:hidden items-center gap-1 sm:gap-2 pointer-events-auto">
          {/* Search Trigger */}
          <button
            onClick={handleToggleSearch}
            className="p-2 text-cream hover:text-brand-300 transition-colors duration-200"
            aria-label="Toggle search"
          >
            <Search size={22} strokeWidth={2} />
          </button>

          <Link
            href="/cart"
            className="relative p-2 flex items-center justify-center text-cream hover:text-brand-300 transition-colors duration-200"
            aria-label="Cart"
          >
            <ShoppingBag size={22} strokeWidth={2} />
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-cream text-brand-900 text-[9px] font-bold rounded-full flex items-center justify-center border border-brand-900">
                {cartCount}
              </span>
            )}
          </Link>

        </div>

        {/* --- Desktop / Tablet Area --- */}
        <div className="hidden md:flex items-center gap-4 relative min-h-[40px]">
          {/* Search bar (desktop) */}
          <div className="hidden lg:block relative w-48 xl:w-72">
            <form onSubmit={handleSearch} className="relative">
              <input
                ref={desktopSearchRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsDesktopSearchFocused(true)}
                onBlur={() => setIsDesktopSearchFocused(false)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full bg-white/10 border border-white/20 rounded-full pl-5 pr-11 py-2.5 text-cream placeholder:text-cream/60 focus:outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-300/20 transition-all duration-300 text-[15px]"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/70 hover:text-white transition-colors duration-200"
                aria-label="Submit search"
              >
                <Search size={20} strokeWidth={2} />
              </button>
            </form>

            {/* Live results; mousedown is cancelled so the input keeps focus and clicks register */}
            {isDesktopSearchFocused && searchQuery.trim().length > 0 && (
              <div
                onMouseDown={(e) => e.preventDefault()}
                className="absolute top-full right-0 w-80 mt-3 bg-cream border border-ink-100 rounded-2xl shadow-xl overflow-hidden z-50"
              >
                {liveResults.length > 0 ? (
                  <>
                    <ul>
                      {liveResults.map(p => {
                        const imgUrl = getImageUrl(p.images?.[0]);
                        return (
                          <li key={p._id} className="border-b border-ink-50 last:border-0">
                            <button
                              onClick={() => handleResultClick(p._id)}
                              className="w-full flex items-center gap-4 px-4 py-3 hover:bg-ink-50 transition-colors text-left"
                            >
                              <div className="w-10 h-10 bg-ink-100 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                                {imgUrl ? (
                                  <img src={imgUrl} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                  <ShoppingBag size={16} className="text-ink-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-ink-900 truncate">{p.name}</p>
                                <p className="text-xs text-ink-500 truncate">{p.category}</p>
                              </div>
                              <span className="text-xs font-bold text-brand-600 shrink-0">₹{p.variants?.[0]?.price}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      onClick={handleSearch}
                      className="w-full text-center py-3 bg-ink-50 font-bold text-[11px] uppercase tracking-widest text-brand-600 hover:text-brand-700 hover:bg-brand-50 transition-colors border-t border-ink-100"
                    >
                      View all results for &quot;{searchQuery}&quot;
                    </button>
                  </>
                ) : (
                  <div className="px-4 py-5 text-center text-sm text-ink-400 font-medium">
                    No products found for &quot;{searchQuery}&quot;
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Search toggle (tablet only, opens the drop-down search) */}
          <button
            onClick={handleToggleSearch}
            className="lg:hidden flex items-center text-cream hover:text-brand-300 transition-colors duration-200"
            aria-label="Toggle search"
          >
            {isSearchOpen ? <X size={24} strokeWidth={2} /> : <Search size={24} strokeWidth={2} />}
          </button>

          {/* Cart Icon */}
          <Link
            href="/cart"
            className="relative w-10 h-10 flex items-center justify-center text-cream hover:text-brand-300 transition-colors duration-200"
            aria-label="Cart"
          >
            <ShoppingBag size={24} strokeWidth={2} className="w-6 h-6" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 bg-cream text-brand-900 text-[10px] font-bold rounded-full flex items-center justify-center border border-brand-900">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Account Icon */}
          <Link
            href="/profile"
            className="w-10 h-10 flex items-center justify-center text-cream hover:text-brand-300 transition-colors duration-200"
            aria-label="Account"
          >
            <User size={24} strokeWidth={2} className="w-6 h-6" />
          </Link>

          {/* Logout Icon */}
          {isLoggedIn && (
            <button
              onClick={handleLogout}
              className="w-10 h-10 flex items-center justify-center text-cream hover:text-red-300 transition-colors duration-200"
              aria-label="Log out"
            >
              <LogOut size={20} strokeWidth={2} className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Mobile Search Overlay ── */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-24 left-0 right-0 bg-brand-900 border-b border-brand-600 px-6 py-4 lg:hidden shadow-lg z-40"
          >
            <form onSubmit={handleSearch} className="flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="w-full bg-white/10 border-2 border-brand-300 rounded-full pl-5 pr-12 py-2.5 text-cream placeholder:text-cream/60 focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/70 hover:text-white transition-colors"
                  aria-label="Submit search"
                >
                  <Search size={20} strokeWidth={2} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="text-cream/70 hover:text-white p-2"
              >
                <X size={24} />
              </button>
            </form>

            {/* Mobile Live Results Dropdown */}
            {searchQuery.trim().length > 0 && (
              <div className="mt-4 bg-cream border border-ink-100 rounded-xl shadow-sm overflow-hidden">
                {liveResults.length > 0 ? (
                  <>
                    <ul>
                      {liveResults.map(p => {
                        const imgUrl = getImageUrl(p.images?.[0]);
                        return (
                          <li key={p._id} className="border-b border-ink-50 last:border-0">
                            <button
                              onClick={() => handleResultClick(p._id)}
                              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-ink-50 transition-colors text-left"
                            >
                              <div className="w-10 h-10 bg-ink-100 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                                {imgUrl ? (
                                  <img src={imgUrl} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                  <ShoppingBag size={16} className="text-ink-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-ink-900 truncate">{p.name}</p>
                                <p className="text-xs text-ink-500">{p.category}</p>
                              </div>
                              <span className="text-xs font-bold text-brand-600 shrink-0">₹{p.variants?.[0]?.price}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      onClick={handleSearch}
                      className="w-full text-center py-3 bg-ink-50 font-bold text-xs text-brand-600 hover:text-brand-700 transition-colors border-t border-ink-100"
                    >
                      View all results for &quot;{searchQuery}&quot;
                    </button>
                  </>
                ) : (
                  <div className="px-4 py-4 text-center text-sm text-ink-400 font-medium">
                    No products found
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Mobile Menu Overlay ── */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="absolute top-24 left-0 right-0 bg-brand-900 border-b border-brand-600 shadow-lg z-30 md:hidden overflow-hidden"
          >
            <nav className="flex flex-col px-6 py-4 gap-2">
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="font-sans font-bold text-base tracking-[0.15em] uppercase text-cream hover:text-brand-300 transition-colors py-3 border-b border-white/10"
              >
                HOME
              </Link>
              <Link
                href="/products"
                onClick={() => setIsMobileMenuOpen(false)}
                className="font-sans font-bold text-base tracking-[0.15em] uppercase text-cream hover:text-brand-300 transition-colors py-3"
              >
                SHOP
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
