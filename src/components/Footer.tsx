import { Facebook, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildGeneralWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ marginBottom: 14 }}>
              <BrandLogo variant="light" placement="footer" alt={SITE_CONFIG.brandName} />
            </div>
            <p style={{ margin: 0, fontSize: '0.92rem', color: '#cbdcf2' }}>
              Especialistas en chaquetas de graduación para colegios y promociones, dotaciones empresariales y
              confecciones personalizadas.
            </p>
            <p style={{ margin: '10px 0 0', fontSize: '0.86rem', color: '#9fc0ea', display: 'flex', gap: 6 }}>
              <MapPin size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>Bogotá · Atención en toda Colombia.</span>
            </p>
          </div>

          <div>
            <strong style={{ display: 'block', color: '#ffffff', marginBottom: 10 }}>Navegación</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.92rem' }}>
              <Link to="/">Inicio</Link>
              <Link to="/portafolio">Portafolio</Link>
              <Link to="/servicios">Servicios</Link>
              <Link to="/#nosotros">Nosotros</Link>
              <Link to="/#contacto">Contacto</Link>
            </div>
          </div>

          <div className="footer-contact-column">
            <strong style={{ display: 'block', color: '#ffffff', marginBottom: 10 }}>Contacto comercial</strong>

            <div className="footer-contact-group">
              <span className="footer-group-label">WhatsApp</span>
              {SITE_CONFIG.whatsappLines.map((line) => (
                <a
                  key={line.id}
                  href={buildGeneralWhatsAppUrl(undefined, line.digits)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-contact-link"
                  aria-label={`WhatsApp ${line.display}`}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>{line.display}</span>
                </a>
              ))}
            </div>

            <div className="footer-contact-group">
              <span className="footer-group-label">Llamadas</span>
              <a
                href={`tel:${SITE_CONFIG.phoneTel}`}
                className="footer-contact-link"
                aria-label={`Llamar al ${SITE_CONFIG.phoneDisplay}`}
              >
                <Phone size={16} aria-hidden="true" />
                <span>{SITE_CONFIG.phoneDisplay}</span>
              </a>
            </div>

            <div className="footer-contact-group">
              <span className="footer-group-label">Correo</span>
              <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="footer-contact-link">
                <Mail size={16} aria-hidden="true" />
                <span>{SITE_CONFIG.contactEmail}</span>
              </a>
            </div>

            <div className="footer-contact-group">
              <span className="footer-group-label">Redes sociales</span>
              <div className="footer-social-row">
                <a
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label="Instagram de Confecciones Luna Azul"
                >
                  <Instagram size={18} aria-hidden="true" />
                  <span>Instagram</span>
                </a>
                <a
                  href={SITE_CONFIG.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label="Facebook de Confecciones Luna Azul"
                >
                  <Facebook size={18} aria-hidden="true" />
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {SITE_CONFIG.brandName}. Todos los derechos reservados.
          </span>
          <Link to="/admin/login" style={{ color: '#9fc0ea' }}>
            Acceso administrativo
          </Link>
        </div>
      </div>
    </footer>
  );
}
