import type { Cto, Malla, Totales, Tramo } from './tipos.js';

const DIA_MS = 86_400_000;

/** Semana ISO en el formato de los AS-BUILT: 26W40. */
export const semanaIso = (fecha: Date): string => {
  const dia = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
  const diaSemana = dia.getUTCDay() === 0 ? 7 : dia.getUTCDay();
  dia.setUTCDate(dia.getUTCDate() + 4 - diaSemana);
  const inicioAno = Date.UTC(dia.getUTCFullYear(), 0, 1);
  const semana = Math.ceil(((dia.getTime() - inicioAno) / DIA_MS + 1) / 7);
  return `${String(dia.getUTCFullYear() % 100).padStart(2, '0')}W${String(semana).padStart(2, '0')}`;
};

export const metrosTramo = (t: Tramo): number => t.can + t.fach + t.int + t.pos;

export const totales = (tramos: readonly Tramo[]): Totales => ({
  fibra: tramos.reduce((suma, t) => suma + metrosTramo(t), 0),
  malla: tramos.reduce((suma, t) => suma + (t.malla?.metros ?? 0), 0),
});

export const textoTotal = ({ fibra, malla }: Totales): string =>
  malla > 0 ? `${String(fibra)} m 12FO - ${String(malla)} m malla` : `${String(fibra)} m 12FO`;

export const nombreTramo = (indice: number): string => `T${String(indice + 1)}`;

export const etiquetaTramo = (indice: number, t: Tramo): [string, string] => [
  `${nombreTramo(indice)}-${String(metrosTramo(t))} m`,
  `${t.origen}-${t.destino}`,
];

export const celdaMalla = (malla: Malla | null): string =>
  malla === null ? '' : `${String(malla.metros)}${malla.codigo}`;

export const uuiiInstaladas = (ctos: readonly Cto[]): number =>
  ctos.filter((c) => c.instalada).reduce((suma, c) => suma + c.uuii, 0);

export const textoCtosInstaladas = (ctos: readonly Cto[]): string => {
  if (ctos.length === 0) {
    return '';
  }
  const faltan = ctos.filter((c) => !c.instalada).map((c) => c.codigo);
  return faltan.length === 0 ? 'Todas' : `Todas menos ${faltan.join(', ')}`;
};
