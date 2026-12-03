/**
 * Convierte la primera página de un PDF en imagen con pdf.js.
 * Se usa la versión "legacy" para que funcione en móviles con navegadores algo antiguos,
 * y el worker va dentro del propio HTML (sin archivos aparte) para que funcione sin cobertura.
 * Sin tests: necesita un canvas de navegador de verdad; se comprueba a mano en el móvil.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { iconosEnPagina } from '../../capas/iconos.js';
import { canvasAUrl } from '../navegador.js';
import type { ImagenPlano } from '../plano/Lienzo.js';

(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;

/** Píxeles por punto: nítido al hacer zoom sin agotar la memoria del móvil. */
const ESCALA = 2.5;
/** Píxeles mínimos de una mancha turquesa para contar como icono de CTO (a esta escala). */
const ICONO_MIN = 20;

export const renderizarPagina = async (bytes: Uint8Array): Promise<ImagenPlano> => {
  const tarea = getDocument({ data: bytes.slice() });
  const pdf = await tarea.promise;
  try {
    const pagina = await pdf.getPage(1);
    const base = pagina.getViewport({ scale: 1 });
    const vista = pagina.getViewport({ scale: ESCALA });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(vista.width);
    canvas.height = Math.ceil(vista.height);
    await pagina.render({ canvas, viewport: vista }).promise;
    return { url: await canvasAUrl(canvas), ancho: base.width, alto: base.height, iconos: iconosEnPagina(canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height), ESCALA, ICONO_MIN) };
  } finally {
    await tarea.destroy();
  }
};
