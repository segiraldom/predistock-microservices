import { useCallback, useState } from 'react';
import { cancelarOrden, listarOrdenes } from '../../api/existencias';
import ModalOrden from '../../components/existencias/ModalOrden';
import ModalRecepcion from '../../components/existencias/ModalRecepcion';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import Boton from '../../components/ui/Boton';
import Campo from '../../components/ui/Campo';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import DataTable from '../../components/ui/DataTable';
import Insignia from '../../components/ui/Insignia';
import Paginacion from '../../components/ui/Paginacion';
import PanelFiltros from '../../components/ui/PanelFiltros';
import { useAvisos } from '../../hooks/useAvisos';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';
import { useNombres } from '../../hooks/useNombres';
import { usePaginaLocal } from '../../hooks/usePaginaLocal';
import { usePermisos } from '../../hooks/usePermisos';
import { useReferencia } from '../../hooks/useReferencia';
import { formatoCantidad, formatoFecha, formatoMoneda } from '../../utils/formato';
import { ESTADOS_ORDEN } from '../../utils/operaciones';

const ABIERTAS = ['PENDIENTE', 'PARCIAL'];

export default function OrdenesPage() {
  const { esAdmin, puedeOperarEn } = usePermisos();
  const filtros = useFiltrosUrl();
  const { leer, cambiar, limpiar, hayParametros } = filtros;
  const nombres = useNombres();
  const proveedores = useReferencia('proveedores');
  const avisos = useAvisos();
  const [accion, setAccion] = useState(null); // { tipo, orden }

  const estado = leer('estado');
  const proveedorId = leer('proveedor_id');
  const bodegaId = leer('bodega_id');

  const consulta = useCallback(() => listarOrdenes({
    estado, proveedor_id: proveedorId, bodega_id: bodegaId,
  }), [estado, proveedorId, bodegaId]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const { visibles, paginacion } = usePaginaLocal(datos ?? [], filtros);

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={recargar} />;
  }

  const nombreProveedor = (id) => proveedores.porId.get(id)?.razon_social ?? `Proveedor #${id}`;
  const cerrar = () => setAccion(null);

  const columnas = [
    { clave: 'numero', titulo: 'Orden', clase: 'whitespace-nowrap font-medium' },
    { clave: 'fecha_emision', titulo: 'Emisión', render: (o) => formatoFecha(o.fecha_emision) },
    { clave: 'proveedor_id', titulo: 'Proveedor', render: (o) => nombreProveedor(o.proveedor_id) },
    { clave: 'bodega_id', titulo: 'Bodega', render: (o) => nombres.bodega(o.bodega_id) },
    {
      clave: 'estado',
      titulo: 'Estado',
      render: (o) => (
        <Insignia tono={ESTADOS_ORDEN[o.estado]?.tono ?? 'gris'}>
          {ESTADOS_ORDEN[o.estado]?.texto ?? o.estado}
        </Insignia>
      ),
    },
    {
      clave: 'detalle',
      titulo: 'Recibido / pedido',
      render: (o) => (
        <ul>
          {o.detalle.map((l) => (
            <li key={l.id}>
              {nombres.producto(l.producto_id)}:{' '}
              <strong>{formatoCantidad(l.cantidad_recibida)} / {formatoCantidad(l.cantidad_solicitada)}</strong>
            </li>
          ))}
        </ul>
      ),
    },
    {
      clave: 'total',
      titulo: 'Total',
      clase: 'whitespace-nowrap',
      render: (o) => formatoMoneda(
        o.detalle.reduce((s, l) => s + Number(l.cantidad_solicitada) * Number(l.precio_unitario), 0),
      ),
    },
    {
      clave: 'acciones',
      titulo: 'Acciones',
      render: (o) => {
        const recibir = ABIERTAS.includes(o.estado) && puedeOperarEn(o.bodega_id);
        const cancelar = esAdmin && o.estado === 'PENDIENTE';
        if (!recibir && !cancelar) return '—';
        return (
          <div className="flex gap-2">
            {recibir && <Boton onClick={() => setAccion({ tipo: 'recibir', orden: o })}>Recibir</Boton>}
            {cancelar && (
              <Boton variante="secundario" onClick={() => setAccion({ tipo: 'cancelar', orden: o })}>
                Cancelar
              </Boton>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      {esAdmin && (
        <div className="flex justify-end">
          <Boton onClick={() => setAccion({ tipo: 'crear' })}>Nueva orden</Boton>
        </div>
      )}

      <PanelFiltros onLimpiar={limpiar} hayFiltros={hayParametros}>
        <Campo etiqueta="Estado" como="select" value={estado} onChange={(e) => cambiar({ estado: e.target.value })}>
          <option value="">Todos</option>
          {Object.entries(ESTADOS_ORDEN).map(([valor, e]) => <option key={valor} value={valor}>{e.texto}</option>)}
        </Campo>
        <Campo etiqueta="Proveedor" como="select" value={proveedorId} onChange={(e) => cambiar({ proveedor_id: e.target.value })}>
          <option value="">Todos</option>
          {proveedores.lista.map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
        </Campo>
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
      </PanelFiltros>

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay órdenes de compra que coincidan con los filtros."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {accion?.tipo === 'crear' && <ModalOrden onCerrar={cerrar} onGuardado={recargar} />}
      {accion?.tipo === 'recibir' && (
        <ModalRecepcion orden={accion.orden} onCerrar={cerrar} onGuardado={recargar} />
      )}
      {accion?.tipo === 'cancelar' && (
        <ConfirmDialog
          titulo="Cancelar orden"
          mensaje={`La orden ${accion.orden.numero} quedará cancelada y no podrá recibirse.`}
          textoConfirmar="Cancelar orden"
          peligro
          onCerrar={cerrar}
          onConfirmar={async () => {
            await cancelarOrden(accion.orden.id);
            avisos.exito(`Orden ${accion.orden.numero} cancelada.`);
            recargar();
          }}
        />
      )}
    </div>
  );
}
