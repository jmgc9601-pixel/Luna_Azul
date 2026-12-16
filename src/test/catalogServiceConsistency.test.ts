import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductFormValues, ProductImage } from '../types/catalog';

const { rpcMock, fromMock, storageUploadMock, storageRemoveMock, storageGetPublicUrlMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
  storageUploadMock: vi.fn(),
  storageRemoveMock: vi.fn(),
  storageGetPublicUrlMock: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    rpc: rpcMock,
    from: fromMock,
    storage: {
      from: () => ({
        upload: storageUploadMock,
        remove: storageRemoveMock,
        getPublicUrl: storageGetPublicUrlMock,
      }),
    },
  },
}));

vi.mock('../lib/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/imageOptimizer')>();
  return {
    ...actual,
    optimizeImageForWeb: vi.fn(async (file: File) => file),
  };
});

import {
  createAdminProduct,
  deleteProductPhoto,
  ProductCreatedReloadError,
  setPrimaryProductPhoto,
  uploadProductPhoto,
} from '../services/catalogService';

const sampleImage: ProductImage = {
  id: 'img-1',
  product_id: 'prod-1',
  storage_path: 'products/prod-1/foto.webp',
  public_url: 'https://example.supabase.co/storage/v1/object/public/product-images/products/prod-1/foto.webp',
  is_primary: false,
  display_order: 0,
};

const sampleValues: ProductFormValues = {
  name: 'Chaqueta Prom Test',
  category_id: 'cat-1',
  sample_type: 'real_work',
  description: 'Descripción',
  features: ['Bordado'],
  is_published: true,
  is_featured: false,
};

