/**
 * Las dos plantillas DIN de DIGI (2 y 4 verticales), tal cual: la app no las redibuja, solo escribe
 * encima. Medidas en puntos, como se ve la hoja (A3 apaisada, origen arriba a la izquierda).
 */
import type { Rect } from '../dominio/tipos.js';
import type { Din } from './tipos.js';

export type ModeloDin = 2 | 4;

/** La hoja como se ve: A3 apaisada. */
export const HOJA = { ancho: 1191, alto: 842 } as const;

/** Da los bytes del PDF original de la plantilla (van dentro de la app). */
export type BytesPlantilla = (modelo: ModeloDin) => Promise<Uint8Array>;

/** Da los bytes de la plantilla de un DIN: la que ha subido la brigada o la de la app. */
export type PlantillaDeDin = (din: Din) => Promise<Uint8Array>;

export interface VerticalPlantilla {
  /** x del eje de la vertical (centro de los registros). */
  readonly x: number;
  /** Hueco de la fila donde se escriben las viviendas de esta vertical. */
  readonly viviendas: { readonly desde: number; readonly hasta: number };
  /** Lado de la caja donde va el nombre de la CD (CD1...). */
  readonly cd: 'izquierda' | 'derecha';
}

export interface PlantillaDin {
  /** Borde izquierdo de la tabla de plantas. */
  readonly x0: number;
  readonly verticales: readonly [VerticalPlantilla, ...VerticalPlantilla[]];
  /** Recuadro "CTO:" de la planta baja. */
  readonly cajaCto: Rect;
  /** Donde se escribe el código dentro de ese recuadro (sin pisar el Riser que lo cruza). */
  readonly textoCto: { readonly desde: number; readonly hasta: number };
}

const CAJA_ALTO = 16.8;

const cuatro = (x: number): VerticalPlantilla => ({ x, viviendas: { desde: x - 86, hasta: x - 14 }, cd: 'derecha' });

export const PLANTILLAS: Readonly<Record<ModeloDin, PlantillaDin>> = {
  2: {
    x0: 197.4,
    verticales: [
      { x: 316.7, viviendas: { desde: 201, hasta: 282 }, cd: 'izquierda' },
      { x: 460.4, viviendas: { desde: 500, hasta: 576 }, cd: 'derecha' },
    ],
    cajaCto: { x: 416.3, y: 663, ancho: 90.8, alto: CAJA_ALTO },
    textoCto: { desde: 465, hasta: 506 },
  },
  4: {
    x0: 52.4,
    verticales: [cuatro(186.7), cuatro(330.4), cuatro(481.7), cuatro(625.4)],
    cajaCto: { x: 371.3, y: 663, ancho: 90.8, alto: CAJA_ALTO },
    textoCto: { desde: 394, hasta: 461 },
  },
};

/** La plantilla llega de la planta -1 (garaje) a la 10. */
export const PLANTA_MAX = 10;
const ARRIBA = 168.4;
export const ALTO_FILA = 47.27;
/** Lado de los registros de planta de la plantilla. */
export const LADO = 18.9;

/** y de arriba de la fila de una planta (0 es la baja, -1 el garaje). */
export const yFila = (planta: number): number => ARRIBA + (PLANTA_MAX - planta) * ALTO_FILA;

/** y del centro de los registros de una planta. */
export const yCentro = (planta: number): number => yFila(planta) + ALTO_FILA / 2;

/** Centro de una CD (o del RITI) en una planta: en la baja va arriba, para no tapar el recuadro de la CTO. */
export const yCd = (planta: number): number => (planta === 0 ? yFila(0) + 13 : yCentro(planta));

export const nombrePlanta = (planta: number): string => (planta === 0 ? 'PLANTA BAJA' : `PLANTA ${String(planta)}`);

export const plantillaDe = (modelo: ModeloDin): PlantillaDin => PLANTILLAS[modelo];
