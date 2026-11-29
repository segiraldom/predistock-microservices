import { NavLink, Outlet } from 'react-router-dom';

const PESTANAS = [
  { ruta: '/existencias', texto: 'Stock', exacta: true },
  { ruta: '/existencias/movimientos', texto: 'Movimientos' },
  { ruta: '/existencias/traslados', texto: 'Traslados' },
  { ruta: '/existencias/ordenes', texto: 'Órdenes de compra' },
  { ruta: '/existencias/devoluciones', texto: 'Devoluciones' },
  { ruta: '/existencias/lotes', texto: 'Lotes' },
];

export default function SeccionExistencias() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Control de Existencias por Bodega</h1>
      <nav aria-label="Secciones de existencias" className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {PESTANAS.map((p) => (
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
