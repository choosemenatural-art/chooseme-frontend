"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { CATEGORIES_PATH, PRODUCTS_PATH, cachedGet, peekCached, warnFetchFailed } from "../../../lib/api";
import { useParams, useRouter } from "next/navigation";
import {
  ShoppingBag, ChevronRight,
  Plus, Minus, Check,
} from "lucide-react";
import { useCart } from "../../../context/CartContext";
import { LoadError, SlowLoadNotice } from "../../../components/common/LoadState";

// ─── Data ─────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  tagline: string;
  images: string[];
  rating: number;
  reviewCount: number;
  currentPrice: number;
  originalPrice: number;
  currency: string;
  category: string;
  benefits: string[];
  ingredients: string;
  howToUse: string;
  sizes: string[];
}

// Data will be fetched dynamically from backend


// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [products, setProducts] = useState<Product[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [showAllThumbs, setShowAllThumbs] = useState(false);
  const { addToCart, savePendingItem } = useCart();

  useEffect(() => {
    const apply = (prodJson: any, catJson: any) => {
        let activeCatNames: string[] = [];
        if (catJson?.success && catJson.data) {
          activeCatNames = catJson.data
            .filter((c: any) => c.status === 'ACTIVE')
            .map((c: any) => c.name.toLowerCase());
        }

        if (prodJson?.success && prodJson.data) {
          const activeProducts = prodJson.data.filter((p: any) =>
            activeCatNames.includes((p.category || "").toLowerCase())
          );

          const mapped = activeProducts.map((p: any) => ({
            id: p._id,
            name: p.name,
            tagline: p.description || "",
            images: p.images && p.images.length > 0 ? p.images : ["/products/suncream-1.jpg"],
            rating: p.starRating || 0,
            reviewCount: p.reviewsCount || 0,
            currentPrice: p.variants?.[0]?.price || 0,
            originalPrice: p.variants?.[0]?.oldPrice || p.variants?.[0]?.price || 0,
            currency: "₹",
            category: p.category || "all",
            benefits: p.keyFeatures ? p.keyFeatures.split(/,|\n/).map((s: string) => s.trim()).filter(Boolean) : ["Premium Quality"],
            ingredients: p.description || "Refer to packaging",
            howToUse: "Follow instructions on packaging",
            sizes: p.variants && p.variants.length > 0 ? p.variants.map((v: any) => v.volume) : ["Standard"],
          }));
          setProducts(mapped);
          const found = mapped.find((p: any) => p.id === id) || null;
          setProduct(found);
        }
    };
    if (!id) return;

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
        warnFetchFailed("product", error);
        if (!hasCache) setFailed(true);
      })
      .finally(() => setLoading(false));
  }, [id, attempt]);

  const handleAddToCart = () => {
    if (!product) return;

    const item = {
      id: product.id,
      name: product.name,
      image: product.images[0],
      price: product.currentPrice,
      currency: product.currency,
      size: product.sizes?.[selectedSize],
      quantity: qty,
    };
    const savedUser = localStorage.getItem("chooseme_user");
    if (!savedUser) {
      savePendingItem(item);
      router.push("/sign-in");
      return;
    }

    addToCart(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  // Reset qty when variant changes
  const handleSizeChange = (i: number) => {
    setSelectedSize(i);
    setQty(1);
  };

  if (loading) {
    // Mirrors the real layout (breadcrumb, square gallery, details column).
    return (
      <div className="flex-1 bg-cream pt-30" aria-busy="true">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20 py-4">
          <div className="h-3 w-48 rounded bg-ink-100" />
        </div>
        <section aria-hidden="true" className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 xl:gap-20">
            <div className="aspect-square rounded-3xl bg-ink-100 animate-pulse motion-reduce:animate-none" />
            <div className="flex flex-col gap-4">
              <div className="h-9 w-3/4 rounded bg-ink-100" />
              <div className="h-5 w-1/3 rounded bg-ink-100" />
              <div className="h-8 w-1/4 rounded bg-ink-100" />
              <div className="h-24 w-full rounded bg-ink-100" />
              <div className="h-14 w-full rounded-full bg-ink-100" />
            </div>
          </div>
        </section>
        <SlowLoadNotice active={loading} />
      </div>
    );
  }

  if (failed) {
    return (
      <div className="flex-1 bg-cream pt-24 flex items-center justify-center">
        <LoadError what="this product" onRetry={() => setAttempt((a) => a + 1)} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex-1 bg-cream pt-24 flex flex-col items-center justify-center text-center px-6">
        <p className="text-6xl mb-4">🔍</p>
        <h1 className="font-sans font-bold text-3xl text-ink-900 mb-2">Product Not Found</h1>
        <p className="text-ink-500 mb-8">We couldn&apos;t find the product you&apos;re looking for.</p>
        <Link
          href="/products"
          className="bg-brand-600 text-white font-bold text-sm uppercase tracking-widest px-8 py-3.5 rounded-full hover:bg-brand-700 transition-colors"
        >
          Browse All Products
        </Link>
      </div>
    );
  }


  return (
    <div className="flex-1 bg-cream pt-30">

      {/* ── Breadcrumb ── */}
      <nav
        className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20 py-4 flex items-center gap-2 text-xs font-sans text-ink-400"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="hover:text-ink-700 transition-colors">Home</Link>
        <ChevronRight size={12} />
        <Link href="/products" className="hover:text-ink-700 transition-colors">Products</Link>
        <ChevronRight size={12} />
        <span className="text-ink-700 font-semibold line-clamp-1">{product.name}</span>
      </nav>

      {/* ── Main Section ── */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 xl:gap-20">

          {/* ── Left: Image Gallery ── */}
          <div className="flex flex-col gap-4">
            {/* Main Image */}
            <div className="relative aspect-square rounded-3xl overflow-hidden bg-ink-50 border border-ink-100">
              {product.images.map((src, i) => (
                <Image
                  key={i}
                  src={src}
                  alt={`${product.name} view ${i + 1}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority={i === 0}
                  className={`object-cover transition-opacity duration-500 ${i === activeImage ? "opacity-100" : "opacity-0"
                    }`}
                />
              ))}
            </div>

            {/* Thumbnails */}
            {product.images.length > 1 && (
              <div className={`flex gap-3 ${showAllThumbs ? "flex-wrap" : "flex-nowrap md:flex-wrap overflow-hidden"}`}>
                {product.images.map((src, i) => {
                  const isFourth = i === 3;
                  const isExtra = i > 3;
                  const hasMore = product.images.length > 4;

                  return (
                    <button
                      key={i}
                      onClick={() => {
                        setActiveImage(i);
                        if (isFourth && hasMore && !showAllThumbs) {
                          setShowAllThumbs(true);
                        }
                      }}
                      aria-label={`View image ${i + 1}`}
                      className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition-all duration-200 flex-shrink-0 ${i === activeImage ? "border-ink-950 shadow-md" : "border-ink-200 hover:border-ink-400"
                        } ${!showAllThumbs && isExtra && hasMore ? "hidden md:block" : ""}`}
                    >
                      <Image src={src} alt={`Thumbnail ${i + 1}`} fill sizes="80px" className="object-cover" />
                      {!showAllThumbs && isFourth && hasMore && (
                        <div className="absolute inset-0 bg-brand-950/40 flex md:hidden items-center justify-center text-white backdrop-blur-[1px]">
                          <Plus size={28} strokeWidth={2.5} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Right: Product Info ── */}
          <div className="flex flex-col">
            {/* Category */}
            <p className="font-sans font-semibold text-xs tracking-[0.2em] uppercase text-brand-600 mb-3">
              {product.category}
            </p>

            {/* Name */}
            <h1 className="font-serif font-normal text-3xl md:text-4xl text-ink-900 leading-tight mb-3">
              {product.name}
            </h1>

            {/* Tagline */}
            <div className="mb-5">
              <p className={`font-sans text-ink-500 text-base leading-relaxed whitespace-pre-wrap transition-all duration-300 ${!isDescriptionExpanded ? 'line-clamp-3' : ''}`}>
                {product.tagline}
              </p>
              {product.tagline && product.tagline.length > 150 && (
                <button
                  onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                  className="text-brand-600 font-semibold text-sm mt-1 hover:text-brand-800 transition-colors inline-block"
                >
                  {isDescriptionExpanded ? 'Read Less' : 'Read More'}
                </button>
              )}
            </div>

            {/* Divider */}
            <div className="h-px bg-ink-100 mb-6" />

            {/* Price */}
            <div className="flex items-end gap-3 mb-2">
              <span className="font-sans font-bold text-4xl text-ink-900">
                {product.currency}{product.currentPrice}
              </span>
            </div>
            <div className="mb-6" />

            {/* Size Selector */}
            {product.sizes.length > 1 && (
              <div className="mb-6">
                <p className="font-sans font-semibold text-sm text-ink-700 mb-3 uppercase tracking-[0.1em]">
                  Size
                </p>
                <div className="flex gap-2 flex-wrap">
                  {product.sizes.map((size, i) => {
                    return (
                      <button
                        key={size}
                        onClick={() => handleSizeChange(i)}
                        className={`px-5 py-2.5 rounded-xl font-sans font-semibold text-sm border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 relative ${i === selectedSize
                          ? "border-ink-950 bg-ink-950 text-cream"
                          : "border-ink-200 text-ink-600 hover:border-ink-400 bg-cream"
                          }`}
                        aria-pressed={i === selectedSize}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <p className="font-sans font-semibold text-sm text-ink-700 uppercase tracking-[0.1em]">
                  Quantity
                </p>
              </div>
              <div className="inline-flex items-center border-2 border-ink-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-12 h-12 flex items-center justify-center text-ink-600 hover:bg-ink-50 transition-colors disabled:opacity-40"
                  disabled={qty <= 1}
                >
                  <Minus size={16} />
                </button>
                <span className="w-14 text-center font-bold text-lg text-ink-900 select-none">
                  {qty}
                </span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-12 h-12 flex items-center justify-center text-ink-600 hover:bg-ink-50 transition-colors disabled:opacity-40"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                onClick={handleAddToCart}
                aria-label="Add to cart"
                className={`flex-1 flex items-center justify-center gap-2.5 py-4 rounded-full font-bold text-sm uppercase tracking-widest transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 ${added
                  ? "bg-brand-800 text-white"
                  : "bg-brand-600 text-white hover:bg-brand-700"
                  }`}
              >
                {added ? (
                  <><Check size={18} /> Added to Cart</>
                ) : (
                  <><ShoppingBag size={18} /> Add to Cart</>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Related Products ── */}
      <section className="bg-cream py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20">
          <div className="flex items-center justify-between mb-10">
            <h2 className="font-serif font-normal text-[clamp(1.75rem,4vw,2.25rem)] text-ink-900">
              You May Also Like
            </h2>
            <Link
              href="/products"
              className="font-sans font-bold text-sm text-brand-600 hover:text-brand-800 transition-colors uppercase tracking-wider"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {products.filter((p) => p.id !== product.id).slice(0, 4).map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.id}`}
                className="group bg-cream rounded-2xl overflow-hidden border border-ink-100 hover:shadow-lg transition-shadow duration-300 flex flex-col"
              >
                <div className="relative aspect-square overflow-hidden bg-ink-50">
                  <Image
                    src={p.images[0]}
                    alt={p.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4 text-center">
                  <p className="font-sans font-bold text-sm text-ink-900 line-clamp-2 mb-2">{p.name}</p>
                  <p className="font-bold text-base text-ink-900">{p.currency}{p.currentPrice}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
