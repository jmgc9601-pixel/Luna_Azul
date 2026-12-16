import { AlertTriangle, RefreshCw, Shirt } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { ProductCard } from '../components/ProductCard';
import { SAMPLE_TYPE_LABELS } from '../config/siteConfig';
import type { Category, Product, SampleType } from '../types/catalog';

interface CatalogPageProps {
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function CatalogPage({ categories, products, loading, error, onRetry }: CatalogPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategorySlug = searchParams.get('categoria') || 'all';
  const [selectedSampleType, setSelectedSampleType] = useState<'all' | SampleType>('all');

  const handleCategoryChange = (slug: string) => {
    const nextParams = new URLSearchParams(searchParams);
    if (slug === 'all') {
      nextParams.delete('categoria');
    } else {
      nextParams.set('categoria', slug);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategorySlug === 'all' || product.category?.slug === selectedCategorySlug;
      const matchesType =
        selectedSampleType === 'all' || product.sample_type === selectedSampleType;
      return matchesCategory && matchesType;
    });
  }, [products, selectedCategorySlug, selectedSampleType]);

  const resetFilters = () => {
    handleCategoryChange('all');
    setSelectedSampleType('all');
  };

  return (
    <>
      <Navbar />

      <main className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">Portafolio</span>
            <h1 className="section-title">Diseños y confecciones Luna Azul</h1>
            <p className="section-subtitle">
              Explora nuestros <strong>trabajos realizados</strong> y <strong>modelos de inspiración</strong>. Todos los
              proyectos se cotizan a medida según cantidad, tela y personalización.
            </p>
          </div>

          {/* Filtros Mobile First */}
          <div className="filter-group" aria-label="Filtros de portafolio">
            <div>
              <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--color-navy)' }}>Categoría</span>
              <div className="chip-row" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className={`filter-chip ${selectedCategorySlug === 'all' ? 'active' : ''}`}
                  onClick={() => handleCategoryChange('all')}
                >
                  Todas
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`filter-chip ${selectedCategorySlug === cat.slug ? 'active' : ''}`}
                    onClick={() => handleCategoryChange(cat.slug)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--color-navy)' }}>Tipo de muestra</span>
              <div className="chip-row" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className={`filter-chip ${selectedSampleType === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedSampleType('all')}
                >
                  Todos
                </button>
                <button
                  type="button"
                  className={`filter-chip ${selectedSampleType === 'real_work' ? 'active' : ''}`}
                  onClick={() => setSelectedSampleType('real_work')}
                >
                  {SAMPLE_TYPE_LABELS.real_work}
                </button>
                <button
                  type="button"
                  className={`filter-chip ${selectedSampleType === 'inspiration_model' ? 'active' : ''}`}
                  onClick={() => setSelectedSampleType('inspiration_model')}
                >
                  {SAMPLE_TYPE_LABELS.inspiration_model}
                </button>
              </div>
            </div>
          </div>

          {error ? (
            <div className="state-panel" role="alert">
              <AlertTriangle size={30} color="#B42318" aria-hidden="true" />
              <strong style={{ color: 'var(--color-navy)' }}>Error al cargar el portafolio</strong>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>{error}</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
                <RefreshCw size={16} aria-hidden="true" />
                <span>Reintentar</span>
              </button>
            </div>
          ) : loading ? (
            <div className="cards-grid cards-3" aria-label="Cargando portafolio">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div key={item} className="product-card" style={{ height: 340 }}>
                  <div className="smart-image-skeleton" style={{ position: 'relative', height: '100%' }} />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="state-panel">
              <Shirt size={34} color="#1D5BB8" aria-hidden="true" />
              <strong style={{ color: 'var(--color-navy)' }}>No encontramos productos con esos filtros</strong>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                Prueba seleccionando otra categoría o muestra todo el portafolio disponible.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                Ver todo el portafolio
              </button>
            </div>
          ) : (
            <>
              <p style={{ margin: '0 0 16px', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                Mostrando <strong>{filteredProducts.length}</strong> diseño(s)
              </p>
              <div className="cards-grid cards-3">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
