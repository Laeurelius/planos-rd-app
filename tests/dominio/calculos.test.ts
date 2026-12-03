import { describe, expect, it } from 'vitest';
import {
  celdaMalla,
  etiquetaTramo,
  metrosTramo,
  semanaIso,
  textoCtosInstaladas,
  textoTotal,
  totales,
  uuiiInstaladas,
} from '../../src/dominio/calculos.js';
import { cto, tramo } from './fabricas.js';

describe('semanaIso', () => {
  it.each([
    ['2026-10-01', '26W40'],
    ['2026-03-16', '26W12'],
    ['2026-01-01', '26W01'],
    ['2027-01-01', '26W53'],
    ['2024-12-30', '25W01'],
    ['2026-10-04', '26W40'],
  ])('%s es la semana %s', (fecha, esperado) => {
    expect(semanaIso(new Date(`${fecha}T12:00:00`))).toBe(esperado);
  });
});

describe('metrosTramo', () => {
  it('suma canalizado, fachada, interior y poste (la malla va dentro del canalizado)', () => {
    expect(metrosTramo(tramo({ can: 81, fach: 9, int: 3, pos: 2, malla: { metros: 19, codigo: 'X' } }))).toBe(95);
  });
});

describe('totales', () => {
  it('suma metros de fibra y de malla de todos los tramos (AS-BUILT de PEDESTALA7)', () => {
    const tramos = [
      tramo({ fach: 162 }),
      tramo({ can: 81, fach: 9, malla: { metros: 19, codigo: 'X' } }),
      tramo({ can: 136, malla: { metros: 24, codigo: 'X' } }),
      tramo({ can: 35, malla: { metros: 12, codigo: 'B' } }),
      tramo({ can: 105, malla: { metros: 38, codigo: 'X' } }),
      tramo({ can: 29, malla: { metros: 12, codigo: 'B' } }),
      tramo({ can: 36, malla: { metros: 25, codigo: 'B' } }),
    ];
    expect(totales(tramos)).toEqual({ fibra: 593, malla: 130 });
  });

  it('da cero sin tramos', () => {
    expect(totales([])).toEqual({ fibra: 0, malla: 0 });
  });
});

describe('textoTotal', () => {
  it('pone solo la fibra cuando no hay malla', () => {
    expect(textoTotal({ fibra: 258, malla: 0 })).toBe('258 m 12FO');
  });

  it('añade la malla cuando la hay', () => {
    expect(textoTotal({ fibra: 593, malla: 130 })).toBe('593 m 12FO - 130 m malla');
  });
});

describe('etiquetaTramo', () => {
  it('da las dos líneas de la etiqueta del mapa', () => {
    expect(etiquetaTramo(0, tramo({ fach: 162 }))).toEqual(['T1-162 m', '115033-115032']);
  });
});

describe('celdaMalla', () => {
  it('junta metros y código', () => {
    expect(celdaMalla({ metros: 19, codigo: 'X' })).toBe('19X');
  });

  it('queda vacía sin malla', () => {
    expect(celdaMalla(null)).toBe('');
  });
});

describe('CTOs', () => {
  const ctos = [cto('114994', 22), cto('114995', 10), cto('114680', 19), cto('115132', 10), cto('115436', 17, false)];

  it('suma las UUII de las CTO instaladas', () => {
    expect(uuiiInstaladas(ctos)).toBe(61);
  });

  it('dice "Todas" si están todas instaladas', () => {
    expect(textoCtosInstaladas([cto('1', 1), cto('2', 2)])).toBe('Todas');
  });

  it('lista las que faltan', () => {
    expect(textoCtosInstaladas([...ctos, cto('115431', 3, false)])).toBe('Todas menos 115436, 115431');
  });

  it('queda vacío sin CTOs', () => {
    expect(textoCtosInstaladas([])).toBe('');
  });
});
