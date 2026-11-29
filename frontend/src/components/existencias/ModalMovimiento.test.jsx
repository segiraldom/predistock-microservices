import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { errorApi, existencia, simularApi } from '../../test/api';
import { montar } from '../../test/render';
import { sesion } from '../../test/sesion';
import ModalMovimiento from './ModalMovimiento';

const STOCK = { 'GET /existencias/stock': [existencia(1, 1, 10, 20), existencia(2, 1, 11, 5)] };

async function llenar(usuario, producto, cantidad) {
  await screen.findByRole('option', { name: 'Bodega Principal' });
  await usuario.selectOptions(screen.getByLabelText('Bodega'), '1');
  const opcion = await screen.findByRole('option', { name: new RegExp(producto) });
  await usuario.selectOptions(screen.getByLabelText('Producto'), opcion);
  await usuario.type(screen.getByLabelText('Cantidad'), cantidad);
}

describe('Registrar movimiento', () => {
  it('omite las claves sin valor', async () => {
    const enviado = vi.fn(() => ({ saldo_resultante: 23 }));
    simularApi({ ...STOCK, 'POST /existencias/movimientos': enviado });
    const { usuario } = montar(<ModalMovimiento onCerrar={vi.fn()} />);

    await llenar(usuario, 'Arroz', '3');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith({
      tipo: 'ENTRADA', bodega_id: 1, producto_id: 10, cantidad: '3',
    }));
  });

  it('pide lote y vencimiento al recibir un perecedero', async () => {
    const enviado = vi.fn(() => ({ saldo_resultante: 7 }));
    simularApi({ ...STOCK, 'POST /existencias/movimientos': enviado });
    const { usuario } = montar(<ModalMovimiento onCerrar={vi.fn()} />);

    await llenar(usuario, 'Leche', '2');
    await usuario.type(screen.getByLabelText('Número de lote'), 'L-1');
    await usuario.type(screen.getByLabelText('Fecha de vencimiento'), '2027-01-31');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith(expect.objectContaining({
      numero_lote: 'L-1', fecha_vencimiento: '2027-01-31',
    })));
  });

  it('muestra el rechazo por stock insuficiente', async () => {
    simularApi({
      ...STOCK,
      'POST /existencias/movimientos': errorApi(409, { error: 'STOCK_INSUFICIENTE', mensaje: 'No alcanza el saldo' }),
    });
    const onCerrar = vi.fn();
    const { usuario } = montar(<ModalMovimiento onCerrar={onCerrar} />);

    await llenar(usuario, 'Arroz', '999');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No alcanza el saldo');
    expect(onCerrar).not.toHaveBeenCalled();
  });

  it('fija la bodega del operador', async () => {
    sesion.entrarComo('OPERADOR_BODEGA', 2);
    simularApi({ 'GET /existencias/stock': [] });
    montar(<ModalMovimiento onCerrar={vi.fn()} />);

    await screen.findByRole('option', { name: 'Bodega Menor' });
    expect(screen.getByLabelText('Bodega')).toBeDisabled();
    expect(screen.getByLabelText('Bodega')).toHaveValue('2');
  });
});
