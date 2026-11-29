export const TAMANO_MAXIMO = 100; // límite de page_size en catálogo y existencias

// Quita los filtros vacíos para no enviar "?bodega_id=" al API.
export function limpiarParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );
}

// Existencias devuelve una lista y el total en X-Total-Count. Hoy el gateway no expone esa
// cabecera al navegador, así que sin total se asume que una página llena tiene siguiente.
export function paginaDesdeLista(respuesta, page, pageSize) {
  const items = respuesta.data;
  const cabecera = respuesta.headers?.['x-total-count'];
  const total = cabecera === undefined ? null : Number(cabecera);
  const hayMas = total === null ? items.length === pageSize : page * pageSize < total;
  return { items, total, page, pageSize, hayMas };
}

// Recorre todas las páginas de un listado paginado.
export async function recorrerPaginas(pedirPagina) {
  const todos = [];
  for (let page = 1; ; page += 1) {
    const { items, hayMas } = await pedirPagina({ page, page_size: TAMANO_MAXIMO });
    todos.push(...items);
    if (!hayMas || items.length === 0) return todos;
  }
}
