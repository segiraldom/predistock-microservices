const moneda = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 2, minimumFractionDigits: 0,
});
const cantidad = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });

export const formatoMoneda = (valor) => (valor === null || valor === undefined ? '—' : moneda.format(valor));
export const formatoCantidad = (valor) => (valor === null || valor === undefined ? '—' : cantidad.format(valor));

const porcentaje = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 1 });
export const formatoPorcentaje = (fraccion) => porcentaje.format(fraccion);

const fechaHora = new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short' });
export const formatoFechaHora = (iso) => (iso ? fechaHora.format(new Date(iso)) : '—');

// Las fechas sin hora (AAAA-MM-DD) no pasan por Date: se interpretarían en UTC.
export const formatoFecha = (fecha) => (fecha ? fecha.split('-').reverse().join('/') : '—');

// Fecha local en formato AAAA-MM-DD, desplazada los días indicados.
export function fechaLocal(dias = 0) {
  const f = new Date();
  f.setDate(f.getDate() + dias);
  const dos = (n) => String(n).padStart(2, '0');
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
}
