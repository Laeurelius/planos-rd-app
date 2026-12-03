import { cajaDeMarca } from '../asbuilt/marcas.js';
import { en } from '../dominio/listas.js';
import type { Marca, Punto, Rect, Tramo } from '../dominio/tipos.js';
import type { Medidor } from '../pdf/primitivas.js';
import { mitad } from './ruta.js';
import type { Situacion } from './situar.js';

export interface Entrada {
  readonly tramos: readonly Tramo[];
  readonly marcas: readonly Marca[];
  readonly situacion: Situacion;
  readonly pagina: { readonly ancho: number; readonly alto: number };
  readonly medidor: Medidor;
  readonly nuevoId: () => string;
}

export type Etiqueta = Extract<Marca, { tipo: 'etiqueta' }>;

/** Distancias (en puntos) de la etiqueta a la línea que se prueban, a un lado y al otro. */
const DISTANCIAS = [40, 70];
const MARGEN = 4;

const limitar = (v: number, min: number, max: number): number => Math.min(Math.max(v, min), max);

const solapan = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;

/** Huecos posibles para la caja, del mejor al peor: cerca de la mitad del tramo, a cada lado de la línea. */
const huecos = (medio: Punto, dir: Punto, tam: Rect, pagina: Entrada['pagina']): Rect[] =>
  DISTANCIAS.flatMap((d) =>
    [1, -1].map((lado) => ({
      x: limitar(medio.x - lado * d * dir.y - tam.ancho / 2, MARGEN, pagina.ancho - tam.ancho - MARGEN),
      y: limitar(medio.y + lado * d * dir.x - tam.alto / 2, MARGEN, pagina.alto - tam.alto - MARGEN),
      ancho: tam.ancho,
      alto: tam.alto,
    })),
  );

const etiquetaDe = (e: Entrada, t: Tramo, ocupadas: readonly Rect[]): Etiqueta | null => {
  const ruta = e.situacion.ruta(t.origen, t.destino);
  const base: Etiqueta = { tipo: 'etiqueta', id: e.nuevoId(), tramoId: t.id, pos: { x: 0, y: 0 }, flecha: null };
  const tam = cajaDeMarca(base, e.tramos, e.medidor);
  if (ruta === null || tam === null) return null;
  const { p, dir } = mitad(ruta);
  const opciones = huecos(p, dir, tam, e.pagina);
  const hueco = opciones.find((h) => !ocupadas.some((o) => solapan(h, o))) ?? en(opciones, 0, tam);
  return { ...base, pos: { x: hueco.x, y: hueco.y }, flecha: p };
};

/** Etiquetas (burbuja amarilla con la flecha a mitad del tramo) para los tramos que aún no tienen. */
export const etiquetasNuevas = (e: Entrada): Etiqueta[] => {
  const hechas = new Set(e.marcas.flatMap((m) => (m.tipo === 'etiqueta' ? [m.tramoId] : [])));
  const cajas = (marcas: readonly Marca[]): Rect[] => marcas.flatMap((m) => cajaDeMarca(m, e.tramos, e.medidor) ?? []);
  return e.tramos
    .filter((t) => !hechas.has(t.id))
    .reduce<Etiqueta[]>((nuevas, t) => {
      const m = etiquetaDe(e, t, cajas([...e.marcas, ...nuevas]));
      return m === null ? nuevas : [...nuevas, m];
    }, []);
};
