// Textos de los tipos de movimiento del kardex y de los estados de documentos.
export const TIPOS_MOVIMIENTO = {
  ENTRADA: { texto: 'Entrada', entra: true },
  SALIDA: { texto: 'Salida', entra: false },
  AJUSTE_ENTRADA: { texto: 'Ajuste de entrada', entra: true },
  AJUSTE_SALIDA: { texto: 'Ajuste de salida', entra: false },
  TRASLADO_ENTRADA: { texto: 'Traslado (entrada)', entra: true },
  TRASLADO_SALIDA: { texto: 'Traslado (salida)', entra: false },
  DEVOLUCION_CLIENTE: { texto: 'Devolución de cliente', entra: true },
  DEVOLUCION_PROVEEDOR: { texto: 'Devolución a proveedor', entra: false },
};

export const TIPOS_MANUALES = ['ENTRADA', 'SALIDA', 'AJUSTE_ENTRADA', 'AJUSTE_SALIDA'];

export const ESTADOS_ORDEN = {
  PENDIENTE: { texto: 'Pendiente', tono: 'ambar' },
  PARCIAL: { texto: 'Parcial', tono: 'ambar' },
  RECIBIDA: { texto: 'Recibida', tono: 'verde' },
  CANCELADA: { texto: 'Cancelada', tono: 'gris' },
};

export const TIPOS_DEVOLUCION = { CLIENTE: 'De cliente', PROVEEDOR: 'A proveedor' };
export const CONDICIONES = { APTO: 'Apto', AVERIADO: 'Averiado' };

// Cantidad que falta por recibir en una línea de orden (3 decimales, como el API).
export const pendienteDe = (linea) => Math.max(
  0,
  Math.round((Number(linea.cantidad_solicitada) - Number(linea.cantidad_recibida)) * 1000) / 1000,
);
