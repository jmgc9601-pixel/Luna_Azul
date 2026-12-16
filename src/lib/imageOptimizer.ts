import { SITE_CONFIG } from '../config/siteConfig';

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export function validateImageFile(file: File): ImageValidationResult {
  const normalizedType = file.type.toLowerCase();
  const normalizedName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => normalizedName.endsWith(ext));
  const hasAllowedMime = (SITE_CONFIG.allowedImageMimeTypes as readonly string[]).includes(normalizedType);

  if (!hasAllowedMime && !hasAllowedExt) {
    return {
      valid: false,
      error: `"${file.name}" no tiene un formato permitido. Usa únicamente JPG, PNG o WebP.`,
    };
  }

  if (file.size > SITE_CONFIG.maxPhotoSizeBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `"${file.name}" pesa ${sizeMb} MB y supera el máximo permitido de 5 MB.`,
    };
  }

  return { valid: true };
}

export function validateRemainingPhotoSlots(currentCount: number, incomingCount: number): ImageValidationResult {
  if (currentCount + incomingCount > SITE_CONFIG.maxPhotosPerProduct) {
    const remaining = Math.max(0, SITE_CONFIG.maxPhotosPerProduct - currentCount);
    return {
      valid: false,
      error:
        remaining === 0
          ? `Este producto ya alcanzó el máximo de ${SITE_CONFIG.maxPhotosPerProduct} fotografías.`
          : `Solo puedes agregar ${remaining} fotografía(s) más (máximo ${SITE_CONFIG.maxPhotosPerProduct} por producto).`,
    };
  }

  return { valid: true };
}

interface OptimizeOptions {
  maxDimension?: number;
  quality?: number;
}

/**
 * Redimensiona y comprime la fotografia en el navegador (WebP con respaldo JPEG)
 * para garantizar carga rapida Mobile First sin depender de transformaciones pagas.
 */
export async function optimizeImageForWeb(
  file: File,
  options: OptimizeOptions = {},
): Promise<File> {
  const maxDimension = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.82;

  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const outputMime = 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), outputMime, quality);
    });

    if (!blob) {
      return file;
    }

    // Si la conversion no redujo peso y la imagen ya estaba dentro de dimensiones, conservar original
    if (blob.size >= file.size && scale === 1) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.webp`, {
      type: outputMime,
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
  }
}
