import { useState } from 'react';
import { actualizarBodega, crearBodega } from '../../api/existencias';
import { useAvisos } from '../../hooks/useAvisos';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';

const CAMPOS = [
  { clave: 'codigo', etiqueta: 'Código', maxLength: 20, required: true },
  { clave: 'nombre', etiqueta: 'Nombre', maxLength: 100, required: true },
  { clave: 'region', etiqueta: 'Región', maxLength: 50, required: true },
  { clave: 'ciudad', etiqueta: 'Ciudad (opcional)', maxLength: 80 },
];

export default function ModalBodega({ bodega, onCerrar, onGuardado }) {
  const avisos = useAvisos();
  const [form, setForm] = useState(() => Object.fromEntries(
    CAMPOS.map((c) => [c.clave, bodega?.[c.clave] ?? '']),
  ));

  const guardar = async () => {
    const datos = Object.fromEntries(
      Object.entries(form).map(([clave, valor]) => [clave, valor.trim() || null]),
    );
    if (bodega) await actualizarBodega(bodega.id, { ...datos, activa: bodega.activa });
    else await crearBodega(datos);
    avisos.exito(bodega ? 'Bodega actualizada.' : 'Bodega creada.');
    onGuardado();
  };

  return (
    <FormModal
      titulo={bodega ? 'Editar bodega' : 'Nueva bodega'}
      ancho="amplio"
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      {(errores) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CAMPOS.map(({ clave, ...campo }) => (
            <Campo
              key={clave}
              {...campo}
              value={form[clave]}
              error={errores[clave]}
              onChange={(e) => setForm((f) => ({ ...f, [clave]: e.target.value }))}
            />
          ))}
        </div>
      )}
    </FormModal>
  );
}
