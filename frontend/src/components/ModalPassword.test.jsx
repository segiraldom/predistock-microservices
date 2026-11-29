import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { errorApi, simularApi } from '../test/api';
import { montar } from '../test/render';
import ModalPassword from './ModalPassword';

async function enviar(actual, nueva, repetida) {
  const onCerrar = vi.fn();
  const { usuario } = montar(<ModalPassword onCerrar={onCerrar} />);
  await usuario.type(screen.getByLabelText('Contraseña actual'), actual);
  await usuario.type(screen.getByLabelText(/^Contraseña nueva/), nueva);
  await usuario.type(screen.getByLabelText('Repetir contraseña nueva'), repetida);
  await usuario.click(screen.getByRole('button', { name: 'Guardar' }));
  return onCerrar;
}

describe('Cambio de contraseña', () => {
  it('envía la contraseña actual y la nueva, y cierra', async () => {
    const api = simularApi({ 'PUT /auth/cambiar-password': { message: 'ok' } });
    const onCerrar = await enviar('anterior-1', 'nueva-clave-2', 'nueva-clave-2');

    expect(await screen.findByText('Contraseña actualizada.')).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledWith('/auth/cambiar-password', {
      current_password: 'anterior-1', new_password: 'nueva-clave-2',
    });
    expect(onCerrar).toHaveBeenCalled();
  });

  it('no envía nada si la confirmación no coincide', async () => {
    const api = simularApi();
    await enviar('anterior-1', 'nueva-clave-2', 'otra-clave-3');

    expect(screen.getByRole('alert')).toHaveTextContent('no coincide');
    expect(api.put).not.toHaveBeenCalled();
  });

  it('muestra el rechazo del API y deja la ventana abierta', async () => {
    simularApi({
      'PUT /auth/cambiar-password': errorApi(400, { error: 'La contraseña actual no es correcta.' }),
    });
    const onCerrar = await enviar('equivocada', 'nueva-clave-2', 'nueva-clave-2');

    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña actual no es correcta.');
    expect(onCerrar).not.toHaveBeenCalled();
  });
});
