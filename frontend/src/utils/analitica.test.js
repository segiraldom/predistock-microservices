import { describe, expect, it } from 'vitest';
import { ajusteSugerido } from './analitica';

describe('ajusteSugerido', () => {
  it('pide lo que falta cuando hay riesgo de quiebre', () => {
    expect(ajusteSugerido({ status: 'RIESGO_QUIEBRE', optimal_stock: 100 }, 30.5))
      .toEqual({ tipo: 'faltante', cantidad: 69.5 });
  });

  it('pide retirar lo que sobra cuando hay sobrestock', () => {
    expect(ajusteSugerido({ status: 'SOBRESTOCK', optimal_stock: 40 }, 100))
      .toEqual({ tipo: 'excedente', cantidad: 60 });
  });

  it('no propone traslado si el stock real ya no lo justifica', () => {
    expect(ajusteSugerido({ status: 'RIESGO_QUIEBRE', optimal_stock: 100 }, 120)).toBeNull();
    expect(ajusteSugerido({ status: 'SOBRESTOCK', optimal_stock: 40 }, 10)).toBeNull();
    expect(ajusteSugerido({ status: 'OPTIMO', optimal_stock: 40 }, 0)).toBeNull();
  });
});
