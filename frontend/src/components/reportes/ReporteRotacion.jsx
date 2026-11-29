import { useCallback } from 'react';
import { reporteRotacion } from '../../api/existencias';
import { useConsulta } from '../../hooks/useConsulta';
import { useNombres } from '../../hooks/useNombres';
import { fechaLocal, formatoCantidad } from '../../utils/formato';
import Campo from '../ui/Campo';
import DataTable from '../ui/DataTable';
import GraficoBarras from '../ui/GraficoBarras';
import PanelFiltros from '../ui/PanelFiltros';

const DIAS_POR_DEFECTO = 90;
const LIMITES = [10, 20, 50, 100];

export default function ReporteRotacion({ filtros }) {
  const { leer, cambiar } = filtros;
  const nombres = useNombres();
  const bodegaId = leer('bodega_id');
  const desde = leer('desde') || fechaLocal(-DIAS_POR_DEFECTO);
  const hasta = leer('hasta') || fechaLocal();
  const orden = leer('orden') === 'MENOR' ? 'MENOR' : 'MAYOR';
  const limite = LIMITES.includes(Number(leer('limite'))) ? Number(leer('limite')) : LIMITES[0];

  const consulta = useCallback(
    () => reporteRotacion({ bodega_id: bodegaId, desde, hasta, orden, limite }),
    [bodegaId, desde, hasta, orden, limite],
  );
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const items = datos?.items ?? [];
  const nombre = (i) => i.producto_nombre ?? nombres.producto(i.producto_id);

  const columnas = [
    { clave: 'producto', titulo: 'Producto', clase: 'font-medium', render: nombre },
    { clave: 'unidades_salida', titulo: 'Unidades que salieron', render: (i) => formatoCantidad(i.unidades_salida) },
    { clave: 'stock_promedio', titulo: 'Stock promedio', render: (i) => formatoCantidad(i.stock_promedio) },
    {
      clave: 'indice_rotacion',
      titulo: 'Índice de rotación',
      clase: 'font-bold',
      render: (i) => formatoCantidad(i.indice_rotacion),
    },
  ];

  const hayFiltros = ['bodega_id', 'desde', 'hasta', 'orden', 'limite'].some((clave) => leer(clave));

  return (
    <div className="space-y-4">
      <PanelFiltros
        onLimpiar={() => cambiar({ bodega_id: '', desde: '', hasta: '', orden: '', limite: '' })}
        hayFiltros={hayFiltros}
      >
        <Campo etiqueta="Desde" type="date" value={desde} max={hasta} onChange={(e) => cambiar({ desde: e.target.value })} />
        <Campo etiqueta="Hasta" type="date" value={hasta} min={desde} onChange={(e) => cambiar({ hasta: e.target.value })} />
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Orden" como="select" value={orden} onChange={(e) => cambiar({ orden: e.target.value })}>
          <option value="MAYOR">Mayor rotación</option>
          <option value="MENOR">Menor rotación</option>
        </Campo>
        <Campo etiqueta="Productos" como="select" value={limite} onChange={(e) => cambiar({ limite: e.target.value })}>
          {LIMITES.map((l) => <option key={l} value={l}>{l}</option>)}
        </Campo>
      </PanelFiltros>

      {!error && items.length > 0 && (
        <GraficoBarras
          titulo="Índice de rotación en el periodo"
          datos={items.map((i) => ({
            clave: i.producto_id,
            etiqueta: nombre(i),
            valor: i.indice_rotacion ?? 0,
            texto: formatoCantidad(i.indice_rotacion),
          }))}
        />
      )}

      <DataTable
        columnas={columnas}
        filas={items}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        claveFila={(i) => i.producto_id}
        vacio="No hay productos para ese periodo."
      />

      <p className="text-xs text-slate-500">
        Índice de rotación = unidades que salieron ÷ stock promedio del periodo. Sin índice (—) significa que
        no hubo stock promedio.
      </p>
    </div>
  );
}
