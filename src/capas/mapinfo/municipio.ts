import type { CapasMunicipio, CtoCapa, ZonaPon } from '../tipos.js';
import type { Punto } from '../../dominio/tipos.js';
import type { Elemento } from './tabla.js';

export interface TablasProvincia {
  readonly spliter: readonly Elemento[];
  readonly fo: readonly Elemento[];
  readonly zonas: readonly Elemento[];
}

/** Metros que se añaden alrededor de las zonas, para no cortar rutas ni cajas del borde. */
const MARGEN = 60;

const zonasDe = (zonas: readonly Elemento[], prefijo: string): ZonaPon[] =>
  zonas.flatMap(({ fila, geom }) => {
    const pon = (fila['PON'] ?? '').toUpperCase();
    return geom?.tipo === 'caja' && pon.startsWith(prefijo) ? [{ pon, min: geom.min, max: geom.max }] : [];
  });

interface Area {
  readonly min: Punto;
  readonly max: Punto;
}

const areaDe = (zonas: readonly ZonaPon[]): Area => ({
  min: { x: Math.min(...zonas.map((z) => z.min.x)) - MARGEN, y: Math.min(...zonas.map((z) => z.min.y)) - MARGEN },
  max: { x: Math.max(...zonas.map((z) => z.max.x)) + MARGEN, y: Math.max(...zonas.map((z) => z.max.y)) + MARGEN },
});

const dentro = (a: Area, p: Punto): boolean => p.x >= a.min.x && p.x <= a.max.x && p.y >= a.min.y && p.y <= a.max.y;

const texto = (fila: Elemento['fila'], campo: string): string => fila[campo] ?? '';

const puntoDe = (geom: Elemento['geom']): Punto | null => (geom?.tipo === 'punto' ? geom.p : null);

const ctoDe = ({ fila, geom }: Elemento, area: Area): CtoCapa | null => {
  const codigo = texto(fila, 'UBICACION').toUpperCase();
  const p = puntoDe(geom);
  return p !== null && codigo !== '' && dentro(area, p) ? { codigo, nivel: texto(fila, 'NIVEL'), p } : null;
};

/** Una caja puede tener varios splitters (filas) en el mismo sitio: se queda la primera. */
const ctosDe = (spliter: readonly Elemento[], area: Area): CtoCapa[] => {
  const vistas = new Map<string, CtoCapa>();
  spliter.forEach((e) => {
    const c = ctoDe(e, area);
    if (c !== null && !vistas.has(c.codigo)) vistas.set(c.codigo, c);
  });
  return [...vistas.values()];
};

const decimetro = (p: Punto): Punto => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });

const rutasDe = (fo: readonly Elemento[], area: Area): Punto[][] =>
  fo.flatMap(({ geom }) => (geom?.tipo === 'linea' && geom.puntos.some((p) => dentro(area, p)) ? [geom.puntos.map(decimetro)] : []));

const recortar = (t: TablasProvincia, prefijo: string, nombre: string, generado: string): CapasMunicipio => {
  const zonas = zonasDe(t.zonas, prefijo);
  if (zonas.length === 0) throw new Error(`No hay zonas PON que empiecen por ${prefijo}`);
  const area = areaDe(zonas);
  return { version: 1, municipio: nombre, generado, zonas, ctos: ctosDe(t.spliter, area), rutas: rutasDe(t.fo, area) };
};

/** Recorta de las capas de la provincia lo de un municipio (los PON que empiezan por el prefijo). */
export const capasMunicipio = (t: TablasProvincia, municipio: string, generado: string): CapasMunicipio =>
  recortar(t, municipio.toUpperCase(), municipio.toUpperCase(), generado);

/** Toda la provincia en un solo archivo: vale para cualquier pueblo donde se trabaje. */
export const capasProvincia = (t: TablasProvincia, provincia: string, generado: string): CapasMunicipio =>
  recortar(t, '', provincia.toUpperCase(), generado);
