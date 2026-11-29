import { useState } from 'react';
import { crearTraslado } from '../../api/existencias';
import { ErrorFormulario } from '../../api/errors';
import { useAvisos } from '../../hooks/useAvisos';
import { useLineas } from '../../hooks/useLineas';
import { useNombres } from '../../hooks/useNombres';
import { usePermisos } from '../../hooks/usePermisos';
import { useStockDeBodega } from '../../hooks/useStockDeBodega';
import { avisarCambioDeStock } from '../../utils/eventos';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';
import ListaLineas from '../ui/ListaLineas';
import SelectorBodega from './SelectorBodega';
import SelectorProductoEnBodega from './SelectorProductoEnBodega';

export default function ModalTraslado({ onCerrar, onGuardado }) {
  const { bodegaPropia } = usePermisos();
  const nombres = useNombres();
  const avisos = useAvisos();
  const [origen, setOrigen] = useState(String(bodegaPropia ?? ''));
  const [destino, setDestino] = useState('');
  const detalle = useLineas({ producto_id: '', cantidad: '' });
  const stock = useStockDeBodega(origen);

  const guardar = async () => {
    const ids = detalle.lineas.map((l) => l.producto_id);
    if (new Set(ids).size !== ids.length) {
      throw new ErrorFormulario('Hay productos repetidos: deje cada producto en una sola línea.');
    }
    const traslado = await crearTraslado({
      bodega_origen_id: Number(origen),
      bodega_destino_id: Number(destino),
      detalle: detalle.lineas.map((l) => ({ producto_id: Number(l.producto_id), cantidad: l.cantidad })),
    });
    avisos.exito(`Traslado #${traslado.id} registrado.`);
    avisarCambioDeStock();
    onGuardado?.();
  };

  return (
    <FormModal
      titulo="Nuevo traslado"
      textoGuardar="Trasladar"
      ancho="amplio"
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectorBodega
          etiqueta="Bodega de origen"
          bodegas={nombres.bodegas}
          soloPropia={bodegaPropia}
          value={origen}
          onChange={(v) => {
            setOrigen(v);
            if (v === destino) setDestino('');
            detalle.reiniciar();
          }}
        />
        <SelectorBodega
          etiqueta="Bodega de destino"
          bodegas={nombres.bodegas}
          excluir={origen}
          value={destino}
          onChange={setDestino}
        />
      </div>
      <ListaLineas lineas={detalle.lineas} onAgregar={detalle.agregar} onQuitar={detalle.quitar}>
        {(linea) => (
          <>
            <div className="sm:col-span-3">
              <SelectorProductoEnBodega
                stock={stock}
                nombres={nombres}
                bodegaId={origen}
                value={linea.producto_id}
                onChange={(v) => detalle.cambiar(linea.clave, { producto_id: v })}
              />
            </div>
            <Campo
              etiqueta="Cantidad"
              type="number"
              required
              min="0.001"
              step="0.001"
              max={stock.porProducto.get(Number(linea.producto_id))?.cantidad}
              value={linea.cantidad}
              onChange={(e) => detalle.cambiar(linea.clave, { cantidad: e.target.value })}
            />
          </>
        )}
      </ListaLineas>
    </FormModal>
  );
}
