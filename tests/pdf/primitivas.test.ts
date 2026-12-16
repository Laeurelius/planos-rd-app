import { describe, expect, it } from 'vitest';
import { flecha, textoEnCaja, trazos, type Primitiva } from '../../src/pdf/primitivas.js';
import { medidorFijo } from './medidor.js';

const textos = (prims: readonly Primitiva[]): string[] =>
  prims.flatMap((p) => (p.tipo === 'texto' ? [p.texto] : []));

describe('textoEnCaja', () => {
  const caja = { x: 10, y: 100, ancho: 40, alto: 10 };

  it('centra en vertical una línea que cabe, con el tamaño máximo', () => {
    const [p] = textoEnCaja(caja, '162', { tamMax: 8, medidor: medidorFijo });
    expect(p).toMatchObject({ tipo: 'texto', texto: '162', tam: 8, x: 11 });
    expect(p?.tipo === 'texto' ? p.y : 0).toBeCloseTo(100 + 5 + 8 * 0.35, 5);
  });

  it('reduce la letra si la línea no cabe a lo ancho', () => {
    const [p] = textoEnCaja(caja, 'Todas menos 115436', { tamMax: 8, medidor: medidorFijo });
    expect(p?.tipo === 'texto' ? p.tam : 0).toBeLessThan(8);
  });

  it('parte en líneas el texto largo y respeta los saltos de línea', () => {
    const grande = { x: 0, y: 0, ancho: 40, alto: 60 };
    const res = textoEnCaja(grande, 'uno dos tres cuatro\ncinco', { tamMax: 6, medidor: medidorFijo, multilinea: true });
    expect(textos(res)).toEqual(['uno dos tres', 'cuatro', 'cinco']);
  });

  it('no baja de 3 puntos aunque no quepa', () => {
    const res = textoEnCaja({ x: 0, y: 0, ancho: 1, alto: 1 }, 'muy largo', { tamMax: 8, medidor: medidorFijo });
    expect(res.every((p) => p.tipo === 'texto' && p.tam === 3)).toBe(true);
  });

  it('pasa el color y la negrita', () => {
    const [p] = textoEnCaja(caja, 'x', { tamMax: 8, medidor: medidorFijo, color: [1, 0, 0], negrita: true });
    expect(p).toMatchObject({ color: [1, 0, 0], negrita: true });
  });
});

describe('flecha', () => {
  it('dibuja el palo y las dos alas de la punta', () => {
    const res = flecha({ x: 0, y: 0 }, { x: 10, y: 0 }, [0, 0, 0]);
    expect(res).toHaveLength(3);
    expect(res[0]).toMatchObject({ tipo: 'linea', x1: 0, y1: 0, x2: 10, y2: 0 });
    const ala = res[1];
    expect(ala?.tipo === 'linea' ? ala.x2 : 0).toBeLessThan(10);
  });
});

describe('textoEnCaja (no cabe)', () => {
  it('si no cabe ni con la letra más pequeña, la deja en el mínimo', () => {
    const [t] = textoEnCaja({ x: 0, y: 0, ancho: 4, alto: 2 }, 'Texto muy largo', { tamMax: 8, medidor: medidorFijo, multilinea: true });
    expect(t).toMatchObject({ tam: 3, texto: 'Texto muy largo' });
  });
});

describe('trazos de una línea discontinua', () => {
  it('se alargan con el grosor, para que la gruesa no parezca de puntos', () => {
    expect(trazos(1)).toEqual([3, 2]);
    expect(trazos(2.5)).toEqual([6, 4]);
  });
});
