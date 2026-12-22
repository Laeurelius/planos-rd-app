import type { Din, Planta, Vertical } from '../../src/din/tipos.js';

export const planta = (viviendas: string, locales = 0): Planta => ({ viviendas, locales });

export const vertical = (cambios: Partial<Vertical> = {}): Vertical => ({
  id: 'v',
  portal: '10',
  metros: 35,
  fibras: 24,
  modulo: '114469A',
  caja: 'HTTB002',
  plantas: [],
  cds: null,
  ...cambios,
});

/** El DIN de la CTO 114680 (Avda. de Colón 10 y C/ Greco 6) de MONTIJOA1.2. */
export const din114680 = (cambios: Partial<Din> = {}): Din => ({
  id: 'd',
  modelo: 2,
  plantilla: null,
  tipo: 'riser',
  calle: 'Avenida de Colón y Calle Greco',
  numeros: '10,6',
  direccion: 'Avenida de Colón 10 y Calle Greco 6',
  provincia: 'Badajoz',
  municipio: 'Montijo',
  pon: 'MontijoA1.2',
  centralFtth: '',
  contactoLlaves: 'Abierto',
  telefono: '',
  ubicacionCto: 'RITI en garaje',
  plantaCto: -1,
  cto: '114680',
  cajaDemanda: 'HTTB002',
  metrosDemanda: 0,
  uuiiManual: null,
  verticales: [
    vertical({
      id: 'r1',
      portal: '10',
      metros: 35,
      plantas: [planta('', 1), planta('A,B,C,D,E'), planta('A,B,C,D,E,F'), planta('A,B,C,D,E,F')],
      cds: [1, 2, 3],
    }),
    vertical({
      id: 'r2',
      portal: '6',
      metros: 71,
      plantas: [planta('', 2), planta('A,B,C,D,E'), planta('A,B,C,D,E')],
      cds: [0, 2],
    }),
  ],
  textos: [],
  ...cambios,
});
