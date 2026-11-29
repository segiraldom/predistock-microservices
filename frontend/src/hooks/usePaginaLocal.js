// Pagina en el navegador los listados que el API entrega completos.
export function usePaginaLocal(filas, { page, pageSize, cambiar }) {
  const total = filas.length;
  const ultima = Math.max(1, Math.ceil(total / pageSize));
  const actual = Math.min(page, ultima);
  const visibles = filas.slice((actual - 1) * pageSize, actual * pageSize);

  return {
    visibles,
    paginacion: {
      page: actual,
      pageSize,
      cantidad: visibles.length,
      total,
      hayMas: actual < ultima,
      onPagina: (p) => cambiar({ page: p }),
      onTamano: (t) => cambiar({ page_size: t }),
    },
  };
}
