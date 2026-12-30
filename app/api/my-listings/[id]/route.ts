import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { verifySessionToken, COOKIE_NAME } from '@/lib/auth/session';
import { MAX_PROPERTY_IMAGES_PER_LISTING } from '@/lib/media/image-upload';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function verifyOwnership(
  supabase: ReturnType<typeof getSupabase>,
  listingId: string,
  ownerEmail: string,
  userId?: string
) {
  const { data: listing } = await supabase
    .from('property_listings')
    .select('*, media:property_media(id,url,is_primary,sort_order,type)')
    .eq('id', listingId)
    .maybeSingle();

  if (!listing) {
    return { status: 404 as const, listing: null };
  }

  const { data: attrRows } = await supabase
    .from('property_attributes')
    .select('field_key, field_value')
    .eq('listing_id', listingId);

  const attrMap: Record<string, string> = {};
  for (const row of attrRows ?? []) {
    attrMap[row.field_key] = row.field_value;
  }

  const normalizedEmail = ownerEmail.trim().toLowerCase();
  const ownsViaAttr  = (attrMap.owner_email ?? '').trim().toLowerCase() === normalizedEmail;
  const ownsViaPhone = (listing.seller_phone ?? '').trim().toLowerCase() === normalizedEmail;
  const ownsViaUser  = !!userId && listing.user_id === userId;

  if (!ownsViaAttr && !ownsViaPhone && !ownsViaUser) {
    return { status: 403 as const, listing: null };
  }

  return { status: 200 as const, listing, attrMap };
}

// GET /api/my-listings/[id] — fetch single user-owned listing with all fields, attributes & sorted media
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabase();
    const check = await verifyOwnership(supabase, id, session.phone, session.userId);

    if (check.status === 404) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }
    if (check.status === 403 || !check.listing) {
      return NextResponse.json({ error: 'Forbidden — this listing does not belong to you' }, { status: 403 });
    }

    const { listing, attrMap } = check;

    // Sort media cleanly: primary first, then sort_order
    const rawMedia = (listing.media ?? []) as { id: string; url: string; is_primary?: boolean; sort_order?: number; type?: string }[];
    const sortedMedia = [...rawMedia].sort((a, b) => {
      if (a.is_primary && !b.is_primary) return -1;
      if (!a.is_primary && b.is_primary) return 1;
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });

    // Merge attribute table fields + JSONB attributes without exposing internal owner_email
    const jsonAttrs = ((listing.attributes as Record<string, string>) ?? {});
    const mergedAttrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(attrMap)) {
      if (k !== 'owner_email' && v !== undefined && v !== null) mergedAttrs[k] = String(v);
    }
    for (const [k, v] of Object.entries(jsonAttrs)) {
      if (v !== undefined && v !== null) mergedAttrs[k] = String(v);
    }

    const locality =
      attrMap.locality ??
      (listing.city && listing.city !== listing.town_panchayat ? listing.city : '');
    const pincode = listing.pincode ?? attrMap.pincode ?? '';

    return NextResponse.json({
      listing: {
        ...listing,
        locality,
        pincode,
        attributes: mergedAttrs,
        media: sortedMedia,
      },
    });
  } catch (err) {
    console.error('[GET /api/my-listings/[id]]', err);
    return NextResponse.json({ error: 'Failed to load listing' }, { status: 500 });
  }
}

