// Operaciones de ms-analitica a través del gateway.
import gatewayClient from './gatewayClient';

const lista = async (recurso, bodegaId) => {
  const { data } = await gatewayClient.get(`/analytics/${recurso}`, { params: { warehouse_id: bodegaId } });
  return Array.isArray(data) ? data : [];
};

export async function consultarAnalitica(bodegaId) {
  const [segmentacion, predicciones, sugerencias] = await Promise.all([
    lista('segmentation', bodegaId),
    lista('predictions', bodegaId),
    lista('suggestions', bodegaId),
  ]);
  return { segmentacion, predicciones, sugerencias };
}

export const entrenarModelos = () => gatewayClient.post('/analytics/train').then((r) => r.data);
