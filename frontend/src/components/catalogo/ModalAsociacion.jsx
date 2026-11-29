import { useState } from 'react';
import { actualizarAsociacion, asociarProveedor } from '../../api/catalogo';
import { useAvisos } from '../../hooks/useAvisos';
import { useReferencia } from '../../hooks/useReferencia';
import Campo from '../ui/Campo';
import Casilla from '../ui/Casilla';
import FormModal from '../ui/FormModal';

// Asocia un proveedor a un producto o, con `asociacion`, cambia su precio y principal.
export default function ModalAsociacion({ producto, asociacion, onCerrar, onGuardado }) {
  const proveedores = useReferencia('proveedores');
  const avisos = useAvisos();
  const [proveedor, setProveedor] = useState('');
  const [precio, setPrecio] = useState(String(asociacion?.precio_compra ?? producto.costo ?? ''));
  const [principal, setPrincipal] = useState(asociacion?.es_principal ?? false);

  const asociados = new Set((producto.proveedores ?? []).map((p) => p.proveedor_id));
  const disponibles = proveedores.lista.filter((p) => !asociados.has(p.id));

  const guardar = async () => {
    const datos = { precio_compra: precio, es_principal: principal };
    if (asociacion) {
      await actualizarAsociacion(producto.id, asociacion.proveedor_id, datos);
    } else {
      await asociarProveedor(producto.id, { ...datos, proveedor_id: Number(proveedor) });
    }
    avisos.exito(asociacion ? 'Asociación actualizada.' : 'Proveedor asociado.');
    onGuardado();
  };

  return (
    <FormModal
      titulo={asociacion ? `Proveedor: ${asociacion.razon_social}` : 'Asociar proveedor'}
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      {(errores) => (
        <>
          {!asociacion && (
            <Campo
              etiqueta="Proveedor"
              como="select"
              required
              value={proveedor}
              error={errores.proveedor_id ?? proveedores.error?.mensaje}
              onChange={(e) => setProveedor(e.target.value)}
            >
              <option value="">{proveedores.cargando ? 'Cargando...' : 'Seleccione'}</option>
              {disponibles.map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
            </Campo>
          )}
          <Campo
            etiqueta="Precio de compra"
            type="number"
            required
            min="0"
            step="0.01"
            value={precio}
            error={errores.precio_compra}
            onChange={(e) => setPrecio(e.target.value)}
          />
          <Casilla
            etiqueta="Proveedor principal (reemplaza al actual)"
            checked={principal}
            onChange={(e) => setPrincipal(e.target.checked)}
          />
        </>
      )}
    </FormModal>
  );
}
