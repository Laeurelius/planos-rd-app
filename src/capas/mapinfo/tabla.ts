import { leerDbf, type Fila } from './dbf.js';
import { geometria, leerCabecera, type Geometria } from './mapa.js';

/** Los tres archivos de una tabla MapInfo enlazada. */
export interface ArchivosTabla {
  readonly dat: Uint8Array;
  readonly map: Uint8Array;
  readonly id: Uint8Array;
}

export interface Elemento {
  readonly fila: Fila;
  readonly geom: Geometria | null;
}

export const leerTabla = ({ dat, map, id }: ArchivosTabla): Elemento[] => {
  const cabecera = leerCabecera(map);
  const indice = new DataView(id.buffer, id.byteOffset, id.byteLength);
  return leerDbf(dat).map((fila, i) => ({
    fila,
    geom: 4 * i + 4 <= id.byteLength ? geometria(map, cabecera, indice.getInt32(4 * i, true)) : null,
  }));
};
