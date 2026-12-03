import { describe, expect, it } from 'vitest';
import { filasDbf, leerDbf, type Fila } from '../../../src/capas/mapinfo/dbf.js';
import { dbf } from './construir.js';

describe('leerDbf', () => {
  it('lee los campos de texto quitando los rellenos y con acentos de Windows', () => {
    const datos = dbf(
      [
        ['UBICACION', 10],
        ['NIVEL', 3],
      ],
      [
        ['115329', 'SN2'],
        ['CAÑO\0\0', ''],
      ],
    );
    expect(leerDbf(datos)).toEqual([
      { UBICACION: '115329', NIVEL: 'SN2' },
      { UBICACION: 'CAÑO', NIVEL: '' },
    ]);
  });
});

/** Un flujo que entrega los bytes a trozos de `paso`, como al descomprimir un .zip grande. */
const aTrozos = (b: Uint8Array, paso: number): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start(c): void {
      for (let i = 0; i < b.length; i += paso) c.enqueue(b.slice(i, i + paso));
      c.close();
    },
  });

describe('filasDbf', () => {
  it('lee fila a fila a trozos, sin tener la tabla entera en memoria', async () => {
    const filas = Array.from({ length: 30 }, (_, i) => [String(i), i % 2 === 0 ? 'INTERIOR' : 'FACHADA']);
    const datos = dbf([['NR_VIA', 4], ['TIPO_INSTA', 10]], filas);
    for (const paso of [1, 7, 64, datos.length]) {
      const leidas: Fila[] = [];
      await filasDbf(aTrozos(datos, paso), (f) => leidas.push(f));
      expect(leidas).toEqual(leerDbf(datos));
    }
  });

  it('una tabla vacía no da filas', async () => {
    const leidas: Fila[] = [];
    await filasDbf(aTrozos(dbf([['A', 2]], []), 5), (f) => leidas.push(f));
    expect(leidas).toEqual([]);
  });
});
