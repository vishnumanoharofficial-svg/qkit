'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PropertyCard from '@/components/property/PropertyCard';
import DemoListingsSection from '@/components/demo/DemoListingsSection';
import DemoPropertyCard from '@/components/demo/DemoPropertyCard';
import DemoSoldOutToast from '@/components/demo/DemoSoldOutToast';
import {
  Search, MapPin, Home, Building2, Trees, Landmark, Store, Grid3x3,
  ChevronDown, ShieldCheck, Users, Tag, ChevronLeft, ChevronRight,
  ArrowRight, Phone, MessageCircle, Plus, Sparkles,
} from 'lucide-react';
import { cn, formatIndianPrice } from '@/lib/utils';
import { CHRISTMAS_THEME } from '@/lib/constants';
import { SnowflakeOverlay } from '@/components/christmas/ChristmasAccents';
import type { PropertyListing } from '@/lib/types';
import type { DemoListing } from '@/lib/demo/demo-types';

// ─── Constants ────────────────────────────────────────────────────────────────

const PROPERTY_TYPES = [
  { label: 'House',      icon: Home,       slug: 'houses' },
  { label: 'Apartment',  icon: Building2,  slug: 'apartments' },
  { label: 'Villa',      icon: Home,       slug: 'houses' },
  { label: 'Land',       icon: Trees,      slug: 'residential-plots' },
  { label: 'Commercial', icon: Store,      slug: 'commercial' },
  { label: 'Plot',       icon: Grid3x3,    slug: 'residential-plots' },
];

const BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Under ₹20 Lakhs', value: '0-2000000' },
  { label: '₹20–50 Lakhs', value: '2000000-5000000' },
  { label: '₹50 L–1 Crore', value: '5000000-10000000' },
  { label: '₹1–2 Crore', value: '10000000-20000000' },
  { label: 'Above ₹2 Crore', value: '20000000-' },
];




const TRUST_BADGES = [
  { icon: ShieldCheck, label: 'Verified Listings' },
  { icon: Users,       label: 'Direct Owners' },
  { icon: Tag,         label: 'No Brokerage' },
];

// ─── Hero Search Component ────────────────────────────────────────────────────

