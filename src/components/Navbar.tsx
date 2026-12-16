import { Menu, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { buildGeneralWhatsAppUrl } from '../config/siteConfig';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  const scrollToSectionAfterDrawer = (sectionId: string) => {
    closeMenu();
    requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleHomeClick = () => {
    closeMenu();
    if (location.pathname === '/' && !location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleServiciosClick = () => {
    if (location.pathname === '/servicios') {
      scrollToSectionAfterDrawer('servicios');
    } else {
      closeMenu();
    }
  };

  const handleHashSectionClick = (sectionId: string) => () => {
    if (location.pathname === '/' && location.hash === `#${sectionId}`) {
      scrollToSectionAfterDrawer(sectionId);
    } else {
      closeMenu();
    }
  };

  const isInicioActive = location.pathname === '/' && !location.hash;
  const isServiciosActive =
    location.pathname === '/servicios' || (location.pathname === '/' && location.hash === '#servicios');
  const isNosotrosActive = location.pathname === '/' && location.hash === '#nosotros';
  const isContactoActive = location.pathname === '/' && location.hash === '#contacto';

  return (
    <header className="site-header">
      <div className="container navbar-inner">
        <Link to="/" className="brand-link" onClick={handleHomeClick} aria-label="Confecciones Luna Azul - Inicio">
          <BrandLogo placement="navbar" alt="Confecciones Luna Azul" />
        </Link>

        <nav className="nav-desktop" aria-label="Navegación principal">
          <Link
            to="/"
            className={`nav-link ${isInicioActive ? 'active' : ''}`}
            onClick={handleHomeClick}
          >
            Inicio
          </Link>
          <NavLink
            to="/portafolio"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Portafolio
          </NavLink>
          <NavLink
            to="/servicios"
            className={() => `nav-link ${isServiciosActive ? 'active' : ''}`}
            onClick={handleServiciosClick}
          >
            Servicios
          </NavLink>
          <Link
            to="/#nosotros"
            className={`nav-link ${isNosotrosActive ? 'active' : ''}`}
            onClick={handleHashSectionClick('nosotros')}
          >
            Nosotros
          </Link>
          <Link
            to="/#contacto"
            className={`nav-link ${isContactoActive ? 'active' : ''}`}
            onClick={handleHashSectionClick('contacto')}
          >
            Contacto
          </Link>
        </nav>

        <div className="navbar-actions">
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
            aria-label="Cotizar por WhatsApp"
          >
            <MessageCircle size={17} aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            className="icon-button mobile-menu-toggle"
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="mobile-drawer" aria-label="Menú móvil">
          <Link to="/" className={isInicioActive ? 'active' : undefined} onClick={handleHomeClick}>
            Inicio
          </Link>
          <NavLink
            to="/portafolio"
            className={({ isActive }) => (isActive ? 'active' : undefined)}
            onClick={closeMenu}
          >
            Portafolio
          </NavLink>
          <NavLink
            to="/servicios"
            className={() => (isServiciosActive ? 'active' : undefined)}
            onClick={handleServiciosClick}
          >
            Servicios
          </NavLink>
          <Link
            to="/#nosotros"
            className={isNosotrosActive ? 'active' : undefined}
            onClick={handleHashSectionClick('nosotros')}
          >
            Nosotros
          </Link>
          <Link
            to="/#contacto"
            className={isContactoActive ? 'active' : undefined}
            onClick={handleHashSectionClick('contacto')}
          >
            Contacto
          </Link>
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-full"
            onClick={closeMenu}
          >
            <MessageCircle size={18} aria-hidden="true" />
            Solicitar cotización por WhatsApp
          </a>
        </nav>
      )}
    </header>
  );
}
