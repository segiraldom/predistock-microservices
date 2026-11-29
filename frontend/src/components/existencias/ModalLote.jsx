import { useState } from 'react';
import { corregirLote } from '../../api/existencias';
import { ErrorFormulario } from '../../api/errors';
import { useAvisos } from '../../hooks/useAvisos';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';

// Solo se corrigen el número y el vencimiento; las cantidades cambian con movimientos.
export default function ModalLote({ lote, producto, onCerrar, onGuardado }) {
  const avisos = useAvisos();
  const [numero, setNumero] = useState(lote.numero_lote);
  const [fecha, setFecha] = useState(lote.fecha_vencimiento);

  const guardar = async () => {
    const cambios = {};
    if (numero.trim() !== lote.numero_lote) cambios.numero_lote = numero.trim();
    if (fecha !== lote.fecha_vencimiento) cambios.fecha_vencimiento = fecha;
    if (Object.keys(cambios).length === 0) throw new ErrorFormulario('No hay cambios para guardar.');
    await corregirLote(lote.id, cambios);
    avisos.exito('Lote corregido.');
    onGuardado?.();
  };

  return (
    <FormModal titulo="Corregir lote" onGuardar={guardar} onCerrar={onCerrar}>
      {(errores) => (
        <>
          <p className="text-sm text-slate-600">{producto}</p>
          <Campo
            etiqueta="Número de lote"
            required
            maxLength={30}
            value={numero}
            error={errores.numero_lote}
            onChange={(e) => setNumero(e.target.value)}
          />
          <Campo
            etiqueta="Fecha de vencimiento"
            type="date"
            required
            value={fecha}
            error={errores.fecha_vencimiento}
            onChange={(e) => setFecha(e.target.value)}
          />
        </>
      )}
    </FormModal>
  );
}
