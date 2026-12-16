import { AlertTriangle, ArrowLeft, Mail, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { SmartImage } from '../components/SmartImage';
import { buildProductWhatsAppUrl, SAMPLE_TYPE_LABELS, SITE_CONFIG } from '../config/siteConfig';
import { fetchPublicProductById } from '../services/catalogService';
import type { Product } from '../types/catalog';

interface ProductDetailPageProps {
  cachedProducts: Product[];
}

export function ProductDetailPage({ cachedProducts }: ProductDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const cached = cachedProducts.find((item) => item.id === id) ?? null;

  const [product, setProduct] = useState<Product | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const loadProduct = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicProductById(id);
      setProduct(data);
      setActivePhotoIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar este diseño.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (cached) {
      setProduct(cached);
      setLoading(false);
      setActivePhotoIndex(0);
      return;
    }
    void loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const photos = product?.images ?? [];
  const activePhoto = photos[activePhotoIndex] ?? photos[0];

  return (
    <>
      <Navbar />

      <main className="section">
        <div className="container">
          <div style={{ marginBottom: 20 }}>
            <Link
              to="/portafolio"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                color: 'var(--color-primary)',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Volver al portafolio</span>
            </Link>
          </div>

          {loading ? (
            <div className="detail-layout">
              <div className="detail-main-photo">
                <div className="smart-image-skeleton" style={{ position: 'relative', height: '100%' }} />
              </div>
              <div className="state-panel" style={{ minHeight: 280, justifyContent: 'center' }}>
                <span>Cargando información del diseño...</span>
              </div>
            </div>
          ) : error ? (
            <div className="state-panel" role="alert">
              <AlertTriangle size={30} color="#B42318" aria-hidden="true" />
              <strong style={{ color: 'var(--color-navy)' }}>Ocurrió un problema al cargar el producto</strong>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>{error}</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={loadProduct}>
                <RefreshCw size={16} aria-hidden="true" />
                <span>Reintentar</span>
              </button>
            </div>
          ) : !product ? (
            <div className="state-panel">
              <strong style={{ color: 'var(--color-navy)' }}>Producto no encontrado</strong>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                Es posible que este diseño ya no esté publicado en el portafolio.
              </p>
              <Link to="/portafolio" className="btn btn-primary btn-sm">
                Explorar portafolio
              </Link>
            </div>
          ) : (
            <div className="detail-layout">
              <div>
                <div className="detail-main-photo">
                  <SmartImage src={activePhoto?.public_url} alt={product.name} eager />
                </div>

                {photos.length > 1 && (
                  <div className="detail-thumbs" aria-label="Galería de fotografías del producto">
                    {photos.map((photo, index) => (
                      <button
                        key={photo.id}
                        type="button"
                        className={`thumb-button ${index === activePhotoIndex ? 'active' : ''}`}
                        onClick={() => setActivePhotoIndex(index)}
                        aria-label={`Ver fotografía ${index + 1} de ${product.name}`}
                      >
                        <SmartImage src={photo.public_url} alt={`${product.name} vista ${index + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                  <span
                    className={`badge ${
                      product.sample_type === 'real_work' ? 'badge-real' : 'badge-inspiration'
                    }`}
                  >
                    {SAMPLE_TYPE_LABELS[product.sample_type]}
                  </span>
                  {product.category && (
                    <span className="product-category-label">{product.category.name}</span>
                  )}
                </div>

                <h1 style={{ margin: 0, fontSize: '1.75rem', lineHeight: 1.2, color: 'var(--color-navy)' }}>
                  {product.name}
                </h1>

                {product.description && (
                  <div>
                    <h2 style={{ margin: '0 0 6px', fontSize: '1rem', color: 'var(--color-navy)' }}>Descripción</h2>
                    <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>{product.description}</p>
                  </div>
                )}

                {product.features.length > 0 && (
                  <div>
                    <h2 style={{ margin: '0 0 6px', fontSize: '1rem', color: 'var(--color-navy)' }}>
                      Características
                    </h2>
                    <ul className="feature-list">
                      {product.features.map((feat, idx) => (
                        <li key={idx} style={{ color: 'var(--color-text)' }}>
                          {feat}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div
                  className="contact-card"
                  style={{ marginTop: 8, background: 'var(--color-surface)', display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <strong style={{ color: 'var(--color-navy)' }}>
                    ¿Te interesa este diseño para tu colegio o empresa?
                  </strong>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                    Cotiza telas, colores, bordados y cantidades directamente con nuestro equipo. Atención en Bogotá y
                    toda Colombia.
                  </p>
                  <a
                    href={buildProductWhatsAppUrl(product.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp btn-full"
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    <span>Consultar por WhatsApp sobre este producto</span>
                  </a>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <a href={`tel:${SITE_CONFIG.phoneTel}`} className="btn btn-secondary btn-sm">
                      <Phone size={15} aria-hidden="true" />
                      <span>Llamar</span>
                    </a>
                    <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="btn btn-secondary btn-sm">
                      <Mail size={15} aria-hidden="true" />
                      <span>Correo</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
