import Pestanas from '../../components/ui/Pestanas';

const PESTANAS = [
  { ruta: '/catalogo', texto: 'Productos', exacta: true },
  { ruta: '/catalogo/categorias', texto: 'Categorías' },
  { ruta: '/catalogo/proveedores', texto: 'Proveedores' },
  { ruta: '/catalogo/unidades', texto: 'Unidades de medida' },
];

export default function SeccionCatalogo() {
  return <Pestanas titulo="Catálogo de Productos y Proveedores" pestanas={PESTANAS} />;
}
