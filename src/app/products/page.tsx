"use client";

import { useState, useEffect, Suspense, useCallback, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { CATEGORIES_PATH, PRODUCTS_PATH, cachedGet, peekCached, warnFetchFailed } from "../../lib/api";
import { useSearchParams, useRouter } from "next/navigation";
import { useCart } from "../../context/CartContext";
import { SlidersHorizontal, X, ChevronLeft } from "lucide-react";
import { LoadError, SlowLoadNotice } from "../../components/common/LoadState";

// ─── Data ────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  images: string[];
  rating: number;
  reviewCount: number;
  currentPrice: number;
  originalPrice: number;
  currency: string;
  benefit: string;
  category: string;
}

// Categories and Products will be fetched dynamically



const HISTOGRAM = [
  { height: 15 }, { height: 25 }, { height: 40 }, { height: 80 },
  { height: 100 }, { height: 75 }, { height: 35 }, { height: 20 },
  { height: 45 }, { height: 25 }, { height: 15 }, { height: 10 },
  { height: 8 }, { height: 12 }, { height: 15 }, { height: 12 },
  { height: 10 }, { height: 15 }, { height: 20 }, { height: 15 }
];
const PRICE_MAX = 1200;


// ─── Product Card ─────────────────────────────────────────────────────────────

