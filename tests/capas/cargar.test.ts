import { describe, expect, it } from 'vitest';
import { capasDeArchivo } from '../../src/capas/cargar.js';
import { ERROR_CAPAS } from '../../src/capas/validar.js';
import { texto, zip, type Entrada } from './construirZip.js';
import { BLOQUE, bloque, bytes, cabeceraMap, dbf, ids, unir } from './mapinfo/construir.js';

const CAPAS = { version: 1, municipio: 'MONTIJO', generado: 'ayer', zonas: [], ctos: [], rutas: [] };
const json = JSON.stringify(CAPAS);

/** Una tabla MapInfo con un solo objeto en el primer bloque (o sin ninguno). */
const tabla = (nombre: string, campos: readonly (readonly [string, number])[], fila: readonly string[] | null, objeto: readonly number[]): Entrada[] => [
  { nombre: `CAPAS/${nombre}_Badajoz.DAT`, datos: dbf(campos, fila === null ? [] : [fila]) },
  { nombre: `CAPAS/${nombre}_Badajoz.MAP`, datos: unir(cabeceraMap(), bloque(2, objeto)) },
  { nombre: `CAPAS/${nombre}_Badajoz.ID`, datos: fila === null ? ids() : ids(BLOQUE + 20) },
];

const zona = bytes([0x0e, 'i8'], [1, 'i32'], [0, 'i32'], [0, 'i32'], [1, 'i16'], [0, 'i32'], [0, 'i32'], [0, 'i32'], [0, 'i32'], [10000, 'i32'], [10000, 'i32']);
const punto = bytes([0x02, 'i8'], [1, 'i32'], [5000, 'i32'], [5000, 'i32']);

const QFIELD = [
  ...tabla('ZONA_PON_PROIECT', [['PON', 16]], ['MONTIJOA1.2'], zona),
  ...tabla('SPLITER_PROYECTO', [['UBICACION', 8], ['NIVEL', 4]], ['115329', 'SN2'], punto),
  ...tabla('FO_PROYECTO', [['X', 1]], null, []),
  { nombre: 'CAPAS/EDIFICIOS_Badajoz.DAT', datos: dbf([['NOMBRE_VIA', 10], ['NR_VIA', 4], ['HOGARES_CO', 4], ['CTO', 16]], [['GRECO', '6', '11', '233-06-115329']]) },
  { nombre: 'CAPAS/EDIFICIOS_Badajoz.MAP', datos: texto('la geometría no hace falta') },
];

describe('capasDeArchivo', () => {
  it('lee el archivo de capas generado en el PC, suelto o dentro de un .zip', async () => {
    expect(await capasDeArchivo(new Blob([json]), 'hoy')).toEqual(CAPAS);
    expect(await capasDeArchivo(zip([{ nombre: 'capas-MONTIJO.json', datos: texto(json) }]), 'hoy')).toEqual(CAPAS);
  });

  it('con un .zip de las capas de QField saca toda la provincia en el propio móvil', async () => {
    const c = await capasDeArchivo(zip(QFIELD), '2026-12-03');
    expect(c).toMatchObject({ municipio: 'BADAJOZ', generado: '2026-12-03', rutas: [] });
    expect(c.zonas.map((z) => z.pon)).toEqual(['MONTIJOA1.2']);
    expect(c.ctos).toEqual([{ codigo: '115329', nivel: 'SN2', p: { x: 50, y: 50 } }]);
    expect(c.edificios).toEqual([{ cto: '115329', via: 'GRECO', numero: '6', uuii: 11, tipo: '', pon: '' }]);
  });

  it('sin la capa de edificios también vale (solo que el DIN no se rellena solo)', async () => {
    const c = await capasDeArchivo(zip(QFIELD.filter((e) => !e.nombre.includes('EDIFICIOS'))), 'hoy');
    expect(c.edificios).toBeUndefined();
  });

  it('también con el .zip que hace Windows, que separa las carpetas con \\', async () => {
    const windows = QFIELD.map((e) => ({ ...e, nombre: e.nombre.replace('/', '\\') }));
    expect((await capasDeArchivo(zip(windows), 'hoy')).zonas).toHaveLength(1);
  });

  it('dice qué capas faltan en el .zip', async () => {
    const sinFo = QFIELD.filter((e) => !e.nombre.includes('FO_PROYECTO_Badajoz.MAP'));
    await expect(capasDeArchivo(zip(sinFo), 'hoy')).rejects.toThrow('En el .zip falta FO_PROYECTO_Badajoz.MAP');
    await expect(capasDeArchivo(zip([{ nombre: 'otra.txt', datos: texto('x') }]), 'hoy')).rejects.toThrow(
      'En el .zip no están las capas de QField (SPLITER_PROYECTO, FO_PROYECTO, ZONA_PON_PROIECT) ni un archivo de capas .json',
    );
  });

  it('si no es ni .zip ni archivo de capas, lo dice', async () => {
    await expect(capasDeArchivo(new Blob(['hola']), 'hoy')).rejects.toThrow(ERROR_CAPAS);
  });
});
