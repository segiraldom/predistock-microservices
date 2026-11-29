import { useCallback, useState } from 'react';
import { listarLotes } from '../../api/existencias';
import ModalLote from '../../components/existencias/ModalLote';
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
import { usePaginaLocal } from '../../hooks/usePaginaLocal';
import { usePermisos } from '../../hooks/usePermisos';
import { fechaLocal, formatoCantidad, formatoFecha } from '../../utils/formato';
import { estadoDeLote } from '../../utils/stock';

const PLAZOS = [7, 30, 60, 90];

export default function LotesPage() {
  const { esAdmin, puedeOperarEn } = usePermisos();
  const filtros = useFiltrosUrl();
  const { leer, cambiar, limpiar, hayParametros } = filtros;
  const nombres = useNombres();
  const [accion, setAccion] = useState(null); // { tipo, lote }

  const bodegaId = leer('bodega_id');
  const productoId = leer('producto_id');
  const vence = leer('vence'); // '', 'vencidos' o días
  const sinSaldo = leer('sin_saldo') === 'true';

  const consulta = useCallback(() => {
    let limite = '';
    if (vence === 'vencidos') limite = fechaLocal(-1);
    else if (PLAZOS.includes(Number(vence))) limite = fechaLocal(Number(vence));
    return listarLotes({
      bodega_id: bodegaId,
      producto_id: productoId,
      vence_antes_de: limite,
      con_saldo: sinSaldo ? 'false' : '',
    });
  }, [bodegaId, productoId, vence, sinSaldo]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const ordenados = [...(datos ?? [])].sort((a, b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento));
  const { visibles, paginacion } = usePaginaLocal(ordenados, filtros);

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={recargar} />;
  }

  const cerrar = () => setAccion(null);

  const columnas = [
    { clave: 'numero_lote', titulo: 'Lote', clase: 'font-medium' },
    { clave: 'producto_id', titulo: 'Producto', render: (l) => nombres.producto(l.producto_id) },
    { clave: 'bodega_id', titulo: 'Bodega', render: (l) => nombres.bodega(l.bodega_id) },
    { clave: 'fecha_vencimiento', titulo: 'Vence', render: (l) => formatoFecha(l.fecha_vencimiento) },
    {
      clave: 'estado',
      titulo: 'Estado',
      render: (l) => {
        const { texto, tono } = estadoDeLote(l);
        return <Insignia tono={tono}>{texto}</Insignia>;
      },
    },
    { clave: 'cantidad', titulo: 'Disponible', clase: 'font-bold', render: (l) => formatoCantidad(l.cantidad) },
    {
      clave: 'acciones',
      titulo: 'Acciones',
      render: (l) => {
        const darDeBaja = estadoDeLote(l).vencido && Number(l.cantidad) > 0 && puedeOperarEn(l.bodega_id);
        if (!darDeBaja && !esAdmin) return '—';
        return (
          <div className="flex gap-2">
            {darDeBaja && (
              <Boton variante="peligro" onClick={() => setAccion({ tipo: 'baja', lote: l })}>Dar de baja</Boton>
            )}
            {esAdmin && (
              <Boton variante="secundario" onClick={() => setAccion({ tipo: 'corregir', lote: l })}>Corregir</Boton>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PanelFiltros onLimpiar={limpiar} hayFiltros={hayParametros}>
        <Campo etiqueta="Bodega" como="select" value={bodegaId} onChange={(e) => cambiar({ bodega_id: e.target.value })}>
          <option value="">Todas</option>
          {nombres.bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Producto" como="select" value={productoId} onChange={(e) => cambiar({ producto_id: e.target.value })}>
          <option value="">Todos</option>
          {nombres.productos.lista.filter((p) => p.es_perecedero)
            .map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Vencimiento" como="select" value={vence} onChange={(e) => cambiar({ vence: e.target.value })}>
          <option value="">Todos</option>
          <option value="vencidos">Vencidos</option>
          {PLAZOS.map((d) => <option key={d} value={d}>Vencidos o en {d} días</option>)}
        </Campo>
        <label className="flex items-center gap-2 py-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={sinSaldo}
            onChange={(e) => cambiar({ sin_saldo: e.target.checked ? 'true' : '' })}
            className="h-4 w-4 accent-indigo-600"
          />
          Incluir agotados
        </label>
      </PanelFiltros>

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        claseFila={(l) => (estadoDeLote(l).vencido && Number(l.cantidad) > 0 ? 'bg-red-50' : undefined)}
        vacio="No hay lotes que coincidan con los filtros."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {accion?.tipo === 'corregir' && (
        <ModalLote
          lote={accion.lote}
          producto={nombres.producto(accion.lote.producto_id)}
          onCerrar={cerrar}
          onGuardado={recargar}
        />
      )}
      {accion?.tipo === 'baja' && (
        <ModalMovimiento
          inicial={{
            tipo: 'AJUSTE_SALIDA',
            bodega_id: accion.lote.bodega_id,
            producto_id: accion.lote.producto_id,
            lote_id: accion.lote.id,
            cantidad: accion.lote.cantidad,
            motivo: `Baja del lote vencido ${accion.lote.numero_lote}`,
          }}
          onCerrar={cerrar}
          onGuardado={recargar}
        />
      )}
    </div>
  );
}
