import { describe, expect, it } from 'vitest';
import { dibujarAlzado, textoPlanta } from '../../src/din/alzado.js';
import { PLANTILLAS, yCentro, yFila } from '../../src/din/plantillas.js';
import { rellenarHoja } from '../../src/din/relleno.js';
import type { Din } from '../../src/din/tipos.js';
import { BLANCO, NEGRO, type Primitiva } from '../../src/pdf/primitivas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { din114680, planta, vertical } from './fabricas.js';

type Texto = Extract<Primitiva, { tipo: 'texto' }>;

const textosDe = (prims: readonly Primitiva[]): Texto[] => prims.flatMap((p) => (p.tipo === 'texto' ? [p] : []));
const textos = (prims: readonly Primitiva[]): string[] => textosDe(prims).map((t) => t.texto);
const buscar = (prims: readonly Primitiva[], texto: string): Texto | undefined => textosDe(prims).find((t) => t.texto === texto);

/** Cajas con X (CD o RITI): un cuadrado blanco con borde negro. */
const cajasConX = (prims: readonly Primitiva[]): Extract<Primitiva, { tipo: 'rect' }>[] =>
  prims.flatMap((p) => (p.tipo === 'rect' && p.relleno === BLANCO && p.borde === NEGRO ? [p] : []));

const DOS = PLANTILLAS[2];
const x = (indice: number): number => DOS.verticales[indice]?.x ?? NaN;

describe('rellenarHoja: solo lo que se escribe encima de la plantilla', () => {
  const prims = rellenarHoja(din114680(), medidorFijo);

  it('no vuelve a dibujar nada de la plantilla (título, leyenda, cajetín)', () => {
    expect(prims.every((p) => p.tipo === 'texto')).toBe(true);
    expect(textos(prims)).not.toContain('LEYENDA');
  });

  it('pone la comunidad en su raya y deja vacío el paréntesis', () => {
    const calle = buscar(prims, 'Avenida de Colón y Calle Greco');
    const numeros = buscar(prims, '10,6');
    expect(calle !== undefined && calle.x > 465 && calle.y > 60 && calle.y < 70).toBe(true);
    expect(numeros?.x).toBeGreaterThan(695);
  });

  it('rellena cada casilla del cajetín en su sitio', () => {
    const dentro = (texto: string, x0: number, x1: number, y0: number, y1: number): void => {
      const t = buscar(prims, texto);
      expect([texto, t !== undefined && t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1]).toEqual([texto, true]);
    };
    dentro('Abierto', 860, 1061, 669, 690);
    dentro('MontijoA1.2', 980, 1061, 704, 724);
    dentro('Badajoz', 790, 843, 724, 745);
    dentro('Montijo', 884, 942, 724, 745);
    dentro('Avenida de Colón 10 y Calle Greco 6', 790, 942, 745, 768);
    dentro('30', 968, 1061, 745, 768);
    dentro('RITI en garaje', 828, 1061, 768, 812);
  });

  it('escribe el código en la caja CTO de la plantilla, al lado del Riser que la cruza', () => {
    const cto = buscar(prims, '114680');
    const caja = DOS.cajaCto;
    expect(cto !== undefined && cto.x > x(1) && cto.x < caja.x + caja.ancho && cto.y > caja.y && cto.y < caja.y + caja.alto).toBe(true);
  });
});

describe('dibujarAlzado (con Riser) sobre la plantilla de 2 verticales', () => {
  const prims = dibujarAlzado(din114680(), medidorFijo);

  it('pone cada CD en el registro de su planta, con su X y su nombre', () => {
    const cajas = cajasConX(prims);
    const cd1 = cajas.find((c) => Math.abs(c.y + c.alto / 2 - yCentro(1)) < 0.1 && Math.abs(c.x + c.ancho / 2 - x(0)) < 0.1);
    expect(cd1).toBeDefined();
    expect(cajas).toHaveLength(5 + 1);
    expect(textos(prims)).toEqual(expect.arrayContaining(['CD1', 'CD2', 'CD3', 'CD4', 'CD5']));
    // La primera vertical pone los nombres a la izquierda y la segunda a la derecha, como la plantilla.
    expect(buscar(prims, 'CD1')?.x).toBeLessThan(x(0));
    expect(buscar(prims, 'CD4')?.x).toBeGreaterThan(x(1));
  });

  it('pone las viviendas de cada planta por fuera de cada vertical', () => {
    const p1 = textosDe(prims).filter((t) => t.texto === 'A,B,C,D,E' && t.y > yFila(1) && t.y < yFila(0));
    expect(p1.map((t) => t.x < x(0))).toEqual([true, false]);
    expect(p1.map((t) => t.x > x(1))).toEqual([false, true]);
    expect(textos(prims)).toEqual(expect.arrayContaining(['1 local', '2 locales']));
  });

  it('pone los datos de cada Riser encima del alzado', () => {
    expect(textos(prims)).toEqual(expect.arrayContaining(['R1', '35 m, 24 FO', 'Portal 10', 'R2', '71 m, 24 FO', 'Portal 6']));
    expect(buscar(prims, 'R2')?.y).toBeLessThan(yFila(10));
  });

  it('marca el RITI en el garaje con su X y los módulos', () => {
    expect(buscar(prims, 'RITI')?.y).toBeGreaterThan(yFila(-1));
    expect(textos(prims)).toEqual(expect.arrayContaining(['114680', '114469A']));
    const riti = cajasConX(prims).find((c) => c.y > yFila(-1));
    expect(riti).toBeDefined();
  });

  it('el Riser va del RITI a la CD más alta de cada vertical', () => {
    const gruesas = prims.filter((p) => p.tipo === 'linea' && p.grosor > 2);
    const arriba = (i: number): number =>
      Math.min(...gruesas.flatMap((p) => (p.tipo === 'linea' && p.x1 === x(i) && p.x2 === x(i) ? [p.y1, p.y2] : [])));
    expect(arriba(0)).toBeCloseTo(yCentro(3));
    expect(arriba(1)).toBeCloseTo(yCentro(2));
  });

  it('con el RITI en la planta baja lo pone encima de la caja de la CTO', () => {
    const baja = dibujarAlzado(din114680({ plantaCto: 0 }), medidorFijo);
    const riti = buscar(baja, 'RITI');
    expect(riti !== undefined && riti.y > yFila(0) && riti.y < DOS.cajaCto.y).toBe(true);
  });
});

