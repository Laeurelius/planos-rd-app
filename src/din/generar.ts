import { PDFDocument } from 'pdf-lib';
import { cargarFuentes, dibujarEnVista, medidorDe } from '../pdf/dibujar.js';
import { nombreArchivoDin } from './calculos.js';
import { datosEnHoja } from './hoja.js';
import { textosAPrimitivas } from './textos.js';
import type { Din } from './tipos.js';

/** Por qué no se puede usar un PDF como plantilla ('' si vale): se mira al subirlo, no al entregar. */
export const errorPlantilla = async (bytes: Uint8Array): Promise<string> => {
  try {
    (await PDFDocument.load(bytes)).getPage(0);
    return '';
  } catch (e) {
    return String(e).includes('encrypted') ? 'El PDF está protegido: pide al encargado uno sin protección' : 'Ese archivo no es un PDF que se pueda abrir';
  }
};

/** Rellena la plantilla (la de la app o la subida) sin cambiarla: solo escribe encima. */
export const generarDin = async (din: Din, plantilla: Uint8Array): Promise<Uint8Array> => {
  const doc = await PDFDocument.load(plantilla);
  const fuentes = await cargarFuentes(doc);
  const medidor = medidorDe(fuentes);
  dibujarEnVista(doc.getPage(0), [...datosEnHoja(din, medidor), ...textosAPrimitivas(din.textos)], fuentes);
  doc.setTitle(`DIN ${nombreArchivoDin(din).replace(/\.pdf$/, '')}`);
  doc.setProducer('Planos DIGI');
  return doc.save();
};
