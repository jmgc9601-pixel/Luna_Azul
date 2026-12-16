import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { Preloader } from '../../components/Preloader';
import { SITE_CONFIG } from '../../config/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';

export function AdminLoginPage() {
  const { session, isAdmin, checkingSession, authError, signIn, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (checkingSession) {
    return <Preloader visible label="Verificando sesión..." />;
  }

  if (session && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="admin-shell"
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 16px' }}
    >
      <div style={{ width: '100%', maxWidth: 420, marginInline: 'auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ display: 'inline-flex', marginBottom: 10 }}>
            <BrandLogo placement="login" />
          </div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--color-navy)' }}>Panel Administrativo</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
            Acceso privado de {SITE_CONFIG.brandName}
          </p>
        </div>

        <div className="contact-card">
          {session && !isAdmin && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 16, flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>
                  {authError ||
                    'La sesión actual no está autorizada como administrador del portafolio. Cierra sesión e ingresa con una cuenta administradora.'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void signOut()}
              >
                Cerrar sesión actual
              </button>
            </div>
          )}

          {!isSupabaseConfigured && (
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>
                Falta configurar las variables <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> en
                tu archivo <code>.env</code> para habilitar el inicio de sesión privado.
              </span>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label className="field-label" htmlFor="admin-email">
                Correo electrónico
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                className="field-input"
                placeholder="confeccioneslunaazul@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="admin-password">
                Contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="field-input"
                  style={{ paddingRight: 44 }}
                  placeholder="Ingresa tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  style={{
                    position: 'absolute',
                    right: 4,
                    top: 4,
                    width: 36,
                    height: 36,
                    border: 0,
                    background: 'transparent',
                    color: 'var(--color-text-muted)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || !isSupabaseConfigured}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" aria-hidden="true" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <>
                  <Lock size={17} aria-hidden="true" />
                  <span>Iniciar sesión</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--color-primary)',
              fontWeight: 600,
              fontSize: '0.92rem',
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Volver al sitio público</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
