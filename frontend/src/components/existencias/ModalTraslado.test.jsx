import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { existencia, simularApi } from '../../test/api';
import { montar } from '../../test/render';
import ModalTraslado from './ModalTraslado';

describe('Nuevo traslado', () => {
  it('rechaza productos repetidos sin llamar al API', async () => {
    const api = simularApi({ 'GET /existencias/stock': [existencia(1, 1, 10, 20)] });
    const { usuario } = montar(<ModalTraslado onCerrar={vi.fn()} />);

    await screen.findAllByRole('option', { name: 'Bodega Principal' });
    await usuario.selectOptions(screen.getByLabelText('Bodega de origen'), '1');
    await usuario.selectOptions(screen.getByLabelText('Bodega de destino'), '2');
    await usuario.click(screen.getByRole('button', { name: 'Agregar línea' }));
    await screen.findAllByRole('option', { name: /Arroz/ });
    for (const selector of screen.getAllByLabelText('Producto')) await usuario.selectOptions(selector, '10');
    for (const campo of screen.getAllByLabelText('Cantidad')) await usuario.type(campo, '1');
    await usuario.click(screen.getByRole('button', { name: 'Trasladar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('productos repetidos');
    expect(api.post).not.toHaveBeenCalled();
  });
});
