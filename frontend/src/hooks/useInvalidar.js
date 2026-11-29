import { useContext } from 'react';
import { ReferenciasContext } from '../context/referencias';

// Marca como vencida una lista compartida sin pedirla: la próxima pantalla que la use la recarga.
export function useInvalidar() {
  return useContext(ReferenciasContext).invalidar;
}
