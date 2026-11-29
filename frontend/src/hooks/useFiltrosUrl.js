import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

const TAMANOS = [20, 50, 100];

// Filtros y paginación guardados en la URL: se conservan al recargar y se pueden enlazar.
export function useFiltrosUrl() {
  const [params, setParams] = useSearchParams();

  const leer = (clave) => params.get(clave) ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const pedido = Number(params.get('page_size'));
  const pageSize = TAMANOS.includes(pedido) ? pedido : TAMANOS[0];

  // Cualquier cambio que no sea de página vuelve a la primera.
  const cambiar = useCallback((cambios) => {
    setParams((actuales) => {
      const nuevos = new URLSearchParams(actuales);
      if (!('page' in cambios)) nuevos.delete('page');
      Object.entries(cambios).forEach(([clave, valor]) => {
        if (valor === '' || valor === null || valor === undefined) nuevos.delete(clave);
        else nuevos.set(clave, valor);
      });
      return nuevos;
    }, { replace: true });
  }, [setParams]);

  const limpiar = useCallback(() => setParams({}, { replace: true }), [setParams]);

  return { leer, page, pageSize, cambiar, limpiar, hayParametros: params.size > 0 };
}
