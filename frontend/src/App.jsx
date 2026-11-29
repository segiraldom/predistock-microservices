import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AvisosProvider from './context/AvisosProvider';
import ReferenciasProvider from './context/ReferenciasProvider';
import Layout from './components/Layout';
import RutaPorRol from './components/RutaPorRol';
import Login from './pages/Login';
import AnalyticsPage from './pages/AnalyticsPage';
import UsersPage from './pages/UsersPage';
import CatalogPage from './pages/CatalogPage';
import InventoryPage from './pages/InventoryPage';
import SeccionExistencias from './pages/existencias/SeccionExistencias';
import MovimientosPage from './pages/existencias/MovimientosPage';
import TrasladosPage from './pages/existencias/TrasladosPage';
import OrdenesPage from './pages/existencias/OrdenesPage';
import DevolucionesPage from './pages/existencias/DevolucionesPage';
import LotesPage from './pages/existencias/LotesPage';
import BodegasPage from './pages/existencias/BodegasPage';
import ReportesPage from './pages/existencias/ReportesPage';
import SeccionCatalogo from './pages/catalogo/SeccionCatalogo';
import CategoriasPage from './pages/catalogo/CategoriasPage';
import ProveedoresPage from './pages/catalogo/ProveedoresPage';
import UnidadesPage from './pages/catalogo/UnidadesPage';

function DashboardShell() {
  const { user, hasRole, loading } = useAuth();
  if (loading) return <div className="p-8 text-slate-600">Validando sesión...</div>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <ReferenciasProvider>
      <Layout>
        <Routes>
          <Route element={<RutaPorRol roles={['ADMIN', 'ANALISTA']} />}>
            <Route path="/analytics" element={<AnalyticsPage />} />
          </Route>
          <Route path="/catalogo" element={<SeccionCatalogo />}>
            <Route index element={<CatalogPage />} />
            <Route path="categorias" element={<CategoriasPage />} />
            <Route path="proveedores" element={<ProveedoresPage />} />
            <Route path="unidades" element={<UnidadesPage />} />
          </Route>
          <Route path="/existencias" element={<SeccionExistencias />}>
            <Route index element={<InventoryPage />} />
            <Route path="movimientos" element={<MovimientosPage />} />
            <Route path="traslados" element={<TrasladosPage />} />
            <Route path="ordenes" element={<OrdenesPage />} />
            <Route path="devoluciones" element={<DevolucionesPage />} />
            <Route path="lotes" element={<LotesPage />} />
            <Route path="bodegas" element={<BodegasPage />} />
            <Route path="reportes" element={<ReportesPage />} />
          </Route>
          <Route element={<RutaPorRol roles={['ADMIN']} />}>
            <Route path="/usuarios" element={<UsersPage />} />
          </Route>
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
