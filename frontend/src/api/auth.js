// Operaciones de la cuenta propia a través del gateway.
import gatewayClient from './gatewayClient';

export const cambiarPassword = (actual, nueva) => gatewayClient
  .put('/auth/cambiar-password', { current_password: actual, new_password: nueva })
  .then((r) => r.data);
