import Boton from './Boton';

// Acciones de un registro que se puede dar de baja y reactivar.
export default function AccionesRegistro({ activo, onEditar, onBaja, onReactivar }) {
  return (
    <div className="flex gap-2">
      <Boton variante="secundario" onClick={onEditar}>Editar</Boton>
      {activo
        ? <Boton variante="secundario" className="text-red-600" onClick={onBaja}>Dar de baja</Boton>
        : <Boton variante="secundario" onClick={onReactivar}>Reactivar</Boton>}
    </div>
  );
}
