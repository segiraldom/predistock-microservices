import Boton from './Boton';

export default function PanelFiltros({ onLimpiar, hayFiltros, children }) {
  return (
    <div className="grid grid-cols-1 items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {children}
      <Boton variante="secundario" onClick={onLimpiar} disabled={!hayFiltros}>Limpiar filtros</Boton>
    </div>
  );
}
