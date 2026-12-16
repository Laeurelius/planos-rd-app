import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { generarDin } from '../../src/din/generar.js';
import { PLANTILLAS } from '../../src/din/plantillas.js';
import { leerTextos } from '../pdf/leer.js';
import { textoNuevo } from '../../src/din/textos.js';
import { din114680 } from './fabricas.js';

const plantilla = (n: 2 | 4): Uint8Array => new Uint8Array(readFileSync(`src/din/plantillas/din-${String(n)}-verticales.pdf`));

describe('generarDin', () => {
  it('escribe encima de la plantilla original de DIGI, sin cambiarle el tamaño ni el giro', async () => {
    const pdf = await generarDin(din114680(), plantilla(2));
    const doc = await PDFDocument.load(pdf);
    const original = await PDFDocument.load(plantilla(2));
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual(original.getPage(0).getSize());
    expect(doc.getPage(0).getRotation()).toEqual(original.getPage(0).getRotation());
    expect(doc.getTitle()).toBe('DIN 114680 (10 y 6)');
  });

  it('cada texto sale donde se ve en la hoja apaisada (el código en el recuadro CTO)', async () => {
    const textos = await leerTextos(await generarDin(din114680(), plantilla(2)));
    expect(textos.map((t) => t.texto)).toEqual(expect.arrayContaining(['CD5', 'MontijoA1.2', 'RITI en garaje']));
    const caja = PLANTILLAS[2].cajaCto;
    const cto = textos.find((t) => t.texto === '114680' && t.y > caja.y && t.y < caja.y + caja.alto);
    expect(cto?.x).toBeGreaterThan(caja.x);
  });

  it('escribe también los textos libres que se han añadido encima', async () => {
    const libre = { ...textoNuevo('t', { x: 900, y: 100 }), texto: 'Hola DIGI\nSegunda', color: '#ff0000' };
    const textos = await leerTextos(await generarDin(din114680({ textos: [libre] }), plantilla(2)));
    expect(textos.map((t) => t.texto)).toEqual(expect.arrayContaining(['Hola DIGI', 'Segunda']));
  });

  it('con la plantilla de 4 verticales también', async () => {
    const textos = await leerTextos(await generarDin(din114680({ modelo: 4 }), plantilla(4)));
    expect(textos.map((t) => t.texto)).toContain('CD1');
  });
});
