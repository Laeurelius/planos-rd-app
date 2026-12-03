/**
 * Zoom del plano con dos dedos. La app no deja ampliar la pantalla entera: solo el plano,
 * y el punto que queda entre los dedos se mantiene debajo de ellos.
 */

export interface Dedo {
  readonly x: number;
  readonly y: number;
}

/** El marco del plano en pantalla y cuánto está desplazado. */
export interface Marco {
  readonly left: number;
  readonly top: number;
  readonly scrollLeft: number;
  readonly scrollTop: number;
}

export interface InicioPellizco {
  readonly zoom: number;
  readonly distancia: number;
  /** El punto del plano entre los dedos, medido con el plano sin ampliar. */
  readonly foco: Dedo;
}

export interface Ampliacion {
  readonly zoom: number;
  readonly scrollLeft: number;
  readonly scrollTop: number;
}

const distancia = (a: Dedo, b: Dedo): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Punto medio entre los dedos, dentro del marco. */
const medio = (a: Dedo, b: Dedo, m: Marco): Dedo => ({ x: (a.x + b.x) / 2 - m.left, y: (a.y + b.y) / 2 - m.top });

export const empezarPellizco = (a: Dedo, b: Dedo, zoom: number, m: Marco): InicioPellizco => {
  const c = medio(a, b, m);
  return { zoom, distancia: distancia(a, b), foco: { x: (m.scrollLeft + c.x) / zoom, y: (m.scrollTop + c.y) / zoom } };
};

export const seguirPellizco = (inicio: InicioPellizco, a: Dedo, b: Dedo, m: Marco, maximo: number): Ampliacion => {
  const escala = inicio.distancia === 0 ? 1 : distancia(a, b) / inicio.distancia;
  const zoom = Math.min(maximo, Math.max(1, inicio.zoom * escala));
  const c = medio(a, b, m);
  return {
    zoom,
    scrollLeft: Math.max(0, inicio.foco.x * zoom - c.x),
    scrollTop: Math.max(0, inicio.foco.y * zoom - c.y),
  };
};
