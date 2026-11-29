import { CheckCircle2, Clock, Database, XCircle } from 'lucide-react';

const decimal = (n) => Number(n ?? 0).toFixed(4);

// Resultado de la última ejecución. Un modelo rechazado llega sin métricas: solo trae el motivo.
export default function ResultadoEntrenamiento({ resultado }) {
  const aprobado = resultado.aprobado;

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4 ${
        aprobado
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : 'border-red-200 bg-red-50 text-red-900'
      }`}
    >
      {aprobado ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase opacity-75">Random Forest (RNFM_03)</span>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <p className="text-lg font-bold">R² Score: {decimal(resultado.r2)}</p>
              <span className="inline-flex items-center gap-1 rounded bg-emerald-200 px-2 py-0.5 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Aprobado (≥ 0.70)
              </span>
            </div>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase opacity-75">Clustering K-Means (RFM_05)</span>
            <p className="mt-0.5 text-lg font-bold">Silhouette Score: {decimal(resultado.silhouette)}</p>
          </div>
        </div>
      ) : (
        <div>
          <p className="flex items-center gap-2 text-lg font-bold">
            <XCircle className="w-5 h-5" /> Modelo rechazado: se conserva el anterior
          </p>
          <p className="mt-1 text-sm">{resultado.motivo}</p>
        </div>
      )}

      <div className="flex flex-col gap-1 text-xs font-medium opacity-80 sm:items-end">
        {aprobado && (
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" />
            <span>{resultado.registros} registros procesados · Modelo {resultado.version}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          <span>Última ejecución: {resultado.hora}</span>
        </div>
      </div>
    </div>
  );
}
