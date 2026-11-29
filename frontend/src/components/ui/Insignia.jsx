const TONOS = {
  rojo: 'bg-red-100 text-red-800',
  ambar: 'bg-amber-100 text-amber-800',
  verde: 'bg-emerald-100 text-emerald-800',
  gris: 'bg-slate-100 text-slate-700',
};

export default function Insignia({ tono = 'gris', children }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONOS[tono]}`}>
      {children}
    </span>
  );
}
