/**
 * Datos del DIN sacados de la capa de edificios al poner la CTO. Son los de replanteo, que a veces
 * se equivoca: se ponen en el DIN y la brigada cambia lo que no cuadre.
 */
import type { EdificioCapa } from '../capas/tipos.js';
import { PLANTILLAS } from '../din/plantillas.js';
import type { Din, Vertical } from '../din/tipos.js';
import { verticalNueva } from './proyecto.js';

const direccion = (e: EdificioCapa): string => `${e.via} ${e.numero}`;

/** Un Riser por edificio (los que quepan en la plantilla); los portales ya escritos no se tocan. */
const conPortales = (din: Din, edificios: readonly EdificioCapa[]): Vertical[] => {
  const cuantos = Math.min(PLANTILLAS[din.modelo].verticales.length, Math.max(din.verticales.length, edificios.length));
  return Array.from({ length: cuantos }, (_, i) => {
    const v = din.verticales[i] ?? verticalNueva();
    const e = edificios[i];
    return e === undefined || v.portal !== '' ? v : { ...v, portal: e.numero };
  });
};

export const datosDeCapas = (din: Din, edificios: readonly EdificioCapa[]): Partial<Din> => {
  const uuii = edificios.reduce((suma, e) => suma + e.uuii, 0);
  return {
    calle: [...new Set(edificios.map((e) => e.via))].join(' y '),
    numeros: edificios.map((e) => e.numero).join(', '),
    direccion: edificios.map(direccion).join(', '),
    pon: edificios.find((e) => e.pon !== '')?.pon ?? din.pon,
    uuiiManual: uuii > 0 ? uuii : null,
    verticales: conPortales(din, edificios),
  };
};

const detalle = (e: EdificioCapa): string => [e.tipo, `${String(e.uuii)} UUII`].filter((p) => p !== '').join(', ');

/** "AVENIDA COLON 10 (INTERIOR, 20 UUII) · CALLE GRECO 6 (FACHADA, 11 UUII)". */
export const resumenEdificios = (edificios: readonly EdificioCapa[]): string =>
  edificios.map((e) => `${direccion(e)} (${detalle(e)})`).join(' · ');
