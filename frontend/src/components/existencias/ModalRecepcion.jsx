import { useState } from 'react';
import { recibirOrden } from '../../api/existencias';
import { ErrorFormulario } from '../../api/errors';
import { useAvisos } from '../../hooks/useAvisos';
import { useNombres } from '../../hooks/useNombres';
import { avisarCambioDeStock } from '../../utils/eventos';
import { formatoCantidad } from '../../utils/formato';
import { pendienteDe } from '../../utils/operaciones';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';

// Recepción total o parcial: las líneas sin cantidad se dejan para después.
export default function ModalRecepcion({ orden, onCerrar, onGuardado }) {
  const nombres = useNombres();
  const avisos = useAvisos();
  const [lineas, setLineas] = useState(() => orden.detalle
    .filter((d) => pendienteDe(d) > 0)
    .map((d) => ({
      detalle_id: d.id,
      producto_id: d.producto_id,
      pendiente: pendienteDe(d),
      cantidad: String(pendienteDe(d)),
      numero_lote: '',
      fecha_vencimiento: '',
    })));

  const cambiar = (id, cambios) => setLineas(
    (ls) => ls.map((l) => (l.detalle_id === id ? { ...l, ...cambios } : l)),
  );

  const guardar = async () => {
    const recibidas = lineas.filter((l) => Number(l.cantidad) > 0);
    if (recibidas.length === 0) {
      throw new ErrorFormulario('Indique la cantidad recibida en al menos una línea.');
    }
    const actualizada = await recibirOrden(orden.id, recibidas.map((l) => {
      const linea = { detalle_id: l.detalle_id, cantidad: l.cantidad };
      if (nombres.esPerecedero(l.producto_id)) {
        linea.numero_lote = l.numero_lote.trim();
        linea.fecha_vencimiento = l.fecha_vencimiento;
      }
      return linea;
    }));
    const completa = actualizada?.estado === 'RECIBIDA';
    avisos.exito(`Recepción registrada en la orden ${orden.numero}${completa ? ' (completa)' : ''}.`);
    avisarCambioDeStock();
    onGuardado?.();
  };

  return (
    <FormModal
      titulo={`Recibir orden ${orden.numero}`}
      textoGuardar="Registrar recepción"
      ancho="amplio"
      onGuardar={guardar}
      onCerrar={onCerrar}
    >
      <p className="text-sm text-slate-600">
        La mercancía entra a {nombres.bodega(orden.bodega_id)}. Deje en cero lo que no haya llegado.
      </p>
      {lineas.map((l) => {
        const pideLote = nombres.esPerecedero(l.producto_id) && Number(l.cantidad) > 0;
        return (
          <fieldset key={l.detalle_id} className="rounded-md border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-800">
              {nombres.producto(l.producto_id)}
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Campo
                etiqueta={`Cantidad (pendiente ${formatoCantidad(l.pendiente)})`}
                type="number"
                min="0"
                max={l.pendiente}
                step="0.001"
                value={l.cantidad}
                onChange={(e) => cambiar(l.detalle_id, { cantidad: e.target.value })}
              />
              {nombres.esPerecedero(l.producto_id) && (
                <>
                  <Campo
                    etiqueta="Número de lote"
                    required={pideLote}
                    maxLength={30}
                    value={l.numero_lote}
                    onChange={(e) => cambiar(l.detalle_id, { numero_lote: e.target.value })}
                  />
                  <Campo
                    etiqueta="Fecha de vencimiento"
                    type="date"
                    required={pideLote}
                    value={l.fecha_vencimiento}
                    onChange={(e) => cambiar(l.detalle_id, { fecha_vencimiento: e.target.value })}
                  />
                </>
              )}
            </div>
          </fieldset>
        );
      })}
    </FormModal>
  );
}
