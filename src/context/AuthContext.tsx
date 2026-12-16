import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  checkingSession: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

type AdminCheckResult =
  | { status: 'admin' }
  | { status: 'not_admin' }
  | { status: 'error'; message: string };

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function verifyAdminStatus(): Promise<AdminCheckResult> {
  if (!supabase) {
    return {
      status: 'error',
      message: 'Supabase no está configurado en el entorno.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('is_admin');

    if (error) {
      return {
        status: 'error',
        message: 'No fue posible verificar los permisos de administrador por un error de conexión. Intenta nuevamente.',
      };
    }

    return data === true ? { status: 'admin' } : { status: 'not_admin' };
  } catch {
    return {
      status: 'error',
      message: 'Error de red al verificar los permisos de administrador. Revisa tu conexión e intenta nuevamente.',
    };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const authRequestSeqRef = useRef(0);
  const signingInRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;

    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      setIsAdmin(false);
      setAuthError(null);
      setCheckingSession(false);
      return () => {
        isMountedRef.current = false;
      };
    }

    const syncSessionAndRole = async (nextSession: Session | null, requestId: number) => {
      if (!isMountedRef.current || requestId !== authRequestSeqRef.current) {
        return;
      }

      if (!nextSession) {
        setSession(null);
        setIsAdmin(false);
        setAuthError(null);
        setCheckingSession(false);
        return;
      }

      const result = await verifyAdminStatus();
      if (!isMountedRef.current || requestId !== authRequestSeqRef.current) {
        return;
      }

      setSession(nextSession);
      if (result.status === 'admin') {
        setIsAdmin(true);
        setAuthError(null);
      } else if (result.status === 'not_admin') {
        setIsAdmin(false);
        setAuthError(null);
      } else {
        setIsAdmin(false);
        setAuthError(result.message);
      }
      setCheckingSession(false);
    };

    const initialRequestId = ++authRequestSeqRef.current;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isMountedRef.current || initialRequestId !== authRequestSeqRef.current) {
          return;
        }
        if (error) {
          setSession(null);
          setIsAdmin(false);
          setAuthError('No fue posible restaurar la sesión actual por un error de conexión.');
          setCheckingSession(false);
          return;
        }
        void syncSessionAndRole(data.session ?? null, initialRequestId);
      })
      .catch(() => {
        if (!isMountedRef.current || initialRequestId !== authRequestSeqRef.current) {
          return;
        }
        setSession(null);
        setIsAdmin(false);
        setAuthError('Error de conexión al validar la sesión.');
        setCheckingSession(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (signingInRef.current) {
        return;
      }
      const eventRequestId = ++authRequestSeqRef.current;
      void syncSessionAndRole(nextSession ?? null, eventRequestId);
    });

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para habilitar el acceso administrativo.');
    }

    signingInRef.current = true;
    const requestId = ++authRequestSeqRef.current;
    setAuthError(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.session) {
        if (isMountedRef.current && requestId === authRequestSeqRef.current) {
          setSession(null);
          setIsAdmin(false);
          setCheckingSession(false);
        }
        throw new Error('Credenciales incorrectas o usuario no autorizado.');
      }

      const result = await verifyAdminStatus();

      if (result.status !== 'admin') {
        try {
          await supabase.auth.signOut();
        } catch {
          // Garantizamos estado local limpio aunque falle la red al cerrar sesion
        }

        if (isMountedRef.current && requestId === authRequestSeqRef.current) {
          setSession(null);
          setIsAdmin(false);
          setAuthError(null);
          setCheckingSession(false);
        }

        if (result.status === 'error') {
          throw new Error(result.message);
        }
        throw new Error('Esta cuenta no tiene permisos de administrador para gestionar el portafolio.');
      }

      if (isMountedRef.current && requestId === authRequestSeqRef.current) {
        setSession(data.session);
        setIsAdmin(true);
        setAuthError(null);
        setCheckingSession(false);
      }
    } finally {
      signingInRef.current = false;
    }
  };

  const signOut = async () => {
    const requestId = ++authRequestSeqRef.current;
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Limpiar estado local de sesion incluso ante error de red
      }
    }

    if (isMountedRef.current && requestId === authRequestSeqRef.current) {
      setSession(null);
      setIsAdmin(false);
      setAuthError(null);
      setCheckingSession(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isAdmin,
        checkingSession,
        authError,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return ctx;
}
