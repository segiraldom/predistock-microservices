import { useState } from 'react';
import { cambiarPassword } from '../api/auth';
import { ErrorFormulario } from '../api/errors';
import { useAvisos } from '../hooks/useAvisos';
import Campo from './ui/Campo';
import FormModal from './ui/FormModal';

// El API no exige una longitud: este mínimo solo lo aplica el frontend.
const LARGO_MINIMO = 8;

export default function ModalPassword({ onCerrar }) {
  const avisos = useAvisos();
  const [form, setForm] = useState({ actual: '', nueva: '', repetida: '' });

  const guardar = async () => {
    if (form.nueva !== form.repetida) {
      throw new ErrorFormulario('La confirmación no coincide con la contraseña nueva.');
    }
    if (form.nueva === form.actual) {
      throw new ErrorFormulario('La contraseña nueva debe ser distinta de la actual.');
    }
    await cambiarPassword(form.actual, form.nueva);
    avisos.exito('Contraseña actualizada.');
  };

  const campo = (clave) => ({
    type: 'password',
    required: true,
    value: form[clave],
    onChange: (e) => setForm((f) => ({ ...f, [clave]: e.target.value })),
  });

  return (
    <FormModal titulo="Cambiar contraseña" onGuardar={guardar} onCerrar={onCerrar}>
      <Campo etiqueta="Contraseña actual" autoComplete="current-password" {...campo('actual')} />
      <Campo
        etiqueta={`Contraseña nueva (mínimo ${LARGO_MINIMO} caracteres)`}
        autoComplete="new-password"
        minLength={LARGO_MINIMO}
        {...campo('nueva')}
      />
      <Campo etiqueta="Repetir contraseña nueva" autoComplete="new-password" {...campo('repetida')} />
    </FormModal>
  );
}
