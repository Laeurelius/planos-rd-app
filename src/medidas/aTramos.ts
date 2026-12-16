import type { Tramo } from '../dominio/tipos.js';
import { metrosMalla, type Tirada } from './tiradas.js';

const total = (t: Tirada): number => t.can + t.fach + t.int + t.pos;
const totalTramo = (t: Tramo): number => t.can + t.fach + t.int + t.pos;

/** La malla de la tirada en un solo dato; el código B es el más habitual y se cambia en Tramos. */
const mallaDe = (t: Tirada, codigo: Tramo['malla'] = null): Tramo['malla'] => {
  const metros = metrosMalla(t);
  return metros === 0 ? null : { metros, codigo: codigo?.codigo ?? 'B' };
};

export const aTramo = (t: Tirada, id: string): Tramo => ({
  id,
  origen: t.origen,
  destino: t.destino,
  can: t.can,
  fach: t.fach,
  int: t.int,
  pos: t.pos,
  malla: mallaDe(t),
  embridado: false,
  bobina: t.bobina ?? '',
  tirada: t.clave,
});

/** Tramos de versiones anteriores (sin tirada): los mismos extremos y los mismos metros. */
const mismoViejo = (t: Tirada, x: Tramo): boolean =>
  x.tirada === null && x.origen === t.origen && x.destino === t.destino && totalTramo(x) === total(t);

/** El tramo que salió de la tirada, aunque luego se le cambiaran los metros o las puntas. */
export const tramoDe = (t: Tirada, tramos: readonly Tramo[]): Tramo | undefined =>
  tramos.find((x) => x.tirada === t.clave) ?? tramos.find((x) => mismoViejo(t, x));

/** Lo que hay que cambiar en el tramo para que tenga lo del chat (sin tocar el embridado). */
export const cambiosDeTirada = (t: Tirada, tramo: Tramo): Partial<Tramo> => ({
  can: t.can,
  fach: t.fach,
  int: t.int,
  pos: t.pos,
  malla: mallaDe(t, tramo.malla),
  bobina: t.bobina ?? '',
  tirada: t.clave,
});

/** El tramo ya tiene los metros, la malla y la bobina del chat. */
export const alDia = (t: Tirada, tramo: Tramo): boolean => {
  const debe = cambiosDeTirada(t, tramo);
  const campos = ['can', 'fach', 'int', 'pos', 'bobina'] as const;
  return campos.every((c) => tramo[c] === debe[c]) && (tramo.malla?.metros ?? 0) === metrosMalla(t);
};
