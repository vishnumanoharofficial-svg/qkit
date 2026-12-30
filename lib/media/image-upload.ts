export const PROPERTY_IMAGE_BUCKET = 'property-images';
export const MAX_PROPERTY_IMAGE_SIZE_MB = 20;
export const MAX_PROPERTY_IMAGE_BYTES = MAX_PROPERTY_IMAGE_SIZE_MB * 1024 * 1024;
export const MAX_PROPERTY_IMAGES_PER_LISTING = 9;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;

const MIME_ALIAS_MAP: Record<string, { contentType: (typeof ALLOWED_IMAGE_MIME_TYPES)[number]; ext: string }> = {
  'image/jpeg':  { contentType: 'image/jpeg', ext: 'jpg' },
  'image/jpg':   { contentType: 'image/jpeg', ext: 'jpg' },
  'image/pjpeg': { contentType: 'image/jpeg', ext: 'jpg' },
  'image/png':   { contentType: 'image/png',  ext: 'png' },
  'image/x-png': { contentType: 'image/png',  ext: 'png' },
  'image/webp':  { contentType: 'image/webp', ext: 'webp' },
};

const EXT_MAP: Record<string, { contentType: (typeof ALLOWED_IMAGE_MIME_TYPES)[number]; ext: string }> = {
  jpg:  { contentType: 'image/jpeg', ext: 'jpg' },
  jpeg: { contentType: 'image/jpeg', ext: 'jpg' },
  png:  { contentType: 'image/png',  ext: 'png' },
  webp: { contentType: 'image/webp', ext: 'webp' },
};

export function normalizeImageFileMeta(
  fileName: string,
  mimeType?: string | null
): { ok: true; contentType: string; ext: string } | { ok: false; error: string } {
  const cleanMime = (mimeType ?? '').trim().toLowerCase();
  const extMatch = (fileName ?? '').trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  const rawExt = extMatch?.[1] ?? '';

  if (cleanMime && cleanMime !== 'application/octet-stream') {
    const mapped = MIME_ALIAS_MAP[cleanMime];
    if (mapped) {
      return { ok: true, contentType: mapped.contentType, ext: rawExt && EXT_MAP[rawExt] ? EXT_MAP[rawExt].ext : mapped.ext };
    }
    return {
      ok: false,
      error: `Unsupported image format (${fileName || cleanMime}). Please upload JPG, PNG, or WebP images.`,
    };
  }

  // Fallback for browsers/webviews that omit file.type
  if (rawExt && EXT_MAP[rawExt]) {
    return { ok: true, contentType: EXT_MAP[rawExt].contentType, ext: EXT_MAP[rawExt].ext };
  }

  return {
    ok: false,
    error: `Unsupported image format (${fileName || 'unknown file'}). Please upload JPG, PNG, or WebP images.`,
  };
}

export function validateImageFileClient(
  file: File
): { ok: true; contentType: string; ext: string } | { ok: false; error: string } {
  const meta = normalizeImageFileMeta(file.name, file.type);
  if (!meta.ok) return meta;

  if (file.size <= 0) {
    return { ok: false, error: `"${file.name}" is empty and cannot be uploaded.` };
  }

  if (file.size > MAX_PROPERTY_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `"${file.name}" is ${sizeMb} MB. Maximum allowed size is ${MAX_PROPERTY_IMAGE_SIZE_MB} MB.`,
    };
  }

  return meta;
}

export function sortPropertyMedia<T extends { is_primary?: boolean; sort_order?: number }>(media: T[]): T[] {
  return [...media].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });
}

async function readResponseError(res: Response, fallback: string): Promise<string> {
  if (res.status === 413) {
    return 'Image is too large for server upload. Please try a smaller photo (under 4 MB) or retry.';
  }
  if (res.status === 401) {
    return 'Your session expired. Please log in again to upload photos.';
  }
  try {
    const text = await res.text();
    if (!text) return fallback;
    try {
      const parsed = JSON.parse(text) as { error?: string; message?: string };
      return parsed.error || parsed.message || fallback;
    } catch {
      return fallback;
    }
  } catch {
    return fallback;
  }
}

/**
 * Uploads a single property image reliably (supports up to 20 MB):
 * 1. Primary path: Direct signed upload to Supabase Storage (bypasses Vercel's 4.5 MB body limit).
 * 2. Fallback path: Compresses oversized images (> 3.5 MB) client-side and posts to /api/upload-image.
 * Always throws a clear human-readable Error on failure.
 */
export async function uploadPropertyImageClient(file: File): Promise<string> {
  const check = validateImageFileClient(file);
  if (!check.ok) {
    throw new Error(check.error);
  }

  let primaryError: string | null = null;

  // Step 1: Try direct signed upload URL (full quality up to 10 MB, bypasses serverless body limit)
  try {
    const signRes = await fetch('/api/upload-image/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        contentType: check.contentType,
        fileSize: file.size,
      }),
    });

    if (signRes.status === 401) {
      throw new Error('Your session expired. Please log in again to upload photos.');
    }

    if (!signRes.ok) {
      primaryError = await readResponseError(signRes, 'Could not prepare image upload.');
    } else {
      const signData = (await signRes.json()) as {
        signedUrl?: string;
        publicUrl?: string;
        error?: string;
      };

      if (signData.signedUrl && signData.publicUrl) {
        const fd = new FormData();
        fd.append('cacheControl', '3600');
        fd.append('', new Blob([file], { type: check.contentType }), file.name || `photo.${check.ext}`);

        const putRes = await fetch(signData.signedUrl, {
          method: 'PUT',
          headers: { 'x-upsert': 'false' },
          body: fd,
        });

        if (putRes.ok) {
          return signData.publicUrl;
        }
        primaryError = await readResponseError(putRes, `Direct upload failed (HTTP ${putRes.status}).`);
      } else {
        primaryError = signData.error || 'Could not obtain upload URL.';
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('session expired')) {
      throw err;
    }
    primaryError = err instanceof Error ? err.message : 'Direct upload failed.';
  }

  // Step 2: Fallback via /api/upload-image (compress if > 3.5 MB so Vercel's 4.5 MB limit is never hit)
  let fileToSend: File = file;
  if (file.size > 3.5 * 1024 * 1024) {
    try {
      const { default: imageCompression } = await import('browser-image-compression');
      const compressed = await imageCompression(file, {
        maxSizeMB: 3,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: check.contentType,
      });
      fileToSend = new File([compressed], file.name, { type: check.contentType });
    } catch {
      // Keep original file if compression isn't supported in this browser
    }
  }

  const formData = new FormData();
  formData.append('file', fileToSend);

  const upRes = await fetch('/api/upload-image', {
    method: 'POST',
    body: formData,
  });

  if (!upRes.ok) {
    const fallbackErr = await readResponseError(
      upRes,
      primaryError || `Upload failed for "${file.name}".`
    );
    throw new Error(fallbackErr);
  }

  const upData = (await upRes.json()) as { url?: string; error?: string };
  if (!upData.url) {
    throw new Error(upData.error || primaryError || `Upload succeeded without a URL for "${file.name}".`);
  }

  return upData.url;
}
