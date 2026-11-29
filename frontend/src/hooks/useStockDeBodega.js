import { useCallback, useMemo } from 'react';
import { listarStock } from '../api/existencias';
import { recorrerPaginas } from '../api/paginacion';
import { useConsulta } from './useConsulta';

const VACIO = [];

// Productos registrados en una bodega, con su saldo disponible.
export function useStockDeBodega(bodegaId) {
  const consulta = useCallback(
    async () => {
      if (!bodegaId) return { bodegaId, items: VACIO };
      const items = await recorrerPaginas((p) => listarStock({ ...p, bodega_id: bodegaId }));
      return { bodegaId, items };
    },
    [bodegaId],
  );
  const { datos, cargando, error, recargar } = useConsulta(consulta);

  // Al cambiar de bodega no se muestran los productos de la anterior.
  const items = datos?.bodegaId === bodegaId ? datos.items : VACIO;
  const porProducto = useMemo(() => new Map(items.map((e) => [e.producto_id, e])), [items]);

  return { items, porProducto, cargando, error, recargar };
}
