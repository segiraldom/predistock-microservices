import { useCallback, useEffect, useState } from 'react';
import { leerError } from '../api/errors';

// Ejecuta una consulta y expone su estado. `consulta` debe ser estable (useCallback):
// cada vez que cambia se vuelve a pedir, y las respuestas atrasadas se descartan.
// Mientras llega la nueva respuesta se conservan los datos anteriores.
export function useConsulta(consulta) {
  const [version, setVersion] = useState(0);
  const [resultado, setResultado] = useState({
    consulta: null, version: -1, datos: null, error: null,
  });

  useEffect(() => {
    let vigente = true;
    consulta()
      .then((datos) => {
        if (vigente) setResultado({ consulta, version, datos, error: null });
      })
      .catch((e) => {
        if (vigente) setResultado({ consulta, version, datos: null, error: leerError(e) });
      });
    return () => { vigente = false; };
  }, [consulta, version]);

  const cargando = resultado.consulta !== consulta || resultado.version !== version;
  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  return {
    datos: resultado.datos,
    error: cargando ? null : resultado.error,
    cargando,
    recargar,
  };
}
