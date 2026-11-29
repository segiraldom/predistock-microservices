import { useState } from 'react';
import { crearDevolucion } from '../../api/existencias';
import { ErrorFormulario } from '../../api/errors';
import { useAvisos } from '../../hooks/useAvisos';
import { useLineas } from '../../hooks/useLineas';
import { useNombres } from '../../hooks/useNombres';
import { usePermisos } from '../../hooks/usePermisos';
import { useReferencia } from '../../hooks/useReferencia';
import { useStockDeBodega } from '../../hooks/useStockDeBodega';
import { avisarCambioDeStock } from '../../utils/eventos';
import { CONDICIONES, TIPOS_DEVOLUCION } from '../../utils/operaciones';
import Campo from '../ui/Campo';
import FormModal from '../ui/FormModal';
import ListaLineas from '../ui/ListaLineas';
import SelectorBodega from './SelectorBodega';
import SelectorProductoEnBodega from './SelectorProductoEnBodega';

export default function ModalDevolucion({ onCerrar, onGuardado }) {
  const { bodegaPropia } = usePermisos();
  const nombres = useNombres();
  const proveedores = useReferencia('proveedores');
  const avisos = useAvisos();
  const [form, setForm] = useState(() => ({
    tipo: 'CLIENTE',
    bodega_id: String(bodegaPropia ?? ''),
    proveedor_id: '',
    referencia_cliente: '',
    motivo: '',
  }));
  const cambiar = (cambios) => setForm((f) => ({ ...f, ...cambios }));
  const detalle = useLineas({ producto_id: '', cantidad: '', condicion: 'APTO' });
  const stock = useStockDeBodega(form.bodega_id);
  const deCliente = form.tipo === 'CLIENTE';

  const guardar = async () => {
    const claves = detalle.lineas.map((l) => `${l.producto_id}|${l.condicion}`);
    if (new Set(claves).size !== claves.length) {
      throw new ErrorFormulario('Hay líneas repetidas: use una sola por producto y condición.');
    }
    const devolucion = {
      tipo: form.tipo,
      bodega_id: Number(form.bodega_id),
      motivo: form.motivo.trim(),
      detalle: detalle.lineas.map((l) => ({
        producto_id: Number(l.producto_id), cantidad: l.cantidad, condicion: l.condicion,
      })),
    };
    if (!deCliente) devolucion.proveedor_id = Number(form.proveedor_id);
    if (deCliente && form.referencia_cliente.trim()) {
      devolucion.referencia_cliente = form.referencia_cliente.trim();
    }
    const creada = await crearDevolucion(devolucion);
    avisos.exito(`Devolución #${creada.id} registrada.`);
    avisarCambioDeStock();
    onGuardado?.();
  };

  return (
    <FormModal titulo="Nueva devolución" textoGuardar="Registrar" ancho="amplio" onGuardar={guardar} onCerrar={onCerrar}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo etiqueta="Tipo" como="select" value={form.tipo} onChange={(e) => cambiar({ tipo: e.target.value })}>
          {Object.entries(TIPOS_DEVOLUCION).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
        </Campo>
        <SelectorBodega
          bodegas={nombres.bodegas}
          soloPropia={bodegaPropia}
          value={form.bodega_id}
          onChange={(v) => {
            cambiar({ bodega_id: v });
            detalle.reiniciar();
          }}
        />
        {deCliente ? (
          <Campo
            etiqueta="Referencia del cliente (opcional)"
            maxLength={50}
            value={form.referencia_cliente}
            onChange={(e) => cambiar({ referencia_cliente: e.target.value })}
          />
        ) : (
          <Campo
            etiqueta="Proveedor"
            como="select"
            required
            value={form.proveedor_id}
            error={proveedores.error?.mensaje}
            onChange={(e) => cambiar({ proveedor_id: e.target.value })}
          >
            <option value="">{proveedores.cargando ? 'Cargando...' : 'Seleccione'}</option>
            {proveedores.lista.map((p) => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
          </Campo>
        )}
        <Campo
          etiqueta="Motivo"
          required
          maxLength={255}
          value={form.motivo}
          onChange={(e) => cambiar({ motivo: e.target.value })}
        />
      </div>
      <p className="text-sm text-slate-600">
        {deCliente
          ? 'Las unidades aptas vuelven al stock; las averiadas quedan registradas sin sumar.'
          : 'Las unidades devueltas al proveedor se descuentan del stock.'}
      </p>
      <ListaLineas lineas={detalle.lineas} onAgregar={detalle.agregar} onQuitar={detalle.quitar}>
        {(linea) => (
          <>
            <div className="sm:col-span-2">
              <SelectorProductoEnBodega
                stock={stock}
                nombres={nombres}
                bodegaId={form.bodega_id}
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
              max={deCliente ? undefined : stock.porProducto.get(Number(linea.producto_id))?.cantidad}
              value={linea.cantidad}
              onChange={(e) => detalle.cambiar(linea.clave, { cantidad: e.target.value })}
            />
            <Campo
              etiqueta="Condición"
              como="select"
              value={linea.condicion}
              onChange={(e) => detalle.cambiar(linea.clave, { condicion: e.target.value })}
            >
              {Object.entries(CONDICIONES).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </Campo>
          </>
        )}
      </ListaLineas>
    </FormModal>
  );
}
