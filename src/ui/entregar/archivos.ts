import type { Proyecto } from '../../app/proyecto.js';
import { generarAsBuilt } from '../../asbuilt/generar.js';
import { avisosDin, nombreArchivoDin } from '../../din/calculos.js';
import { generarDin } from '../../din/generar.js';
import type { BytesPlantilla } from '../../din/plantillas.js';
import { avisosObra } from '../../dominio/validacion.js';

export interface Archivo {
  readonly nombre: string;
  readonly bytes: Uint8Array;
}

export const AVISO_SIN_PLANO = 'Falta cargar el plano vacío del encargado';

export const nombreAsBuilt = (p: Proyecto): string => (p.ficha.pon === '' ? 'ASBUILT.pdf' : `ASBUILT ${p.ficha.pon}.pdf`);

export const asBuilt = async (p: Proyecto, plano: Uint8Array): Promise<Archivo> => ({
  nombre: nombreAsBuilt(p),
  bytes: await generarAsBuilt(plano, p),
});

export const din = async (d: Proyecto['dins'][number], plantillas: BytesPlantilla): Promise<Archivo> => ({
  nombre: nombreArchivoDin(d),
  bytes: await generarDin(d, await plantillas(d.modelo)),
});

/** Todo lo que se entrega del PON: el AS-BUILT (si hay plano) y un PDF por DIN. */
export const archivosDeEntrega = async (p: Proyecto, plano: Uint8Array | null, plantillas: BytesPlantilla): Promise<Archivo[]> => [
  ...(plano === null ? [] : [await asBuilt(p, plano)]),
  ...(await Promise.all(p.dins.map((d) => din(d, plantillas)))),
];

export const avisosEntrega = (p: Proyecto, plano: Uint8Array | null): string[] => [
  ...(plano === null ? [AVISO_SIN_PLANO] : []),
  ...avisosObra(p.tramos, p.ctos),
  ...p.dins.flatMap((d) => avisosDin(d).map((a) => `DIN ${nombreArchivoDin(d)}: ${a}`)),
];
