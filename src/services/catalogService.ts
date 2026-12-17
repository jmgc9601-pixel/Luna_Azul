import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '../data/fallbackCatalog';
import {
  ensureFileWithMime,
  getExtensionForImageMime,
  optimizeImageForWeb,
  resolveAllowedImageMime,
} from '../lib/imageOptimizer';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Category, Product, ProductFormValues, ProductImage } from '../types/catalog';

const BUCKET_NAME = 'product-images';

export class ProductCreatedReloadError extends Error {
  readonly productId: string;

  constructor(
    productId: string,
    message = 'El producto se creó en base de datos, pero no fue posible recargarlo.',
  ) {
    super(message);
    this.name = 'ProductCreatedReloadError';
    this.productId = productId;
  }
}

function normalizeStoragePaths(paths: string[]): string[] {
  return Array.from(
    new Set(
      paths
        .map((path) => path.trim().replace(/^\/+/, ''))
        .filter((path) => path.length > 0),
    ),
  );
}

async function removeStorageFiles(paths: string[]): Promise<void> {
  if (!supabase) return;
  const cleanPaths = normalizeStoragePaths(paths);
  if (cleanPaths.length === 0) return;

  const { data, error } = await supabase.storage.from(BUCKET_NAME).remove(cleanPaths);
  if (error) {
    throw new Error(`No fue posible eliminar las fotografías del almacenamiento: ${error.message}`);
  }

  if (!Array.isArray(data)) {
    throw new Error(
      'El almacenamiento devolvió una respuesta inesperada al eliminar las fotografías.',
    );
  }

  const confirmedSet = new Set(
    data
      .map((item) =>
        item && typeof item === 'object' && 'name' in item && typeof item.name === 'string'
          ? item.name.trim().replace(/^\/+/, '')
          : '',
      )
      .filter((name) => name.length > 0),
  );

  const unconfirmed = cleanPaths.filter((path) => !confirmedSet.has(path));
  if (unconfirmed.length > 0) {
    if (data.length === 0) {
      throw new Error(
        `Storage no confirmó la eliminación de los archivos solicitados (${cleanPaths.join(', ')}).`,
      );
    }
    throw new Error(
      confirmedSet.size === 0
        ? 'El almacenamiento devolvió una respuesta inesperada al confirmar los archivos eliminados.'
        : `Storage no confirmó la eliminación de los siguientes archivos: ${unconfirmed.join(', ')}.`,
    );
  }
}

/**
 * Elimina archivos de Storage solo cuando ningun registro de product_images los sigue referenciando.
 * Nota de consistencia: PostgreSQL y Supabase Storage no comparten una transaccion distribuida;
 * si la limpieza en Storage falla tras borrar el registro en BD, se informa el archivo huerfano sin ocultarlo.
 */
async function cleanupUnreferencedStoragePaths(candidatePaths: string[]): Promise<void> {
  if (!supabase) return;

  const uniquePaths = normalizeStoragePaths(candidatePaths);
  if (uniquePaths.length === 0) return;

  const { data: activeRefs, error: refError } = await supabase
    .from('product_images')
    .select('storage_path')
    .in('storage_path', uniquePaths);

  if (refError) {
    throw new Error(
      `El registro en base de datos fue eliminado, pero no se pudo verificar si otros registros referencian el archivo en Storage (${uniquePaths.join(', ')}): ${refError.message}`,
    );
  }

  const referencedSet = new Set((activeRefs ?? []).map((row) => String(row.storage_path)));
  const pathsToDelete = uniquePaths.filter((path) => !referencedSet.has(path));

  if (pathsToDelete.length === 0) {
    return;
  }

  try {
    await removeStorageFiles(pathsToDelete);
  } catch (storageError) {
    const detail = storageError instanceof Error ? storageError.message : 'Error desconocido en Storage.';
    throw new Error(
      `El registro en base de datos se eliminó correctamente, pero quedaron archivos huérfanos en Storage (${pathsToDelete.join(', ')}). ${detail}`,
    );
  }
}

function sortImages(images: ProductImage[] = []): ProductImage[] {
  return [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.display_order - b.display_order;
  });
}

