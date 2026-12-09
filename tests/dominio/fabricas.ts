import type { Cto, Tramo } from '../../src/dominio/tipos.js';

export const tramo = (cambios: Partial<Tramo> = {}): Tramo => ({
  id: 't',
  origen: '115033',
  destino: '115032',
  can: 0,
  fach: 0,
  int: 0,
  pos: 0,
  malla: null,
  embridado: false,
  bobina: '',
  tirada: null,
  ...cambios,
});

export const cto = (codigo: string, uuii: number, instalada = true): Cto => ({ codigo, uuii, instalada });
