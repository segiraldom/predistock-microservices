import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { sesion } from '../test/sesion';
import RutaPorRol from './RutaPorRol';

const abrir = () => render(
  <MemoryRouter initialEntries={['/usuarios']}>
    <Routes>
      <Route element={<RutaPorRol roles={['ADMIN']} />}>
        <Route path="/usuarios" element={<p>Gestión de usuarios</p>} />
      </Route>
      <Route path="/" element={<p>Inicio</p>} />
    </Routes>
  </MemoryRouter>,
);

describe('Ruta protegida por rol', () => {
  it('muestra la pantalla al rol permitido', () => {
    abrir();
    expect(screen.getByText('Gestión de usuarios')).toBeInTheDocument();
  });

  it('devuelve al inicio a los demás roles', () => {
    sesion.entrarComo('OPERADOR_BODEGA', 1);
    abrir();
    expect(screen.queryByText('Gestión de usuarios')).not.toBeInTheDocument();
    expect(screen.getByText('Inicio')).toBeInTheDocument();
  });
});
