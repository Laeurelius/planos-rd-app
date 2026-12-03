import { conEdificios } from './edificios.js';
import { capasProvincia } from './mapinfo/municipio.js';
import { leerTabla, type Elemento } from './mapinfo/tabla.js';
import type { CapasMunicipio } from './tipos.js';
import { leerCapas } from './validar.js';
import { leerZip, NO_ES_ZIP, type EntradaZip } from './zip.js';

/** Las tres capas de QField que usa la app (cajas, cable y zonas de PON). */
const TABLAS = { spliter: 'SPLITER_PROYECTO', fo: 'FO_PROYECTO', zonas: 'ZONA_PON_PROIECT' } as const;
const PARTES = ['DAT', 'MAP', 'ID'] as const;

const NADA =
  'En el .zip no están las capas de QField (SPLITER_PROYECTO, FO_PROYECTO, ZONA_PON_PROIECT) ni un archivo de capas .json';

/** Nombre sin carpetas (Windows las separa con \): "CAPAS\fo_proyecto_Badajoz.dat" → "fo_proyecto_Badajoz.dat". */
const sinCarpetas = (nombre: string): string => nombre.split(/[\\/]/).at(-1) ?? '';

const base = (nombre: string): string => sinCarpetas(nombre).toUpperCase();

const texto = async (e: EntradaZip): Promise<string> => new TextDecoder().decode(await e.leer());

/** La provincia sale del nombre de las capas: SPLITER_PROYECTO_Badajoz.DAT → Badajoz. */
const provinciaDe = (entradas: readonly EntradaZip[]): string | null => {
  const spliter = entradas.map((e) => /^SPLITER_PROYECTO_(.+)\.DAT$/i.exec(sinCarpetas(e.nombre))).find((m) => m !== null);
  return spliter?.[1] ?? null;
};

const leerDeQfield = async (entradas: readonly EntradaZip[], provincia: string, hoy: string): Promise<CapasMunicipio> => {
  const buscar = async (tabla: string, parte: string): Promise<Uint8Array> => {
    const nombre = `${tabla}_${provincia}.${parte}`;
    const e = entradas.find((x) => base(x.nombre) === nombre.toUpperCase());
    if (e === undefined) throw new Error(`En el .zip falta ${nombre}`);
    return e.leer();
  };
  const tabla = async (nombre: string): Promise<Elemento[]> => {
    const [dat, map, id] = await Promise.all(PARTES.map((p) => buscar(nombre, p)));
    return leerTabla({ dat: dat ?? new Uint8Array(), map: map ?? new Uint8Array(), id: id ?? new Uint8Array() });
  };
  const [spliter, fo, zonas] = await Promise.all([tabla(TABLAS.spliter), tabla(TABLAS.fo), tabla(TABLAS.zonas)]);
  const capas = capasProvincia({ spliter, fo, zonas }, provincia, hoy);
  // La de edificios es enorme: se lee a trozos y solo si viene (sin ella el DIN no se rellena solo).
  const edificios = entradas.find((x) => base(x.nombre) === `EDIFICIOS_${provincia}.DAT`.toUpperCase());
  return edificios === undefined ? capas : conEdificios(capas, await edificios.abrir());
};

const deZip = async (entradas: readonly EntradaZip[], hoy: string): Promise<CapasMunicipio> => {
  const json = entradas.find((e) => base(e.nombre).endsWith('.JSON'));
  if (json !== undefined) return leerCapas(await texto(json));
  const provincia = provinciaDe(entradas);
  if (provincia === null) throw new Error(NADA);
  return leerDeQfield(entradas, provincia, hoy);
};

/**
 * Capas desde lo que se elija en el móvil: el archivo de capas del PC (.json), ese mismo archivo
 * dentro de un .zip, o un .zip con las capas de QField tal cual (se recorta en el propio móvil).
 */
export const capasDeArchivo = async (archivo: Blob, hoy: string): Promise<CapasMunicipio> => {
  const entradas = await leerZip(archivo).catch((e: unknown) => {
    if (e instanceof Error && e.message === NO_ES_ZIP) return null;
    throw e;
  });
  return entradas === null ? leerCapas(await archivo.text()) : deZip(entradas, hoy);
};
