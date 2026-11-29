import { useAuth } from '../context/AuthContext';

// Qué puede hacer el usuario en existencias. El API vuelve a validar cada operación.
export function usePermisos() {
  const { user, hasRole } = useAuth();
  const esAdmin = hasRole('ADMIN');
  const esOperador = hasRole('OPERADOR_BODEGA');
  const bodegaPropia = esOperador ? user.bodega_id ?? null : null;

  return {
    usuarioId: user.id,
    esAdmin,
    // Un operador sin bodega asignada no puede registrar nada.
    puedeOperar: esAdmin || bodegaPropia !== null,
    bodegaPropia,
    // El operador solo registra operaciones en su bodega asignada.
    puedeOperarEn: (bodegaId) => esAdmin || (esOperador && bodegaPropia === bodegaId),
  };
}
