import Campo from '../ui/Campo';

// Lista de bodegas activas. `soloPropia` fija la bodega del operador.
export default function SelectorBodega({
  bodegas, etiqueta = 'Bodega', value, onChange, soloPropia = null, excluir = '',
}) {
  const opciones = bodegas.lista.filter((b) => (
    (soloPropia === null || b.id === soloPropia) && String(b.id) !== String(excluir)
  ));

  return (
    <Campo
      etiqueta={etiqueta}
      como="select"
      required
      value={value}
      error={bodegas.error?.mensaje}
      disabled={soloPropia !== null}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{bodegas.cargando ? 'Cargando...' : 'Seleccione'}</option>
      {opciones.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
    </Campo>
  );
}
