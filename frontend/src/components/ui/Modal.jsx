import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const ANCHOS = {
  normal: 'w-[min(32rem,calc(100vw-2rem))]',
  amplio: 'w-[min(44rem,calc(100vw-2rem))]',
};

// Ventana modal sobre <dialog>: el navegador retiene el foco y atiende la tecla Esc.
// Montarla solo mientras deba estar abierta: {abierto && <Modal ... />}
export default function Modal({ titulo, onCerrar, bloqueado = false, ancho = 'normal', children }) {
  const ref = useRef(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo.open) dialogo.showModal();
    // Por defecto el foco cae en el botón de cerrar: se lleva al primer campo si lo hay.
    dialogo.querySelector('input, select, textarea')?.focus();
    return () => dialogo.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault();
        if (!bloqueado) onCerrar();
      }}
      className={`m-auto rounded-lg p-0 shadow-xl backdrop:bg-slate-900/50 ${ANCHOS[ancho]}`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <h2 id={idTitulo} className="font-semibold text-slate-800">{titulo}</h2>
        <button
          type="button"
          onClick={onCerrar}
          disabled={bloqueado}
          aria-label="Cerrar"
          className="text-slate-400 hover:text-slate-700 cursor-pointer disabled:opacity-40"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
