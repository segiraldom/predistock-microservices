import { useState } from 'react';
import { actualizarUmbral, registrarEnBodega } from '../../api/existencias';
import { ErrorFormulario } from '../../api/errors';
import { useAvisos } from '../../hooks/useAvisos';
import { useNombres } from '../../hooks/useNombres';
import { useStockDeBodega } from '../../hooks/useStockDeBodega';
import { avisarCambioDeStock } from '../../utils/eventos';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';
import SelectorBodega from './SelectorBodega';

// Registra un producto en una bodega o, con `existencia`, cambia sus umbrales.
export default function ModalStock({ existencia, bodegaInicial = '', onCerrar, onGuardado }) {
  const nombres = useNombres();
  const avisos = useAvisos();
  const [bodega, setBodega] = useState(String(existencia?.bodega_id ?? bodegaInicial));
  const [producto, setProducto] = useState('');
  const [minimo, setMinimo] = useState(String(existencia?.stock_minimo ?? '0'));
  const [maximo, setMaximo] = useState(String(existencia?.stock_maximo ?? ''));
  const stock = useStockDeBodega(existencia ? '' : bodega);
  // Solo se ofrecen los productos que la bodega todavía no tiene.
  const disponibles = nombres.productos.lista.filter((p) => !stock.porProducto.has(p.id));

  const guardar = async () => {
    if (maximo !== '' && Number(maximo) < Number(minimo)) {
      throw new ErrorFormulario('El stock máximo debe ser mayor o igual que el mínimo.');
    }
    const umbrales = { stock_minimo: minimo, stock_maximo: maximo === '' ? null : maximo };
    if (existencia) {
      await actualizarUmbral(existencia.id, umbrales);
      avisos.exito('Umbrales actualizados.');
    } else {
      await registrarEnBodega({ ...umbrales, bodega_id: Number(bodega), producto_id: Number(producto) });
      avisos.exito('Producto registrado en la bodega.');
    }
    avisarCambioDeStock();
    onGuardado();
  };

  return (
    <FormModal
      titulo={existencia ? 'Umbrales de stock' : 'Registrar producto en bodega'}
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      {(errores) => (
        <>
          {existencia ? (
            <p className="text-sm text-slate-600">
              {existencia.producto_nombre ?? nombres.producto(existencia.producto_id)}
              {' · '}{nombres.bodega(existencia.bodega_id)}
            </p>
          ) : (
            <>
              <SelectorBodega
                bodegas={nombres.bodegas}
                value={bodega}
                onChange={(v) => {
                  setBodega(v);
                  setProducto('');
                }}
              />
              <Campo
                etiqueta="Producto"
                como="select"
                required
                value={producto}
                error={errores.producto_id ?? stock.error?.mensaje ?? nombres.productos.error?.mensaje}
                onChange={(e) => setProducto(e.target.value)}
              >
                <option value="">
                  {nombres.productos.cargando || stock.cargando ? 'Cargando...' : 'Seleccione'}
                </option>
                {disponibles.map((p) => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
              </Campo>
            </>
          )}
          <Campo
            etiqueta="Stock mínimo"
            type="number"
            required
            min="0"
            step="0.001"
            value={minimo}
            error={errores.stock_minimo}
            onChange={(e) => setMinimo(e.target.value)}
          />
          <Campo
            etiqueta="Stock máximo (opcional)"
            type="number"
            min="0"
            step="0.001"
            value={maximo}
            error={errores.stock_maximo}
            onChange={(e) => setMaximo(e.target.value)}
          />
        </>
      )}
    </FormModal>
  );
}
