import { fechaLocal } from './formato';

const DIA_MS = 86400000;
const DIAS_POR_VENCER = 30;

// Un lote vence al terminar su fecha: el API considera vencidos los anteriores a hoy.
export function estadoDeLote({ fecha_vencimiento: vence }) {
  const dias = Math.round((Date.parse(vence) - Date.parse(fechaLocal())) / DIA_MS);
  if (dias < 0) return { texto: 'Vencido', tono: 'rojo', vencido: true };
  let texto = `Vence en ${dias} días`;
  if (dias === 0) texto = 'Vence hoy';
  if (dias === 1) texto = 'Vence mañana';
  return { texto, tono: dias <= DIAS_POR_VENCER ? 'ambar' : 'verde', vencido: false };
}

// Estado de un registro de stock frente a sus umbrales (misma regla que los reportes del API).
export function estadoDeStock({ cantidad, stock_maximo: maximo, bajo_minimo: bajoMinimo }) {
  if (bajoMinimo) return { texto: 'Bajo mínimo', tono: 'rojo' };
  if (maximo !== null && maximo !== undefined && cantidad > maximo) {
    return { texto: 'Sobrestock', tono: 'ambar' };
  }
  return { texto: 'Normal', tono: 'verde' };
}
