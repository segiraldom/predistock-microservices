import { ChevronLeft, ChevronRight } from 'lucide-react';
import Boton from './Boton';

const TAMANOS = [20, 50, 100];

// `total` puede ser null cuando el API no permite conocerlo; entonces decide `hayMas`.
export default function Paginacion({
  page, pageSize, cantidad, total, hayMas, cargando = false, onPagina, onTamano,
}) {
  const desde = (page - 1) * pageSize + 1;
  const hasta = desde + cantidad - 1;
  let resumen = 'Sin resultados en esta página';
  if (cantidad > 0) resumen = total === null ? `${desde}–${hasta}` : `${desde}–${hasta} de ${total}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-3 py-2 text-sm text-slate-600">
      <span>{cargando ? 'Cargando...' : resumen}</span>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2">
          Por página
          <select
            value={pageSize}
            onChange={(e) => onTamano(Number(e.target.value))}
            className="rounded-md border border-slate-300 bg-white px-2 py-1"
          >
            {TAMANOS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <Boton
          variante="secundario"
          className="px-2 py-1"
          aria-label="Página anterior"
          disabled={cargando || page <= 1}
          onClick={() => onPagina(page - 1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </Boton>
        <span>
          Página {page}{total === null ? '' : ` de ${Math.max(1, Math.ceil(total / pageSize))}`}
        </span>
        <Boton
          variante="secundario"
          className="px-2 py-1"
          aria-label="Página siguiente"
          disabled={cargando || !hayMas}
          onClick={() => onPagina(page + 1)}
        >
          <ChevronRight className="w-4 h-4" />
        </Boton>
      </div>
    </div>
  );
}
