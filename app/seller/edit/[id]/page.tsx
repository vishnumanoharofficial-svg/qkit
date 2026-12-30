'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import {
  ArrowLeft, Save, Home, MapPin, DollarSign, User, Image as ImageIcon,
  CheckCircle, AlertCircle, Upload, X, Star, Loader2, Trash2, LogIn,
  ExternalLink, ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  PROPERTY_CATEGORIES, POST_TRANSACTION_TYPES, AREA_UNITS,
  SELLER_TYPES, FURNISHING_TYPES,
} from '@/lib/constants';
import {
  MAX_PROPERTY_IMAGE_SIZE_MB,
  MAX_PROPERTY_IMAGES_PER_LISTING,
  validateImageFileClient,
  uploadPropertyImageClient,
} from '@/lib/media/image-upload';
import {
  TALUKS,
  MUNICIPALITIES,
  BLOCKS_AND_PANCHAYATS,
  KOTTAYAM_KEY_LOCALITIES,
  DISTRICT,
  STATE,
} from '@/lib/constants/kottayam-locations';

interface EditableImage {
  id?: string;
  url: string;
  name: string;
  preview: string;
  uploading?: boolean;
  error?: string;
  isExisting?: boolean;
}

interface EditFormState {
  title: string;
  description: string;
  transaction_type: string;
  category_slug: string;
  price: string;
  price_unit: string;
  negotiable: boolean;
  area: string;
  area_unit: string;
  taluk: string;
  town_panchayat: string;
  locality: string;
  pincode: string;
  seller_name: string;
  seller_phone: string;
  seller_type: string;
  bedrooms: string;
  bathrooms: string;
  floor: string;
  total_floors: string;
  furnishing: string;
  parking: string;
  facing: string;
  age: string;
}

const EMPTY_FORM: EditFormState = {
  title: '',
  description: '',
  transaction_type: 'sale',
  category_slug: '',
  price: '',
  price_unit: 'total',
  negotiable: true,
  area: '',
  area_unit: 'sqft',
  taluk: '',
  town_panchayat: '',
  locality: '',
  pincode: '',
  seller_name: '',
  seller_phone: '',
  seller_type: 'owner',
  bedrooms: '',
  bathrooms: '',
  floor: '',
  total_floors: '',
  furnishing: '',
  parking: '',
  facing: '',
  age: '',
};

const BEDROOM_OPTIONS = [
  { value: '1 RK', label: '1 RK' },
  { value: '1',    label: '1 BHK' },
  { value: '2',    label: '2 BHK' },
  { value: '3',    label: '3 BHK' },
  { value: '4',    label: '4 BHK' },
  { value: '4+',   label: '4+ BHK' },
];

function normalizeBedrooms(val?: string): string {
  if (!val) return '';
  const map: Record<string, string> = {
    '1rk': '1 RK',
    '1bhk': '1',
    '2bhk': '2',
    '3bhk': '3',
    '4bhk': '4',
    '4plus': '4+',
  };
  return map[val.toLowerCase()] ?? val;
}

function normalizeFurnishing(val?: string): string {
  if (!val) return '';
  if (val.toLowerCase() === 'furnished') return 'fully-furnished';
  return val;
}

