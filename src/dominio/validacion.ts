import { metrosTramo, nombreTramo } from './calculos.js';
import type { Cto, Tramo } from './tipos.js';

export const FILAS_TABLA = 10;

/** CTO: 6 cifras y quizá la letra del módulo (114469A). Cámara: 2 cifras, E y 4 cifras (01E2289). */
const CODIGO_VALIDO = /^(\d{6}[A-Z]?|\d{2}E\d{4})$/;

/** Caja nueva que aún no tiene número de CTO ("NUEVA 1", "nueva2"): lo da el coordinador más tarde. */
export const esPendiente = (codigo: string): boolean => /^nueva\s*\d*$/i.test(codigo.trim());

export const avisosCodigo = (codigo: string): string[] => {
  if (CODIGO_VALIDO.test(codigo)) {
    return [];
  }
  if (esPendiente(codigo)) {
    return [`"${codigo}" está pendiente de número: pónselo en Datos cuando lo dé el coordinador`];
  }
  if (CODIGO_VALIDO.test(codigo.replaceAll('O', '0'))) {
    return [`"${codigo}" lleva la letra O; ¿querías poner un cero?`];
  }
  return [`"${codigo}" no parece un código de CTO (115033) ni de cámara (01E2289)`];
};

type Regla = (t: Tramo) => string | null;

const sinMetros: Regla = (t) => (metrosTramo(t) === 0 ? 'No tiene metros' : null);

const mallaExcesiva: Regla = (t) =>
  t.malla !== null && t.malla.metros > t.can
    ? `La malla (${String(t.malla.metros)} m) no puede superar el canalizado (${String(t.can)} m)`
    : null;

const embridadoSinFachada: Regla = (t) =>
  t.embridado && t.fach === 0 ? 'Marcado como embridado pero no tiene fachada' : null;

const mismoExtremo: Regla = (t) => (t.origen === t.destino ? 'El origen y el destino son el mismo' : null);

const REGLAS: readonly Regla[] = [sinMetros, mallaExcesiva, embridadoSinFachada, mismoExtremo];

export const avisosTramo = (t: Tramo): string[] => [
  ...REGLAS.map((regla) => regla(t)).filter((aviso): aviso is string => aviso !== null),
  ...avisosCodigo(t.origen),
  ...avisosCodigo(t.destino),
];

const avisosCtos = (ctos: readonly Cto[]): string[] => {
  const codigos = ctos.map((c) => c.codigo);
  const repetidas = [...new Set(codigos.filter((c, i) => codigos.indexOf(c) !== i))];
  return [
    ...repetidas.map((c) => `La CTO ${c} está repetida`),
    ...[...new Set(codigos)].flatMap((c) => avisosCodigo(c).map((a) => `CTO: ${a}`)),
  ];
};

export const avisosObra = (tramos: readonly Tramo[], ctos: readonly Cto[]): string[] => [
  ...tramos.flatMap((t, i) => avisosTramo(t).map((a) => `${nombreTramo(i)}: ${a}`)),
  ...(tramos.length > FILAS_TABLA
    ? [`Hay ${String(tramos.length)} tramos y la tabla tiene ${String(FILAS_TABLA)}: del T11 en adelante van en modificaciones`]
    : []),
  ...avisosCtos(ctos),
];
