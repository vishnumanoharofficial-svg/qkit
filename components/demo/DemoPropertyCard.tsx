'use client';

import { useState } from 'react';
import { MapPin, BedDouble, Bath, Move, Ban } from 'lucide-react';
import { cn, formatIndianPrice, formatArea } from '@/lib/utils';
import { CHRISTMAS_THEME } from '@/lib/constants';
import { SantaHatIcon } from '@/components/christmas/ChristmasAccents';
import type { DemoListing } from '@/lib/demo/demo-types';

interface DemoPropertyCardProps {
  listing: DemoListing;
  onSelect: (listing: DemoListing) => void;
  className?: string;
}

/**
 * Isolated DEMO property card matching QKIT's genuine PropertyCard design.
 * - ~60% blurred photo
 * - Prominent "SOLD OUT" badge & stamp
 * - Discreet "DEMO" tag so it cannot be mistaken for verified customer ads
 * - Zero detail navigation, zero Call/WhatsApp/Save actions
 */
export default function DemoPropertyCard({
  listing,
  onSelect,
  className,
}: DemoPropertyCardProps) {
  const [imgError, setImgError] = useState(false);

  const bedrooms = listing.attributes?.bedrooms;
  const bathrooms = listing.attributes?.bathrooms;

  return (
    <button
      type="button"
      onClick={() => onSelect(listing)}
      aria-label={`${listing.title} — SOLD OUT demo listing`}
      className={cn(
        'text-left w-full bg-white rounded-2xl overflow-hidden shadow-card border border-slate-100',
        'hover:shadow-card-hover transition-all duration-300 hover:-translate-y-0.5 flex flex-col cursor-pointer',
        CHRISTMAS_THEME && 'hover:border-red-200/80',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400',
        className
      )}
    >
      {/* ── Blurred Image + SOLD OUT overlay ── */}
      <div className="relative h-48 w-full bg-slate-200 overflow-hidden flex-shrink-0">
        {!imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.image_url}
            alt={`${listing.category_label} in ${listing.town_panchayat} (Demo Sold Out)`}
            loading="lazy"
            className="w-full h-full object-cover blur-[8px] scale-110 brightness-90 saturate-75 select-none"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 text-5xl blur-[1px]">
            🏠
          </div>
        )}

        {/* Subtle dark tint so SOLD OUT badge pops clearly */}
        <div className="absolute inset-0 bg-slate-900/25 pointer-events-none" aria-hidden="true" />

        {/* Prominent centered SOLD OUT stamp */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
          <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white font-heading font-extrabold text-lg tracking-[0.14em] px-5 py-2 rounded-xl shadow-xl border-2 border-white/80 -rotate-6 uppercase">
            SOLD OUT
          </div>
        </div>

        {/* Top-left SOLD OUT pill with optional festive Santa hat */}
        <div className={cn('absolute left-3', CHRISTMAS_THEME ? 'top-3.5' : 'top-3')}>
          <div className="relative inline-flex">
            {CHRISTMAS_THEME && (
              <SantaHatIcon className="absolute -top-2.5 -left-1.5 w-5 h-5 -rotate-12 z-10" />
            )}
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm bg-red-600 text-white uppercase tracking-wide">
              SOLD OUT
            </span>
          </div>
        </div>

        {/* Top-right non-interactive DEMO label (replaces Save/Heart button) */}
        <div className="absolute top-3 right-3 pointer-events-none">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900/75 text-amber-200 border border-white/25 backdrop-blur-sm">
            DEMO
          </span>
        </div>

        {/* Bottom-right category tag */}
        <div className="absolute bottom-2.5 right-3 pointer-events-none">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/55 text-white/90 capitalize backdrop-blur-sm">
            {listing.transaction_type}
          </span>
        </div>
      </div>

      {/* ── Body (matches PropertyCard spacing & heights) ── */}
      <div className="p-4 flex flex-col flex-1 w-full">
        {/* Title */}
        <h3 className="font-heading font-semibold text-slate-900 text-sm leading-snug line-clamp-2 mb-2">
          {listing.title}
        </h3>

        {/* Location */}
        <div className="flex items-center gap-1 text-slate-500 text-xs mb-2.5">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-brand-500" />
          <span className="line-clamp-1 font-medium">{listing.town_panchayat}</span>
        </div>

        {/* Price */}
        <p className="font-heading font-bold text-slate-500 line-through decoration-red-400/80 text-lg mb-3">
          {formatIndianPrice(listing.price, listing.price_unit)}
        </p>

        {/* Specs row: BHK · Baths · Area */}
        <div className="flex items-center gap-0 mb-4 bg-slate-50 rounded-xl px-3 py-2">
          <div className="flex-1 flex flex-col items-center gap-0.5 border-r border-slate-200">
            <BedDouble className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-700">
              {bedrooms ? `${bedrooms} BHK` : '—'}
            </span>
          </div>
          <div className="flex-1 flex flex-col items-center gap-0.5 border-r border-slate-200">
            <Bath className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-700">
              {bathrooms ? `${bathrooms} Bath` : '—'}
            </span>
          </div>
          <div className="flex-1 flex flex-col items-center gap-0.5">
            <Move className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-700">
              {listing.area > 0 ? formatArea(listing.area, listing.area_unit) : '—'}
            </span>
          </div>
        </div>

        <div className="flex-1" />

        {/* Disabled non-transactional status bar (no call / WhatsApp / save) */}
        <div className="flex items-center justify-center gap-1.5 py-2 mb-2 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs font-semibold">
          <Ban className="w-3.5 h-3.5 flex-shrink-0" />
          Sold Out · Demo Listing
        </div>

        {/* Footer cue */}
        <span className="text-center text-xs text-slate-400 font-medium py-1">
          No longer available
        </span>
      </div>
    </button>
  );
}
