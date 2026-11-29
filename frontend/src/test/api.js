import gatewayClient from '../api/gatewayClient';

export const BODEGAS = [
  { id: 1, codigo: 'B1', nombre: 'Bodega Principal', region: 'Centro', ciudad: 'Bogotá', activa: true },
  { id: 2, codigo: 'B2', nombre: 'Bodega Menor', region: 'Occidente', ciudad: 'Cali', activa: true },
  { id: 3, codigo: 'B3', nombre: 'Bodega Intermedia', region: 'Antioquia', ciudad: null, activa: true },
];

export const PRODUCTOS = [
  { id: 10, codigo: 'ARR', nombre: 'Arroz', es_perecedero: false },
  { id: 11, codigo: 'LEC', nombre: 'Leche', es_perecedero: true },
];

// Un registro de stock como lo entrega existencias.
export const existencia = (id, bodegaId, productoId, cantidad) => ({
  id, bodega_id: bodegaId, producto_id: productoId, cantidad, stock_minimo: 0, stock_maximo: null,
});

// Respuesta de error del gateway o de un microservicio.
export const errorApi = (status, data) => () => Promise.reject(
  Object.assign(new Error(`HTTP ${status}`), { response: { status, data } }),
);

const BASICAS = {
  'GET /existencias/bodegas': BODEGAS,
  'GET /catalogo/productos': { results: PRODUCTOS, total: PRODUCTOS.length, page: 1 },
};

// rutas: { 'MÉTODO /ruta': datos | (cuerpoOParametros) => datos }
export function simularApi(rutas = {}) {
  const tabla = { ...BASICAS, ...rutas };
  ['get', 'post', 'put', 'patch', 'delete'].forEach((metodo) => {
    gatewayClient[metodo].mockImplementation(async (url, segundo) => {
      const clave = `${metodo.toUpperCase()} ${url}`;
      if (!(clave in tabla)) throw new Error(`Petición no simulada: ${clave}`);
      const respuesta = tabla[clave];
      const entrada = metodo === 'get' ? segundo?.params : segundo;
      const data = typeof respuesta === 'function' ? await respuesta(entrada) : respuesta;
      return { data, headers: {} };
    });
  });
  return gatewayClient;
}
