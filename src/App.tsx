import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Preloader } from './components/Preloader';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CatalogPage } from './pages/CatalogPage';
import { LandingPage } from './pages/LandingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { fetchPublicCatalog } from './services/catalogService';
import type { Category, Product } from './types/catalog';

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })),
);
const AdminProductFormPage = lazy(() =>
  import('./pages/admin/AdminProductFormPage').then((m) => ({ default: m.AdminProductFormPage })),
);

function hideInitialShellPreloader() {
  const shell = document.getElementById('initial-preloader');
  if (shell) {
    shell.setAttribute('data-hidden', 'true');
  }
}

function CatalogRedirect() {
  const location = useLocation();
  return <Navigate to={`/portafolio${location.search}${location.hash}`} replace />;
}

export function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [initialBootstrapping, setInitialBootstrapping] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const loadPublicData = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const data = await fetchPublicCatalog();
      setCategories(data.categories);
      setProducts(data.products);
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar el portafolio. Revisa tu conexión e intenta nuevamente.',
      );
    } finally {
      setCatalogLoading(false);
      setInitialBootstrapping(false);
      hideInitialShellPreloader();
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  return (
    <AuthProvider>
      <Preloader visible={initialBootstrapping} label="Cargando Confecciones Luna Azul..." />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <LandingPage
                categories={categories}
                products={products}
                loading={catalogLoading}
                bootstrapping={initialBootstrapping}
                error={catalogError}
                onRetry={() => void loadPublicData()}
              />
            }
          />
          <Route
            path="/servicios"
            element={
              <LandingPage
                categories={categories}
                products={products}
                loading={catalogLoading}
                bootstrapping={initialBootstrapping}
                error={catalogError}
                initialSection="servicios"
                onRetry={() => void loadPublicData()}
              />
            }
          />
          <Route
            path="/portafolio"
            element={
              <CatalogPage
                categories={categories}
                products={products}
                loading={catalogLoading}
                error={catalogError}
                onRetry={() => void loadPublicData()}
              />
            }
          />
          {/* Compatibilidad con enlaces previos a /catalogo */}
          <Route path="/catalogo" element={<CatalogRedirect />} />
          <Route path="/producto/:id" element={<ProductDetailPage cachedProducts={products} />} />

          {/* Rutas privadas de administracion (sin registro publico) */}
          <Route
            path="/admin/login"
            element={
              <Suspense fallback={<Preloader visible label="Cargando acceso administrativo..." />}>
                <AdminLoginPage />
              </Suspense>
            }
          />
          <Route element={<ProtectedRoute />}>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<Preloader visible label="Cargando panel administrativo..." />}>
                  <AdminProductsPage onCatalogMutated={() => void loadPublicData()} />
                </Suspense>
              }
            />
            <Route
              path="/admin/productos/nuevo"
              element={
                <Suspense fallback={<Preloader visible label="Cargando formulario..." />}>
                  <AdminProductFormPage onCatalogMutated={() => void loadPublicData()} />
                </Suspense>
              }
            />
            <Route
              path="/admin/productos/:id/editar"
              element={
                <Suspense fallback={<Preloader visible label="Cargando editor..." />}>
                  <AdminProductFormPage onCatalogMutated={() => void loadPublicData()} />
                </Suspense>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
