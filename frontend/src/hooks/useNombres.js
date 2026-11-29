import { useReferencia } from './useReferencia';

// Traduce los ids que devuelve existencias a nombres. Si el registro está inactivo
// o la lista aún no llega, muestra el id.
export function useNombres() {
  const bodegas = useReferencia('bodegas');
  const productos = useReferencia('productos');

  return {
    bodegas,
    productos,
    bodega: (id) => bodegas.porId.get(id)?.nombre ?? `Bodega #${id}`,
    producto: (id) => productos.porId.get(id)?.nombre ?? `Producto #${id}`,
    esPerecedero: (id) => Boolean(productos.porId.get(id)?.es_perecedero),
  };
}
