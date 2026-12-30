import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { DEMO_LISTINGS } from '@/lib/demo/demo-listings';
import { DEMO_STORAGE_BUCKET, DEMO_STORAGE_PATH, type DemoListing } from '@/lib/demo/demo-types';

export const dynamic = 'force-dynamic';

/**
 * Isolated read-only endpoint for DEMO showcase listings.
 * Never reads from or writes to public.property_listings.
 */
async function loadAllDemoListings(): Promise<{ items: DemoListing[]; source: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && key) {
    try {
      const supabase = createClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      // 1. Prefer standalone Postgres table public.demo_listings if created via 002_demo_listings.sql
      const { data: tableRows, error: tableErr } = await supabase
        .from('demo_listings')
        .select('*')
        .eq('is_demo', true)
        .order('created_at', { ascending: false });

      if (!tableErr && Array.isArray(tableRows) && tableRows.length > 0) {
        return { items: tableRows as DemoListing[], source: 'supabase_table:demo_listings' };
      }

      // 2. Otherwise read isolated JSON dataset from dedicated demo-data bucket
      const { data: fileBlob, error: fileErr } = await supabase.storage
        .from(DEMO_STORAGE_BUCKET)
        .download(DEMO_STORAGE_PATH);

      if (!fileErr && fileBlob) {
        const parsed = JSON.parse(await fileBlob.text()) as { listings?: DemoListing[] };
        if (Array.isArray(parsed.listings) && parsed.listings.length > 0) {
          return { items: parsed.listings, source: 'supabase_storage:demo-data' };
        }
      }
    } catch {
      // Fall through cleanly to bundled DEMO_LISTINGS constant
    }
  }

  return { items: DEMO_LISTINGS, source: 'bundled_demo_data' };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const typeParam       = searchParams.get('type')?.toLowerCase();
  const categoryParam   = searchParams.get('category')?.toLowerCase();
  const categoriesParam = searchParams.get('categories')?.toLowerCase();
  const locationParam   = searchParams.get('location')?.toLowerCase();
  const limitParam      = Number(searchParams.get('limit') ?? 100);
  const offsetParam     = Math.max(Number(searchParams.get('offset') ?? 0), 0);
  const diverseParam    = searchParams.get('diverse') === 'true';

  const { items, source } = await loadAllDemoListings();

  let filtered = items.filter((item) => item.is_demo === true);

  if (typeParam) {
    filtered = filtered.filter((item) => item.transaction_type === typeParam);
  }
  if (categoryParam) {
    filtered = filtered.filter((item) => item.category_slug === categoryParam);
  }
  if (categoriesParam) {
    const allowed = new Set(categoriesParam.split(',').map((s) => s.trim()).filter(Boolean));
    filtered = filtered.filter((item) => allowed.has(item.category_slug));
  }
  if (locationParam) {
    filtered = filtered.filter(
      (item) =>
        item.town_panchayat.toLowerCase().includes(locationParam) ||
        item.taluk.toLowerCase().includes(locationParam)
    );
  }

  // Round-robin across category+type buckets so mixed previews show full variety
  if (diverseParam) {
    const buckets = new Map<string, DemoListing[]>();
    for (const item of filtered) {
      const k = `${item.category_slug}|${item.transaction_type}`;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k)!.push(item);
    }
    const mixed: DemoListing[] = [];
    const queues = Array.from(buckets.values());
    let round = 0;
    while (mixed.length < filtered.length) {
      let added = false;
      for (const q of queues) {
        if (round < q.length) {
          mixed.push(q[round]);
          added = true;
        }
      }
      if (!added) break;
      round++;
    }
    filtered = mixed;
  }

  const total = filtered.length;
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 200) : 100;
  const data = filtered.slice(offsetParam, offsetParam + limit);

  return NextResponse.json({
    is_demo: true,
    source,
    total,
    data,
  });
}
