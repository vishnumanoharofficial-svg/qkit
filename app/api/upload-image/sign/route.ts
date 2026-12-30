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

/**
 * POST /api/upload-image/sign
 * Returns a short-lived signed upload URL so browsers can upload images up to 10 MB
 * directly to Supabase Storage (avoiding Vercel's 4.5 MB API route payload limit).
 */
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: 'Please log in to upload images.' }, { status: 401 });
    }

    const body = (await request.json()) as {
      filename?: string;
      contentType?: string;
      fileSize?: number;
    };

    const filename = (body.filename ?? '').trim();
    const fileSize = Number(body.fileSize ?? 0);

    const meta = normalizeImageFileMeta(filename, body.contentType);
    if (!meta.ok) {
      return NextResponse.json({ error: meta.error }, { status: 400 });
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0) {
      return NextResponse.json({ error: 'Invalid image file size.' }, { status: 400 });
    }

    if (fileSize > MAX_PROPERTY_IMAGE_BYTES) {
      const sizeMb = (fileSize / (1024 * 1024)).toFixed(1);
      return NextResponse.json(
        { error: `Image is ${sizeMb} MB. Maximum allowed size is ${MAX_PROPERTY_IMAGE_SIZE_MB} MB.` },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const fileName = `properties/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${meta.ext}`;

    let { data, error } = await supabase.storage
      .from(PROPERTY_IMAGE_BUCKET)
      .createSignedUploadUrl(fileName);

    if (error && /not found|bucket/i.test(error.message)) {
      await supabase.storage.createBucket(PROPERTY_IMAGE_BUCKET, {
        public: true,
        fileSizeLimit: MAX_PROPERTY_IMAGE_BYTES,
        allowedMimeTypes: [...ALLOWED_IMAGE_MIME_TYPES, 'image/jpg'],
      });
      const retry = await supabase.storage
        .from(PROPERTY_IMAGE_BUCKET)
        .createSignedUploadUrl(fileName);
      data = retry.data;
      error = retry.error;
    }

    if (error || !data?.signedUrl) {
      console.error('[POST /api/upload-image/sign]', error);
      return NextResponse.json(
        { error: error?.message ?? 'Could not prepare image upload.' },
        { status: 500 }
      );
    }

    const { data: pubData } = supabase.storage
      .from(PROPERTY_IMAGE_BUCKET)
      .getPublicUrl(fileName);

    return NextResponse.json({
      signedUrl: data.signedUrl,
      publicUrl: pubData.publicUrl,
      path: fileName,
      contentType: meta.contentType,
    });
  } catch (err) {
    console.error('[POST /api/upload-image/sign]', err);
    return NextResponse.json({ error: 'Could not prepare image upload.' }, { status: 500 });
  }
}
