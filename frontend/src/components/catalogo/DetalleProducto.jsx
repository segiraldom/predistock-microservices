import { useCallback, useState } from 'react';
import { obtenerProducto, quitarProveedor } from '../../api/catalogo';
import { useAuth } from '../../context/AuthContext';
import { useAvisos } from '../../hooks/useAvisos';
import { useConsulta } from '../../hooks/useConsulta';
import { formatoMoneda } from '../../utils/formato';
import Boton from '../ui/Boton';
import ConfirmDialog from '../ui/ConfirmDialog';
import DataTable from '../ui/DataTable';
import Insignia from '../ui/Insignia';
import Modal from '../ui/Modal';
import ModalAsociacion from './ModalAsociacion';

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
  const esAdmin = useAuth().hasRole('ADMIN');
  const avisos = useAvisos();
  const consulta = useCallback(() => obtenerProducto(productoId), [productoId]);
  const { datos: producto, cargando, error, recargar } = useConsulta(consulta);
  const [accion, setAccion] = useState(null); // { tipo, asociacion }
  const cerrarAccion = () => setAccion(null);

  const columnas = esAdmin ? [
    ...COLUMNAS_PROVEEDOR,
    {
      clave: 'acciones',
      titulo: 'Acciones',
      render: (p) => (
        <div className="flex gap-2">
          <Boton variante="secundario" onClick={() => setAccion({ tipo: 'asociar', asociacion: p })}>Editar</Boton>
          <Boton variante="secundario" className="text-red-600" onClick={() => setAccion({ tipo: 'quitar', asociacion: p })}>
            Quitar
          </Boton>
        </div>
      ),
    },
  ] : COLUMNAS_PROVEEDOR;

  // Las ventanas secundarias van como hermanas: así Esc cierra solo la de encima.
  return (
    <>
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
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-800">Proveedores</h3>
                {esAdmin && <Boton onClick={() => setAccion({ tipo: 'asociar' })}>Asociar proveedor</Boton>}
              </div>
              <DataTable
                columnas={columnas}
                filas={producto.proveedores ?? []}
                cargando={cargando}
                error={error}
                onReintentar={recargar}
                claveFila={(p) => p.proveedor_id}
                vacio="Este producto no tiene proveedores asociados."
              />
            </div>
          </div>
        )}
      </Modal>

      {accion?.tipo === 'asociar' && producto && (
        <ModalAsociacion
          producto={producto}
          asociacion={accion.asociacion}
          onCerrar={cerrarAccion}
          onGuardado={recargar}
        />
      )}
      {accion?.tipo === 'quitar' && (
        <ConfirmDialog
          titulo="Quitar proveedor"
          mensaje={`${accion.asociacion.razon_social} dejará de estar asociado a este producto.`}
          textoConfirmar="Quitar"
          peligro
          onCerrar={cerrarAccion}
          onConfirmar={async () => {
            await quitarProveedor(productoId, accion.asociacion.proveedor_id);
            avisos.exito('Proveedor quitado del producto.');
            recargar();
          }}
        />
      )}
    </>
  );
}
