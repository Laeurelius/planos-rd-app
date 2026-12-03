import { describe, expect, it } from 'vitest';
import { detectarIconos, esTurquesa, iconosEnPagina } from '../../src/capas/iconos.js';

const ANCHO = 20;
const ALTO = 10;

type Color = readonly [number, number, number];
/** Rectángulo de color: x0, y0, x1, y1 (incluidos). */
type Mancha = readonly [number, number, number, number, Color];

const imagen = (manchas: readonly Mancha[]): Uint8ClampedArray => {
  const px = new Uint8ClampedArray(ANCHO * ALTO * 4).fill(255);
  manchas.forEach(([x0, y0, x1, y1, color]) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) px.set([...color, 255], 4 * (y * ANCHO + x));
    }
  });
  return px;
};

const TURQUESA = [30, 140, 175] as const;
const AZUL_RUTA = [60, 60, 140] as const;

describe('esTurquesa', () => {
  it('distingue el turquesa de las CTO del azul de las rutas y del blanco', () => {
    expect(esTurquesa(...TURQUESA)).toBe(true);
    expect(esTurquesa(...AZUL_RUTA)).toBe(false);
    expect(esTurquesa(255, 255, 255)).toBe(false);
  });
});

describe('detectarIconos', () => {
  it('devuelve el centro de cada mancha turquesa con tamaño suficiente', () => {
    const px = imagen([
      [2, 2, 4, 4, TURQUESA],
      [12, 5, 14, 8, TURQUESA],
      [0, 0, 0, 1, TURQUESA],
      [ANCHO - 1, 0, ANCHO - 1, 1, TURQUESA],
      [0, 9, ANCHO - 1, 9, AZUL_RUTA],
    ]);
    expect(detectarIconos(px, ANCHO, ALTO, 5)).toEqual([
      { x: 3.5, y: 3.5 },
      { x: 13.5, y: 7 },
    ]);
  });
});

describe('iconosEnPagina', () => {
  it('pasa los iconos de la imagen a puntos de la página según la escala', () => {
    const data = imagen([[2, 2, 4, 4, TURQUESA]]);
    expect(iconosEnPagina({ data, width: ANCHO, height: ALTO }, 2, 5)).toEqual([{ x: 1.75, y: 1.75 }]);
  });

  it('sin imagen no hay iconos', () => {
    expect(iconosEnPagina(undefined, 2, 5)).toEqual([]);
  });
});
