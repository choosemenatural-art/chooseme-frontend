import type { NextConfig } from "next";
import { BACKEND_ORIGIN } from "./src/lib/apiBase";

const nextConfig: NextConfig = {
  // Hide the floating Next.js dev badge (bottom-left "N"): on phones it sat
  // over page content and looked like a stray carousel arrow. Dev-only anyway.
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "imgs.search.brave.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  // Same-origin /api/* -> backend. Used by the browser in development (see
  // USE_API_PROXY in src/lib/apiBase.ts) so localhost hits no CORS checks.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_ORIGIN}/api/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/shop",
        destination: "/products",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
