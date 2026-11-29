import { useCallback, useMemo, useRef, useState } from 'react';
import Aviso from '../components/ui/Aviso';
import { AvisosContext } from './avisos';

const DURACION_MS = 5000; // los errores no se cierran solos

// Avisos flotantes visibles desde cualquier pantalla.
export default function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const siguienteId = useRef(0);

  const cerrar = useCallback((id) => setAvisos((a) => a.filter((x) => x.id !== id)), []);

  const mostrar = useCallback((tipo, texto) => {
    siguienteId.current += 1;
    const id = siguienteId.current;
    setAvisos((a) => [...a, { id, tipo, texto }]);
    if (tipo !== 'error') setTimeout(() => cerrar(id), DURACION_MS);
  }, [cerrar]);

  const api = useMemo(() => ({
    exito: (texto) => mostrar('exito', texto),
    error: (texto) => mostrar('error', texto),
    info: (texto) => mostrar('info', texto),
  }), [mostrar]);

  return (
    <AvisosContext.Provider value={api}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {avisos.map((a) => (
          <div key={a.id} className="rounded-md shadow-lg">
            <Aviso tipo={a.tipo} onCerrar={() => cerrar(a.id)}>{a.texto}</Aviso>
          </div>
        ))}
      </div>
    </AvisosContext.Provider>
  );
}
