import { SITE_CONFIG } from '../config/siteConfig';

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export type AllowedImageMime = (typeof SITE_CONFIG.allowedImageMimeTypes)[number];

const EXTENSION_TO_MIME: Record<string, AllowedImageMime> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const MIME_TO_EXTENSION: Record<AllowedImageMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Resuelve un MIME admitido (JPEG, PNG o WebP). Solo usa la extension del archivo
 * cuando file.type viene vacio; tipos explicitos no admitidos (como application/octet-stream) se rechazan.
 */
export function resolveAllowedImageMime(file: File): AllowedImageMime | null {
  const normalizedType = file.type.trim().toLowerCase();
  if (normalizedType.length > 0) {
    return (SITE_CONFIG.allowedImageMimeTypes as readonly string[]).includes(normalizedType)
      ? (normalizedType as AllowedImageMime)
      : null;
  }

  const normalizedName = file.name.trim().toLowerCase();
  const extMatch = normalizedName.match(/(\.[a-z0-9]+)$/);
  if (!extMatch) {
    return null;
  }
  return EXTENSION_TO_MIME[extMatch[1]] ?? null;
}

export function getExtensionForImageMime(mime: AllowedImageMime, fileName = ''): string {
  const extMatch = fileName.trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  const rawExt = extMatch?.[1];
  if (rawExt && EXTENSION_TO_MIME[`.${rawExt}`] === mime) {
    return rawExt;
  }
  return MIME_TO_EXTENSION[mime];
}

export function ensureFileWithMime(file: File, mime: AllowedImageMime): File {
  if (file.type.trim().toLowerCase() === mime) {
    return file;
  }
  return new File([file], file.name, {
    type: mime,
    lastModified: file.lastModified || Date.now(),
  });
}

export function validateImageFile(file: File): ImageValidationResult {
  const resolvedMime = resolveAllowedImageMime(file);

  if (!resolvedMime) {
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
  const resolvedMime = resolveAllowedImageMime(file);
  if (!validation.valid || !resolvedMime) {
    throw new Error(validation.error ?? `"${file.name}" no tiene un formato permitido. Usa únicamente JPG, PNG o WebP.`);
  }

  const normalizedInput = ensureFileWithMime(file, resolvedMime);

  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    return normalizedInput;
  }

  const bitmap = await createImageBitmap(normalizedInput);
  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return normalizedInput;
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const outputMime = 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), outputMime, quality);
    });

    if (!blob) {
      return normalizedInput;
    }

    // Si la conversion no redujo peso y la imagen ya estaba dentro de dimensiones, conservar original con MIME valido
    if (blob.size >= normalizedInput.size && scale === 1) {
      return normalizedInput;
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
