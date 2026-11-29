import { useCallback, useState } from 'react';
import { listarTraslados } from '../../api/existencias';
import ModalTraslado from '../../components/existencias/ModalTraslado';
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
import { formatoCantidad, formatoFechaHora } from '../../utils/formato';

export default function TrasladosPage() {
  const { puedeOperar } = usePermisos();
  const filtros = useFiltrosUrl();
  const { leer, cambiar, limpiar, hayParametros } = filtros;
  const nombres = useNombres();
  const [creando, setCreando] = useState(false);

  const origen = leer('bodega_origen_id');
  const destino = leer('bodega_destino_id');
  const desde = leer('desde');
  const hasta = leer('hasta');

  const consulta = useCallback(() => listarTraslados({
    bodega_origen_id: origen, bodega_destino_id: destino, desde, hasta,
  }), [origen, destino, desde, hasta]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const { visibles, paginacion } = usePaginaLocal(datos ?? [], filtros);

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={recargar} />;
  }

  const columnas = [
    { clave: 'id', titulo: 'N.º', render: (t) => `#${t.id}` },
    { clave: 'fecha', titulo: 'Fecha', clase: 'whitespace-nowrap', render: (t) => formatoFechaHora(t.fecha) },
    { clave: 'bodega_origen_id', titulo: 'Origen', render: (t) => nombres.bodega(t.bodega_origen_id) },
    { clave: 'bodega_destino_id', titulo: 'Destino', render: (t) => nombres.bodega(t.bodega_destino_id) },
    {
      clave: 'detalle',
      titulo: 'Detalle',
      render: (t) => (
        <ul>
          {t.detalle.map((l) => (
            <li key={l.producto_id}>{nombres.producto(l.producto_id)}: <strong>{formatoCantidad(l.cantidad)}</strong></li>
          ))}
        </ul>
      ),
    },
  ];

  const selectorBodega = (etiqueta, clave, valor) => (
    <Campo etiqueta={etiqueta} como="select" value={valor} onChange={(e) => cambiar({ [clave]: e.target.value })}>
      <option value="">Todas</option>
      {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
    </Campo>
  );

  return (
    <div className="space-y-4">
      {puedeOperar && (
        <div className="flex justify-end">
          <Boton onClick={() => setCreando(true)}>Nuevo traslado</Boton>
        </div>
      )}

      <PanelFiltros onLimpiar={limpiar} hayFiltros={hayParametros}>
        {selectorBodega('Origen', 'bodega_origen_id', origen)}
        {selectorBodega('Destino', 'bodega_destino_id', destino)}
        <Campo etiqueta="Desde" type="date" value={desde} max={hasta || undefined} onChange={(e) => cambiar({ desde: e.target.value })} />
        <Campo etiqueta="Hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => cambiar({ hasta: e.target.value })} />
      </PanelFiltros>

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay traslados que coincidan con los filtros."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {creando && <ModalTraslado onCerrar={() => setCreando(false)} onGuardado={recargar} />}
    </div>
  );
}
