import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BODEGAS, errorApi, simularApi } from '../../test/api';
import { montar } from '../../test/render';
import ModalBodega from './ModalBodega';

describe('Bodega', () => {
  it('al editar envía el objeto completo y conserva el estado', async () => {
    const enviado = vi.fn(() => ({}));
    simularApi({ 'PUT /existencias/bodegas/1': enviado });
    const bodega = { ...BODEGAS[0], activa: false };
    const { usuario } = montar(<ModalBodega bodega={bodega} onCerrar={vi.fn()} onGuardado={vi.fn()} />);

    await usuario.clear(screen.getByLabelText('Ciudad (opcional)'));
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith({
      codigo: 'B1', nombre: 'Bodega Principal', region: 'Centro', ciudad: null, activa: false,
    }));
  });

  it('muestra el error del campo que devuelve el API', async () => {
    simularApi({
      'POST /existencias/bodegas': errorApi(400, {
        error: 'DATOS_INVALIDOS', mensaje: { codigo: ['Ese código ya existe.'] },
      }),
    });
    const { usuario } = montar(<ModalBodega onCerrar={vi.fn()} onGuardado={vi.fn()} />);

    await usuario.type(screen.getByLabelText('Código'), 'B1');
    await usuario.type(screen.getByLabelText('Nombre'), 'Otra');
    await usuario.type(screen.getByLabelText('Región'), 'Centro');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(screen.getByLabelText('Código'))
      .toHaveAccessibleDescription('Ese código ya existe.'));
  });
});