function ProductCard({ product, index }: { product: Product; index: number }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [isAdded, setIsAdded] = useState(false);
  const { addToCart, savePendingItem } = useCart();

  const router = useRouter();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    const item = {
      id: product.id,
      name: product.name,
      image: product.images[0],
      price: product.currentPrice,
      currency: product.currency,
      quantity: 1,
    };
    const savedUser = localStorage.getItem("chooseme_user");
    if (!savedUser) {
      savePendingItem(item);
      router.push("/sign-in");
      return;
    }
    addToCart(item);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  useEffect(() => {
    const t = setInterval(
      () => setImgIdx((p) => (p + 1) % product.images.length),
      4000
    );
    return () => clearInterval(t);
  }, [product.images.length]);

  return (
    <article
      aria-label={product.name}
      className="min-w-0 bg-white rounded-2xl overflow-hidden border border-brand-200 hover:shadow-lg hover:shadow-brand-900/10 transition-shadow duration-300 group flex flex-col motion-reduce:transition-none"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <Link href={`/products/${product.id}`} className="flex flex-col flex-grow focus:outline-none focus:ring-2 focus:ring-brand-500">
        {/* Image */}
        <div className="relative aspect-square overflow-hidden bg-brand-100">
          {product.images.map((src, i) => {
            // Mount only the previous, current and next photo: stacking every photo
            // made each card download all of them up front (slow on mobile data).
            const n = product.images.length;
            if (i !== imgIdx && i !== (imgIdx + 1) % n && i !== (imgIdx - 1 + n) % n) return null;
            return (
            <Image
              key={i}
              src={src}
              alt={`${product.name} image ${i + 1}`}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
              className={`object-cover transition-opacity duration-500 group-hover:scale-105 group-hover:transition-transform motion-reduce:transition-none ${i === imgIdx ? "opacity-100" : "opacity-0"}`}
            />
            );
          })}
          {/* Dots */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {product.images.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === imgIdx ? "bg-white" : "bg-white/50"}`} />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="px-3 sm:px-4 pt-4 pb-3 flex flex-col flex-grow text-center">
          <h3 className="font-sans font-semibold text-sm md:text-base text-ink-900 leading-snug mb-2 md:mb-3 line-clamp-2 break-words">
            {product.name}
          </h3>
          <div className="flex items-center justify-center gap-1.5 md:gap-2 mb-2">
            <span className="font-bold text-lg md:text-xl text-ink-900">{product.currency}{product.currentPrice}</span>
          </div>
          <p className="text-xs text-ink-500 line-clamp-1 mb-2">{product.benefit}</p>
        </div>
      </Link>
      <div className="px-4 pb-6">
        <button
          onClick={handleAddToCart}
          aria-label={`Add ${product.name} to cart`}
          className={`w-full min-h-11 px-2 whitespace-nowrap text-white font-bold text-[10px] sm:text-[11px] md:text-xs uppercase tracking-wider md:tracking-widest rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 motion-reduce:transition-none ${isAdded
            ? "bg-brand-800"
            : "bg-brand-600 hover:bg-brand-700"
            }`}
        >
          {isAdded ? "ADDED TO CART" : "ADD TO CART"}
        </button>
      </div>
    </article>
  );
}

// ─── Filter Sidebar ───────────────────────────────────────────────────────────

interface FilterSidebarProps {
  categories: { id: string; label: string }[];
  activeCategory: string;
  minPrice: number;
  maxPrice: number;
  pendingMin: number;
  pendingMax: number;
  onCategoryChange: (id: string) => void;
  onMinChange: (v: number) => void;
  onMaxChange: (v: number) => void;
  onApply: () => void;
  onClear: () => void;
}

function FilterSidebar({
  categories, activeCategory, pendingMin, pendingMax,
  onCategoryChange, onMinChange, onMaxChange, onApply, onClear,
}: FilterSidebarProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const getPercent = (val: number) => (val / PRICE_MAX) * 100;

  const handleTrackClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const val = Math.round(pct * PRICE_MAX);
      const midpoint = (pendingMin + pendingMax) / 2;
      if (val < midpoint) onMinChange(Math.min(val, pendingMax - 1));
      else onMaxChange(Math.max(val, pendingMin + 1));
    },
    [pendingMin, pendingMax, onMinChange, onMaxChange]
  );

  return (
    <aside aria-label="Product filters" className="p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-sans font-bold text-xl tracking-wider uppercase text-ink-950">FILTERS</h2>
        <button onClick={onClear} className="font-sans font-semibold text-sm text-brand-600 hover:text-brand-700 transition-colors">
          CLEAR
        </button>
      </div>

      {/* Category */}
      <div>
        <p className="font-sans font-semibold text-xs tracking-[0.15em] uppercase text-ink-400 mb-4">
          SHOP BY CATEGORY
        </p>
        <div className="flex flex-col gap-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              aria-pressed={activeCategory === cat.id}
              onClick={() => onCategoryChange(cat.id)}
              className={`px-5 py-3 rounded-xl font-sans font-medium text-sm text-left transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${activeCategory === cat.id
                ? "bg-ink-950 text-cream"
                : "bg-white text-ink-800 border border-brand-200 hover:bg-brand-100"
                }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <p className="font-sans font-bold text-sm tracking-[0.15em] uppercase text-ink-400 mb-6 px-1">
          PRICE RANGE
        </p>

        <div className="px-2 mb-8">
          {/* Histogram */}
          <div className="h-20 flex items-end gap-1 mb-0 relative z-0">
            {HISTOGRAM.map((bar, i) => (
              <div
                key={i}
                style={{ height: `${bar.height}%` }}
                className="flex-1 rounded-full bg-brand-300"
              />
            ))}
          </div>

          {/* Slider track */}
          <div
            ref={trackRef}
            onClick={handleTrackClick}
            className="relative h-3 w-full cursor-pointer z-10 -mt-1"
          >
            {/* Unselected track (invisible or very faint to allow clicking) */}
            <div className="absolute inset-0 h-4 bg-transparent rounded-full -translate-y-0.5" />

            {/* Active track */}
            <div
              className="absolute h-3.5 bg-brand-600 rounded-full top-1/2 -translate-y-1/2"
              style={{ left: `${getPercent(pendingMin)}%`, right: `${100 - getPercent(pendingMax)}%` }}
            />

            {/* Min handle */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 bg-white rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.2)] flex items-center justify-center cursor-grab"
              style={{ left: `${getPercent(pendingMin)}%` }}
            >
              <div className="w-3.5 h-3.5 bg-brand-600 rounded-full" />
            </div>

            {/* Max handle */}
            <div
              className="absolute top-1/2 -translate-y-1/2 translate-x-1/2 w-7 h-7 bg-white rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.2)] flex items-center justify-center cursor-grab"
              style={{ right: `${100 - getPercent(pendingMax)}%` }}
            >
              <div className="w-3.5 h-3.5 bg-brand-600 rounded-full" />
            </div>
          </div>
        </div>

        {/* Min/Max inputs */}
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="font-sans font-semibold text-[10px] tracking-wider uppercase text-ink-400 mb-1">MIN (₹)</p>
            <input
              type="number"
              aria-label="Minimum price"
              value={pendingMin}
              min={0}
              max={pendingMax - 1}
              onChange={(e) => onMinChange(Math.min(Number(e.target.value), pendingMax - 1))}
              className="w-full bg-white border border-brand-200 rounded-lg px-4 py-3 text-center font-bold text-lg text-ink-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <span className="text-ink-400 mt-5 font-bold">—</span>
          <div className="flex-1">
            <p className="font-sans font-semibold text-[10px] tracking-wider uppercase text-ink-400 mb-1">MAX (₹)</p>
            <input
              type="number"
              aria-label="Maximum price"
              value={pendingMax}
              min={pendingMin + 1}
              max={PRICE_MAX}
              onChange={(e) => onMaxChange(Math.max(Number(e.target.value), pendingMin + 1))}
              className="w-full bg-white border border-brand-200 rounded-lg px-4 py-3 text-center font-bold text-lg text-ink-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* Apply */}
        <button
          onClick={onApply}
          className="mt-4 w-full bg-brand-600 text-white py-4 rounded-xl font-bold text-sm tracking-[0.15em] uppercase hover:bg-brand-700 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 motion-reduce:transition-none"
        >
          APPLY FILTER
        </button>
      </div>
    </aside>
  );
}

