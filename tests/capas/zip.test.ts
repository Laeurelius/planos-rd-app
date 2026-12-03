import { describe, expect, it } from 'vitest';
import { leerZip } from '../../src/capas/zip.js';
import { texto, zip } from './construirZip.js';

describe('leerZip', () => {
  it('lista lo que hay dentro y descomprime solo lo que se pide', async () => {
    const grande = texto('x'.repeat(50_000));
    const entradas = await leerZip(
      zip(
        [
          { nombre: 'CAPAS/capas-BADAJOZ.json', datos: texto('{"a":1}') },
          { nombre: 'guardado.txt', datos: texto('tal cual'), metodo: 0 },
          { nombre: 'grande.dat', datos: grande },
        ],
        'comentario del zip',
      ),
    );
    expect(entradas.map((e) => e.nombre)).toEqual(['CAPAS/capas-BADAJOZ.json', 'guardado.txt', 'grande.dat']);
    expect(new TextDecoder().decode(await entradas[0]?.leer())).toBe('{"a":1}');
    expect(new TextDecoder().decode(await entradas[1]?.leer())).toBe('tal cual');
    expect((await entradas[2]?.leer())?.length).toBe(50_000);
  });

  it('abre cada archivo como flujo, para leer a trozos los muy grandes', async () => {
    const grande = texto('fila;'.repeat(20_000));
    const [comprimido, guardado] = await leerZip(zip([{ nombre: 'g.dat', datos: grande }, { nombre: 'h.dat', datos: grande, metodo: 0 }]));
    for (const e of [comprimido, guardado]) {
      const flujo = await e?.abrir();
      expect((await new Response(flujo).arrayBuffer()).byteLength).toBe(100_000);
    }
  });

  it('avisa si no es un zip o si usa una compresión rara', async () => {
    await expect(leerZip(new Blob(['hola, no soy un zip']))).rejects.toThrow('no es un .zip');
    const [rara] = await leerZip(zip([{ nombre: 'a.dat', datos: texto('abc'), metodo: 12 }]));
    await expect(rara?.leer()).rejects.toThrow('compresión que la app no sabe abrir');
  });
});
