import type { Metadata } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import Navbar from "../components/common/Navbar";
import FloatingActions from "../components/common/FloatingActions";
import Footer from "../components/common/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Choose me natural soap | Natural Personal Care",
  description: "Choose me natural soap: natural, premium personal care for your everyday self-care ritual.",
  applicationName: "Choose me natural soap",
};

import { CartProvider } from "../context/CartContext";
import { ToastProvider } from "../context/ToastContext";
import GoogleOAuthWrapper from "../components/auth/GoogleOAuthWrapper";

import { preconnect } from "react-dom";
import { BACKEND_ORIGIN } from "../lib/apiBase";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Open the connection to the API early so the first data requests start
  // without paying DNS + TLS setup after the page has hydrated.
  try {
    preconnect(new URL(BACKEND_ORIGIN).origin, { crossOrigin: "anonymous" });
  } catch {
    // Malformed NEXT_PUBLIC_API_URL: skip the hint.
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col relative bg-cream text-ink-900" suppressHydrationWarning>
        <ToastProvider>
          <CartProvider>
            <GoogleOAuthWrapper>
              <Navbar />
              {children}
              <Footer />
              <FloatingActions />
            </GoogleOAuthWrapper>
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

