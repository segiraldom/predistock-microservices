import { Plus, Trash2 } from 'lucide-react';
import Boton from './Boton';

// Detalle de un documento: `children(linea)` dibuja los campos de cada fila.
export default function ListaLineas({ lineas, onAgregar, onQuitar, children }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-semibold text-slate-800">Detalle</legend>
      {lineas.map((linea, i) => (
        <div key={linea.clave} className="flex items-end gap-2 rounded-md border border-slate-200 p-3">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-4">{children(linea)}</div>
          <Boton
            variante="secundario"
            className="px-2"
            aria-label={`Quitar línea ${i + 1}`}
            disabled={lineas.length === 1}
            onClick={() => onQuitar(linea.clave)}
          >
            <Trash2 className="w-4 h-4" />
          </Boton>
        </div>
      ))}
      <Boton variante="secundario" onClick={onAgregar}><Plus className="w-4 h-4" /> Agregar línea</Boton>
    </fieldset>
  );
}
