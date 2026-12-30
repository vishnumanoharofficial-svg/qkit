import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { verifySessionToken, COOKIE_NAME } from '@/lib/auth/session';
import {
  PROPERTY_IMAGE_BUCKET,
  MAX_PROPERTY_IMAGE_BYTES,
  MAX_PROPERTY_IMAGE_SIZE_MB,
  ALLOWED_IMAGE_MIME_TYPES,
  normalizeImageFileMeta,
} from '@/lib/media/image-upload';

// POST /api/upload-image — authenticated fallback image upload for property listings
export async function POST(request: NextRequest) {
  try {
    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Please log in to upload images.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file provided.' }, { status: 400 });

    const meta = normalizeImageFileMeta(file.name, file.type);
    if (!meta.ok) {
      return NextResponse.json({ error: meta.error }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: 'Image file is empty.' }, { status: 400 });
    }

    if (file.size > MAX_PROPERTY_IMAGE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      return NextResponse.json(
        { error: `File is ${sizeMb} MB. Max allowed size is ${MAX_PROPERTY_IMAGE_SIZE_MB} MB.` },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const fileName = `properties/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${meta.ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    let { error } = await supabase.storage
      .from(PROPERTY_IMAGE_BUCKET)
      .upload(fileName, buffer, { contentType: meta.contentType, upsert: false });

    // Auto-create bucket if missing
    if (error && /not found|bucket/i.test(error.message)) {
      await supabase.storage.createBucket(PROPERTY_IMAGE_BUCKET, {
        public: true,
        fileSizeLimit: MAX_PROPERTY_IMAGE_BYTES,
        allowedMimeTypes: [...ALLOWED_IMAGE_MIME_TYPES, 'image/jpg'],
      });
      const retry = await supabase.storage
        .from(PROPERTY_IMAGE_BUCKET)
        .upload(fileName, buffer, { contentType: meta.contentType, upsert: false });
      error = retry.error;
    }

    if (error) {
      console.error('[upload-image]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: urlData } = supabase.storage.from(PROPERTY_IMAGE_BUCKET).getPublicUrl(fileName);
    return NextResponse.json({ url: urlData.publicUrl, path: fileName });
  } catch (err) {
    console.error('[POST /api/upload-image]', err);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
