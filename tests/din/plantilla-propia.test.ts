import { degrees, PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { avisosDin, rellenaDatos } from '../../src/din/calculos.js';
import { errorPlantilla, generarDin } from '../../src/din/generar.js';
import { textoNuevo } from '../../src/din/textos.js';
import type { PlantillaPropia } from '../../src/din/tipos.js';
import { leerTextos } from '../pdf/leer.js';
import { din114680 } from './fabricas.js';

const propia = (relleno: boolean): PlantillaPropia => ({ id: 'pl', nombre: 'encargado.pdf', relleno });

const hoja = async (giro = 0, tamano: [number, number] = [600, 400]): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  doc.addPage(tamano).setRotation(degrees(giro));
  return doc.save();
};

describe('plantilla DIN subida por la brigada', () => {
  const libre = { ...textoNuevo('t', { x: 50, y: 60 }), texto: 'Escrito a mano' };

  it('solo lleva encima lo que se escribe a mano, y en su sitio', async () => {
    const textos = await leerTextos(await generarDin(din114680({ plantilla: propia(false), textos: [libre] }), await hoja()));
    expect(textos.map((t) => t.texto)).toEqual(['Escrito a mano']);
    expect(textos[0]?.x).toBeCloseTo(50, 0);
  });

  it('con el relleno puesto lleva también los datos del edificio', async () => {
    const textos = await leerTextos(await generarDin(din114680({ plantilla: propia(true), textos: [libre] }), await hoja(0, [1191, 842])));
    expect(textos.map((t) => t.texto)).toEqual(expect.arrayContaining(['Escrito a mano', 'CD5']));
  });

  it('sin el relleno no avisa de los datos que faltan, solo de la CTO, que da nombre al archivo', () => {
    expect(rellenaDatos(din114680())).toBe(true);
    expect(rellenaDatos(din114680({ plantilla: propia(true) }))).toBe(true);
    expect(rellenaDatos(din114680({ plantilla: propia(false) }))).toBe(false);
    const vacio = din114680({ tipo: 'demanda', cto: '' });
    expect(avisosDin(vacio)).toEqual(['Falta el código de la CTO', 'Faltan los metros de la acometida']);
    expect(avisosDin({ ...vacio, plantilla: propia(false) })).toEqual(['Falta el código de la CTO']);
  });

  it('al subirla comprueba que se podrá escribir en ella', async () => {
    expect(await errorPlantilla(await hoja(270))).toBe('');
    expect(await errorPlantilla(new Uint8Array([1, 2, 3]))).toBe('Ese archivo no es un PDF que se pueda abrir');
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({ Filter: 'Standard' }));
    const protegido = await doc.save({ useObjectStreams: false });
    expect(await errorPlantilla(protegido)).toBe('El PDF está protegido: pide al encargado uno sin protección');
  });
});
