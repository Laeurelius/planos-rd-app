import {
  concatTransformationMatrix,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  StandardFonts,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';
import { trazos, type Color, type Medidor, type Primitiva } from './primitivas.js';

export interface Fuentes {
  readonly normal: PDFFont;
  readonly negrita: PDFFont;
}

export const cargarFuentes = async (doc: PDFDocument): Promise<Fuentes> => ({
  normal: await doc.embedFont(StandardFonts.Helvetica),
  negrita: await doc.embedFont(StandardFonts.HelveticaBold),
});

/** Letras de Windows-1252 que no están en Latin-1 (las fuentes estándar del PDF las saben escribir). */
const EXTRA_1252 = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

/** ASCII imprimible y la mitad alta de Latin-1. */
const RANGOS_LATIN1 = [
  [0x20, 0x7e],
  [0xa0, 0xff],
] as const;

const escribible = (letra: string): boolean => {
  const codigo = letra.charCodeAt(0);
  return EXTRA_1252.has(letra) || RANGOS_LATIN1.some(([desde, hasta]) => codigo >= desde && codigo <= hasta);
};

/** Cambia por "?" lo que las fuentes estándar del PDF no pueden escribir (flechas, emojis...). */
export const limpiarTexto = (texto: string): string =>
  Array.from(texto, (letra) => (escribible(letra) ? letra : '?')).join('');

const fuente = (fuentes: Fuentes, negrita: boolean): PDFFont => (negrita ? fuentes.negrita : fuentes.normal);

export const medidorDe =
  (fuentes: Fuentes): Medidor =>
  (texto, tam, negrita) =>
    fuente(fuentes, negrita).widthOfTextAtSize(limpiarTexto(texto), tam);

/** Medidor sin PDF a mano (para la pantalla): usa las mismas fuentes que el PDF. */
export const crearMedidor = async (): Promise<Medidor> => medidorDe(await cargarFuentes(await PDFDocument.create()));

const color = ([r, g, b]: Color): ReturnType<typeof rgb> => rgb(r, g, b);

type Pintor<T extends Primitiva['tipo']> = (p: Extract<Primitiva, { tipo: T }>, pagina: PDFPage, fuentes: Fuentes, alto: number) => void;

const pintarTexto: Pintor<'texto'> = (p, pagina, fuentes, alto) => {
  pagina.drawText(limpiarTexto(p.texto), {
    x: p.x,
    y: alto - p.y,
    size: p.tam,
    font: fuente(fuentes, p.negrita),
    color: color(p.color),
  });
};

const pintarLinea: Pintor<'linea'> = (p, pagina, _fuentes, alto) => {
  pagina.drawLine({
    start: { x: p.x1, y: alto - p.y1 },
    end: { x: p.x2, y: alto - p.y2 },
    thickness: p.grosor,
    color: color(p.color),
    ...(p.discontinua ? { dashArray: trazos(p.grosor) } : {}),
  });
};

const pintarRect: Pintor<'rect'> = (p, pagina, _fuentes, alto) => {
  pagina.drawRectangle({
    x: p.x,
    y: alto - p.y - p.alto,
    width: p.ancho,
    height: p.alto,
    borderWidth: p.borde === null ? 0 : p.grosor,
    ...(p.relleno === null ? {} : { color: color(p.relleno) }),
    ...(p.borde === null ? {} : { borderColor: color(p.borde) }),
  });
};

const pintarCirculo: Pintor<'circulo'> = (p, pagina, _fuentes, alto) => {
  pagina.drawCircle({
    x: p.x,
    y: alto - p.y,
    size: p.radio,
    borderWidth: p.borde === null ? 0 : p.grosor,
    ...(p.relleno === null ? {} : { color: color(p.relleno) }),
    ...(p.borde === null ? {} : { borderColor: color(p.borde) }),
  });
};

const PINTORES: { readonly [T in Primitiva['tipo']]: Pintor<T> } = {
  texto: pintarTexto,
  linea: pintarLinea,
  rect: pintarRect,
  circulo: pintarCirculo,
};

const pintar = (pagina: PDFPage, prims: readonly Primitiva[], fuentes: Fuentes, alto: number): void => {
  prims.forEach((p) => {
    (PINTORES[p.tipo] as Pintor<typeof p.tipo>)(p, pagina, fuentes, alto);
  });
};

/** Dibuja las primitivas en la página (pasa del origen arriba-izquierda al de los PDF, abajo-izquierda). */
export const dibujarPrimitivas = (pagina: PDFPage, prims: readonly Primitiva[], fuentes: Fuentes): void => {
  pintar(pagina, prims, fuentes, pagina.getHeight());
};

type Matriz = [number, number, number, number, number, number];

/** Cómo pasar de la hoja tal como se ve a la página sin girar, según el giro (ancho y alto sin girar). */
const GIROS: Readonly<Record<number, (ancho: number, alto: number) => { matriz: Matriz; altoVisto: number }>> = {
  90: (ancho) => ({ matriz: [0, 1, -1, 0, ancho, 0], altoVisto: ancho }),
  180: (ancho, alto) => ({ matriz: [-1, 0, 0, -1, ancho, alto], altoVisto: alto }),
  270: (ancho, alto) => ({ matriz: [0, -1, 1, 0, 0, alto], altoVisto: ancho }),
};

/**
 * Dibuja en la hoja tal como se ve. Las plantillas DIN de DIGI son páginas verticales giradas 270°:
 * lo dibujado se gira con ellas para que salga derecho y en su sitio.
 */
export const dibujarEnVista = (pagina: PDFPage, prims: readonly Primitiva[], fuentes: Fuentes): void => {
  const giro = GIROS[((pagina.getRotation().angle % 360) + 360) % 360];
  if (giro === undefined) {
    dibujarPrimitivas(pagina, prims, fuentes);
    return;
  }
  const { matriz, altoVisto } = giro(pagina.getWidth(), pagina.getHeight());
  pagina.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matriz));
  pintar(pagina, prims, fuentes, altoVisto);
  pagina.pushOperators(popGraphicsState());
};
