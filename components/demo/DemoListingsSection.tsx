'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import DemoPropertyCard from './DemoPropertyCard';
import DemoSoldOutToast from './DemoSoldOutToast';
import type { DemoListing, DemoTransactionType } from '@/lib/demo/demo-types';

interface DemoListingsSectionProps {
  title?: string;
  subtitle?: string;
  filterType?: DemoTransactionType;
  filterCategory?: string;
  filterCategories?: string[];
  variant?: 'grid' | 'carousel';
  initialCount?: number;
  maxItems?: number;
  diverse?: boolean;
  bg?: string;
  viewAllHref?: string;
  id?: string;
}

/**
 * Isolated showcase section for DEMO "SOLD OUT" property cards.
 * Keeps genuine listings, filters, search, pagination, and admin panel completely untouched.
 */
export default function DemoListingsSection({
  title = 'Sample Property Showcase',
  subtitle = 'Sample closed listings illustrating property variety across Kottayam',
  filterType,
  filterCategory,
  filterCategories,
  variant = 'grid',
  initialCount = 24,
  maxItems = 100,
  diverse = false,
  bg = 'bg-slate-50',
  viewAllHref,
  id = 'demo-showcase',
}: DemoListingsSectionProps) {
  const [items, setItems] = useState<DemoListing[]>([]);
  const [total, setTotal] = useState(0);
  const [visible, setVisible] = useState(initialCount);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DemoListing | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const categoriesKey = filterCategories?.join(',') ?? '';

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('limit', String(maxItems));
    if (filterType) params.set('type', filterType);
    if (filterCategory) params.set('category', filterCategory);
    if (categoriesKey) params.set('categories', categoriesKey);
    if (diverse) params.set('diverse', 'true');

    setLoading(true);
    fetch(`/api/demo-listings?${params.toString()}`)
      .then((r) => r.json())
      .then((json: { data?: DemoListing[]; total?: number }) => {
        setItems(json.data ?? []);
        setTotal(json.total ?? (json.data?.length ?? 0));
      })
      .catch(() => {
        setItems([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [filterType, filterCategory, categoriesKey, maxItems, diverse]);

  if (!loading && items.length === 0) return null;

  const shownItems = variant === 'carousel' ? items : items.slice(0, visible);
  const hasMore = variant === 'grid' && items.length > visible;

  function scrollCarousel(dir: 'left' | 'right') {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' });
  }

  return (
    <section id={id} className={`py-12 border-t border-slate-200/70 ${bg}`}>
      <div className="container-qkit">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h2 className="section-heading">{title}</h2>
            <p className="section-sub">
              {subtitle}
              {!loading && total > 0 ? ` · ${total} sample listings` : ''}
            </p>
          </div>

          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="flex items-center gap-1 text-brand-600 hover:text-brand-700 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              View All Showcase <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {/* Loading skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 skeleton rounded-2xl" />
            ))}
          </div>
        ) : variant === 'carousel' ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              aria-label="Scroll demo listings left"
              className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-colors hidden md:flex"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>

            <div
              ref={scrollRef}
              className="flex gap-5 overflow-x-auto no-scrollbar pb-2 scroll-smooth"
            >
              {shownItems.map((listing) => (
                <div key={listing.id} className="flex-shrink-0 w-72 sm:w-80 flex">
                  <DemoPropertyCard listing={listing} onSelect={setSelected} />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              aria-label="Scroll demo listings right"
              className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-colors hidden md:flex"
            >
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {shownItems.map((listing) => (
                <DemoPropertyCard
                  key={listing.id}
                  listing={listing}
                  onSelect={setSelected}
                />
              ))}
            </div>

            {hasMore && (
              <div className="flex items-center justify-center gap-3 mt-8 flex-wrap">
                <button
                  type="button"
                  onClick={() => setVisible((v) => Math.min(v + 24, items.length))}
                  className="btn-secondary btn-md"
                >
                  Show More ({items.length - visible} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisible(items.length)}
                  className="btn-outline btn-md"
                >
                  Show All {items.length} Listings
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Small message toast shown when any demo card is clicked */}
      <DemoSoldOutToast listing={selected} onDismiss={() => setSelected(null)} />
    </section>
  );
}
