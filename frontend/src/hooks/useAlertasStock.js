import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { listarStock } from '../api/existencias';
import { recorrerPaginas } from '../api/paginacion';
import { useAuth } from '../context/AuthContext';
import { EVENTO_STOCK } from '../utils/eventos';
import { useConsulta } from './useConsulta';

const REFRESCO_MS = 60000;

// Productos por debajo de su stock mínimo. El operador solo ve los de su bodega.
// Se actualiza al cambiar de sección, tras registrar una operación y cada minuto.
export function useAlertasStock() {
  const { user, hasRole } = useAuth();
  const { pathname } = useLocation();
  const bodegaId = hasRole('OPERADOR_BODEGA') ? user.bodega_id ?? '' : '';

  const consulta = useCallback(
    async () => {
      const items = await recorrerPaginas((pagina) => listarStock({
        ...pagina, bajo_minimo: 'true', bodega_id: bodegaId,
      }));
      return { cantidad: items.length, pathname };
    },
    [bodegaId, pathname],
  );
  const { datos, error, recargar } = useConsulta(consulta);

  useEffect(() => {
    const intervalo = setInterval(recargar, REFRESCO_MS);
    window.addEventListener(EVENTO_STOCK, recargar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener(EVENTO_STOCK, recargar);
    };
  }, [recargar]);

  const filtros = new URLSearchParams({ bajo_minimo: 'true' });
  if (bodegaId !== '') filtros.set('bodega_id', bodegaId);

  return {
    cantidad: datos?.cantidad ?? null, // null: aún no se sabe
    fallo: Boolean(error),
    enlace: `/existencias?${filtros}`,
  };
}
