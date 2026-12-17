import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category, Product, ProductImage } from '../types/catalog';

const {
  fetchCategoriesMock,
  fetchAdminProductByIdMock,
  createAdminProductMock,
  updateAdminProductMock,
  uploadProductPhotoMock,
  deleteProductPhotoMock,
  setPrimaryProductPhotoMock,
  navigateMock,
} = vi.hoisted(() => ({
  fetchCategoriesMock: vi.fn(),
  fetchAdminProductByIdMock: vi.fn(),
  createAdminProductMock: vi.fn(),
  updateAdminProductMock: vi.fn(),
  uploadProductPhotoMock: vi.fn(),
  deleteProductPhotoMock: vi.fn(),
  setPrimaryProductPhotoMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../services/catalogService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/catalogService')>();
  return {
    ...actual,
    fetchCategories: fetchCategoriesMock,
    fetchAdminProductById: fetchAdminProductByIdMock,
    createAdminProduct: createAdminProductMock,
    updateAdminProduct: updateAdminProductMock,
    uploadProductPhoto: uploadProductPhotoMock,
    deleteProductPhoto: deleteProductPhotoMock,
    setPrimaryProductPhoto: setPrimaryProductPhotoMock,
  };
});

import { AdminProductFormPage } from '../pages/admin/AdminProductFormPage';
import { ProductCreatedReloadError } from '../services/catalogService';

const sampleCategories: Category[] = [
  { id: 'cat-1', name: 'Chaquetas de graduación', slug: 'chaquetas-de-graduacion', sort_order: 1 },
];

function makeImage(id: string, isPrimary: boolean, order: number): ProductImage {
  return {
    id,
    product_id: 'prod-1',
    storage_path: `products/prod-1/${id}.webp`,
    public_url: `https://cdn.example/products/prod-1/${id}.webp`,
    is_primary: isPrimary,
    display_order: order,
  };
}

function makeProduct(id: string, images: ProductImage[] = []): Product {
  return {
    id,
    category_id: 'cat-1',
    category: sampleCategories[0],
    name: 'Chaqueta Prom 2026',
    description: 'Chaqueta universitaria',
    features: ['Bordado'],
    sample_type: 'real_work',
    is_published: true,
    is_featured: false,
    images,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };
}

describe('AdminProductFormPage - Resiliencia en gestion de fotografias', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchCategoriesMock.mockResolvedValue(sampleCategories);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn((file: File) => `blob:${file.name}`),
      revokeObjectURL: vi.fn(),
    });
  });

  it('mantiene visibles las fotos exitosas en edicion cuando una subida posterior falla y respeta el maximo de 5', async () => {
    const existingProduct = makeProduct('prod-1', [makeImage('img-0', true, 0)]);
    fetchAdminProductByIdMock
      .mockResolvedValueOnce(existingProduct)
      .mockResolvedValueOnce(
        makeProduct('prod-1', [
          makeImage('img-0', true, 0),
          makeImage('img-1', false, 1),
          makeImage('img-2', false, 2),
        ]),
      );

    uploadProductPhotoMock
      .mockResolvedValueOnce(makeImage('img-1', false, 1))
      .mockResolvedValueOnce(makeImage('img-2', false, 2))
      .mockRejectedValueOnce(new Error('Fallo de red en foto 3'));

    render(
      <MemoryRouter initialEntries={['/admin/productos/prod-1/editar']}>
        <Routes>
          <Route path="/admin/productos/:id/editar" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Fotografías (1 / 5)')).toBeInTheDocument();
    });

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const files = [
      new File([new Uint8Array(100)], 'uno.webp', { type: 'image/webp' }),
      new File([new Uint8Array(100)], 'dos.webp', { type: 'image/webp' }),
      new File([new Uint8Array(100)], 'tres.webp', { type: 'image/webp' }),
    ];

    fireEvent.change(input, { target: { files } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Se guardaron 2 fotografía\(s\) correctamente; no es necesario volver a subirlas.*Fallo de red en foto 3/,
      );
    });

    expect(screen.getByText('Fotografías (3 / 5)')).toBeInTheDocument();

    // Intentar subir 3 fotos adicionales teniendo 3/5 debe ser bloqueado por el maximo de 5
    const extraFiles = [
      new File([new Uint8Array(100)], 'a.webp', { type: 'image/webp' }),
      new File([new Uint8Array(100)], 'b.webp', { type: 'image/webp' }),
      new File([new Uint8Array(100)], 'c.webp', { type: 'image/webp' }),
    ];
    fireEvent.change(input, { target: { files: extraFiles } });

    expect(screen.getByRole('alert')).toHaveTextContent(/Solo puedes agregar 2 fotografía\(s\) más/i);
  });

  it('delega la eliminacion al servicio, sincroniza ante error y conserva el mensaje original', async () => {
    const imgPrimary = makeImage('img-1', true, 0);
    const imgSecondary = makeImage('img-2', false, 1);
    const product = makeProduct('prod-1', [imgPrimary, imgSecondary]);
    const syncedAfterPartial = makeProduct('prod-1', [
      makeImage('img-1', false, 0),
      makeImage('img-2', true, 1),
    ]);

    fetchAdminProductByIdMock
      .mockResolvedValueOnce(product)
      .mockResolvedValueOnce(syncedAfterPartial);
    deleteProductPhotoMock.mockRejectedValueOnce(new Error('Error al eliminar fotografía'));

    render(
      <MemoryRouter initialEntries={['/admin/productos/prod-1/editar']}>
        <Routes>
          <Route path="/admin/productos/:id/editar" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Fotografías (2 / 5)')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: 'Eliminar fotografía' });
    fireEvent.click(deleteButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Error al eliminar fotografía');
    });

    expect(deleteProductPhotoMock).toHaveBeenCalledTimes(1);
    expect(deleteProductPhotoMock).toHaveBeenCalledWith(imgPrimary);
    expect(setPrimaryProductPhotoMock).not.toHaveBeenCalled();
    expect(fetchAdminProductByIdMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Fotografías (2 / 5)')).toBeInTheDocument();
  });

  it('conserva el mensaje de error original si falla tambien la sincronizacion con fetchAdminProductById', async () => {
    const imgPrimary = makeImage('img-1', true, 0);
    const product = makeProduct('prod-1', [imgPrimary]);

    fetchAdminProductByIdMock
      .mockResolvedValueOnce(product)
      .mockRejectedValueOnce(new Error('Error secundario de red'));
    deleteProductPhotoMock.mockRejectedValueOnce(new Error('Error original de eliminación'));

    render(
      <MemoryRouter initialEntries={['/admin/productos/prod-1/editar']}>
        <Routes>
          <Route path="/admin/productos/:id/editar" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Fotografías (1 / 5)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar fotografía' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Error original de eliminación');
    });
    expect(screen.getByRole('alert')).not.toHaveTextContent('Error secundario de red');
  });

  it('permite eliminar foto principal con reemplazo, foto principal sin reemplazo y foto secundaria delegando al servicio', async () => {
    const img1 = makeImage('img-1', true, 0);
    const img2 = makeImage('img-2', false, 1);
    const img3 = makeImage('img-3', false, 2);

    fetchAdminProductByIdMock.mockResolvedValueOnce(makeProduct('prod-1', [img1, img2, img3]));
    deleteProductPhotoMock.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/admin/productos/prod-1/editar']}>
        <Routes>
          <Route path="/admin/productos/:id/editar" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Fotografías (3 / 5)')).toBeInTheDocument();
    });

    // 1. Eliminar foto secundaria (img-3)
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar fotografía' })[2]);
    await waitFor(() => {
      expect(screen.getByText('Fotografías (2 / 5)')).toBeInTheDocument();
    });
    expect(deleteProductPhotoMock).toHaveBeenLastCalledWith(img3);
    expect(setPrimaryProductPhotoMock).not.toHaveBeenCalled();

    // 2. Eliminar foto principal (img-1) existiendo img-2
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar fotografía' })[0]);
    await waitFor(() => {
      expect(screen.getByText('Fotografías (1 / 5)')).toBeInTheDocument();
    });
    expect(deleteProductPhotoMock).toHaveBeenLastCalledWith(img1);
    expect(setPrimaryProductPhotoMock).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Principal' })).toBeDisabled();

    // 3. Eliminar la ultima foto restante (principal sin reemplazo)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar fotografía' }));
    await waitFor(() => {
      expect(screen.getByText('Fotografías (0 / 5)')).toBeInTheDocument();
    });
    expect(deleteProductPhotoMock).toHaveBeenLastCalledWith({ ...img2, is_primary: true });
    expect(setPrimaryProductPhotoMock).not.toHaveBeenCalled();
  });

  it('reutiliza el mismo producto y no duplica fotos ya subidas al reintentar tras creacion parcial', async () => {
    const createdEmpty = makeProduct('prod-new', []);
    const uploadedOne = makeImage('img-1', true, 0);
    const uploadedTwo = makeImage('img-2', false, 1);

    createAdminProductMock.mockResolvedValueOnce(createdEmpty);
    updateAdminProductMock.mockResolvedValueOnce(makeProduct('prod-new', [uploadedOne]));
    uploadProductPhotoMock
      .mockResolvedValueOnce(uploadedOne)
      .mockRejectedValueOnce(new Error('Timeout foto 2'))
      .mockResolvedValueOnce(uploadedTwo);

    render(
      <MemoryRouter initialEntries={['/admin/productos/nuevo']}>
        <Routes>
          <Route path="/admin/productos/nuevo" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Nombre del producto/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Nombre del producto/i), {
      target: { value: 'Chaqueta Prom Parcial' },
    });

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const files = [
      new File([new Uint8Array(100)], 'primera.webp', { type: 'image/webp' }),
      new File([new Uint8Array(100)], 'segunda.webp', { type: 'image/webp' }),
    ];
    fireEvent.change(input, { target: { files } });

    expect(screen.getByText('Fotografías (2 / 5)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Crear producto/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /El producto quedó guardado, pero falló la subida de una fotografía: Timeout foto 2/,
      );
    });

    // No navega hasta completar todas las fotos; la primera ya se movio de pendientes a guardadas y libero su blob URL
    expect(navigateMock).not.toHaveBeenCalled();
    expect(createAdminProductMock).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:primera.webp');
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:segunda.webp');
    expect(screen.getByText('Fotografías (2 / 5)')).toBeInTheDocument();

    // Reintentar: debe actualizar el mismo producto y subir unicamente la segunda fotografia pendiente
    fireEvent.click(screen.getByRole('button', { name: /Reintentar guardado/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/admin', { replace: true });
    });

    expect(createAdminProductMock).toHaveBeenCalledTimes(1);
    expect(updateAdminProductMock).toHaveBeenCalledTimes(1);
    expect(updateAdminProductMock).toHaveBeenCalledWith('prod-new', expect.objectContaining({ name: 'Chaqueta Prom Parcial' }));
    expect(uploadProductPhotoMock).toHaveBeenCalledTimes(3);
    expect(uploadProductPhotoMock.mock.calls[2][1].name).toBe('segunda.webp');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:segunda.webp');
  });

  it('conserva el ID si createAdminProduct falla al recargar y reintenta sobre ese mismo producto', async () => {
    createAdminProductMock.mockRejectedValueOnce(
      new ProductCreatedReloadError('prod-reload-1', 'Fallo lectura posterior'),
    );
    updateAdminProductMock.mockResolvedValueOnce(makeProduct('prod-reload-1', []));

    render(
      <MemoryRouter initialEntries={['/admin/productos/nuevo']}>
        <Routes>
          <Route path="/admin/productos/nuevo" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Nombre del producto/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Nombre del producto/i), {
      target: { value: 'Chaqueta Reload' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Crear producto/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Fallo lectura posterior');
    });
    expect(navigateMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Reintentar guardado/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/admin', { replace: true });
    });

    expect(createAdminProductMock).toHaveBeenCalledTimes(1);
    expect(updateAdminProductMock).toHaveBeenCalledWith(
      'prod-reload-1',
      expect.objectContaining({ name: 'Chaqueta Reload' }),
    );
  });

  it('copia los archivos antes de limpiar el input (FileList vivo estilo Chromium) y permite volver a seleccionar el mismo archivo', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/productos/nuevo']}>
        <Routes>
          <Route path="/admin/productos/nuevo" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Fotografías (0 / 5)')).toBeInTheDocument();
    });

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const repeatedFile = new File([new Uint8Array(120)], 'chaqueta-unica.webp', { type: 'image/webp' });

    // Simular exactamente el FileList vivo de Chrome/Edge: al asignar input.value = '' la coleccion se vacia en el acto
    let currentFiles: File[] = [];
    const liveFileList: Record<string | number, unknown> = {
      get length() {
        return currentFiles.length;
      },
      item(index: number) {
        return currentFiles[index] ?? null;
      },
      [Symbol.iterator]: function* () {
        for (let i = 0; i < currentFiles.length; i += 1) {
          yield currentFiles[i];
        }
      },
    };
    Object.defineProperty(liveFileList, 0, {
      configurable: true,
      enumerable: true,
      get: () => currentFiles[0],
    });

    let backingValue = '';
    Object.defineProperty(input, 'files', {
      configurable: true,
      get: () => liveFileList as unknown as FileList,
    });
    Object.defineProperty(input, 'value', {
      configurable: true,
      get: () => backingValue,
      set: (next: string) => {
        backingValue = next;
        if (next === '') {
          currentFiles = [];
        }
      },
    });

    currentFiles = [repeatedFile];
    backingValue = 'C:\\fakepath\\chaqueta-unica.webp';
    fireEvent.change(input);

    expect(screen.getByText('Fotografías (1 / 5)')).toBeInTheDocument();
    expect(backingValue).toBe('');

    // Volver a seleccionar el mismo archivo tras la primera seleccion
    currentFiles = [repeatedFile];
    backingValue = 'C:\\fakepath\\chaqueta-unica.webp';
    fireEvent.change(input);

    expect(screen.getByText('Fotografías (2 / 5)')).toBeInTheDocument();
    expect(screen.getAllByAltText('Vista previa')).toHaveLength(2);
    expect(backingValue).toBe('');
  });

  it('normaliza archivo JPG/PNG/WebP con MIME vacio hacia pendingPhotos y rechaza application/octet-stream', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/productos/nuevo']}>
        <Routes>
          <Route path="/admin/productos/nuevo" element={<AdminProductFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Fotografías (0 / 5)')).toBeInTheDocument();
    });

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    const emptyMimeJpg = new File([new Uint8Array(100)], 'foto-sin-mime.jpg', { type: '' });
    fireEvent.change(input, { target: { files: [emptyMimeJpg] } });

    expect(screen.getByText('Fotografías (1 / 5)')).toBeInTheDocument();
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    const queuedFile = (URL.createObjectURL as ReturnType<typeof vi.fn>).mock.calls[0][0] as File;
    expect(queuedFile.type).toBe('image/jpeg');

    const octetStreamFile = new File([new Uint8Array(100)], 'disfrazado.jpg', {
      type: 'application/octet-stream',
    });
    fireEvent.change(input, { target: { files: [octetStreamFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(
      '"disfrazado.jpg" no tiene un formato permitido. Usa únicamente JPG, PNG o WebP.',
    );
    expect(screen.getByText('Fotografías (1 / 5)')).toBeInTheDocument();
  });
});
