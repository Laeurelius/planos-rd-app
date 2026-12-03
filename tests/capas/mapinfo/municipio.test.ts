import { describe, expect, it } from 'vitest';
import { capasMunicipio, capasProvincia, type TablasProvincia } from '../../../src/capas/mapinfo/municipio.js';
import { leerTabla, type Elemento } from '../../../src/capas/mapinfo/tabla.js';
import { BLOQUE, bloque, bytes, cabeceraMap, dbf, ids, unir } from './construir.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });
const zona = (pon: string, x: number): Elemento => ({ fila: { PON: pon }, geom: { tipo: 'caja', min: p(x, 0), max: p(x + 100, 100) } });
const cto = (codigo: string, x: number, nivel = 'SN2'): Elemento => ({ fila: { UBICACION: codigo, NIVEL: nivel }, geom: { tipo: 'punto', p: p(x, 50) } });
const ruta = (...xs: number[]): Elemento => ({ fila: {}, geom: { tipo: 'linea', puntos: xs.map((x) => p(x, 50.04)) } });

const TABLAS: TablasProvincia = {
  zonas: [zona('MONTIJOA1.2', 0), zona('montijoa2.1', 100), zona('BADAJOZA1', 5000), { fila: {}, geom: null }],
  spliter: [cto('115329', 10), cto('115329', 11), cto('01e4991', 250, 'SN3'), { fila: { UBICACION: 'SINNIVEL' }, geom: { tipo: 'punto', p: p(60, 50) } }, cto('LEJOS', 900), cto('', 20), { fila: {}, geom: null }],
  fo: [ruta(10, 250), ruta(-30, -10), ruta(900, 950), { fila: {}, geom: null }],
};

describe('capasMunicipio', () => {
  it('se queda con las zonas, cajas y rutas del municipio (con un margen alrededor)', () => {
    expect(capasMunicipio(TABLAS, 'Montijo', '2026-12-02')).toEqual({
      version: 1,
      municipio: 'MONTIJO',
      generado: '2026-12-02',
      zonas: [
        { pon: 'MONTIJOA1.2', min: p(0, 0), max: p(100, 100) },
        { pon: 'MONTIJOA2.1', min: p(100, 0), max: p(200, 100) },
      ],
      ctos: [
        { codigo: '115329', nivel: 'SN2', p: p(10, 50) },
        { codigo: '01E4991', nivel: 'SN3', p: p(250, 50) },
        { codigo: 'SINNIVEL', nivel: '', p: p(60, 50) },
      ],
      rutas: [
        [p(10, 50), p(250, 50)],
        [p(-30, 50), p(-10, 50)],
      ],
    });
  });

  it('avisa si no hay ningún PON del municipio', () => {
    expect(() => capasMunicipio(TABLAS, 'Merida', 'hoy')).toThrow('No hay zonas PON que empiecen por MERIDA');
  });
});

describe('capasProvincia', () => {
  it('junta todos los municipios de la provincia en un solo archivo', () => {
    const c = capasProvincia(TABLAS, 'Badajoz', '2026-12-03');
    expect(c.municipio).toBe('BADAJOZ');
    expect(c.zonas.map((z) => z.pon)).toEqual(['MONTIJOA1.2', 'MONTIJOA2.1', 'BADAJOZA1']);
    expect(c.ctos.map((x) => x.codigo)).toEqual(['115329', '01E4991', 'SINNIVEL', 'LEJOS']);
    expect(c.rutas).toHaveLength(3);
  });
});

describe('leerTabla', () => {
  it('junta cada fila con su objeto del mapa; sin entrada en el índice no hay objeto', () => {
    const map = unir(cabeceraMap(), bloque(2, bytes([0x02, 'i8'], [1, 'i32'], [500, 'i32'], [300, 'i32'])));
    const dat = dbf([['UBICACION', 8]], [['115329'], ['SUELTA']]);
    expect(leerTabla({ dat, map, id: ids(BLOQUE + 20) })).toEqual([
      { fila: { UBICACION: '115329' }, geom: { tipo: 'punto', p: p(5, 3) } },
      { fila: { UBICACION: 'SUELTA' }, geom: null },
    ]);
  });
});
