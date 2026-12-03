import { describe, expect, it } from 'vitest';
import { distanciaSegmento, enderezar, rectas, simplificar } from '../../src/dominio/trazos.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });

describe('distanciaSegmento', () => {
  it('mide la distancia de un punto a un segmento', () => {
    expect(distanciaSegmento(p(5, 3), p(0, 0), p(10, 0))).toBe(3);
    expect(distanciaSegmento(p(14, 3), p(0, 0), p(10, 0))).toBe(5);
    expect(distanciaSegmento(p(3, 4), p(0, 0), p(0, 0))).toBe(5);
  });
});

describe('simplificar', () => {
  it('quita el temblor del dedo y deja solo las esquinas', () => {
    expect(simplificar([p(0, 0), p(10, 0.5), p(20, -0.4), p(30, 0)], 2)).toEqual([p(0, 0), p(30, 0)]);
    const ele = [p(0, 0), p(20, 1), p(40, 0), p(41, 20), p(40, 40)];
    expect(simplificar(ele, 2)).toEqual([p(0, 0), p(40, 0), p(40, 40)]);
  });

  it('con menos de tres puntos no hay nada que quitar', () => {
    expect(simplificar([p(1, 1), p(2, 2)], 2)).toEqual([p(1, 1), p(2, 2)]);
  });
});

describe('rectas', () => {
  it('pone horizontales o verticales los tramos que casi lo son', () => {
    expect(rectas([p(0, 0), p(100, 4), p(103, 60)])).toEqual([p(0, 0), p(100, 0), p(100, 60)]);
  });

  it('respeta las calles en diagonal', () => {
    expect(rectas([p(0, 0), p(50, 40)])).toEqual([p(0, 0), p(50, 40)]);
  });

  it('quita los puntos repetidos', () => {
    expect(rectas([p(0, 0), p(0, 0), p(10, 0)])).toEqual([p(0, 0), p(10, 0)]);
  });
});

describe('enderezar', () => {
  it('convierte un trazo a mano en líneas rectas', () => {
    const mano = [p(0, 0), p(25, 1.5), p(50, -1), p(80, 2), p(81, 30), p(79, 60)];
    expect(enderezar(mano, 3)).toEqual([p(0, 0), p(80, 0), p(80, 60)]);
  });

  it('redondea a centésimas de punto', () => {
    expect(enderezar([p(10, 10), p(109.99999999, 10.004)], 3)).toEqual([p(10, 10), p(110, 10)]);
  });

  it('un toque sin arrastrar no es un trazo', () => {
    expect(enderezar([p(5, 5)], 3)).toEqual([]);
    expect(enderezar([], 3)).toEqual([]);
  });
});
