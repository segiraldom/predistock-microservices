import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { montar } from '../../test/render';
import ConfirmarEstado from './ConfirmarEstado';

const abrir = (onConfirmar) => {
  const acciones = { onHecho: vi.fn(), onCerrar: vi.fn() };
  const vista = montar(
    <ConfirmarEstado nombre="Granos" efecto="Dejará de ofrecerse." onConfirmar={onConfirmar} {...acciones} />,
  );
  return { ...vista, ...acciones };
};

describe('Confirmar baja', () => {
  it('no hace nada hasta confirmar', async () => {
    const onConfirmar = vi.fn().mockResolvedValue();
    const { usuario, onHecho } = abrir(onConfirmar);
    expect(onConfirmar).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole('button', { name: 'Dar de baja' }));

    expect(onConfirmar).toHaveBeenCalledOnce();
    expect(onHecho).toHaveBeenCalled();
  });

  it('si el API rechaza, muestra el motivo y sigue abierta', async () => {
    const rechazo = { response: { status: 409, data: { error: 'EN_USO', mensaje: 'Tiene productos activos' } } };
    const { usuario, onCerrar } = abrir(vi.fn().mockRejectedValue(rechazo));

    await usuario.click(screen.getByRole('button', { name: 'Dar de baja' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tiene productos activos');
    expect(onCerrar).not.toHaveBeenCalled();
  });
});
