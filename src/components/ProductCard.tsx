import { Eye, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildProductWhatsAppUrl, SAMPLE_TYPE_LABELS } from '../config/siteConfig';
import type { Product } from '../types/catalog';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images.find((img) => img.is_primary) ?? product.images[0];
  const isRealWork = product.sample_type === 'real_work';

  return (
    <article className="product-card">
      <Link to={`/producto/${product.id}`} className="product-card-media" aria-label={`Ver detalle de ${product.name}`}>
        <span className={`badge product-card-badge ${isRealWork ? 'badge-real' : 'badge-inspiration'}`}>
          {SAMPLE_TYPE_LABELS[product.sample_type]}
        </span>
        <SmartImage src={primaryImage?.public_url} alt={product.name} />
      </Link>

      <div className="product-card-body">
        {product.category && <span className="product-category-label">{product.category.name}</span>}
        <h3 className="product-card-title">
          <Link to={`/producto/${product.id}`}>{product.name}</Link>
        </h3>
        {product.description && <p className="product-card-desc">{product.description}</p>}

        <div className="product-card-actions">
          <Link to={`/producto/${product.id}`} className="btn btn-secondary btn-sm">
            <Eye size={16} aria-hidden="true" />
            <span>Ver diseño</span>
          </Link>
          <a
            href={buildProductWhatsAppUrl(product.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
            aria-label={`Consultar por WhatsApp sobre ${product.name}`}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </article>
  );
}