function normalizeProductRow(raw: Record<string, unknown>): Product {
  const rawImages = Array.isArray(raw.product_images)
    ? (raw.product_images as ProductImage[])
    : Array.isArray(raw.images)
      ? (raw.images as ProductImage[])
      : [];

  return {
    id: String(raw.id),
    category_id: String(raw.category_id),
    category: (raw.categories as Category | undefined) ?? (raw.category as Category | undefined),
    name: String(raw.name ?? ''),
    description: String(raw.description ?? ''),
    features: Array.isArray(raw.features) ? raw.features.map(String) : [],
    sample_type: raw.sample_type === 'inspiration_model' ? 'inspiration_model' : 'real_work',
    is_published: Boolean(raw.is_published),
    is_featured: Boolean(raw.is_featured),
    images: sortImages(rawImages),
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: String(raw.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured || !supabase) {
    return FALLBACK_CATEGORIES;
  }

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, sort_order')
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error('No fue posible cargar las categorías del portafolio.');
  }

  return (data ?? []) as Category[];
}

export async function fetchPublicCatalog(): Promise<{ categories: Category[]; products: Product[] }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      categories: FALLBACK_CATEGORIES,
      products: FALLBACK_PRODUCTS.filter((item) => item.is_published),
    };
  }

  const [categoriesResult, productsResult] = await Promise.all([
    supabase.from('categories').select('id, name, slug, sort_order').order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        name,
        description,
        features,
        sample_type,
        is_published,
        is_featured,
        created_at,
        updated_at,
        categories (id, name, slug, sort_order),
        product_images (id, product_id, storage_path, public_url, is_primary, display_order)
      `,
      )
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
  ]);

  if (categoriesResult.error || productsResult.error) {
    throw new Error('No pudimos cargar el portafolio en este momento. Verifica tu conexión e intenta nuevamente.');
  }

  return {
    categories: (categoriesResult.data ?? []) as Category[],
    products: (productsResult.data ?? []).map((row) => normalizeProductRow(row as Record<string, unknown>)),
  };
}

export async function fetchPublicProductById(productId: string): Promise<Product | null> {
  if (!isSupabaseConfigured || !supabase) {
    return FALLBACK_PRODUCTS.find((item) => item.id === productId && item.is_published) ?? null;
  }

  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id,
      category_id,
      name,
      description,
      features,
      sample_type,
      is_published,
      is_featured,
      created_at,
      updated_at,
      categories (id, name, slug, sort_order),
      product_images (id, product_id, storage_path, public_url, is_primary, display_order)
    `,
    )
    .eq('id', productId)
    .eq('is_published', true)
    .maybeSingle();

  if (error) {
    throw new Error('No pudimos cargar la información de este producto.');
  }

  return data ? normalizeProductRow(data as Record<string, unknown>) : null;
}

export async function fetchAdminProducts(): Promise<{ categories: Category[]; products: Product[] }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase no está configurado en el entorno.');
  }

  const [categoriesResult, productsResult] = await Promise.all([
    supabase.from('categories').select('id, name, slug, sort_order').order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select(
        `
        id,
        category_id,
        name,
        description,
        features,
        sample_type,
        is_published,
        is_featured,
        created_at,
        updated_at,
        categories (id, name, slug, sort_order),
        product_images (id, product_id, storage_path, public_url, is_primary, display_order)
      `,
      )
      .order('created_at', { ascending: false }),
  ]);

  if (categoriesResult.error || productsResult.error) {
    throw new Error('Error al consultar los productos administrativos.');
  }

  return {
    categories: (categoriesResult.data ?? []) as Category[],
    products: (productsResult.data ?? []).map((row) => normalizeProductRow(row as Record<string, unknown>)),
  };
}

