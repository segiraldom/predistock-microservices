import { useState } from 'react';
import { actualizarCategoria, crearCategoria } from '../../api/catalogo';
import { useAvisos } from '../../hooks/useAvisos';
import { ordenarComoArbol } from '../../utils/categorias';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';

// La categoría y sus descendientes no pueden ser su padre.
function descendientes(categorias, id) {
  const ids = new Set([id]);
  let antes = 0;
  while (ids.size !== antes) {
    antes = ids.size;
    categorias.forEach((c) => {
      if (ids.has(c.categoria_padre_id)) ids.add(c.id);
    });
  }
  return ids;
}

// Sin `categoria` crea una nueva; `padreId` la propone como subcategoría.
export default function ModalCategoria({ categoria, padreId, categorias, onCerrar, onGuardado }) {
  const avisos = useAvisos();
  const [form, setForm] = useState(() => ({
    nombre: categoria?.nombre ?? '',
    descripcion: categoria?.descripcion ?? '',
    categoria_padre_id: String(categoria?.categoria_padre_id ?? padreId ?? ''),
  }));
  const cambiar = (cambios) => setForm((f) => ({ ...f, ...cambios }));

  const excluidas = categoria ? descendientes(categorias, categoria.id) : new Set();
  const padres = ordenarComoArbol(categorias).filter((c) => (
    !excluidas.has(c.id) && (c.activo || String(c.id) === form.categoria_padre_id)
  ));

  const guardar = async () => {
    // Al editar se envía todo: el API borra el padre y la descripción si se omiten.
    const datos = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || null,
      categoria_padre_id: form.categoria_padre_id ? Number(form.categoria_padre_id) : null,
    };
    if (categoria) await actualizarCategoria(categoria.id, datos);
    else await crearCategoria(datos);
    avisos.exito(categoria ? 'Categoría actualizada.' : 'Categoría creada.');
    onGuardado();
  };

  return (
    <FormModal
      titulo={categoria ? 'Editar categoría' : 'Nueva categoría'}
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      {(errores) => (
        <>
          <Campo
            etiqueta="Nombre"
            required
            maxLength={100}
            value={form.nombre}
            error={errores.nombre}
            onChange={(e) => cambiar({ nombre: e.target.value })}
          />
          <Campo
            etiqueta="Descripción (opcional)"
            maxLength={255}
            value={form.descripcion}
            error={errores.descripcion}
            onChange={(e) => cambiar({ descripcion: e.target.value })}
          />
          <Campo
            etiqueta="Categoría padre"
            como="select"
            value={form.categoria_padre_id}
            error={errores.categoria_padre_id}
            onChange={(e) => cambiar({ categoria_padre_id: e.target.value })}
          >
            <option value="">Ninguna (categoría principal)</option>
            {padres.map((c) => (
              <option key={c.id} value={c.id}>{`${'   '.repeat(c.nivel)}${c.nombre}`}</option>
            ))}
          </Campo>
        </>
      )}
    </FormModal>
  );
}
