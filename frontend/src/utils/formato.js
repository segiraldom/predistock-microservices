const moneda = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 2, minimumFractionDigits: 0,
});
const cantidad = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });

export const formatoMoneda = (valor) => (valor === null || valor === undefined ? '—' : moneda.format(valor));
export const formatoCantidad = (valor) => (valor === null || valor === undefined ? '—' : cantidad.format(valor));
