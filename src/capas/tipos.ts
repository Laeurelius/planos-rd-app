import type { Punto } from '../dominio/tipos.js';

/** Coordenadas en metros (UTM 30N, EPSG:32630), como en las capas de QField. */
export interface CtoCapa {
  readonly codigo: string;
  readonly nivel: string;
  readonly p: Punto;
}

export interface ZonaPon {
  readonly pon: string;
  readonly min: Punto;
  readonly max: Punto;
}

/** Un edificio de la capa EDIFICIOS, con la CTO a la que va (para rellenar el DIN). */
export interface EdificioCapa {
  /** Código de la CTO: "114680". */
  readonly cto: string;
  /** "AVENIDA COLON". */
  readonly via: string;
  /** "10", o con bloque y portal: "10 BL 2 PORTAL B". */
  readonly numero: string;
  /** Hogares del edificio según replanteo. */
  readonly uuii: number;
  /** FACHADA, INTERIOR, POSTE... */
  readonly tipo: string;
  readonly pon: string;
}

/** Lo que la app necesita de las capas de replanteo de un municipio (se genera en el PC). */
export interface CapasMunicipio {
  readonly version: 1;
  readonly municipio: string;
  readonly generado: string;
  readonly zonas: readonly ZonaPon[];
  readonly ctos: readonly CtoCapa[];
  readonly rutas: readonly (readonly Punto[])[];
  /** Edificios de las CTO (las capas viejas no los traen). */
  readonly edificios?: readonly EdificioCapa[];
}
