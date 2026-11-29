// Estado de un registro de stock frente a sus umbrales (misma regla que los reportes del API).
export function estadoDeStock({ cantidad, stock_maximo: maximo, bajo_minimo: bajoMinimo }) {
  if (bajoMinimo) return { texto: 'Bajo mínimo', tono: 'rojo' };
  if (maximo !== null && maximo !== undefined && cantidad > maximo) {
    return { texto: 'Sobrestock', tono: 'ambar' };
  }
  return { texto: 'Normal', tono: 'verde' };
}
