"use client";

import { ShieldCheck } from "lucide-react";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row pt-24">
      {/* ── Left Panel: Brand Context ── */}
      <div className="bg-brand-50 md:w-1/2 flex flex-col justify-center px-6 py-10 md:p-16 lg:p-24 relative overflow-hidden">
        {/* Subtle decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-brand-200/60 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-brand-300/40 to-transparent rounded-full blur-2xl" />

        <div className="max-w-lg mx-auto relative z-10 w-full">
          <p className="font-sans font-bold text-xs uppercase tracking-[0.25em] text-ink-800 mb-6 md:mb-8">
            CHOOSEME LUXURY COMMERCE
          </p>

          <h1 className="font-serif font-normal text-4xl md:text-5xl lg:text-6xl text-brand-900 leading-tight mb-6">
            Welcome back to your everyday self-care ritual.
          </h1>

          <p className="font-sans text-ink-600 text-base leading-relaxed mb-12 max-w-sm">
            Sign in to access your curated collection, track orders, and enjoy a seamless shopping journey.
          </p>

          <div className="flex items-center gap-3 text-ink-700">
            <ShieldCheck size={20} className="text-ink-900" />
            <span className="font-sans font-medium text-sm">Secure Authentication</span>
          </div>
        </div>
      </div>

      {/* ── Right Panel: Google Sign In ── */}
      <div className="bg-cream md:w-1/2 flex flex-col justify-center px-6 py-10 md:p-16 lg:p-24">
        <div className="max-w-lg mx-auto w-full">
          <h2 className="font-sans font-bold text-4xl md:text-5xl text-ink-900 mb-3">
            Sign In
          </h2>
          <p className="font-sans text-ink-500 text-base mb-10">
            Continue with your Google account. New here? Your account is created automatically.
          </p>

          <GoogleAuthButton mode="signin" />
        </div>
      </div>
    </div>
  );
}
