import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Scissors,
} from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ContactForm } from '../components/ContactForm';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';
import { buildGeneralWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig';
import type { Category, Product } from '../types/catalog';

interface LandingPageProps {
  categories: Category[];
  products: Product[];
  loading: boolean;
  bootstrapping?: boolean;
  error: string | null;
  initialSection?: 'servicios' | 'nosotros' | 'contacto';
  onRetry: () => void;
}

export function LandingPage({
  categories,
  products,
  loading,
  bootstrapping = false,
  error,
  initialSection,
  onRetry,
}: LandingPageProps) {
  const location = useLocation();

  useEffect(() => {
    if (bootstrapping) return;

    const targetId = initialSection ?? (location.hash ? location.hash.replace(/^#/, '') : null);
    if (!targetId) return;

    const frame = requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    return () => cancelAnimationFrame(frame);
  }, [bootstrapping, initialSection, location.hash, location.key]);
  const featuredProducts = (products.filter((item) => item.is_featured).length > 0
    ? products.filter((item) => item.is_featured)
    : products
  ).slice(0, 3);

  const galleryItems = products
    .flatMap((product) =>
      product.images.slice(0, 1).map((img) => ({
        id: `${product.id}-${img.id}`,
        productId: product.id,
        title: product.name,
        url: img.public_url,
      })),
    )
    .slice(0, 4);

  return (
    <>
      <Navbar />

      <main>
        {/* HERO CON COBERTURA NACIONAL Y SIN PRECIOS */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <a
                href={`tel:${SITE_CONFIG.phoneTel}`}
                className="hero-pill hero-pill--interactive"
                aria-label={`Llamar a ${SITE_CONFIG.brandName} al ${SITE_CONFIG.phoneDisplay}. Bogotá · Atención en toda Colombia`}
              >
                <span aria-hidden="true">📞</span>
                <span>Bogotá · Atención en toda Colombia</span>
              </a>

              <h1 className="hero-title">
                Chaquetas prom, ropa corporativa y confección a medida
              </h1>

              <p className="hero-copy">
                En <strong>Confecciones Luna Azul</strong> diseñamos y confeccionamos chaquetas de graduación para
                colegios y promociones, dotaciones empresariales y prendas personalizadas con acabados de alta calidad.
              </p>

              <p className="hero-coverage-note">
                Atendemos desde nuestra sede en Bogotá a instituciones y empresas de cualquier ciudad de Colombia.
                Cuando el proyecto lo requiere, podemos realizar desplazamientos coordinando previamente los gastos de
                viaje y logística con el cliente.
              </p>

              <div className="hero-actions">
                <Link to="/portafolio" className="btn btn-primary">
                  <span>Explorar portafolio</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <a
                  href={buildGeneralWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>Solicitar cotización por WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="hero-media">
              <SmartImage
                src="/images/hero-confeccion.jpg"
                alt="Chaquetas de graduación y dotaciones confeccionadas por Confecciones Luna Azul"
                eager
              />
              <div className="hero-media-caption">
                <strong>Confección sobre medida:</strong> trabajos reales y modelos de inspiración listos para adaptar
                al estilo de tu colegio o empresa.
              </div>
            </div>
          </div>
        </section>

        {/* SERVICIOS */}
        <section id="servicios" className="section section-soft">
          <div className="container">
            <div className="section-header">
              <span className="section-eyebrow">Especialidades</span>
              <h2 className="section-title">Nuestras líneas de confección</h2>
              <p className="section-subtitle">
                Cada proyecto se desarrolla de forma personalizada según las necesidades de tu promoción, equipo de
                trabajo o marca.
              </p>
            </div>

            <div className="cards-grid cards-3">
              <article className="service-card">
                <div className="service-icon-box">
                  <GraduationCap size={22} aria-hidden="true" />
                </div>
                <h3 style={{ margin: 0, color: 'var(--color-navy)' }}>Chaquetas de graduación</h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.94rem' }}>
                  Diseños para colegios y promociones escolares: combinación de colores institucionales, escudos bordados
                  y tallaje personalizado.
                </p>
                <Link
                  to="/portafolio?categoria=chaquetas-de-graduacion"
                  style={{ color: 'var(--color-primary)', fontWeight: 600, fontSize: '0.9rem', marginTop: 'auto' }}
                >
                  Ver chaquetas de graduación →
                </Link>
              </article>

              <article className="service-card">
                <div className="service-icon-box">
                  <Briefcase size={22} aria-hidden="true" />
                </div>
                <h3 style={{ margin: 0, color: 'var(--color-navy)' }}>Dotaciones empresariales</h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.94rem' }}>
                  Prendas corporativas resistentes y elegantes para equipos administrativos, comerciales y operativos en
                  todo el país.
                </p>
                <Link
                  to="/portafolio?categoria=dotaciones-empresariales"
                  style={{ color: 'var(--color-primary)', fontWeight: 600, fontSize: '0.9rem', marginTop: 'auto' }}
                >
                  Ver dotaciones empresariales →
                </Link>
              </article>

              <article className="service-card">
                <div className="service-icon-box">
                  <Scissors size={22} aria-hidden="true" />
                </div>
                <h3 style={{ margin: 0, color: 'var(--color-navy)' }}>Confecciones personalizadas</h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.94rem' }}>
                  Buzos, chalecos y prendas especiales hechas a partir de tus ideas, muestras reales o modelos de
                  inspiración.
                </p>
                <Link
                  to="/portafolio?categoria=confecciones-personalizadas"
                  style={{ color: 'var(--color-primary)', fontWeight: 600, fontSize: '0.9rem', marginTop: 'auto' }}
                >
                  Ver confecciones personalizadas →
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* PRODUCTOS DESTACADOS */}
        <section className="section">
          <div className="container">
            <div
              className="section-header"
              style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'end' }}
            >
              <div>
                <span className="section-eyebrow">Portafolio</span>
                <h2 className="section-title">Diseños destacados</h2>
                <p className="section-subtitle">
                  Combinamos fotografías reales de trabajos entregados y modelos de inspiración para tu cotización.
                </p>
              </div>
              <Link to="/portafolio" className="btn btn-secondary btn-sm">
                Ver portafolio completo
              </Link>
            </div>

            {error ? (
              <div className="state-panel" role="alert">
                <AlertTriangle size={28} color="#B42318" aria-hidden="true" />
                <strong style={{ color: 'var(--color-navy)' }}>No pudimos cargar los diseños destacados</strong>
                <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>{error}</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Reintentar</span>
                </button>
              </div>
            ) : loading ? (
              <div className="cards-grid cards-3" aria-label="Cargando productos destacados">
                {[1, 2, 3].map((slot) => (
                  <div key={slot} className="product-card" style={{ height: 340 }}>
                    <div className="smart-image-skeleton" style={{ position: 'relative', height: '100%' }} />
                  </div>
                ))}
              </div>
            ) : featuredProducts.length === 0 ? (
              <div className="state-panel">
                <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                  Pronto publicaremos nuevos diseños en el portafolio.
                </p>
              </div>
            ) : (
              <div className="cards-grid cards-3">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* GALERIA DE TRABAJOS */}
        {galleryItems.length > 0 && (
          <section className="section section-soft">
            <div className="container">
              <div className="section-header">
                <span className="section-eyebrow">Muestra visual</span>
                <h2 className="section-title">Galería de trabajos y referencias</h2>
              </div>
              <div className="gallery-grid">
                {galleryItems.map((item) => (
                  <Link
                    key={item.id}
                    to={`/producto/${item.productId}`}
                    style={{
                      aspectRatio: '1',
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                      border: '1px solid var(--color-border)',
                    }}
                    aria-label={`Ver detalle de ${item.title}`}
                  >
                    <SmartImage src={item.url} alt={item.title} />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* NOSOTROS */}
        <section id="nosotros" className="section">
          <div className="container about-grid">
            <div
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
                aspectRatio: '4 / 3',
              }}
            >
              <SmartImage
                src="/images/chaqueta-prom-azul.jpg"
                alt="Detalle de confección y bordado en Confecciones Luna Azul"
              />
            </div>

            <div>
              <span className="section-eyebrow">Nosotros</span>
              <h2 className="section-title">Confección cuidadosa con atención nacional</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 12 }}>
                En <strong>{SITE_CONFIG.brandName}</strong> acompañamos a colegios, promociones escolares y empresas
                desde la definición del diseño hasta la entrega final de cada prenda.
              </p>
              <p style={{ color: 'var(--color-text-muted)' }}>
                Nuestra sede principal está en Bogotá y trabajamos con clientes de diferentes regiones de Colombia.
                Cuando el alcance del proyecto requiere visitas presenciales o toma de medidas en otra ciudad,
                acordamos previamente los desplazamientos, gastos de viaje y logística con total transparencia.
              </p>

              <ul className="feature-list" style={{ listStyle: 'none', paddingLeft: 0, marginTop: 16 }}>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <CheckCircle2 size={18} color="#1D5BB8" aria-hidden="true" />
                  <span>Asesoría en selección de telas, colores y bordados</span>
                </li>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <Award size={18} color="#1D5BB8" aria-hidden="true" />
                  <span>Producción enfocada en durabilidad y presentación</span>
                </li>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <MapPin size={18} color="#1D5BB8" aria-hidden="true" />
                  <span>Atención en Bogotá y proyectos en toda Colombia</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* CONTACTO */}
        <section id="contacto" className="section section-soft">
          <div className="container">
            <div className="section-header">
              <span className="section-eyebrow">Cotizaciones y asesoría</span>
              <h2 className="section-title">Hablemos sobre tu proyecto</h2>
              <p className="section-subtitle">
                Escríbenos directamente por WhatsApp, llámanos o envíanos tus datos mediante el formulario para recibir
                asesoría personalizada.
              </p>
            </div>

            <div className="contact-grid">
              <div className="contact-channels">
                <div className="contact-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <strong style={{ color: 'var(--color-navy)', display: 'block' }}>
                    Canal principal: WhatsApp
                  </strong>
                  <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
                    Ideal para enviarnos referencias, preguntar por diseños de promoción o coordinar cotizaciones.
                  </p>
                  {SITE_CONFIG.whatsappLines.map((line) => (
                    <a
                      key={line.id}
                      href={buildGeneralWhatsAppUrl(undefined, line.digits)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-whatsapp btn-full"
                    >
                      <MessageCircle size={18} aria-hidden="true" />
                      <span>WhatsApp {line.display}</span>
                    </a>
                  ))}
                </div>

                <div className="contact-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <strong style={{ color: 'var(--color-navy)' }}>Otros canales directos</strong>
                  <a href={`tel:${SITE_CONFIG.phoneTel}`} className="btn btn-secondary btn-full">
                    <Phone size={18} aria-hidden="true" />
                    <span>Llamar: {SITE_CONFIG.phoneDisplay}</span>
                  </a>
                  <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="btn btn-secondary btn-full">
                    <Mail size={18} aria-hidden="true" />
                    <span>{SITE_CONFIG.contactEmail}</span>
                  </a>
                </div>
              </div>

              <div className="contact-card">
                <h3 style={{ margin: '0 0 14px', color: 'var(--color-navy)' }}>Formulario de contacto</h3>
                <ContactForm categories={categories} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
