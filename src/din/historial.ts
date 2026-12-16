/** Deshacer y rehacer: lo que había antes de cada cambio, y lo deshecho que se puede volver a poner. */
export interface Historial<T> {
  readonly atras: readonly T[];
  readonly adelante: readonly T[];
}

/** Cambios que se recuerdan como mucho. */
export const LIMITE = 50;

export const HISTORIAL_VACIO: Historial<never> = { atras: [], adelante: [] };

interface Paso<T> {
  readonly historial: Historial<T>;
  readonly valor: T;
}

/** Apunta lo que había antes de un cambio nuevo (y ya no se puede rehacer lo deshecho). */
export const apuntar = <T>(h: Historial<T>, antes: T): Historial<T> => ({ atras: [...h.atras, antes].slice(-LIMITE), adelante: [] });

/** Vuelve a lo de antes; null si no hay nada que deshacer. */
export const deshacer = <T>(h: Historial<T>, actual: T): Paso<T> | null => {
  const valor = h.atras.at(-1);
  return valor === undefined ? null : { valor, historial: { atras: h.atras.slice(0, -1), adelante: [actual, ...h.adelante] } };
};

/** Vuelve a poner lo deshecho; null si no hay nada. */
export const rehacer = <T>(h: Historial<T>, actual: T): Paso<T> | null => {
  const [valor, ...resto] = h.adelante;
  return valor === undefined ? null : { valor, historial: { atras: [...h.atras, actual], adelante: resto } };
};
