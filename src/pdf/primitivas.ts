import type { Punto, Rect } from '../dominio/tipos.js';

export type Color = readonly [number, number, number];

export const NEGRO: Color = [0, 0, 0];
export const BLANCO: Color = [1, 1, 1];
export const ROJO: Color = [0.9, 0, 0];
export const NARANJA: Color = [1, 0.5, 0];
export const AMARILLO: Color = [1, 0.8, 0.2];
export const AZUL_DIGI: Color = [0.0, 0.45, 0.75];
export const GRIS: Color = [0.45, 0.45, 0.45];
/** Recorrido nuevo de la brigada: azul fuerte, bien distinto del azul del plano. */
export const AZUL_RECORRIDO: Color = [0, 0.3, 1];
export const AZUL_OSCURO: Color = [0, 0.15, 0.5];
export const NARANJA_OSCURO: Color = [0.6, 0.3, 0];
export const ROSA: Color = [1, 0.45, 0.75];
export const ROSA_OSCURO: Color = [0.6, 0.1, 0.4];
export const VERDE: Color = [0.15, 0.7, 0.25];
export const VERDE_OSCURO: Color = [0, 0.4, 0.1];

/**
 * Lo que se dibuja en un PDF. Coordenadas en puntos con el origen arriba a la izquierda
 * (como se ve en pantalla); la y de un texto es su línea base.
 */
export type Primitiva =
  | {
      readonly tipo: 'texto';
      readonly x: number;
      readonly y: number;
      readonly texto: string;
      readonly tam: number;
      readonly color: Color;
      readonly negrita: boolean;
    }
  | {
      readonly tipo: 'linea';
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
      readonly grosor: number;
      readonly color: Color;
      readonly discontinua: boolean;
    }
  | {
      readonly tipo: 'rect';
      readonly x: number;
      readonly y: number;
      readonly ancho: number;
      readonly alto: number;
      readonly relleno: Color | null;
      readonly borde: Color | null;
      readonly grosor: number;
    }
  | {
      /** Círculo con centro en (x, y). */
      readonly tipo: 'circulo';
      readonly x: number;
      readonly y: number;
      readonly radio: number;
      readonly relleno: Color | null;
      readonly borde: Color | null;
      readonly grosor: number;
    };

/** Largo del trazo y del hueco de una línea discontinua: más largos cuanto más gruesa. */
export const trazos = (grosor: number): [number, number] => [
  Math.max(3, Math.round(grosor * 24) / 10),
  Math.max(2, Math.round(grosor * 16) / 10),
];

/** Ancho de un texto con un tamaño de letra dado (lo da la fuente del PDF). */
export type Medidor = (texto: string, tam: number, negrita: boolean) => number;

export interface OpcionesTexto {
  readonly tamMax: number;
  readonly medidor: Medidor;
  readonly color?: Color;
  readonly negrita?: boolean;
  readonly multilinea?: boolean;
}

const TAM_MIN = 3;
const INTERLINEA = 1.15;
const MARGEN = 1;

const partirParrafo = (parrafo: string, cabe: (linea: string) => boolean): string[] =>
  parrafo.split(' ').reduce<string[]>((lineas, palabra) => {
    const ultima = lineas.at(-1);
    const prueba = ultima === undefined ? palabra : `${ultima} ${palabra}`;
    return ultima !== undefined && !cabe(prueba) ? [...lineas, palabra] : [...lineas.slice(0, -1), prueba];
  }, []);

const repartir = (texto: string, multilinea: boolean, cabe: (linea: string) => boolean): string[] =>
  multilinea ? texto.split('\n').flatMap((p) => partirParrafo(p, cabe)) : [texto];

interface Ajuste {
  readonly tam: number;
  readonly lineas: string[];
}

type OpcionesCompletas = Required<OpcionesTexto>;

const completar = (op: OpcionesTexto): OpcionesCompletas => ({
  color: NEGRO,
  negrita: false,
  multilinea: false,
  ...op,
});

const ajustar = (caja: Rect, texto: string, op: OpcionesCompletas): Ajuste => {
  for (let tam = op.tamMax; tam > TAM_MIN; tam -= 0.25) {
    const cabe = (linea: string): boolean => op.medidor(linea, tam, op.negrita) <= caja.ancho - 2 * MARGEN;
    const lineas = repartir(texto, op.multilinea, cabe);
    if (lineas.every(cabe) && lineas.length * tam * INTERLINEA <= caja.alto) {
      return { tam, lineas };
    }
  }
  return { tam: TAM_MIN, lineas: repartir(texto, op.multilinea, () => true) };
};

/** Coloca un texto dentro de una caja: una línea centrada en vertical, o varias desde arriba. */
export const textoEnCaja = (caja: Rect, texto: string, opciones: OpcionesTexto): Primitiva[] => {
  const op = completar(opciones);
  const { tam, lineas } = ajustar(caja, texto, op);
  const base = (i: number): number =>
    op.multilinea ? caja.y + MARGEN + tam * (0.85 + i * INTERLINEA) : caja.y + caja.alto / 2 + tam * 0.35;
  return lineas.map((linea, i) => ({
    tipo: 'texto',
    x: caja.x + MARGEN,
    y: base(i),
    texto: linea,
    tam,
    color: op.color,
    negrita: op.negrita,
  }));
};

export const texto = (x: number, y: number, contenido: string, tam: number, color = NEGRO, negrita = false): Primitiva => ({
  tipo: 'texto',
  x,
  y,
  texto: contenido,
  tam,
  color,
  negrita,
});

/** Texto centrado en x (hace falta medirlo). */
export const textoCentrado = (
  centro: number,
  y: number,
  contenido: string,
  tam: number,
  medidor: Medidor,
  negrita = false,
): Primitiva => texto(centro - medidor(contenido, tam, negrita) / 2, y, contenido, tam, NEGRO, negrita);

export const linea = (desde: Punto, hasta: Punto, color: Color, grosor = 0.8, discontinua = false): Primitiva => ({
  tipo: 'linea',
  x1: desde.x,
  y1: desde.y,
  x2: hasta.x,
  y2: hasta.y,
  grosor,
  color,
  discontinua,
});

const LARGO_PUNTA = 5;
const ABERTURA = 0.45;

export const flecha = (desde: Punto, hasta: Punto, color: Color, grosor = 0.8): Primitiva[] => {
  const angulo = Math.atan2(hasta.y - desde.y, hasta.x - desde.x);
  const ala = (giro: number): Primitiva =>
    linea(
      hasta,
      { x: hasta.x - LARGO_PUNTA * Math.cos(angulo + giro), y: hasta.y - LARGO_PUNTA * Math.sin(angulo + giro) },
      color,
      grosor,
    );
  return [linea(desde, hasta, color, grosor), ala(ABERTURA), ala(-ABERTURA)];
};

export const circulo = (centro: Punto, radio: number, relleno: Color | null, borde: Color | null, grosor = 1): Primitiva => ({
  tipo: 'circulo',
  ...centro,
  radio,
  relleno,
  borde,
  grosor,
});

export const rect = (caja: Rect, relleno: Color | null, borde: Color | null, grosor = 0.8): Primitiva => ({
  tipo: 'rect',
  ...caja,
  relleno,
  borde,
  grosor,
});
