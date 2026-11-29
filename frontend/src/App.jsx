import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AvisosProvider from './context/AvisosProvider';
import ReferenciasProvider from './context/ReferenciasProvider';
import Layout from './components/Layout';
import Login from './pages/Login';
import AnalyticsPage from './pages/AnalyticsPage';
import UsersPage from './pages/UsersPage';
import CatalogPage from './pages/CatalogPage';
import InventoryPage from './pages/InventoryPage';

function DashboardShell() {
  const { user, hasRole, loading } = useAuth();
  if (loading) return <div className="p-8 text-slate-600">Validando sesión...</div>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <ReferenciasProvider>
      <Layout>
        <Routes>
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/existencias" element={<InventoryPage />} />
          <Route path="/usuarios" element={<UsersPage />} />
          <Route path="*" element={<Navigate to={hasRole('OPERADOR_BODEGA') ? '/existencias' : '/analytics'} replace />} />
        </Routes>
      </Layout>
    </ReferenciasProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AvisosProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<DashboardShell />} />
          </Routes>
        </BrowserRouter>
      </AvisosProvider>
    </AuthProvider>
  );
}
