import { useState } from 'react';
import { actualizarProveedor, crearProveedor } from '../../api/catalogo';
import { useAvisos } from '../../hooks/useAvisos';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';

const CAMPOS = [
  { clave: 'nit', etiqueta: 'NIT', maxLength: 20, required: true },
  { clave: 'razon_social', etiqueta: 'Razón social', maxLength: 150, required: true },
  { clave: 'telefono', etiqueta: 'Teléfono (opcional)', maxLength: 20, type: 'tel' },
  { clave: 'email', etiqueta: 'Correo (opcional)', maxLength: 100, type: 'email' },
  { clave: 'ciudad', etiqueta: 'Ciudad (opcional)', maxLength: 80 },
];

export default function ModalProveedor({ proveedor, onCerrar, onGuardado }) {
  const avisos = useAvisos();
  const [form, setForm] = useState(() => Object.fromEntries(
    CAMPOS.map((c) => [c.clave, proveedor?.[c.clave] ?? '']),
  ));

  const guardar = async () => {
    const datos = Object.fromEntries(
      Object.entries(form).map(([clave, valor]) => [clave, valor.trim() || null]),
    );
    if (proveedor) await actualizarProveedor(proveedor.id, datos);
    else await crearProveedor(datos);
    avisos.exito(proveedor ? 'Proveedor actualizado.' : 'Proveedor creado.');
    onGuardado();
  };

  return (
    <FormModal
      titulo={proveedor ? 'Editar proveedor' : 'Nuevo proveedor'}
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
