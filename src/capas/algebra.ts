import { en } from '../dominio/listas.js';
import type { Punto } from '../dominio/tipos.js';

/** Transformación proyectiva de 3×3 (la afín es el caso con la última fila 0 0 1). */
export type Matriz = readonly [number, number, number, number, number, number, number, number, number];

const CASI_CERO = 1e-12;

type Filas = number[][];

const celda = (m: Filas, i: number, j: number): number => en(en(m, i, []), j, 0);

const intercambiar = (m: Filas, a: number, b: number): void => {
  const fila = en(m, a, []);
  m[a] = en(m, b, []);
  m[b] = fila;
};

/** Pone en `col` la fila con el mayor valor en esa columna; false si toda la columna es cero. */
const pivotar = (m: Filas, col: number): boolean => {
  const fila = m.reduce((mejor, _, i) => (i > col && Math.abs(celda(m, i, col)) > Math.abs(celda(m, mejor, col)) ? i : mejor), col);
  intercambiar(m, col, fila);
  return Math.abs(celda(m, col, col)) > CASI_CERO;
};

const eliminar = (m: Filas, col: number): void => {
  const base = en(m, col, []);
  m.forEach((f, i) => {
    const factor = i === col ? 0 : celda(m, i, col) / celda(m, col, col);
    f.forEach((v, j) => {
      f[j] = v - factor * en(base, j, 0);
    });
  });
};

/** Resuelve A·x = b por Gauss-Jordan con pivote parcial; null si no hay solución única. */
export const resolver = (a: readonly (readonly number[])[], b: readonly number[]): number[] | null => {
  const m = a.map((fila, i) => [...fila, en(b, i, 0)]);
  const n = m.length;
  const resoluble = m.every((_, col) => {
    const ok = pivotar(m, col);
    if (ok) eliminar(m, col);
    return ok;
  });
  return resoluble ? m.map((_, i) => celda(m, i, n) / celda(m, i, i)) : null;
};

export const aplicar = (t: Matriz, p: Punto): Punto => {
  const w = t[6] * p.x + t[7] * p.y + t[8];
  return { x: (t[0] * p.x + t[1] * p.y + t[2]) / w, y: (t[3] * p.x + t[4] * p.y + t[5]) / w };
};

/** Una ecuación lineal: coeficientes y término independiente. */
type Ecuacion = readonly [readonly number[], number];

const filas = (o: readonly Punto[], d: readonly Punto[], ec: (p: Punto, q: Punto) => readonly Ecuacion[]): Ecuacion[] =>
  o.flatMap((p, i) => ec(p, en(d, i, p)));

/** Mínimos cuadrados: (Aᵀ·A)·x = Aᵀ·b. */
const ajustar = (ecuaciones: readonly Ecuacion[]): number[] | null => {
  const n = en(ecuaciones, 0, [[], 0] as const)[0].length;
  const ata = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => ecuaciones.reduce((s, [f]) => s + en(f, i, 0) * en(f, j, 0), 0)),
  );
  const atb = Array.from({ length: n }, (_, i) => ecuaciones.reduce((s, [f, v]) => s + en(f, i, 0) * v, 0));
  return resolver(ata, atb);
};

const matriz = (v: readonly number[] | null, resto: readonly number[]): Matriz | null =>
  v === null ? null : ([...v, ...resto] as unknown as Matriz);

/** Transformación afín (giro, escala, estirado y desplazamiento) que mejor lleva `o` a `d`. */
export const afin = (o: readonly Punto[], d: readonly Punto[]): Matriz | null => {
  const ec = (p: Punto, q: Punto): readonly Ecuacion[] => [
    [[p.x, p.y, 1, 0, 0, 0], q.x],
    [[0, 0, 0, p.x, p.y, 1], q.y],
  ];
  return matriz(ajustar(filas(o, d, ec)), [0, 0, 1]);
};

/** Homografía (perspectiva de una foto de un papel) que mejor lleva `o` a `d`; hacen falta 4 puntos o más. */
export const homografia = (o: readonly Punto[], d: readonly Punto[]): Matriz | null => {
  const ec = (p: Punto, q: Punto): readonly Ecuacion[] => [
    [[p.x, p.y, 1, 0, 0, 0, -q.x * p.x, -q.x * p.y], q.x],
    [[0, 0, 0, p.x, p.y, 1, -q.y * p.x, -q.y * p.y], q.y],
  ];
  return matriz(ajustar(filas(o, d, ec)), [1]);
};