export async function fetchAdminProductById(productId: string): Promise<Product | null> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase no está configurado en el entorno.');
  }

  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id,
      category_id,
      name,
      description,
      features,
      sample_type,
      is_published,
      is_featured,
      created_at,
      updated_at,
      categories (id, name, slug, sort_order),
      product_images (id, product_id, storage_path, public_url, is_primary, display_order)
    `,
    )
    .eq('id', productId)
    .maybeSingle();

  if (error) {
    throw new Error('Error al obtener los datos del producto.');
  }

  return data ? normalizeProductRow(data as Record<string, unknown>) : null;
}

export async function createAdminProduct(values: ProductFormValues): Promise<Product> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      name: values.name.trim(),
      category_id: values.category_id,
      sample_type: values.sample_type,
      description: values.description.trim(),
      features: values.features.filter((f) => f.trim().length > 0),
      is_published: values.is_published,
      is_featured: values.is_featured,
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'No fue posible crear el producto.');
  }

  const createdId = String(data.id);
  let created: Product | null = null;
  try {
    created = await fetchAdminProductById(createdId);
  } catch (reloadErr) {
    const detail = reloadErr instanceof Error ? reloadErr.message : 'Error al recargar el producto.';
    throw new ProductCreatedReloadError(
      createdId,
      `El producto se creó correctamente, pero falló la lectura posterior (${detail}). Reintenta para continuar con este mismo producto sin duplicarlo.`,
    );
  }

  if (!created) {
    throw new ProductCreatedReloadError(
      createdId,
      'El producto se creó correctamente, pero no fue posible recargarlo. Reintenta para continuar con este mismo producto.',
    );
  }
  return created;
}

export async function updateAdminProduct(productId: string, values: ProductFormValues): Promise<Product> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  const { error } = await supabase
    .from('products')
    .update({
      name: values.name.trim(),
      category_id: values.category_id,
      sample_type: values.sample_type,
      description: values.description.trim(),
      features: values.features.filter((f) => f.trim().length > 0),
      is_published: values.is_published,
      is_featured: values.is_featured,
    })
    .eq('id', productId);

  if (error) {
    throw new Error(error.message || 'No fue posible actualizar el producto.');
  }

  const updated = await fetchAdminProductById(productId);
  if (!updated) {
    throw new Error('No fue posible recargar el producto actualizado.');
  }
  return updated;
}

export async function toggleProductPublication(productId: string, nextPublished: boolean): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  const { error } = await supabase
    .from('products')
    .update({ is_published: nextPublished })
    .eq('id', productId);

  if (error) {
    throw new Error('No se pudo actualizar el estado de publicación.');
  }
}

export async function deleteAdminProduct(product: Product): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  // Obtener las rutas actuales en BD antes de borrar el producto (cascade) para evitar referencias rotas si falla PostgreSQL
  const { data: currentRows, error: fetchRowsError } = await supabase
    .from('product_images')
    .select('storage_path')
    .eq('product_id', product.id);

  if (fetchRowsError) {
    throw new Error(`No fue posible consultar las fotografías del producto antes de eliminar: ${fetchRowsError.message}`);
  }

  const candidatePaths = [
    ...product.images.map((img) => img.storage_path),
    ...(currentRows ?? []).map((row) => String(row.storage_path ?? '')),
  ];

  const { data: deletedProduct, error } = await supabase
    .from('products')
    .delete()
    .eq('id', product.id)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`No fue posible eliminar el producto definitivamente: ${error.message}`);
  }

  if (!deletedProduct) {
    throw new Error('El producto no existe o ya fue eliminado.');
  }

  await cleanupUnreferencedStoragePaths(candidatePaths);
}

export async function uploadProductPhoto(
  productId: string,
  rawFile: File,
  options: { isPrimary: boolean; displayOrder: number },
): Promise<ProductImage> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  const optimizedFile = await optimizeImageForWeb(rawFile);
  const uploadMime = resolveAllowedImageMime(optimizedFile);
  if (!uploadMime) {
    throw new Error(`"${rawFile.name}" no tiene un formato permitido. Usa únicamente JPG, PNG o WebP.`);
  }
  const normalizedFile = ensureFileWithMime(optimizedFile, uploadMime);
  const ext = getExtensionForImageMime(uploadMime, normalizedFile.name);
  const uniqueName = `${crypto.randomUUID()}.${ext}`;
  const storagePath = `products/${productId}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, normalizedFile, {
      cacheControl: '31536000',
      contentType: uploadMime,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`No se pudo subir "${rawFile.name}": ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath);

  const { data: inserted, error: insertError } = await supabase
    .from('product_images')
    .insert({
      product_id: productId,
      storage_path: storagePath,
      public_url: urlData.publicUrl,
      // Insertar siempre como secundaria; si se solicita principal se promociona via RPC transaccional
      is_primary: false,
      display_order: options.displayOrder,
    })
    .select('id, product_id, storage_path, public_url, is_primary, display_order')
    .single();

  if (insertError || !inserted) {
    try {
      await removeStorageFiles([storagePath]);
    } catch (cleanupError) {
      const cleanupMsg =
        cleanupError instanceof Error ? cleanupError.message : 'No fue posible limpiar el archivo temporal.';
      throw new Error(
        `${insertError?.message || 'No se pudo registrar la fotografía en base de datos.'} (${cleanupMsg})`,
      );
    }
    throw new Error(insertError?.message || 'No se pudo registrar la fotografía en base de datos.');
  }

  if (options.isPrimary) {
    try {
      await setPrimaryProductPhoto(productId, String(inserted.id));
      return {
        ...(inserted as ProductImage),
        is_primary: true,
      };
    } catch (rpcError) {
      const originalMessage =
        rpcError instanceof Error ? rpcError.message : 'No se pudo establecer la fotografía como principal.';
      const rollbackIssues: string[] = [];

      const { error: rollbackDbError } = await supabase
        .from('product_images')
        .delete()
        .eq('id', inserted.id);

      if (rollbackDbError) {
        rollbackIssues.push(`reversión en BD: ${rollbackDbError.message}`);
        rollbackIssues.push('se conservó el archivo en Storage para evitar una referencia rota en BD');
      } else {
        try {
          await removeStorageFiles([storagePath]);
        } catch (cleanupError) {
          const cleanupMsg =
            cleanupError instanceof Error ? cleanupError.message : 'error al limpiar Storage';
          rollbackIssues.push(cleanupMsg);
        }
      }

      if (rollbackIssues.length > 0) {
        throw new Error(`${originalMessage} (Error adicional al revertir: ${rollbackIssues.join('; ')})`);
      }
      throw new Error(originalMessage);
    }
  }

  return inserted as ProductImage;
}

export async function setPrimaryProductPhoto(productId: string, imageId: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  const { error } = await supabase.rpc('set_primary_product_photo', {
    p_product_id: productId,
    p_image_id: imageId,
  });

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar la fotografía principal.');
  }
}

/**
 * Elimina primero el registro en PostgreSQL y luego el archivo en Storage si ningun otro registro lo referencia.
 * Al no existir transaccion atomica entre PostgreSQL y Storage desde el cliente, este orden evita referencias rotas
 * en el catalogo y reporta explicitamente cualquier archivo huerfano si falla la limpieza en Storage.
 */
export async function deleteProductPhoto(image: ProductImage): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }

  // Si se va a eliminar la foto principal y existen otras, promover un reemplazo mediante RPC antes de borrar
  if (image.is_primary) {
    const { data: replacements, error: replacementFetchError } = await supabase
      .from('product_images')
      .select('id')
      .eq('product_id', image.product_id)
      .neq('id', image.id)
      .order('display_order', { ascending: true })
      .limit(1);

    if (replacementFetchError) {
      throw new Error(
        `No fue posible verificar una fotografía de reemplazo antes de eliminar la principal: ${replacementFetchError.message}`,
      );
    }

    const replacement = replacements?.[0];
    if (replacement?.id) {
      try {
        await setPrimaryProductPhoto(image.product_id, String(replacement.id));
      } catch (rpcError) {
        const detail = rpcError instanceof Error ? rpcError.message : 'Error al actualizar la foto principal.';
        throw new Error(
          `No se eliminó la fotografía principal porque falló la selección de reemplazo: ${detail}`,
        );
      }
    }
  }

  const { data: deletedRow, error: dbError } = await supabase
    .from('product_images')
    .delete()
    .eq('id', image.id)
    .select('id, storage_path')
    .maybeSingle();

  if (dbError) {
    throw new Error(`No fue posible eliminar la fotografía en base de datos: ${dbError.message}`);
  }

  if (!deletedRow) {
    throw new Error('La fotografía no existe o ya fue eliminada.');
  }

  const pathToCleanup = String(deletedRow.storage_path || image.storage_path || '');
  await cleanupUnreferencedStoragePaths([pathToCleanup]);
}
