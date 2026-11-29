import { useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNombres } from '../../hooks/useNombres';
import { usePaginaLocal } from '../../hooks/usePaginaLocal';
import { useStockDeBodega } from '../../hooks/useStockDeBodega';
import { ajusteSugerido, ESTADOS_SUGERENCIA, estadoDeSugerencia } from '../../utils/analitica';
import { formatoCantidad } from '../../utils/formato';
import Aviso from '../ui/Aviso';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';
import DataTable from '../ui/DataTable';
import Insignia from '../ui/Insignia';
import Paginacion from '../ui/Paginacion';
import ModalTrasladoSugerido from './ModalTrasladoSugerido';

const ORDEN = Object.keys(ESTADOS_SUGERENCIA);

// Sugerencias de la bodega, primero las que piden actuar, junto al stock real de hoy.
export default function TablaSugerencias({ bodegaId, sugerencias, cargando }) {
  // Solo el administrador puede trasladar: el analista no tiene esa ruta en el gateway.
  const esAdmin = useAuth().hasRole('ADMIN');
  const nombres = useNombres();
  const stock = useStockDeBodega(bodegaId);
  const [estado, setEstado] = useState('');
  const [pagina, setPagina] = useState({ page: 1, pageSize: 20 });
  const [traslado, setTraslado] = useState(null); // { sugerencia, ajuste }

  const filas = sugerencias
    .filter((s) => !estado || s.status === estado)
    .sort((a, b) => ORDEN.indexOf(a.status) - ORDEN.indexOf(b.status));
  const { visibles, paginacion } = usePaginaLocal(filas, {
    ...pagina,
    cambiar: (c) => setPagina((p) => ({
      page: c.page ?? 1,
      pageSize: c.page_size ?? p.pageSize,
    })),
  });

  // Mientras no llegue el stock no se sabe cuánto hay: no se asume cero.
  const stockListo = !stock.cargando && !stock.error;
  const actual = (s) => stock.porProducto.get(s.product_id)?.cantidad ?? 0;

  const columnas = [
    {
      clave: 'producto',
      titulo: 'Producto',
      clase: 'font-medium',
      render: (s) => nombres.producto(s.product_id),
    },
    {
      clave: 'status',
      titulo: 'Estado',
      render: (s) => {
        const { texto, tono } = estadoDeSugerencia(s.status);
        return <Insignia tono={tono}>{texto}</Insignia>;
      },
    },
    {
      clave: 'actual',
      titulo: 'Stock actual',
      render: (s) => (stockListo ? formatoCantidad(actual(s)) : '…'),
    },
    {
      clave: 'optimal_stock',
      titulo: 'Óptimo sugerido',
      clase: 'font-bold text-amber-700',
      render: (s) => formatoCantidad(s.optimal_stock),
    },
  ];

  if (esAdmin) {
    columnas.push({
      clave: 'accion',
      titulo: 'Acción',
      render: (s) => {
        if (s.status !== 'RIESGO_QUIEBRE' && s.status !== 'SOBRESTOCK') return '—';
        if (!stockListo) return '…';
        const ajuste = ajusteSugerido(s, Number(actual(s)));
        if (!ajuste) {
          return <span className="text-xs text-slate-500">El stock actual ya no lo requiere</span>;
        }
        return (
          <Boton variante="secundario" onClick={() => setTraslado({ sugerencia: s, ajuste })}>
            Crear traslado
          </Boton>
        );
      },
    });
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-slate-800">
          <PackageCheck className="w-5 h-5 text-amber-600" /> Stock Sugerido (RFM_07)
        </h2>
        <Campo
          etiqueta="Estado"
          como="select"
          className="w-52"
          value={estado}
          onChange={(e) => {
            setEstado(e.target.value);
            setPagina((p) => ({ ...p, page: 1 }));
          }}
        >
          <option value="">Todos</option>
          {ORDEN.map((clave) => {
            const cantidad = sugerencias.filter((s) => s.status === clave).length;
            return <option key={clave} value={clave}>{ESTADOS_SUGERENCIA[clave].texto} ({cantidad})</option>;
          })}
        </Campo>
      </div>

      {stock.error && (
        <Aviso onReintentar={stock.recargar}>
          No se pudo consultar el stock actual: {stock.error.mensaje}
        </Aviso>
      )}

      <DataTable
        columnas={columnas}
        filas={visibles}
        cargando={cargando}
        vacio="No hay sugerencias para esta bodega."
        pie={<Paginacion {...paginacion} cargando={cargando} />}
      />

      {traslado && (
        <ModalTrasladoSugerido
          {...traslado}
          onCerrar={() => setTraslado(null)}
          onGuardado={stock.recargar}
        />
      )}
    </section>
  );
}
