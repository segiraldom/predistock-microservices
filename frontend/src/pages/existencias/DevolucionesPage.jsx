import { useCallback, useState } from 'react';
import { listarDevoluciones } from '../../api/existencias';
import ModalDevolucion from '../../components/existencias/ModalDevolucion';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import Boton from '../../components/ui/Boton';
import Campo from '../../components/ui/Campo';
import DataTable from '../../components/ui/DataTable';
import Paginacion from '../../components/ui/Paginacion';
import PanelFiltros from '../../components/ui/PanelFiltros';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';
import { useNombres } from '../../hooks/useNombres';
import { usePaginaLocal } from '../../hooks/usePaginaLocal';
import { usePermisos } from '../../hooks/usePermisos';
import { useReferencia } from '../../hooks/useReferencia';
import { formatoCantidad, formatoFechaHora } from '../../utils/formato';
import { CONDICIONES, TIPOS_DEVOLUCION } from '../../utils/operaciones';

export default function DevolucionesPage() {
  const { puedeOperar } = usePermisos();
  const filtros = useFiltrosUrl();
  const { leer, cambiar, limpiar, hayParametros } = filtros;
  const nombres = useNombres();
  const proveedores = useReferencia('proveedores');
  const [creando, setCreando] = useState(false);

  const tipo = leer('tipo');
  const bodegaId = leer('bodega_id');
  const proveedorId = leer('proveedor_id');

  const consulta = useCallback(() => listarDevoluciones({
    tipo, bodega_id: bodegaId, proveedor_id: proveedorId,
  }), [tipo, bodegaId, proveedorId]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const { visibles, paginacion } = usePaginaLocal(datos ?? [], filtros);

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={recargar} />;
  }

  const columnas = [
    { clave: 'id', titulo: 'N.º', render: (d) => `#${d.id}` },
    { clave: 'fecha', titulo: 'Fecha', clase: 'whitespace-nowrap', render: (d) => formatoFechaHora(d.fecha) },
    { clave: 'tipo', titulo: 'Tipo', render: (d) => TIPOS_DEVOLUCION[d.tipo] ?? d.tipo },
    { clave: 'bodega_id', titulo: 'Bodega', render: (d) => nombres.bodega(d.bodega_id) },
    {
      clave: 'tercero',
      titulo: 'Proveedor o referencia',
      render: (d) => {
        if (d.tipo !== 'PROVEEDOR') return d.referencia_cliente || '—';
        return proveedores.porId.get(d.proveedor_id)?.razon_social ?? `Proveedor #${d.proveedor_id}`;
      },
    },
    { clave: 'motivo', titulo: 'Motivo' },
    {
      clave: 'detalle',
      titulo: 'Detalle',
      render: (d) => (
        <ul>
          {d.detalle.map((l) => (
            <li key={`${l.producto_id}-${l.condicion}`}>
              {nombres.producto(l.producto_id)}: <strong>{formatoCantidad(l.cantidad)}</strong>{' '}
              <span className="text-slate-500">({CONDICIONES[l.condicion] ?? l.condicion})</span>
            </li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {puedeOperar && (
        <div className="flex justify-end">
          <Boton onClick={() => setCreando(true)}>Nueva devolución</Boton>
        </div>
      )}

      <PanelFiltros onLimpiar={limpiar} hayFiltros={hayParametros}>
        <Campo etiqueta="Tipo" como="select" value={tipo} onChange={(e) => cambiar({ tipo: e.target.value })}>
          <option value="">Todos</option>
          {Object.entries(TIPOS_DEVOLUCION).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
        </Campo>
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Proveedor" como="select" value={proveedorId} onChange={(e) => cambiar({ proveedor_id: e.target.value })}>
          <option value="">Todos</option>
          {proveedores.lista.map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
        </Campo>
      </PanelFiltros>

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay devoluciones que coincidan con los filtros."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {creando && <ModalDevolucion onCerrar={() => setCreando(false)} onGuardado={recargar} />}
    </div>
  );
}
