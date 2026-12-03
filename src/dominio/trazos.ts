import { en } from './listas.js';
import type { Punto } from './tipos.js';

/** Ángulo (en grados) por debajo del cual un tramo se da por horizontal o vertical. */
const CASI_RECTO = 8;

export const distanciaSegmento = (p: Punto, a: Punto, b: Punto): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const largo2 = dx * dx + dy * dy;
  const t = largo2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / largo2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

interface Lejano {
  readonly indice: number;
  readonly distancia: number;
}

const masLejano = (puntos: readonly Punto[], a: Punto, b: Punto): Lejano =>
  puntos.reduce<Lejano>(
    (mejor, p, i) => {
      const d = distanciaSegmento(p, a, b);
      return d > mejor.distancia ? { indice: i, distancia: d } : mejor;
    },
    { indice: 0, distancia: 0 },
  );

/** Quita los puntos que se apartan menos de la tolerancia de la recta (Ramer-Douglas-Peucker). */
export const simplificar = (puntos: readonly Punto[], tolerancia: number): Punto[] => {
  if (puntos.length < 3) return [...puntos];
  const a = en(puntos, 0, { x: 0, y: 0 });
  const b = en(puntos, puntos.length - 1, a);
  const { indice, distancia } = masLejano(puntos, a, b);
  if (distancia <= tolerancia) return [a, b];
  return [...simplificar(puntos.slice(0, indice + 1), tolerancia).slice(0, -1), ...simplificar(puntos.slice(indice), tolerancia)];
};

const grados = (a: Punto, b: Punto): number => (Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI;

const enderezarTramo = (a: Punto, b: Punto): Punto => {
  const angulo = grados(a, b);
  if (angulo < CASI_RECTO) return { x: b.x, y: a.y };
  return angulo > 90 - CASI_RECTO ? { x: a.x, y: b.y } : b;
};

const mismoPunto = (a: Punto, b: Punto): boolean => a.x === b.x && a.y === b.y;

/** Pone horizontales o verticales los tramos que casi lo son (cada uno parte del anterior ya enderezado). */
export const rectas = (puntos: readonly Punto[]): Punto[] =>
  puntos.reduce<Punto[]>((hechos, p) => {
    const ultimo = hechos.at(-1);
    if (ultimo === undefined) return [p];
    const recto = enderezarTramo(ultimo, p);
    return mismoPunto(recto, ultimo) ? hechos : [...hechos, recto];
  }, []);

/** Del trazo hecho a dedo a unas pocas líneas rectas; un toque sin arrastrar no da trazo. */
const redondear = (v: number): number => Math.round(v * 100) / 100;

export const enderezar = (puntos: readonly Punto[], tolerancia: number): Punto[] => {
  const resultado = rectas(simplificar(puntos, tolerancia).map((q) => ({ x: redondear(q.x), y: redondear(q.y) })));
  return resultado.length < 2 ? [] : resultado;
};
