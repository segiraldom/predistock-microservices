import Aviso from './Aviso';

// columnas: [{ clave, titulo, render?(fila), clase? }]
export default function DataTable({
  columnas, filas, cargando = false, error = null, onReintentar,
  vacio = 'No hay registros para mostrar.', claveFila = (fila) => fila.id, claseFila, pie,
}) {
  let estado = null;
  if (error) estado = <Aviso onReintentar={onReintentar}>{error.mensaje}</Aviso>;
  else if (filas.length === 0) {
    estado = <p className="py-4 text-center text-slate-500">{cargando ? 'Cargando...' : vacio}</p>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-busy={cargando}>
      <div className="overflow-x-auto">
        <table className={`w-full text-left text-sm ${cargando && filas.length > 0 ? 'opacity-50' : ''}`}>
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {columnas.map((c) => <th key={c.clave} className="p-3">{c.titulo}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!error && filas.map((fila) => (
              <tr key={claveFila(fila)} className={claseFila?.(fila)}>
                {columnas.map((c) => (
                  <td key={c.clave} className={`p-3 ${c.clase ?? ''}`}>
                    {c.render ? c.render(fila) : fila[c.clave]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {estado && <div className="p-3 text-sm">{estado}</div>}
      {pie}
    </div>
  );
}
