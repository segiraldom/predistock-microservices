import { useCallback } from 'react';
import { obtenerProducto } from '../../api/catalogo';
import { useConsulta } from '../../hooks/useConsulta';
import { formatoMoneda } from '../../utils/formato';
import DataTable from '../ui/DataTable';
import Insignia from '../ui/Insignia';
import Modal from '../ui/Modal';

const COLUMNAS_PROVEEDOR = [
  { clave: 'razon_social', titulo: 'Proveedor', clase: 'font-medium' },
  { clave: 'precio_compra', titulo: 'Precio de compra', render: (p) => formatoMoneda(p.precio_compra) },
  {
    clave: 'es_principal',
    titulo: 'Principal',
    render: (p) => (p.es_principal ? <Insignia tono="verde">Principal</Insignia> : '—'),
  },
];

function Dato({ etiqueta, children }) {
  return (
    <div>
      <dt className="text-xs uppercase text-slate-500">{etiqueta}</dt>
      <dd className="text-sm text-slate-800">{children}</dd>
    </div>
  );
}

export default function DetalleProducto({ productoId, onCerrar }) {
  const consulta = useCallback(() => obtenerProducto(productoId), [productoId]);
  const { datos: producto, cargando, error, recargar } = useConsulta(consulta);

  return (
    <Modal titulo={producto?.nombre ?? 'Detalle del producto'} ancho="amplio" onCerrar={onCerrar}>
      {!producto && (
        <DataTable
          columnas={[]}
          filas={[]}
          cargando={cargando}
          error={error}
          onReintentar={recargar}
          vacio="No se encontró el producto."
        />
      )}
      {producto && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Dato etiqueta="Código">{producto.codigo}</Dato>
            <Dato etiqueta="Categoría">{producto.categoria?.nombre ?? '—'}</Dato>
            <Dato etiqueta="Unidad de medida">
              {producto.unidad_medida ? `${producto.unidad_medida.nombre} (${producto.unidad_medida.codigo})` : '—'}
            </Dato>
            <Dato etiqueta="Precio de venta">{formatoMoneda(producto.precio_venta)}</Dato>
            <Dato etiqueta="Costo">{formatoMoneda(producto.costo)}</Dato>
            <Dato etiqueta="Perecedero">{producto.es_perecedero ? 'Sí' : 'No'}</Dato>
            <Dato etiqueta="Estado">
              <Insignia tono={producto.activo ? 'verde' : 'gris'}>
                {producto.activo ? 'Activo' : 'Inactivo'}
              </Insignia>
            </Dato>
          </dl>

          <Dato etiqueta="Descripción">{producto.descripcion || 'Sin descripción'}</Dato>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">Proveedores</h3>
            <DataTable
              columnas={COLUMNAS_PROVEEDOR}
              filas={producto.proveedores ?? []}
              claveFila={(p) => p.proveedor_id}
              vacio="Este producto no tiene proveedores asociados."
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
