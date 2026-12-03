import { celdaMalla, etiquetaTramo, textoCtosInstaladas, textoTotal, totales, uuiiInstaladas } from '../dominio/calculos.js';
import type { Cto, Ficha, Tramo } from '../dominio/tipos.js';
import { FILAS_TABLA } from '../dominio/validacion.js';
import { textoEnCaja, type Medidor, type Primitiva } from '../pdf/primitivas.js';
import { celdaTabla, type Plantilla, type Zona } from './plantilla.js';

export interface DatosTabla {
  readonly ficha: Ficha;
  readonly tramos: readonly Tramo[];
  readonly ctos: readonly Cto[];
}

export interface CeldaRellena {
  readonly zona: Zona;
  readonly texto: string;
}

export const AVISO_EMBRIDADO = 'Tramos marcados en naranja: cable embridado, no permiten taladrar.';

const POR_GRUPO = 5;
/** Primera columna (CAN) de cada grupo de tramos: T1-T5 y T6-T10. */
const COLUMNA_CAN = [3, 9] as const;

const zona = (col: number, fila: number, ancho = 1): Zona => ({ col: [col, col + ancho], fila: [fila, fila + 1] });

const celdasTramo = (t: Tramo, indice: number): CeldaRellena[] => {
  const col = indice < POR_GRUPO ? COLUMNA_CAN[0] : COLUMNA_CAN[1];
  const fila = (indice % POR_GRUPO) + 1;
  const valores = [t.can, t.fach, t.int, t.pos].map((m) => (m > 0 ? String(m) : ''));
  return [...valores, celdaMalla(t.malla)]
    .map((texto, i) => ({ zona: zona(col + i, fila), texto }))
    .filter((c) => c.texto !== '');
};

const PARTES: readonly (readonly [keyof Tramo & ('can' | 'fach' | 'int' | 'pos'), string])[] = [
  ['can', 'CAN'],
  ['fach', 'FACH'],
  ['int', 'INT'],
  ['pos', 'POS'],
];

const lineaSobrante = (t: Tramo, indice: number): string => {
  const [nombre, extremos] = etiquetaTramo(indice, t);
  const partes = PARTES.filter(([campo]) => t[campo] > 0).map(([campo, rotulo]) => `${String(t[campo])} ${rotulo}`);
  const malla = t.malla === null ? [] : [`${celdaMalla(t.malla)} malla`];
  return `${nombre} ${extremos}: ${[...partes, ...malla].join(', ')}`;
};

export const textoModificaciones = (ficha: Ficha, tramos: readonly Tramo[]): string => {
  const sobrantes = tramos.slice(FILAS_TABLA).map((t, i) => lineaSobrante(t, i + FILAS_TABLA));
  const embridado = tramos.some((t) => t.embridado) ? [AVISO_EMBRIDADO] : [];
  return [ficha.modificaciones, ...sobrantes, ...embridado].filter((l) => l !== '').join('\n');
};

/** Tamaño máximo de letra en la tabla de cada plantilla (la V es más pequeña). */
const TAM_TABLA = { H: 8, V: 6 } as const;

export const tablaAPrimitivas = (plantilla: Plantilla, celdas: readonly CeldaRellena[], medidor: Medidor): Primitiva[] =>
  celdas.flatMap(({ zona: z, texto }) =>
    textoEnCaja(celdaTabla(plantilla, z), texto, {
      tamMax: TAM_TABLA[plantilla.nombre],
      medidor,
      multilinea: z.fila[1] - z.fila[0] > 1,
    }),
  );

export const contenidoTabla =({ ficha, tramos, ctos }: DatosTabla): CeldaRellena[] => {
  const cabecera: CeldaRellena[] = [
    { zona: zona(1, 0), texto: ficha.semana },
    { zona: zona(1, 1), texto: ficha.proyecto },
    { zona: zona(1, 2), texto: ficha.brigada },
    { zona: zona(1, 4), texto: ficha.estado },
    { zona: zona(1, 5), texto: ctos.length > 0 ? String(uuiiInstaladas(ctos)) : '' },
    { zona: zona(1, 6, 7), texto: textoCtosInstaladas(ctos) },
    { zona: { col: [8, 14], fila: [6, 7], sangria: 52 }, texto: tramos.length > 0 ? textoTotal(totales(tramos)) : '' },
    { zona: { col: [14, 15], fila: [1, 7] }, texto: textoModificaciones(ficha, tramos) },
  ];
  const filas = tramos.slice(0, FILAS_TABLA).flatMap(celdasTramo);
  return [...cabecera.filter((c) => c.texto !== ''), ...filas];
};
