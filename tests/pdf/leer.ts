import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';

GlobalWorkerOptions.workerSrc = 'pdfjs-dist/legacy/build/pdf.worker.mjs';

export interface TextoLeido {
  readonly texto: string;
  /** Posición con el origen arriba a la izquierda, como se ve la hoja (aunque esté girada). */
  readonly x: number;
  readonly y: number;
}

/** Lee los textos de la primera página de un PDF, para comprobar lo que se ha escrito. */
export const leerTextos = async (bytes: Uint8Array): Promise<TextoLeido[]> => {
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const pagina = await doc.getPage(1);
  const vista = pagina.getViewport({ scale: 1 });
  const contenido = await pagina.getTextContent();
  return contenido.items.flatMap((item) => {
    if (!('str' in item) || item.str.trim() === '') return [];
    const [x = 0, y = 0] = vista.convertToViewportPoint(item.transform[4] as number, item.transform[5] as number) as number[];
    return [{ texto: item.str, x, y }];
  });
};
