import { useCallback, useState } from 'react';
import { listarMovimientos } from '../../api/existencias';
import ModalMovimiento from '../../components/existencias/ModalMovimiento';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import Boton from '../../components/ui/Boton';
import Campo from '../../components/ui/Campo';
import DataTable from '../../components/ui/DataTable';
import Insignia from '../../components/ui/Insignia';
import Paginacion from '../../components/ui/Paginacion';
import PanelFiltros from '../../components/ui/PanelFiltros';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';
import { useNombres } from '../../hooks/useNombres';
import { usePermisos } from '../../hooks/usePermisos';
import { formatoCantidad, formatoFechaHora } from '../../utils/formato';
import { TIPOS_MOVIMIENTO } from '../../utils/operaciones';

export default function MovimientosPage() {
  const { puedeOperar, usuarioId } = usePermisos();
  const { leer, page, pageSize, cambiar, limpiar, hayParametros } = useFiltrosUrl();
  const nombres = useNombres();
  const [registrando, setRegistrando] = useState(false);

  const bodegaId = leer('bodega_id');
  const productoId = leer('producto_id');
  const tipo = leer('tipo');
  const desde = leer('desde');
  const hasta = leer('hasta');

  const consulta = useCallback(() => listarMovimientos({
    bodega_id: bodegaId,
    producto_id: productoId,
    tipo,
    desde,
    hasta,
    page,
    page_size: pageSize,
  }), [bodegaId, productoId, tipo, desde, hasta, page, pageSize]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const filas = datos?.items ?? [];

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={recargar} />;
  }

  const columnas = [
    { clave: 'fecha', titulo: 'Fecha', clase: 'whitespace-nowrap', render: (m) => formatoFechaHora(m.fecha) },
    { clave: 'bodega_id', titulo: 'Bodega', render: (m) => nombres.bodega(m.bodega_id) },
    { clave: 'producto_id', titulo: 'Producto', render: (m) => nombres.producto(m.producto_id) },
    {
      clave: 'tipo',
      titulo: 'Tipo',
      render: (m) => (
        <Insignia tono={TIPOS_MOVIMIENTO[m.tipo]?.entra ? 'verde' : 'ambar'}>
          {TIPOS_MOVIMIENTO[m.tipo]?.texto ?? m.tipo}
        </Insignia>
      ),
    },
    {
      clave: 'cantidad',
      titulo: 'Cantidad',
      clase: 'font-bold whitespace-nowrap',
      render: (m) => `${TIPOS_MOVIMIENTO[m.tipo]?.entra ? '+' : '−'}${formatoCantidad(m.cantidad)}`,
    },
    { clave: 'saldo_resultante', titulo: 'Saldo', render: (m) => formatoCantidad(m.saldo_resultante) },
    {
      clave: 'usuario_id',
      titulo: 'Usuario',
      render: (m) => {
        if (m.usuario_id === null) return '—';
        return m.usuario_id === usuarioId ? 'Tú' : `#${m.usuario_id}`;
      },
    },
    { clave: 'motivo', titulo: 'Motivo', clase: 'text-slate-500', render: (m) => m.motivo || '—' },
  ];

  return (
    <div className="space-y-4">
      {puedeOperar && (
        <div className="flex justify-end">
          <Boton onClick={() => setRegistrando(true)}>Registrar movimiento</Boton>
        </div>
      )}

      <PanelFiltros onLimpiar={limpiar} hayFiltros={hayParametros}>
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Producto" como="select" value={productoId} onChange={(e) => cambiar({ producto_id: e.target.value })}>
          <option value="">Todos</option>
          {nombres.productos.lista.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Tipo" como="select" value={tipo} onChange={(e) => cambiar({ tipo: e.target.value })}>
          <option value="">Todos</option>
          {Object.entries(TIPOS_MOVIMIENTO).map(([valor, t]) => <option key={valor} value={valor}>{t.texto}</option>)}
        </Campo>
        <Campo etiqueta="Desde" type="date" value={desde} max={hasta || undefined} onChange={(e) => cambiar({ desde: e.target.value })} />
        <Campo etiqueta="Hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => cambiar({ hasta: e.target.value })} />
      </PanelFiltros>

      <DataTable
        columnas={columnas}
        filas={filas}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay movimientos que coincidan con los filtros."
        pie={(
          <Paginacion
            page={page}
            pageSize={pageSize}
            cantidad={filas.length}
            total={datos?.total ?? null}
            hayMas={datos?.hayMas ?? false}
            cargando={cargando}
            onPagina={(p) => cambiar({ page: p })}
            onTamano={(t) => cambiar({ page_size: t })}
          />
        )}
      />

      {registrando && (
        <ModalMovimiento
          inicial={{ bodega_id: bodegaId, producto_id: productoId }}
          onCerrar={() => setRegistrando(false)}
          onGuardado={recargar}
        />
      )}
    </div>
  );
}
