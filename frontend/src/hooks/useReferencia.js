import { useCallback, useContext, useMemo } from 'react';
import { ReferenciasContext } from '../context/referencias';
import { useConsulta } from './useConsulta';

const VACIA = [];

// nombre: 'bodegas' | 'productos' | 'categorias' | 'proveedores' | 'unidades'
export function useReferencia(nombre) {
  const { pedir, invalidar, versiones } = useContext(ReferenciasContext);
  const version = versiones[nombre] ?? 0;

  const consulta = useCallback(() => pedir(nombre, version), [pedir, nombre, version]);
  const { datos, error, cargando, recargar: reintentar } = useConsulta(consulta);

  const lista = datos ?? VACIA;
  const porId = useMemo(() => new Map(lista.map((item) => [item.id, item])), [lista]);
  const recargar = useCallback(() => {
    invalidar(nombre);
    reintentar();
  }, [invalidar, nombre, reintentar]);

  return { lista, porId, cargando, error, recargar };
}
