import { describe, expect, it } from 'vitest';
import { datosDeCapas, resumenEdificios } from '../../src/app/dinDeCapas.js';
import type { EdificioCapa } from '../../src/capas/tipos.js';
import { din114680, vertical } from '../din/fabricas.js';

const edificio = (cambios: Partial<EdificioCapa> = {}): EdificioCapa => ({
  cto: '114680',
  via: 'AVENIDA COLON',
  numero: '10',
  uuii: 20,
  tipo: 'INTERIOR',
  pon: 'MONTIJOA1.2',
  ...cambios,
});

const COLON = edificio();
const GRECO = edificio({ via: 'CALLE GRECO', numero: '6', uuii: 11, tipo: 'FACHADA' });

describe('datosDeCapas', () => {
  it('pone en el DIN lo que dicen las capas de los edificios de la CTO', () => {
    const vacio = din114680({ calle: '', numeros: '', direccion: '', pon: '', uuiiManual: null, verticales: [vertical({ id: 'a', portal: '' })] });
    const datos = datosDeCapas(vacio, [COLON, GRECO]);
    expect(datos).toMatchObject({
      calle: 'AVENIDA COLON y CALLE GRECO',
      numeros: '10, 6',
      direccion: 'AVENIDA COLON 10, CALLE GRECO 6',
      pon: 'MONTIJOA1.2',
      uuiiManual: 31,
    });
    // Un Riser por edificio, con su portal.
    expect(datos.verticales?.map((v) => v.portal)).toEqual(['10', '6']);
    expect(datos.verticales?.[0]?.id).toBe('a');
  });

  it('una sola calle no se repite, y no pasa de los Risers que caben en la plantilla', () => {
    const tres = [COLON, edificio({ numero: '12' }), edificio({ numero: '14' })];
    const datos = datosDeCapas(din114680({ verticales: [] }), tres);
    expect(datos.calle).toBe('AVENIDA COLON');
    expect(datos.verticales).toHaveLength(2);
  });

  it('respeta los portales que ya estén puestos, y sin UUII ni PON en las capas deja lo que había', () => {
    const datos = datosDeCapas(din114680(), [edificio({ numero: '99', uuii: 0, pon: '' })]);
    expect(datos.verticales?.map((v) => v.portal)).toEqual(['10', '6']);
    expect(datos.uuiiManual).toBeNull();
    expect(datos.pon).toBe('MontijoA1.2');
  });
});

describe('resumenEdificios', () => {
  it('cuenta en una línea lo que dicen las capas de cada edificio', () => {
    expect(resumenEdificios([COLON, edificio({ via: 'CALLE GRECO', numero: '6', uuii: 11, tipo: '' })])).toBe(
      'AVENIDA COLON 10 (INTERIOR, 20 UUII) · CALLE GRECO 6 (11 UUII)',
    );
  });
});
