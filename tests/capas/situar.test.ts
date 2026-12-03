import { describe, expect, it } from 'vitest';
import { situar } from '../../src/capas/situar.js';
import type { CapasMunicipio } from '../../src/capas/tipos.js';
import type { Situacion } from '../../src/capas/situar.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });

/** Plano de 842×595 donde 1 m de la capa son 2 puntos, con el norte arriba. */
const enPlano = (q: { x: number; y: number }): { x: number; y: number } => p(100 + 2 * (q.x - 1000), 500 - 2 * (q.y - 2000));

const CAJAS = [
  ['A', p(1000, 2000)],
  ['B', p(1100, 2000)],
  ['C', p(1100, 2150)],
  ['D', p(1030, 2100)],
  ['E', p(1200, 2050)],
] as const;

const CAPAS: CapasMunicipio = {
  version: 1,
  municipio: 'MONTIJO',
  generado: 'hoy',
  zonas: [],
  ctos: [...CAJAS.map(([codigo, q]) => ({ codigo, nivel: 'SN2', p: q })), { codigo: 'OTRA', nivel: 'SN2', p: p(5000, 5000) }],
  rutas: [[p(1000, 2000), p(1050, 2000), p(1100, 2000)]],
};

const PLANO = { ancho: 842, alto: 595, iconos: CAJAS.map(([, q]) => enPlano(q)) };

describe('situar', () => {
  const situada = situar(CAPAS, ['a', 'B', 'C', 'D', 'E', 'NUEVA 1'], PLANO);
  if (situada === null) throw new Error('sin situar');
  const s: Situacion = situada;

  it('sitúa las cajas del PON sobre sus iconos', () => {
    expect(s.parejas).toBe(5);
    const c = s.cto('c');
    expect(c?.x).toBeCloseTo(300, 6);
    expect(c?.y).toBeCloseTo(200, 6);
    expect(s.cto('NUEVA 1')).toBeNull();
    expect(s.cto('OTRA')).toBeNull();
  });

  it('sigue la ruta de la capa o, si no la hay, va en recta', () => {
    expect(s.ruta('A', 'B')?.map((q) => Math.round(q.x))).toEqual([100, 100, 200, 300, 300]);
    expect(s.ruta('B', 'C')?.length).toBe(2);
    expect(s.ruta('A', 'NUEVA 1')).toBeNull();
    expect(s.ruta('NUEVA 1', 'A')).toBeNull();
  });

  it('sin cajas suficientes en el plano no se sitúa nada', () => {
    expect(situar(CAPAS, ['A', 'B'], PLANO)).toBeNull();
  });
});
