import { en } from '../dominio/listas.js';

/** Una lectura del metraje de la bobina: en una punta (CTO o cámara) o en un punto de paso (ict, tsf…). */
export interface Lectura {
  readonly tipo: 'lectura';
  readonly metraje: number;
  readonly punta: string | null;
  readonly paso: string;
  readonly bobina: string | null;
}

export interface LecturaMalla {
  readonly tipo: 'malla';
  readonly desde: number;
  readonly hasta: number;
  readonly nota: string;
}

/** "Bobina XK2207" sola en una línea: desde ahí el cable sale de esa bobina. */
export interface CambioBobina {
  readonly tipo: 'bobina';
  readonly bobina: string;
}

/** Lo que no es cable ni malla (Riser, comentarios): se guarda pero no cuenta en los tramos. */
export interface Otra {
  readonly tipo: 'otra';
  readonly texto: string;
}

export type Pieza = Lectura | LecturaMalla | CambioBobina | Otra;

const CABECERA = /^\s*\[[^\]]*\][^:]*:\s*/;
const MALLA = /^(\d+)\s*m?\s*[-/]\s*(\d+)\s*m?\s*ma(?:l{1,2}|y)a\s*(.*)$/;
const SEPARADOR = /\s*[-/]\s*(?=\d{3,})/;
const LECTURA = /^(\d{3,6})(?:\s*m(?![a-z]))?(.*)$/;
/** La matrícula: números y letras ("31661", "AB-31661"), con o sin "nº" delante. */
const BOBINA = /\(?\s*bobina\s*(?:n[º°o]\.?\s*)?([0-9a-z][0-9a-z-]*)\s*\)?/;
const PUNTA = /\ben\s+(.+)$/;
/** Puntas de Riser (planta, rity, módulo) con sus erratas habituales: van al DIN, no a los tramos. */
const RISER = /pl[a-z]*ta|r[iy]t[iy]|modul/;

const otra = (texto: string): Otra => ({ tipo: 'otra', texto });

const puntaDe = (resto: string): string | null => {
  const encontrada = PUNTA.exec(resto);
  return encontrada === null ? null : en(encontrada, 1, '').trim().toUpperCase();
};

const leer = (trozo: string, bobina: string | null): Pieza => {
  const partes = LECTURA.exec(trozo);
  const resto = partes === null ? '' : en(partes, 2, '');
  if (partes === null || RISER.test(resto)) return otra(trozo);
  const punta = puntaDe(resto);
  return { tipo: 'lectura', metraje: Number(en(partes, 1, '')), punta, paso: punta === null ? resto.trim() : '', bobina };
};

const malla = (linea: string): LecturaMalla | null => {
  const partes = MALLA.exec(linea);
  if (partes === null) return null;
  const [, desde = '', hasta = '', nota = ''] = partes;
  return { tipo: 'malla', desde: Number(desde), hasta: Number(hasta), nota: nota.trim() };
};

/** El número de bobina puede ir en cualquier sitio de la línea: se apunta en su primera lectura. */
const matricula = (linea: string): string | null => BOBINA.exec(linea)?.[1]?.toUpperCase() ?? null;

const lecturas = (linea: string): Pieza[] => {
  const bobina = matricula(linea);
  const resto = linea.replace(BOBINA, ' ').trim();
  if (bobina !== null && resto === '') return [{ tipo: 'bobina', bobina }];
  const trozos = resto.split(SEPARADOR);
  return trozos.map((t, i) => leer(t.trim(), i === 0 ? bobina : null));
};

const deLinea = (linea: string): Pieza[] => {
  const deMalla = malla(linea);
  return deMalla === null ? lecturas(linea) : [deMalla];
};

/** Trocea lo escrito (o pegado del grupo) en lecturas, mallas y otras líneas, sin importar las erratas. */
export const piezas = (texto: string): Pieza[] =>
  texto
    .split('\n')
    .map((l) => l.replace(CABECERA, '').trim().toLowerCase())
    .filter((l) => l !== '')
    .flatMap(deLinea);
