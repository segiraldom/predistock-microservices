// Estados con los que analítica clasifica cada sugerencia al entrenar.
export const ESTADOS_SUGERENCIA = {
  RIESGO_QUIEBRE: { texto: 'Riesgo de quiebre', tono: 'rojo' },
  SOBRESTOCK: { texto: 'Sobrestock', tono: 'ambar' },
  OPTIMO: { texto: 'Óptimo', tono: 'verde' },
};

export const estadoDeSugerencia = (status) => (
  ESTADOS_SUGERENCIA[status] ?? { texto: status ?? 'Sin estado', tono: 'gris' }
);

const redondear = (n) => Math.round(n * 1000) / 1000;

// Cuánto habría que trasladar según el stock real de hoy, que puede diferir del que usó
// analítica. Devuelve null si el estado no pide traslado o el stock ya no lo justifica.
export function ajusteSugerido({ status, optimal_stock: optimo }, actual) {
  if (status === 'RIESGO_QUIEBRE' && actual < optimo) {
    return { tipo: 'faltante', cantidad: redondear(optimo - actual) };
  }
  if (status === 'SOBRESTOCK' && actual > optimo) {
    return { tipo: 'excedente', cantidad: redondear(actual - optimo) };
  }
  return null;
}
