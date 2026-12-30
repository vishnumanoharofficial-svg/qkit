import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { verifySessionToken, COOKIE_NAME } from '@/lib/auth/session';

// PATCH /api/listings/[id]/status — user can mark own listing as sold/published
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { status } = await request.json();
    const allowed = ['sold', 'published', 'paused'];
    if (!allowed.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Fetch listing to verify existence & ownership
    const { data: listing } = await supabase
      .from('property_listings')
      .select('id, status, seller_phone, user_id, published_at')
      .eq('id', id)
      .maybeSingle();

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // Verify ownership via owner_email in property_attributes (primary),
    // with seller_phone (legacy) and user_id as fallbacks
    const { data: ownerAttr } = await supabase
      .from('property_attributes')
      .select('field_value')
      .eq('listing_id', id)
      .eq('field_key', 'owner_email')
      .maybeSingle();

    const normalizedEmail = (session.phone ?? '').trim().toLowerCase();
    const ownsViaAttr  = (ownerAttr?.field_value ?? '').trim().toLowerCase() === normalizedEmail;
    const ownsViaPhone = (listing.seller_phone ?? '').trim().toLowerCase() === normalizedEmail;
    const ownsViaUser  = !!session.userId && listing.user_id === session.userId;

    if (!ownsViaAttr && !ownsViaPhone && !ownsViaUser) {
      return NextResponse.json({ error: 'Forbidden — not your listing' }, { status: 403 });
    }

    const patch: Record<string, string> = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (status === 'published' && !listing.published_at) {
      patch.published_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('property_listings')
      .update(patch)
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true, status });
  } catch (err) {
    console.error('[PATCH /api/listings/[id]/status]', err);
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
  }
}
