import { useState } from 'react';
import { actualizarProducto, crearProducto } from '../../api/catalogo';
import { useAvisos } from '../../hooks/useAvisos';
import { useReferencia } from '../../hooks/useReferencia';
import { ordenarComoArbol } from '../../utils/categorias';
import Campo from '../ui/Campo';
import Casilla from '../ui/Casilla';
import FormModal from '../ui/FormModal';

export default function ModalProducto({ producto, onCerrar, onGuardado }) {
  const categorias = useReferencia('categorias');
  const unidades = useReferencia('unidades');
  const avisos = useAvisos();
  const [form, setForm] = useState(() => ({
    codigo: producto?.codigo ?? '',
    nombre: producto?.nombre ?? '',
    descripcion: producto?.descripcion ?? '',
    categoria_id: String(producto?.categoria_id ?? ''),
    unidad_medida_id: String(producto?.unidad_medida_id ?? ''),
    precio_venta: String(producto?.precio_venta ?? ''),
    costo: String(producto?.costo ?? ''),
    es_perecedero: producto?.es_perecedero ?? false,
  }));
  const cambiar = (cambios) => setForm((f) => ({ ...f, ...cambios }));

  // La categoría actual puede estar inactiva (producto dado de baja): se conserva como opción.
  const categoriaAusente = form.categoria_id && !categorias.cargando
    && !categorias.porId.has(Number(form.categoria_id));

  const guardar = async () => {
    const datos = {
      ...form,
      codigo: form.codigo.trim(),
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || null,
      categoria_id: Number(form.categoria_id),
      unidad_medida_id: Number(form.unidad_medida_id),
    };
    if (producto) await actualizarProducto(producto.id, datos);
    else await crearProducto(datos);
    avisos.exito(producto ? 'Producto actualizado.' : 'Producto creado.');
    onGuardado();
  };

  // Propiedades comunes de cada campo, con el error que devuelva el API.
  const campo = (clave, errores) => ({
    value: form[clave],
    error: errores[clave],
    onChange: (e) => cambiar({ [clave]: e.target.value }),
  });

  return (
    <FormModal
      titulo={producto ? 'Editar producto' : 'Nuevo producto'}
      ancho="amplio"
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      {(errores) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta="Código" required maxLength={30} {...campo('codigo', errores)} />
          <Campo etiqueta="Nombre" required maxLength={150} {...campo('nombre', errores)} />
          <Campo
            etiqueta="Categoría"
            como="select"
            required
            {...campo('categoria_id', errores)}
            error={errores.categoria_id ?? categorias.error?.mensaje}
          >
            <option value="">{categorias.cargando ? 'Cargando...' : 'Seleccione'}</option>
            {categoriaAusente && <option value={form.categoria_id}>Categoría inactiva</option>}
            {ordenarComoArbol(categorias.lista).map((c) => (
              <option key={c.id} value={c.id}>{`${'   '.repeat(c.nivel)}${c.nombre}`}</option>
            ))}
          </Campo>
          <Campo
            etiqueta="Unidad de medida"
            como="select"
            required
            {...campo('unidad_medida_id', errores)}
            error={errores.unidad_medida_id ?? unidades.error?.mensaje}
          >
            <option value="">{unidades.cargando ? 'Cargando...' : 'Seleccione'}</option>
            {unidades.lista.map((u) => <option key={u.id} value={u.id}>{u.nombre} ({u.codigo})</option>)}
          </Campo>
          <Campo etiqueta="Precio de venta" type="number" required min="0" step="0.01" {...campo('precio_venta', errores)} />
          <Campo etiqueta="Costo" type="number" required min="0" step="0.01" {...campo('costo', errores)} />
          <Campo
            etiqueta="Descripción (opcional)"
            como="textarea"
            rows={3}
            className="sm:col-span-2"
            {...campo('descripcion', errores)}
          />
          <Casilla
            etiqueta="Es perecedero (maneja lotes y fecha de vencimiento)"
            className="sm:col-span-2"
            checked={form.es_perecedero}
            onChange={(e) => cambiar({ es_perecedero: e.target.checked })}
          />
        </div>
      )}
    </FormModal>
  );
}
