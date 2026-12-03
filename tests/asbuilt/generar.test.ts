import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { generarAsBuilt } from '../../src/asbuilt/generar.js';
import type { Ficha } from '../../src/dominio/tipos.js';
import { cto, tramo } from '../dominio/fabricas.js';
import { leerTextos } from '../pdf/leer.js';

const planoVacio = async (ancho: number, alto: number): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  doc.addPage([ancho, alto]);
  return doc.save();
};

const ficha: Ficha = {
  semana: '26W37',
  proyecto: 'Montijo',
  brigada: 'CS26',
  pon: 'MONTIJO_PEDESTALA7.',
  estado: 'Completo',
  modificaciones: '',
};

const datos = {
  ficha,
  tramos: [tramo({ id: 'a', fach: 162 })],
  ctos: [cto('115033', 30), cto('115032', 45)],
  marcas: [{ tipo: 'etiqueta' as const, id: 'm', tramoId: 'a', pos: { x: 200, y: 100 }, flecha: null }],
};

describe('generarAsBuilt', () => {
  it('rellena la tabla y pone las etiquetas en el plano apaisado', async () => {
    const textos = await leerTextos(await generarAsBuilt(await planoVacio(842, 595), datos));
    const lista = textos.map((t) => t.texto);
    expect(lista).toEqual(expect.arrayContaining(['26W37', 'Montijo', 'CS26', 'Completo', '75', 'Todas', '162', '162 m 12FO']));
    expect(lista).toEqual(expect.arrayContaining(['T1-162 m', '115033-115032']));
    const semana = textos.find((t) => t.texto === '26W37');
    expect(semana?.y).toBeGreaterThan(476);
    expect(semana?.y).toBeLessThan(495);
  });

  it('también vale para el plano vertical', async () => {
    const textos = await leerTextos(await generarAsBuilt(await planoVacio(604, 847), datos));
    const semana = textos.find((t) => t.texto === '26W37');
    expect(semana?.y).toBeGreaterThan(756);
  });

  it('rechaza un PDF que no es un plano del encargado', async () => {
    await expect(generarAsBuilt(await planoVacio(1191, 842), datos)).rejects.toThrow(
      'El PDF no tiene el tamaño de los planos del encargado',
    );
  });
});
