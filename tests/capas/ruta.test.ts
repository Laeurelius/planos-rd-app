import { describe, expect, it } from 'vitest';
import { mitad, rutaEntre } from '../../src/capas/ruta.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });

/**
 *  A(0,0) ── (50,0) ── B(100,0)
 *              │
 *           (50,40) ── C(90,40)        D(500,500) suelta
 */
const RUTAS = [
  [p(0.2, 0.1), p(20, 0), p(50, 0)],
  [p(50, 0), p(100, 0)],
  [p(50, 40), p(50, 0)],
  [p(50, 40), p(90, 40)],
  [p(500, 500), p(520, 500)],
  [p(7, 7)],
  [p(1000, 0), p(1000, 300), p(1020, 300), p(1020, 0)],
];

describe('rutaEntre', () => {
  it('sigue el cable por las rutas de la capa, dándoles la vuelta si hace falta', () => {
    expect(rutaEntre(RUTAS, p(0, 0), p(92, 41))).toEqual([p(0, 0), p(0.2, 0.1), p(20, 0), p(50, 0), p(50, 40), p(90, 40), p(92, 41)]);
  });

  it('elige el camino más corto', () => {
    expect(rutaEntre(RUTAS, p(100, 2), p(1, 1))).toEqual([p(100, 2), p(100, 0), p(50, 0), p(20, 0), p(0.2, 0.1), p(1, 1)]);
  });

  it('sin ruta cerca de una caja, o sin camino entre ellas, no hay ruta', () => {
    expect(rutaEntre(RUTAS, p(0, 0), p(300, 300))).toBeNull();
    expect(rutaEntre(RUTAS, p(0, 0), p(510, 500))).toBeNull();
  });

  it('si el camino da un rodeo enorme no es el del tramo', () => {
    expect(rutaEntre(RUTAS, p(1000, 0), p(1020, 0))).toBeNull();
  });

  it('dos cajas en el mismo punto de la red van en línea recta', () => {
    expect(rutaEntre(RUTAS, p(1, 0), p(0, 1))).toEqual([p(1, 0), p(0, 1)]);
  });
});

describe('rutaEntre con la red de toda una provincia', () => {
  it('solo mira la red de alrededor de las dos cajas: sigue siendo rápido', () => {
    // Una malla de 300×300 calles conectadas (unos 180.000 tramos), como la red de una provincia.
    const calles = Array.from({ length: 300 }, (_, i) => [
      Array.from({ length: 300 }, (_, j) => p(i * 50, j * 50)),
      Array.from({ length: 300 }, (_, j) => p(j * 50, i * 50)),
    ]).flat();
    const inicio = performance.now();
    const ruta = rutaEntre(calles, p(5000, 5000), p(5100, 5050));
    expect(performance.now() - inicio).toBeLessThan(1500);
    expect(ruta?.at(0)).toEqual(p(5000, 5000));
    expect(ruta?.at(-1)).toEqual(p(5100, 5050));
  });
});

describe('mitad', () => {
  it('da el punto a mitad de recorrido y hacia dónde va la línea ahí', () => {
    expect(mitad([p(0, 0), p(10, 0), p(10, 30)])).toEqual({ p: p(10, 10), dir: p(0, 1) });
  });

  it('con un solo punto se queda en él', () => {
    expect(mitad([p(3, 4)])).toEqual({ p: p(3, 4), dir: p(1, 0) });
  });
});
