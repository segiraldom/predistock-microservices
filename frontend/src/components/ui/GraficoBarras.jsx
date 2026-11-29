// Barras horizontales de una sola serie: el título nombra la medida y cada barra lleva su valor.
// datos: [{ clave, etiqueta, valor, texto }] (`texto` es el valor ya formateado)
export default function GraficoBarras({ titulo, datos }) {
  const maximo = Math.max(0, ...datos.map((d) => d.valor));

  return (
    <figure className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <figcaption className="mb-3 text-sm font-semibold text-slate-800">{titulo}</figcaption>
      <ul className="space-y-2">
        {datos.map((d) => (
          <li
            key={d.clave}
            title={`${d.etiqueta}: ${d.texto}`}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,14rem)_1fr_9rem]"
          >
            <span className="truncate text-slate-700">{d.etiqueta}</span>
            <span aria-hidden="true" className="order-last col-span-2 h-3 sm:order-none sm:col-span-1">
              <span
                className="block h-full rounded-r bg-indigo-600"
                style={{ width: `${maximo > 0 ? (Math.max(0, d.valor) / maximo) * 100 : 0}%` }}
              />
            </span>
            <span className="text-right tabular-nums text-slate-600">{d.texto}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
