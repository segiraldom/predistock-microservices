import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AvisosProvider from '../context/AvisosProvider';
import ReferenciasProvider from '../context/ReferenciasProvider';

// Monta un componente con los contextos de la aplicación.
export function montar(elemento) {
  const usuario = userEvent.setup();
  const vista = render(
    <AvisosProvider>
      <ReferenciasProvider>{elemento}</ReferenciasProvider>
    </AvisosProvider>,
  );
  return { usuario, ...vista };
}
