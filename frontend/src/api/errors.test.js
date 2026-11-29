import { describe, expect, it } from 'vitest';
import { ErrorFormulario, leerError } from './errors';

const deApi = (status, data) => ({ response: { status, data } });

describe('leerError', () => {
  it('separa los errores por campo del formato de Django', () => {
    const error = leerError(deApi(400, {
      error: 'DATOS_INVALIDOS',
      mensaje: { codigo: ['Ya existe.'], detalle: [{ cantidad: ['Debe ser positiva.'] }] },
    }));
    expect(error.codigo).toBe('DATOS_INVALIDOS');
    expect(error.campos).toEqual({
      codigo: 'Ya existe.',
      'detalle[0].cantidad': 'Debe ser positiva.',
    });
  });

  it('lee el texto de usuarios y el de analítica', () => {
    expect(leerError(deApi(400, { error: 'Campos incompletos.' })).mensaje).toBe('Campos incompletos.');
    expect(leerError(deApi(422, { detail: 'R² bajo' })).mensaje).toBe('R² bajo');
    expect(leerError(deApi(500, { message: 'Falló el pipeline' })).mensaje).toBe('Falló el pipeline');
  });

  it('distingue el microservicio caído de un 503 de negocio', () => {
    expect(leerError(deApi(503, { error: 'No disponible' })).fueraDeServicio).toBe(true);
    expect(leerError(deApi(503, { error: 'CATALOGO_NO_DISPONIBLE', mensaje: 'Sin catálogo' })).fueraDeServicio)
      .toBe(false);
  });

  it('informa los fallos sin respuesta y los del propio formulario', () => {
    expect(leerError(new Error('red')).mensaje).toBe('No hay conexión con el API Gateway.');
    expect(leerError(new ErrorFormulario('Revise')).mensaje).toBe('Revise');
  });
});
