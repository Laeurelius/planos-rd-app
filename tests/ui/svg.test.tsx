// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { crearMedidor } from '../../src/pdf/dibujar.js';
import { circulo, NARANJA, NEGRO, rect, ROJO, VERDE, type Primitiva } from '../../src/pdf/primitivas.js';
import { colorCss, PrimitivasSvg } from '../../src/ui/Svg.js';
import { enesimo } from './fabricas.js';

afterEach(cleanup);

describe('colorCss', () => {
  it('pasa el color del PDF a CSS', () => {
    expect(colorCss(NARANJA)).toBe('rgb(255 128 0)');
    expect(colorCss(null)).toBe('none');
  });
});

describe('PrimitivasSvg', () => {
  it('pinta textos, líneas y cajas', () => {
    const prims: Primitiva[] = [
      { tipo: 'texto', x: 5, y: 9, texto: 'T1-162 m', tam: 7, color: ROJO, negrita: true },
      { tipo: 'texto', x: 5, y: 19, texto: 'normal', tam: 7, color: NEGRO, negrita: false },
      { tipo: 'linea', x1: 0, y1: 1, x2: 2, y2: 3, grosor: 3, color: NARANJA, discontinua: true },
      { tipo: 'linea', x1: 0, y1: 1, x2: 2, y2: 3, grosor: 1, color: NEGRO, discontinua: false },
      rect({ x: 1, y: 2, ancho: 3, alto: 4 }, null, NEGRO),
      circulo({ x: 10, y: 20 }, 6, VERDE, null),
    ];
    const { container } = render(
      <svg>
        <PrimitivasSvg prims={prims} />
      </svg>,
    );
    const el = (selector: string, i: number): Element => enesimo([...container.querySelectorAll(selector)], i);
    expect(el('text', 0).textContent).toBe('T1-162 m');
    expect(el('text', 0).getAttribute('font-weight')).toBe('bold');
    expect(el('text', 1).getAttribute('font-weight')).toBe('normal');
    expect(el('line', 0).getAttribute('stroke-dasharray')).toBe('7.2 4.8');
    expect(el('line', 1).getAttribute('stroke-dasharray')).toBeNull();
    expect(el('rect', 0).getAttribute('fill')).toBe('none');
    expect(el('circle', 0).getAttribute('r')).toBe('6');
    expect(el('circle', 0).getAttribute('stroke')).toBe('none');
    expect(el('rect', 0).getAttribute('stroke')).toBe('rgb(0 0 0)');
  });
});

describe('crearMedidor', () => {
  it('mide con la Helvetica de los PDF', async () => {
    const medir = await crearMedidor();
    expect(medir('M', 10, false)).toBeCloseTo(8.33, 2);
  });
});
