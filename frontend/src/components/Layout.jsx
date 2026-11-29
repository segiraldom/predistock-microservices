import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { KeyRound, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAlertasStock } from '../hooks/useAlertasStock';
import CampanaAlertas from './CampanaAlertas';
import ModalPassword from './ModalPassword';

const SECCIONES = [
  { ruta: '/analytics', texto: 'Analítica y ML', roles: ['ADMIN', 'ANALISTA'] },
  { ruta: '/catalogo', texto: 'Catálogo' },
  { ruta: '/existencias', texto: 'Existencias' },
  { ruta: '/usuarios', texto: 'Usuarios y Roles', roles: ['ADMIN'] },
];

// Estructura común: menú lateral fijo en pantallas anchas y plegable en móvil.
export default function Layout({ children }) {
  const { user, logout, hasRole } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const alertas = useAlertasStock();
  const [cambiandoPassword, setCambiandoPassword] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <header className="flex items-center gap-3 bg-slate-900 px-4 py-3 text-white md:hidden">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir menú"
          aria-expanded={abierto}
          className="cursor-pointer"
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className="flex-1 text-lg font-bold">PrediStock</span>
        <CampanaAlertas {...alertas} />
      </header>

      {abierto && (
        <div className="fixed inset-0 z-30 bg-slate-900/50 md:hidden" onClick={() => setAbierto(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between overflow-y-auto bg-slate-900 p-4 text-white transition-transform md:visible md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          abierto ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div>
          <div className="mb-8 flex items-center justify-between gap-2 px-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight">PrediStock</h2>
              <span className="text-xs text-slate-400">Rol: {user.rol}</span>
            </div>
            <div className="flex items-center gap-2">
              <CampanaAlertas {...alertas} onClick={() => setAbierto(false)} />
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar menú"
                className="cursor-pointer md:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <nav className="space-y-1 text-sm">
            {SECCIONES.filter((s) => !s.roles || hasRole(...s.roles)).map((s) => (
              <NavLink
                key={s.ruta}
                to={s.ruta}
                onClick={() => setAbierto(false)}
                className={({ isActive }) => `block rounded px-3 py-2 ${
                  isActive ? 'bg-indigo-600 font-medium text-white' : 'hover:bg-slate-800'
                }`}
              >
                {s.texto}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setAbierto(false);
              setCambiandoPassword(true);
            }}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" /> Cambiar contraseña
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>

      {cambiandoPassword && <ModalPassword onCerrar={() => setCambiandoPassword(false)} />}
    </div>
  );
}
