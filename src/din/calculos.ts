import { PLANTA_MAX, PLANTILLAS } from './plantillas.js';
import { PUERTOS, PUERTOS_MODULO, type CdNumerada, type Din, type Planta, type Vertical } from './tipos.js';

export const letras = (texto: string): string[] => texto.split(/[\s,\-/]+/).filter((l) => l !== '');

export const unidadesPlanta = (p: Planta): number => letras(p.viviendas).length + p.locales;

export const unidadesVertical = (v: Vertical): number => v.plantas.reduce((s, p) => s + unidadesPlanta(p), 0);

export const uuiiDin = (din: Din): number =>
  din.uuiiManual ?? din.verticales.reduce((s, v) => s + unidadesVertical(v), 0);

export const modulosNecesarios = (uuii: number): number => Math.ceil(uuii / PUERTOS_MODULO);

export const numeroPlantas = (din: Din): number => Math.max(1, ...din.verticales.map((v) => v.plantas.length));

export interface GrupoCd {
  readonly plantas: number[];
  readonly unidades: number;
}

/** Cajas llenas de una planta que no cabe en una sola, más lo que sobra. */
const trocear = (planta: number, unidades: number, capacidad: number): GrupoCd[] =>
  Array.from({ length: Math.ceil(unidades / capacidad) }, (_, i) => ({
    plantas: [planta],
    unidades: Math.min(capacidad, unidades - i * capacidad),
  }));

const cabeEnUltimo = (ultimo: GrupoCd | undefined, planta: number, n: number, capacidad: number): ultimo is GrupoCd =>
  ultimo !== undefined && ultimo.unidades + n <= capacidad && ultimo.plantas.at(-1) === planta - 1;

const anadirPlanta = (grupos: GrupoCd[], planta: number, n: number, capacidad: number): GrupoCd[] => {
  const ultimo = grupos.at(-1);
  if (n > capacidad) {
    return [...grupos, ...trocear(planta, n, capacidad)];
  }
  if (cabeEnUltimo(ultimo, planta, n, capacidad)) {
    return [...grupos.slice(0, -1), { plantas: [...ultimo.plantas, planta], unidades: ultimo.unidades + n }];
  }
  return [...grupos, { plantas: [planta], unidades: n }];
};

/** Reparte las plantas en CDs de abajo arriba, juntando plantas seguidas mientras quepan. */
export const gruposCd = (plantas: readonly Planta[], capacidad: number): GrupoCd[] =>
  plantas.reduce<GrupoCd[]>((grupos, p, i) => {
    const n = unidadesPlanta(p);
    return n === 0 ? grupos : anadirPlanta(grupos, i, n, capacidad);
  }, []);

const plantaConMas = (v: Vertical, grupo: GrupoCd): number =>
  grupo.plantas.reduce((mejor, i) => {
    const actual = v.plantas[i];
    const rival = v.plantas[mejor];
    return actual !== undefined && rival !== undefined && unidadesPlanta(actual) > unidadesPlanta(rival) ? i : mejor;
  });

export const propuestaCds = (v: Vertical): number[] =>
  gruposCd(v.plantas, PUERTOS[v.caja]).map((g) => plantaConMas(v, g));

export const cdsDe = (v: Vertical): readonly number[] => v.cds ?? propuestaCds(v);

/** CD1, CD2... vertical a vertical y de abajo arriba. */
export const numerarCds = (din: Din): CdNumerada[][] => {
  let contador = 0;
  return din.verticales.map((v) =>
    [...cdsDe(v)]
      .sort((a, b) => a - b)
      .map((planta) => {
        contador += 1;
        return { planta, nombre: `CD${String(contador)}` };
      }),
  );
};

export const nombreVertical = (indice: number): string => `R${String(indice + 1)}`;

export const nombreArchivoDin = (din: Din): string => {
  const base = din.cto === '' ? 'DIN' : din.cto;
  const portales = din.verticales.map((v) => v.portal).filter((p) => p !== '');
  return portales.length === 0 ? `${base}.pdf` : `${base} (${[...new Set(portales)].join(' y ')}).pdf`;
};

const avisosVertical = (v: Vertical, i: number): string[] => {
  const nombre = nombreVertical(i);
  const unidades = unidadesVertical(v);
  const cds = cdsDe(v).length;
  return [
    ...(cds * PUERTOS[v.caja] < unidades
      ? [`${nombre}: ${String(unidades)} viviendas y locales pero ${String(cds)} CD de ${String(PUERTOS[v.caja])} puertos`]
      : []),
    ...(unidades === 0 ? [`${nombre}: no tiene viviendas`] : []),
    ...(v.metros <= 0 ? [`${nombre}: faltan los metros del Riser`] : []),
  ];
};

/** Lo que no cabe en la plantilla elegida no sale en el PDF. */
const avisosPlantilla = (din: Din): string[] => {
  const sitios = PLANTILLAS[din.modelo].verticales.length;
  return [
    ...(din.verticales.length > sitios
      ? [`La plantilla de ${String(din.modelo)} verticales solo tiene sitio para ${String(sitios)} Risers: usa la de 4`]
      : []),
    ...din.verticales.flatMap((v, i) =>
      v.plantas.length > PLANTA_MAX + 1 ? [`${nombreVertical(i)}: la plantilla llega hasta la planta ${String(PLANTA_MAX)}`] : [],
    ),
  ];
};

/** Si la app escribe los datos del edificio en la hoja (en una plantilla subida, solo si se pide). */
export const rellenaDatos = (din: Din): boolean => din.plantilla?.relleno ?? true;

const avisosEdificio = (din: Din): string[] => {
  if (din.tipo === 'riser') return din.verticales.flatMap(avisosVertical);
  return din.metrosDemanda <= 0 ? ['Faltan los metros de la acometida'] : [];
};

export const avisosDin = (din: Din): string[] => {
  const cto = din.cto.trim() === '' ? ['Falta el código de la CTO'] : [];
  return rellenaDatos(din) ? [...avisosPlantilla(din), ...cto, ...avisosEdificio(din)] : cto;
};
