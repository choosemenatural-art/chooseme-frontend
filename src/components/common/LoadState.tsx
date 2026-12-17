"use client";

import { useEffect, useState } from "react";

// The API sleeps on Render's free tier and takes ~30-50s to wake. Past this
// delay a load is almost certainly a cold start, so say so instead of leaving
// a skeleton that looks stuck.
const SLOW_MS = 5000;

/** "Waking up the store…" line, shown only once `active` has lasted SLOW_MS. */
export function SlowLoadNotice({ active }: { active: boolean }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [active]);

  return (
    <p role="status" aria-live="polite" className="text-center font-sans text-sm text-ink-500 py-4 min-h-[1.25rem]">
      {active && slow ? "Waking up the store, this can take up to a minute on the first visit…" : ""}
    </p>
  );
}

/** Shown when a load failed and there is nothing cached to fall back on. */
export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center py-24 text-center px-6">
      <h3 className="font-serif text-2xl text-ink-900 mb-2">Couldn&apos;t load {what}</h3>
      <p className="font-sans text-base text-ink-500 mb-6">
        The store may still be waking up or your connection dropped. Please try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="bg-brand-600 text-white font-bold text-sm uppercase tracking-widest px-8 py-3 rounded-full hover:bg-brand-700 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
