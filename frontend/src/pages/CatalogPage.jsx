import { useCallback, useState } from 'react';
import { listarProductos } from '../api/catalogo';
import ServiceStatusCard from '../components/ServiceStatusCard';
import Aviso from '../components/ui/Aviso';
import DataTable from '../components/ui/DataTable';
import Paginacion from '../components/ui/Paginacion';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useConsulta';
import { useReferencia } from '../hooks/useReferencia';

export default function CatalogPage() {
  const { hasRole } = useAuth();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const consulta = useCallback(() => listarProductos({ page, page_size: pageSize }), [page, pageSize]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const categorias = useReferencia('categorias');
  const productos = datos?.items ?? [];

  // Reintenta la tabla y, si también falló, la lista de apoyo.
  const reintentar = () => {
    recargar();
    if (categorias.error) categorias.recargar();
  };

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-catalogo (Django)" port="8001" onRetry={reintentar} />;
  }

  const columnas = [
    { clave: 'codigo', titulo: 'Código' },
    { clave: 'nombre', titulo: 'Producto', clase: 'font-medium' },
    {
      clave: 'categoria_id',
      titulo: 'Categoría',
      render: (p) => categorias.porId.get(p.categoria_id)?.nombre ?? (categorias.cargando ? '…' : '—'),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-800">Catálogo de Productos y Proveedores</h1>
        {hasRole('ADMIN') && (
          <button className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium cursor-pointer">
            + Nuevo Producto
          </button>
        )}
      </div>

      {!error && categorias.error && (
        <Aviso onReintentar={categorias.recargar}>
          No se pudo cargar la lista de categorías: {categorias.error.mensaje}
        </Aviso>
      )}

      <DataTable
        columnas={columnas}
        filas={productos}
        cargando={cargando}
        error={error}
        onReintentar={reintentar}
        vacio="No hay productos para mostrar."
        pie={(
          <Paginacion
            page={page}
            pageSize={pageSize}
            cantidad={productos.length}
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
