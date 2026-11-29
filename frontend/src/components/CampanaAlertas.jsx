import { Link } from 'react-router-dom';
import { Bell, BellOff } from 'lucide-react';

export default function CampanaAlertas({ cantidad, fallo, enlace, onClick }) {
  let descripcion = 'Consultando alertas de stock';
  if (fallo) descripcion = 'No se pudieron consultar las alertas de stock';
  else if (cantidad === 0) descripcion = 'Sin productos bajo el stock mínimo';
  else if (cantidad !== null) {
    descripcion = cantidad === 1
      ? '1 registro bajo el stock mínimo'
      : `${cantidad} registros bajo el stock mínimo`;
  }
  const Icono = fallo ? BellOff : Bell;

  return (
    <Link
      to={enlace}
      onClick={onClick}
      title={descripcion}
      aria-label={descripcion}
      className="relative rounded-lg bg-slate-800 p-1.5 hover:bg-slate-700"
    >
      <Icono className="w-4 h-4 text-slate-300" />
      {!fallo && cantidad > 0 && (
        <span className="absolute -top-1 -right-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
          {cantidad > 99 ? '99+' : cantidad}
        </span>
      )}
    </Link>
  );
}