describe('dibujarAlzado sobre la plantilla de 4 verticales', () => {
  it('usa las verticales de esa plantilla', () => {
    const cuatro: Din = din114680({ modelo: 4 });
    const cajas = cajasConX(dibujarAlzado(cuatro, medidorFijo));
    const x4 = PLANTILLAS[4].verticales.map((v) => v.x);
    expect(cajas.some((c) => Math.abs(c.x + c.ancho / 2 - (x4[1] ?? 0)) < 0.1)).toBe(true);
  });

  it('lo que no cabe en la plantilla no se dibuja (avisa calculos)', () => {
    const alto = din114680({
      verticales: [vertical({ plantas: Array.from({ length: 13 }, () => planta('A')), cds: [0, 12] })],
    });
    const lista = textosDe(dibujarAlzado(alto, medidorFijo));
    expect(lista.every((t) => t.y > yFila(10) - 60)).toBe(true);
    expect(lista.filter((t) => t.texto === 'A')).toHaveLength(11);
  });
});

describe('dibujarAlzado (a demanda)', () => {
  const din = din114680({
    tipo: 'demanda',
    cto: '115147',
    cajaDemanda: 'HTTB002',
    metrosDemanda: 17,
    plantaCto: 0,
    verticales: [vertical({ plantas: [planta(''), planta('A,B'), planta('A,B')], modulo: '' })],
  });
  const prims = dibujarAlzado(din, medidorFijo);

  it('pone la HTTB con su X en la planta baja de la primera vertical, sin CDs ni Riser', () => {
    const lista = textos(prims);
    expect(lista).toEqual(expect.arrayContaining(['A demanda', 'HTTB002', '115147', '17 m 12FO', 'A,B']));
    expect(lista.some((t) => /^(CD|R)\d/.test(t))).toBe(false);
    const [httb] = cajasConX(prims);
    expect(httb !== undefined && Math.abs(httb.x + httb.ancho / 2 - x(0)) < 0.1 && httb.y > yFila(0)).toBe(true);
  });

  it('sin metros de acometida no los escribe', () => {
    expect(textos(dibujarAlzado({ ...din, metrosDemanda: 0 }, medidorFijo)).some((t) => t.endsWith('12FO'))).toBe(false);
  });
});

describe('detalles del alzado', () => {
  it('escribe las viviendas y locales de cada planta', () => {
    expect(textoPlanta(planta('A,B'))).toBe('A,B');
    expect(textoPlanta(planta('', 1))).toBe('1 local');
    expect(textoPlanta(planta('A,B', 2))).toBe('A,B + 2 locales');
  });

  it('un Riser sin portal, sin módulo y sin CDs no pone esos rótulos ni la tirada', () => {
    const din = din114680({ verticales: [vertical({ portal: '', modulo: '', plantas: [planta('A'), planta('')], cds: [] })] });
    const prims = dibujarAlzado(din, medidorFijo);
    const lista = textos(prims);
    expect(lista).toContain('R1');
    expect(lista.some((t) => t.startsWith('Portal') || t.startsWith('Módulo') || t.startsWith('CD'))).toBe(false);
    expect(prims.some((p) => p.tipo === 'linea' && p.grosor > 2)).toBe(false);
  });

  it('dos CD en la misma planta se ponen una al lado de la otra', () => {
    const din = din114680({ verticales: [vertical({ plantas: [planta(''), planta('A,B,C,D,E,F,G,H,I,J')], cds: [1, 1] })] });
    const cajas = cajasConX(dibujarAlzado(din, medidorFijo)).filter((c) => c.y < yFila(0));
    expect(new Set(cajas.map((c) => c.x)).size).toBe(2);
  });
});