describe('catalogService - Consistencia atomica y eliminacion segura', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('setPrimaryProductPhoto invoca la RPC transaccional y propaga errores', async () => {
    rpcMock.mockResolvedValueOnce({ error: null });
    await expect(setPrimaryProductPhoto('prod-1', 'img-1')).resolves.toBeUndefined();
    expect(rpcMock).toHaveBeenCalledWith('set_primary_product_photo', {
      p_product_id: 'prod-1',
      p_image_id: 'img-1',
    });

    rpcMock.mockResolvedValueOnce({ error: { message: 'No autorizado' } });
    await expect(setPrimaryProductPhoto('prod-1', 'img-1')).rejects.toThrow('No autorizado');
  });

  it('deleteProductPhoto no elimina en Storage si falla la eliminacion en PostgreSQL', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValueOnce({
      data: null,
      error: { message: 'violacion de permiso' },
    });
    const selectDeleteMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const eqDeleteMock = vi.fn().mockReturnValue({ select: selectDeleteMock });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    fromMock.mockReturnValueOnce({ delete: deleteMock });

    await expect(deleteProductPhoto(sampleImage)).rejects.toThrow(
      'No fue posible eliminar la fotografía en base de datos: violacion de permiso',
    );
    expect(storageRemoveMock).not.toHaveBeenCalled();
  });

  it('deleteProductPhoto conserva el archivo en Storage si otro registro lo sigue referenciando', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValueOnce({
      data: { id: 'img-1', storage_path: sampleImage.storage_path },
      error: null,
    });
    const selectDeleteMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const eqDeleteMock = vi.fn().mockReturnValue({ select: selectDeleteMock });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    const inRefMock = vi.fn().mockResolvedValueOnce({
      data: [{ storage_path: sampleImage.storage_path }],
      error: null,
    });
    const selectRefMock = vi.fn().mockReturnValue({ in: inRefMock });

    fromMock
      .mockReturnValueOnce({ delete: deleteMock })
      .mockReturnValueOnce({ select: selectRefMock });

    await expect(deleteProductPhoto(sampleImage)).resolves.toBeUndefined();
    expect(storageRemoveMock).not.toHaveBeenCalled();
  });

  it('deleteProductPhoto informa archivo huerfano si falla Storage despues de borrar en PostgreSQL', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValueOnce({
      data: { id: 'img-1', storage_path: sampleImage.storage_path },
      error: null,
    });
    const selectDeleteMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const eqDeleteMock = vi.fn().mockReturnValue({ select: selectDeleteMock });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    const inRefMock = vi.fn().mockResolvedValueOnce({ data: [], error: null });
    const selectRefMock = vi.fn().mockReturnValue({ in: inRefMock });

    fromMock
      .mockReturnValueOnce({ delete: deleteMock })
      .mockReturnValueOnce({ select: selectRefMock });

    storageRemoveMock.mockResolvedValueOnce({ error: { message: 'Storage timeout' } });

    await expect(deleteProductPhoto(sampleImage)).rejects.toThrow(
      /quedaron archivos huérfanos en Storage.*products\/prod-1\/foto\.webp.*Storage timeout/i,
    );
  });

  it('uploadProductPhoto inserta primero como secundaria y promueve a principal mediante la RPC', async () => {
    const file = new File([new Uint8Array(200)], 'foto.webp', { type: 'image/webp' });
    storageUploadMock.mockResolvedValueOnce({ error: null });
    storageGetPublicUrlMock.mockReturnValueOnce({
      data: { publicUrl: 'https://cdn.example/products/prod-1/test.webp' },
    });

    const insertedRow = {
      id: 'img-new',
      product_id: 'prod-1',
      storage_path: 'products/prod-1/test.webp',
      public_url: 'https://cdn.example/products/prod-1/test.webp',
      is_primary: false,
      display_order: 0,
    };

    const singleInsertMock = vi.fn().mockResolvedValueOnce({ data: insertedRow, error: null });
    const selectInsertMock = vi.fn().mockReturnValue({ single: singleInsertMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectInsertMock });

    fromMock.mockReturnValueOnce({ insert: insertMock });
    rpcMock.mockResolvedValueOnce({ error: null });

    const result = await uploadProductPhoto('prod-1', file, { isPrimary: true, displayOrder: 0 });

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        product_id: 'prod-1',
        is_primary: false,
        display_order: 0,
      }),
    );
    expect(rpcMock).toHaveBeenCalledWith('set_primary_product_photo', {
      p_product_id: 'prod-1',
      p_image_id: 'img-new',
    });
    expect(result.is_primary).toBe(true);
  });

  it('uploadProductPhoto revierte insercion y archivo en Storage si falla la RPC de foto principal', async () => {
    const file = new File([new Uint8Array(200)], 'foto.webp', { type: 'image/webp' });
    storageUploadMock.mockResolvedValueOnce({ error: null });
    storageGetPublicUrlMock.mockReturnValueOnce({
      data: { publicUrl: 'https://cdn.example/products/prod-1/test.webp' },
    });

    const insertedRow = {
      id: 'img-rollback',
      product_id: 'prod-1',
      storage_path: 'products/prod-1/test.webp',
      public_url: 'https://cdn.example/products/prod-1/test.webp',
      is_primary: false,
      display_order: 0,
    };

    const singleInsertMock = vi.fn().mockResolvedValueOnce({ data: insertedRow, error: null });
    const selectInsertMock = vi.fn().mockReturnValue({ single: singleInsertMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectInsertMock });

    const eqDeleteMock = vi.fn().mockResolvedValueOnce({ error: null });
    const deleteRollbackMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    fromMock
      .mockReturnValueOnce({ insert: insertMock })
      .mockReturnValueOnce({ delete: deleteRollbackMock });

    rpcMock.mockResolvedValueOnce({ error: { message: 'RPC no autorizada' } });
    storageRemoveMock.mockResolvedValueOnce({ error: null });

    await expect(
      uploadProductPhoto('prod-1', file, { isPrimary: true, displayOrder: 0 }),
    ).rejects.toThrow('RPC no autorizada');

    expect(deleteRollbackMock).toHaveBeenCalled();
    expect(eqDeleteMock).toHaveBeenCalledWith('id', 'img-rollback');
    expect(storageRemoveMock).toHaveBeenCalledWith([expect.stringMatching(/^products\/prod-1\/.*\.webp$/)]);
  });

  it('deleteProductPhoto selecciona reemplazo por RPC antes de borrar y no elimina la foto principal si la RPC falla', async () => {
    const primaryImage: ProductImage = {
      ...sampleImage,
      id: 'img-primary',
      is_primary: true,
    };

    const limitMock = vi.fn().mockResolvedValueOnce({
      data: [{ id: 'img-secondary' }],
      error: null,
    });
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock });
    const neqMock = vi.fn().mockReturnValue({ order: orderMock });
    const eqSelectMock = vi.fn().mockReturnValue({ neq: neqMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqSelectMock });

    fromMock.mockReturnValueOnce({ select: selectMock });

    rpcMock.mockResolvedValueOnce({ error: { message: 'Error al promover reemplazo' } });

    await expect(deleteProductPhoto(primaryImage)).rejects.toThrow(
      /No se eliminó la fotografía principal porque falló la selección de reemplazo: Error al promover reemplazo/,
    );

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock).toHaveBeenCalledWith('set_primary_product_photo', {
      p_product_id: 'prod-1',
      p_image_id: 'img-secondary',
    });
    expect(fromMock).toHaveBeenCalledTimes(1);
    expect(storageRemoveMock).not.toHaveBeenCalled();
  });

  it('deleteProductPhoto ejecuta la RPC una sola vez al eliminar foto principal con reemplazo', async () => {
    const primaryImage: ProductImage = {
      ...sampleImage,
      id: 'img-primary',
      is_primary: true,
    };

    const limitMock = vi.fn().mockResolvedValueOnce({
      data: [{ id: 'img-secondary' }],
      error: null,
    });
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock });
    const neqMock = vi.fn().mockReturnValue({ order: orderMock });
    const eqSelectMock = vi.fn().mockReturnValue({ neq: neqMock });
    const selectReplacementMock = vi.fn().mockReturnValue({ eq: eqSelectMock });

    const maybeSingleDeleteMock = vi.fn().mockResolvedValueOnce({
      data: { id: 'img-primary', storage_path: primaryImage.storage_path },
      error: null,
    });
    const selectDeleteMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleDeleteMock });
    const eqDeleteMock = vi.fn().mockReturnValue({ select: selectDeleteMock });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    const inRefMock = vi.fn().mockResolvedValueOnce({ data: [], error: null });
    const selectRefMock = vi.fn().mockReturnValue({ in: inRefMock });

    fromMock
      .mockReturnValueOnce({ select: selectReplacementMock })
      .mockReturnValueOnce({ delete: deleteMock })
      .mockReturnValueOnce({ select: selectRefMock });

    rpcMock.mockResolvedValueOnce({ error: null });
    storageRemoveMock.mockResolvedValueOnce({ error: null });

    await expect(deleteProductPhoto(primaryImage)).resolves.toBeUndefined();

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock).toHaveBeenCalledWith('set_primary_product_photo', {
      p_product_id: 'prod-1',
      p_image_id: 'img-secondary',
    });
    expect(storageRemoveMock).toHaveBeenCalledWith([primaryImage.storage_path]);
  });

  it('deleteProductPhoto elimina foto principal sin reemplazo sin invocar la RPC', async () => {
    const onlyPrimaryImage: ProductImage = {
      ...sampleImage,
      id: 'img-only',
      is_primary: true,
    };

    const limitMock = vi.fn().mockResolvedValueOnce({
      data: [],
      error: null,
    });
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock });
    const neqMock = vi.fn().mockReturnValue({ order: orderMock });
    const eqSelectMock = vi.fn().mockReturnValue({ neq: neqMock });
    const selectReplacementMock = vi.fn().mockReturnValue({ eq: eqSelectMock });

    const maybeSingleDeleteMock = vi.fn().mockResolvedValueOnce({
      data: { id: 'img-only', storage_path: onlyPrimaryImage.storage_path },
      error: null,
    });
    const selectDeleteMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleDeleteMock });
    const eqDeleteMock = vi.fn().mockReturnValue({ select: selectDeleteMock });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    const inRefMock = vi.fn().mockResolvedValueOnce({ data: [], error: null });
    const selectRefMock = vi.fn().mockReturnValue({ in: inRefMock });

    fromMock
      .mockReturnValueOnce({ select: selectReplacementMock })
      .mockReturnValueOnce({ delete: deleteMock })
      .mockReturnValueOnce({ select: selectRefMock });

    storageRemoveMock.mockResolvedValueOnce({ error: null });

    await expect(deleteProductPhoto(onlyPrimaryImage)).resolves.toBeUndefined();

    expect(rpcMock).not.toHaveBeenCalled();
    expect(storageRemoveMock).toHaveBeenCalledWith([onlyPrimaryImage.storage_path]);
  });

  it('deleteProductPhoto elimina foto secundaria sin invocar la RPC de reemplazo', async () => {
    const maybeSingleDeleteMock = vi.fn().mockResolvedValueOnce({
      data: { id: 'img-1', storage_path: sampleImage.storage_path },
      error: null,
    });
    const selectDeleteMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleDeleteMock });
    const eqDeleteMock = vi.fn().mockReturnValue({ select: selectDeleteMock });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqDeleteMock });

    const inRefMock = vi.fn().mockResolvedValueOnce({ data: [], error: null });
    const selectRefMock = vi.fn().mockReturnValue({ in: inRefMock });

    fromMock
      .mockReturnValueOnce({ delete: deleteMock })
      .mockReturnValueOnce({ select: selectRefMock });

    storageRemoveMock.mockResolvedValueOnce({ error: null });

    await expect(deleteProductPhoto(sampleImage)).resolves.toBeUndefined();

    expect(rpcMock).not.toHaveBeenCalled();
    expect(storageRemoveMock).toHaveBeenCalledWith([sampleImage.storage_path]);
  });

  it('createAdminProduct conserva el ID en ProductCreatedReloadError si falla la lectura posterior', async () => {
    const singleInsertMock = vi.fn().mockResolvedValueOnce({
      data: { id: 'prod-created-99' },
      error: null,
    });
    const selectInsertMock = vi.fn().mockReturnValue({ single: singleInsertMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectInsertMock });

    const maybeSingleFetchMock = vi.fn().mockResolvedValueOnce({
      data: null,
      error: { message: 'Timeout al consultar' },
    });
    const eqFetchMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleFetchMock });
    const selectFetchMock = vi.fn().mockReturnValue({ eq: eqFetchMock });

    fromMock
      .mockReturnValueOnce({ insert: insertMock })
      .mockReturnValueOnce({ select: selectFetchMock });

    let caughtError: unknown;
    try {
      await createAdminProduct(sampleValues);
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(ProductCreatedReloadError);
    expect((caughtError as ProductCreatedReloadError).productId).toBe('prod-created-99');
  });
});
