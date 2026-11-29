import { useId } from 'react';

// Campo de formulario con etiqueta y error. Con `como="select"` recibe <option> como hijos.
export default function Campo({ etiqueta, error, como: Control = 'input', className = '', ...props }) {
  const id = useId();
  const idError = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{etiqueta}</label>
      <Control
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
        className={`w-full rounded-md border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
          error ? 'border-red-400' : 'border-slate-300'
        }`}
        {...props}
      />
      {error && <p id={idError} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
