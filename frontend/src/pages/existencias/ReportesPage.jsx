import ReporteExistencias from '../../components/reportes/ReporteExistencias';
import ReporteRotacion from '../../components/reportes/ReporteRotacion';
import ReporteValorizacion from '../../components/reportes/ReporteValorizacion';
import Boton from '../../components/ui/Boton';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';

const REPORTES = {
  existencias: { texto: 'Existencias', Reporte: ReporteExistencias },
  valorizacion: { texto: 'Valorización', Reporte: ReporteValorizacion },
  rotacion: { texto: 'Rotación', Reporte: ReporteRotacion },
};

export default function ReportesPage() {
  const filtros = useFiltrosUrl();
  const pedido = filtros.leer('reporte');
  const actual = Object.hasOwn(REPORTES, pedido) ? pedido : 'existencias';
  const { Reporte } = REPORTES[actual];

  // La bodega elegida se conserva al cambiar de reporte; los demás filtros no.
  const elegir = (reporte) => filtros.cambiar({
    reporte, estado: '', desde: '', hasta: '', orden: '', limite: '',
  });

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Tipo de reporte" className="flex flex-wrap gap-2">
        {Object.entries(REPORTES).map(([clave, { texto }]) => (
          <Boton
            key={clave}
            variante={clave === actual ? 'oscuro' : 'secundario'}
            aria-pressed={clave === actual}
            onClick={() => elegir(clave)}
          >
            {texto}
          </Boton>
        ))}
      </div>
      <Reporte filtros={filtros} />
    </div>
  );
}
