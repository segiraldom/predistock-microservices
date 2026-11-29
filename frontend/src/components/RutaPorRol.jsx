import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Solo deja pasar a los roles indicados; los demás vuelven al inicio. El gateway valida
// de nuevo cada petición: esto evita dibujar pantallas que no van a funcionar.
export default function RutaPorRol({ roles }) {
  const { hasRole } = useAuth();
  return hasRole(...roles) ? <Outlet /> : <Navigate to="/" replace />;
}
