import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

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

export function createUploadManager(uploadsRootDir) {
  const uploadsRoot = path.resolve(
    uploadsRootDir || path.resolve(process.cwd(), 'server/uploads')
  );
  const thumbnailsDir = path.join(uploadsRoot, 'thumbnails');
  const screenshotsDir = path.join(uploadsRoot, 'screenshots');
  const resumeDir = path.join(uploadsRoot, 'resume');

  fs.mkdirSync(thumbnailsDir, { recursive: true });
  fs.mkdirSync(screenshotsDir, { recursive: true });
  fs.mkdirSync(resumeDir, { recursive: true });

  const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  });

  const pdfUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PDF_BYTES, files: 1 },
  });

  function deleteUploadedUrlIfManaged(publicUrl) {
    if (typeof publicUrl !== 'string' || !publicUrl.startsWith('/uploads/')) {
      return;
    }
    const relative = publicUrl.replace(/^\/uploads\//, '');
    const resolved = path.resolve(uploadsRoot, relative);
    if (!resolved.startsWith(uploadsRoot + path.sep)) return;
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  }

  function saveValidatedImage(file, subdir, prefix) {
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

    const safeName = `${prefix}-${crypto.randomBytes(6).toString('hex')}.${magicExt}`;
    const targetDir = path.join(uploadsRoot, subdir);
    fs.mkdirSync(targetDir, { recursive: true });
    const targetPath = path.join(targetDir, safeName);
    fs.writeFileSync(targetPath, file.buffer);
    return `/uploads/${subdir}/${safeName}`;
  }

  function saveValidatedPdf(file) {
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
    const targetPath = path.join(resumeDir, safeName);
    fs.writeFileSync(targetPath, file.buffer);
    return `/uploads/resume/${safeName}`;
  }

  return {
    uploadsRoot,
    imageUpload,
    pdfUpload,
    saveValidatedImage,
    saveValidatedPdf,
    deleteUploadedUrlIfManaged,
  };
}
