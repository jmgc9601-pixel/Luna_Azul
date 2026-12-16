import { BrandLogo } from './BrandLogo';

interface PreloaderProps {
  visible: boolean;
  label?: string;
}

/**
 * Preloader con identidad de Confecciones Luna Azul y animacion de costura.
 * Se muestra exclusivamente mientras existe una carga real activa (sin delays artificiales).
 */
export function Preloader({ visible, label = 'Cargando portafolio...' }: PreloaderProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      className="preloader-overlay"
      role="status"
      aria-live="polite"
      aria-label={label}
      data-testid="luna-azul-preloader"
    >
      <BrandLogo placement="preloader" />
      <span style={{ display: 'block', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
        {label}
      </span>
      <svg className="preloader-needle-track" viewBox="0 0 200 36" aria-hidden="true">
        <path className="preloader-stitch-path" d="M10 20 Q 55 6, 100 20 T 190 20" />
        <g className="preloader-needle">
          <line x1="172" y1="6" x2="188" y2="20" stroke="#0F2A4A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="170" cy="5" r="2" fill="#1D5BB8" />
        </g>
      </svg>
    </div>
  );
}
