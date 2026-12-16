import type { Category, Product } from '../types/catalog';

export const FALLBACK_CATEGORIES: Category[] = [
  {
    id: 'cat-chaquetas-graduacion',
    name: 'Chaquetas de graduación',
    slug: 'chaquetas-de-graduacion',
    sort_order: 1,
  },
  {
    id: 'cat-dotaciones-empresariales',
    name: 'Dotaciones empresariales',
    slug: 'dotaciones-empresariales',
    sort_order: 2,
  },
  {
    id: 'cat-confecciones-personalizadas',
    name: 'Confecciones personalizadas',
    slug: 'confecciones-personalizadas',
    sort_order: 3,
  },
];

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'demo-chaqueta-prom-oxford',
    category_id: 'cat-chaquetas-graduacion',
    category: FALLBACK_CATEGORIES[0],
    name: 'Chaqueta Prom Bicolor Azul Marino',
    description:
      'Chaqueta universitaria confeccionada para promoción de grado 11. Diseño bicolor en paño y mangas contrastadas con puños tejidos y bordado institucional de alta definición.',
    features: [
      'Personalización completa de colores del colegio y año de promoción',
      'Bordado computarizado para escudo frontal, nombre y espalda',
      'Forro interno acolchado ligero y broches metálicos resistentes',
      'Toma de tallas presencial en Bogotá o guía asistida para otras ciudades',
    ],
    sample_type: 'real_work',
    is_published: true,
    is_featured: true,
    images: [
      {
        id: 'img-1',
        product_id: 'demo-chaqueta-prom-oxford',
        storage_path: 'demo/chaqueta-prom-azul.jpg',
        public_url: '/images/chaqueta-prom-azul.jpg',
        is_primary: true,
        display_order: 0,
      },
      {
        id: 'img-1b',
        product_id: 'demo-chaqueta-prom-oxford',
        storage_path: 'demo/detalle-bordado-prom.jpg',
        public_url: '/images/hero-confeccion.jpg',
        is_primary: false,
        display_order: 1,
      },
    ],
    created_at: '2026-11-10T10:00:00.000Z',
    updated_at: '2026-11-10T10:00:00.000Z',
  },
  {
    id: 'demo-chaqueta-bomber-inspiracion',
    category_id: 'cat-chaquetas-graduacion',
    category: FALLBACK_CATEGORIES[0],
    name: 'Chaqueta Bomber Prom Minimalista',
    description:
      'Modelo de referencia tipo bomber en tela antifluidos con cuello tejido, ideal para promociones que buscan una silueta moderna, liviana y versátil para uso diario.',
    features: [
      'Silueta bomber unisex adaptable a cada estudiante',
      'Opciones en tela antifluidos, vendaval o algodón perchado',
      'Cierre frontal reforzado y bolsillos laterales con cremallera',
      'Apliques en bordado o estampado de alta durabilidad',
    ],
    sample_type: 'inspiration_model',
    is_published: true,
    is_featured: true,
    images: [
      {
        id: 'img-2',
        product_id: 'demo-chaqueta-bomber-inspiracion',
        storage_path: 'demo/chaqueta-bomber-modelo.jpg',
        public_url: '/images/chaqueta-bomber-modelo.jpg',
        is_primary: true,
        display_order: 0,
      },
    ],
    created_at: '2026-11-12T10:00:00.000Z',
    updated_at: '2026-11-12T10:00:00.000Z',
  },
  {
    id: 'demo-dotacion-chaleco-corporativo',
    category_id: 'cat-dotaciones-empresariales',
    category: FALLBACK_CATEGORIES[1],
    name: 'Chaleco Corporativo Acolchado',
    description:
      'Dotación empresarial confeccionada para equipos operativos, comerciales y logísticos. Combina presencia ejecutiva con protección térmica y comodidad durante toda la jornada.',
    features: [
      'Tela exterior repelente al agua con acabado mate elegante',
      'Bordado de logotipo empresarial en pecho y espalda',
      'Bolsillos funcionales internos y externos con cremallera',
      'Producción por lotes para empresas en Bogotá y toda Colombia',
    ],
    sample_type: 'real_work',
    is_published: true,
    is_featured: true,
    images: [
      {
        id: 'img-3',
        product_id: 'demo-dotacion-chaleco-corporativo',
        storage_path: 'demo/dotacion-empresarial.jpg',
        public_url: '/images/dotacion-empresarial.jpg',
        is_primary: true,
        display_order: 0,
      },
    ],
    created_at: '2026-11-14T10:00:00.000Z',
    updated_at: '2026-11-14T10:00:00.000Z',
  },
  {
    id: 'demo-dotacion-camisa-oxford',
    category_id: 'cat-dotaciones-empresariales',
    category: FALLBACK_CATEGORIES[1],
    name: 'Conjunto Ejecutivo Camisa Oxford y Chaqueta',
    description:
      'Modelo de inspiración para imagen corporativa integral: camisa Oxford de corte limpio acompañada de chaqueta ligera institucional.',
    features: [
      'Disponible en tallaje femenino y masculino',
      'Colores corporativos y ubicación de marca personalizables',
      'Costuras reforzadas pensadas para uso continuo',
    ],
    sample_type: 'inspiration_model',
    is_published: true,
    is_featured: false,
    images: [
      {
        id: 'img-4',
        product_id: 'demo-dotacion-camisa-oxford',
        storage_path: 'demo/confeccion-personalizada.jpg',
        public_url: '/images/confeccion-personalizada.jpg',
        is_primary: true,
        display_order: 0,
      },
    ],
    created_at: '2026-11-15T10:00:00.000Z',
    updated_at: '2026-11-15T10:00:00.000Z',
  },
  {
    id: 'demo-buzo-personalizado',
    category_id: 'cat-confecciones-personalizadas',
    category: FALLBACK_CATEGORIES[2],
    name: 'Buzo con Capota Bordado Personalizado',
    description:
      'Confección personalizada en algodón perchado grueso de alto gramaje, diseñada para grupos universitarios, eventos institucionales o marcas propias.',
    features: [
      'Algodón perchado suave al tacto con excelente retención térmica',
      'Capota doble tela y cordones combinados',
      'Personalización de parches, bordados y ribetes',
    ],
    sample_type: 'real_work',
    is_published: true,
    is_featured: false,
    images: [
      {
        id: 'img-5',
        product_id: 'demo-buzo-personalizado',
        storage_path: 'demo/confeccion-personalizada.jpg',
        public_url: '/images/confeccion-personalizada.jpg',
        is_primary: true,
        display_order: 0,
      },
    ],
    created_at: '2026-11-18T10:00:00.000Z',
    updated_at: '2026-11-18T10:00:00.000Z',
  },
];
