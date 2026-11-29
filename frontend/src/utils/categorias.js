// Ordena la lista plana de categorías como árbol y anota la profundidad de cada una.
export function ordenarComoArbol(categorias) {
  const hijas = new Map();
  categorias.forEach((c) => {
    const padre = c.categoria_padre_id ?? null;
    if (!hijas.has(padre)) hijas.set(padre, []);
    hijas.get(padre).push(c);
  });

  const salida = [];
  const recorrer = (padre, nivel) => {
    (hijas.get(padre) ?? [])
      .toSorted((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      .forEach((c) => {
        salida.push({ ...c, nivel });
        recorrer(c.id, nivel + 1);
      });
  };
  recorrer(null, 0);
  return salida;
}
