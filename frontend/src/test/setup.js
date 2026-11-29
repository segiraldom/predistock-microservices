import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { sesion } from './sesion';

// Ninguna prueba llama al gateway real: cada una declara sus respuestas con simularApi().
vi.mock('../api/gatewayClient', () => ({
  default: {
    get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(),
  },
}));

vi.mock('../context/AuthContext', async () => {
  const actual = await import('./sesion');
  return {
    useAuth: () => ({
      user: actual.sesion.user,
      hasRole: (...roles) => roles.includes(actual.sesion.user.rol),
    }),
  };
});

// jsdom no implementa las ventanas modales de <dialog>.
HTMLDialogElement.prototype.showModal ??= function showModal() { this.open = true; };
HTMLDialogElement.prototype.close ??= function close() { this.open = false; };

afterEach(() => {
  cleanup();
  sesion.entrarComo('ADMIN');
});
