'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { DEMO_SOLD_OUT_MESSAGE, type DemoListing } from '@/lib/demo/demo-types';

interface DemoSoldOutToastProps {
  listing: DemoListing | null;
  onDismiss: () => void;
}

/**
 * Dismissible notice displayed when a Sold Out sample property card is clicked.
 */
export default function DemoSoldOutToast({ listing, onDismiss }: DemoSoldOutToastProps) {
  useEffect(() => {
    if (!listing) return;
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [listing, onDismiss]);

  if (!listing) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[300] w-[calc(100%-2rem)] max-w-md bg-slate-900 text-white rounded-2xl shadow-2xl border border-white/15 px-4 py-3.5 flex items-start gap-3 animate-slide-down"
    >
      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-red-600 text-[10px] font-extrabold tracking-wider uppercase flex-shrink-0 mt-0.5">
        SOLD OUT
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold leading-snug">{DEMO_SOLD_OUT_MESSAGE}</p>
        <p className="text-[11px] text-slate-400 mt-1 truncate">
          Sample listing · {listing.town_panchayat}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
