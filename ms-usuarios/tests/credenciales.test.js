// Recuperación de contraseña y actualización de usuarios, sin base de datos.
process.env.JWT_SECRET = 'secreto-de-prueba';
process.env.NODE_ENV = 'test';

jest.mock('../config/db', () => ({ pool: { query: jest.fn() }, initDb: jest.fn() }));

const { pool } = require('../config/db');
const { forgotPassword } = require('../controllers/authController');
const { updateUser } = require('../controllers/userController');

const respuesta = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

beforeEach(() => {
  pool.query.mockReset();
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

describe('Recuperación de contraseña', () => {
  const pedir = async (filas) => {
    pool.query.mockResolvedValueOnce({ rows: filas }).mockResolvedValue({ rows: [] });
    const res = respuesta();
    await forgotPassword({ body: { email: 'alguien@predistock.com' } }, res);
    return res.json.mock.calls[0][0];
  };

  it('no devuelve el token y responde igual exista o no el correo', async () => {
    const existente = await pedir([{ id: 3 }]);
    const inexistente = await pedir([]);

    expect(existente).not.toHaveProperty('reset_token');
    expect(existente).toEqual(inexistente);
  });
});

describe('Actualización de usuario', () => {
  // Parámetros 4 y 5 de la consulta: si se cambia la bodega y su nuevo valor.
  const actualizar = async (body) => {
    pool.query.mockResolvedValue({ rows: [{ id: 3 }] });
    await updateUser({ params: { id: '3' }, body }, respuesta());
    const [, parametros] = pool.query.mock.calls[0];
    return parametros.slice(3, 5);
  };

  it('borra la bodega cuando llega null', async () => {
    expect(await actualizar({ bodega_id: null })).toEqual([true, null]);
  });

  it('asigna la bodega enviada', async () => {
    expect(await actualizar({ bodega_id: 2 })).toEqual([true, 2]);
  });

  it('conserva la bodega cuando no se envía', async () => {
    expect(await actualizar({ activo: false })).toEqual([false, null]);
  });
});
