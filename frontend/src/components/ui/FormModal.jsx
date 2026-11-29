import { useState } from 'react';
import { leerError } from '../../api/errors';
import Aviso from './Aviso';
import Boton from './Boton';
import Modal from './Modal';

// Formulario en ventana modal. `children` puede ser una función que recibe los errores
// por campo del API: {(errores) => <Campo etiqueta="Nombre" error={errores.nombre} ... />}
export default function FormModal({
  titulo, textoGuardar = 'Guardar', ancho, onGuardar, onCerrar, children,
}) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await onGuardar();
      onCerrar();
    } catch (err) {
      setError(leerError(err));
      setEnviando(false);
    }
  };

  const errores = error?.campos ?? {};

  return (
    <Modal titulo={titulo} ancho={ancho} onCerrar={onCerrar} bloqueado={enviando}>
      <form onSubmit={enviar} className="space-y-4">
        {typeof children === 'function' ? children(errores) : children}
        {error && <Aviso>{error.mensaje}</Aviso>}
        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar} disabled={enviando}>Cancelar</Boton>
          <Boton type="submit" disabled={enviando}>
            {enviando ? 'Guardando...' : textoGuardar}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
