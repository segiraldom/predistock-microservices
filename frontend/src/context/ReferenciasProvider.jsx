import { useCallback, useMemo, useRef, useState } from 'react';
import {
  listarArbolDeCategorias, listarProveedores, listarTodosLosProductos, listarUnidades,
} from '../api/catalogo';
import { listarBodegas } from '../api/existencias';
import { ReferenciasContext } from './referencias';

// Listas de consulta que varias pantallas necesitan. Solo traen registros activos.
const CARGADORES = {
  bodegas: () => listarBodegas(),
  productos: () => listarTodosLosProductos(),
  categorias: () => listarArbolDeCategorias(),
  proveedores: () => listarProveedores(),
  unidades: () => listarUnidades(),
};

// Cada lista se pide la primera vez que se usa y se reutiliza durante la sesión.
export default function ReferenciasProvider({ children }) {
  const cache = useRef(new Map());
  const [versiones, setVersiones] = useState({});

  const pedir = useCallback((nombre, version) => {
    const clave = `${nombre}:${version}`;
    if (!cache.current.has(clave)) {
      const promesa = CARGADORES[nombre]().catch((error) => {
        cache.current.delete(clave); // un fallo no se guarda: se puede reintentar
        throw error;
      });
      cache.current.set(clave, promesa);
    }
    return cache.current.get(clave);
  }, []);

  // Llamar después de crear, editar o dar de baja un registro de la lista.
  const invalidar = useCallback((nombre) => {
    setVersiones((v) => ({ ...v, [nombre]: (v[nombre] ?? 0) + 1 }));
  }, []);

  const valor = useMemo(() => ({ pedir, invalidar, versiones }), [pedir, invalidar, versiones]);

  return <ReferenciasContext.Provider value={valor}>{children}</ReferenciasContext.Provider>;
}