export default function SellerEditListingPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [loading, setLoading]         = useState(true);
  const [errorKind, setErrorKind]     = useState<'none' | 'unauthorized' | 'forbidden' | 'not_found'>('none');
  const [saving, setSaving]           = useState(false);
  const [saved, setSaved]             = useState(false);
  const [errorMsg, setErrorMsg]       = useState('');
  const [listingMeta, setListingMeta] = useState<{ listing_id?: string; slug?: string; status?: string }>({});
  const [form, setForm]               = useState<EditFormState>(EMPTY_FORM);
  const [images, setImages]           = useState<EditableImage[]>([]);
  const [mediaChanged, setMediaChanged] = useState(false);
  const [dragOver, setDragOver]       = useState(false);
  const fileInputRef                  = useRef<HTMLInputElement>(null);

  const setField = <K extends keyof EditFormState>(key: K, value: EditFormState[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (saved) setSaved(false);
    if (errorMsg) setErrorMsg('');
  };

  // Load previously submitted listing details, specs & images
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/my-listings/${id}`)
      .then(async res => {
        if (res.status === 401) { setErrorKind('unauthorized'); return null; }
        if (res.status === 403) { setErrorKind('forbidden'); return null; }
        if (res.status === 404) { setErrorKind('not_found'); return null; }
        const json = await res.json();
        if (!res.ok || !json.listing) { setErrorKind('not_found'); return null; }
        return json.listing;
      })
      .then(listing => {
        if (!listing) return;
        const attrs = (listing.attributes as Record<string, string>) ?? {};
        const town  = listing.town_panchayat ?? (listing.city && listing.city !== listing.locality ? listing.city : '') ?? '';

        setListingMeta({
          listing_id: listing.listing_id,
          slug:       listing.slug,
          status:     listing.status,
        });

        setForm({
          title:            listing.title ?? '',
          description:      listing.description ?? '',
          transaction_type: listing.transaction_type ?? 'sale',
          category_slug:    listing.category_slug ?? attrs.category_slug ?? '',
          price:            listing.price != null ? String(listing.price) : '',
          price_unit:       listing.price_unit ?? (listing.transaction_type === 'sale' ? 'total' : 'per_month'),
          negotiable:       listing.negotiable ?? true,
          area:             listing.area != null ? String(listing.area) : '',
          area_unit:        listing.area_unit ?? 'sqft',
          taluk:            listing.taluk ?? attrs.taluk ?? '',
          town_panchayat:   town || attrs.town_panchayat || '',
          locality:         listing.locality ?? attrs.locality ?? '',
          pincode:          listing.pincode ?? attrs.pincode ?? '',
          seller_name:      listing.seller_name ?? '',
          seller_phone:     listing.seller_phone ?? '',
          seller_type:      listing.seller_type ?? 'owner',
          bedrooms:         normalizeBedrooms(attrs.bedrooms),
          bathrooms:        attrs.bathrooms ? String(attrs.bathrooms) : '',
          floor:            attrs.floor ? String(attrs.floor) : '',
          total_floors:     attrs.total_floors ? String(attrs.total_floors) : '',
          furnishing:       normalizeFurnishing(attrs.furnishing),
          parking:          attrs.parking ?? '',
          facing:           attrs.facing ?? '',
          age:              attrs.age ?? '',
        });

        const media = (listing.media ?? []) as { id?: string; url: string }[];
        setImages(media.map(m => ({
          id:         m.id,
          url:        m.url,
          name:       m.url.split('/').pop() ?? 'photo',
          preview:    m.url,
          isExisting: true,
        })));
        setMediaChanged(false);
      })
      .catch(() => setErrorKind('not_found'))
      .finally(() => setLoading(false));
  }, [id]);

  // Upload helper using direct signed upload (up to 10 MB) + compression fallback
  const uploadFile = useCallback(async (file: File): Promise<string> => {
    return uploadPropertyImageClient(file);
  }, []);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const valid: File[] = [];
    const invalidMsgs: string[] = [];

    for (const f of Array.from(fileList)) {
      const check = validateImageFileClient(f);
      if (check.ok) valid.push(f);
      else invalidMsgs.push(check.error);
    }

    if (invalidMsgs.length > 0) {
      setErrorMsg(invalidMsgs.join(' '));
    }
    if (!valid.length) return;

    const availableSlots = Math.max(0, MAX_PROPERTY_IMAGES_PER_LISTING - images.length);
    if (availableSlots <= 0) {
      setErrorMsg(`Maximum ${MAX_PROPERTY_IMAGES_PER_LISTING} images allowed per property ad (max ${MAX_PROPERTY_IMAGE_SIZE_MB} MB each).`);
      return;
    }
    const batch = valid.slice(0, availableSlots);
    if (valid.length > availableSlots) {
      setErrorMsg(`Only ${availableSlots} more image${availableSlots === 1 ? '' : 's'} could be added (max ${MAX_PROPERTY_IMAGES_PER_LISTING} images per ad).`);
    }

    const placeholders: EditableImage[] = batch.map(f => ({
      url: '',
      name: f.name,
      preview: URL.createObjectURL(f),
      uploading: true,
      isExisting: false,
    }));

    setMediaChanged(true);
    setImages(prev => [...prev, ...placeholders]);

    for (let i = 0; i < batch.length; i++) {
      try {
        const url = await uploadFile(batch[i]);
        setImages(prev => prev.map(img =>
          img.preview === placeholders[i].preview
            ? { ...img, url, uploading: false }
            : img
        ));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setErrorMsg(`Failed to upload "${batch[i].name}": ${msg}`);
        setImages(prev => prev.map(img =>
          img.preview === placeholders[i].preview
            ? { ...img, uploading: false, error: msg }
            : img
        ));
      }
    }
  }, [images.length, uploadFile]);

  const removeImage = (index: number) => {
    setMediaChanged(true);
    setImages(prev => {
      const target = prev[index];
      if (target && !target.isExisting && target.preview) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const setAsCover = (index: number) => {
    if (index === 0) return;
    setMediaChanged(true);
    setImages(prev => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      return [chosen, ...next];
    });
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (images.some(img => img.uploading)) {
      setErrorMsg('Please wait until all newly added photos finish uploading.');
      return;
    }
    if (!form.title.trim()) {
      setErrorMsg('Property title is required.');
      return;
    }
    if (!form.price || Number(form.price) <= 0) {
      setErrorMsg('Please enter a valid price.');
      return;
    }
    if (!form.area || Number(form.area) <= 0) {
      setErrorMsg('Please enter a valid property area.');
      return;
    }
    if (!form.seller_name.trim() || !form.seller_phone.trim()) {
      setErrorMsg('Contact name and phone number are required.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setSaved(false);

    try {
      const validUrls = images
        .filter(img => img.url && !img.error)
        .map(img => img.url);

      const res = await fetch(`/api/my-listings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title:            form.title.trim(),
          description:      form.description.trim(),
          transaction_type: form.transaction_type,
          category_slug:    form.category_slug,
          price:            Number(form.price),
          price_unit:       form.price_unit,
          negotiable:       form.negotiable,
          area:             Number(form.area),
          area_unit:        form.area_unit,
          taluk:            form.taluk,
          town_panchayat:   form.town_panchayat,
          locality:         form.locality,
          pincode:          form.pincode,
          seller_name:      form.seller_name.trim(),
          seller_phone:     form.seller_phone.trim(),
          seller_type:      form.seller_type,
          attributes: {
            bedrooms:     form.bedrooms,
            bathrooms:    form.bathrooms,
            floor:        form.floor,
            total_floors: form.total_floors,
            furnishing:   form.furnishing,
            parking:      form.parking,
            facing:       form.facing,
            age:          form.age,
          },
          media_changed: mediaChanged,
          media_urls:    validUrls,
        }),
      });

      const data = await res.json() as { error?: string; listing?: { slug?: string } };
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to save changes');
      }

      if (data.listing?.slug) {
        setListingMeta(prev => ({ ...prev, slug: data.listing?.slug }));
      }
      setMediaChanged(false);
      setSaved(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  // Compute town options for selected Taluk while preserving any existing saved town value
  const townOptions = (() => {
    if (!form.taluk) return form.town_panchayat ? [form.town_panchayat] : [];
    const munis = MUNICIPALITIES
      .filter(m => m.taluk === form.taluk)
      .map(m => m.name);
    const panchayats = BLOCKS_AND_PANCHAYATS
      .filter(b => b.taluk === form.taluk)
      .flatMap(b => b.panchayats);
    const combined = [...new Set([...munis, ...panchayats])].sort();
    if (form.town_panchayat && !combined.includes(form.town_panchayat)) {
      combined.unshift(form.town_panchayat);
    }
    return combined;
  })();

  const uploadingCount = images.filter(i => i.uploading).length;

  // ── Loading state ──
  if (loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen pt-20 flex items-center justify-center bg-slate-50">
          <div className="text-center">
            <Loader2 className="w-9 h-9 animate-spin text-brand-600 mx-auto mb-3" />
            <p className="text-sm text-slate-500">Loading your property details…</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // ── Auth / Ownership / Not Found states ──
  if (errorKind !== 'none') {
    return (
      <>
        <Header />
        <main className="min-h-screen pt-20 flex items-center justify-center bg-slate-50 px-4">
          <div className="card p-8 max-w-md w-full text-center">
            {errorKind === 'unauthorized' ? (
              <>
                <LogIn className="w-11 h-11 text-brand-500 mx-auto mb-4" />
                <h1 className="font-heading font-bold text-xl text-slate-900 mb-2">Please Log In</h1>
                <p className="text-sm text-slate-500 mb-6">You need to log in to edit your property listing.</p>
                <Link href="/login" className="btn-primary btn-md w-full justify-center">Go to Login</Link>
              </>
            ) : errorKind === 'forbidden' ? (
              <>
                <ShieldAlert className="w-11 h-11 text-red-500 mx-auto mb-4" />
                <h1 className="font-heading font-bold text-xl text-slate-900 mb-2">Access Denied</h1>
                <p className="text-sm text-slate-500 mb-6">This listing belongs to a different account and cannot be edited here.</p>
                <Link href="/dashboard/listings" className="btn-primary btn-md w-full justify-center">Back to My Listings</Link>
              </>
            ) : (
              <>
                <AlertCircle className="w-11 h-11 text-slate-400 mx-auto mb-4" />
                <h1 className="font-heading font-bold text-xl text-slate-900 mb-2">Listing Not Found</h1>
                <p className="text-sm text-slate-500 mb-6">This property ad may have been removed or the link is invalid.</p>
                <Link href="/dashboard/listings" className="btn-primary btn-md w-full justify-center">Back to My Listings</Link>
              </>
            )}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-slate-50 pt-16 pb-16">
        {/* Sub-header */}
        <div className="bg-white border-b border-slate-100">
          <div className="container-qkit py-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/dashboard/listings"
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors flex-shrink-0"
                aria-label="Back to My Listings"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-heading font-bold text-lg sm:text-xl text-slate-900">Edit Property Ad</h1>
                  {listingMeta.listing_id && (
                    <span className="badge badge-slate text-xs">{listingMeta.listing_id}</span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-500 truncate">{form.title}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              {listingMeta.slug && (
                <Link
                  href={`/property/${listingMeta.slug}`}
                  target="_blank"
                  className="btn-secondary btn-sm text-xs hidden sm:inline-flex"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> View Ad
                </Link>
              )}
              <Link href="/dashboard/listings" className="btn-secondary btn-md text-xs sm:text-sm">
                Cancel
              </Link>
              <button
                type="submit"
                form="seller-edit-form"
                disabled={saving || uploadingCount > 0}
                className="btn-primary btn-md text-xs sm:text-sm"
              >
                {saving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Saving…</>
                ) : uploadingCount > 0 ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Uploading…</>
                ) : (
                  <><Save className="w-4 h-4" />Save Changes</>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="container-qkit py-8 max-w-4xl">
          {/* Status alerts */}
          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {saved && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-2xl flex items-center justify-between gap-3 flex-wrap text-green-800 text-sm">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span className="font-medium">Your property listing has been updated and saved!</span>
              </div>
              <div className="flex items-center gap-2">
                {listingMeta.slug && (
                  <Link
                    href={`/property/${listingMeta.slug}`}
                    className="px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Updated Listing
                  </Link>
                )}
                <Link
                  href="/dashboard/listings"
                  className="px-3 py-1.5 rounded-xl bg-white border border-green-300 text-green-700 text-xs font-semibold hover:bg-green-50 transition-colors"
                >
                  Back to My Listings
                </Link>
              </div>
            </div>
          )}

          <form id="seller-edit-form" onSubmit={handleSubmit} className="space-y-6">
            {/* ── Basic Details ── */}
            <section className="card p-6 space-y-5">
              <h2 className="font-heading font-semibold text-lg text-slate-900 flex items-center gap-2">
                <Home className="w-5 h-5 text-brand-600" /> Basic Details
              </h2>

              <div>
                <label className="label">Transaction Type *</label>
                <div className="flex gap-3">
                  {POST_TRANSACTION_TYPES.map(t => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => {
                        setField('transaction_type', t.value);
                        setField('price_unit', t.value === 'sale' ? 'total' : 'per_month');
                      }}
                      className={cn(
                        'flex-1 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all',
                        form.transaction_type === t.value
                          ? 'border-brand-600 bg-brand-50 text-brand-600'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Property Category *</label>
                  <select
                    required
                    className="input"
                    value={form.category_slug}
                    onChange={e => setField('category_slug', e.target.value)}
                  >
                    <option value="">Select category…</option>
                    {form.category_slug && !PROPERTY_CATEGORIES.some(c => c.slug === form.category_slug) && (
                      <option value={form.category_slug}>{form.category_slug}</option>
                    )}
                    {PROPERTY_CATEGORIES.map(c => (
                      <option key={c.slug} value={c.slug}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Property Title *</label>
                  <input
                    required
                    className="input"
                    value={form.title}
                    onChange={e => setField('title', e.target.value)}
                    placeholder="e.g. 3 BHK House for Sale in Ettumanoor"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="label">Description</label>
                  <textarea
                    className="input min-h-[110px] resize-y"
                    value={form.description}
                    onChange={e => setField('description', e.target.value)}
                    placeholder="Describe location highlights, nearby facilities, special features…"
                  />
                </div>
              </div>
            </section>

            {/* ── Photos ── */}
            <section className="card p-6">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h2 className="font-heading font-semibold text-lg text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-brand-600" /> Property Photos
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {images.length} / {MAX_PROPERTY_IMAGES_PER_LISTING} images
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-4">
                Add new photos, remove unwanted ones, or set a new cover photo. First photo is shown on property cards.
              </p>

              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all',
                  dragOver ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-400 hover:bg-slate-50'
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  multiple
                  className="hidden"
                  onChange={e => {
                    if (e.target.files) handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <Upload className={cn('w-7 h-7 mx-auto mb-2', dragOver ? 'text-brand-600' : 'text-slate-400')} />
                <p className="font-medium text-slate-700 text-sm">
                  {dragOver ? 'Drop photos here…' : 'Click to upload or drag & drop photos'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  JPG, PNG, WebP — max {MAX_PROPERTY_IMAGE_SIZE_MB} MB per image · Up to {MAX_PROPERTY_IMAGES_PER_LISTING} images per ad
                </p>
              </div>

              {images.length > 0 && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {images.map((img, index) => (
                    <div
                      key={`${img.preview}-${index}`}
                      className={cn(
                        'relative group rounded-xl overflow-hidden border-2 aspect-[4/3] bg-slate-100',
                        index === 0 ? 'border-brand-500' : 'border-slate-200',
                        img.error && 'border-red-300 bg-red-50'
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.preview}
                        alt={img.name}
                        className={cn('w-full h-full object-cover', img.uploading && 'opacity-50')}
                      />

                      {img.uploading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
                        </div>
                      )}

                      {img.error && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50/90 p-2">
                          <AlertCircle className="w-5 h-5 text-red-500 mb-1" />
                          <p className="text-xs text-red-600 text-center">{img.error}</p>
                        </div>
                      )}

                      {index === 0 && !img.uploading && !img.error && (
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-brand-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
                          <Star className="w-2.5 h-2.5 fill-current" /> Cover
                        </div>
                      )}

                      {/* Desktop hover & mobile always-reachable action buttons */}
                      {!img.uploading && !img.error && (
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1.5">
                          {index !== 0 && (
                            <button
                              type="button"
                              onClick={() => setAsCover(index)}
                              title="Set as Cover Photo"
                              className="p-1.5 rounded-lg bg-white/95 text-slate-700 hover:text-brand-600 shadow-sm transition-colors"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            title="Remove Photo"
                            className="p-1.5 rounded-lg bg-white/95 text-red-600 hover:bg-red-50 shadow-sm transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {img.error && (
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white text-red-500 shadow"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ── Price & Area ── */}
            <section className="card p-6">
              <h2 className="font-heading font-semibold text-lg text-slate-900 mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-brand-600" /> Price &amp; Area
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">
                    {form.transaction_type === 'sale' ? 'Asking Price (₹)' : 'Rent / Lease Amount (₹)'} *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    className="input"
                    value={form.price}
                    onChange={e => setField('price', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Price Unit</label>
                  <select
                    className="input"
                    value={form.price_unit}
                    onChange={e => setField('price_unit', e.target.value)}
                  >
                    <option value="total">Total Price</option>
                    <option value="per_sqft">Per Sq.Ft</option>
                    <option value="per_month">Per Month</option>
                    <option value="per_year">Per Year</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-brand-600 rounded"
                      checked={form.negotiable}
                      onChange={e => setField('negotiable', e.target.checked)}
                    />
                    <span className="text-sm text-slate-700">Price Negotiable</span>
                  </label>
                </div>

                <div>
                  <label className="label">Property Area *</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="any"
                    className="input"
                    value={form.area}
                    onChange={e => setField('area', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Area Unit</label>
                  <select
                    className="input"
                    value={form.area_unit}
                    onChange={e => setField('area_unit', e.target.value)}
                  >
                    {AREA_UNITS.map(u => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* ── Location ── */}
            <section className="card p-6">
              <h2 className="font-heading font-semibold text-lg text-slate-900 mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-brand-600" /> Location
              </h2>
              <div className="flex items-center gap-2 bg-brand-50 border border-brand-100 rounded-xl px-4 py-2.5 mb-4">
                <MapPin className="w-4 h-4 text-brand-600 flex-shrink-0" />
                <p className="text-sm text-brand-700 font-medium">
                  Phase 1: Properties in <strong>{DISTRICT} District, {STATE}</strong> only.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Taluk *</label>
                  <select
                    required
                    className="input"
                    value={form.taluk}
                    onChange={e => {
                      setField('taluk', e.target.value);
                      setField('town_panchayat', '');
                    }}
                  >
                    <option value="">Select Taluk…</option>
                    {form.taluk && !TALUKS.includes(form.taluk as (typeof TALUKS)[number]) && (
                      <option value={form.taluk}>{form.taluk}</option>
                    )}
                    {TALUKS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Town / Panchayat *</label>
                  <select
                    required
                    className="input"
                    value={form.town_panchayat}
                    onChange={e => setField('town_panchayat', e.target.value)}
                    disabled={!form.taluk && !form.town_panchayat}
                  >
                    <option value="">{form.taluk ? 'Select…' : 'Select Taluk first'}</option>
                    {townOptions.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Locality / Area</label>
                  <input
                    className="input"
                    placeholder="e.g. Baker Junction, MC Road"
                    value={form.locality}
                    onChange={e => setField('locality', e.target.value)}
                    list="kottayam-edit-localities"
                  />
                  <datalist id="kottayam-edit-localities">
                    {KOTTAYAM_KEY_LOCALITIES.map(l => <option key={l} value={l} />)}
                  </datalist>
                </div>

                <div>
                  <label className="label">PIN Code</label>
                  <input
                    className="input"
                    placeholder="686001"
                    maxLength={6}
                    inputMode="numeric"
                    value={form.pincode}
                    onChange={e => setField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </div>
              </div>
            </section>

            {/* ── Specifications ── */}
            <section className="card p-6">
              <h2 className="font-heading font-semibold text-lg text-slate-900 mb-4">Property Specifications</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="label">Bedrooms</label>
                  <select className="input" value={form.bedrooms} onChange={e => setField('bedrooms', e.target.value)}>
                    <option value="">Not specified</option>
                    {form.bedrooms && !BEDROOM_OPTIONS.some(b => b.value === form.bedrooms) && (
                      <option value={form.bedrooms}>{form.bedrooms}</option>
                    )}
                    {BEDROOM_OPTIONS.map(b => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Bathrooms</label>
                  <select className="input" value={form.bathrooms} onChange={e => setField('bathrooms', e.target.value)}>
                    <option value="">Not specified</option>
                    {form.bathrooms && !['1', '2', '3', '4', '4+', '5', '6'].includes(form.bathrooms) && (
                      <option value={form.bathrooms}>{form.bathrooms}</option>
                    )}
                    {['1', '2', '3', '4', '4+'].map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Floor</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. 2"
                    value={form.floor}
                    onChange={e => setField('floor', e.target.value)}
                  />
                </div>

                <div>
                  <label className="label">Total Floors</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. 4"
                    value={form.total_floors}
                    onChange={e => setField('total_floors', e.target.value)}
                  />
                </div>

                <div>
                  <label className="label">Furnishing</label>
                  <select className="input" value={form.furnishing} onChange={e => setField('furnishing', e.target.value)}>
                    <option value="">Not specified</option>
                    {FURNISHING_TYPES.map(f => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Parking</label>
                  <select className="input" value={form.parking} onChange={e => setField('parking', e.target.value)}>
                    <option value="">Not specified</option>
                    <option value="none">None</option>
                    <option value="open">Open</option>
                    <option value="covered">Covered</option>
                    <option value="2 cars">2 Cars</option>
                    <option value="3 cars">3 Cars</option>
                  </select>
                </div>

                <div>
                  <label className="label">Facing</label>
                  <select className="input" value={form.facing} onChange={e => setField('facing', e.target.value)}>
                    <option value="">Not specified</option>
                    {['East', 'West', 'North', 'South', 'North-East', 'North-West', 'South-East', 'South-West'].map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Property Age</label>
                  <select className="input" value={form.age} onChange={e => setField('age', e.target.value)}>
                    <option value="">Not specified</option>
                    {['New', '1 year', '1-3 years', '3-5 years', '5-10 years', '10+ years'].map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* ── Contact Details ── */}
            <section className="card p-6">
              <h2 className="font-heading font-semibold text-lg text-slate-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-brand-600" /> Contact Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Your Name *</label>
                  <input
                    required
                    className="input"
                    value={form.seller_name}
                    onChange={e => setField('seller_name', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={15}
                    className="input"
                    value={form.seller_phone}
                    onChange={e => setField('seller_phone', e.target.value.replace(/[^\d+\-\s]/g, '').slice(0, 15))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Listed As</label>
                  <div className="flex gap-3">
                    {SELLER_TYPES.map(s => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setField('seller_type', s.value)}
                        className={cn(
                          'flex-1 py-2 rounded-xl border-2 text-sm font-medium transition-all',
                          form.seller_type === s.value
                            ? 'border-brand-600 bg-brand-50 text-brand-600'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        )}
                      >
                        {s.icon} {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* ── Bottom Save Row ── */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Link href="/dashboard/listings" className="btn-secondary btn-lg">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving || uploadingCount > 0}
                className="btn-primary btn-lg"
              >
                {saving ? (
                  <><Loader2 className="w-5 h-5 animate-spin" />Saving Changes…</>
                ) : (
                  <><Save className="w-5 h-5" />Save Changes</>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
