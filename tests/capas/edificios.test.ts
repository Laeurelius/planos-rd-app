import { describe, expect, it } from 'vitest';
import { conEdificios, edificioDe, edificiosDeCto } from '../../src/capas/edificios.js';
import type { CapasMunicipio } from '../../src/capas/tipos.js';
import { dbf } from './mapinfo/construir.js';

/** Una fila de EDIFICIOS como viene en QField (con sus rellenos "--" y "---"). */
const fila = (cambios: Record<string, string> = {}): Record<string, string> => ({
  TIPO_VIA: 'AVENIDA',
  NOMBRE_VIA: 'COLON',
  NR_VIA: '10',
  NR_BLOQUE: '---',
  NR_PORTAL: '--',
  HOGARES_CO: '20',
  TIPO_INSTA: 'INTERIOR',
  AREA_DE_RE: 'MONTIJOA1.2',
  CTO: '233-06-114680',
  ...cambios,
});

const CTOS = new Set(['114680', '115132']);

describe('edificioDe', () => {
  it('saca de la fila lo que necesita el DIN', () => {
    expect(edificioDe(fila(), CTOS)).toEqual({
      cto: '114680',
      via: 'AVENIDA COLON',
      numero: '10',
      uuii: 20,
      tipo: 'INTERIOR',
      pon: 'MONTIJOA1.2',
    });
  });

  it('añade el bloque y el portal si los hay, y limpia los valores vacíos', () => {
    expect(edificioDe(fila({ NR_BLOQUE: '2', NR_PORTAL: 'B', HOGARES_CO: '', TIPO_INSTA: '0' }), CTOS)).toMatchObject({
      numero: '10 BL 2 PORTAL B',
      uuii: 0,
      tipo: '',
    });
  });

  it('se salta los edificios sin CTO o de una CTO que no está en las capas', () => {
    expect(edificioDe(fila({ CTO: '' }), CTOS)).toBeNull();
    expect(edificioDe(fila({ CTO: '0' }), CTOS)).toBeNull();
    expect(edificioDe(fila({ CTO: '233-06-999999' }), CTOS)).toBeNull();
  });
});

const CAMPOS = Object.keys(fila()).map((k) => [k, 20] as const);
const tabla = (filas: readonly Record<string, string>[]): ReadableStream<Uint8Array> =>
  new Blob([new Uint8Array(dbf(CAMPOS, filas.map((f) => CAMPOS.map(([k]) => f[k] ?? ''))))]).stream();

const capas = (municipio: string, edificios?: CapasMunicipio['edificios']): CapasMunicipio => ({
  version: 1,
  municipio,
  generado: 'hoy',
  zonas: [],
  ctos: [{ codigo: '114680', nivel: 'SN2', p: { x: 0, y: 0 } }],
  rutas: [],
  ...(edificios === undefined ? {} : { edificios }),
});

describe('conEdificios', () => {
  it('añade a las capas los edificios de sus CTO', async () => {
    const leidas = await conEdificios(capas('BADAJOZ'), tabla([fila(), fila({ NOMBRE_VIA: 'GRECO', NR_VIA: '6', HOGARES_CO: '11' }), fila({ CTO: '233-06-101998' })]));
    expect(leidas.edificios?.map((e) => `${e.via} ${e.numero}`)).toEqual(['AVENIDA COLON 10', 'AVENIDA GRECO 6']);
  });
});

describe('edificiosDeCto', () => {
  const colon = { cto: '114680', via: 'AVENIDA COLON', numero: '10', uuii: 20, tipo: 'INTERIOR', pon: 'MONTIJOA1.2' };

  it('busca los edificios de una CTO en las primeras capas que la tengan', () => {
    const todas = [capas('VIEJAS'), capas('MONTIJO', [colon]), capas('BADAJOZ', [colon])];
    expect(edificiosDeCto(todas, ' 114680 ')).toEqual([colon]);
  });

  it('sin CTO o sin edificios en las capas, nada', () => {
    expect(edificiosDeCto([capas('MONTIJO', [colon])], '')).toEqual([]);
    expect(edificiosDeCto([capas('MONTIJO', [colon])], '115000')).toEqual([]);
  });
});
