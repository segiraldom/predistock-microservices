import { useCallback } from 'react';
import { reporteExistencias } from '../../api/existencias';
import { useConsulta } from '../../hooks/useConsulta';
import { useNombres } from '../../hooks/useNombres';
import { usePaginaLocal } from '../../hooks/usePaginaLocal';
import { formatoCantidad, formatoFechaHora } from '../../utils/formato';
import { ESTADOS_STOCK } from '../../utils/stock';
import Campo from '../ui/Campo';
import DataTable from '../ui/DataTable';
import Insignia from '../ui/Insignia';
import Paginacion from '../ui/Paginacion';
import PanelFiltros from '../ui/PanelFiltros';

export default function ReporteExistencias({ filtros }) {
  const { leer, cambiar } = filtros;
  const nombres = useNombres();
  const bodegaId = leer('bodega_id');
  const estado = leer('estado');

  // Se pide sin el filtro de estado para poder contar cuántos registros hay en cada uno.
  const consulta = useCallback(() => reporteExistencias({ bodega_id: bodegaId }), [bodegaId]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const items = datos?.items ?? [];
  const filas = estado ? items.filter((i) => i.estado === estado) : items;
  const { visibles, paginacion } = usePaginaLocal(filas, filtros);

  const columnas = [
    { clave: 'bodega_nombre', titulo: 'Bodega' },
    { clave: 'producto_codigo', titulo: 'Código', clase: 'whitespace-nowrap', render: (i) => i.producto_codigo ?? '—' },
    {
      clave: 'producto_nombre',
      titulo: 'Producto',
      clase: 'font-medium',
      render: (i) => i.producto_nombre ?? nombres.producto(i.producto_id),
    },
    { clave: 'cantidad', titulo: 'Disponible', clase: 'font-bold', render: (i) => formatoCantidad(i.cantidad) },
    { clave: 'stock_minimo', titulo: 'Mínimo', render: (i) => formatoCantidad(i.stock_minimo) },
    { clave: 'stock_maximo', titulo: 'Máximo', render: (i) => formatoCantidad(i.stock_maximo) },
    {
      clave: 'estado',
      titulo: 'Estado',
      render: (i) => {
        const { texto, tono } = ESTADOS_STOCK[i.estado];
        return <Insignia tono={tono}>{texto}</Insignia>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PanelFiltros
        onLimpiar={() => cambiar({ bodega_id: '', estado: '' })}
        hayFiltros={Boolean(bodegaId || estado)}
      >
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Estado" como="select" value={estado} onChange={(e) => cambiar({ estado: e.target.value })}>
          <option value="">Todos</option>
          {Object.entries(ESTADOS_STOCK).map(([clave, { texto }]) => <option key={clave} value={clave}>{texto}</option>)}
        </Campo>
      </PanelFiltros>

      {datos && (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Object.entries(ESTADOS_STOCK).map(([clave, { texto, tono }]) => (
            <div key={clave} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <dt><Insignia tono={tono}>{texto}</Insignia></dt>
              <dd className="mt-1 text-2xl font-bold text-slate-800">
                {items.filter((i) => i.estado === clave).length}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        claveFila={(i) => `${i.bodega_id}-${i.producto_id}`}
        vacio="No hay existencias que coincidan con los filtros."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {datos && <p className="text-xs text-slate-500">Corte: {formatoFechaHora(datos.fecha_corte)}</p>}
    </div>
  );
}
