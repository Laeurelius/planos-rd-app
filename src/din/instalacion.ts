/** La instalación encima de la plantilla: RITI, Risers y CDs, o la HTTB de los edificios a demanda. */
import type { Punto, Rect } from '../dominio/tipos.js';
import { BLANCO, linea, NEGRO, rect, texto, type Medidor, type Primitiva } from '../pdf/primitivas.js';
import { cdsDe, nombreVertical, numerarCds } from './calculos.js';
import { LADO, PLANTA_MAX, plantillaDe, yCd, yFila, type VerticalPlantilla } from './plantillas.js';
import type { CdNumerada, Din, Vertical } from './tipos.js';

const GROSOR_RISER = 2.2;
const TAM = 7;
/** Hueco entre una CD y la siguiente de la misma planta. */
const SEPARACION = LADO + 22;

const cuadro = ({ x, y }: Punto, lado: number): Rect => ({ x: x - lado / 2, y: y - lado / 2, ancho: lado, alto: lado });

/** Caja con X: una CD, el RITI o la HTTB instalada (tapa el registro vacío de la plantilla). */
export const cajaConX = (centro: Punto, lado = LADO): Primitiva[] => {
  const c = cuadro(centro, lado);
  return [
    rect(c, BLANCO, NEGRO, 0.9),
    linea({ x: c.x, y: c.y }, { x: c.x + lado, y: c.y + lado }, NEGRO, 0.9),
    linea({ x: c.x, y: c.y + lado }, { x: c.x + lado, y: c.y }, NEGRO, 0.9),
  ];
};

/** El RITI va en la primera vertical, en su planta (garaje o baja). */
const puntoRiti = (din: Din): Punto => ({
  x: plantillaDe(din.modelo).verticales[0].x,
  y: yCd(din.plantaCto),
});

/** Textos en columna a la derecha de una caja. */
const alLado = (centro: Punto, lineas: readonly string[], negrita = false): Primitiva[] =>
  lineas.map((t, j) => texto(centro.x + LADO / 2 + 3, centro.y - 2 + j * 8, t, TAM, NEGRO, negrita && j === 0));

const datosRiser = (v: Vertical, i: number): string[] => [
  nombreVertical(i),
  `${String(v.metros)} m, ${String(v.fibras)} FO`,
  ...(v.portal === '' ? [] : [`Portal ${v.portal}`]),
  ...(v.modulo === '' ? [] : [`Módulo ${v.modulo}`]),
];

/** Datos del Riser encima del alzado, sobre su vertical. */
const rotuloRiser = (sitio: VerticalPlantilla, v: Vertical, i: number): Primitiva[] =>
  datosRiser(v, i).map((t, j, todas) => texto(sitio.x - 20, yFila(PLANTA_MAX) - 6 - (todas.length - 1 - j) * 9, t, TAM));

const dentro = (plantas: readonly number[]): number[] => plantas.filter((p) => p <= PLANTA_MAX);

/** Altura a la que el Riser va de una vertical a otra: por el garaje, o por arriba de la fila de la baja (sin tapar las CD de esa planta). */
const yCruce = (riti: Punto, plantaCto: number): number => (plantaCto === -1 ? riti.y : yFila(0) + 6);

const largo = (p: Primitiva): number => (p.tipo === 'linea' ? Math.hypot(p.x2 - p.x1, p.y2 - p.y1) : 0);

/** Tirada de Riser: del RITI a la CD más alta de la vertical. */
const tirada = (riti: Punto, cruce: number, sitio: VerticalPlantilla, v: Vertical): Primitiva[] => {
  const cds = dentro(cdsDe(v));
  if (cds.length === 0) return [];
  const arriba = yCd(Math.max(...cds));
  if (sitio.x === riti.x) return [linea(riti, { x: riti.x, y: arriba }, NEGRO, GROSOR_RISER)];
  const codos: Punto[] = [riti, { x: riti.x, y: cruce }, { x: sitio.x, y: cruce }, { x: sitio.x, y: arriba }];
  return codos
    .slice(1)
    .map((hasta, j) => linea(codos[j] ?? hasta, hasta, NEGRO, GROSOR_RISER))
    .filter((l) => largo(l) > 0);
};

const nombreCd = (sitio: VerticalPlantilla, centro: Punto, nombre: string, medidor: Medidor): Primitiva => {
  const ancho = medidor(nombre, TAM, true);
  const x = sitio.cd === 'izquierda' ? centro.x - LADO / 2 - 3 - ancho : centro.x + LADO / 2 + 3;
  return texto(x, centro.y + 2.5, nombre, TAM, NEGRO, true);
};

const cds = (sitio: VerticalPlantilla, numeradas: readonly CdNumerada[], medidor: Medidor): Primitiva[] =>
  numeradas
    .filter((cd) => cd.planta <= PLANTA_MAX)
    .flatMap((cd, j, todas) => {
      const repetidas = todas.slice(0, j).filter((otra) => otra.planta === cd.planta).length;
      const lado = sitio.cd === 'izquierda' ? -1 : 1;
      const centro = { x: sitio.x + lado * repetidas * SEPARACION, y: yCd(cd.planta) };
      return [...cajaConX(centro), nombreCd(sitio, centro, cd.nombre, medidor)];
    });

const modulos = (din: Din): string[] => [...new Set([din.cto, ...din.verticales.map((v) => v.modulo)].filter((m) => m !== ''))];

/** El RITI: caja con X, su rótulo a la izquierda y los módulos de 48 a la derecha. */
const riti = (din: Din, punto: Punto, medidor: Medidor): Primitiva[] => [
  texto(punto.x - LADO / 2 - 3 - medidor('RITI', 8, true), punto.y + 3, 'RITI', 8, NEGRO, true),
  ...cajaConX(punto),
  ...alLado(punto, modulos(din)),
];

export const dibujarRiser = (din: Din, medidor: Medidor): Primitiva[] => {
  const { verticales } = plantillaDe(din.modelo);
  const numeradas = numerarCds(din);
  const punto = puntoRiti(din);
  const porVertical = verticales.flatMap((sitio, i) => {
    const v = din.verticales[i];
    return v === undefined ? [] : [...tirada(punto, yCruce(punto, din.plantaCto), sitio, v), ...rotuloRiser(sitio, v, i)];
  });
  const cajas = verticales.flatMap((sitio, i) => cds(sitio, numeradas[i] ?? [], medidor));
  return [...porVertical, ...cajas, ...riti(din, punto, medidor)];
};

/** Edificio pequeño: una HTTB a demanda en la planta baja de la primera vertical. */
export const dibujarDemanda = (din: Din): Primitiva[] => {
  const plantilla = plantillaDe(din.modelo);
  const centro = { x: plantilla.verticales[0].x, y: yCd(0) };
  const rotulos = ['A demanda', din.cajaDemanda, ...(din.metrosDemanda > 0 ? [`${String(din.metrosDemanda)} m 12FO`] : [])];
  return [
    ...rotulos.map((t, j) => texto(plantilla.x0 + 4, yFila(0) + 20 + j * 8, t, TAM, NEGRO, j === 0)),
    ...cajaConX(centro),
    ...alLado(centro, [din.cto]),
  ];
};
