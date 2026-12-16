interface BrandLogoProps {
  /** 'default' para fondos claros; 'light' aplica base blanca legible sobre fondos azul marino */
  variant?: 'default' | 'light';
  /** Contexto visual para ajustar proporciones entre navbar, footer, login y preloader */
  placement?: 'navbar' | 'footer' | 'admin' | 'login' | 'preloader';
  alt?: string;
}

/**
 * Logotipo oficial de Confecciones Luna Azul.
 * Prioriza el formato WebP con respaldo en PNG transparente conservando la proporcion original (1116x724).
 */
export function BrandLogo({
  variant = 'default',
  placement = 'navbar',
  alt = 'Confecciones Luna Azul',
}: BrandLogoProps) {
  const wrapperClass =
    variant === 'light' ? 'brand-logo-badge brand-logo-badge--light' : 'brand-logo-badge';

  return (
    <span className={wrapperClass}>
      <picture className="brand-logo-picture">
        <source srcSet="/images/confecciones-luna-azul-logo.webp" type="image/webp" />
        <img
          src="/images/confecciones-luna-azul-logo-transparente.png"
          alt={alt}
          width={1116}
          height={724}
          decoding="async"
          className={`brand-logo-img brand-logo-img--${placement}`}
        />
      </picture>
    </span>
  );
}
