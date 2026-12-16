import { describe, expect, it } from 'vitest';
import type { Tramo } from '../../src/dominio/tipos.js';
import { aTramo, alDia, cambiosDeTirada, tramoDe } from '../../src/medidas/aTramos.js';
import { piezas } from '../../src/medidas/lineas.js';
import { agrupar, type Tirada } from '../../src/medidas/tiradas.js';

const tirada = (texto: string): Tirada => {
  const [t] = agrupar(piezas(texto)).tiradas;
  if (t === undefined) throw new Error('sin tirada');
  return t;
};

describe('aTramo', () => {
  it('pasa la tirada a un tramo con su reparto y la malla en código B', () => {
    const t = tirada('1155-975 malla\n975/939 malla\n24392 punta en nueva 1\n24342ict\n24282punta en 01e4991');
    expect(aTramo(t, 'x')).toEqual({
      id: 'x',
      origen: 'NUEVA 1',
      destino: '01E4991',
      can: 50,
      fach: 0,
      int: 60,
      pos: 0,
      malla: { metros: 216, codigo: 'B' },
      embridado: false,
      bobina: '',
      tirada: 'NUEVA 1>01E4991',
    });
    const aerea = agrupar(piezas('500 punta en a\n400 punta en b'), {}, { 'A>B': 'pos' }).tiradas[0];
    expect(aTramo(aerea ?? ({} as never), 'x')).toMatchObject({ can: 0, pos: 100 });
    expect(aTramo(tirada('(bobina 31661) 500 punta en a\n400 punta en b'), 'x').bobina).toBe('31661');
  });

  it('el canalizado no pone malla: la malla sale solo de sus propias lecturas', () => {
    expect(aTramo(tirada('500 punta en a\n460tsf\n400 punta en b'), 'y').malla).toBeNull();
    expect(aTramo(tirada('500 punta en a\n460tsf\n400 punta en b\n480-450 malla'), 'y').malla).toEqual({ metros: 30, codigo: 'B' });
  });
});

describe('tramoDe', () => {
  const t = tirada('500 punta en a\n400 punta en b');
  const tramo = (cambios: Partial<Tramo>): Tramo => ({ ...aTramo(t, 'z'), ...cambios });

  it('encuentra el tramo de la tirada aunque se hayan cambiado sus metros o sus puntas', () => {
    const cambiado = tramo({ can: 70, destino: 'B2' });
    expect(tramoDe(t, [tramo({ id: 'otro', tirada: 'X>Y' }), cambiado])).toBe(cambiado);
  });

  it('los tramos de antes, sin tirada, se reconocen por las puntas y los metros', () => {
    const viejo = tramo({ tirada: null, can: 50, fach: 40, pos: 10 });
    expect(tramoDe(t, [viejo])).toBe(viejo);
    expect(tramoDe(t, [tramo({ tirada: null, destino: 'C' }), tramo({ tirada: null, origen: 'C' }), tramo({ tirada: null, can: 99 })])).toBeUndefined();
  });
});

describe('alDia', () => {
  const t = tirada('(bobina 7) 500 punta en a\n460 tsf\n400 punta en b\n480-450 malla');
  const tramo = aTramo(t, 'z');

  it('dice si el tramo tiene los metros, la malla y la bobina de la tirada', () => {
    expect(alDia(t, tramo)).toBe(true);
    expect(alDia(t, { ...tramo, malla: { metros: 30, codigo: 'X' } })).toBe(true);
    expect(alDia(t, { ...tramo, can: 61 })).toBe(false);
    expect(alDia(t, { ...tramo, malla: null })).toBe(false);
    expect(alDia(t, { ...tramo, bobina: '8' })).toBe(false);
  });

  it('para ponerlo al día cambia los metros, la malla (con su código) y la bobina, y no crea otro', () => {
    const viejo = { ...tramo, can: 1, fach: 2, int: 3, malla: { metros: 9, codigo: 'X' as const }, bobina: '', tirada: null, pos: 5 };
    expect(cambiosDeTirada(t, viejo)).toEqual({ can: 60, fach: 40, int: 0, pos: 0, malla: { metros: 30, codigo: 'X' }, bobina: '7', tirada: 'A>B' });
    expect(alDia(t, { ...tramo, pos: 5 })).toBe(false);
  });
});
