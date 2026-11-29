// Operaciones de ms-catalogo a través del gateway.
import gatewayClient from './gatewayClient';
import { limpiarParams, recorrerPaginas } from './paginacion';

const datos = (r) => r.data;
const get = (url, params) => gatewayClient.get(url, { params: limpiarParams(params) }).then(datos);
const post = (url, cuerpo) => gatewayClient.post(url, cuerpo).then(datos);
const put = (url, cuerpo) => gatewayClient.put(url, cuerpo).then(datos);
const borrar = (url) => gatewayClient.delete(url).then(datos);

const BASE = '/catalogo';

// Productos. Filtros: nombre, codigo, categoria_id, proveedor_id, activo, page, page_size.
export async function listarProductos(params = {}) {
  const pageSize = params.page_size ?? 20;
  const r = await get(`${BASE}/productos`, params);
  return {
    items: r.results,
    total: r.total,
    page: r.page,
    pageSize,
    hayMas: r.page * pageSize < r.total,
  };
}
export const listarTodosLosProductos = (filtros) =>
  recorrerPaginas((pagina) => listarProductos({ ...filtros, ...pagina }));
export const obtenerProducto = (id) => get(`${BASE}/productos/${id}`);
export const crearProducto = (producto) => post(`${BASE}/productos`, producto);
export const actualizarProducto = (id, producto) => put(`${BASE}/productos/${id}`, producto);
export const darDeBajaProducto = (id) => borrar(`${BASE}/productos/${id}`);

// Proveedores de un producto
export const asociarProveedor = (productoId, asociacion) =>
  post(`${BASE}/productos/${productoId}/proveedores`, asociacion);
export const actualizarAsociacion = (productoId, proveedorId, asociacion) =>
  put(`${BASE}/productos/${productoId}/proveedores/${proveedorId}`, asociacion);
export const quitarProveedor = (productoId, proveedorId) =>
  borrar(`${BASE}/productos/${productoId}/proveedores/${proveedorId}`);

// Categorías. El API entrega un nivel por petición (padre_id).
export const listarCategorias = (params) => get(`${BASE}/categorias`, params);
export async function listarArbolDeCategorias() {
  const todas = [];
  let nivel = await listarCategorias();
  while (nivel.length > 0) {
    todas.push(...nivel);
    const hijas = await Promise.all(nivel.map((c) => listarCategorias({ padre_id: c.id })));
    nivel = hijas.flat();
  }
  return todas;
}
export const crearCategoria = (categoria) => post(`${BASE}/categorias`, categoria);
export const actualizarCategoria = (id, categoria) => put(`${BASE}/categorias/${id}`, categoria);
export const darDeBajaCategoria = (id) => borrar(`${BASE}/categorias/${id}`);

// Proveedores. Filtros: razon_social, nit, activo.
export const listarProveedores = (params) => get(`${BASE}/proveedores`, params);
export const obtenerProveedor = (id) => get(`${BASE}/proveedores/${id}`);
export const crearProveedor = (proveedor) => post(`${BASE}/proveedores`, proveedor);
export const actualizarProveedor = (id, proveedor) => put(`${BASE}/proveedores/${id}`, proveedor);
export const darDeBajaProveedor = (id) => borrar(`${BASE}/proveedores/${id}`);

// Unidades de medida
export const listarUnidades = () => get(`${BASE}/unidades-medida`);
export const crearUnidad = (unidad) => post(`${BASE}/unidades-medida`, unidad);
export const actualizarUnidad = (id, unidad) => put(`${BASE}/unidades-medida/${id}`, unidad);
export const eliminarUnidad = (id) => borrar(`${BASE}/unidades-medida/${id}`);

// Árbol completo, con activas e inactivas, para administrarlo.
export async function listarCategoriasConInactivas() {
  const nivelDe = async (padreId) => {
    const listas = await Promise.all([true, false].map(
      (activo) => listarCategorias({ padre_id: padreId, activo }),
    ));
    return listas.flat();
  };
  const todas = [];
  let nivel = await nivelDe(undefined);
  while (nivel.length > 0) {
    todas.push(...nivel);
    const hijas = await Promise.all(nivel.map((c) => nivelDe(c.id)));
    nivel = hijas.flat();
  }
  return todas;
}
