import { useRef, useState } from 'react';

// Filas editables del detalle de un documento. Cada fila lleva una `clave` estable.
export function useLineas(vacia) {
  const siguiente = useRef(1);
  const [lineas, setLineas] = useState([{ ...vacia, clave: 0 }]);

  return {
    lineas,
    agregar: () => {
      const clave = siguiente.current;
      siguiente.current += 1;
      setLineas((l) => [...l, { ...vacia, clave }]);
    },
    quitar: (clave) => setLineas((l) => l.filter((x) => x.clave !== clave)),
    cambiar: (clave, cambios) => setLineas(
      (l) => l.map((x) => (x.clave === clave ? { ...x, ...cambios } : x)),
    ),
    reiniciar: () => setLineas([{ ...vacia, clave: 0 }]),
  };
}
