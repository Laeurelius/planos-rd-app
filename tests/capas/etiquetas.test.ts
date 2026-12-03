import { describe, expect, it } from 'vitest';
import { cajaDeMarca } from '../../src/asbuilt/marcas.js';
import { etiquetasNuevas } from '../../src/capas/etiquetas.js';
import type { Situacion } from '../../src/capas/situar.js';
import type { Marca } from '../../src/dominio/tipos.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });

/** Cajas en línea horizontal: el cable va recto de una a otra. */
const POS: Readonly<Record<string, { x: number; y: number }>> = { A: p(100, 300), B: p(300, 300), C: p(800, 20), D: p(840, 20) };
const SITUACION: Situacion = {
  parejas: 4,
  cto: (c) => POS[c] ?? null,
  ruta: (a, b) => {
    const [pa, pb] = [POS[a], POS[b]];
    return pa === undefined || pb === undefined ? null : [pa, pb];
  },
};
const PAGINA = { ancho: 842, alto: 595 };

let n = 0;
const nuevoId = (): string => `e${String(++n)}`;

const nuevas = (tramos: ReturnType<typeof tramo>[], marcas: readonly Marca[] = []): Marca[] =>
  etiquetasNuevas({ tramos, marcas, situacion: SITUACION, pagina: PAGINA, medidor: medidorFijo, nuevoId });

describe('etiquetasNuevas', () => {
  it('pone la etiqueta junto al tramo con la flecha a mitad del recorrido', () => {
    const [e] = nuevas([tramo({ id: 't1', origen: 'A', destino: 'B' })]);
    expect(e).toMatchObject({ tipo: 'etiqueta', tramoId: 't1', flecha: p(200, 300) });
    expect(e?.tipo === 'etiqueta' && e.pos.y).toBeGreaterThan(300);
  });

  it('si ya hay una etiqueta en ese sitio se va al otro lado', () => {
    const [a, b] = nuevas([tramo({ id: 't1', origen: 'A', destino: 'B' }), tramo({ id: 't2', origen: 'B', destino: 'A' })]);
    expect(a?.tipo === 'etiqueta' && a.pos.y).toBeGreaterThan(300);
    expect(b?.tipo === 'etiqueta' && b.pos.y).toBeLessThan(300);
  });

  it('no se sale de la página', () => {
    const tramos = [tramo({ id: 't1', origen: 'C', destino: 'D' })];
    const [e] = nuevas(tramos);
    const caja = e === undefined ? null : cajaDeMarca(e, tramos, medidorFijo);
    expect(caja).not.toBeNull();
    if (caja === null) return;
    expect(caja.x + caja.ancho).toBeLessThanOrEqual(842);
    expect(caja.y).toBeGreaterThanOrEqual(0);
  });

  it('no toca los tramos que ya tienen etiqueta ni los que no están en las capas', () => {
    const hecha: Marca = { tipo: 'etiqueta', id: 'x', tramoId: 't1', pos: p(0, 0), flecha: null };
    expect(nuevas([tramo({ id: 't1', origen: 'A', destino: 'B' }), tramo({ id: 't2', origen: 'A', destino: 'NUEVA 1' })], [hecha])).toEqual([]);
  });

  it('si todos los huecos están ocupados la pone en el primero', () => {
    const ocupado = (y: number): Marca => ({ tipo: 'nota', id: `n${String(y)}`, texto: 'X'.repeat(80), pos: p(0, y), flecha: null });
    const marcas: Marca[] = [...[0, 20, 40, 230, 250, 270, 290, 310, 330, 350, 370, 390].map(ocupado), { tipo: 'noViable', id: 'x', pos: p(1, 1) }];
    const [e] = nuevas([tramo({ id: 't9', origen: 'A', destino: 'B' })], marcas);
    expect(e?.tipo === 'etiqueta' && e.pos.y).toBeGreaterThan(300);
  });
});
