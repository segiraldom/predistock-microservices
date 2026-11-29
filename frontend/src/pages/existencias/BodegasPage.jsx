import { useCallback, useState } from 'react';
import { actualizarBodega, listarBodegas } from '../../api/existencias';
import ModalBodega from '../../components/existencias/ModalBodega';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import AccionesRegistro from '../../components/ui/AccionesRegistro';
import Boton from '../../components/ui/Boton';
import Campo from '../../components/ui/Campo';
import ConfirmarEstado from '../../components/ui/ConfirmarEstado';
import DataTable from '../../components/ui/DataTable';
import Insignia from '../../components/ui/Insignia';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';
import { useInvalidar } from '../../hooks/useInvalidar';
import { usePermisos } from '../../hooks/usePermisos';
import { avisarCambioDeStock } from '../../utils/eventos';

export default function BodegasPage() {
  const { esAdmin } = usePermisos();
  const { leer, cambiar } = useFiltrosUrl();
  const activa = leer('activa') === 'false' ? 'false' : 'true';
  const consulta = useCallback(() => listarBodegas({ activa }), [activa]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);
  const invalidar = useInvalidar();
  const [accion, setAccion] = useState(null); // { tipo, bodega }

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-existencias (Django)" port="8002" onRetry={recargar} />;
  }

  const cerrar = () => setAccion(null);
  const guardado = () => {
    recargar();
    invalidar('bodegas');
    avisarCambioDeStock();
  };

  const columnas = [
    { clave: 'codigo', titulo: 'Código', clase: 'whitespace-nowrap' },
    { clave: 'nombre', titulo: 'Nombre', clase: 'font-medium' },
    { clave: 'region', titulo: 'Región' },
    { clave: 'ciudad', titulo: 'Ciudad', render: (b) => b.ciudad || '—' },
    {
      clave: 'activa',
      titulo: 'Estado',
      render: (b) => <Insignia tono={b.activa ? 'verde' : 'gris'}>{b.activa ? 'Activa' : 'Inactiva'}</Insignia>,
    },
  ];
  if (esAdmin) {
    columnas.push({
      clave: 'acciones',
      titulo: 'Acciones',
      render: (b) => (
        <AccionesRegistro
          activo={b.activa}
          onEditar={() => setAccion({ tipo: 'editar', bodega: b })}
          onBaja={() => setAccion({ tipo: 'baja', bodega: b })}
          onReactivar={() => setAccion({ tipo: 'reactivar', bodega: b })}
        />
      ),
    });
  }

  const reactivar = accion?.tipo === 'reactivar';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Campo
          etiqueta="Estado"
          como="select"
          className="w-48"
          value={activa}
          onChange={(e) => cambiar({ activa: e.target.value === 'false' ? 'false' : '' })}
        >
          <option value="true">Activas</option>
          <option value="false">Inactivas</option>
        </Campo>
        {esAdmin && <Boton onClick={() => setAccion({ tipo: 'editar' })}>Nueva bodega</Boton>}
      </div>

      <DataTable
        columnas={columnas}
        filas={datos ?? []}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay bodegas con ese estado."
      />

      {accion?.tipo === 'editar' && (
        <ModalBodega bodega={accion.bodega} onCerrar={cerrar} onGuardado={guardado} />
      )}
      {(accion?.tipo === 'baja' || reactivar) && (
        <ConfirmarEstado
          reactivar={reactivar}
          nombre={accion.bodega.nombre}
          efecto="La bodega no aceptará nuevas operaciones. Su stock e historial se conservan."
          onCerrar={cerrar}
          onHecho={guardado}
          onConfirmar={() => {
            const { id, ...datosBodega } = accion.bodega;
            return actualizarBodega(id, { ...datosBodega, activa: reactivar });
          }}
        />
      )}
    </div>
  );
}
