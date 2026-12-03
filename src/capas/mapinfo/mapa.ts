import type { Punto } from '../../dominio/tipos.js';

/** Cómo pasar las coordenadas enteras del .MAP a metros (UTM). */
export interface CabeceraMap {
  readonly xs: number;
  readonly ys: number;
  readonly xd: number;
  readonly yd: number;
  readonly bloque: number;
}

export type Geometria =
  | { readonly tipo: 'punto'; readonly p: Punto }
  | { readonly tipo: 'linea'; readonly puntos: readonly Punto[] }
  | { readonly tipo: 'caja'; readonly min: Punto; readonly max: Punto };

const vista = (m: Uint8Array): DataView => new DataView(m.buffer, m.byteOffset, m.byteLength);
const i32 = (v: DataView, pos: number): number => v.getInt32(pos, true);
const i16 = (v: DataView, pos: number): number => v.getInt16(pos, true);

export const leerCabecera = (m: Uint8Array): CabeceraMap => {
  const v = vista(m);
  const doble = (i: number): number => v.getFloat64(0x170 + 8 * i, true);
  return { xs: doble(0), ys: doble(1), xd: doble(2), yd: doble(3), bloque: i16(v, 0x106) || 512 };
};

const real = (c: CabeceraMap, ix: number, iy: number): Punto => ({
  x: Math.round(((ix - c.xd) / c.xs) * 100) / 100,
  y: Math.round(((iy - c.yd) / c.ys) * 100) / 100,
});

/** Junta los bytes de coordenadas, que pueden seguir en otros bloques (cada uno con 8 bytes de cabecera). */
const coordenadas = (m: Uint8Array, c: CabeceraMap, inicio: number, tam: number): DataView => {
  const v = vista(m);
  const salida = new Uint8Array(tam);
  let pos = inicio;
  for (let hechos = 0; hechos < tam; ) {
    const bloque = pos - (pos % c.bloque);
    const toma = Math.min(tam - hechos, bloque + 8 + i16(v, bloque + 2) - pos);
    salida.set(m.subarray(pos, pos + toma), hechos);
    hechos += toma;
    pos = i32(v, bloque + 4) + 8;
  }
  return vista(salida);
};

const vertices = (d: DataView, ancho: 2 | 4, origen: Punto, c: CabeceraMap): Punto[] => {
  const leer = ancho === 2 ? i16 : i32;
  return Array.from({ length: d.byteLength / (2 * ancho) }, (_, i) =>
    real(c, origen.x + leer(d, 2 * ancho * i), origen.y + leer(d, 2 * ancho * i + ancho)),
  );
};

interface Objeto {
  readonly m: Uint8Array;
  readonly v: DataView;
  readonly c: CabeceraMap;
  readonly o: number;
}

type Lector = (obj: Objeto) => Geometria;

const linea = ({ m, v, c, o }: Objeto, ancho: 2 | 4, origen: Punto): Geometria => ({
  tipo: 'linea',
  puntos: vertices(coordenadas(m, c, i32(v, o + 5), i32(v, o + 9)), ancho, origen, c),
});

const caja = (c: CabeceraMap, origen: Punto, lados: readonly [number, number, number, number]): Geometria => ({
  tipo: 'caja',
  min: real(c, origen.x + lados[0], origen.y + lados[1]),
  max: real(c, origen.x + lados[2], origen.y + lados[3]),
});

const LECTORES: Readonly<Partial<Record<number, Lector>>> = {
  0x01: ({ v, c, o }) => {
    const b = o - (o % c.bloque);
    return { tipo: 'punto', p: real(c, i32(v, b + 4) + i16(v, o + 5), i32(v, b + 8) + i16(v, o + 7)) };
  },
  0x02: ({ v, c, o }) => ({ tipo: 'punto', p: real(c, i32(v, o + 5), i32(v, o + 9)) }),
  0x07: (obj) => linea(obj, 2, { x: i32(obj.v, obj.o + 17), y: i32(obj.v, obj.o + 21) }),
  0x08: (obj) => linea(obj, 4, { x: 0, y: 0 }),
  0x0d: ({ v, c, o }) =>
    caja(c, { x: i32(v, o + 19), y: i32(v, o + 23) }, [i16(v, o + 27), i16(v, o + 29), i16(v, o + 31), i16(v, o + 33)]),
  0x0e: ({ v, c, o }) => caja(c, { x: 0, y: 0 }, [i32(v, o + 23), i32(v, o + 27), i32(v, o + 31), i32(v, o + 35)]),
};

/** Lee el objeto que empieza en `pos` (sacado del .ID); los tipos que no se usan dan null. */
export const geometria = (m: Uint8Array, c: CabeceraMap, pos: number): Geometria | null => {
  const lector = pos > 0 ? LECTORES[m[pos] ?? 0] : undefined;
  return lector === undefined ? null : lector({ m, v: vista(m), c, o: pos });
};
