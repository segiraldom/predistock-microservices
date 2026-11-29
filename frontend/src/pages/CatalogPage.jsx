import { useCallback, useState } from 'react';
import { Search } from 'lucide-react';
import { actualizarProducto, darDeBajaProducto, listarProductos } from '../api/catalogo';
import DetalleProducto from '../components/catalogo/DetalleProducto';
import ModalProducto from '../components/catalogo/ModalProducto';
import ServiceStatusCard from '../components/ServiceStatusCard';
import AccionesRegistro from '../components/ui/AccionesRegistro';
import Aviso from '../components/ui/Aviso';
import Boton from '../components/ui/Boton';
import Campo from '../components/ui/Campo';
import ConfirmarEstado from '../components/ui/ConfirmarEstado';
import DataTable from '../components/ui/DataTable';
import Insignia from '../components/ui/Insignia';
import Paginacion from '../components/ui/Paginacion';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useConsulta';
import { useFiltrosUrl } from '../hooks/useFiltrosUrl';
import { useInvalidar } from '../hooks/useInvalidar';
import { useReferencia } from '../hooks/useReferencia';
import { ordenarComoArbol } from '../utils/categorias';
import { formatoMoneda } from '../utils/formato';

export default function CatalogPage() {
  const { hasRole } = useAuth();
  const { leer, page, pageSize, cambiar, limpiar, hayParametros } = useFiltrosUrl();
  const esAdmin = hasRole('ADMIN');
  const invalidar = useInvalidar();
  const [productoAbierto, setProductoAbierto] = useState(null);
  const [accion, setAccion] = useState(null); // { tipo, producto }

  const nombre = leer('nombre');
  const codigo = leer('codigo');
  const categoriaId = leer('categoria_id');
  const proveedorId = leer('proveedor_id');
  const activo = leer('activo') === 'false' ? 'false' : 'true';

  const consulta = useCallback(() => listarProductos({
    nombre,
    codigo,
    categoria_id: categoriaId,
    proveedor_id: proveedorId,
    activo,
    page,
    page_size: pageSize,
  }), [nombre, codigo, categoriaId, proveedorId, activo, page, pageSize]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const categorias = useReferencia('categorias');
  const proveedores = useReferencia('proveedores');
  const productos = datos?.items ?? [];

  const listaFallida = [categorias, proveedores].filter((l) => l.error);
  const reintentarListas = () => listaFallida.forEach((l) => l.recargar());
  // Reintenta la tabla y, si también fallaron, las listas de los filtros.
  const reintentar = () => {
    recargar();
    reintentarListas();
  };

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-catalogo (Django)" port="8001" onRetry={reintentar} />;
  }

  const buscar = (e) => {
    e.preventDefault();
    const formulario = new FormData(e.currentTarget);
    cambiar({ nombre: formulario.get('nombre').trim(), codigo: formulario.get('codigo').trim() });
  };

  const columnas = [
    { clave: 'codigo', titulo: 'Código', clase: 'whitespace-nowrap' },
    {
      clave: 'nombre',
      titulo: 'Producto',
      render: (p) => (
        <button
          type="button"
          onClick={() => setProductoAbierto(p.id)}
          className="text-left font-medium text-indigo-700 hover:underline cursor-pointer"
        >
          {p.nombre}
        </button>
      ),
    },
    {
      clave: 'categoria_id',
      titulo: 'Categoría',
      render: (p) => categorias.porId.get(p.categoria_id)?.nombre ?? (categorias.cargando ? '…' : '—'),
    },
    { clave: 'precio_venta', titulo: 'Precio de venta', render: (p) => formatoMoneda(p.precio_venta) },
    {
      clave: 'activo',
      titulo: 'Estado',
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          <Insignia tono={p.activo ? 'verde' : 'gris'}>{p.activo ? 'Activo' : 'Inactivo'}</Insignia>
          {p.es_perecedero && <Insignia tono="ambar">Perecedero</Insignia>}
        </div>
      ),
    },
  ];

  if (esAdmin) {
    columnas.push({
      clave: 'acciones',
      titulo: 'Acciones',
      render: (p) => (
        <AccionesRegistro
          activo={p.activo}
          onEditar={() => setAccion({ tipo: 'editar', producto: p })}
          onBaja={() => setAccion({ tipo: 'baja', producto: p })}
          onReactivar={() => setAccion({ tipo: 'reactivar', producto: p })}
        />
      ),
    });
  }

  const cerrarAccion = () => setAccion(null);
  const guardado = () => {
    recargar();
    invalidar('productos');
  };
  const reactivar = accion?.tipo === 'reactivar';

  return (
    <div className="space-y-4">
      {esAdmin && (
        <div className="flex justify-end">
          <Boton onClick={() => setAccion({ tipo: 'editar' })}>Nuevo producto</Boton>
        </div>
      )}

      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        {/* La clave repone el texto de las cajas cuando los filtros cambian desde la URL. */}
        <form
          key={`${nombre}|${codigo}`}
          onSubmit={buscar}
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[2fr_1fr_auto]"
        >
          <Campo etiqueta="Nombre" name="nombre" type="search" defaultValue={nombre} placeholder="Parte del nombre" />
          <Campo etiqueta="Código exacto" name="codigo" type="search" defaultValue={codigo} placeholder="PRD-001" />
          <Boton type="submit"><Search className="w-4 h-4" /> Buscar</Boton>
        </form>

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <Campo
            etiqueta="Categoría"
            como="select"
            value={categoriaId}
            onChange={(e) => cambiar({ categoria_id: e.target.value })}
          >
            <option value="">Todas</option>
            {ordenarComoArbol(categorias.lista).map((c) => (
              <option key={c.id} value={c.id}>{`${'   '.repeat(c.nivel)}${c.nombre}`}</option>
            ))}
          </Campo>
          <Campo
            etiqueta="Proveedor"
            como="select"
            value={proveedorId}
            onChange={(e) => cambiar({ proveedor_id: e.target.value })}
          >
            <option value="">Todos</option>
            {proveedores.lista.map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
          </Campo>
          <Campo
            etiqueta="Estado"
            como="select"
            value={activo}
            onChange={(e) => cambiar({ activo: e.target.value === 'false' ? 'false' : '' })}
          >
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </Campo>
          <Boton variante="secundario" onClick={limpiar} disabled={!hayParametros}>Limpiar filtros</Boton>
        </div>
      </div>

      {!error && listaFallida.length > 0 && (
        <Aviso onReintentar={reintentarListas}>
          No se pudieron cargar las opciones de los filtros: {listaFallida[0].error.mensaje}
        </Aviso>
      )}

      <DataTable
        columnas={columnas}
        filas={productos}
        cargando={cargando}
        error={error}
        onReintentar={reintentar}
        vacio="No hay productos que coincidan con los filtros."
        pie={(
          <Paginacion
            page={page}
            pageSize={pageSize}
            cantidad={productos.length}
            total={datos?.total ?? null}
            hayMas={datos?.hayMas ?? false}
            cargando={cargando}
            onPagina={(p) => cambiar({ page: p })}
            onTamano={(t) => cambiar({ page_size: t })}
          />
        )}
      />

      {productoAbierto !== null && (
        <DetalleProducto productoId={productoAbierto} onCerrar={() => setProductoAbierto(null)} />
      )}
      {accion?.tipo === 'editar' && (
        <ModalProducto producto={accion.producto} onCerrar={cerrarAccion} onGuardado={guardado} />
      )}
      {(accion?.tipo === 'baja' || reactivar) && (
        <ConfirmarEstado
          reactivar={reactivar}
          nombre={accion.producto.nombre}
          efecto="El producto dejará de ofrecerse en nuevas operaciones. Su historial se conserva."
          onCerrar={cerrarAccion}
          onHecho={guardado}
          onConfirmar={() => {
            const { id, ...datosProducto } = accion.producto;
            return reactivar
              ? actualizarProducto(id, { ...datosProducto, activo: true })
              : darDeBajaProducto(id);
          }}
        />
      )}
    </div>
  );
}
