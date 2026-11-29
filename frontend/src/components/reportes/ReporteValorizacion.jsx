import { useCallback } from 'react';
import { reporteValorizacion } from '../../api/existencias';
import { useConsulta } from '../../hooks/useConsulta';
import { useNombres } from '../../hooks/useNombres';
import { formatoCantidad, formatoFechaHora, formatoMoneda, formatoPorcentaje } from '../../utils/formato';
import Campo from '../ui/Campo';
import DataTable from '../ui/DataTable';
import GraficoBarras from '../ui/GraficoBarras';
import PanelFiltros from '../ui/PanelFiltros';

export default function ReporteValorizacion({ filtros }) {
  const { leer, cambiar } = filtros;
  const nombres = useNombres();
  const bodegaId = leer('bodega_id');

  const consulta = useCallback(() => reporteValorizacion({ bodega_id: bodegaId }), [bodegaId]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const total = datos?.valor_total ?? 0;
  const bodegas = [...(datos?.por_bodega ?? [])].sort((a, b) => b.valor - a.valor);
  const participacion = (valor) => formatoPorcentaje(total > 0 ? valor / total : 0);

  const columnas = [
    { clave: 'bodega_nombre', titulo: 'Bodega', clase: 'font-medium' },
    { clave: 'total_productos', titulo: 'Productos con saldo', render: (b) => formatoCantidad(b.total_productos) },
    { clave: 'valor', titulo: 'Valor', clase: 'font-bold', render: (b) => formatoMoneda(b.valor) },
    { clave: 'participacion', titulo: 'Participación', render: (b) => participacion(b.valor) },
  ];

  return (
    <div className="space-y-4">
      <PanelFiltros onLimpiar={() => cambiar({ bodega_id: '' })} hayFiltros={Boolean(bodegaId)}>
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
      </PanelFiltros>

      {datos && (
        <>
          <div className={`rounded-lg border border-slate-200 bg-white p-4 shadow-sm ${cargando ? 'opacity-50' : ''}`}>
            <p className="text-sm text-slate-500">Valor total del inventario (cantidad × costo)</p>
            <p className="text-3xl font-bold text-slate-800">{formatoMoneda(datos.valor_total)}</p>
            <p className="mt-1 text-xs text-slate-500">Corte: {formatoFechaHora(datos.fecha_corte)}</p>
          </div>
          {bodegas.length > 1 && (
            <GraficoBarras
              titulo="Valor por bodega"
              datos={bodegas.map((b) => ({
                clave: b.bodega_id,
                etiqueta: b.bodega_nombre,
                valor: b.valor,
                texto: formatoMoneda(b.valor),
              }))}
            />
          )}
        </>
      )}

      <DataTable
        columnas={columnas}
        filas={bodegas}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        claveFila={(b) => b.bodega_id}
        vacio="No hay inventario con saldo para valorizar."
      />
    </div>
  );
}
