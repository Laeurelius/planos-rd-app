import { describe, expect, it } from 'vitest';
import { afin, aplicar, homografia, resolver } from '../../src/capas/algebra.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });

describe('resolver', () => {
  it('resuelve un sistema lineal', () => {
    expect(resolver([[2, 1], [1, 3]], [5, 10])).toEqual([1, 3]);
  });

  it('necesita cambiar de fila si el primer pivote es cero', () => {
    expect(resolver([[0, 1], [1, 0]], [2, 3])).toEqual([3, 2]);
  });

  it('sin solución única devuelve null', () => {
    expect(resolver([[1, 2], [2, 4]], [1, 2])).toBeNull();
  });
});

describe('afin', () => {
  it('lleva tres puntos a otros tres', () => {
    const t = afin([p(0, 0), p(1, 0), p(0, 1)], [p(10, 10), p(12, 10), p(10, 7)]);
    expect(t).not.toBeNull();
    if (t === null) return;
    expect(aplicar(t, p(1, 1))).toEqual(p(12, 7));
  });

  it('con puntos en línea no hay transformación', () => {
    expect(afin([p(0, 0), p(1, 1), p(2, 2)], [p(0, 0), p(1, 0), p(0, 1)])).toBeNull();
  });
});

describe('homografia', () => {
  it('ajusta una perspectiva con cuatro o más puntos', () => {
    const real = (q: { x: number; y: number }): { x: number; y: number } => {
      const w = 1 + 0.1 * q.x + 0.05 * q.y;
      return p((2 * q.x + 3) / w, (q.x - q.y + 1) / w);
    };
    const origen = [p(0, 0), p(1, 0), p(0, 1), p(1, 1), p(0.5, 0.3)];
    const h = homografia(origen, origen.map(real));
    expect(h).not.toBeNull();
    if (h === null) return;
    const q = aplicar(h, p(0.7, 0.2));
    expect(q.x).toBeCloseTo(real(p(0.7, 0.2)).x, 6);
    expect(q.y).toBeCloseTo(real(p(0.7, 0.2)).y, 6);
  });

  it('con puntos en línea no hay homografía', () => {
    expect(homografia([p(0, 0), p(1, 1), p(2, 2), p(3, 3)], [p(0, 0), p(1, 0), p(0, 1), p(1, 1)])).toBeNull();
  });
});
