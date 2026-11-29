// Lector común de errores del Gateway y de los microservicios.
//
// Formatos que llegan:
//   catálogo / existencias:  { error: "CODIGO", mensaje: "texto" | { campo: [textos] } }
//   gateway / usuarios:      { error: "texto" }
//   analítica:               { detail: "texto" } o { message: "texto" }

const POR_ESTADO = {
  400: 'Los datos enviados no son válidos.',
  401: 'La sesión no es válida o venció.',
  403: 'Tu rol no tiene permisos para ejecutar esta acción.',
  404: 'El recurso solicitado no existe.',
  409: 'La operación entra en conflicto con el estado actual.',
  422: 'Los datos hacen referencia a un registro que no es válido.',
  500: 'El servidor falló al procesar la petición.',
  503: 'El servicio no está disponible. Intenta de nuevo en un momento.',
};

// Aplana los errores de validación de Django REST, incluidos los anidados (detalle[0].cantidad).
function aplanar(valor, ruta = '', salida = {}) {
  if (typeof valor === 'string') {
    const clave = ruta || 'non_field_errors';
    salida[clave] = salida[clave] ? `${salida[clave]} ${valor}` : valor;
  } else if (Array.isArray(valor)) {
    valor.forEach((v, i) => aplanar(v, typeof v === 'string' ? ruta : `${ruta}[${i}]`, salida));
  } else if (valor && typeof valor === 'object') {
    Object.entries(valor).forEach(([k, v]) => aplanar(v, ruta ? `${ruta}.${k}` : k, salida));
  }
  return salida;
}

// Validación hecha en el navegador antes de llamar al API.
export class ErrorFormulario extends Error {}

export function leerError(error, porDefecto = 'No se pudo completar la operación.') {
  if (error instanceof ErrorFormulario) {
    return { status: null, codigo: null, mensaje: error.message, campos: {}, fueraDeServicio: false };
  }

  const status = error?.response?.status ?? null;
  const data = error?.response?.data;

  if (!error?.response) {
    const mensaje = error?.code === 'ECONNABORTED'
      ? 'El servidor tardó demasiado en responder.'
      : 'No hay conexión con el API Gateway.';
    return { status, codigo: null, mensaje, campos: {}, fueraDeServicio: false };
  }

  const tieneMensaje = data?.mensaje !== undefined;
  const codigo = tieneMensaje && typeof data.error === 'string' ? data.error : null;

  if (data?.mensaje && typeof data.mensaje === 'object') {
    const campos = aplanar(data.mensaje);
    const mensaje = Object.entries(campos)
      .map(([campo, texto]) => (campo === 'non_field_errors' ? texto : `${campo}: ${texto}`))
      .join(' · ');
    return {
      status, codigo, campos, fueraDeServicio: false,
      mensaje: mensaje || POR_ESTADO[status] || porDefecto,
    };
  }

  const texto = [data?.mensaje, data?.detail, data?.message, data?.error]
    .find((t) => typeof t === 'string' && t.trim());

  return {
    status, codigo, campos: {},
    mensaje: texto || POR_ESTADO[status] || porDefecto,
    // 503 sin "mensaje": el gateway no alcanzó al microservicio.
    fueraDeServicio: status === 503 && !tieneMensaje,
  };
}
