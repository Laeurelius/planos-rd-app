import { en } from '../dominio/listas.js';
import type { Rect } from '../dominio/tipos.js';

/**
 * La tabla de los planos que manda el encargado es siempre la misma imagen (1063x154 px)
 * colocada en el mismo sitio: abajo en el plano apaisado (H) y en el vertical (V).
 * Las líneas de la rejilla se midieron sobre esa imagen.
 */
export const IMAGEN_TABLA = { ancho: 1063, alto: 154 } as const;

export const COLUMNAS_PX = [
  1.5, 101.5, 298.5, 340.5, 381.5, 423.5, 464.5, 506.5, 549.5, 591.5, 631.5, 672.5, 715, 757, 799, 1057.5,
] as const;

export const FILAS_PX = [2.5, 23.5, 43.5, 64.5, 85.5, 106.5, 127, 147.5] as const;

export interface Plantilla {
  readonly nombre: 'H' | 'V';
  readonly ancho: number;
  readonly alto: number;
  /** Dónde está la imagen de la tabla, en puntos y con el origen arriba a la izquierda. */
  readonly tabla: Rect;
}

export const PLANTILLAS = {
  H: { nombre: 'H', ancho: 842, alto: 595, tabla: { x: 18.8, y: 476, ancho: 818.3, alto: 118.6 } },
  V: { nombre: 'V', ancho: 604, alto: 847, tabla: { x: 19.8, y: 756.4, ancho: 575, alto: 83.3 } },
} as const satisfies Record<'H' | 'V', Plantilla>;

const TOLERANCIA = 2;

export const detectarPlantilla = (ancho: number, alto: number): Plantilla | null =>
  Object.values(PLANTILLAS).find(
    (p) => Math.abs(p.ancho - ancho) <= TOLERANCIA && Math.abs(p.alto - alto) <= TOLERANCIA,
  ) ?? null;

/** Casilla de la tabla entre dos líneas de columna y dos de fila (índices de la rejilla). */
export interface Zona {
  readonly col: readonly [number, number];
  readonly fila: readonly [number, number];
  /** Píxeles a saltar por la izquierda (p. ej. para no pisar el rótulo "TOTAL:"). */
  readonly sangria?: number;
}

const linea = (lineas: readonly number[], indice: number): number => en(lineas, indice, 0);

export const celdaTabla = ({ tabla }: Plantilla, zona: Zona): Rect => {
  const escalaX = tabla.ancho / IMAGEN_TABLA.ancho;
  const escalaY = tabla.alto / IMAGEN_TABLA.alto;
  const x0 = linea(COLUMNAS_PX, zona.col[0]) + (zona.sangria ?? 0);
  const y0 = linea(FILAS_PX, zona.fila[0]);
  return {
    x: tabla.x + x0 * escalaX,
    y: tabla.y + y0 * escalaY,
    ancho: (linea(COLUMNAS_PX, zona.col[1]) - x0) * escalaX,
    alto: (linea(FILAS_PX, zona.fila[1]) - y0) * escalaY,
  };
};
