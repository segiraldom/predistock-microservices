import { useState } from 'react';
import { leerError } from '../../api/errors';
import Aviso from './Aviso';
import Boton from './Boton';
import Modal from './Modal';

// onConfirmar puede ser asíncrona; si falla, el error se muestra y la ventana sigue abierta.
export default function ConfirmDialog({
  titulo, mensaje, textoConfirmar = 'Confirmar', peligro = false, onConfirmar, onCerrar,
}) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const confirmar = async () => {
    setEnviando(true);
    setError('');
    try {
      await onConfirmar();
      onCerrar();
    } catch (e) {
      setError(leerError(e).mensaje);
      setEnviando(false);
    }
  };

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} bloqueado={enviando}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">{mensaje}</p>
        {error && <Aviso>{error}</Aviso>}
        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar} disabled={enviando}>Cancelar</Boton>
          <Boton variante={peligro ? 'peligro' : 'primario'} onClick={confirmar} disabled={enviando}>
            {enviando ? 'Procesando...' : textoConfirmar}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}
