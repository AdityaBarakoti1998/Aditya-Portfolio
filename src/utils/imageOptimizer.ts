const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_INPUT_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface OptimizedImageResult {
  file: File;
  originalBytes: number;
  optimizedBytes: number;
  wasResized: boolean;
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image file.'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Validates JPG/PNG/WebP uploads and automatically scales down oversized images
 * (> maxWidth) and re-encodes them via HTML5 canvas before uploading.
 */
export async function optimizePortfolioImage(
  file: File,
  maxWidth = 1280
): Promise<OptimizedImageResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large (max 12 MB before optimization).');
  }

  const img = await loadHtmlImage(file);
  const needsResize = img.naturalWidth > maxWidth;
  const scale = needsResize ? maxWidth / img.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  // Keep already-compact images untouched when no resize is needed
  if (!needsResize && file.size <= 350 * 1024) {
    return {
      file,
      originalBytes: file.size,
      optimizedBytes: file.size,
      wasResized: false,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      file,
      originalBytes: file.size,
      optimizedBytes: file.size,
      wasResized: false,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Prefer WebP for best size/quality ratio (supports transparency), fall back to JPEG/PNG
  const targetMime =
    file.type === 'image/png' ? 'image/webp' : file.type;
  let blob = await canvasToBlob(canvas, targetMime, 0.85);
  if (!blob || !ALLOWED_TYPES.has(blob.type)) {
    blob = await canvasToBlob(canvas, file.type, 0.85);
  }

  if (!blob) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Image exceeds 5 MB upload limit.');
    }
    return {
      file,
      originalBytes: file.size,
      optimizedBytes: file.size,
      wasResized: false,
    };
  }

  // If re-encoding didn't shrink an unresized file, keep the original
  const finalBlob =
    !needsResize && blob.size >= file.size ? file : blob;

  if (finalBlob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Optimized image still exceeds the 5 MB upload limit.');
  }

  const ext =
    finalBlob.type === 'image/webp'
      ? 'webp'
      : finalBlob.type === 'image/png'
        ? 'png'
        : 'jpg';
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
  const optimizedFile = new File([finalBlob], `${baseName}.${ext}`, {
    type: finalBlob.type,
  });

  return {
    file: optimizedFile,
    originalBytes: file.size,
    optimizedBytes: optimizedFile.size,
    wasResized: needsResize,
  };
}
