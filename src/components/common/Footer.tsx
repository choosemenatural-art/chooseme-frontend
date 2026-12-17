"use client";

import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail } from "lucide-react";

// Lucide removed brand icons from their core package, so we define them here:
const Instagram = (props: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
  </svg>
);

const contacts = [
  {
    icon: MapPin,
    label: "Visit us",
    value: "Choose me natural soap\n13/208 A, Moochikkal,\nNear Mundakkulam Auditorium,\nMalappuram, 673638",
    href: "https://www.google.com/maps/search/?api=1&query=Moochikkal%2C+Near+Mundakkulam+Auditorium%2C+Malappuram+673638",
  },
  {
    icon: Phone,
    label: "Call us",
    value: "+91 9567 364 459",
    href: "tel:+919567364459",
  },
  {
    icon: Mail,
    label: "Email",
    value: "choosemenatural@gmail.com",
    href: "mailto:choosemenatural@gmail.com",
  },
];

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Shop All", href: "/products" },
  { label: "My Cart", href: "/cart" },
  { label: "My Account", href: "/profile" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

const socials = [
  { icon: Instagram, label: "Visit our Instagram", href: "https://www.instagram.com/choose_me_90" },
];

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <h3 className="font-sans font-semibold text-xs tracking-[0.2em] uppercase text-cream">
        {children}
      </h3>
      <div className="w-8 h-0.5 bg-brand-400 rounded-full mt-2" />
    </div>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-brand-900 w-full border-t border-brand-600">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-8 md:pt-10 pb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-x-8 gap-y-6 lg:gap-x-12">

          {/* Brand */}
          <div className="sm:col-span-2 md:col-span-5 flex flex-col items-start">
            <Link href="/" className="inline-block mb-3 p-2 rounded-2xl bg-cream shadow-md shadow-black/20" aria-label="Choose me natural soap home">
              <div className="relative w-[72px] h-[62px] sm:w-[84px] sm:h-[72px]">
                <Image
                  src="/logo-transparent.png"
                  alt="Choose me natural soap"
                  fill
                  sizes="84px"
                  className="object-contain"
                />
              </div>
            </Link>
            <p className="font-serif text-lg text-cream mb-3 sm:mb-1">Pure botanicals, thoughtfully made.</p>
            <p className="hidden sm:block font-sans text-sm text-cream/75 leading-relaxed mb-3 max-w-sm">
              Natural care crafted with pure ingredients to turn your everyday routine into a refreshing ritual.
            </p>
            <div className="flex gap-3">
              {socials.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 rounded-full border border-white/25 flex items-center justify-center text-cream hover:border-cream hover:bg-cream hover:text-brand-800 transition-colors duration-300"
                >
                  <Icon width={18} height={18} strokeWidth={2} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <nav aria-label="Footer" className="md:col-span-3">
            <ColumnTitle>Quick Links</ColumnTitle>
            <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-6 -my-1">
              {quickLinks.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className="inline-flex min-h-8 items-center font-sans text-sm text-cream/80 hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="md:col-span-4">
            <ColumnTitle>Get In Touch</ColumnTitle>
            <ul className="space-y-2 sm:space-y-2.5">
              {contacts.map(({ icon: Icon, label, value, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    rel="noopener noreferrer"
                    aria-label={`${label}: ${value}`}
                    className="flex items-center sm:items-start gap-3 group"
                  >
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/10 group-hover:bg-white/15 flex items-center justify-center flex-shrink-0 transition-colors duration-200">
                      <Icon size={16} className="text-brand-200" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-sans font-semibold text-[11px] tracking-[0.18em] uppercase text-cream/60 hidden sm:block">
                        {label}
                      </p>
                      <p className="font-sans font-medium text-sm text-cream whitespace-pre-line leading-snug break-words group-hover:text-brand-200 transition-colors">
                        {value}
                      </p>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 pt-3 border-t border-white/15 flex flex-col-reverse md:flex-row items-center justify-between gap-0.5 md:gap-3 text-center">
          <p className="font-sans text-[13px] sm:text-sm text-cream/60">
            © {year} Choose me natural soap. All rights reserved.
          </p>
          <ul className="flex items-center gap-x-5 gap-y-1 flex-wrap justify-center">
            {legalLinks.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className="inline-flex min-h-8 items-center font-sans text-sm text-cream/70 hover:text-white transition-colors">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
