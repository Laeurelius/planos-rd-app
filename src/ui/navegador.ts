import type { Archivo } from './entregar/archivos.js';
import type { Compartir } from './entregar/Entregar.js';

const PDF = 'application/pdf';

const aFile = (a: Archivo): File => new File([a.bytes.slice()], a.nombre, { type: PDF });

/** Guarda el PDF en Descargas. */
export const descargar = (archivo: Archivo): void => {
  const url = URL.createObjectURL(new Blob([archivo.bytes.slice()], { type: PDF }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = archivo.nombre;
  enlace.click();
  URL.revokeObjectURL(url);
};

/** Menú de compartir del móvil (WhatsApp, correo, Drive...), o null si no lo hay. */
export const compartirDelNavegador = (): Compartir | null => {
  const prueba = [new File([], 'prueba.pdf', { type: PDF })];
  if (typeof navigator.canShare !== 'function' || !navigator.canShare({ files: prueba })) return null;
  return (archivos) => navigator.share({ files: archivos.map(aFile), title: archivos.map((a) => a.nombre).join(', ') });
};

/** Pide al móvil que no borre los datos guardados aunque le falte espacio (si el navegador lo permite). */
export const pedirPersistencia = async (): Promise<void> => {
  try {
    await navigator.storage.persist();
  } catch {
    // Navegadores antiguos: se sigue sin esa garantía.
  }
};

export const ERROR_IMAGEN = 'No se pudo convertir el plano en imagen';

/** Convierte lo pintado en un canvas en una imagen JPEG con su dirección local. */
export const canvasAUrl = async (canvas: HTMLCanvasElement): Promise<string> => {
  const blob = await new Promise<Blob | null>((resolver) => {
    canvas.toBlob(resolver, 'image/jpeg', 0.85);
  });
  if (blob === null) throw new Error(ERROR_IMAGEN);
  return URL.createObjectURL(blob);
};

/** Registra el service worker que guarda la app en el móvil (si el navegador lo admite). */
export const registrarServicio = (nav: Navigator): void => {
  if (!('serviceWorker' in nav)) return;
  nav.serviceWorker.register('./sw.js').catch(() => undefined);
};

/** Pide al service worker que recargue las otras ventanas de la app (para que suelten la base de datos). */
export const pedirLiberar = (nav: Navigator): void => {
  if (!('serviceWorker' in nav)) return;
  nav.serviceWorker.controller?.postMessage('liberar');
};
