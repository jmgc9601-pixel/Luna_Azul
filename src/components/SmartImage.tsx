import { ImageOff } from 'lucide-react';
import { useState } from 'react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

/**
 * Imagen con lazy loading, skeleton durante la descarga y fallback visual ante error de carga.
 */
export function SmartImage({ src, alt, className = '', eager = false }: SmartImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(!src);

  if (hasError || !src) {
    return (
      <div className="smart-image-fallback" role="img" aria-label={alt}>
        <ImageOff size={28} color="#1D5BB8" aria-hidden="true" />
        <span>Confecciones Luna Azul</span>
        <small style={{ color: 'var(--color-text-muted)' }}>Fotografía no disponible</small>
      </div>
    );
  }

  return (
    <div className="smart-image-wrapper">
      {!loaded && <div className="smart-image-skeleton" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={`smart-image ${className}`}
        style={{ opacity: loaded ? 1 : 0 }}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          setHasError(true);
        }}
      />
    </div>
  );
}
