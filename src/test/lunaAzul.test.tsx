import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ContactForm } from '../components/ContactForm';
import { Footer } from '../components/Footer';
import { Preloader } from '../components/Preloader';
import { ProductCard } from '../components/ProductCard';
import { buildProductWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig';
import { AuthProvider } from '../context/AuthContext';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '../data/fallbackCatalog';
import {
  ensureFileWithMime,
  optimizeImageForWeb,
  resolveAllowedImageMime,
  validateImageFile,
  validateRemainingPhotoSlots,
} from '../lib/imageOptimizer';
import { CatalogPage } from '../pages/CatalogPage';
import { LandingPage } from '../pages/LandingPage';

function CatalogRedirectHelper() {
  const location = useLocation();
  return <Navigate to={`/portafolio${location.search}${location.hash}`} replace />;
}

describe('Confecciones Luna Azul - Reglas de negocio y UI', () => {
  it('el preloader aparece solo cuando visible=true y desaparece de inmediato cuando visible=false', () => {
    const { rerender } = render(<Preloader visible label="Cargando portafolio..." />);
    expect(screen.getByTestId('luna-azul-preloader')).toBeInTheDocument();
    expect(screen.getByAltText('Confecciones Luna Azul')).toBeInTheDocument();

    rerender(<Preloader visible={false} />);
    expect(screen.queryByTestId('luna-azul-preloader')).not.toBeInTheDocument();
  });

  it('construye enlaces de WhatsApp con numero oficial incluyendo el nombre exacto del producto', () => {
    const url = buildProductWhatsAppUrl('Chaqueta Prom Bicolor Azul Marino');
    expect(url).toContain('https://wa.me/573017265957');
    expect(url).toContain(encodeURIComponent('Chaqueta Prom Bicolor Azul Marino'));
  });

  it('el hero tiene el aviso superior de llamada tel:3053834848, cobertura nacional sin precios y enlace a Portafolio', () => {
    render(
      <MemoryRouter>
        <LandingPage
          categories={FALLBACK_CATEGORIES}
          products={FALLBACK_PRODUCTS}
          loading={false}
          error={null}
          onRetry={() => {}}
        />
      </MemoryRouter>,
    );

    const callBanner = screen.getByRole('link', { name: /Llamar a Confecciones Luna Azul al 305 383 4848/i });
    expect(callBanner).toHaveAttribute('href', 'tel:3053834848');
    expect(callBanner).toHaveTextContent('📞');
    expect(callBanner).toHaveTextContent('Bogotá · Atención en toda Colombia');
    expect(screen.queryByText(/Sede principal en/i)).not.toBeInTheDocument();

    expect(screen.getByText(/coordinando previamente los gastos de viaje y logística/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explorar portafolio/i })).toHaveAttribute('href', '/portafolio');
    expect(screen.getByRole('link', { name: /Solicitar cotización por WhatsApp/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/573017265957'),
    );
    expect(screen.queryByText(/solo bogotá/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chaquetas prom' })).toBeInTheDocument();
    expect(screen.queryByText(/chaquetas de graduación/i)).not.toBeInTheDocument();
  });

  it('el formulario de contacto valida y genera enlaces de WhatsApp para ambos numeros sin perder datos', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(<ContactForm categories={FALLBACK_CATEGORIES} />);

    fireEvent.change(screen.getByLabelText(/Nombre, colegio o empresa/i), {
      target: { value: 'Colegio Nueva Granada' },
    });
    fireEvent.change(screen.getByLabelText(/WhatsApp o teléfono/i), {
      target: { value: '3104567890' },
    });
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'prom2026@colegio.edu.co' },
    });
    fireEvent.change(screen.getByLabelText(/Ciudad \/ Municipio/i), {
      target: { value: 'Tunja' },
    });
    fireEvent.change(screen.getByLabelText(/Cantidad aproximada y descripción del proyecto/i), {
      target: { value: '45 chaquetas bicolor azul y blanco con escudo bordado' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Continuar a WhatsApp/i }));

    expect(fetchSpy).not.toHaveBeenCalled();

    const wa1 = screen.getByRole('link', { name: /Enviar solicitud al WhatsApp 301 726 5957/i });
    const wa2 = screen.getByRole('link', { name: /Enviar solicitud al WhatsApp 305 383 4848/i });

    expect(wa1).toHaveAttribute('href', expect.stringContaining('https://wa.me/573017265957?text='));
    expect(wa2).toHaveAttribute('href', expect.stringContaining('https://wa.me/573053834848?text='));

    const href1 = wa1.getAttribute('href') ?? '';
    const href2 = wa2.getAttribute('href') ?? '';
    expect(href1.split('?text=')[1]).toBe(href2.split('?text=')[1]);

    const decoded = decodeURIComponent(href1.split('?text=')[1]);
    expect(decoded).toContain('Colegio Nueva Granada');
    expect(decoded).toContain('3104567890');
    expect(decoded).toContain('prom2026@colegio.edu.co');
    expect(decoded).toContain('Tunja');
    expect(decoded).toContain('Chaquetas prom');
    expect(decoded).toContain('45 chaquetas bicolor azul y blanco con escudo bordado');

    // Los datos del formulario siguen conservados tras validar
    expect(screen.getByLabelText(/Nombre, colegio o empresa/i)).toHaveValue('Colegio Nueva Granada');
    fetchSpy.mockRestore();
  });

  it('el desplegable Tipo de servicio conserva las 3 opciones originales incluso si categories llega vacio y reinicia el mensaje al cambiarlo', () => {
    render(<ContactForm categories={[]} />);

    const select = screen.getByLabelText(/Tipo de servicio/i) as HTMLSelectElement;
    const options = Array.from(select.options).map((opt) => opt.value);

    expect(options).toEqual([
      'Chaquetas prom',
      'Dotaciones empresariales',
      'Confecciones personalizadas',
    ]);

    fireEvent.change(screen.getByLabelText(/Nombre, colegio o empresa/i), {
      target: { value: 'Empresa Andina SAS' },
    });
    fireEvent.change(screen.getByLabelText(/WhatsApp o teléfono/i), {
      target: { value: '3123456789' },
    });
    fireEvent.change(select, {
      target: { value: 'Dotaciones empresariales' },
    });
    expect(select.value).toBe('Dotaciones empresariales');

    fireEvent.change(screen.getByLabelText(/Cantidad aproximada y descripción del proyecto/i), {
      target: { value: '30 chalecos corporativos bordados para equipo logístico' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Continuar a WhatsApp/i }));

    const wa1 = screen.getByRole('link', { name: /Enviar solicitud al WhatsApp 301 726 5957/i });
    const decoded = decodeURIComponent((wa1.getAttribute('href') ?? '').split('?text=')[1]);
    expect(decoded).toContain('Tipo de servicio: Dotaciones empresariales');

    // Al modificar Tipo de servicio, se obliga a preparar nuevamente el mensaje
    fireEvent.change(select, {
      target: { value: 'Confecciones personalizadas' },
    });
    expect(select.value).toBe('Confecciones personalizadas');
    expect(screen.queryByRole('link', { name: /Enviar solicitud al WhatsApp 301 726 5957/i })).not.toBeInTheDocument();
  });

  it('el footer muestra los datos oficiales de WhatsApp, llamada, correo y redes sociales', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    const waLinks = screen
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('https://wa.me/'));
    expect(waLinks.some((el) => el.getAttribute('href')?.includes('573017265957'))).toBe(true);
    expect(waLinks.some((el) => el.getAttribute('href')?.includes('573053834848'))).toBe(true);

    const telLink = screen.getByRole('link', { name: 'Llamar al 305 383 4848' });
    expect(telLink).toHaveAttribute('href', 'tel:3053834848');
    expect(screen.getAllByRole('link', { name: /Llamar al/i })).toHaveLength(1);

    const mailLink = screen.getByRole('link', { name: 'confeccioneslunaazul@gmail.com' });
    expect(mailLink).toHaveAttribute('href', 'mailto:confeccioneslunaazul@gmail.com');

    const igLink = screen.getByRole('link', { name: /Instagram de Confecciones Luna Azul/i });
    expect(igLink).toHaveAttribute('href', 'https://www.instagram.com/_confecciones_2023_a?avpt=NndjMHBtYTU3bmx4');
    expect(igLink).toHaveAttribute('target', '_blank');
    expect(igLink).toHaveAttribute('rel', 'noopener noreferrer');

    const fbLink = screen.getByRole('link', { name: /Facebook de Confecciones Luna Azul/i });
    expect(fbLink).toHaveAttribute('href', 'https://www.facebook.com/share/1JGwggETQj/?mibextid=wwXIfr');
    expect(fbLink).toHaveAttribute('target', '_blank');
    expect(fbLink).toHaveAttribute('rel', 'noopener noreferrer');

    expect(screen.queryByText(/300 000 0000/)).not.toBeInTheDocument();
    expect(screen.queryByText(/contacto@confeccioneslunaazul\.com/)).not.toBeInTheDocument();
    expect(screen.queryByText(/chaquetas de graduación/i)).not.toBeInTheDocument();
  });

  it('diferencia visualmente Trabajo realizado y Modelo de inspiracion y no muestra precios en Portafolio', () => {
    render(
      <MemoryRouter initialEntries={['/portafolio']}>
        <CatalogPage
          categories={FALLBACK_CATEGORIES}
          products={FALLBACK_PRODUCTS}
          loading={false}
          error={null}
          onRetry={() => {}}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Trabajo realizado').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Modelo de inspiración').length).toBeGreaterThan(0);
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });

  it('redirige /catalogo hacia /portafolio conservando los parametros de categoria', () => {
    render(
      <MemoryRouter initialEntries={['/catalogo?categoria=dotaciones-empresariales']}>
        <Routes>
          <Route path="/catalogo" element={<CatalogRedirectHelper />} />
          <Route
            path="/portafolio"
            element={
              <CatalogPage
                categories={FALLBACK_CATEGORIES}
                products={FALLBACK_PRODUCTS}
                loading={false}
                error={null}
                onRetry={() => {}}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Chaleco Corporativo Acolchado')).toBeInTheDocument();
    expect(screen.queryByText('Chaqueta Prom Bicolor Azul Marino')).not.toBeInTheDocument();
  });

  it('navega a /servicios desde el menu, activa el enlace Servicios y desplaza a la seccion', async () => {
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/portafolio']}>
          <Routes>
            <Route
              path="/servicios"
              element={
                <LandingPage
                  categories={FALLBACK_CATEGORIES}
                  products={FALLBACK_PRODUCTS}
                  loading={false}
                  error={null}
                  initialSection="servicios"
                  onRetry={() => {}}
                />
              }
            />
            <Route
              path="/portafolio"
              element={
                <CatalogPage
                  categories={FALLBACK_CATEGORIES}
                  products={FALLBACK_PRODUCTS}
                  loading={false}
                  error={null}
                  onRetry={() => {}}
                />
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    const serviciosLinks = screen.getAllByRole('link', { name: 'Servicios' });
    fireEvent.click(serviciosLinks[0]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Nuestras líneas de confección' })).toBeInTheDocument();
    });

    const activeServiciosLinks = screen.getAllByRole('link', { name: 'Servicios' });
    expect(activeServiciosLinks[0]).toHaveClass('active');
    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalled();
    });
  });

  it('ProductCard genera boton de WhatsApp con el nombre del producto', () => {
    const product = FALLBACK_PRODUCTS[0];
    render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>,
    );

    const whatsappLink = screen.getByRole('link', {
      name: `Consultar por WhatsApp sobre ${product.name}`,
    });
    expect(whatsappLink).toHaveAttribute('href', buildProductWhatsAppUrl(product.name));
  });

  it('valida formato permitido, tamano maximo de 5 MB y limite de 5 fotografias', () => {
    const validFile = new File([new Uint8Array(1024)], 'chaqueta.webp', { type: 'image/webp' });
    expect(validateImageFile(validFile)).toEqual({ valid: true });

    const invalidType = new File([new Uint8Array(1024)], 'archivo.pdf', { type: 'application/pdf' });
    expect(validateImageFile(invalidType).valid).toBe(false);

    const oversized = new File([new Uint8Array(SITE_CONFIG.maxPhotoSizeBytes + 1)], 'grande.jpg', {
      type: 'image/jpeg',
    });
    expect(validateImageFile(oversized).valid).toBe(false);

    expect(validateRemainingPhotoSlots(4, 1)).toEqual({ valid: true });
    expect(validateRemainingPhotoSlots(4, 2).valid).toBe(false);
    expect(validateRemainingPhotoSlots(5, 1).valid).toBe(false);
  });

  it('resuelve MIME por extension cuando file.type esta vacio, rechaza application/octet-stream y evita MIME vacio al optimizar', async () => {
    const emptyJpg = new File([new Uint8Array(64)], 'modelo.JPG', { type: '' });
    const emptyPng = new File([new Uint8Array(64)], 'escudo.png', { type: '' });
    const emptyWebp = new File([new Uint8Array(64)], 'muestra.webp', { type: '' });

    expect(resolveAllowedImageMime(emptyJpg)).toBe('image/jpeg');
    expect(resolveAllowedImageMime(emptyPng)).toBe('image/png');
    expect(resolveAllowedImageMime(emptyWebp)).toBe('image/webp');
    expect(validateImageFile(emptyJpg)).toEqual({ valid: true });
    expect(validateImageFile(emptyPng)).toEqual({ valid: true });
    expect(validateImageFile(emptyWebp)).toEqual({ valid: true });

    const optimizedJpg = await optimizeImageForWeb(emptyJpg);
    expect(optimizedJpg.type).toBe('image/jpeg');
    expect(optimizedJpg.type).not.toBe('application/octet-stream');

    const normalizedPng = ensureFileWithMime(emptyPng, 'image/png');
    expect(normalizedPng.type).toBe('image/png');

    const octetFile = new File([new Uint8Array(64)], 'binario.jpg', {
      type: 'application/octet-stream',
    });
    expect(resolveAllowedImageMime(octetFile)).toBeNull();
    expect(validateImageFile(octetFile)).toEqual({
      valid: false,
      error: '"binario.jpg" no tiene un formato permitido. Usa únicamente JPG, PNG o WebP.',
    });

    const unknownNoType = new File([new Uint8Array(64)], 'documento.gif', { type: '' });
    expect(resolveAllowedImageMime(unknownNoType)).toBeNull();
    expect(validateImageFile(unknownNoType).valid).toBe(false);
    await expect(optimizeImageForWeb(octetFile)).rejects.toThrow(/no tiene un formato permitido/i);
  });
});
