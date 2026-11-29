export default function Casilla({ etiqueta, className = '', ...props }) {
  return (
    <label className={`flex items-center gap-2 py-2 text-sm font-medium text-slate-700 ${className}`}>
      <input type="checkbox" className="h-4 w-4 accent-indigo-600" {...props} />
      {etiqueta}
    </label>
  );
}
