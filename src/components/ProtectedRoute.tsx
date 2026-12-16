import { Navigate, Outlet } from 'react-router-dom';
import { Preloader } from './Preloader';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { session, isAdmin, checkingSession } = useAuth();

  if (checkingSession) {
    return <Preloader visible label="Verificando acceso administrativo..." />;
  }

  if (!session || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
