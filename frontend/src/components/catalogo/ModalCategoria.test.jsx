import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { simularApi } from '../../test/api';
import { montar } from '../../test/render';
import ModalCategoria from './ModalCategoria';

const CATEGORIAS = [
  { id: 1, nombre: 'Alimentos', descripcion: null, categoria_padre_id: null, activo: true },
  { id: 2, nombre: 'Granos', descripcion: 'Arroz', categoria_padre_id: 1, activo: true },
];

const abrir = (categoria) => montar(
  <ModalCategoria categoria={categoria} categorias={CATEGORIAS} onCerrar={vi.fn()} onGuardado={vi.fn()} />,
);

describe('Categoría', () => {
  it('al editar conserva el padre y la descripción', async () => {
    const enviado = vi.fn(() => ({}));
    simularApi({ 'PUT /catalogo/categorias/2': enviado });
    const { usuario } = abrir(CATEGORIAS[1]);

    await usuario.clear(screen.getByLabelText('Nombre'));
    await usuario.type(screen.getByLabelText('Nombre'), 'Cereales');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith({
      nombre: 'Cereales', descripcion: 'Arroz', categoria_padre_id: 1,
    }));
  });

  it('no ofrece como padre la propia categoría ni sus hijas', () => {
    simularApi();
    abrir(CATEGORIAS[0]);

    expect(screen.getAllByRole('option')).toHaveLength(1);
  });
});
