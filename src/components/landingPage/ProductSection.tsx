"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PRODUCTS_PATH, loadCached, warnFetchFailed } from "../../lib/api";
import { SlowLoadNotice } from "../common/LoadState";
import { useCart } from "../../context/CartContext";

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
}

const DEFAULT_PRODUCTS: Product[] = [];

// Column widths for a centred flex-wrap grid (gap-3 = 0.75rem, md:gap-6 = 1.5rem):
// 2 / 3 / 4 columns. Unlike CSS grid, a short last row or a single product is
// centred instead of left-aligned.
const ITEM_WIDTH =
  "w-[calc((100%-0.75rem)/2)] md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]";


function ProductCard({ product, isVisible, index }: { product: Product; isVisible: boolean; index: number }) {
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

  return (
    <article
      className={`min-w-0 bg-white rounded-2xl overflow-hidden border border-brand-200 hover:shadow-lg hover:shadow-brand-900/10 transition-all duration-300 group flex flex-col h-full motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <Link href={`/products/${product.id}`} className="flex flex-col flex-grow outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 rounded-2xl overflow-hidden">
        {/* Image Area */}
        <div className="relative overflow-hidden aspect-square bg-brand-100 flex-shrink-0">
          {product.images.slice(0, 2).map((img, i) => {
            const hasMultipleImages = product.images.length > 1;
            return (
              <Image
                key={i}
                src={img}
                alt={`${product.name} product image ${i + 1}`}
                fill
                loading={i === 0 && index <= 2 ? "eager" : "lazy"}
                sizes="(max-width: 640px) 280px, (max-width: 1024px) 33vw, 20vw"
                className={`object-cover transition-all duration-500 ease-in-out group-hover:scale-105 ${hasMultipleImages
                  ? i === 0
                    ? "opacity-100 group-hover:opacity-0"
                    : "opacity-0 group-hover:opacity-100"
                  : "opacity-100"
                  }`}
              />
            );
          })}
        </div>

        {/* Content Area */}
        <div className="px-3 sm:px-4 pt-4 pb-3 flex flex-col flex-grow">
          <h3 className="font-sans font-semibold text-sm md:text-base lg:text-lg text-ink-950 leading-snug text-center mb-2 md:mb-3 line-clamp-2 break-words">
            {product.name}
          </h3>

          <div className="flex items-center justify-center gap-1.5 md:gap-2 mb-2">
            <span className="font-sans font-bold text-lg md:text-2xl text-ink-950 tabular-nums">
              {product.currency}{product.currentPrice}
            </span>
          </div>

          <p className="font-sans font-normal text-xs text-ink-600 text-center line-clamp-1">
            {product.benefit}
          </p>
        </div>
      </Link>
      <div className="px-3 sm:px-4 pb-5 sm:pb-6">
        <button
          onClick={handleAddToCart}
          aria-label={`Add ${product.name} to cart`}
          className={`w-full min-h-11 px-2 whitespace-nowrap text-white font-sans font-bold text-[10px] sm:text-[11px] md:text-xs uppercase tracking-wider md:tracking-widest rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 ${isAdded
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

export default function ProductSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [loaded, setLoaded] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadCached(PRODUCTS_PATH, (data: any) => {
        if (data?.success && data.data) {
          const landingProds = data.data.filter((p: any) => p.showOnLandingPage === true);

          const mappedProds = landingProds.map((p: any) => ({
            id: p._id,
            name: p.name,
            images: p.images && p.images.length > 0 ? p.images : ["/products/suncream-1.jpg"],
            rating: p.starRating || 0,
            reviewCount: p.reviewsCount || 0,
            currentPrice: p.variants?.[0]?.price || 0,
            originalPrice: p.variants?.[0]?.oldPrice || p.variants?.[0]?.price || 0,
            currency: "₹",
            benefit: p.keyFeatures || "",
          }));
          setProducts(mappedProds);
        }
        setLoaded(true);
    }).catch((err) => {
      warnFetchFailed("products", err);
      setLoaded(true);
    });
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

  return (
    <section ref={sectionRef} className="bg-brand-50 pt-6 md:pt-12 pb-12 md:pb-20 w-full">
      {/* Section Header */}
      <div className="text-center px-6">
        <h2
          className={`font-serif font-normal text-[clamp(2rem,5vw,3.5rem)] text-ink-950 mb-4 transition-all duration-600 ease-out motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
        >
          Our Products
        </h2>
        <div
          className={`w-16 h-0.5 bg-brand-500 mx-auto mt-4 mb-8 md:mb-12 transition-transform duration-500 delay-200 origin-center motion-reduce:transition-none motion-reduce:transform-none ${isVisible ? "scale-x-100" : "scale-x-0"
            }`}
        />
      </div>

      {/* Product Grid */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="flex flex-wrap justify-center gap-3 md:gap-6 pb-4 md:pb-0">
          {!loaded && products.length === 0 &&
            Array.from({ length: 4 }, (_, i) => (
              <div key={`skeleton-${i}`} aria-hidden="true" className={`${ITEM_WIDTH} ${i === 2 ? "hidden md:block" : i === 3 ? "hidden lg:block" : ""} rounded-2xl overflow-hidden border border-brand-200 bg-white`}>
                <div className="aspect-square bg-brand-100 animate-pulse motion-reduce:animate-none" />
                <div className="p-4 space-y-3">
                  <div className="h-4 w-3/4 mx-auto rounded bg-brand-100" />
                  <div className="h-5 w-1/3 mx-auto rounded bg-brand-100" />
                  <div className="h-11 rounded-full bg-brand-100" />
                </div>
              </div>
            ))}
          {products.map((product, index) => (
            <div
              key={product.id}
              className={products.length === 1 ? "w-full max-w-[18rem] md:max-w-none md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]" : ITEM_WIDTH}
            >
              <ProductCard product={product} isVisible={isVisible} index={index} />
            </div>
          ))}
        </div>
        <SlowLoadNotice active={!loaded && products.length === 0} />
      </div>

      {/* View All Products Button */}
      <div className="flex justify-center mt-8 md:mt-12 px-6">
        <Link
          href="/products"
          className="rounded-full border border-ink-950 text-ink-950 font-sans font-bold text-xs md:text-sm uppercase tracking-widest py-4 px-10 sm:px-12 hover:bg-ink-950 hover:text-cream transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-brand-50"
        >
          VIEW ALL PRODUCTS
        </Link>
      </div>
    </section>
  );
}