// ─── Pagination Component ─────────────────────────────────────────────────────

function Pagination({ currentPage, totalPages, onPageChange }: { currentPage: number, totalPages: number, onPageChange: (p: number) => void }) {
  if (totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div className="flex justify-center mt-12 mb-4">
      <div className="flex items-center border border-brand-200 rounded overflow-hidden">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="px-4 py-2 font-sans text-sm text-ink-600 bg-brand-100 hover:bg-brand-200 disabled:opacity-50 disabled:cursor-not-allowed border-r border-brand-200 transition-colors"
        >
          Previous
        </button>
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`px-4 py-2 font-sans text-sm border-r border-brand-200 transition-colors ${currentPage === p
              ? "bg-brand-600 text-white"
              : "bg-white text-brand-600 hover:bg-brand-50"
              }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="px-4 py-2 font-sans text-sm bg-white text-brand-600 hover:bg-brand-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );
}

// ─── Main Page Content ─────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = [
  { id: "all", label: "All Categories" },
];

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [pendingMin, setPendingMin] = useState(0);
  const [pendingMax, setPendingMax] = useState(PRICE_MAX);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;

  useEffect(() => {
    const apply = (prodJson: any, catJson: any) => {
        if (catJson?.success && catJson.data) {
          const activeBackendCats = catJson.data.filter((c: any) => c.status === 'ACTIVE');
          const dynamicCategories = [
            { id: "all", label: "All Categories" },
            ...activeBackendCats.map((c: any) => ({
              id: c.name.toLowerCase().replace(/\s+/g, '-'),
              label: c.name
            }))
          ];
          setCategories(dynamicCategories);

          if (prodJson?.success && prodJson.data) {
            const activeCatNames = activeBackendCats.map((c: any) => c.name.toLowerCase());

            const activeProducts = prodJson.data.filter((p: any) =>
              activeCatNames.includes((p.category || "").toLowerCase())
            );

            const mappedProds = activeProducts.map((p: any) => ({
              id: p._id,
              name: p.name,
              images: p.images && p.images.length > 0 ? p.images : ["/products/suncream-1.jpg"],
              rating: p.starRating || 0,
              reviewCount: p.reviewsCount || 0,
              currentPrice: p.variants?.[0]?.price || 0,
              originalPrice: p.variants?.[0]?.oldPrice || p.variants?.[0]?.price || 0,
              currency: "₹",
              benefit: p.keyFeatures || "",
              category: p.category ? p.category.toLowerCase().replace(/\s+/g, '-') : "all",
            }));
            setProducts(mappedProds);
          }
        }
    };

    // Render instantly from the session cache when available, then refresh.
    const cachedProds = peekCached(PRODUCTS_PATH);
    const cachedCats = peekCached(CATEGORIES_PATH);
    const hasCache = !!(cachedProds && cachedCats);
    if (hasCache) {
      apply(cachedProds, cachedCats);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setFailed(false);

    Promise.all([cachedGet(PRODUCTS_PATH), cachedGet(CATEGORIES_PATH)])
      .then(([prodJson, catJson]) => {
        if (prodJson !== cachedProds || catJson !== cachedCats) apply(prodJson, catJson);
      })
      .catch((error) => {
        warnFetchFailed("products", error);
        if (!hasCache) setFailed(true);
      })
      .finally(() => setLoading(false));
  }, [attempt]);

  useEffect(() => {
    const category = searchParams.get("category");
    if (category && categories.some(c => c.id === category)) {
      setActiveCategory(category);
    } else if (category === "all") {
      setActiveCategory("all");
    }
    const search = searchParams.get("search");
    if (search !== null) {
      setSearchTerm(search);
    } else {
      setSearchTerm("");
    }
  }, [searchParams, categories]);

  const handleApply = () => {
    setMinPrice(pendingMin);
    setMaxPrice(pendingMax);
    setDrawerOpen(false);
  };

  const handleClear = () => {
    setActiveCategory("all");
    setPendingMin(0);
    setPendingMax(PRICE_MAX);
    setMinPrice(0);
    setMaxPrice(PRICE_MAX);
    setSearchTerm("");
  };

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (activeCategory === "all" || p.category.toLowerCase() === activeCategory.toLowerCase()) &&
          p.currentPrice >= minPrice &&
          p.currentPrice <= maxPrice &&
          (searchTerm === "" ||
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.benefit.toLowerCase().includes(searchTerm.toLowerCase()))
      ),
    [activeCategory, minPrice, maxPrice, products, searchTerm]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, minPrice, maxPrice, searchTerm]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedProducts = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Close drawer on escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Lock scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  const sidebarProps: FilterSidebarProps = {
    categories, activeCategory, minPrice, maxPrice, pendingMin, pendingMax,
    onCategoryChange: setActiveCategory,
    onMinChange: setPendingMin,
    onMaxChange: setPendingMax,
    onApply: handleApply,
    onClear: handleClear,
  };

  return (
    <div className="flex-1 bg-cream pt-30">
      <div className="flex min-h-[calc(100vh-5rem)]">

        {/* ── Desktop Sidebar ─────────────────────────────────────── */}
        <aside className="hidden lg:block w-72 xl:w-80 bg-brand-50 border-r border-brand-200 sticky top-20 h-[calc(100vh-5rem)] overflow-y-auto shrink-0">
          <FilterSidebar {...sidebarProps} />
        </aside>

        {/* ── Mobile Drawer ────────────────────────────────────────── */}
        {drawerOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-brand-950/40 lg:hidden"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="fixed inset-y-0 left-0 z-50 w-80 max-w-full bg-brand-50 overflow-y-auto lg:hidden shadow-2xl">
              <div className="flex items-center justify-between px-6 pt-6 pb-2">
                <span className="font-bold text-xl uppercase tracking-wider text-ink-900">Filters</span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close filters"
                  className="p-2 rounded-full hover:bg-brand-100 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <FilterSidebar {...sidebarProps} />
            </div>
          </>
        )}

        {/* ── Main Content ─────────────────────────────────────────── */}
        <main className="flex-1 p-5 md:p-8 overflow-hidden">
          {/* Mobile Back to Home */}
          <Link
            href="/"
            className="md:hidden inline-flex items-center gap-2 text-ink-700 hover:text-ink-900 mb-5 transition-colors text-sm font-semibold bg-brand-50 border border-brand-200 px-5 py-2.5 rounded-full shadow-sm"
          >
            <ChevronLeft size={16} />
            Back to Home
          </Link>

          {/* Results Bar + Mobile Filter Toggle */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-brand-50 border border-brand-200 rounded-xl px-5 py-4 mb-6 gap-4">
            <div>
              <p className="font-sans text-base text-ink-600">
                Showing{" "}
                <span className="font-bold text-ink-900">{filtered.length}</span>
                {" "}of{" "}
                <span className="font-bold text-ink-900">{products.length}</span>
                {" "}Products
              </p>
              {searchTerm && (
                <p className="font-sans text-sm text-ink-500 mt-1">
                  Search results for: <span className="font-bold text-ink-900">&quot;{searchTerm}&quot;</span>
                  <button onClick={() => setSearchTerm("")} className="ml-3 text-brand-600 hover:underline text-xs">Clear search</button>
                </p>
              )}
            </div>
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden flex items-center gap-2 font-sans font-bold text-sm text-ink-700 border border-brand-200 rounded-xl px-4 py-2 hover:bg-brand-50 transition-colors"
            >
              <SlidersHorizontal size={16} />
              Filters
            </button>
          </div>

          {/* Product Grid */}
          {loading ? (
            <>
              {/* Same grid and card shape as the real cards, so nothing jumps when they arrive. */}
              <div aria-hidden="true" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 md:gap-7">
                {Array.from({ length: ITEMS_PER_PAGE }, (_, i) => (
                  <div key={i} className="bg-white rounded-2xl overflow-hidden border border-brand-200 flex flex-col">
                    <div className="aspect-square bg-brand-100 animate-pulse motion-reduce:animate-none" />
                    <div className="px-3 sm:px-4 pt-4 pb-3 space-y-3">
                      <div className="h-4 w-3/4 mx-auto rounded bg-brand-100" />
                      <div className="h-4 w-1/3 mx-auto rounded bg-brand-100" />
                      <div className="h-10 rounded-full bg-brand-100" />
                    </div>
                  </div>
                ))}
              </div>
              <SlowLoadNotice active={loading} />
            </>
          ) : failed ? (
            <LoadError what="products" onRetry={() => setAttempt((a) => a + 1)} />
          ) : filtered.length > 0 ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 md:gap-7">
                {paginatedProducts.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </div>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(p) => {
                  setCurrentPage(p);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-4xl mb-4">🔍</p>
              <h3 className="font-serif text-2xl text-ink-900 mb-2">No products found</h3>
              <p className="font-sans text-base text-ink-500 mb-6">
                Try adjusting your filters or clearing them to see all products.
              </p>
              <button
                onClick={handleClear}
                className="bg-brand-600 text-white font-bold text-sm uppercase tracking-widest px-8 py-3 rounded-full hover:bg-brand-700 transition-colors"
              >
                CLEAR FILTERS
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ─── Main Page Wrapper ───────────────────────────────────────────────────────

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="flex-1 bg-cream pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-brand-600"></div>
      </div>
    }>
      <ProductsContent />
    </Suspense>
  );
}
