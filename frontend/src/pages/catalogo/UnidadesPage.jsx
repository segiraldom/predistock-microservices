import { useState } from 'react';
import {
  actualizarUnidad, crearUnidad, eliminarUnidad, listarUnidades,
} from '../../api/catalogo';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import Boton from '../../components/ui/Boton';
import Campo from '../../components/ui/Campo';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import DataTable from '../../components/ui/DataTable';
import FormModal from '../../components/ui/FormModal';
import { useAuth } from '../../context/AuthContext';
import { useAvisos } from '../../hooks/useAvisos';
import { useConsulta } from '../../hooks/useConsulta';
import { useInvalidar } from '../../hooks/useInvalidar';

function ModalUnidad({ unidad, onCerrar, onGuardado }) {
  const avisos = useAvisos();
  const [codigo, setCodigo] = useState(unidad?.codigo ?? '');
  const [nombre, setNombre] = useState(unidad?.nombre ?? '');

  const guardar = async () => {
    const datos = { codigo: codigo.trim(), nombre: nombre.trim() };
    if (unidad) await actualizarUnidad(unidad.id, datos);
    else await crearUnidad(datos);
    avisos.exito(unidad ? 'Unidad actualizada.' : 'Unidad creada.');
    onGuardado();
  };

  return (
    <FormModal titulo={unidad ? 'Editar unidad' : 'Nueva unidad'} onGuardar={guardar} onCerrar={onCerrar}>
      {(errores) => (
        <>
          <Campo
            etiqueta="Código"
            required
            maxLength={10}
            value={codigo}
            error={errores.codigo}
            onChange={(e) => setCodigo(e.target.value)}
          />
          <Campo
            etiqueta="Nombre"
            required
            maxLength={50}
            value={nombre}
            error={errores.nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </>
      )}
    </FormModal>
  );
}

export default function UnidadesPage() {
  const { hasRole } = useAuth();
  const esAdmin = hasRole('ADMIN');
  const { datos, cargando, error, recargar } = useConsulta(listarUnidades);
  const invalidar = useInvalidar();
  const avisos = useAvisos();
  const [accion, setAccion] = useState(null); // { tipo, unidad }

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-catalogo (Django)" port="8001" onRetry={recargar} />;
  }

  const cerrar = () => setAccion(null);
  const guardado = () => {
    recargar();
    invalidar('unidades');
  };

  const columnas = [
    { clave: 'codigo', titulo: 'Código', clase: 'font-medium' },
    { clave: 'nombre', titulo: 'Nombre' },
  ];
  if (esAdmin) {
    columnas.push({
      clave: 'acciones',
      titulo: 'Acciones',
      render: (u) => (
        <div className="flex gap-2">
          <Boton variante="secundario" onClick={() => setAccion({ tipo: 'editar', unidad: u })}>Editar</Boton>
          <Boton variante="secundario" className="text-red-600" onClick={() => setAccion({ tipo: 'eliminar', unidad: u })}>
            Eliminar
          </Boton>
        </div>
      ),
    });
  }

  return (
    <div className="space-y-4">
      {esAdmin && (
        <div className="flex justify-end">
          <Boton onClick={() => setAccion({ tipo: 'editar' })}>Nueva unidad</Boton>
        </div>
      )}

      <DataTable
        columnas={columnas}
        filas={datos ?? []}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay unidades de medida."
      />

      {accion?.tipo === 'editar' && (
        <ModalUnidad unidad={accion.unidad} onCerrar={cerrar} onGuardado={guardado} />
      )}
      {accion?.tipo === 'eliminar' && (
        <ConfirmDialog
          titulo={`Eliminar unidad ${accion.unidad.codigo}`}
          mensaje="La unidad se borrará de forma definitiva. Solo es posible si ningún producto la usa."
          textoConfirmar="Eliminar"
          peligro
          onCerrar={cerrar}
          onConfirmar={async () => {
            await eliminarUnidad(accion.unidad.id);
            avisos.exito('Unidad eliminada.');
            guardado();
          }}
        />
      )}
    </div>
  );
}
