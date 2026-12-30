import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { generateListingId, slugify } from '@/lib/utils';
import { MAX_PROPERTY_IMAGES_PER_LISTING } from '@/lib/media/image-upload';
import { cookies } from 'next/headers';
import { verifySessionToken, COOKIE_NAME } from '@/lib/auth/session';

// GET /api/properties?status=published&category=apartments&limit=12&page=1&user_id=<uuid>&seller_phone=<email>&taluk=Kottayam&town_panchayat=Ettumanoor
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const statusParam    = searchParams.get('status');
  const category       = searchParams.get('category');
  const type           = searchParams.get('type');
  const userIdParam    = searchParams.get('user_id');
  const sellerPhone    = searchParams.get('seller_phone');
  const limit          = Math.min(Number(searchParams.get('limit') ?? 12), 100);
  const page           = Math.max(Number(searchParams.get('page') ?? 1), 1);
  const offset         = (page - 1) * limit;
  const featured       = searchParams.get('featured');
  const sort           = searchParams.get('sort') ?? 'newest';
  const priceMin       = searchParams.get('price_min');
  const priceMax       = searchParams.get('price_max');
  // Location filters
  const talukParam         = searchParams.get('taluk');
  const townParam          = searchParams.get('town_panchayat');
  const locationParam      = searchParams.get('location'); // legacy — matches taluk OR town

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // When filtering by user/seller, show all their listings (any status)
    // When no user filter, default to published
    const isUserFilter = userIdParam || sellerPhone;
    const status = statusParam ?? (isUserFilter ? null : 'published');

    let query = supabase
      .from('property_listings')
      .select('*, media:property_media(url,is_primary,sort_order)', { count: 'exact' });

    if (status)      query = query.eq('status', status);
    if (userIdParam) query = query.eq('user_id', userIdParam);
    if (sellerPhone) query = query.eq('seller_phone', sellerPhone);
    if (type)        query = query.eq('transaction_type', type);
    if (featured)    query = query.eq('is_featured', true);
    if (category)    query = query.eq('category_slug', category);
    if (priceMin)    query = query.gte('price', Number(priceMin));
    if (priceMax)    query = query.lte('price', Number(priceMax));
    // Location filters — server-side for accuracy
    if (talukParam)  query = query.ilike('taluk', talukParam);
    if (townParam)   query = query.or(`town_panchayat.ilike.${townParam},city.ilike.${townParam}`);
    // Legacy ?location= param: try to match taluk OR town_panchayat OR city
    if (locationParam && !talukParam && !townParam) {
      query = query.or(
        `taluk.ilike.${locationParam},town_panchayat.ilike.${locationParam},city.ilike.${locationParam},address_line.ilike.%${locationParam}%`
      );
    }

    switch (sort) {
      case 'price_asc':  query = query.order('price', { ascending: true });  break;
      case 'price_desc': query = query.order('price', { ascending: false }); break;
      default:           query = query.order('created_at', { ascending: false });
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      data: data ?? [], total: count ?? 0, page, per_page: limit,
      total_pages: Math.ceil((count ?? 0) / limit),
    });
  } catch (err) {
    console.error('[GET /api/properties]', err);
    return NextResponse.json({ error: 'Failed to fetch listings' }, { status: 500 });
  }
}

