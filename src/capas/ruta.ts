import { en, pares } from '../dominio/listas.js';
import type { Punto } from '../dominio/tipos.js';

/** Distancia (en metros) a la que una caja se engancha a un extremo de ruta de la capa. */
const ENGANCHE = 15;
/** Si el camino por la red es mucho más largo que la recta, el cable del tramo no va por ahí. */
const RODEO_MAX = 2.5;
const HOLGURA = 20;

const distancia = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);
const largo = (puntos: readonly Punto[]): number => pares(puntos).reduce((s, [a, b]) => s + distancia(a, b), 0);
/** Los extremos de las rutas coinciden exactos en la capa: basta con redondear a medio metro. */
const nodo = (p: Punto): string => `${String(Math.round(p.x * 2))}:${String(Math.round(p.y * 2))}`;

interface Arista {
  readonly hasta: string;
  readonly puntos: readonly Punto[];
  readonly largo: number;
}

/** Valor guardado o el de por defecto (un solo sitio para todas las búsquedas en mapas). */
const valor = <T>(m: ReadonlyMap<string, T>, clave: string, defecto: T): T => m.get(clave) ?? defecto;

const red = (rutas: readonly (readonly Punto[])[]): Map<string, Arista[]> => {
  const aristas = new Map<string, Arista[]>();
  const unir = (desde: string, arista: Arista): void => {
    aristas.set(desde, [...valor(aristas, desde, []), arista]);
  };
  /** Cada tramo recto es una arista: así se cruza de una ruta a otra en cualquier vértice común. */
  for (const [p, q] of rutas.flatMap((r) => pares(r))) {
    const [a, b] = [nodo(p), nodo(q)];
    unir(a, { hasta: b, puntos: [p, q], largo: distancia(p, q) });
    unir(b, { hasta: a, puntos: [q, p], largo: distancia(p, q) });
  }
  return aristas;
};

/** El extremo de ruta más cercano a la caja, si está a menos de ENGANCHE metros. */
const enganche = (aristas: Map<string, Arista[]>, p: Punto): string | null => {
  const extremos = [...aristas.values()].flat().map((a) => en(a.puntos, a.puntos.length - 1, p));
  const cerca = extremos.filter((e) => distancia(e, p) < ENGANCHE).sort((x, y) => distancia(x, p) - distancia(y, p));
  return cerca.length === 0 ? null : nodo(en(cerca, 0, p));
};

interface Paso {
  readonly coste: number;
  readonly puntos: readonly Punto[];
}

const SIN_PASO: Paso = { coste: Infinity, puntos: [] };

/** Camino más corto (Dijkstra) entre dos nodos de la red, con todos sus puntos en orden. */
const camino = (aristas: Map<string, Arista[]>, desde: string, hasta: string): readonly Punto[] | null => {
  const mejor = new Map<string, Paso>([[desde, { coste: 0, puntos: [] }]]);
  const abiertos = new Set([desde]);
  const coste = (n: string): number => valor(mejor, n, SIN_PASO).coste;
  /** Si llegar a un vecino por `actual` es más corto, se apunta ese camino. */
  const relajar = (paso: Paso, a: Arista): void => {
    const nuevo = paso.coste + a.largo;
    if (nuevo >= coste(a.hasta)) return;
    mejor.set(a.hasta, { coste: nuevo, puntos: [...paso.puntos, ...a.puntos.slice(paso.puntos.length === 0 ? 0 : 1)] });
    abiertos.add(a.hasta);
  };
  while (abiertos.size > 0) {
    const actual = [...abiertos].reduce((a, b) => (coste(a) <= coste(b) ? a : b));
    abiertos.delete(actual);
    const paso = valor(mejor, actual, SIN_PASO);
    if (actual === hasta) return paso.puntos;
    valor(aristas, actual, []).forEach((a) => {
      relajar(paso, a);
    });
  }
  return null;
};

const sinRodeo = (ruta: Punto[]): Punto[] | null => {
  const recta = distancia(en(ruta, 0, { x: 0, y: 0 }), en(ruta, ruta.length - 1, { x: 0, y: 0 }));
  return largo(ruta) <= RODEO_MAX * recta + HOLGURA ? ruta : null;
};

/**
 * Solo las rutas que pasan cerca de las dos cajas: un camino que no da un rodeo excesivo no se
 * aleja de ellas más de la mitad de su largo máximo (con toda una provincia, la red es enorme).
 */
const cercanas = (rutas: readonly (readonly Punto[])[], a: Punto, b: Punto): (readonly Punto[])[] => {
  const margen = (RODEO_MAX * distancia(a, b) + HOLGURA) / 2 + ENGANCHE;
  const [x0, x1] = [Math.min(a.x, b.x) - margen, Math.max(a.x, b.x) + margen];
  const [y0, y1] = [Math.min(a.y, b.y) - margen, Math.max(a.y, b.y) + margen];
  const fuera = (r: readonly Punto[]): boolean =>
    r.every((p) => p.x < x0) || r.every((p) => p.x > x1) || r.every((p) => p.y < y0) || r.every((p) => p.y > y1);
  return rutas.filter((r) => !fuera(r));
};

/** Recorrido del cable de la caja `a` a la `b` siguiendo las rutas de la capa; null si no se encuentra. */
export const rutaEntre = (rutas: readonly (readonly Punto[])[], a: Punto, b: Punto): Punto[] | null => {
  const aristas = red(cercanas(rutas, a, b));
  const [na, nb] = [enganche(aristas, a), enganche(aristas, b)];
  if (na === null || nb === null) return null;
  const medio = camino(aristas, na, nb);
  return medio === null ? null : sinRodeo([a, ...medio, b]);
};

export interface Mitad {
  readonly p: Punto;
  /** Dirección de la línea en ese punto (vector unitario). */
  readonly dir: Punto;
}

/** Punto a mitad del recorrido, para apuntar ahí la flecha de la etiqueta. */
export const mitad = (puntos: readonly Punto[]): Mitad => {
  let falta = largo(puntos) / 2;
  for (const [a, b] of pares(puntos)) {
    const d = distancia(a, b);
    if (falta <= d && d > 0) {
      const dir = { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
      return { p: { x: a.x + dir.x * falta, y: a.y + dir.y * falta }, dir };
    }
    falta -= d;
  }
  return { p: en(puntos, 0, { x: 0, y: 0 }), dir: { x: 1, y: 0 } };
};
