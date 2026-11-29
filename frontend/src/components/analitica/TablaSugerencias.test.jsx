import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { existencia, simularApi } from '../../test/api';
import { montar } from '../../test/render';
import { sesion } from '../../test/sesion';
import TablaSugerencias from './TablaSugerencias';

const SUGERENCIAS = [
  { id: 7, product_id: 10, warehouse_id: 1, optimal_stock: 100, status: 'RIESGO_QUIEBRE' },
  { id: 8, product_id: 11, warehouse_id: 1, optimal_stock: 50, status: 'RIESGO_QUIEBRE' },
];

// La bodega 1 tiene 20 de arroz (faltan 80) y 90 de leche (ya cubre el óptimo).
const STOCK = [existencia(1, 1, 10, 20), existencia(2, 1, 11, 90), existencia(3, 2, 10, 60)];
const stockFiltrado = (params) => STOCK.filter((e) => (
  (!params.bodega_id || e.bodega_id === Number(params.bodega_id))
  && (!params.producto_id || e.producto_id === Number(params.producto_id))
));

const montarTabla = () => montar(
  <TablaSugerencias bodegaId={1} sugerencias={SUGERENCIAS} cargando={false} />,
);

describe('Sugerencias de stock', () => {
  it('muestra el estado y solo ofrece trasladar si el stock real lo justifica', async () => {
    simularApi({ 'GET /existencias/stock': stockFiltrado });
    montarTabla();

    const arroz = (await screen.findByRole('cell', { name: 'Arroz' })).closest('tr');
    expect(within(arroz).getByText('Riesgo de quiebre')).toBeInTheDocument();
    expect(await within(arroz).findByRole('button', { name: 'Crear traslado' })).toBeInTheDocument();
    const leche = screen.getByRole('cell', { name: 'Leche' }).closest('tr');
    expect(within(leche).getByText('El stock actual ya no lo requiere')).toBeInTheDocument();
  });

  it('crea el traslado enlazado a la sugerencia', async () => {
    const enviado = vi.fn(() => ({ id: 5 }));
    simularApi({ 'GET /existencias/stock': stockFiltrado, 'POST /existencias/traslados': enviado });
    const { usuario } = montarTabla();

    await usuario.click(await screen.findByRole('button', { name: 'Crear traslado' }));
    // Solo la bodega 2 tiene saldo para enviar.
    await screen.findByRole('option', { name: 'Bodega Menor' });
    expect(screen.queryByRole('option', { name: 'Bodega Intermedia' })).not.toBeInTheDocument();
    await usuario.selectOptions(screen.getByLabelText('Bodega de origen'), '2');
    // La cantidad propuesta se limita a lo disponible en el origen.
    expect(screen.getByLabelText('Cantidad')).toHaveValue(60);
    await usuario.click(screen.getByRole('button', { name: 'Trasladar' }));

    await waitFor(() => expect(enviado).toHaveBeenCalledWith({
      bodega_origen_id: 2,
      bodega_destino_id: 1,
      sugerencia_id: 7,
      detalle: [{ producto_id: 10, cantidad: '60' }],
    }));
  });

  it('no ofrece traslados al analista', async () => {
    sesion.entrarComo('ANALISTA');
    simularApi({ 'GET /existencias/stock': stockFiltrado });
    montarTabla();

    await screen.findByRole('cell', { name: 'Arroz' });
    expect(screen.queryByRole('columnheader', { name: 'Acción' })).not.toBeInTheDocument();
  });
});
