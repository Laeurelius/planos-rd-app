import { pares } from '../dominio/listas.js';
import { etiquetaTramo } from '../dominio/calculos.js';
import type { Marca, Punto, Rect, TipoCajaPlano, TipoCirculoPlano, Tramo } from '../dominio/tipos.js';
import {
  AMARILLO,
  BLANCO,
  circulo,
  AZUL_OSCURO,
  AZUL_RECORRIDO,
  flecha,
  linea,
  NARANJA,
  NARANJA_OSCURO,
  NEGRO,
  rect,
  ROJO,
  ROSA,
  ROSA_OSCURO,
  texto,
  textoEnCaja,
  VERDE,
  VERDE_OSCURO,
  type Color,
  type Medidor,
  type Primitiva,
} from '../pdf/primitivas.js';

const TAM = 7;
const RELLENO = 2;
const INTERLINEA = 1.15;
const MEDIA_X = 6;
const NOTA: Color = [1, 0.75, 0.35];

interface Estilo {
  readonly relleno: Color;
  readonly tinta: Color;
}

const ESTILO_ETIQUETA: Estilo = { relleno: AMARILLO, tinta: ROJO };
const ESTILO_NOTA: Estilo = { relleno: NOTA, tinta: NEGRO };

type MarcaConCaja = Extract<Marca, { tipo: 'etiqueta' | 'nota' }>;

const lineasDe = (marca: MarcaConCaja, tramos: readonly Tramo[]): string[] | null => {
  if (marca.tipo === 'nota') {
    return marca.texto.split('\n');
  }
  const indice = tramos.findIndex((t) => t.id === marca.tramoId);
  const t = tramos[indice];
  return t === undefined ? null : etiquetaTramo(indice, t);
};

const medirCaja = (pos: Punto, lineas: readonly string[], medidor: Medidor): Rect => ({
  x: pos.x,
  y: pos.y,
  ancho: Math.max(...lineas.map((l) => medidor(l, TAM, false))) + 2 * RELLENO,
  alto: lineas.length * TAM * INTERLINEA + RELLENO,
});

/** Caja que ocupa una etiqueta o una nota (para dibujarla o para pulsar sobre ella). */
export const cajaDeMarca = (marca: Marca, tramos: readonly Tramo[], medidor: Medidor): Rect | null => {
  if (marca.tipo !== 'etiqueta' && marca.tipo !== 'nota') {
    return null;
  }
  const lineas = lineasDe(marca, tramos);
  return lineas === null ? null : medirCaja(marca.pos, lineas, medidor);
};

const limitar = (valor: number, min: number, max: number): number => Math.min(Math.max(valor, min), max);

const bordeMasCercano = (caja: Rect, destino: Punto): Punto => ({
  x: limitar(destino.x, caja.x, caja.x + caja.ancho),
  y: limitar(destino.y, caja.y, caja.y + caja.alto),
});

const flechaDesde = (caja: Rect, destino: Punto | null, color: Color): Primitiva[] => {
  if (destino === null) {
    return [];
  }
  const inicio = bordeMasCercano(caja, destino);
  const dentro = inicio.x === destino.x && inicio.y === destino.y;
  return dentro ? [] : flecha(inicio, destino, color);
};

const dibujarCaja = (marca: MarcaConCaja, tramos: readonly Tramo[], medidor: Medidor): Primitiva[] => {
  const lineas = lineasDe(marca, tramos);
  if (lineas === null) {
    return [];
  }
  const caja = medirCaja(marca.pos, lineas, medidor);
  const estilo = marca.tipo === 'etiqueta' ? ESTILO_ETIQUETA : ESTILO_NOTA;
  const interior = { x: caja.x + 1, y: caja.y, ancho: caja.ancho, alto: caja.alto };
  return [
    rect(caja, estilo.relleno, estilo.tinta),
    ...textoEnCaja(interior, lineas.join('\n'), { tamMax: TAM, medidor, color: estilo.tinta, multilinea: true }),
    ...flechaDesde(caja, marca.flecha, estilo.tinta),
  ];
};

