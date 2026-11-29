import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';

const TIPOS = {
  error: { Icono: AlertCircle, clase: 'bg-red-50 border-red-200 text-red-700' },
  exito: { Icono: CheckCircle2, clase: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  info: { Icono: Info, clase: 'bg-slate-50 border-slate-200 text-slate-700' },
};

export default function Aviso({ tipo = 'error', children, onReintentar, onCerrar }) {
  const { Icono, clase } = TIPOS[tipo];
  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-2 rounded-md border p-3 text-sm ${clase}`}
    >
      <Icono className="w-4 h-4 shrink-0" />
      <span className="flex-1">{children}</span>
      {onReintentar && (
        <button
          type="button"
          onClick={onReintentar}
          className="flex items-center gap-1 font-medium underline cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reintentar
        </button>
      )}
      {onCerrar && (
        <button type="button" onClick={onCerrar} aria-label="Cerrar aviso" className="cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
