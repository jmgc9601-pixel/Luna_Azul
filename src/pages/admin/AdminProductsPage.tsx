import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Shirt,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { ConfirmModal } from '../../components/ConfirmModal';
import { SmartImage } from '../../components/SmartImage';
import { SAMPLE_TYPE_LABELS } from '../../config/siteConfig';
import { useAuth } from '../../context/AuthContext';
import {
  deleteAdminProduct,
  fetchAdminProducts,
  toggleProductPublication,
} from '../../services/catalogService';
import type { Category, Product } from '../../types/catalog';

interface AdminProductsPageProps {
  onCatalogMutated?: () => void;
}

export function AdminProductsPage({ onCatalogMutated }: AdminProductsPageProps) {
  const { signOut } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'inactive'>('all');

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAdminProducts();
      setCategories(result.categories);
      setProducts(result.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible cargar tus productos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((item) => {
      const matchesName = !query || item.name.toLowerCase().includes(query);
      const matchesCategory = categoryFilter === 'all' || item.category_id === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published' && item.is_published) ||
        (statusFilter === 'inactive' && !item.is_published);
      return matchesName && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const handleTogglePublish = async (product: Product) => {
    const nextState = !product.is_published;
    setTogglingId(product.id);
    setError(null);
    setFeedback(null);

    try {
      await toggleProductPublication(product.id, nextState);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_published: nextState } : p)),
      );
      setFeedback(
        nextState
          ? `"${product.name}" ahora está publicado en el portafolio.`
          : `"${product.name}" fue desactivado y ocultado del portafolio público.`,
      );
      onCatalogMutated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado de publicación.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    setError(null);
    setFeedback(null);

    try {
      await deleteAdminProduct(productToDelete);
      setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));
      setFeedback(`"${productToDelete.name}" fue eliminado definitivamente.`);
      setProductToDelete(null);
      onCatalogMutated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el producto.');
    } finally {
      setDeleting(false);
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
            <div>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>Admin Luna Azul</strong>
              <span style={{ fontSize: '0.75rem', color: '#bcd4f5' }}>Gestión de portafolio</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link to="/portafolio" className="btn btn-outline-light btn-sm">
              <ExternalLink size={15} aria-hidden="true" />
              <span>Ver portafolio</span>
            </Link>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={() => void signOut()}>
              <LogOut size={15} aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="section" style={{ paddingBlock: 28 }}>
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-navy)' }}>Productos</h1>
              <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
                Crea, edita, publica, desactiva o elimina productos y sus fotografías.
              </p>
            </div>
            <Link to="/admin/productos/nuevo" className="btn btn-primary">
              <Plus size={18} aria-hidden="true" />
              <span>Nuevo producto</span>
            </Link>
          </div>

          {/* Filtros sencillos */}
          <div
            className="contact-card"
            style={{
              marginBottom: 18,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 12,
            }}
          >
            <div className="field-group">
              <label className="field-label" htmlFor="admin-search">
                Buscar producto
              </label>
              <input
                id="admin-search"
                type="search"
                className="field-input"
                placeholder="Nombre del producto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="admin-category-filter">
                Categoría
              </label>
              <select
                id="admin-category-filter"
                className="field-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">Todas las categorías</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="admin-status-filter">
                Estado
              </label>
              <select
                id="admin-status-filter"
                className="field-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'inactive')}
              >
                <option value="all">Todos</option>
                <option value="published">Publicados</option>
                <option value="inactive">Desactivados</option>
              </select>
            </div>
          </div>

          {feedback && (
            <div className="alert alert-success" role="status" style={{ marginBottom: 16 }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div style={{ flex: 1 }}>
                <span>{error}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
                <RefreshCw size={14} aria-hidden="true" />
                <span>Reintentar</span>
              </button>
            </div>
          )}

          {loading ? (
            <div className="state-panel">
              <Loader2 size={28} className="spin" color="#1D5BB8" aria-hidden="true" />
              <span>Cargando productos...</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="state-panel">
              <Shirt size={32} color="#1D5BB8" aria-hidden="true" />
              <strong style={{ color: 'var(--color-navy)' }}>No hay productos para mostrar</strong>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                {products.length === 0
                  ? 'Crea tu primer producto para empezar a armar el portafolio.'
                  : 'Ajusta los filtros de búsqueda para encontrar otros productos.'}
              </p>
              {products.length === 0 && (
                <Link to="/admin/productos/nuevo" className="btn btn-primary btn-sm">
                  <Plus size={16} aria-hidden="true" />
                  <span>Crear primer producto</span>
                </Link>
              )}
            </div>
          ) : (
            <>
              {/* Vista Movil: tarjetas apiladas */}
              <div className="admin-cards-list" style={{ display: 'grid', gap: 12 }}>
                {filteredProducts.map((product) => {
                  const thumb = product.images.find((i) => i.is_primary) ?? product.images[0];
                  const isBusy = togglingId === product.id;

                  return (
                    <article key={product.id} className="admin-product-card">
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <div style={{ width: 76, height: 76, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                          <SmartImage src={thumb?.public_url} alt={product.name} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong style={{ display: 'block', color: 'var(--color-navy)' }}>{product.name}</strong>
                          <span style={{ display: 'block', fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                            {product.category?.name || 'Sin categoría'}
                          </span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                            <span
                              className={`badge ${
                                product.sample_type === 'real_work' ? 'badge-real' : 'badge-inspiration'
                              }`}
                            >
                              {SAMPLE_TYPE_LABELS[product.sample_type]}
                            </span>
                            <span className={`badge ${product.is_published ? 'badge-published' : 'badge-draft'}`}>
                              {product.is_published ? 'Publicado' : 'Desactivado'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isBusy}
                          onClick={() => void handleTogglePublish(product)}
                        >
                          {isBusy ? (
                            <Loader2 size={15} className="spin" aria-hidden="true" />
                          ) : product.is_published ? (
                            'Desactivar'
                          ) : (
                            'Publicar'
                          )}
                        </button>
                        <Link to={`/admin/productos/${product.id}/editar`} className="btn btn-secondary btn-sm">
                          <Edit3 size={15} aria-hidden="true" />
                          <span>Editar</span>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setProductToDelete(product)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Vista Escritorio: tabla limpia */}
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Foto</th>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Tipo</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const thumb = product.images.find((i) => i.is_primary) ?? product.images[0];
                      const isBusy = togglingId === product.id;

                      return (
                        <tr key={product.id}>
                          <td style={{ width: 84 }}>
                            <div style={{ width: 64, height: 52, borderRadius: 6, overflow: 'hidden' }}>
                              <SmartImage src={thumb?.public_url} alt={product.name} />
                            </div>
                          </td>
                          <td>
                            <strong style={{ color: 'var(--color-navy)' }}>{product.name}</strong>
                            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                              {product.images.length} / 5 fotografía(s)
                            </div>
                          </td>
                          <td>{product.category?.name || '—'}</td>
                          <td>
                            <span
                              className={`badge ${
                                product.sample_type === 'real_work' ? 'badge-real' : 'badge-inspiration'
                              }`}
                            >
                              {SAMPLE_TYPE_LABELS[product.sample_type]}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${product.is_published ? 'badge-published' : 'badge-draft'}`}>
                              {product.is_published ? 'Publicado' : 'Desactivado'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={isBusy}
                                onClick={() => void handleTogglePublish(product)}
                              >
                                {isBusy ? (
                                  <Loader2 size={15} className="spin" aria-hidden="true" />
                                ) : product.is_published ? (
                                  'Desactivar'
                                ) : (
                                  'Publicar'
                                )}
                              </button>
                              <Link to={`/admin/productos/${product.id}/editar`} className="btn btn-secondary btn-sm">
                                <Edit3 size={15} aria-hidden="true" />
                                <span>Editar</span>
                              </Link>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => setProductToDelete(product)}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                                <span>Eliminar</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      <ConfirmModal
        open={Boolean(productToDelete)}
        title="¿Eliminar producto definitivamente?"
        description={
          productToDelete
            ? `Se eliminará "${productToDelete.name}" junto con sus ${productToDelete.images.length} fotografía(s) almacenadas. Esta acción no se puede deshacer.`
            : ''
        }
        loading={deleting}
        onCancel={() => setProductToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
