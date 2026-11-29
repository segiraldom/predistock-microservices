import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { simularApi } from '../../test/api';
import { montar } from '../../test/render';
import ModalRecepcion from './ModalRecepcion';

const ORDEN = {
  id: 3,
  numero: 'OC-1',
  bodega_id: 1,
  detalle: [
    { id: 31, producto_id: 10, cantidad_solicitada: '10', cantidad_recibida: '4' },
    { id: 32, producto_id: 11, cantidad_solicitada: '8', cantidad_recibida: '0' },
  ],
};

describe('Recepción de orden de compra', () => {
  it('envía solo las líneas con cantidad, con lo pendiente propuesto', async () => {
    const enviado = vi.fn(() => ({ estado: 'PARCIAL' }));
    simularApi({ 'POST /existencias/ordenes-compra/3/recepciones': enviado });
    const { usuario } = montar(<ModalRecepcion orden={ORDEN} onCerrar={vi.fn()} />);

    const leche = await screen.findByRole('group', { name: 'Leche' });
    await usuario.clear(within(leche).getByRole('spinbutton'));
    await usuario.click(screen.getByRole('button', { name: 'Registrar recepción' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith({
      lineas: [{ detalle_id: 31, cantidad: '6' }],
    }));
  });
});
