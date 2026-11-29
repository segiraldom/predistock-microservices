// Usuario con el que se ejecuta cada prueba; por defecto, un administrador.
export const sesion = {
  user: { id: 1, rol: 'ADMIN', bodega_id: null },
  entrarComo(rol, bodegaId = null) {
    this.user = { id: 1, rol, bodega_id: bodegaId };
  },
};
