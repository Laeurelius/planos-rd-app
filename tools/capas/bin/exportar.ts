/**
 * Genera el archivo de capas para la app, desde las capas MapInfo de QField.
 * Uso: npm run capas -- [municipio] [carpeta de capas] [provincia]
 *   npm run capas                →  toda la provincia: datos/capas/capas-BADAJOZ.json
 *   npm run capas -- Montijo     →  solo ese municipio: datos/capas/capas-MONTIJO.json
 * Sin tests propios: solo lee y escribe archivos; la lógica está en tools/capas (con tests).
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { conEdificios } from '../../../src/capas/edificios.js';
import { capasMunicipio, capasProvincia } from '../../../src/capas/mapinfo/municipio.js';
import { leerTabla } from '../../../src/capas/mapinfo/tabla.js';

const [municipio = '', carpeta = 'datos/Badajoz/CAPAS', provincia = 'Badajoz'] = process.argv.slice(2);

const tabla = (nombre: string): ReturnType<typeof leerTabla> => {
  const base = join(carpeta, `${nombre}_${provincia}`);
  const leer = (ext: string): Uint8Array => new Uint8Array(readFileSync(`${base}.${ext}`));
  return leerTabla({ dat: leer('DAT'), map: leer('MAP'), id: leer('ID') });
};

const tablas = { spliter: tabla('SPLITER_PROYECTO'), fo: tabla('FO_PROYECTO'), zonas: tabla('ZONA_PON_PROIECT') };
const hoy = new Date().toISOString().slice(0, 10);
const recortadas = municipio === '' ? capasProvincia(tablas, provincia, hoy) : capasMunicipio(tablas, municipio, hoy);
const edificios = join(carpeta, `EDIFICIOS_${provincia}.DAT`);
const capas = existsSync(edificios)
  ? await conEdificios(recortadas, Readable.toWeb(createReadStream(edificios)) as ReadableStream<Uint8Array>)
  : recortadas;
mkdirSync('datos/capas', { recursive: true });
const salida = `datos/capas/capas-${capas.municipio}.json`;
writeFileSync(salida, JSON.stringify(capas));
const cuenta = `${String(capas.zonas.length)} PON, ${String(capas.ctos.length)} cajas, ${String(capas.rutas.length)} rutas`;
process.stdout.write(`${salida}: ${cuenta}, ${String(capas.edificios?.length ?? 0)} edificios\n`);
