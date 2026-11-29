import { useAvisos } from '../../hooks/useAvisos';
import ConfirmDialog from './ConfirmDialog';

// Confirmación para dar de baja (`reactivar` = false) o reactivar un registro.
export default function ConfirmarEstado({ reactivar, nombre, efecto, onConfirmar, onHecho, onCerrar }) {
  const avisos = useAvisos();
  const verbo = reactivar ? 'Reactivar' : 'Dar de baja';

  return (
    <ConfirmDialog
      titulo={`${verbo}: ${nombre}`}
      mensaje={reactivar ? 'El registro volverá a estar activo.' : efecto}
      textoConfirmar={verbo}
      peligro={!reactivar}
      onCerrar={onCerrar}
      onConfirmar={async () => {
        await onConfirmar();
        avisos.exito(`${nombre}: ${reactivar ? 'reactivado' : 'dado de baja'}.`);
        onHecho();
      }}
    />
  );
}
