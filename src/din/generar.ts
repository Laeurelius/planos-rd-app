import { PDFDocument } from 'pdf-lib';
import { cargarFuentes, dibujarEnVista, medidorDe } from '../pdf/dibujar.js';
import { dibujarAlzado } from './alzado.js';
import { nombreArchivoDin } from './calculos.js';
import { rellenarHoja } from './relleno.js';
import { textosAPrimitivas } from './textos.js';
import type { Din } from './tipos.js';

/** Rellena la plantilla original de DIGI (la de 2 o la de 4 verticales) sin cambiarla: solo escribe encima. */
export const generarDin = async (din: Din, plantilla: Uint8Array): Promise<Uint8Array> => {
  const doc = await PDFDocument.load(plantilla);
  const fuentes = await cargarFuentes(doc);
  const medidor = medidorDe(fuentes);
  dibujarEnVista(doc.getPage(0), [...rellenarHoja(din, medidor), ...dibujarAlzado(din, medidor), ...textosAPrimitivas(din.textos)], fuentes);
  doc.setTitle(`DIN ${nombreArchivoDin(din).replace(/\.pdf$/, '')}`);
  doc.setProducer('Planos DIGI');
  return doc.save();
};
