import { useCallback, useState } from 'react';
import { listarLotes, registrarMovimiento } from '../../api/existencias';
import { useAvisos } from '../../hooks/useAvisos';
import { useConsulta } from '../../hooks/useConsulta';
import { useNombres } from '../../hooks/useNombres';
import { usePermisos } from '../../hooks/usePermisos';
import { useStockDeBodega } from '../../hooks/useStockDeBodega';
import { avisarCambioDeStock } from '../../utils/eventos';
import { fechaLocal, formatoCantidad, formatoFecha } from '../../utils/formato';
import { TIPOS_MANUALES, TIPOS_MOVIMIENTO } from '../../utils/operaciones';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';
import SelectorBodega from './SelectorBodega';
import SelectorProductoEnBodega from './SelectorProductoEnBodega';

// En salidas: un lote concreto, o ninguno para que salga primero el que vence antes.
// Los vencidos no se ofrecen en salidas normales: se retiran con un ajuste de salida.
function SelectorLote({ bodegaId, productoId, sinVencidos, value, onChange }) {
  const consulta = useCallback(
    () => listarLotes({ bodega_id: bodegaId, producto_id: productoId }),
    [bodegaId, productoId],
  );
  const { datos, cargando, error } = useConsulta(consulta);
  const hoy = fechaLocal();
  const lotes = (datos ?? []).filter((l) => !sinVencidos || l.fecha_vencimiento >= hoy);

  return (
    <Campo
      etiqueta="Lote"
      className="sm:col-span-2"
      como="select"
      value={value}
      error={error?.mensaje}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{cargando ? 'Cargando...' : 'Automático (primero el que vence antes)'}</option>
      {lotes.map((l) => (
        <option key={l.id} value={l.id}>
          {l.numero_lote} · vence {formatoFecha(l.fecha_vencimiento)} · disp. {formatoCantidad(l.cantidad)}
        </option>
      ))}
    </Campo>
  );
}

// `inicial` permite abrir el formulario con datos puestos (p. ej. dar de baja un lote).
export default function ModalMovimiento({ inicial = {}, onCerrar, onGuardado }) {
  const { bodegaPropia } = usePermisos();
  const nombres = useNombres();
  const avisos = useAvisos();
  const [form, setForm] = useState(() => ({
    tipo: inicial.tipo ?? 'ENTRADA',
    bodega_id: String(bodegaPropia ?? inicial.bodega_id ?? ''),
    producto_id: String(inicial.producto_id ?? ''),
    cantidad: String(inicial.cantidad ?? ''),
    lote_id: String(inicial.lote_id ?? ''),
    numero_lote: '',
    fecha_vencimiento: '',
    motivo: inicial.motivo ?? '',
  }));
  const cambiar = (cambios) => setForm((f) => ({ ...f, ...cambios }));
  const stock = useStockDeBodega(form.bodega_id);

  const entra = TIPOS_MOVIMIENTO[form.tipo].entra;
  const esAjuste = form.tipo.startsWith('AJUSTE');
  const productoId = Number(form.producto_id);
  const perecedero = nombres.esPerecedero(productoId);

  const guardar = async () => {
    // Las claves sin valor se omiten: el API no acepta lote ni fecha en blanco.
    const movimiento = {
      tipo: form.tipo,
      bodega_id: Number(form.bodega_id),
      producto_id: productoId,
      cantidad: form.cantidad,
    };
    if (form.motivo.trim()) movimiento.motivo = form.motivo.trim();
    if (!entra && form.lote_id) movimiento.lote_id = Number(form.lote_id);
    if (entra && perecedero) {
      movimiento.numero_lote = form.numero_lote.trim();
      movimiento.fecha_vencimiento = form.fecha_vencimiento;
    }
    const creado = await registrarMovimiento(movimiento);
    avisos.exito(`Movimiento registrado. Saldo actual: ${formatoCantidad(creado.saldo_resultante)}.`);
    avisarCambioDeStock();
    onGuardado?.();
  };

  return (
    <FormModal titulo="Registrar movimiento" ancho="amplio" onGuardar={guardar} onCerrar={onCerrar}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Tipo"
          como="select"
          value={form.tipo}
          onChange={(e) => cambiar({ tipo: e.target.value, lote_id: '' })}
        >
          {TIPOS_MANUALES.map((t) => <option key={t} value={t}>{TIPOS_MOVIMIENTO[t].texto}</option>)}
        </Campo>
        <SelectorBodega
          bodegas={nombres.bodegas}
          soloPropia={bodegaPropia}
          value={form.bodega_id}
          onChange={(v) => cambiar({ bodega_id: v, producto_id: '', lote_id: '' })}
        />
        <SelectorProductoEnBodega
          stock={stock}
          nombres={nombres}
          bodegaId={form.bodega_id}
          value={form.producto_id}
          onChange={(v) => cambiar({ producto_id: v, lote_id: '' })}
        />
        <Campo
          etiqueta="Cantidad"
          type="number"
          required
          min="0.001"
          step="0.001"
          value={form.cantidad}
          onChange={(e) => cambiar({ cantidad: e.target.value })}
        />
        {entra && perecedero && (
          <>
            <Campo
              etiqueta="Número de lote"
              required
              maxLength={30}
              value={form.numero_lote}
              onChange={(e) => cambiar({ numero_lote: e.target.value })}
            />
            <Campo
              etiqueta="Fecha de vencimiento"
              type="date"
              required
              value={form.fecha_vencimiento}
              onChange={(e) => cambiar({ fecha_vencimiento: e.target.value })}
            />
          </>
        )}
        {!entra && perecedero && form.bodega_id && (
          <SelectorLote
            bodegaId={form.bodega_id}
            productoId={form.producto_id}
            sinVencidos={form.tipo === 'SALIDA'}
            value={form.lote_id}
            onChange={(v) => cambiar({ lote_id: v })}
          />
        )}
        <Campo
          etiqueta={esAjuste ? 'Motivo' : 'Motivo (opcional)'}
          className="sm:col-span-2"
          required={esAjuste}
          maxLength={255}
          value={form.motivo}
          onChange={(e) => cambiar({ motivo: e.target.value })}
        />
      </div>
    </FormModal>
  );
}
