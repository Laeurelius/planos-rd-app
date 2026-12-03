import { describe, expect, it } from 'vitest';
import type { Tramo } from '../../src/dominio/tipos.js';
import { aTramo, enTramos } from '../../src/medidas/aTramos.js';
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
    });
  });

  it('el canalizado no pone malla: la malla sale solo de sus propias lecturas', () => {
    expect(aTramo(tirada('500 punta en a\n460tsf\n400 punta en b'), 'y').malla).toBeNull();
    expect(aTramo(tirada('500 punta en a\n460tsf\n400 punta en b\n480-450 malla'), 'y').malla).toEqual({ metros: 30, codigo: 'B' });
  });
});

describe('enTramos', () => {
  const t = tirada('500 punta en a\n400 punta en b');
  const tramo = (cambios: Partial<Tramo>): Tramo => ({ ...aTramo(t, 'z'), ...cambios });

  it('reconoce la tirada ya pasada aunque se haya repartido distinto', () => {
    expect(enTramos(t, [tramo({ can: 50, fach: 40, pos: 10 })])).toBe(true);
  });

  it('no la reconoce si cambian las puntas o los metros', () => {
    expect(enTramos(t, [tramo({ destino: 'C' }), tramo({ origen: 'C' }), tramo({ can: 99 })])).toBe(false);
  });
});
