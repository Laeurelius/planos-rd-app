import { describe, expect, it } from 'vitest';
import { PLANTILLAS } from '../../src/asbuilt/plantilla.js';
import type { Marca } from '../../src/dominio/tipos.js';
import { AZUL_DIGI, NARANJA } from '../../src/pdf/primitivas.js';
import { aPuntoPdf, capasPlano } from '../../src/ui/plano/capas.js';
import { ESTADO_INICIAL } from '../../src/ui/plano/herramientas.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { proyecto } from './fabricas.js';

const equis: Marca = { tipo: 'noViable', id: 'x1', pos: { x: 50, y: 50 } };
const nota: Marca = { tipo: 'nota', id: 'n1', texto: 'Hola', pos: { x: 10, y: 10 }, flecha: null };
const caja: Marca = { tipo: 'cajaFachada', id: 'z1', pos: { x: 90, y: 90 } };
const salida: Marca = { tipo: 'salidaLateral', id: 'b1', pos: { x: 120, y: 90 } };
const p = proyecto({ tramos: [tramo({ id: 'a', fach: 162 })], marcas: [equis, nota, caja, salida] });

const textos = (prims: ReturnType<typeof capasPlano>): string[] => prims.flatMap((x) => (x.tipo === 'texto' ? [x.texto] : []));

describe('aPuntoPdf', () => {
  it('pasa de píxeles de pantalla a puntos del PDF', () => {
    const caja = { left: 10, top: 20, width: 421, height: 297.5 };
    expect(aPuntoPdf({ x: 110, y: 70 }, caja, { ancho: 842, alto: 595 }).x).toBe(200);
    expect(aPuntoPdf({ x: 110, y: 70 }, caja, { ancho: 842, alto: 595 }).y).toBeCloseTo(100);
  });
});

describe('capasPlano', () => {
  it('incluye las marcas y, si se conoce la plantilla, la tabla', () => {
    expect(textos(capasPlano(p, ESTADO_INICIAL, medidorFijo, PLANTILLAS.H))).toContain('162 m 12FO');
    expect(textos(capasPlano(p, ESTADO_INICIAL, medidorFijo, null))).toEqual(['Hola', 'B']);
  });

  it('pinta el tramo embridado a medio dibujar', () => {
    const trazo = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    const prims = capasPlano(proyecto(), { ...ESTADO_INICIAL, trazo }, medidorFijo, null);
    expect(prims.filter((x) => x.tipo === 'linea' && x.discontinua && x.color === NARANJA)).toHaveLength(1);
    expect(prims.filter((x) => x.tipo === 'rect')).toHaveLength(2);
  });

  it('recuadra en azul la marca elegida', () => {
    const azules = (seleccion: string | null): number =>
      capasPlano(p, { ...ESTADO_INICIAL, seleccion }, medidorFijo, null).filter((x) => x.tipo === 'rect' && x.borde === AZUL_DIGI)
        .length;
    expect(azules('x1')).toBe(1);
    expect(azules('n1')).toBe(1);
    expect(azules('z1')).toBe(1);
    expect(azules('b1')).toBe(1);
    expect(azules('zz')).toBe(0);
    expect(azules(null)).toBe(0);
  });

  it('no recuadra una etiqueta cuyo tramo ya no existe', () => {
    const huerfana: Marca = { tipo: 'etiqueta', id: 'et-z', tramoId: 'z', pos: { x: 0, y: 0 }, flecha: null };
    const prims = capasPlano(proyecto({ marcas: [huerfana] }), { ...ESTADO_INICIAL, seleccion: 'et-z' }, medidorFijo, null);
    expect(prims).toEqual([]);
  });
});
