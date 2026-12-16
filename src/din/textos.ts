/** Textos libres que la brigada escribe encima de la plantilla DIN, como en un editor de PDF. */
import type { Punto, Rect } from '../dominio/tipos.js';
import type { Color, Medidor, Primitiva } from '../pdf/primitivas.js';

export interface TextoDin {
  readonly id: string;
  /** Puede tener varias líneas. */
  readonly texto: string;
  /** Esquina de arriba a la izquierda, en puntos de la hoja. */
  readonly pos: Punto;
  /** Tamaño de letra en puntos. */
  readonly tam: number;
  /** Color como "#rrggbb". */
  readonly color: string;
  readonly negrita: boolean;
}

export const TAM_MIN = 4;
export const TAM_MAX = 72;
const INTERLINEA = 1.2;
const BASE = 0.85;
const HOLGURA = 3;

export const textoNuevo = (id: string, pos: Punto): TextoDin => ({ id, texto: 'Texto', pos, tam: 12, color: '#000000', negrita: false });

const canal = (hex: string, i: number): number => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;

export const colorDeHex = (hex: string): Color =>
  /^#[0-9a-f]{6}$/i.test(hex) ? [canal(hex, 0), canal(hex, 1), canal(hex, 2)] : [0, 0, 0];

const lineas = (t: TextoDin): string[] => t.texto.split('\n');

/** Lo que ocupa el texto (como mínimo un cuadrado de su tamaño, para poder tocarlo aunque esté vacío). */
export const cajaDeTexto = (t: TextoDin, medidor: Medidor): Rect => ({
  x: t.pos.x,
  y: t.pos.y,
  ancho: Math.max(t.tam, ...lineas(t).map((l) => medidor(l, t.tam, t.negrita))),
  alto: lineas(t).length * t.tam * INTERLINEA,
});

const aPrimitivas = (t: TextoDin): Primitiva[] =>
  lineas(t).map((linea, i) => ({
    tipo: 'texto',
    x: t.pos.x,
    y: t.pos.y + t.tam * (BASE + i * INTERLINEA),
    texto: linea,
    tam: t.tam,
    color: colorDeHex(t.color),
    negrita: t.negrita,
  }));

export const textosAPrimitivas = (textos: readonly TextoDin[]): Primitiva[] => textos.flatMap(aPrimitivas);

const dentro = (p: Punto, c: Rect): boolean =>
  p.x >= c.x - HOLGURA && p.x <= c.x + c.ancho + HOLGURA && p.y >= c.y - HOLGURA && p.y <= c.y + c.alto + HOLGURA;

/** El texto que hay en el punto tocado: el de más arriba si se pisan. */
export const textoEn = (p: Punto, textos: readonly TextoDin[], medidor: Medidor): TextoDin | null =>
  textos.findLast((t) => dentro(p, cajaDeTexto(t, medidor))) ?? null;

export const conTam = (t: TextoDin, tam: number): TextoDin => ({ ...t, tam: Math.min(TAM_MAX, Math.max(TAM_MIN, tam)) });
