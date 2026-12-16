import { pares } from '../../dominio/listas.js';
import { cajaDeMarca, marcasAPrimitivas } from '../../asbuilt/marcas.js';
import type { Plantilla } from '../../asbuilt/plantilla.js';
import { contenidoTabla, tablaAPrimitivas } from '../../asbuilt/tabla.js';
import type { Marca, Punto, Rect } from '../../dominio/tipos.js';
import type { Proyecto } from '../../app/proyecto.js';
import { AZUL_DIGI, linea, NARANJA, rect, type Medidor, type Primitiva } from '../../pdf/primitivas.js';
import { deUnPunto, type EstadoPlano } from './herramientas.js';

const MARGEN = 3;
const MEDIA_X = 8;

/** Rectángulo (en puntos del PDF) que ocupa la imagen en pantalla, para pasar de toque a punto. */
export interface CajaPantalla {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export const aPuntoPdf = (cliente: Punto, caja: CajaPantalla, tam: { readonly ancho: number; readonly alto: number }): Punto => ({
  x: ((cliente.x - caja.left) / caja.width) * tam.ancho,
  y: ((cliente.y - caja.top) / caja.height) * tam.alto,
});

const trazoEnCurso = (puntos: readonly Punto[]): Primitiva[] => [
  ...pares(puntos).map(([desde, hasta]) => linea(desde, hasta, NARANJA, 3, true)),
  ...puntos.map((p) => rect({ x: p.x - 2, y: p.y - 2, ancho: 4, alto: 4 }, NARANJA, null)),
];

/** Las marcas de un punto (la X y la caja de fachada) se recuadran alrededor de ese punto. */
const zonaDe = (marca: Marca, p: Proyecto, medidor: Medidor): Rect | null =>
  deUnPunto(marca)
    ? { x: marca.pos.x - MEDIA_X, y: marca.pos.y - MEDIA_X, ancho: 2 * MEDIA_X, alto: 2 * MEDIA_X }
    : cajaDeMarca(marca, p.tramos, medidor);

const resaltado = (p: Proyecto, seleccion: string | null, medidor: Medidor): Primitiva[] => {
  const marca = p.marcas.find((m) => m.id === seleccion);
  const zona = marca === undefined ? null : zonaDe(marca, p, medidor);
  return zona === null
    ? []
    : [rect({ x: zona.x - MARGEN, y: zona.y - MARGEN, ancho: zona.ancho + 2 * MARGEN, alto: zona.alto + 2 * MARGEN }, null, AZUL_DIGI)];
};

/** Todo lo que se ve encima del plano: marcas, tabla rellena, tramo a medio dibujar y selección. */
export const capasPlano = (p: Proyecto, estado: EstadoPlano, medidor: Medidor, plantilla: Plantilla | null): Primitiva[] => [
  ...marcasAPrimitivas(p.marcas, p.tramos, medidor),
  ...(plantilla === null ? [] : tablaAPrimitivas(plantilla, contenidoTabla(p), medidor)),
  ...trazoEnCurso(estado.trazo),
  ...resaltado(p, estado.seleccion, medidor),
];
