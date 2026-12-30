import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  PROPERTY_IMAGE_BUCKET,
  MAX_PROPERTY_IMAGE_BYTES,
  MAX_PROPERTY_IMAGE_SIZE_MB,
  ALLOWED_IMAGE_MIME_TYPES,
  normalizeImageFileMeta,
} from '@/lib/media/image-upload';

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type (with extension/alias fallback)
    const meta = normalizeImageFileMeta(file.name, file.type);
    if (!meta.ok) {
      return NextResponse.json({ error: meta.error }, { status: 400 });
    }

    // Validate file size (max 20 MB)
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

    const supabase = getAdminClient();

    if (!supabase) {
      return NextResponse.json(
        { error: 'Storage is not configured on this server.' },
        { status: 500 }
      );
    }

    const fileName = `properties/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${meta.ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    let { error } = await supabase.storage
      .from(PROPERTY_IMAGE_BUCKET)
      .upload(fileName, buffer, {
        contentType: meta.contentType,
        upsert: false,
      });

    if (error && /not found|bucket/i.test(error.message)) {
      const { error: createError } = await supabase.storage.createBucket(PROPERTY_IMAGE_BUCKET, {
        public: true,
        fileSizeLimit: MAX_PROPERTY_IMAGE_BYTES,
        allowedMimeTypes: [...ALLOWED_IMAGE_MIME_TYPES, 'image/jpg'],
      });

      if (createError && !createError.message.includes('already exists')) {
        return NextResponse.json({ error: `Storage setup failed: ${createError.message}` }, { status: 500 });
      }

      const retry = await supabase.storage
        .from(PROPERTY_IMAGE_BUCKET)
        .upload(fileName, buffer, {
          contentType: meta.contentType,
          upsert: false,
        });
      error = retry.error;
    }

    if (error) {
      console.error('Supabase storage upload error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: urlData } = supabase.storage
      .from(PROPERTY_IMAGE_BUCKET)
      .getPublicUrl(fileName);

    return NextResponse.json({
      url: urlData.publicUrl,
      path: fileName,
      message: 'Image uploaded successfully',
    });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