const dibujarTrazo = (puntos: readonly Punto[], color: Color, grosor: number, discontinua: boolean): Primitiva[] =>
  pares(puntos).map(([desde, hasta]) => linea(desde, hasta, color, grosor, discontinua));

const dibujarX = ({ x, y }: Punto): Primitiva[] => [
  linea({ x: x - MEDIA_X, y: y - MEDIA_X }, { x: x + MEDIA_X, y: y + MEDIA_X }, ROJO, 2),
  linea({ x: x - MEDIA_X, y: y + MEDIA_X }, { x: x + MEDIA_X, y: y - MEDIA_X }, ROJO, 2),
];

/** Lado del cuadrado de las cajas (como los de replanteo). */
export const LADO_CAJA = 10;

/** Relleno y borde de cada caja: fachada Z24 azul, empalme naranja y CTO en arqueta rosa. */
const COLORES_CAJA: Readonly<Record<TipoCajaPlano, readonly [Color, Color]>> = {
  cajaFachada: [AZUL_RECORRIDO, AZUL_OSCURO],
  cajaEmpalme: [NARANJA, NARANJA_OSCURO],
  cajaArqueta: [ROSA, ROSA_OSCURO],
};

type MarcaCaja = Extract<Marca, { tipo: TipoCajaPlano }>;

export const esCajaPlano = (m: Marca): m is MarcaCaja => m.tipo in COLORES_CAJA;

const dibujarCajaPlano = ({ tipo, pos: { x, y } }: MarcaCaja): Primitiva[] => {
  const media = LADO_CAJA / 2;
  const [relleno, borde] = COLORES_CAJA[tipo];
  return [rect({ x: x - media, y: y - media, ancho: LADO_CAJA, alto: LADO_CAJA }, relleno, borde, 1)];
};

const RADIO_SALIDA = 6;
const TAM_SALIDA = 9;

/** Letra blanca de cada círculo verde. */
export const LETRA_CIRCULO: Readonly<Record<TipoCirculoPlano, string>> = { salidaLateral: 'D', mallaOcupado: 'B', mallaVacante: 'A' };

type MarcaCirculo = Extract<Marca, { tipo: TipoCirculoPlano }>;

export const esCirculoPlano = (m: Marca): m is MarcaCirculo => m.tipo in LETRA_CIRCULO;

const dibujarCirculo = ({ tipo, pos }: MarcaCirculo, medidor: Medidor): Primitiva[] => {
  const letra = LETRA_CIRCULO[tipo];
  return [
    circulo(pos, RADIO_SALIDA, VERDE, VERDE_OSCURO),
    texto(pos.x - medidor(letra, TAM_SALIDA, true) / 2, pos.y + TAM_SALIDA * 0.35, letra, TAM_SALIDA, BLANCO, true),
  ];
};

/** Color, grosor y si es discontinua cada línea: embridado naranja, recorrido azul y la discontinua azul. */
const ESTILO_TRAZO: Readonly<Record<Extract<Marca, { puntos: unknown }>['tipo'], readonly [Color, number, boolean]>> = {
  embridado: [NARANJA, 3, false],
  recorrido: [AZUL_RECORRIDO, 2.5, false],
  discontinuo: [AZUL_RECORRIDO, 2.5, true],
};

const dibujarMarca = (marca: Marca, tramos: readonly Tramo[], medidor: Medidor): Primitiva[] => {
  if (esCajaPlano(marca)) return dibujarCajaPlano(marca);
  if (esCirculoPlano(marca)) return dibujarCirculo(marca, medidor);
  if ('puntos' in marca) return dibujarTrazo(marca.puntos, ...ESTILO_TRAZO[marca.tipo]);
  return marca.tipo === 'noViable' ? dibujarX(marca.pos) : dibujarCaja(marca, tramos, medidor);
};

export const marcasAPrimitivas = (marcas: readonly Marca[], tramos: readonly Tramo[], medidor: Medidor): Primitiva[] =>
  marcas.flatMap((m) => dibujarMarca(m, tramos, medidor));
