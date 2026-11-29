import { formatoCantidad } from '../../utils/formato';
import Campo from '../ui/Campo';

// Solo ofrece productos registrados en la bodega: el API rechaza los demás.
export default function SelectorProductoEnBodega({ stock, nombres, bodegaId, value, onChange }) {
  let vacia = 'Seleccione';
  if (!bodegaId) vacia = 'Elija primero la bodega';
  else if (stock.cargando) vacia = 'Cargando...';
  else if (stock.items.length === 0) vacia = 'La bodega no tiene productos';

  return (
    <Campo
      etiqueta="Producto"
      como="select"
      required
      value={value}
      error={stock.error?.mensaje}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{vacia}</option>
      {stock.items.map((e) => (
        <option key={e.id} value={e.producto_id}>
          {e.producto_nombre ?? nombres.producto(e.producto_id)} (disp. {formatoCantidad(e.cantidad)})
        </option>
      ))}
    </Campo>
  );
}