function HeroSearch() {
  const [purposeOpen, setPurposeOpen]   = useState(false);
  const [typeOpen, setTypeOpen]         = useState(false);
  const [budgetOpen, setBudgetOpen]     = useState(false);
  const [purpose, setPurpose]           = useState('Buy');
  const [propType, setPropType]         = useState('Any Type');
  const [budget, setBudget]             = useState('Any Budget');
  const [selectedCategory, setSelectedCategory] = useState<typeof PROPERTY_TYPES[number] | null>(null);

  const purposeRef = useRef<HTMLDivElement>(null);
  const typeRef    = useRef<HTMLDivElement>(null);
  const budgetRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (purposeRef.current && !purposeRef.current.contains(e.target as Node)) setPurposeOpen(false);
      if (typeRef.current && !typeRef.current.contains(e.target as Node)) setTypeOpen(false);
      if (budgetRef.current && !budgetRef.current.contains(e.target as Node)) setBudgetOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  function handleSearch() {
    const slug = selectedCategory?.slug ?? '';
    const purposeMap: Record<string, string> = { Buy: 'sale', Rent: 'rent', Lease: 'lease' };
    const type = purposeMap[purpose] ?? 'sale';
    const params = new URLSearchParams();
    if (type !== 'sale') params.set('type', type);
    if (slug) params.set('category', slug);
    const qs = params.toString();
    window.location.href = `/properties${qs ? `?${qs}` : ''}`;
  }

  return (
    <div className="w-full max-w-3xl">
      {/* Search Card — outer div has NO overflow-hidden so dropdowns can escape */}
      <div className="bg-white rounded-2xl shadow-2xl">
        <div className="flex flex-col sm:flex-row items-stretch">
          {/* Location */}
          <div className="flex items-center gap-2 px-4 py-3.5 border-b sm:border-b-0 sm:border-r border-slate-100 flex-shrink-0 sm:min-w-[140px] rounded-tl-2xl sm:rounded-bl-2xl">
            <MapPin className="w-4 h-4 text-brand-600 flex-shrink-0" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Location</p>
              <p className="text-sm font-semibold text-slate-800">Kottayam</p>
            </div>
          </div>

          {/* Property Type */}
          <div ref={typeRef} className="relative flex-1 border-b sm:border-b-0 sm:border-r border-slate-100">
            <button
              onClick={() => { setTypeOpen(v => !v); setPurposeOpen(false); setBudgetOpen(false); }}
              className="w-full flex items-center gap-2 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors"
            >
              <Home className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-400 font-medium">Property Type</p>
                <p className="text-sm font-semibold text-slate-800 truncate">{propType}</p>
              </div>
              <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform flex-shrink-0', typeOpen && 'rotate-180')} />
            </button>
            {typeOpen && (
              <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 z-[200] animate-slide-down">
                <button onClick={() => { setPropType('Any Type'); setSelectedCategory(null); setTypeOpen(false); }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors mb-1">
                  Any Type
                </button>
                {PROPERTY_TYPES.map(pt => (
                  <button key={pt.label} onClick={() => { setPropType(pt.label); setSelectedCategory(pt); setTypeOpen(false); }}
                    className={cn('w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors',
                      propType === pt.label ? 'bg-brand-50 text-brand-700 font-medium' : 'text-slate-600 hover:bg-slate-50')}>
                    {pt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Budget */}
          <div ref={budgetRef} className="relative flex-1 border-b sm:border-b-0 border-slate-100">
            <button
              onClick={() => { setBudgetOpen(v => !v); setPurposeOpen(false); setTypeOpen(false); }}
              className="w-full flex items-center gap-2 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors"
            >
              <span className="text-slate-400 text-base flex-shrink-0">₹</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-400 font-medium">Budget</p>
                <p className="text-sm font-semibold text-slate-800 truncate">{budget}</p>
              </div>
              <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform flex-shrink-0', budgetOpen && 'rotate-180')} />
            </button>
            {budgetOpen && (
              <div className="absolute top-full left-0 mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 z-[200] animate-slide-down">
                {BUDGET_OPTIONS.map(opt => (
                  <button key={opt.label} onClick={() => { setBudget(opt.label); setBudgetOpen(false); }}
                    className={cn('w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors',
                      budget === opt.label ? 'bg-brand-50 text-brand-700 font-medium' : 'text-slate-600 hover:bg-slate-50')}>
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Button */}
          <button
            onClick={handleSearch}
            className="flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-semibold text-sm px-6 py-3.5 transition-colors flex-shrink-0 rounded-b-2xl sm:rounded-b-none sm:rounded-r-2xl"
          >
            <Search className="w-4 h-4" />
            <span>Search Properties</span>
          </button>
        </div>
      </div>

      {/* Purpose tabs */}
      <div className="flex items-center gap-1 mt-3">
        {['Buy', 'Rent', 'Lease'].map(p => (
          <button
            key={p}
            onClick={() => setPurpose(p)}
            className={cn(
              'px-5 py-1.5 rounded-full text-sm font-semibold transition-all border',
              purpose === p
                ? 'bg-white text-brand-700 border-white shadow-sm'
                : 'text-white/80 border-white/30 hover:border-white/60 hover:text-white'
            )}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Category Icons Row ───────────────────────────────────────────────────────

function CategoryIcons() {
  const [active, setActive] = useState('House');

  return (
    <div className="flex items-center gap-4 sm:gap-8 flex-wrap">
      {PROPERTY_TYPES.map(({ label, icon: Icon, slug }) => (
        <Link
          key={label}
          href={`/properties?category=${slug}`}
          onClick={() => setActive(label)}
          className="flex flex-col items-center gap-2 group cursor-pointer"
        >
          <div className={cn(
            'w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-all',
            active === label
              ? 'bg-white text-brand-600 shadow-lg scale-105'
              : 'bg-white/15 text-white hover:bg-white/25'
          )}>
            <Icon className="w-6 h-6" />
          </div>
          <span className={cn(
            'text-xs font-medium transition-colors',
            active === label ? 'text-white' : 'text-white/80'
          )}>
            {label}
          </span>
        </Link>
      ))}
    </div>
  );
}

// ─── Featured / Recent Properties Carousel ───────────────────────────────────

type MixedRecentCard =
  | { kind: 'active'; item: PropertyListing }
  | { kind: 'demo'; item: DemoListing };

/**
 * Naturally interleave active listings with selected Sold Out sample cards,
 * keeping active listings leading the row.
 */
function interleaveRecentCards(active: PropertyListing[], soldOutSamples: DemoListing[]): MixedRecentCard[] {
  const result: MixedRecentCard[] = [];
  let ai = 0;
  let di = 0;

  while (ai < active.length || di < soldOutSamples.length) {
    // Place 2 active cards when available, then 1 Sold Out sample card
    for (let step = 0; step < 2 && ai < active.length; step++) {
      result.push({ kind: 'active', item: active[ai++] });
    }
    if (di < soldOutSamples.length) {
      result.push({ kind: 'demo', item: soldOutSamples[di++] });
    }
  }
  return result;
}

function FeaturedProperties({
  listings,
  demoListings,
}: {
  listings: PropertyListing[];
  demoListings: DemoListing[];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedDemo, setSelectedDemo] = useState<DemoListing | null>(null);

  function scroll(dir: 'left' | 'right') {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' });
  }

  const mixedCards = interleaveRecentCards(listings, demoListings);
  if (mixedCards.length === 0) return null;

  return (
    <section className="py-12 bg-white">
      <div className="container-qkit">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="section-heading">Featured Properties</h2>
            <p className="section-sub">Handpicked recent &amp; closed properties in Kottayam</p>
          </div>
          <Link href="/properties" className="flex items-center gap-1 text-brand-600 hover:text-brand-700 text-sm font-semibold transition-colors whitespace-nowrap">
            View All Properties <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="relative">
          {/* Prev arrow */}
          <button onClick={() => scroll('left')}
            className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-colors hidden md:flex">
            <ChevronLeft className="w-5 h-5 text-slate-600" />
          </button>

          <div ref={scrollRef}
            className="flex gap-5 overflow-x-auto no-scrollbar pb-2 scroll-smooth">
            {mixedCards.map(entry => (
              <div
                key={entry.kind === 'active' ? entry.item.id : `mixed-${entry.item.id}`}
                className="flex-shrink-0 w-72 sm:w-80 flex"
              >
                {entry.kind === 'active' ? (
                  <PropertyCard listing={entry.item} className="w-full" />
                ) : (
                  <DemoPropertyCard listing={entry.item} onSelect={setSelectedDemo} />
                )}
              </div>
            ))}
          </div>

          {/* Next arrow */}
          <button onClick={() => scroll('right')}
            className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-colors hidden md:flex">
            <ChevronRight className="w-5 h-5 text-slate-600" />
          </button>
        </div>
      </div>

      <DemoSoldOutToast listing={selectedDemo} onDismiss={() => setSelectedDemo(null)} />
    </section>
  );
}

// ─── Explore by Location ──────────────────────────────────────────────────────

type LocationCard = {
  name: string;
  type: 'town' | 'taluk';
  count: number;
  filterKey: string;
  filterValue: string;
};

// Curated background images keyed by lowercase location name — fallback to gradient
const LOCATION_IMAGES: Record<string, string> = {
  'kottayam':       'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=400&q=70',
  'changanassery':  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=70',
  'pala':           'https://images.unsplash.com/photo-1494783367193-149034c05e8f?w=400&q=70',
  'ettumanoor':     'https://images.unsplash.com/photo-1552083375-1447ce886485?w=400&q=70',
  'vaikom':         'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=400&q=70',
  'kanjirappally':  'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=400&q=70',
  'ponkunnam':      'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=400&q=70',
  'kaduthuruthy':   'https://images.unsplash.com/photo-1482192505345-5852310b1252?w=400&q=70',
  'erattupetta':    'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=400&q=70',
  'meenachil':      'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=400&q=70',
  'kumarakom':      'https://images.unsplash.com/photo-1552083375-1447ce886485?w=400&q=70',
  'erumeli':        'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=400&q=70',
};

function getLocationImage(name: string): string {
  const key = name.toLowerCase().trim();
  // Exact match
  if (LOCATION_IMAGES[key]) return LOCATION_IMAGES[key];
  // Partial match
  const partial = Object.keys(LOCATION_IMAGES).find(k => key.includes(k) || k.includes(key));
  if (partial) return LOCATION_IMAGES[partial];
  // Default Kerala landscape
  return 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=70';
}

function ExploreLocations() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [locations, setLocations] = useState<LocationCard[]>([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    fetch('/api/locations/popular')
      .then(r => r.json())
      .then(json => setLocations(json.locations ?? []))
      .catch(() => setLocations([]))
      .finally(() => setLoading(false));
  }, []);

  function scroll(dir: 'left' | 'right') {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -240 : 240, behavior: 'smooth' });
  }

  // Skeleton cards while loading
  const skeletons = Array.from({ length: 5 });

  return (
    <section className="py-12 bg-slate-50">
      <div className="container-qkit">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="section-heading">Explore by Location</h2>
            <p className="section-sub">
              {loading ? 'Loading active areas…' : `Areas with active listings in Kottayam`}
            </p>
          </div>
          <div className="hidden md:flex gap-2">
            <button onClick={() => scroll('left')} className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <button onClick={() => scroll('right')} className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
          {loading ? (
            skeletons.map((_, i) => (
              <div key={i} className="flex-shrink-0 w-40 sm:w-48 h-36 rounded-2xl skeleton" />
            ))
          ) : locations.length === 0 ? (
            <p className="text-slate-400 text-sm py-8">No locations with listings yet.</p>
          ) : (
            locations.map(loc => {
              // Build filter URL — use the correct DB column key
              const params = new URLSearchParams();
              params.set(loc.filterKey, loc.filterValue);
              const href = `/properties?${params.toString()}`;

              return (
                <Link
                  key={loc.name}
                  href={href}
                  className="flex-shrink-0 w-40 sm:w-48 relative rounded-2xl overflow-hidden group cursor-pointer"
                >
                  <div className="h-32 sm:h-36 bg-slate-200 relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getLocationImage(loc.name)}
                      alt={loc.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                    {/* Location name */}
                    <p className="absolute bottom-7 left-3 right-3 text-white text-sm font-bold drop-shadow leading-tight">{loc.name}</p>
                    {/* Listing count badge */}
                    <div className="absolute bottom-2 left-3 flex items-center gap-1">
                      <span className="text-white/80 text-[11px] font-medium">
                        {loc.count} {loc.count === 1 ? 'listing' : 'listings'}
                      </span>
                    </div>
                    {/* Taluk badge */}
                    {loc.type === 'taluk' && (
                      <div className="absolute top-2 right-2 bg-brand-600/80 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                        Taluk
                      </div>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Reusable Property Listing Carousel (real PropertyCards like Featured) ─────

function PropertyListingCarousel({
  title,
  subtitle,
  apiUrl,
  viewAllHref,
  bg = 'bg-white',
  badgeColor = 'bg-brand-600',
}: {
  title: string;
  subtitle: string;
  apiUrl: string;
  viewAllHref: string;
  bg?: string;
  badgeColor?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    fetch(apiUrl)
      .then(r => r.json())
      .then(res => setListings(res.data ?? []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [apiUrl]);

  function scroll(dir: 'left' | 'right') {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' });
  }

  // If not loading and no listings — skip rendering this section entirely
  if (!loading && listings.length === 0) return null;

  return (
    <section className={`py-12 ${bg}`}>
      <div className="container-qkit">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="section-heading">{title}</h2>
            <p className="section-sub">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Desktop scroll arrows */}
            <div className="hidden md:flex gap-2">
              <button onClick={() => scroll('left')}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
                <ChevronLeft className="w-4 h-4 text-slate-600" />
              </button>
              <button onClick={() => scroll('right')}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </button>
            </div>
            <Link href={viewAllHref}
              className="flex items-center gap-1 text-brand-600 hover:text-brand-700 text-sm font-semibold transition-colors whitespace-nowrap">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loading ? (
          /* Skeleton shimmer cards */
          <div className="flex gap-5 overflow-hidden">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="flex-shrink-0 w-72 h-80 skeleton rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="relative">
            {/* Prev arrow — desktop only */}
            <button onClick={() => scroll('left')}
              className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-colors hidden md:flex">
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>

            <div ref={scrollRef} className="flex gap-5 overflow-x-auto no-scrollbar pb-2 scroll-smooth">
              {listings.map(l => (
                <div key={l.id} className="flex-shrink-0 w-72 sm:w-80">
                  <PropertyCard listing={l} />
                </div>
              ))}
            </div>

            {/* Next arrow — desktop only */}
            <button onClick={() => scroll('right')}
              className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-colors hidden md:flex">
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── How It Works ─────────────────────────────────────────────────────────────

function HowItWorks() {
  const steps = [
    { num: '01', title: 'Search Property', desc: 'Browse thousands of verified listings in Kottayam district.', icon: Search },
    { num: '02', title: 'Contact Owner', desc: 'Call or WhatsApp the seller directly — no middlemen.', icon: Phone },
    { num: '03', title: 'Visit & Finalize', desc: 'Visit the property and close the deal at your terms.', icon: ShieldCheck },
  ];

  return (
    <section className="py-14 bg-white border-t border-slate-100">
      <div className="container-qkit">
        <div className="text-center mb-10">
          <h2 className="section-heading">How It Works</h2>
          <p className="section-sub">Find your property in 3 simple steps</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-8">
          {steps.map(({ num, title, desc, icon: Icon }) => (
            <div key={num} className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto mb-4">
                <Icon className="w-8 h-8 text-brand-600" />
              </div>
              <p className="text-xs font-bold text-brand-400 uppercase tracking-widest mb-1">{num}</p>
              <h3 className="font-heading font-bold text-slate-900 text-lg mb-2">{title}</h3>
              <p className="text-slate-500 text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── CTA Banner ───────────────────────────────────────────────────────────────

function CTABanner() {
  return (
    <section className="relative py-14 bg-brand-600 overflow-hidden">
      {CHRISTMAS_THEME && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 25%, #ffffff 1.5px, transparent 1.5px), radial-gradient(circle at 82% 70%, #fde68a 2px, transparent 2px), radial-gradient(circle at 65% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 30% 80%, #ffffff 1.5px, transparent 1.5px)',
          }}
          aria-hidden="true"
        />
      )}
      <div className="relative container-qkit text-center">
        <h2 className="font-heading font-bold text-3xl sm:text-4xl text-white mb-3">
          Want to Sell or Rent Your Property?
        </h2>
        <p className="text-brand-100 text-base sm:text-lg mb-8 max-w-xl mx-auto">
          Post your property for free and reach thousands of genuine buyers in Kottayam.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link href="/post-property"
            className="inline-flex items-center gap-2 bg-white text-brand-700 font-bold px-8 py-3.5 rounded-xl hover:bg-brand-50 transition-colors text-base">
            <Plus className="w-5 h-5" />
            Post Property Free
          </Link>
          <Link href="/properties"
            className="inline-flex items-center gap-2 border-2 border-white/40 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors text-base">
            Browse Properties
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [listings, setListings]         = useState<PropertyListing[]>([]);
  const [recentSoldOut, setRecentSoldOut] = useState<DemoListing[]>([]);
  const [loading, setLoading]           = useState(true);
  const [user, setUser]                 = useState<{ name?: string } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/properties?status=published&limit=10&sort=newest')
        .then(r => r.json())
        .then(res => (res.data ?? []) as PropertyListing[])
        .catch(() => [] as PropertyListing[]),
      fetch('/api/demo-listings?limit=8&diverse=true')
        .then(r => r.json())
        .then(res => (res.data ?? []) as DemoListing[])
        .catch(() => [] as DemoListing[]),
    ])
      .then(([activeData, demoData]) => {
        setListings(activeData);
        setRecentSoldOut(demoData);
      })
      .finally(() => setLoading(false));

    // Check session for logged-in user
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(({ user }) => setUser(user ?? null))
      .catch(() => setUser(null));
  }, []);

  return (
    <>
      <Header />
      {CHRISTMAS_THEME && <SnowflakeOverlay />}

      <main>
        {/* ── HERO ──────────────────────────────────────────── */}
        <section className="relative min-h-[90vh] md:min-h-screen flex flex-col justify-center pt-16 overflow-hidden">
          {/* Background image */}
          <div className="absolute inset-0 bg-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1920&q=80"
              alt="Kottayam Kerala"
              className="w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70 md:bg-gradient-to-r md:from-black/70 md:via-black/50 md:to-transparent" />
          </div>

          <div className="relative container-qkit py-16 md:py-24">
            <div className="max-w-2xl">
              {/* Eyebrow */}
              <p className="text-brand-300 text-sm sm:text-base font-semibold uppercase tracking-[0.2em] mb-3 flex items-center gap-2 flex-wrap">
                {CHRISTMAS_THEME && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[11px] tracking-wider text-amber-200 normal-case">
                    <Sparkles className="w-3 h-3 text-amber-300" /> Season&apos;s Greetings
                  </span>
                )}
                <span>Find Your Perfect Property in</span>
              </p>

              {/* Headline */}
              <h1 className="font-heading font-extrabold text-5xl sm:text-6xl md:text-7xl text-white leading-tight mb-4">
                Kottayam
              </h1>

              {/* Sub */}
              <p className="text-slate-200 text-base sm:text-lg mb-10 max-w-lg leading-relaxed">
                Buy, Rent or Lease properties across Kottayam district.<br className="hidden sm:block" />
                Trusted listings. Verified owners. Hassle-free experience.
              </p>

              {/* Search bar */}
              <HeroSearch />

              {/* Post Ad CTA — shown only when logged in */}
              {user && (
                <div className="mt-5 flex items-center gap-3">
                  <Link
                    href="/post-property"
                    className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/30 hover:border-white/50 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-all group"
                  >
                    <span className="w-5 h-5 bg-brand-500 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-brand-400 transition-colors">
                      <Plus className="w-3 h-3 text-white" />
                    </span>
                    Post Your Ad Free
                  </Link>
                  <span className="text-white/50 text-xs">
                    List your property — it&apos;s free &amp; instant
                  </span>
                </div>
              )}
            </div>

            {/* Category icons */}
            <div className="mt-10 md:mt-14">
              <CategoryIcons />
            </div>
          </div>

          {/* Trust badges */}
          <div className="relative bg-black/40 backdrop-blur-sm border-t border-white/10">
            <div className="container-qkit py-4">
              <div className="flex items-center justify-end gap-6 sm:gap-10 flex-wrap">
                {TRUST_BADGES.map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 text-white text-sm font-medium">
                    <Icon className="w-4 h-4 text-brand-300" />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURED PROPERTIES ────────────────────────────── */}
        {loading ? (
          <section className="py-12 bg-white">
            <div className="container-qkit">
              <div className="h-8 skeleton w-48 mb-2 rounded" />
              <div className="h-4 skeleton w-36 mb-8 rounded" />
              <div className="flex gap-5 overflow-hidden">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex-shrink-0 w-72 h-80 skeleton rounded-2xl" />
                ))}
              </div>
            </div>
          </section>
        ) : (
          <FeaturedProperties listings={listings} demoListings={recentSoldOut} />
        )}

        {/* ── EXPLORE BY LOCATION ────────────────────────────── */}
        <ExploreLocations />

        {/* ── HOUSES & VILLAS FOR RENT ────────────────────────── */}
        <PropertyListingCarousel
          title="Houses & Villas for Rent"
          subtitle="Rental homes available now in Kottayam"
          apiUrl="/api/properties?status=published&type=rent&category=houses&limit=10&sort=newest"
          viewAllHref="/properties?type=rent&category=houses"
          bg="bg-white"
        />

        {/* ── APARTMENTS FOR RENT ──────────────────────────────── */}
        <PropertyListingCarousel
          title="Apartments & Flats for Rent"
          subtitle="Furnished & unfurnished apartments in Kottayam"
          apiUrl="/api/properties?status=published&type=rent&category=apartments&limit=10&sort=newest"
          viewAllHref="/properties?type=rent&category=apartments"
          bg="bg-slate-50"
        />

        {/* ── BUY HOUSES & VILLAS ─────────────────────────────── */}
        <PropertyListingCarousel
          title="Buy Houses & Villas"
          subtitle="Own your dream home in Kottayam district"
          apiUrl="/api/properties?status=published&type=sale&category=houses&limit=10&sort=newest"
          viewAllHref="/properties?type=sale&category=houses"
          bg="bg-white"
        />

        {/* ── RESIDENTIAL PLOTS FOR SALE ──────────────────────── */}
        <PropertyListingCarousel
          title="Residential Plots for Sale"
          subtitle="Buy a plot and build your dream home"
          apiUrl="/api/properties?status=published&type=sale&category=residential-plots&limit=10&sort=newest"
          viewAllHref="/properties?type=sale&category=residential-plots"
          bg="bg-slate-50"
        />

        {/* ── OFFICE / COMMERCIAL SPACES ───────────────────────── */}
        <PropertyListingCarousel
          title="Commercial & Office Spaces"
          subtitle="Shops, offices & commercial properties in Kottayam"
          apiUrl="/api/properties?status=published&category=office-spaces&limit=10&sort=newest"
          viewAllHref="/properties?category=office-spaces"
          bg="bg-white"
        />

        {/* ── ALL PROPERTIES FOR SALE ──────────────────────────── */}
        <PropertyListingCarousel
          title="Properties for Sale"
          subtitle="Buy residential & commercial properties across Kottayam"
          apiUrl="/api/properties?status=published&type=sale&limit=10&sort=newest"
          viewAllHref="/properties?type=sale"
          bg="bg-slate-50"
        />

        {/* ── SAMPLE PROPERTY SHOWCASE ─────────────────────── */}
        <DemoListingsSection
          title="Sample Property Showcase"
          subtitle="Sample closed listings illustrating property variety across Kottayam"
          variant="carousel"
          maxItems={16}
          diverse
          bg="bg-white"
          viewAllHref="/properties#demo-showcase"
        />

        {/* ── HOW IT WORKS ───────────────────────────────────── */}
        <HowItWorks />

        {/* ── CTA BANNER ─────────────────────────────────────── */}
        <CTABanner />
      </main>

      <Footer />
    </>
  );
}
