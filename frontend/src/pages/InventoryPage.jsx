import { useCallback, useState } from 'react';
import { listarStock } from '../api/existencias';
import ServiceStatusCard from '../components/ServiceStatusCard';
import Aviso from '../components/ui/Aviso';
import DataTable from '../components/ui/DataTable';
import Paginacion from '../components/ui/Paginacion';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useConsulta';
import { useReferencia } from '../hooks/useReferencia';

export default function InventoryPage() {
  const { hasRole } = useAuth();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const consulta = useCallback(() => listarStock({ page, page_size: pageSize }), [page, pageSize]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const bodegas = useReferencia('bodegas');
  const stock = datos?.items ?? [];

  // Reintenta la tabla y, si también falló, la lista de apoyo.
  const reintentar = () => {
    recargar();
    if (bodegas.error) bodegas.recargar();
  };

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={reintentar} />;
  }

  const columnas = [
    {
      clave: 'bodega_id',
      titulo: 'Bodega',
      render: (e) => bodegas.porId.get(e.bodega_id)?.nombre ?? `Bodega #${e.bodega_id}`,
    },
    {
      clave: 'producto_id',
      titulo: 'Producto',
      // producto_nombre llega vacío cuando existencias no alcanza a catálogo
      render: (e) => e.producto_nombre ?? `Producto #${e.producto_id}`,
    },
    { clave: 'cantidad', titulo: 'Cantidad Disponible', clase: 'font-bold' },
    { clave: 'stock_minimo', titulo: 'Stock Mínimo', clase: 'text-slate-500' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-800">Control de Existencias por Bodega</h1>
        {hasRole('ADMIN', 'OPERADOR_BODEGA') && (
          <div className="flex gap-2">
            <button className="bg-emerald-600 text-white px-3 py-2 rounded-md text-sm cursor-pointer">Registrar Movimiento</button>
            <button className="bg-slate-800 text-white px-3 py-2 rounded-md text-sm cursor-pointer">Nuevo Traslado</button>
          </div>
        )}
      </div>

      {!error && bodegas.error && (
        <Aviso onReintentar={bodegas.recargar}>
          No se pudo cargar la lista de bodegas: {bodegas.error.mensaje}
        </Aviso>
      )}

      <DataTable
        columnas={columnas}
        filas={stock}
        cargando={cargando}
        error={error}
        onReintentar={reintentar}
        vacio="No hay existencias para mostrar."
        pie={(
          <Paginacion
            page={page}
            pageSize={pageSize}
            cantidad={stock.length}
            total={datos?.total ?? null}
            hayMas={datos?.hayMas ?? false}
            cargando={cargando}
            onPagina={setPage}
            onTamano={(t) => { setPageSize(t); setPage(1); }}
          />
        )}
      />
    </div>
  );
}
