import type { Tramo } from '../dominio/tipos.js';
import { metrosMalla, type Tirada } from './tiradas.js';

const total = (t: Tirada): number => t.can + t.fach + t.int;
const totalTramo = (t: Tramo): number => t.can + t.fach + t.int + t.pos;

/** La malla de la tirada en un solo dato; el código B es el más habitual y se cambia en Tramos. */
const mallaDe = (t: Tirada): Tramo['malla'] => {
  const metros = metrosMalla(t);
  return metros === 0 ? null : { metros, codigo: 'B' };
};

export const aTramo = (t: Tirada, id: string): Tramo => ({
  id,
  origen: t.origen,
  destino: t.destino,
  can: t.can,
  fach: t.fach,
  int: t.int,
  pos: 0,
  malla: mallaDe(t),
  embridado: false,
});

/** Ya está en la tabla si hay un tramo con las mismas puntas y los mismos metros (aunque se repartieran a mano). */
export const enTramos = (t: Tirada, tramos: readonly Tramo[]): boolean =>
  tramos.some((x) => x.origen === t.origen && x.destino === t.destino && totalTramo(x) === total(t));
