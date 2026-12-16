import { degrees, PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { cargarFuentes, dibujarEnVista, dibujarPrimitivas, limpiarTexto, medidorDe } from '../../src/pdf/dibujar.js';
import { circulo, flecha, NEGRO, rect, ROJO, type Primitiva } from '../../src/pdf/primitivas.js';
import { leerTextos } from './leer.js';

describe('limpiarTexto', () => {
  it('deja acentos, eñes y comillas españolas', () => {
    expect(limpiarTexto('Coruña, «Colón» – 1º €')).toBe('Coruña, «Colón» – 1º €');
  });

  it('cambia lo que la fuente no sabe escribir', () => {
    expect(limpiarTexto('→ ≥ 😀')).toBe('? ? ?');
  });
});

describe('dibujarPrimitivas', () => {
  it('escribe textos donde se le dice (origen arriba a la izquierda) y dibuja líneas y cajas', async () => {
    const doc = await PDFDocument.create();
    const pagina = doc.addPage([400, 300]);
    const fuentes = await cargarFuentes(doc);
    const prims: Primitiva[] = [
      { tipo: 'texto', x: 50, y: 40, texto: 'Calle Coruña', tam: 10, color: NEGRO, negrita: false },
      { tipo: 'texto', x: 50, y: 80, texto: 'CD1 → ok', tam: 10, color: ROJO, negrita: true },
      rect({ x: 10, y: 10, ancho: 20, alto: 20 }, ROJO, NEGRO),
      rect({ x: 40, y: 10, ancho: 20, alto: 20 }, null, null),
      ...flecha({ x: 0, y: 0 }, { x: 100, y: 100 }, NEGRO),
      { tipo: 'linea', x1: 0, y1: 0, x2: 10, y2: 0, grosor: 1, color: NEGRO, discontinua: true },
      circulo({ x: 200, y: 100 }, 6, ROJO, NEGRO),
      circulo({ x: 220, y: 100 }, 6, null, null),
    ];
    dibujarPrimitivas(pagina, prims, fuentes);
    const textos = await leerTextos(await doc.save());
    expect(textos.map((t) => t.texto)).toEqual(['Calle Coruña', 'CD1 ? ok']);
    expect(textos[0]?.x).toBeCloseTo(50, 0);
    expect(textos[0]?.y).toBeCloseTo(40, 0);
  });
});

describe('dibujarEnVista', () => {
  /** Una hoja vertical de 300×500 girada: se ve apaisada (500×300) o del revés. */
  const enHojaGirada = async (giro: number): Promise<number[]> => {
    const doc = await PDFDocument.create();
    const pagina = doc.addPage([300, 500]);
    pagina.setRotation(degrees(giro));
    dibujarEnVista(pagina, [{ tipo: 'texto', x: 60, y: 40, texto: 'CTO', tam: 10, color: NEGRO, negrita: false }], await cargarFuentes(doc));
    const [t] = await leerTextos(await doc.save());
    return t === undefined ? [] : [Math.round(t.x), Math.round(t.y)];
  };

  it('escribe donde se ve en la hoja, esté girada o no (las plantillas DIN están giradas 270°)', async () => {
    for (const giro of [0, 90, 180, 270]) {
      expect([giro, ...(await enHojaGirada(giro))]).toEqual([giro, 60, 40]);
    }
  });
});

describe('medidorDe', () => {
  it('mide con la fuente normal o la negrita', async () => {
    const fuentes = await cargarFuentes(await PDFDocument.create());
    const medir = medidorDe(fuentes);
    expect(medir('tttt', 10, true)).toBeGreaterThan(medir('tttt', 10, false));
    expect(medir('→', 10, false)).toBe(medir('?', 10, false));
  });
});
