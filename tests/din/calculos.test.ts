import { describe, expect, it } from 'vitest';
import {
  avisosDin,
  cdsDe,
  gruposCd,
  letras,
  modulosNecesarios,
  nombreArchivoDin,
  numeroPlantas,
  numerarCds,
  propuestaCds,
  unidadesPlanta,
  unidadesVertical,
  uuiiDin,
} from '../../src/din/calculos.js';
import { din114680, planta, vertical } from './fabricas.js';

describe('letras', () => {
  it.each([
    ['A,B,C,D,E', 5],
    ['A-B-C-D', 4],
    ['1-2-3-4-5-6-7-8', 8],
    ['B,C / B,D', 4],
    ['', 0],
    ['  ', 0],
  ])('"%s" son %i viviendas', (texto, n) => {
    expect(letras(texto)).toHaveLength(n);
  });
});

describe('unidades', () => {
  it('cuenta viviendas y locales de una planta', () => {
    expect(unidadesPlanta(planta('A,B,C', 2))).toBe(5);
  });

  it('suma las plantas de la vertical', () => {
    expect(unidadesVertical(vertical({ plantas: [planta('', 1), planta('A,B,C,D,E')] }))).toBe(6);
  });

  it('suma las verticales del edificio, o usa las UUII que se escriban a mano', () => {
    expect(uuiiDin(din114680())).toBe(30);
    expect(uuiiDin(din114680({ uuiiManual: 29 }))).toBe(29);
  });
});

describe('gruposCd', () => {
  it('junta plantas de abajo arriba mientras quepan en la caja (portal 10: 1+5, 6, 6)', () => {
    const plantas = [planta('', 1), planta('A,B,C,D,E'), planta('A,B,C,D,E,F'), planta('A,B,C,D,E,F')];
    expect(gruposCd(plantas, 8)).toEqual([
      { plantas: [0, 1], unidades: 6 },
      { plantas: [2], unidades: 6 },
      { plantas: [3], unidades: 6 },
    ]);
  });

  it('una caja de 16 cubre más plantas', () => {
    const plantas = [planta('A,B,C,D'), planta('A,B,C,D'), planta('A,B,C,D'), planta('A,B,C,D')];
    expect(gruposCd(plantas, 16)).toEqual([{ plantas: [0, 1, 2, 3], unidades: 16 }]);
  });

  it('una planta con más viviendas que puertos lleva varias cajas, y la que sobra sirve a la de arriba', () => {
    expect(gruposCd([planta('A,B'), planta('A,B,C,D,E,F,G,H,I,J'), planta('A')], 8)).toEqual([
      { plantas: [0], unidades: 2 },
      { plantas: [1], unidades: 8 },
      { plantas: [1, 2], unidades: 3 },
    ]);
  });

  it('se salta las plantas vacías', () => {
    expect(gruposCd([planta(''), planta('A')], 8)).toEqual([{ plantas: [1], unidades: 1 }]);
  });
});

describe('propuestaCds', () => {
  it('pone cada CD en la planta del grupo con más viviendas', () => {
    expect(propuestaCds(din114680().verticales[0] ?? vertical())).toEqual([1, 2, 3]);
  });

  it('en empate, la más baja', () => {
    expect(propuestaCds(vertical({ plantas: [planta('A,B,C,D'), planta('A,B,C,D')] }))).toEqual([0]);
  });

  it('usa la elección de la brigada si la hay', () => {
    expect(cdsDe(vertical({ plantas: [planta('A')], cds: [0, 0] }))).toEqual([0, 0]);
    expect(cdsDe(vertical({ plantas: [planta('A')] }))).toEqual([0]);
  });
});

describe('numerarCds', () => {
  it('numera CD1, CD2... vertical a vertical y de abajo arriba', () => {
    expect(numerarCds(din114680())).toEqual([
      [
        { planta: 1, nombre: 'CD1' },
        { planta: 2, nombre: 'CD2' },
        { planta: 3, nombre: 'CD3' },
      ],
      [
        { planta: 0, nombre: 'CD4' },
        { planta: 2, nombre: 'CD5' },
      ],
    ]);
  });
});

describe('otros cálculos', () => {
  it('módulos de 48 puertos necesarios', () => {
    expect(modulosNecesarios(0)).toBe(0);
    expect(modulosNecesarios(48)).toBe(1);
    expect(modulosNecesarios(49)).toBe(2);
  });

  it('número de plantas sobre rasante (mínimo la baja)', () => {
    expect(numeroPlantas(din114680())).toBe(4);
    expect(numeroPlantas(din114680({ verticales: [] }))).toBe(1);
  });

  it('nombre del archivo: la CTO y los portales', () => {
    expect(nombreArchivoDin(din114680())).toBe('114680 (10 y 6).pdf');
    expect(nombreArchivoDin(din114680({ verticales: [] }))).toBe('114680.pdf');
    expect(nombreArchivoDin(din114680({ cto: '' }))).toBe('DIN (10 y 6).pdf');
  });
});

describe('avisosDin', () => {
  it('no avisa del DIN de ejemplo', () => {
    expect(avisosDin(din114680())).toEqual([]);
  });

  it('avisa si faltan puertos, si una vertical no tiene viviendas o no tiene metros', () => {
    const din = din114680({
      verticales: [
        vertical({ plantas: [planta('A,B,C,D,E,F,G,H,I')], cds: [0] }),
        vertical({ plantas: [], metros: 0 }),
      ],
    });
    expect(avisosDin(din)).toEqual([
      'R1: 9 viviendas y locales pero 1 CD de 8 puertos',
      'R2: no tiene viviendas',
      'R2: faltan los metros del Riser',
    ]);
  });

  it('en un edificio a demanda solo pide los metros de la acometida y la CTO', () => {
    expect(avisosDin(din114680({ tipo: 'demanda', cto: '', verticales: [] }))).toEqual([
      'Falta el código de la CTO',
      'Faltan los metros de la acometida',
    ]);
  });
});

describe('avisosDin (lo que no cabe en la plantilla)', () => {
  it('avisa si hay más Risers que verticales tiene la plantilla, o plantas por encima de la 10', () => {
    const tres = din114680({ verticales: [vertical({ id: 'a' }), vertical({ id: 'b' }), vertical({ id: 'c', plantas: Array.from({ length: 12 }, () => planta('A')), cds: [0, 8] })] });
    expect(avisosDin(tres).filter((a) => a.includes('plantilla'))).toEqual([
      'La plantilla de 2 verticales solo tiene sitio para 2 Risers: usa la de 4',
      'R3: la plantilla llega hasta la planta 10',
    ]);
    expect(avisosDin({ ...tres, modelo: 4 }).filter((a) => a.includes('Risers'))).toEqual([]);
  });
});

describe('avisosDin (a demanda completo)', () => {
  it('no avisa si tiene CTO y metros de acometida', () => {
    expect(avisosDin(din114680({ tipo: 'demanda', metrosDemanda: 17, verticales: [] }))).toEqual([]);
  });
});
