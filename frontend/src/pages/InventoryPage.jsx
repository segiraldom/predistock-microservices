import { useCallback, useState } from 'react';
import { listarStock } from '../api/existencias';
import ModalMovimiento from '../components/existencias/ModalMovimiento';
import ModalStock from '../components/existencias/ModalStock';
import ModalTraslado from '../components/existencias/ModalTraslado';
import ServiceStatusCard from '../components/ServiceStatusCard';
import Aviso from '../components/ui/Aviso';
import Boton from '../components/ui/Boton';
import Campo from '../components/ui/Campo';
import DataTable from '../components/ui/DataTable';
import Insignia from '../components/ui/Insignia';
import Paginacion from '../components/ui/Paginacion';
import { useConsulta } from '../hooks/useConsulta';
import { useFiltrosUrl } from '../hooks/useFiltrosUrl';
import { usePermisos } from '../hooks/usePermisos';
import { useReferencia } from '../hooks/useReferencia';
import { formatoCantidad } from '../utils/formato';
import { estadoDeStock } from '../utils/stock';

export default function InventoryPage() {
  const { puedeOperar, esAdmin } = usePermisos();
  const [modal, setModal] = useState(null);
  const [umbralDe, setUmbralDe] = useState(null);
  const { leer, page, pageSize, cambiar, limpiar, hayParametros } = useFiltrosUrl();

  const bodegaId = leer('bodega_id');
  const productoId = leer('producto_id');
  const bajoMinimo = leer('bajo_minimo') === 'true';

  const consulta = useCallback(() => listarStock({
    bodega_id: bodegaId,
    producto_id: productoId,
    bajo_minimo: bajoMinimo ? 'true' : '',
    page,
    page_size: pageSize,
  }), [bodegaId, productoId, bajoMinimo, page, pageSize]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const bodegas = useReferencia('bodegas');
  const productos = useReferencia('productos');
  const stock = datos?.items ?? [];

  const listaFallida = [bodegas, productos].filter((l) => l.error);
  const reintentarListas = () => listaFallida.forEach((l) => l.recargar());
  // Reintenta la tabla y, si también fallaron, las listas de los filtros.
  const reintentar = () => {
    recargar();
    reintentarListas();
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
      render: (e) => e.producto_nombre
        ?? productos.porId.get(e.producto_id)?.nombre
        ?? `Producto #${e.producto_id}`,
    },
    { clave: 'cantidad', titulo: 'Disponible', clase: 'font-bold', render: (e) => formatoCantidad(e.cantidad) },
    { clave: 'stock_minimo', titulo: 'Mínimo', clase: 'text-slate-500', render: (e) => formatoCantidad(e.stock_minimo) },
    { clave: 'stock_maximo', titulo: 'Máximo', clase: 'text-slate-500', render: (e) => formatoCantidad(e.stock_maximo) },
    {
      clave: 'estado',
      titulo: 'Estado',
      render: (e) => {
        const { texto, tono } = estadoDeStock(e);
        return <Insignia tono={tono}>{texto}</Insignia>;
      },
    },
  ];

  if (esAdmin) {
    columnas.push({
      clave: 'acciones',
      titulo: 'Acciones',
      render: (e) => <Boton variante="secundario" onClick={() => setUmbralDe(e)}>Umbrales</Boton>,
    });
  }

  return (
    <div className="space-y-4">
      {puedeOperar && (
        <div className="flex flex-wrap justify-end gap-2">
          {esAdmin && (
            <Boton variante="secundario" onClick={() => setModal('registro')}>Registrar producto</Boton>
          )}
          <Boton onClick={() => setModal('movimiento')}>Registrar movimiento</Boton>
          <Boton variante="oscuro" onClick={() => setModal('traslado')}>Nuevo traslado</Boton>
        </div>
      )}

      <div className="grid grid-cols-1 items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-[1fr_1fr_auto_auto]">
        <Campo
          etiqueta="Bodega"
          como="select"
          value={bodegaId}
          onChange={(e) => cambiar({ bodega_id: e.target.value })}
        >
          <option value="">Todas</option>
          {bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </Campo>
        <Campo
          etiqueta="Producto"
          como="select"
          value={productoId}
          onChange={(e) => cambiar({ producto_id: e.target.value })}
        >
          <option value="">{productos.cargando ? 'Cargando...' : 'Todos'}</option>
          {productos.lista.map((p) => (
            <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>
          ))}
        </Campo>
        <label className="flex items-center gap-2 py-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={bajoMinimo}
            onChange={(e) => cambiar({ bajo_minimo: e.target.checked ? 'true' : '' })}
            className="h-4 w-4 accent-indigo-600"
          />
          Solo bajo mínimo
        </label>
        <Boton variante="secundario" onClick={limpiar} disabled={!hayParametros}>Limpiar filtros</Boton>
      </div>

      {!error && listaFallida.length > 0 && (
        <Aviso onReintentar={reintentarListas}>
          No se pudieron cargar las opciones de los filtros: {listaFallida[0].error.mensaje}
        </Aviso>
      )}

      <DataTable
        columnas={columnas}
        filas={stock}
        cargando={cargando}
        error={error}
        onReintentar={reintentar}
        claseFila={(e) => (e.bajo_minimo ? 'bg-red-50' : undefined)}
        vacio="No hay existencias que coincidan con los filtros."
        pie={(
          <Paginacion
            page={page}
            pageSize={pageSize}
            cantidad={stock.length}
            total={datos?.total ?? null}
            hayMas={datos?.hayMas ?? false}
            cargando={cargando}
            onPagina={(p) => cambiar({ page: p })}
            onTamano={(t) => cambiar({ page_size: t })}
          />
        )}
      />

      {modal === 'movimiento' && (
        <ModalMovimiento
          inicial={{ bodega_id: bodegaId, producto_id: productoId }}
          onCerrar={() => setModal(null)}
          onGuardado={recargar}
        />
      )}
      {modal === 'traslado' && (
        <ModalTraslado onCerrar={() => setModal(null)} onGuardado={recargar} />
      )}
      {modal === 'registro' && (
        <ModalStock bodegaInicial={bodegaId} onCerrar={() => setModal(null)} onGuardado={recargar} />
      )}
      {umbralDe && (
        <ModalStock existencia={umbralDe} onCerrar={() => setUmbralDe(null)} onGuardado={recargar} />
      )}
    </div>
  );
}
