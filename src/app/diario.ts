/**
 * Diario de trabajo de la brigada, como una libreta: qué se hizo cada día y cuántos metros.
 * Es de toda la app, no de un PON; los metros se pueden sacar del chat de medidas de ese día.
 */
import { piezas } from '../medidas/lineas.js';
import { agrupar, metrosMalla } from '../medidas/tiradas.js';
import type { Proyecto } from './proyecto.js';

export interface EntradaDiario {
  readonly id: string;
  /** AAAA-MM-DD */
  readonly fecha: string;
  readonly texto: string;
  readonly metros: number;
}

const dos = (n: number): string => String(n).padStart(2, '0');

/** El día (en la hora del móvil) de un instante. */
export const fechaLocal = (ms: number): string => {
  const d = new Date(ms);
  return `${String(d.getFullYear())}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};

export const entradaNueva = (id: string, fecha: string): EntradaDiario => ({ id, fecha, texto: '', metros: 0 });

export interface TrabajoDelDia {
  readonly cable: number;
  readonly malla: number;
  readonly pons: readonly string[];
}

const nombrePon = (p: Proyecto): string => (p.ficha.pon === '' ? 'PON sin nombre' : p.ficha.pon);

/** Metros de las tiradas escritas ese día en el chat de medidas de cada PON. */
export const trabajoDelDia = (proyectos: readonly Proyecto[], fecha: string): TrabajoDelDia => {
  const delDia = proyectos
    .map((p) => ({ p, mensajes: p.medidas.filter((m) => fechaLocal(m.hora) === fecha) }))
    .filter(({ mensajes }) => mensajes.length > 0)
    .map(({ p, mensajes }) => ({ p, tiradas: agrupar(mensajes.flatMap((m) => piezas(m.texto)), p.mallas, p.tiposTirada).tiradas }));
  const tiradas = delDia.flatMap((d) => d.tiradas);
  return {
    cable: tiradas.reduce((s, t) => s + t.can + t.fach + t.int + t.pos, 0),
    malla: tiradas.reduce((s, t) => s + metrosMalla(t), 0),
    pons: delDia.filter((d) => d.tiradas.length > 0).map((d) => nombrePon(d.p)),
  };
};

/** Lo más reciente arriba. */
export const ordenDiario = (lista: readonly EntradaDiario[]): EntradaDiario[] => [...lista].sort((x, y) => y.fecha.localeCompare(x.fecha));