// PATCH /api/my-listings/[id] — update user-owned listing in-place (never creates duplicates)
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownerEmail = session.phone;
    const supabase = getSupabase();
    const check = await verifyOwnership(supabase, id, ownerEmail, session.userId);

    if (check.status === 404) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }
    if (check.status === 403 || !check.listing) {
      return NextResponse.json({ error: 'Forbidden — this listing does not belong to you' }, { status: 403 });
    }

    const body = await request.json();
    const {
      title,
      description,
      transaction_type,
      category_slug,
      taluk,
      town_panchayat,
      locality,
      pincode,
      price,
      price_unit,
      negotiable,
      area,
      area_unit,
      seller_name,
      seller_phone,
      seller_type,
      attributes: incomingAttrs,
      media_urls,
      media_changed,
    } = body;

    if (!title?.trim() || !transaction_type || !price || Number(price) <= 0 || !area || Number(area) <= 0 || !seller_name?.trim() || !seller_phone?.trim()) {
      return NextResponse.json({ error: 'Please fill in all required fields with valid values' }, { status: 400 });
    }

    if (media_changed === true && Array.isArray(media_urls)) {
      const incomingValidUrls = media_urls
        .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()));
      if (incomingValidUrls.length > MAX_PROPERTY_IMAGES_PER_LISTING) {
        return NextResponse.json(
          { error: `Maximum ${MAX_PROPERTY_IMAGES_PER_LISTING} images are allowed per property ad.` },
          { status: 400 }
        );
      }
    }

    // Resolve category_id if category_slug changed
    let resolvedCategoryId: string | null = check.listing.category_id ?? null;
    if (category_slug) {
      const { data: catRow } = await supabase
        .from('property_categories')
        .select('id')
        .eq('slug', category_slug)
        .maybeSingle();
      if (catRow?.id) resolvedCategoryId = catRow.id;
    }

    const cleanLocality = typeof locality === 'string' ? locality.trim() : '';
    const cleanTown     = typeof town_panchayat === 'string' ? town_panchayat.trim() : '';
    const cleanTaluk    = typeof taluk === 'string' ? taluk.trim() : '';
    const cleanPincode  = typeof pincode === 'string' ? pincode.replace(/\D/g, '').slice(0, 6) : '';

    const addressParts = [cleanLocality, cleanTown, cleanTaluk, 'Kottayam', 'Kerala'].filter(Boolean);
    const address_line = addressParts.join(', ');

    // Preserve any extra custom specs in JSONB while updating standard editable specs
    const existingJson = ((check.listing.attributes as Record<string, string>) ?? {});
    const editableSpecKeys = ['bedrooms', 'bathrooms', 'floor', 'total_floors', 'furnishing', 'parking', 'facing', 'age'] as const;
    const nextJsonAttrs: Record<string, string> = { ...existingJson };

    if (incomingAttrs && typeof incomingAttrs === 'object') {
      for (const key of editableSpecKeys) {
        const val = incomingAttrs[key];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          nextJsonAttrs[key] = String(val).trim();
        } else {
          delete nextJsonAttrs[key];
        }
      }
    }

    // Update listing in-place — preserves id, slug, listing_id, status, metrics & created_at
    const updatePayload: Record<string, unknown> = {
      title:            title.trim(),
      description:      description?.trim() || null,
      transaction_type,
      category_slug:    category_slug || null,
      ...(resolvedCategoryId ? { category_id: resolvedCategoryId } : {}),
      price:            Number(price),
      price_unit:       price_unit || (transaction_type === 'sale' ? 'total' : 'per_month'),
      negotiable:       Boolean(negotiable),
      area:             Number(area),
      area_unit:        area_unit || 'sqft',
      taluk:            cleanTaluk || null,
      town_panchayat:   cleanTown || null,
      city:             cleanLocality || cleanTown || null,
      pincode:          cleanPincode || null,
      address_line:     address_line || check.listing.address_line || null,
      seller_name:      seller_name.trim(),
      seller_phone:     seller_phone.trim(),
      seller_type:      seller_type || 'owner',
      attributes:       Object.keys(nextJsonAttrs).length > 0 ? nextJsonAttrs : null,
      updated_at:       new Date().toISOString(),
    };

    const { data: updated, error: updateErr } = await supabase
      .from('property_listings')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (updateErr || !updated) {
      console.error('[PATCH /api/my-listings/[id]]', updateErr);
      return NextResponse.json({ error: updateErr?.message ?? 'Failed to update listing' }, { status: 500 });
    }

    // Sync property_attributes cleanly (keeping owner_email intact)
    const attrUpdates: Record<string, string> = {
      owner_email:    ownerEmail,
      taluk:          cleanTaluk,
      town_panchayat: cleanTown,
      locality:       cleanLocality,
      pincode:        cleanPincode,
      category_slug:  category_slug || '',
    };
    for (const key of editableSpecKeys) {
      attrUpdates[key] = nextJsonAttrs[key] ?? '';
    }

    const upsertRows = Object.entries(attrUpdates)
      .filter(([, v]) => v !== '')
      .map(([field_key, field_value]) => ({
        listing_id: id,
        field_key,
        field_value,
      }));

    const clearKeys = Object.entries(attrUpdates)
      .filter(([k, v]) => k !== 'owner_email' && v === '')
      .map(([k]) => k);

    if (upsertRows.length > 0) {
      await supabase
        .from('property_attributes')
        .upsert(upsertRows, { onConflict: 'listing_id,field_key' });
    }
    if (clearKeys.length > 0) {
      await supabase
        .from('property_attributes')
        .delete()
        .eq('listing_id', id)
        .in('field_key', clearKeys);
    }

    // Update media only if user added/removed/reordered images
    if (media_changed === true && Array.isArray(media_urls)) {
      const cleanUrls = media_urls
        .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
        .map((u) => u.trim());

      // Keep backup of existing rows in case replacement fails
      const { data: previousMedia } = await supabase
        .from('property_media')
        .select('url, type, sort_order, is_primary')
        .eq('listing_id', id);

      const { error: delMediaErr } = await supabase.from('property_media').delete().eq('listing_id', id);
      if (delMediaErr) {
        console.error('[PATCH /api/my-listings/[id]] Media delete failed:', delMediaErr);
        return NextResponse.json({ error: `Failed to update photos: ${delMediaErr.message}` }, { status: 500 });
      }

      if (cleanUrls.length > 0) {
        const mediaRows = cleanUrls.map((url, idx) => ({
          listing_id: id,
          url,
          type: 'image',
          sort_order: idx,
          is_primary: idx === 0,
        }));
        const { error: mediaErr } = await supabase
          .from('property_media')
          .insert(mediaRows);
        if (mediaErr) {
          console.error('[PATCH /api/my-listings/[id]] Media insert failed:', mediaErr);
          if (previousMedia && previousMedia.length > 0) {
            await supabase.from('property_media').insert(
              previousMedia.map((m) => ({ listing_id: id, ...m }))
            );
          }
          return NextResponse.json({ error: `Failed to save updated photos: ${mediaErr.message}` }, { status: 500 });
        }
      }
    }

    return NextResponse.json({ success: true, listing: updated });
  } catch (err) {
    console.error('[PATCH /api/my-listings/[id]]', err);
    return NextResponse.json({ error: 'Failed to update listing' }, { status: 500 });
  }
}

// DELETE /api/my-listings/[id] — user can permanently delete their own listing
// Ownership verified by checking owner_email in property_attributes OR seller_phone match
export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabase();
    const check = await verifyOwnership(supabase, id, session.phone, session.userId);

    if (check.status === 404) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }
    if (check.status === 403 || !check.listing) {
      return NextResponse.json({ error: 'Forbidden — this listing does not belong to you' }, { status: 403 });
    }

    // Delete media records first (FK constraint)
    await supabase.from('property_media').delete().eq('listing_id', id);
    // Delete property attributes
    await supabase.from('property_attributes').delete().eq('listing_id', id);
    // Delete the listing itself
    const { error } = await supabase
      .from('property_listings')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[DELETE /api/my-listings/[id]]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[DELETE /api/my-listings/[id]]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
