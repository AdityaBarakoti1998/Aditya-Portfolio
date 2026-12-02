import crypto from 'node:crypto';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';

export const STORAGE_BUCKETS = {
  thumbnails: 'portfolio-thumbnails',
  screenshots: 'portfolio-screenshots',
  resume: 'portfolio-resume',
};

const MANAGED_BUCKET_SET = new Set(Object.values(STORAGE_BUCKETS));

const ALLOWED_IMAGE_MIME = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

export function detectImageMagic(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function isPdfMagic(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

export function isValidSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug);
}

export function parseSupabasePublicUrl(publicUrl) {
  if (typeof publicUrl !== 'string' || !publicUrl.startsWith('http')) {
    return null;
  }
  try {
    const parsed = new URL(publicUrl);
    const marker = '/storage/v1/object/public/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rest = parsed.pathname.slice(idx + marker.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx <= 0) return null;
    const bucket = decodeURIComponent(rest.slice(0, slashIdx));
    const objectKey = decodeURIComponent(rest.slice(slashIdx + 1));
    if (!MANAGED_BUCKET_SET.has(bucket) || !objectKey) return null;
    return { bucket, objectKey };
  } catch {
    return null;
  }
}

export function createUploadManager(options = {}) {
  const env = options.env || process.env;
  const supabaseUrl = (options.supabaseUrl || env.SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (
    options.serviceRoleKey ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();

  const supabase =
    options.supabaseClient ||
    (supabaseUrl && serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null);

  const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  });

  const pdfUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PDF_BYTES, files: 1 },
  });

  function requireStorageClient() {
    if (!supabase) {
      throw Object.assign(
        new Error(
          'Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
        ),
        { status: 503 }
      );
    }
    return supabase;
  }

  async function uploadBufferToBucket(bucket, objectKey, buffer, contentType) {
    const client = requireStorageClient();
    const { error } = await client.storage
      .from(bucket)
      .upload(objectKey, buffer, {
        contentType,
        upsert: true,
        cacheControl: '3600',
      });
    if (error) {
      throw Object.assign(
        new Error(`Storage upload failed: ${error.message}`),
        { status: 502 }
      );
    }
    const { data } = client.storage.from(bucket).getPublicUrl(objectKey);
    return data.publicUrl;
  }

  async function deleteUploadedUrlIfManaged(publicUrl) {
    const parsed = parseSupabasePublicUrl(publicUrl);
    if (!parsed || !supabase) return;
    await supabase.storage.from(parsed.bucket).remove([parsed.objectKey]);
  }

  async function saveValidatedImage(file, category, prefix) {
    if (!file) {
      throw Object.assign(new Error('Image file is required'), { status: 400 });
    }
    const declaredExt = ALLOWED_IMAGE_MIME.get(file.mimetype);
    if (!declaredExt) {
      throw Object.assign(
        new Error('Only JPG, PNG, and WebP images are supported'),
        { status: 400 }
      );
    }
    const magicExt = detectImageMagic(file.buffer);
    if (!magicExt || magicExt !== declaredExt) {
      throw Object.assign(
        new Error('File contents do not match a valid JPG, PNG, or WebP image'),
        { status: 400 }
      );
    }

    const bucket = STORAGE_BUCKETS[category];
    if (!bucket) {
      throw Object.assign(new Error('Invalid storage category'), {
        status: 400,
      });
    }

    const safeName = `${prefix}-${crypto.randomBytes(6).toString('hex')}.${magicExt}`;
    return uploadBufferToBucket(bucket, safeName, file.buffer, file.mimetype);
  }

  async function saveValidatedPdf(file) {
    if (!file) {
      throw Object.assign(new Error('PDF file is required'), { status: 400 });
    }
    if (file.mimetype !== 'application/pdf') {
      throw Object.assign(new Error('Only PDF files are allowed'), {
        status: 400,
      });
    }
    if (!isPdfMagic(file.buffer)) {
      throw Object.assign(
        new Error('Uploaded file is not a valid PDF document'),
        { status: 400 }
      );
    }

    const safeName = `Aditya_Barakoti_Resume-${crypto.randomBytes(4).toString('hex')}.pdf`;
    return uploadBufferToBucket(
      STORAGE_BUCKETS.resume,
      safeName,
      file.buffer,
      'application/pdf'
    );
  }

  return {
    isConfigured: Boolean(supabase),
    imageUpload,
    pdfUpload,
    uploadBufferToBucket,
    saveValidatedImage,
    saveValidatedPdf,
    deleteUploadedUrlIfManaged,
  };
}
