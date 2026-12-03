import { PDFDocument } from 'pdf-lib';
import type { Marca } from '../dominio/tipos.js';
import { cargarFuentes, dibujarPrimitivas, medidorDe } from '../pdf/dibujar.js';
import { marcasAPrimitivas } from './marcas.js';
import { detectarPlantilla } from './plantilla.js';
import { contenidoTabla, tablaAPrimitivas, type DatosTabla } from './tabla.js';

export interface DatosAsBuilt extends DatosTabla {
  readonly marcas: readonly Marca[];
}

export const ERROR_PLANTILLA = 'El PDF no tiene el tamaño de los planos del encargado (apaisado H o vertical V)';

/** Escribe la tabla y las marcas encima del plano vacío y devuelve el PDF del AS-BUILT. */
export const generarAsBuilt = async (planoVacio: Uint8Array, datos: DatosAsBuilt): Promise<Uint8Array> => {
  const doc = await PDFDocument.load(planoVacio);
  const pagina = doc.getPage(0);
  const { width, height } = pagina.getSize();
  const plantilla = detectarPlantilla(width, height);
  if (plantilla === null) {
    throw new Error(ERROR_PLANTILLA);
  }
  const fuentes = await cargarFuentes(doc);
  const medidor = medidorDe(fuentes);
  dibujarPrimitivas(
    pagina,
    [
      ...marcasAPrimitivas(datos.marcas, datos.tramos, medidor),
      ...tablaAPrimitivas(plantilla, contenidoTabla(datos), medidor),
    ],
    fuentes,
  );
  doc.setTitle(`ASBUILT ${datos.ficha.pon}`);
  doc.setProducer('Planos DIGI');
  return doc.save();
};
