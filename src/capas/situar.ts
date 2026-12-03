import type { Punto } from '../dominio/tipos.js';
import { encajar } from './encaje.js';
import { rutaEntre } from './ruta.js';
import type { CapasMunicipio, CtoCapa } from './tipos.js';

/** Dónde caen en el plano (en puntos de la página) las cajas del PON y el cable entre dos de ellas. */
export interface Situacion {
  readonly cto: (codigo: string) => Punto | null;
  /** Recorrido del cable; si la capa no tiene ruta clara, la recta entre las dos cajas. */
  readonly ruta: (origen: string, destino: string) => readonly Punto[] | null;
  readonly parejas: number;
}

export interface Plano {
  readonly ancho: number;
  readonly alto: number;
  /** Iconos de CTO detectados en el plano, en puntos de la página. */
  readonly iconos: readonly Punto[];
}

/** Lo lejos (en proporción al tamaño de la página) que puede caer una caja de su icono al encajar. */
const TOLERANCIA = 0.022;

const normal = (codigo: string): string => codigo.trim().toUpperCase();

/** Encaja las cajas del PON (las de la ficha y las de los tramos) sobre el plano; null si no se puede. */
export const situar = (capas: CapasMunicipio, codigos: readonly string[], plano: Plano): Situacion | null => {
  const buscados = new Set(codigos.map(normal));
  const delPon = capas.ctos.filter((c) => buscados.has(c.codigo));
  const encaje = encajar(
    delPon.map((c) => c.p),
    plano.iconos,
    TOLERANCIA * Math.max(plano.ancho, plano.alto),
  );
  if (encaje === null) return null;
  const geo = (codigo: string): CtoCapa | undefined => delPon.find((c) => c.codigo === normal(codigo));
  return {
    parejas: encaje.parejas,
    cto: (codigo): Punto | null => {
      const c = geo(codigo);
      return c === undefined ? null : encaje.transformar(c.p);
    },
    ruta: (origen, destino): readonly Punto[] | null => {
      const [a, b] = [geo(origen), geo(destino)];
      if (a === undefined || b === undefined) return null;
      return (rutaEntre(capas.rutas, a.p, b.p) ?? [a.p, b.p]).map(encaje.transformar);
    },
  };
};
