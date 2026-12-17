import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { SmartImage } from '../../components/SmartImage';
import { SITE_CONFIG } from '../../config/siteConfig';
import {
  ensureFileWithMime,
  resolveAllowedImageMime,
  validateImageFile,
  validateRemainingPhotoSlots,
} from '../../lib/imageOptimizer';
import {
  createAdminProduct,
  deleteProductPhoto,
  fetchAdminProductById,
  fetchCategories,
  ProductCreatedReloadError,
  setPrimaryProductPhoto,
  updateAdminProduct,
  uploadProductPhoto,
} from '../../services/catalogService';
import type { Category, ProductImage, SampleType } from '../../types/catalog';

interface PendingLocalPhoto {
  localId: string;
  file: File;
  previewUrl: string;
  isPrimary: boolean;
}

interface AdminProductFormPageProps {
  onCatalogMutated?: () => void;
}

export function AdminProductFormPage({ onCatalogMutated }: AdminProductFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Campos del formulario (sin precios)
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sampleType, setSampleType] = useState<SampleType>('real_work');
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [pendingPhotos, setPendingPhotos] = useState<PendingLocalPhoto[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const pendingPhotosRef = useRef<PendingLocalPhoto[]>([]);

  const activeProductId = id ?? createdProductId;

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      setLoading(true);
      setErrorMsg(null);
      setCreatedProductId(null);
      try {
        const cats = await fetchCategories();
        if (!active) return;
        setCategories(cats);

        if (id) {
          const product = await fetchAdminProductById(id);
          if (!active) return;
          if (!product) {
            setErrorMsg('No se encontró el producto solicitado.');
            setLoading(false);
            return;
          }
          setName(product.name);
          setCategoryId(product.category_id);
          setSampleType(product.sample_type);
          setDescription(product.description);
          setFeaturesText(product.features.join('\n'));
          setIsPublished(product.is_published);
          setIsFeatured(product.is_featured);
          setExistingImages(product.images);
        } else if (cats[0]) {
          setCategoryId(cats[0].id);
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Error al cargar el formulario.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitial();

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    pendingPhotosRef.current = pendingPhotos;
  }, [pendingPhotos]);

  // Liberar URLs de vista previa pendientes unicamente al desmontar el formulario
  useEffect(() => {
    return () => {
      pendingPhotosRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const totalPhotosCount = existingImages.length + pendingPhotos.length;

  const handleFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    // Copiar los archivos antes de limpiar el input; en Chromium FileList es una coleccion viva
    // que queda vacia en el acto cuando se asigna event.target.value = ''.
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (files.length === 0) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const slotCheck = validateRemainingPhotoSlots(totalPhotosCount, files.length);
    if (!slotCheck.valid) {
      setErrorMsg(slotCheck.error ?? 'Límite de fotografías alcanzado.');
      return;
    }

    const normalizedFiles: File[] = [];
    for (const file of files) {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        setErrorMsg(validation.error ?? 'Archivo de imagen inválido.');
        return;
      }
      const resolvedMime = resolveAllowedImageMime(file);
      if (!resolvedMime) {
        setErrorMsg('Archivo de imagen inválido.');
        return;
      }
      normalizedFiles.push(ensureFileWithMime(file, resolvedMime));
    }

    if (isEditing && id) {
      setPhotoBusy(true);
      let uploadedCount = 0;
      try {
        let nextDisplayOrder = existingImages.reduce(
          (max, img) => Math.max(max, img.display_order + 1),
          0,
        );
        let hasPrimaryAlready = existingImages.some((img) => img.is_primary);

        for (let i = 0; i < normalizedFiles.length; i += 1) {
          setProgressLabel(`Optimizando y subiendo fotografía ${i + 1} de ${normalizedFiles.length}...`);
          const img = await uploadProductPhoto(id, normalizedFiles[i], {
            isPrimary: !hasPrimaryAlready && i === 0,
            displayOrder: nextDisplayOrder,
          });
          nextDisplayOrder += 1;
          uploadedCount += 1;
          if (img.is_primary) {
            hasPrimaryAlready = true;
          }

          setExistingImages((prev) => {
            const base = img.is_primary ? prev.map((item) => ({ ...item, is_primary: false })) : prev;
            if (base.some((existing) => existing.id === img.id)) {
              return base;
            }
            return [...base, img];
          });
          onCatalogMutated?.();
        }
        setSuccessMsg(`${uploadedCount} fotografía(s) optimizadas y guardadas correctamente.`);
      } catch (err) {
        try {
          const syncedProduct = await fetchAdminProductById(id);
          if (syncedProduct) {
            setExistingImages(syncedProduct.images);
            onCatalogMutated?.();
          }
        } catch {
          // Conservar el estado incremental ya actualizado en pantalla
        }
        const detail = err instanceof Error ? err.message : 'Error al subir las fotografías.';
        setErrorMsg(
          uploadedCount > 0
            ? `Se guardaron ${uploadedCount} fotografía(s) correctamente; no es necesario volver a subirlas. ${detail}`
            : detail,
        );
      } finally {
        setPhotoBusy(false);
        setProgressLabel(null);
      }
    } else {
      const hasPrimaryPendingOrExisting =
        existingImages.some((img) => img.is_primary) || pendingPhotos.some((item) => item.isPrimary);
      const additions: PendingLocalPhoto[] = normalizedFiles.map((file, index) => ({
        localId: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        isPrimary: !hasPrimaryPendingOrExisting && index === 0,
      }));
      setPendingPhotos((prev) => [...prev, ...additions]);
    }
  };

  const handleRemovePending = (localId: string) => {
    setPendingPhotos((prev) => {
      const target = prev.find((p) => p.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((p) => p.localId !== localId);
      const hasExistingPrimary = existingImages.some((img) => img.is_primary);
      if (next.length > 0 && !hasExistingPrimary && !next.some((p) => p.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleMarkPendingPrimary = (localId: string) => {
    setPendingPhotos((prev) => prev.map((p) => ({ ...p, isPrimary: p.localId === localId })));
  };

  const handleDeleteExistingPhoto = async (image: ProductImage) => {
    const targetProductId = activeProductId ?? image.product_id;
    setPhotoBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await deleteProductPhoto(image);

      setExistingImages((prev) => {
        const remaining = prev.filter((img) => img.id !== image.id);
        if (image.is_primary && remaining.length > 0 && !remaining.some((img) => img.is_primary)) {
          const nextPrimary = [...remaining].sort((a, b) => a.display_order - b.display_order)[0];
          return remaining.map((img) => ({
            ...img,
            is_primary: img.id === nextPrimary.id,
          }));
        }
        return remaining;
      });
      setSuccessMsg('Fotografía eliminada.');
      onCatalogMutated?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible eliminar la fotografía.');
      if (targetProductId) {
        try {
          const syncedProduct = await fetchAdminProductById(targetProductId);
          if (syncedProduct) {
            setExistingImages(syncedProduct.images);
            onCatalogMutated?.();
          }
        } catch {
          // Conservar el mensaje de error original
        }
      }
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSetExistingPrimary = async (imageId: string) => {
    if (!activeProductId) return;
    setPhotoBusy(true);
    setErrorMsg(null);
    try {
      await setPrimaryProductPhoto(activeProductId, imageId);
      setExistingImages((prev) => prev.map((img) => ({ ...img, is_primary: img.id === imageId })));
      setPendingPhotos((prev) => prev.map((item) => ({ ...item, isPrimary: false })));
      onCatalogMutated?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cambiar la foto principal.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg('Ingresa un nombre válido para el producto.');
      return;
    }

    if (!categoryId) {
      setErrorMsg('Selecciona una categoría.');
      return;
    }

    const features = featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      name,
      category_id: categoryId,
      sample_type: sampleType,
      description,
      features,
      is_published: isPublished,
      is_featured: isFeatured,
    };

    setSaving(true);
    let targetProductId = activeProductId;
    let failedDuringPhotoUpload = false;
    try {
      let currentSyncedImages = existingImages;

      if (targetProductId) {
        setProgressLabel(isEditing ? 'Guardando cambios del producto...' : 'Actualizando producto existente...');
        const updatedProduct = await updateAdminProduct(targetProductId, payload);
        currentSyncedImages = updatedProduct.images;
        setExistingImages(currentSyncedImages);
        onCatalogMutated?.();
      } else {
        setProgressLabel('Creando producto...');
        try {
          const created = await createAdminProduct(payload);
          targetProductId = created.id;
          currentSyncedImages = created.images;
          setCreatedProductId(created.id);
          setExistingImages(currentSyncedImages);
          onCatalogMutated?.();
        } catch (createErr) {
          if (createErr instanceof ProductCreatedReloadError) {
            setCreatedProductId(createErr.productId);
            onCatalogMutated?.();
          }
          throw createErr;
        }
      }

      if (isEditing && pendingPhotos.length === 0) {
        setSuccessMsg('Producto actualizado correctamente.');
        return;
      }

      const queue = [...pendingPhotos];
      let nextDisplayOrder = currentSyncedImages.reduce(
        (max, img) => Math.max(max, img.display_order + 1),
        0,
      );

      failedDuringPhotoUpload = true;
      for (let i = 0; i < queue.length; i += 1) {
        const pendingItem = queue[i];
        setProgressLabel(`Optimizando y subiendo fotografía ${i + 1} de ${queue.length}...`);

        const hasPrimaryAlready = currentSyncedImages.some((img) => img.is_primary);
        const shouldBePrimary = pendingItem.isPrimary || (!hasPrimaryAlready && i === 0);

        const uploadedImg = await uploadProductPhoto(targetProductId, pendingItem.file, {
          isPrimary: shouldBePrimary,
          displayOrder: nextDisplayOrder,
        });

        nextDisplayOrder += 1;
        URL.revokeObjectURL(pendingItem.previewUrl);

        currentSyncedImages = uploadedImg.is_primary
          ? [...currentSyncedImages.map((item) => ({ ...item, is_primary: false })), uploadedImg]
          : [...currentSyncedImages, uploadedImg];

        setPendingPhotos((prev) => prev.filter((item) => item.localId !== pendingItem.localId));
        setExistingImages(currentSyncedImages);
        onCatalogMutated?.();
      }
      failedDuringPhotoUpload = false;

      navigate('/admin', { replace: true });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Error al guardar el producto.';
      if (!isEditing && targetProductId && failedDuringPhotoUpload) {
        setErrorMsg(
          `El producto quedó guardado, pero falló la subida de una fotografía: ${detail}. Puedes reintentar sin duplicar el producto.`,
        );
      } else {
        setErrorMsg(detail);
      }
    } finally {
      setSaving(false);
      setProgressLabel(null);
    }
  };

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div
          className="container"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandLogo variant="light" placement="admin" />
            <strong>{isEditing ? 'Editar producto' : 'Nuevo producto'}</strong>
          </div>
          <Link to="/admin" className="btn btn-outline-light btn-sm">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Volver</span>
          </Link>
        </div>
      </header>

      <main className="section" style={{ paddingBlock: 28 }}>
        <div className="container">
          {loading ? (
            <div className="state-panel">
              <Loader2 size={28} className="spin" color="#1D5BB8" aria-hidden="true" />
              <span>Cargando datos del producto...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="admin-form-grid">
                {/* Columna 1: Datos generales */}
                <div className="contact-card form-stack">
                  <h1 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--color-navy)' }}>
                    Información del producto
                  </h1>

                  <div className="field-group">
                    <label className="field-label" htmlFor="prod-name">
                      Nombre del producto *
                    </label>
                    <input
                      id="prod-name"
                      type="text"
                      required
                      className="field-input"
                      placeholder="Ej. Chaqueta Prom 2026 Azul Marino"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="prod-category">
                      Categoría *
                    </label>
                    <select
                      id="prod-category"
                      className="field-select"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <span className="field-label">Tipo de muestra *</span>
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="sample_type"
                          checked={sampleType === 'real_work'}
                          onChange={() => setSampleType('real_work')}
                        />
                        <span>Trabajo realizado</span>
                      </label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="sample_type"
                          checked={sampleType === 'inspiration_model'}
                          onChange={() => setSampleType('inspiration_model')}
                        />
                        <span>Modelo de inspiración</span>
                      </label>
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="prod-description">
                      Descripción
                    </label>
                    <textarea
                      id="prod-description"
                      className="field-textarea"
                      placeholder="Describe telas, diseño, uso recomendado y personalización..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="prod-features">
                      Características (una por línea)
                    </label>
                    <textarea
                      id="prod-features"
                      className="field-textarea"
                      placeholder={'Ej.\nBordado institucional incluido\nTela antifluidos\nTallas personalizadas'}
                      value={featuresText}
                      onChange={(e) => setFeaturesText(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                      />
                      <span style={{ fontWeight: 600, color: 'var(--color-navy)' }}>
                        Publicado en el portafolio público
                      </span>
                    </label>

                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={isFeatured}
                        onChange={(e) => setIsFeatured(e.target.checked)}
                      />
                      <span>Destacar en la página principal</span>
                    </label>
                  </div>
                </div>

                {/* Columna 2: Gestion de fotografias */}
                <div className="contact-card form-stack">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--color-navy)' }}>
                      Fotografías ({totalPhotosCount} / {SITE_CONFIG.maxPhotosPerProduct})
                    </h2>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
                    Formatos permitidos: <strong>JPG, PNG o WebP</strong> (máximo <strong>5 MB</strong> por foto). Cada
                    imagen se optimiza automáticamente para carga rápida en celulares.
                  </p>

                  <label
                    className={`btn btn-secondary btn-full ${
                      totalPhotosCount >= SITE_CONFIG.maxPhotosPerProduct || photoBusy ? 'disabled' : ''
                    }`}
                    style={{
                      opacity: totalPhotosCount >= SITE_CONFIG.maxPhotosPerProduct || photoBusy ? 0.55 : 1,
                      pointerEvents:
                        totalPhotosCount >= SITE_CONFIG.maxPhotosPerProduct || photoBusy ? 'none' : 'auto',
                    }}
                  >
                    <Upload size={18} aria-hidden="true" />
                    <span>
                      {totalPhotosCount >= SITE_CONFIG.maxPhotosPerProduct
                        ? 'Máximo de 5 fotografías alcanzado'
                        : 'Seleccionar fotografías'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      multiple
                      className="sr-only"
                      disabled={totalPhotosCount >= SITE_CONFIG.maxPhotosPerProduct || photoBusy}
                      onChange={(e) => void handleFileSelection(e)}
                    />
                  </label>

                  {progressLabel && (
                    <div className="alert alert-info" role="status">
                      <Loader2 size={18} className="spin" style={{ flexShrink: 0 }} aria-hidden="true" />
                      <span>{progressLabel}</span>
                    </div>
                  )}

                  {/* Fotos existentes en edicion */}
                  {existingImages.length > 0 && (
                    <div className="photo-manager-grid">
                      {existingImages.map((img) => (
                        <div key={img.id} className="photo-slot">
                          <div className="photo-slot-preview">
                            <SmartImage src={img.public_url} alt="Fotografía del producto" />
                          </div>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${img.is_primary ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ flex: 1, fontSize: '0.76rem', paddingInline: 8 }}
                              disabled={photoBusy || img.is_primary}
                              onClick={() => void handleSetExistingPrimary(img.id)}
                            >
                              <Star size={13} aria-hidden="true" />
                              <span>{img.is_primary ? 'Principal' : 'Usar princ.'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              aria-label="Eliminar fotografía"
                              disabled={photoBusy}
                              onClick={() => void handleDeleteExistingPhoto(img)}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Fotos pendientes en creacion */}
                  {pendingPhotos.length > 0 && (
                    <div className="photo-manager-grid">
                      {pendingPhotos.map((item) => (
                        <div key={item.localId} className="photo-slot">
                          <div className="photo-slot-preview">
                            <img
                              src={item.previewUrl}
                              alt="Vista previa"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${item.isPrimary ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ flex: 1, fontSize: '0.76rem', paddingInline: 8 }}
                              onClick={() => handleMarkPendingPrimary(item.localId)}
                            >
                              <Star size={13} aria-hidden="true" />
                              <span>{item.isPrimary ? 'Principal' : 'Usar princ.'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              aria-label="Quitar fotografía seleccionada"
                              onClick={() => handleRemovePending(item.localId)}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {errorMsg && (
                    <div className="alert alert-error" role="alert">
                      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {successMsg && (
                    <div className="alert alert-success" role="status">
                      <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                    <Link to="/admin" className="btn btn-secondary" style={{ flex: 1 }}>
                      Cancelar
                    </Link>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ flex: 2 }}
                      disabled={saving || photoBusy}
                    >
                      {saving ? (
                        <>
                          <Loader2 size={18} className="spin" aria-hidden="true" />
                          <span>Guardando...</span>
                        </>
                      ) : (
                        <>
                          <Save size={18} aria-hidden="true" />
                          <span>
                            {isEditing
                              ? 'Guardar cambios'
                              : createdProductId
                                ? 'Reintentar guardado'
                                : 'Crear producto'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
