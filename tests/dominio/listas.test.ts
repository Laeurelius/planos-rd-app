import { describe, expect, it } from 'vitest';
import { en, pares } from '../../src/dominio/listas.js';

describe('listas', () => {
  it('en da el elemento o el valor por defecto', () => {
    expect(en([5, 6], 1, 0)).toBe(6);
    expect(en([5, 6], 7, 0)).toBe(0);
  });

  it('pares junta cada elemento con el siguiente', () => {
    expect(pares([1, 2, 3])).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(pares([1])).toEqual([]);
  });
});
