import type { Punto } from '../dominio/tipos.js';

/** Color de los iconos de CTO de los planos de replanteo (también en fotos algo desvaídas). */
export const esTurquesa = (r: number, g: number, b: number): boolean => r < 100 && g > 100 && b > 130 && g - r > 45;

const mascara = (px: Uint8ClampedArray, ancho: number, alto: number): Uint8Array =>
  Uint8Array.from({ length: ancho * alto }, (_, i) => (esTurquesa(Number(px[4 * i]), Number(px[4 * i + 1]), Number(px[4 * i + 2])) ? 1 : 0));

const vecinos = (i: number, ancho: number, total: number): number[] => {
  const x = i % ancho;
  return [x > 0 ? i - 1 : -1, x < ancho - 1 ? i + 1 : -1, i - ancho, i + ancho].filter((v) => v >= 0 && v < total);
};

/** Recorre la mancha que empieza en `inicio`, borrándola de la máscara, y devuelve sus píxeles. */
const mancha = (m: Uint8Array, inicio: number, ancho: number): number[] => {
  const pila = [inicio];
  const hechos: number[] = [];
  m[inicio] = 0;
  for (let i = pila.pop(); i !== undefined; i = pila.pop()) {
    hechos.push(i);
    for (const v of vecinos(i, ancho, m.length)) {
      if (m[v] === 1) {
        m[v] = 0;
        pila.push(v);
      }
    }
  }
  return hechos;
};

const centro = (pixeles: readonly number[], ancho: number): Punto => ({
  x: pixeles.reduce((s, i) => s + (i % ancho), 0) / pixeles.length + 0.5,
  y: pixeles.reduce((s, i) => s + Math.floor(i / ancho), 0) / pixeles.length + 0.5,
});

/** Centros (en píxeles) de las manchas turquesa de al menos `minimo` píxeles: los iconos de CTO. */
export const detectarIconos = (px: Uint8ClampedArray, ancho: number, alto: number, minimo: number): Punto[] => {
  const m = mascara(px, ancho, alto);
  const iconos: Punto[] = [];
  m.forEach((v, i) => {
    if (v !== 1) return;
    const pixeles = mancha(m, i, ancho);
    if (pixeles.length >= minimo) iconos.push(centro(pixeles, ancho));
  });
  return iconos;
};

/** Píxeles de una imagen, como los da un canvas (ImageData). */
export interface Pixeles {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

/** Iconos de CTO de la imagen de una página dibujada a `escala` píxeles por punto, en puntos de la página. */
export const iconosEnPagina = (imagen: Pixeles | undefined, escala: number, minimo: number): Punto[] =>
  imagen === undefined
    ? []
    : detectarIconos(imagen.data, imagen.width, imagen.height, minimo).map((p) => ({ x: p.x / escala, y: p.y / escala }));
