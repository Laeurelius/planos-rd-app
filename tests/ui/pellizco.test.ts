import { describe, expect, it } from 'vitest';
import { empezarPellizco, seguirPellizco } from '../../src/ui/plano/pellizco.js';

/** El marco del plano: en pantalla desde (10, 100) y sin desplazar. */
const MARCO = { left: 10, top: 100, scrollLeft: 0, scrollTop: 0 };

describe('pellizco del plano', () => {
  it('separar los dedos al doble acerca al doble, sin soltar el punto que hay entre ellos', () => {
    const inicio = empezarPellizco({ x: 60, y: 150 }, { x: 160, y: 150 }, 1, MARCO);
    const fin = seguirPellizco(inicio, { x: 10, y: 150 }, { x: 210, y: 150 }, MARCO, 6);
    expect(fin.zoom).toBe(2);
    // El punto medio (110, 150) estaba a (100, 50) dentro del plano: tras acercar al doble queda en (200, 100).
    expect(fin.scrollLeft).toBe(100);
    expect(fin.scrollTop).toBe(50);
  });

  it('tiene en cuenta lo ya desplazado y el zoom que había', () => {
    const marco = { ...MARCO, scrollLeft: 300, scrollTop: 40 };
    const inicio = empezarPellizco({ x: 60, y: 150 }, { x: 160, y: 150 }, 2, marco);
    const fin = seguirPellizco(inicio, { x: 85, y: 150 }, { x: 135, y: 150 }, marco, 6);
    expect(fin.zoom).toBe(1);
    expect(fin.scrollLeft).toBe(100);
    expect(fin.scrollTop).toBe(0);
  });

  it('no aleja de la hoja entera ni acerca más del máximo', () => {
    const inicio = empezarPellizco({ x: 60, y: 150 }, { x: 160, y: 150 }, 1, MARCO);
    expect(seguirPellizco(inicio, { x: 100, y: 150 }, { x: 110, y: 150 }, MARCO, 6).zoom).toBe(1);
    expect(seguirPellizco(inicio, { x: 0, y: 150 }, { x: 5000, y: 150 }, MARCO, 6).zoom).toBe(6);
  });

  it('con los dos dedos en el mismo punto no hace nada raro', () => {
    const inicio = empezarPellizco({ x: 60, y: 150 }, { x: 60, y: 150 }, 3, MARCO);
    expect(seguirPellizco(inicio, { x: 0, y: 150 }, { x: 100, y: 150 }, MARCO, 6).zoom).toBe(3);
  });
});
