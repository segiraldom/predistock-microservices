// Operaciones de ms-existencias a través del gateway.
import gatewayClient from './gatewayClient';
import { limpiarParams, paginaDesdeLista } from './paginacion';

const datos = (r) => r.data;
const get = (url, params) => gatewayClient.get(url, { params: limpiarParams(params) }).then(datos);
const post = (url, cuerpo) => gatewayClient.post(url, cuerpo).then(datos);
const put = (url, cuerpo) => gatewayClient.put(url, cuerpo).then(datos);
const patch = (url, cuerpo) => gatewayClient.patch(url, cuerpo).then(datos);

const BASE = '/existencias';

async function getPaginado(url, params = {}) {
  const page = params.page ?? 1;
  const pageSize = params.page_size ?? 20;
  const respuesta = await gatewayClient.get(url, {
    params: limpiarParams({ ...params, page, page_size: pageSize }),
  });
  return paginaDesdeLista(respuesta, page, pageSize);
}

// Bodegas. Filtros: region, activa.
export const listarBodegas = (params) => get(`${BASE}/bodegas`, params);
export const obtenerBodega = (id) => get(`${BASE}/bodegas/${id}`);
export const crearBodega = (bodega) => post(`${BASE}/bodegas`, bodega);
export const actualizarBodega = (id, bodega) => put(`${BASE}/bodegas/${id}`, bodega);

// Stock. Filtros: bodega_id, producto_id, bajo_minimo, page, page_size.
export const listarStock = (params) => getPaginado(`${BASE}/stock`, params);
export const registrarEnBodega = (existencia) => post(`${BASE}/stock`, existencia);
export const actualizarUmbral = (id, umbral) => put(`${BASE}/stock/${id}/umbral`, umbral);

// Kardex. Filtros: producto_id, bodega_id, usuario_id, tipo, desde, hasta, page, page_size.
export const listarMovimientos = (params) => getPaginado(`${BASE}/movimientos`, params);
export const registrarMovimiento = (movimiento) => post(`${BASE}/movimientos`, movimiento);

// Lotes. Filtros: producto_id, bodega_id, vence_antes_de, con_saldo.
export const listarLotes = (params) => get(`${BASE}/lotes`, params);
export const corregirLote = (id, cambios) => patch(`${BASE}/lotes/${id}`, cambios);

// Órdenes de compra. Filtros: estado, proveedor_id, bodega_id.
export const listarOrdenes = (params) => get(`${BASE}/ordenes-compra`, params);
export const obtenerOrden = (id) => get(`${BASE}/ordenes-compra/${id}`);
export const crearOrden = (orden) => post(`${BASE}/ordenes-compra`, orden);
export const cancelarOrden = (id) => patch(`${BASE}/ordenes-compra/${id}/estado`, { estado: 'CANCELADA' });
export const recibirOrden = (id, lineas) => post(`${BASE}/ordenes-compra/${id}/recepciones`, { lineas });

// Traslados. Filtros: bodega_origen_id, bodega_destino_id, desde, hasta.
export const listarTraslados = (params) => get(`${BASE}/traslados`, params);
export const obtenerTraslado = (id) => get(`${BASE}/traslados/${id}`);
export const crearTraslado = (traslado) => post(`${BASE}/traslados`, traslado);

// Devoluciones. Filtros: tipo, bodega_id, proveedor_id.
export const listarDevoluciones = (params) => get(`${BASE}/devoluciones`, params);
export const obtenerDevolucion = (id) => get(`${BASE}/devoluciones/${id}`);
export const crearDevolucion = (devolucion) => post(`${BASE}/devoluciones`, devolucion);

// Reportes. La rotación exige desde y hasta (AAAA-MM-DD).
export const reporteExistencias = (params) => get(`${BASE}/reportes/existencias`, params);
export const reporteValorizacion = (params) => get(`${BASE}/reportes/valorizacion`, params);
export const reporteRotacion = (params) => get(`${BASE}/reportes/rotacion`, params);
