import { useState } from 'react';
import { crearOrden } from '../../api/existencias';
import { ErrorFormulario } from '../../api/errors';
import { useAvisos } from '../../hooks/useAvisos';
import { useLineas } from '../../hooks/useLineas';
import { useNombres } from '../../hooks/useNombres';
import { useReferencia } from '../../hooks/useReferencia';
import { formatoMoneda } from '../../utils/formato';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';
import ListaLineas from '../ui/ListaLineas';
import SelectorBodega from './SelectorBodega';

export default function ModalOrden({ onCerrar, onGuardado }) {
  const nombres = useNombres();
  const proveedores = useReferencia('proveedores');
  const avisos = useAvisos();
  const [proveedor, setProveedor] = useState('');
  const [bodega, setBodega] = useState('');
  const detalle = useLineas({ producto_id: '', cantidad: '', precio: '' });

  const total = detalle.lineas.reduce((suma, l) => suma + Number(l.cantidad) * Number(l.precio), 0);

  // Al elegir un producto se propone su costo de catálogo como precio.
  const elegirProducto = (clave, id) => {
    const costo = nombres.productos.porId.get(Number(id))?.costo;
    detalle.cambiar(clave, { producto_id: id, precio: costo ?? '' });
  };

  const guardar = async () => {
    const ids = detalle.lineas.map((l) => l.producto_id);
    if (new Set(ids).size !== ids.length) {
      throw new ErrorFormulario('Hay productos repetidos: deje cada producto en una sola línea.');
    }
    const orden = await crearOrden({
      proveedor_id: Number(proveedor),
      bodega_id: Number(bodega),
      detalle: detalle.lineas.map((l) => ({
        producto_id: Number(l.producto_id),
        cantidad_solicitada: l.cantidad,
        precio_unitario: l.precio,
      })),
    });
    avisos.exito(`Orden ${orden.numero} creada.`);
    onGuardado?.();
  };

  return (
    <FormModal
      titulo="Nueva orden de compra"
      textoGuardar="Crear orden"
      ancho="amplio"
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Proveedor"
          como="select"
          required
          value={proveedor}
          error={proveedores.error?.mensaje}
          onChange={(e) => setProveedor(e.target.value)}
        >
          <option value="">{proveedores.cargando ? 'Cargando...' : 'Seleccione'}</option>
          {proveedores.lista.map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
        </Campo>
        <SelectorBodega etiqueta="Bodega que recibe" bodegas={nombres.bodegas} value={bodega} onChange={setBodega} />
      </div>
      <ListaLineas lineas={detalle.lineas} onAgregar={detalle.agregar} onQuitar={detalle.quitar}>
        {(linea) => (
          <>
            <Campo
              etiqueta="Producto"
              className="sm:col-span-2"
              como="select"
              required
              value={linea.producto_id}
              error={nombres.productos.error?.mensaje}
              onChange={(e) => elegirProducto(linea.clave, e.target.value)}
            >
              <option value="">{nombres.productos.cargando ? 'Cargando...' : 'Seleccione'}</option>
              {nombres.productos.lista.map((p) => (
                <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>
              ))}
            </Campo>
            <Campo
              etiqueta="Cantidad"
              type="number"
              required
              min="0.001"
              step="0.001"
              value={linea.cantidad}
              onChange={(e) => detalle.cambiar(linea.clave, { cantidad: e.target.value })}
            />
            <Campo
              etiqueta="Precio unitario"
              type="number"
              required
              min="0"
              step="0.01"
              value={linea.precio}
              onChange={(e) => detalle.cambiar(linea.clave, { precio: e.target.value })}
            />
          </>
        )}
      </ListaLineas>
      <p className="text-right text-sm text-slate-700">Total: <strong>{formatoMoneda(total)}</strong></p>
    </FormModal>
  );
}
