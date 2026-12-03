import { en } from '../dominio/listas.js';
import type { Punto } from '../dominio/tipos.js';
import { afin, aplicar, homografia, type Matriz } from './algebra.js';

/** Cómo pasar de coordenadas de la capa (metros) a puntos del plano. */
export interface Encaje {
  readonly transformar: (p: Punto) => Punto;
  /** Cajas de la capa que han caído encima de un icono del plano. */
  readonly parejas: number;
}

/** Tríos de cajas de la capa que se prueban (los más abiertos: dan el encaje más estable). */
const TRIOS = 8;
/** Lo más que se permite estirar el plano en un sentido respecto al otro. */
const ESTIRADO_MAX = 1.6;
const PAREJAS_MIN = 4;
/** Al final se busca el icono de cada caja más lejos que al encajar (la foto puede estar curvada). */
const RADIO_FINAL = 2.4;
/** Parejas necesarias para fiarse de la perspectiva. */
const PAREJAS_PERSPECTIVA = 8;

/** Valores singulares de [[a, b], [c, d]], de mayor a menor. */
export const valoresSingulares = (a: number, b: number, c: number, d: number): [number, number] => {
  const q = Math.hypot((a + d) / 2, (c - b) / 2);
  const r = Math.hypot((a - d) / 2, (c + b) / 2);
  return [q + r, Math.abs(q - r)];
};

/** Un plano no sale nunca en espejo (con el eje y hacia abajo, el determinante es negativo) ni muy estirado. */
const razonable = (t: Matriz): boolean => {
  const [s1, s2] = valoresSingulares(t[0], t[1], t[3], t[4]);
  return t[0] * t[4] - t[1] * t[3] < 0 && s1 < ESTIRADO_MAX * s2;
};

const area = (a: Punto, b: Punto, c: Punto): number => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;

const combinaciones3 = (n: number): (readonly [number, number, number])[] =>
  Array.from({ length: n }, (_, i) => i).flatMap((i) =>
    Array.from({ length: n }, (_, j) => j).flatMap((j) =>
      Array.from({ length: n }, (_, k) => k).flatMap((k) => (i < j && j < k ? [[i, j, k] as const] : [])),
    ),
  );

const permutaciones3 = (n: number): (readonly [number, number, number])[] =>
  combinaciones3(n).flatMap(([a, b, c]) => [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]] as const);

const tomar = (lista: readonly Punto[], ind: readonly number[]): Punto[] => ind.map((i) => en(lista, i, { x: 0, y: 0 }));

interface Pareja {
  readonly geo: Punto;
  readonly icono: Punto;
}

const distancia = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Empareja cada caja con un icono, empezando por las parejas más cercanas y sin repetir ninguno. */
const parejas = (tf: (p: Punto) => Punto, geo: readonly Punto[], iconos: readonly Punto[], radio: number): Pareja[] => {
  const posibles = geo
    .flatMap((g) => {
      const q = tf(g);
      return iconos.map((icono) => ({ geo: g, icono, d: distancia(icono, q) }));
    })
    .filter((p) => p.d < radio)
    .sort((a, b) => a.d - b.d);
  const usados = new Set<Punto>();
  return posibles.filter((p) => {
    const libre = !usados.has(p.geo) && !usados.has(p.icono);
    if (libre) [p.geo, p.icono].forEach((u) => usados.add(u));
    return libre;
  });
};

/** El papel fotografiado se curva: cada punto se corrige con lo que se desvían las cajas cercanas. */
const corregir = (tf: (p: Punto) => Punto, ps: readonly Pareja[]) => (p: Punto): Punto => {
  const q = tf(p);
  const pesos = ps.map((par) => {
    const base = tf(par.geo);
    return { w: 1 / (distancia(base, q) ** 2 + 1e-9), dx: par.icono.x - base.x, dy: par.icono.y - base.y };
  });
  const total = pesos.reduce((s, x) => s + x.w, 0);
  return {
    x: q.x + pesos.reduce((s, x) => s + x.w * x.dx, 0) / total,
    y: q.y + pesos.reduce((s, x) => s + x.w * x.dy, 0) / total,
  };
};

interface Candidato {
  readonly t: Matriz;
  readonly n: number;
}

const mejorAfin = (geo: readonly Punto[], iconos: readonly Punto[], tol: number): Candidato => {
  const trios = combinaciones3(geo.length)
    .sort((a, b) => area(...(tomar(geo, b) as [Punto, Punto, Punto])) - area(...(tomar(geo, a) as [Punto, Punto, Punto])))
    .slice(0, TRIOS);
  const inicial: Candidato = { t: [1, 0, 0, 0, 1, 0, 0, 0, 1], n: 0 };
  return trios.reduce(
    (mejor, trio) =>
      permutaciones3(iconos.length).reduce((m, u) => {
        const t = afin(tomar(geo, trio), tomar(iconos, u));
        if (t === null || !razonable(t)) return m;
        const n = parejas((p) => aplicar(t, p), geo, iconos, tol).length;
        return n > m.n ? { t, n } : m;
      }, mejor),
    inicial,
  );
};

/**
 * Afina con todas las parejas encontradas. Con bastantes, con perspectiva (la foto de un papel no es plana del todo);
 * con pocas, solo afín: la perspectiva tiene 8 incógnitas y con pocas cajas (casi en línea) se la inventa.
 */
const afinar = (c: Candidato, geo: readonly Punto[], iconos: readonly Punto[], tol: number): Matriz => {
  const ps = parejas((p) => aplicar(c.t, p), geo, iconos, tol);
  const ajuste = ps.length >= PAREJAS_PERSPECTIVA ? homografia : afin;
  const t = ajuste(
    ps.map((p) => p.geo),
    ps.map((p) => p.icono),
  );
  return t !== null && razonable(t) ? t : c.t;
};

/** Coloca las cajas de la capa sobre los iconos de CTO detectados en el plano; null si no encaja con confianza. */
export const encajar = (geo: readonly Punto[], iconos: readonly Punto[], tol: number): Encaje | null => {
  if (geo.length < 3 || iconos.length < PAREJAS_MIN) return null;
  const centro = { x: geo.reduce((s, p) => s + p.x, 0) / geo.length, y: geo.reduce((s, p) => s + p.y, 0) / geo.length };
  const escala = Math.max(...geo.map((p) => Math.hypot(p.x - centro.x, p.y - centro.y)));
  const normal = (p: Punto): Punto => ({ x: (p.x - centro.x) / escala, y: (p.y - centro.y) / escala });
  const geoN = geo.map(normal);
  const mejor = mejorAfin(geoN, iconos, tol);
  if (mejor.n < PAREJAS_MIN) return null;
  const t = afinar(mejor, geoN, iconos, tol);
  const global = (p: Punto): Punto => aplicar(t, normal(p));
  const finales = parejas(global, geo, iconos, RADIO_FINAL * tol);
  return { transformar: corregir(global, finales), parejas: finales.length };
};
