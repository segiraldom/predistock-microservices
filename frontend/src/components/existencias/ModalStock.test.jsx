import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { existencia, simularApi } from '../../test/api';
import { montar } from '../../test/render';
import ModalStock from './ModalStock';

const REGISTRO = { ...existencia(4, 1, 10, 20), stock_minimo: 5, stock_maximo: 50 };

const abrir = () => montar(<ModalStock existencia={REGISTRO} onCerrar={vi.fn()} onGuardado={vi.fn()} />);

describe('Umbrales de stock', () => {
  it('envía el máximo como null cuando se borra', async () => {
    const enviado = vi.fn(() => ({}));
    simularApi({ 'PUT /existencias/stock/4/umbral': enviado });
    const { usuario } = abrir();

    await usuario.clear(screen.getByLabelText('Stock máximo (opcional)'));
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith({ stock_minimo: '5', stock_maximo: null }));
  });

  it('rechaza un máximo menor que el mínimo', async () => {
    const api = simularApi();
    const { usuario } = abrir();

    await usuario.clear(screen.getByLabelText('Stock máximo (opcional)'));
    await usuario.type(screen.getByLabelText('Stock máximo (opcional)'), '2');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('mayor o igual');
    expect(api.put).not.toHaveBeenCalled();
  });
});
