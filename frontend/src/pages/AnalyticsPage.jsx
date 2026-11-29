import { useCallback, useState } from 'react';
import { Play, TrendingUp, Layers } from 'lucide-react';
import { consultarAnalitica, entrenarModelos } from '../api/analitica';
import { leerError } from '../api/errors';
import ResultadoEntrenamiento from '../components/analitica/ResultadoEntrenamiento';
import TablaSugerencias from '../components/analitica/TablaSugerencias';
import Aviso from '../components/ui/Aviso';
import Boton from '../components/ui/Boton';
import DataTable from '../components/ui/DataTable';
import Insignia from '../components/ui/Insignia';
import { useConsulta } from '../hooks/useConsulta';
import { useNombres } from '../hooks/useNombres';
import { formatoCantidad, formatoFecha } from '../utils/formato';

const CLAVE_RESULTADO = 'predistock_resultado_entrenamiento';
const TONOS_ROTACION = { Alta: 'verde', Media: 'ambar', Baja: 'gris' };
const VACIO = [];

const resultadoGuardado = () => {
  const guardado = sessionStorage.getItem(CLAVE_RESULTADO);
  return guardado ? JSON.parse(guardado) : null;
};

export default function AnalyticsPage() {
  const [bodegaId, setBodegaId] = useState(1);
  const nombres = useNombres();
  const { bodegas } = nombres;
  const consulta = useCallback(() => consultarAnalitica(bodegaId), [bodegaId]);
  const { datos, cargando, error, recargar } = useConsulta(consulta);

  const [resultado, setResultado] = useState(resultadoGuardado);
  const [entrenando, setEntrenando] = useState(false);
  const [errorEntrenamiento, setErrorEntrenamiento] = useState('');

  const guardarResultado = (nuevo) => {
    const conHora = {
      ...nuevo,
      hora: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setResultado(conHora);
    sessionStorage.setItem(CLAVE_RESULTADO, JSON.stringify(conHora));
  };

  const entrenar = async () => {
    setEntrenando(true);
    setErrorEntrenamiento('');
    try {
      const data = await entrenarModelos();
      guardarResultado({
        aprobado: true,
        r2: data.metrics?.random_forest?.r2_score,
        silhouette: data.metrics?.kmeans?.silhouette_score,
        version: data.version ?? 'N/A',
        registros: data.records_processed ?? 0,
      });
      recargar();
    } catch (err) {
      const { status, mensaje } = leerError(err, 'Error ejecutando el entrenamiento de modelos.');
      // 422: el modelo no superó el umbral de calidad.
      if (status === 422) guardarResultado({ aprobado: false, motivo: mensaje });
      else setErrorEntrenamiento(mensaje);
    } finally {
      setEntrenando(false);
    }
  };

  // Al cambiar de bodega no se muestran los datos de la anterior.
  const delActual = (lista) => (lista ?? VACIO).filter((r) => r.warehouse_id === bodegaId);

  const producto = {
    clave: 'producto',
    titulo: 'Producto',
    clase: 'font-medium',
    render: (r) => nombres.producto(r.product_id),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Analítica Predictiva y Minería (ML)</h1>
          <p className="text-sm text-slate-500">Segmentación K-Means, Pronóstico Random Forest y Optimización de Stock</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Bodega"
            value={bodegaId}
            onChange={(e) => setBodegaId(Number(e.target.value))}
            className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
          >
            {bodegas.lista.length === 0 && <option value={bodegaId}>Bodega #{bodegaId}</option>}
            {bodegas.lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
          <Boton onClick={entrenar} disabled={entrenando}>
            <Play className="w-4 h-4" />
            {entrenando ? 'Entrenando...' : 'Ejecutar Pipeline ML'}
          </Boton>
        </div>
      </div>

      {errorEntrenamiento && <Aviso onCerrar={() => setErrorEntrenamiento('')}>{errorEntrenamiento}</Aviso>}

      {bodegas.error && (
        <Aviso onReintentar={bodegas.recargar}>
          No se pudo cargar la lista de bodegas: {bodegas.error.mensaje}
        </Aviso>
      )}

      {resultado && <ResultadoEntrenamiento resultado={resultado} />}

      {error ? (
        <Aviso onReintentar={recargar}>{error.mensaje}</Aviso>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                <Layers className="w-5 h-5 text-indigo-600" /> Rotación K-Means (RFM_05)
              </h2>
              <div className="max-h-96 overflow-y-auto">
                <DataTable
                  filas={delActual(datos?.segmentacion)}
                  cargando={cargando}
                  vacio="No hay segmentación para esta bodega."
                  columnas={[
                    producto,
                    { clave: 'cluster_group', titulo: 'Cluster' },
                    {
                      clave: 'rotation_type',
                      titulo: 'Rotación',
                      render: (r) => (
                        <Insignia tono={TONOS_ROTACION[r.rotation_type]}>{r.rotation_type}</Insignia>
                      ),
                    },
                  ]}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                <TrendingUp className="w-5 h-5 text-emerald-600" /> Demanda Estimada (RFM_06)
              </h2>
              <div className="max-h-96 overflow-y-auto">
                <DataTable
                  filas={delActual(datos?.predicciones)}
                  cargando={cargando}
                  vacio="No hay predicciones para esta bodega."
                  columnas={[
                    producto,
                    {
                      clave: 'predicted_demand',
                      titulo: 'Demanda 30d',
                      clase: 'font-bold text-emerald-700',
                      render: (r) => `${formatoCantidad(Math.round(r.predicted_demand))} uds`,
                    },
                    {
                      clave: 'target_period',
                      titulo: 'Periodo',
                      clase: 'text-slate-500',
                      render: (r) => formatoFecha(r.target_period),
                    },
                  ]}
                />
              </div>
            </section>
          </div>

          <TablaSugerencias
            key={bodegaId}
            bodegaId={bodegaId}
            sugerencias={delActual(datos?.sugerencias)}
            cargando={cargando}
          />
        </>
      )}
    </div>
  );
}