// POST /api/properties — create a new listing
export async function POST(request: NextRequest) {
  try {
    // ── Auth via custom qkit_session cookie ───────────────────────────
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Please log in to post a property.' }, { status: 401 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const body = await request.json();
    const {
      title, description, transaction_type, category_slug,
      taluk, town_panchayat, locality, pincode,
      price, price_unit, negotiable, area, area_unit,
      seller_name, seller_phone, seller_type,
      attributes, media_urls,
    } = body;

    // Basic validation
    if (!title || !transaction_type || !price || !area || !seller_name || !seller_phone) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (media_urls !== undefined && !Array.isArray(media_urls)) {
      return NextResponse.json({ error: 'Invalid media_urls format.' }, { status: 400 });
    }

    const cleanMediaUrls = Array.isArray(media_urls)
      ? media_urls.filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim())).map(u => u.trim())
      : [];

    if (cleanMediaUrls.length > MAX_PROPERTY_IMAGES_PER_LISTING) {
      return NextResponse.json(
        { error: `Maximum ${MAX_PROPERTY_IMAGES_PER_LISTING} images are allowed per property ad.` },
        { status: 400 }
      );
    }

    const listing_id = generateListingId();
    const slug = `${slugify(title)}-${listing_id.toLowerCase()}`;

    // Build full address from Kottayam hierarchy
    const address_parts = [locality, town_panchayat, taluk, 'Kottayam', 'Kerala'].filter(Boolean);
    const address_line  = address_parts.join(', ');

    // Resolve category_id from category_slug
    let resolvedCategoryId: string | null = null;
    if (category_slug) {
      const { data: catRow } = await supabase
        .from('property_categories')
        .select('id')
        .eq('slug', category_slug)
        .maybeSingle();
      resolvedCategoryId = catRow?.id ?? null;
    }

    // Logged-in users are already OTP-verified — auto-publish immediately
    // Admin-added listings (no session) remain pending for review
    const autoPublish = !!session;
    const now = new Date().toISOString();

    // Build the insert payload — user_id is omitted (FK is nullable, owner identified via seller_phone)
    const insertPayload: Record<string, unknown> = {
      // user_id intentionally omitted — avoids FK constraint against auth.users
      title,
      slug,
      description:      description || null,
      transaction_type,
      price:            Number(price),
      price_unit:       price_unit || (transaction_type === 'sale' ? 'total' : 'per_month'),
      negotiable:       negotiable ?? true,
      area:             Number(area),
      area_unit:        area_unit || 'sqft',
      address_line,
      show_exact_location: false,
      seller_name,
      seller_phone,
      seller_type:      seller_type || 'owner',
      status:           autoPublish ? 'published' : 'pending',
      published_at:     autoPublish ? now : null,
      listing_id,
      is_verified:      false,
      is_featured:      false,
      is_promoted:      false,
      views_count:      0,
      enquiries_count:  0,
      expires_at:       new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      // Kottayam location columns
      taluk:            taluk || null,
      town_panchayat:   town_panchayat || null,
      category_slug:    category_slug || null,
      city:             locality || town_panchayat || null,
      state:            'Kerala',
      district:         'Kottayam',
      // attributes JSONB — bedrooms, bathrooms, furnishing, etc.
      attributes:       attributes && Object.keys(attributes).length > 0 ? attributes : null,
      // category_id FK — include if resolved
      ...(resolvedCategoryId ? { category_id: resolvedCategoryId } : {}),
    };

    const { data: listing, error: insertError } = await supabase
      .from('property_listings')
      .insert(insertPayload)
      .select()
      .single();

    if (insertError || !listing) {
      console.error('[POST /api/properties] Insert failed:', insertError);
      return NextResponse.json(
        { error: insertError?.message ?? 'Failed to create listing' },
        { status: 500 }
      );
    }

    // Insert dynamic attributes (bedrooms, bathrooms, taluk, town_panchayat, etc.)
    const allAttrs: Record<string, string> = {
      ...(attributes || {}),
      // Store Kottayam location as attributes for searchability
      ...(taluk         ? { taluk }          : {}),
      ...(town_panchayat? { town_panchayat } : {}),
      ...(locality      ? { locality }       : {}),
      ...(pincode       ? { pincode }        : {}),
      ...(category_slug ? { category_slug }  : {}),
      // Store session identity for dashboard lookup
      owner_email: session.phone, // session.phone stores the email
    };

    if (Object.keys(allAttrs).length > 0) {
      const attrRows = Object.entries(allAttrs)
        .filter(([, v]) => v !== '' && v != null)
        .map(([field_key, field_value]) => ({
          listing_id: listing.id,
          field_key,
          field_value: String(field_value),
        }));

      if (attrRows.length > 0) {
        const { error: attrErr } = await supabase
          .from('property_attributes')
          .insert(attrRows);
        if (attrErr) console.warn('[POST /api/properties] Attributes insert warning:', attrErr.message);
      }
    }

    // Insert media references — fail loudly if media rows cannot be saved
    if (cleanMediaUrls.length > 0) {
      const mediaRows = cleanMediaUrls.map((url, i) => ({
        listing_id: listing.id,
        url,
        type: 'image',
        sort_order: i,
        is_primary: i === 0,
      }));
      const { error: mediaErr } = await supabase
        .from('property_media')
        .insert(mediaRows);
      if (mediaErr) {
        console.error('[POST /api/properties] Media insert failed:', mediaErr);
        // Clean up orphan listing so the user can retry without creating duplicates
        await supabase.from('property_attributes').delete().eq('listing_id', listing.id);
        await supabase.from('property_listings').delete().eq('id', listing.id);
        return NextResponse.json(
          { error: `Failed to save uploaded photos: ${mediaErr.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      listing_id,
      slug,
      id: listing.id,
      published: autoPublish,
      media_count: cleanMediaUrls.length,
    }, { status: 201 });

  } catch (err: unknown) {
    console.error('[POST /api/properties]', err);
    const msg = err instanceof Error ? err.message : 'Failed to create listing';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
