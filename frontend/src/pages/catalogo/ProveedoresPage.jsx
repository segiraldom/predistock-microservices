import { useCallback, useState } from 'react';
import { Search } from 'lucide-react';
import { actualizarProveedor, darDeBajaProveedor, listarProveedores } from '../../api/catalogo';
import ModalProveedor from '../../components/catalogo/ModalProveedor';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import AccionesRegistro from '../../components/ui/AccionesRegistro';
import Boton from '../../components/ui/Boton';
import Campo from '../../components/ui/Campo';
import ConfirmarEstado from '../../components/ui/ConfirmarEstado';
import DataTable from '../../components/ui/DataTable';
import Insignia from '../../components/ui/Insignia';
import Paginacion from '../../components/ui/Paginacion';
import { useAuth } from '../../context/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';
import { useInvalidar } from '../../hooks/useInvalidar';
import { usePaginaLocal } from '../../hooks/usePaginaLocal';

export default function ProveedoresPage() {
  const { hasRole } = useAuth();
  const esAdmin = hasRole('ADMIN');
  const filtros = useFiltrosUrl();
  const { leer, cambiar, limpiar, hayParametros } = filtros;
  const razonSocial = leer('razon_social');
  const nit = leer('nit');
  const activo = leer('activo') === 'false' ? 'false' : 'true';

  const consulta = useCallback(
    () => listarProveedores({ razon_social: razonSocial, nit, activo }),
    [razonSocial, nit, activo],
  );
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const { visibles, paginacion } = usePaginaLocal(datos ?? [], filtros);
  const invalidar = useInvalidar();
  const [accion, setAccion] = useState(null); // { tipo, proveedor }

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-catalogo (Django)" port="8001" onRetry={recargar} />;
  }

  const buscar = (e) => {
    e.preventDefault();
    const formulario = new FormData(e.currentTarget);
    cambiar({ razon_social: formulario.get('razon_social').trim(), nit: formulario.get('nit').trim() });
  };
  const cerrar = () => setAccion(null);
  const guardado = () => {
    recargar();
    invalidar('proveedores');
  };

  const columnas = [
    { clave: 'nit', titulo: 'NIT', clase: 'whitespace-nowrap' },
    { clave: 'razon_social', titulo: 'Razón social', clase: 'font-medium' },
    { clave: 'ciudad', titulo: 'Ciudad', render: (p) => p.ciudad || '—' },
    { clave: 'telefono', titulo: 'Teléfono', render: (p) => p.telefono || '—' },
    { clave: 'email', titulo: 'Correo', render: (p) => p.email || '—' },
    {
      clave: 'activo',
      titulo: 'Estado',
      render: (p) => <Insignia tono={p.activo ? 'verde' : 'gris'}>{p.activo ? 'Activo' : 'Inactivo'}</Insignia>,
    },
  ];
  if (esAdmin) {
    columnas.push({
      clave: 'acciones',
      titulo: 'Acciones',
      render: (p) => (
        <AccionesRegistro
          activo={p.activo}
          onEditar={() => setAccion({ tipo: 'editar', proveedor: p })}
          onBaja={() => setAccion({ tipo: 'baja', proveedor: p })}
          onReactivar={() => setAccion({ tipo: 'reactivar', proveedor: p })}
        />
      ),
    });
  }

  const reactivar = accion?.tipo === 'reactivar';

  return (
    <div className="space-y-4">
      {esAdmin && (
        <div className="flex justify-end">
          <Boton onClick={() => setAccion({ tipo: 'editar' })}>Nuevo proveedor</Boton>
        </div>
      )}

      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <form
          key={`${razonSocial}|${nit}`}
          onSubmit={buscar}
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[2fr_1fr_auto]"
        >
          <Campo etiqueta="Razón social" name="razon_social" type="search" defaultValue={razonSocial} placeholder="Parte del nombre" />
          <Campo etiqueta="NIT exacto" name="nit" type="search" defaultValue={nit} />
          <Boton type="submit"><Search className="w-4 h-4" /> Buscar</Boton>
        </form>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto]">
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

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay proveedores que coincidan con los filtros."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {accion?.tipo === 'editar' && (
        <ModalProveedor proveedor={accion.proveedor} onCerrar={cerrar} onGuardado={guardado} />
      )}
      {(accion?.tipo === 'baja' || reactivar) && (
        <ConfirmarEstado
          reactivar={reactivar}
          nombre={accion.proveedor.razon_social}
          efecto="El proveedor no podrá usarse en nuevas órdenes de compra ni asociarse a productos."
          onCerrar={cerrar}
          onHecho={guardado}
          onConfirmar={() => {
            const { id, ...datosProveedor } = accion.proveedor;
            return reactivar
              ? actualizarProveedor(id, { ...datosProveedor, activo: true })
              : darDeBajaProveedor(id);
          }}
        />
      )}
    </div>
  );
}
