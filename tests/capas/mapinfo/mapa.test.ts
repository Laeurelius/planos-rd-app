import { describe, expect, it } from 'vitest';
import { geometria, leerCabecera } from '../../../src/capas/mapinfo/mapa.js';
import { BLOQUE, bloque, bytes, cabeceraMap, unir } from './construir.js';

const OBJETOS = BLOQUE;
const COORDS = 2 * BLOQUE;

const conCentro = (v: DataView): void => {
  v.setInt32(4, 10000, true);
  v.setInt32(8, 20000, true);
};

describe('leerCabecera', () => {
  it('lee la escala, el desplazamiento y el tamaño de bloque', () => {
    expect(leerCabecera(cabeceraMap({ xs: 121.5, ys: 100, xd: -60, yd: 7 }, 16384))).toEqual({
      xs: 121.5,
      ys: 100,
      xd: -60,
      yd: 7,
      bloque: 16384,
    });
  });

  it('sin tamaño de bloque usa 512', () => {
    expect(leerCabecera(cabeceraMap(undefined, 0)).bloque).toBe(512);
  });
});

describe('geometria', () => {
  const mapa = (objetos: readonly number[], coords: readonly number[] = [], siguiente = 0): Uint8Array =>
    unir(
      cabeceraMap({ xs: 100, ys: 10, xd: -1000, yd: 0 }),
      bloque(2, objetos, conCentro),
      bloque(3, coords, (v) => {
        v.setInt32(4, siguiente, true);
      }),
      bloque(3, bytes([7, 'i16'], [8, 'i16'])),
    );
  const leer = (m: Uint8Array, pos = OBJETOS + 20): ReturnType<typeof geometria> => geometria(m, leerCabecera(m), pos);

  it('punto normal (coordenadas enteras de 32 bits)', () => {
    const m = mapa(bytes([0x02, 'i8'], [1, 'i32'], [500, 'i32'], [300, 'i32']));
    expect(leer(m)).toEqual({ tipo: 'punto', p: { x: 15, y: 30 } });
  });

  it('punto comprimido, relativo al centro del bloque', () => {
    const m = mapa(bytes([0x01, 'i8'], [1, 'i32'], [-100, 'i16'], [50, 'i16']));
    expect(leer(m)).toEqual({ tipo: 'punto', p: { x: 109, y: 2005 } });
  });

  it('polilínea comprimida que sigue en el siguiente bloque de coordenadas', () => {
    const objeto = bytes(
      [0x07, 'i8'],
      [1, 'i32'],
      [COORDS + 8, 'i32'],
      [12, 'i32'],
      [0, 'i16'],
      [0, 'i16'],
      [1000, 'i32'],
      [0, 'i32'],
    );
    const m = mapa(objeto, bytes([0, 'i16'], [10, 'i16'], [100, 'i16'], [20, 'i16']), 3 * BLOQUE);
    expect(leer(m)).toEqual({
      tipo: 'linea',
      puntos: [
        { x: 20, y: 1 },
        { x: 21, y: 2 },
        { x: 20.07, y: 0.8 },
      ],
    });
  });

  it('polilínea sin comprimir', () => {
    const objeto = bytes([0x08, 'i8'], [1, 'i32'], [COORDS + 8, 'i32'], [16, 'i32']);
    const m = mapa(objeto, bytes([0, 'i32'], [0, 'i32'], [100, 'i32'], [10, 'i32']));
    expect(leer(m)).toEqual({
      tipo: 'linea',
      puntos: [
        { x: 10, y: 0 },
        { x: 11, y: 1 },
      ],
    });
  });

  it('de las zonas (regiones) solo lee el rectángulo que ocupan', () => {
    const comprimida = bytes(
      [0x0d, 'i8'],
      [1, 'i32'],
      [0, 'i32'],
      [0, 'i32'],
      [1, 'i16'],
      [0, 'i16'],
      [0, 'i16'],
      [1000, 'i32'],
      [500, 'i32'],
      [-100, 'i16'],
      [-50, 'i16'],
      [100, 'i16'],
      [50, 'i16'],
    );
    expect(leer(mapa(comprimida))).toEqual({ tipo: 'caja', min: { x: 19, y: 45 }, max: { x: 21, y: 55 } });
    const normal = bytes(
      [0x0e, 'i8'],
      [1, 'i32'],
      [0, 'i32'],
      [0, 'i32'],
      [1, 'i16'],
      [0, 'i32'],
      [0, 'i32'],
      [0, 'i32'],
      [0, 'i32'],
      [200, 'i32'],
      [100, 'i32'],
    );
    expect(leer(mapa(normal))).toEqual({ tipo: 'caja', min: { x: 10, y: 0 }, max: { x: 12, y: 10 } });
  });

  it('sin objeto o de un tipo que no se usa no devuelve nada', () => {
    const m = mapa(bytes([0x25, 'i8'], [1, 'i32']));
    expect(leer(m)).toBeNull();
    expect(leer(m, 0)).toBeNull();
    expect(leer(m, 99999)).toBeNull();
  });
});
