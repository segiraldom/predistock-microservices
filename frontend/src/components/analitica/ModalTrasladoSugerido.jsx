import { useCallback, useState } from 'react';
import { crearTraslado, listarStock } from '../../api/existencias';
import { recorrerPaginas } from '../../api/paginacion';
import { useAvisos } from '../../hooks/useAvisos';
import { useConsulta } from '../../hooks/useConsulta';
import { useNombres } from '../../hooks/useNombres';
import { avisarCambioDeStock } from '../../utils/eventos';
import { formatoCantidad } from '../../utils/formato';
import SelectorBodega from '../existencias/SelectorBodega';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';

// Traslado que nace de una sugerencia (RFM_07). El producto y la bodega analizada quedan
// fijos: con un faltante es el destino y con un excedente, el origen.
export default function ModalTrasladoSugerido({
  sugerencia, ajuste, onCerrar, onGuardado,
}) {
  const nombres = useNombres();
  const avisos = useAvisos();
  const { product_id: productoId, warehouse_id: analizada } = sugerencia;
  const faltante = ajuste.tipo === 'faltante';
  const [otra, setOtra] = useState('');
  const [cantidad, setCantidad] = useState(faltante ? '' : String(ajuste.cantidad));

  const consulta = useCallback(
    () => recorrerPaginas((p) => listarStock({ ...p, producto_id: productoId })),
    [productoId],
  );
  const { datos, cargando, error } = useConsulta(consulta);
  const saldos = new Map((datos ?? []).map((e) => [e.bodega_id, Number(e.cantidad)]));

  // Para cubrir un faltante solo sirven las bodegas que tienen saldo del producto.
  const opciones = {
    ...nombres.bodegas,
    cargando: nombres.bodegas.cargando || cargando,
    error: nombres.bodegas.error ?? error,
    lista: faltante
      ? nombres.bodegas.lista.filter((b) => saldos.get(b.id) > 0)
      : nombres.bodegas.lista,
  };
  const disponible = saldos.get(faltante ? Number(otra) : analizada);

  const elegir = (valor) => {
    setOtra(valor);
    const saldo = saldos.get(Number(valor));
    if (faltante) setCantidad(saldo > 0 ? String(Math.min(ajuste.cantidad, saldo)) : '');
  };

  const guardar = async () => {
    const traslado = await crearTraslado({
      bodega_origen_id: faltante ? Number(otra) : analizada,
      bodega_destino_id: faltante ? analizada : Number(otra),
      sugerencia_id: sugerencia.id,
      detalle: [{ producto_id: productoId, cantidad }],
    });
    avisos.exito(`Traslado #${traslado.id} registrado.`);
    avisarCambioDeStock();
    onGuardado();
  };

  return (
    <FormModal titulo="Traslado sugerido" textoGuardar="Trasladar" onGuardar={guardar} onCerrar={onCerrar}>
      <div className="rounded-md bg-slate-50 p-3 text-sm text-slate-700">
        <p className="font-medium text-slate-800">{nombres.producto(productoId)}</p>
        <p>
          {faltante ? 'Destino' : 'Origen'}: {nombres.bodega(analizada)}.{' '}
          {faltante ? 'Faltan' : 'Sobran'} {formatoCantidad(ajuste.cantidad)} unidades frente al stock
          óptimo ({formatoCantidad(sugerencia.optimal_stock)}).
        </p>
      </div>
      <SelectorBodega
        etiqueta={faltante ? 'Bodega de origen' : 'Bodega de destino'}
        bodegas={opciones}
        excluir={analizada}
        value={otra}
        onChange={elegir}
      />
      <Campo
        etiqueta="Cantidad"
        type="number"
        required
        min="0.001"
        step="0.001"
        max={disponible}
        value={cantidad}
        onChange={(e) => setCantidad(e.target.value)}
      />
      {disponible !== undefined && (
        <p className="text-xs text-slate-500">Disponible en el origen: {formatoCantidad(disponible)}</p>
      )}
    </FormModal>
  );
}
