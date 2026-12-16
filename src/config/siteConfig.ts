export interface WhatsAppLine {
  id: 'primary' | 'secondary';
  digits: string;
  display: string;
  label: string;
}

export const WHATSAPP_LINES: readonly WhatsAppLine[] = [
  {
    id: 'primary',
    digits: '573017265957',
    display: '301 726 5957',
    label: 'WhatsApp 301 726 5957',
  },
  {
    id: 'secondary',
    digits: '573053834848',
    display: '305 383 4848',
    label: 'WhatsApp 305 383 4848',
  },
] as const;

const whatsappNumber = WHATSAPP_LINES[0].digits;
const phoneDisplay = '305 383 4848';
const phoneTel = '3053834848';
const contactEmail = 'confeccioneslunaazul@gmail.com';
const instagramUrl = 'https://www.instagram.com/_confecciones_2023_a?avpt=NndjMHBtYTU3bmx4';
const facebookUrl = 'https://www.facebook.com/share/1JGwggETQj/?mibextid=wwXIfr';

export const SITE_CONFIG = {
  brandName: 'Confecciones Luna Azul',
  shortName: 'Luna Azul',
  headquartersCity: 'Bogotá, Colombia',
  coverageSummary:
    'Bogotá · Atención a colegios, empresas y clientes en toda Colombia.',
  travelCoordinationNote:
    'Cuando el proyecto lo requiere, realizamos desplazamientos a otras ciudades coordinando previamente los gastos de viaje y logística con el cliente.',
  whatsappNumber,
  whatsappLines: WHATSAPP_LINES,
  phoneDisplay,
  phoneTel,
  contactEmail,
  instagramUrl,
  facebookUrl,
  maxPhotosPerProduct: 5,
  maxPhotoSizeBytes: 5 * 1024 * 1024, // 5 MB
  allowedImageMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
};

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/\D/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralWhatsAppUrl(
  customMessage?: string,
  phoneDigits: string = SITE_CONFIG.whatsappNumber,
): string {
  const message =
    customMessage ||
    'Hola, vengo del sitio web de Confecciones Luna Azul y me gustaría solicitar una cotización.';
  return buildWhatsAppUrl(phoneDigits, message);
}

export function buildProductWhatsAppUrl(
  productName: string,
  phoneDigits: string = SITE_CONFIG.whatsappNumber,
): string {
  const message = `Hola, me gustaría recibir información y cotización sobre el producto: ${productName}`;
  return buildWhatsAppUrl(phoneDigits, message);
}

export function buildContactWhatsAppMessage(payload: {
  name: string;
  phone: string;
  email: string;
  category: string;
  city: string;
  message: string;
}): string {
  const lines = [
    'Hola Confecciones Luna Azul, me gustaría solicitar una cotización:',
    '',
    `• Nombre / Institución: ${payload.name.trim()}`,
    `• Teléfono / WhatsApp: ${payload.phone.trim()}`,
  ];

  if (payload.email.trim()) {
    lines.push(`• Correo: ${payload.email.trim()}`);
  }

  if (payload.city.trim()) {
    lines.push(`• Ciudad: ${payload.city.trim()}`);
  }

  lines.push(`• Tipo de servicio: ${payload.category}`);
  lines.push(`• Cantidad y descripción: ${payload.message.trim()}`);

  return lines.join('\n');
}

export const SAMPLE_TYPE_LABELS: Record<'real_work' | 'inspiration_model', string> = {
  real_work: 'Trabajo realizado',
  inspiration_model: 'Modelo de inspiración',
};
