/** Elemento i de la lista, o el valor por defecto si no existe. */
export const en = <T>(lista: readonly T[], i: number, defecto: T): T => lista[i] ?? defecto;

/** Parejas de elementos seguidos: [a, b, c] → [[a, b], [b, c]]. */
export const pares = <T>(lista: readonly T[]): (readonly [T, T])[] =>
  lista.flatMap((a, i) => {
    const b = lista[i + 1];
    return b === undefined ? [] : [[a, b] as const];
  });
