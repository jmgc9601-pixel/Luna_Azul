import { AlertCircle, CheckCircle2, MessageCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { buildContactWhatsAppMessage, buildWhatsAppUrl, WHATSAPP_LINES } from '../config/siteConfig';
import { FALLBACK_CATEGORIES } from '../data/fallbackCatalog';
import type { Category, ContactFormPayload } from '../types/catalog';

interface ContactFormProps {
  categories?: Category[];
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm({ categories }: ContactFormProps) {
  const serviceOptions = categories && categories.length > 0 ? categories : FALLBACK_CATEGORIES;

  const [form, setForm] = useState<ContactFormPayload>({
    name: '',
    phone: '',
    email: '',
    category: serviceOptions[0].name,
    city: '',
    message: '',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preparedMessage, setPreparedMessage] = useState<string | null>(null);

  const selectedCategory = serviceOptions.some((cat) => cat.name === form.category)
    ? form.category
    : serviceOptions[0].name;

  const updateField = <K extends keyof ContactFormPayload>(field: K, value: ContactFormPayload[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (preparedMessage) {
      setPreparedMessage(null);
    }
    if (errorMsg) {
      setErrorMsg(null);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (form.name.trim().length < 2) {
      setPreparedMessage(null);
      setErrorMsg('Por favor ingresa tu nombre o el de tu colegio/empresa.');
      return;
    }

    const phoneDigits = form.phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      setPreparedMessage(null);
      setErrorMsg('Por favor ingresa un número de WhatsApp o teléfono válido.');
      return;
    }

    if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
      setPreparedMessage(null);
      setErrorMsg('El correo electrónico ingresado no es válido.');
      return;
    }

    if (form.message.trim().length < 10) {
      setPreparedMessage(null);
      setErrorMsg('Cuéntanos un poco más sobre tu proyecto (mínimo 10 caracteres).');
      return;
    }

    setPreparedMessage(
      buildContactWhatsAppMessage({
        ...form,
        category: selectedCategory,
      }),
    );
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <div className="field-group">
        <label className="field-label" htmlFor="contact-name">
          Nombre, colegio o empresa *
        </label>
        <input
          id="contact-name"
          type="text"
          required
          className="field-input"
          placeholder="Ej. Promoción 2026 Colegio San José"
          value={form.name}
          onChange={(e) => updateField('name', e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="contact-phone">
          WhatsApp o teléfono *
        </label>
        <input
          id="contact-phone"
          type="tel"
          required
          className="field-input"
          placeholder="Ej. 300 123 4567"
          value={form.phone}
          onChange={(e) => updateField('phone', e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="contact-email">
          Correo electrónico (opcional)
        </label>
        <input
          id="contact-email"
          type="email"
          className="field-input"
          placeholder="tu@correo.com"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="contact-city">
          Ciudad / Municipio
        </label>
        <input
          id="contact-city"
          type="text"
          className="field-input"
          placeholder="Ej. Bogotá, Medellín, Tunja, Villavicencio..."
          value={form.city}
          onChange={(e) => updateField('city', e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="contact-category">
          Tipo de servicio
        </label>
        <select
          id="contact-category"
          className="field-select"
          value={selectedCategory}
          onChange={(e) => updateField('category', e.target.value)}
        >
          {serviceOptions.map((cat) => (
            <option key={cat.id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="contact-message">
          Cantidad aproximada y descripción del proyecto *
        </label>
        <textarea
          id="contact-message"
          required
          className="field-textarea"
          placeholder="Cantidad aproximada de prendas, idea de diseño o fecha estimada..."
          value={form.message}
          onChange={(e) => updateField('message', e.target.value)}
        />
      </div>

      {errorMsg && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button type="submit" className="btn btn-primary btn-full">
        <MessageCircle size={18} aria-hidden="true" />
        <span>Continuar a WhatsApp</span>
      </button>

      {preparedMessage && (
        <div className="whatsapp-options-box" role="status" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: 'var(--color-success)' }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 600 }}>
              Solicitud lista. Pulsa el botón de tu preferencia para abrir WhatsApp y completar el envío:
            </p>
          </div>

          <div className="whatsapp-options-actions">
            {WHATSAPP_LINES.map((line) => (
              <a
                key={line.id}
                href={buildWhatsAppUrl(line.digits, preparedMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-full"
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>Enviar solicitud al WhatsApp {line.display}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
