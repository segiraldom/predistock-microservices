import Pestanas from '../../components/ui/Pestanas';

const PESTANAS = [
  { ruta: '/existencias', texto: 'Stock', exacta: true },
  { ruta: '/existencias/movimientos', texto: 'Movimientos' },
  { ruta: '/existencias/traslados', texto: 'Traslados' },
  { ruta: '/existencias/ordenes', texto: 'Órdenes de compra' },
  { ruta: '/existencias/devoluciones', texto: 'Devoluciones' },
  { ruta: '/existencias/lotes', texto: 'Lotes' },
  { ruta: '/existencias/bodegas', texto: 'Bodegas' },
  { ruta: '/existencias/reportes', texto: 'Reportes' },
];

export default function SeccionExistencias() {
  return <Pestanas titulo="Control de Existencias por Bodega" pestanas={PESTANAS} />;
}
