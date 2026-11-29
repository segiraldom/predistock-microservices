import { useState } from 'react';
import {
  actualizarCategoria, darDeBajaCategoria, listarCategoriasConInactivas,
} from '../../api/catalogo';
import ModalCategoria from '../../components/catalogo/ModalCategoria';
import ServiceStatusCard from '../../components/ServiceStatusCard';
import AccionesRegistro from '../../components/ui/AccionesRegistro';
import Boton from '../../components/ui/Boton';
import Casilla from '../../components/ui/Casilla';
import ConfirmarEstado from '../../components/ui/ConfirmarEstado';
import DataTable from '../../components/ui/DataTable';
import Insignia from '../../components/ui/Insignia';
import { useAuth } from '../../context/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosUrl } from '../../hooks/useFiltrosUrl';
import { useInvalidar } from '../../hooks/useInvalidar';
import { ordenarComoArbol } from '../../utils/categorias';

export default function CategoriasPage() {
  const { hasRole } = useAuth();
  const esAdmin = hasRole('ADMIN');
  const { leer, cambiar } = useFiltrosUrl();
  const inactivas = leer('inactivas') === 'true';
  const { datos, cargando, error, recargar } = useConsulta(listarCategoriasConInactivas);
  const invalidar = useInvalidar();
  const [accion, setAccion] = useState(null); // { tipo, categoria, padreId }

  if (error?.fueraDeServicio) {
    return <ServiceStatusCard serviceName="ms-catalogo (Django)" port="8001" onRetry={recargar} />;
  }

  const todas = datos ?? [];
  const filas = ordenarComoArbol(todas).filter((c) => inactivas || c.activo);
  const cerrar = () => setAccion(null);
  const guardado = () => {
    recargar();
    invalidar('categorias');
  };

  const columnas = [
    {
      clave: 'nombre',
      titulo: 'Categoría',
      render: (c) => (
        <span style={{ paddingLeft: `${c.nivel * 1.5}rem` }} className={c.nivel === 0 ? 'font-medium' : ''}>
          {c.nivel > 0 && <span className="text-slate-400">└ </span>}{c.nombre}
        </span>
      ),
    },
    { clave: 'descripcion', titulo: 'Descripción', clase: 'text-slate-500', render: (c) => c.descripcion || '—' },
    {
      clave: 'activo',
      titulo: 'Estado',
      render: (c) => <Insignia tono={c.activo ? 'verde' : 'gris'}>{c.activo ? 'Activa' : 'Inactiva'}</Insignia>,
    },
  ];
  if (esAdmin) {
    columnas.push({
      clave: 'acciones',
      titulo: 'Acciones',
      render: (c) => (
        <div className="flex gap-2">
          <AccionesRegistro
            activo={c.activo}
            onEditar={() => setAccion({ tipo: 'editar', categoria: c })}
            onBaja={() => setAccion({ tipo: 'baja', categoria: c })}
            onReactivar={() => setAccion({ tipo: 'reactivar', categoria: c })}
          />
          {c.activo && (
            <Boton variante="secundario" onClick={() => setAccion({ tipo: 'editar', padreId: c.id })}>
              Añadir subcategoría
            </Boton>
          )}
        </div>
      ),
    });
  }

  const reactivar = accion?.tipo === 'reactivar';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Casilla
          etiqueta="Mostrar inactivas"
          checked={inactivas}
          onChange={(e) => cambiar({ inactivas: e.target.checked ? 'true' : '' })}
        />
        {esAdmin && <Boton onClick={() => setAccion({ tipo: 'editar' })}>Nueva categoría</Boton>}
      </div>

      <DataTable
        columnas={columnas}
        filas={filas}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio="No hay categorías."
      />

      {accion?.tipo === 'editar' && (
        <ModalCategoria
          categoria={accion.categoria}
          padreId={accion.padreId}
          categorias={todas}
          onCerrar={cerrar}
          onGuardado={guardado}
        />
      )}
      {(accion?.tipo === 'baja' || reactivar) && (
        <ConfirmarEstado
          reactivar={reactivar}
          nombre={accion.categoria.nombre}
          efecto="La categoría dejará de ofrecerse. Solo es posible si no tiene productos ni subcategorías activas."
          onCerrar={cerrar}
          onHecho={guardado}
          onConfirmar={() => {
            const { id, nombre, descripcion, categoria_padre_id: padre } = accion.categoria;
            return reactivar
              ? actualizarCategoria(id, { nombre, descripcion, categoria_padre_id: padre, activo: true })
              : darDeBajaCategoria(id);
          }}
        />
      )}
    </div>
  );
}
