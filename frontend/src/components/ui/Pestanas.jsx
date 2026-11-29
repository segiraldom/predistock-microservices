import { NavLink, Outlet } from 'react-router-dom';

// Encabezado de una sección con subpáginas: título, pestañas y la página activa.
export default function Pestanas({ titulo, pestanas }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">{titulo}</h1>
      <nav aria-label={`Secciones: ${titulo}`} className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {pestanas.map((p) => (
          <NavLink
            key={p.ruta}
            to={p.ruta}
            end={p.exacta}
            className={({ isActive }) => `whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
              isActive
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {p.texto}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
