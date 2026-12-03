/**
 * Guardar y compartir los PDF dentro del APK: el visor de Android no sabe descargar ni usar el
 * menú de compartir del navegador, así que se guardan en la app y se abre el menú nativo.
 */
import type { Compartir } from './entregar/Entregar.js';
import type { Archivo } from './entregar/archivos.js';

/** Lo que la app de Android hace por nosotros (plugins de Capacitor). */
export interface PuertosNativos {
  /** Guarda el archivo en la caché de la app y devuelve su dirección. */
  readonly escribir: (nombre: string, base64: string) => Promise<string>;
  /** Abre el menú de compartir de Android con esos archivos. */
  readonly compartir: (direcciones: string[], titulo: string) => Promise<void>;
}

/** Trozos para no pasar de golpe millones de argumentos a fromCharCode. */
const TROZO = 0x8000;

export const aBase64 = (bytes: Uint8Array): string => {
  const partes: string[] = [];
  for (let i = 0; i < bytes.length; i += TROZO) {
    partes.push(String.fromCharCode(...bytes.subarray(i, i + TROZO)));
  }
  return btoa(partes.join(''));
};

/** El plugin de compartir avisa así de que se cerró el menú sin elegir nada. */
const CANCELADO = 'Share canceled';

const comoCancelacion = (e: unknown): unknown =>
  e instanceof Error && e.message === CANCELADO ? new DOMException(CANCELADO, 'AbortError') : e;

export const compartirEnApp =
  (p: PuertosNativos): Compartir =>
  async (archivos) => {
    const direcciones = await Promise.all(archivos.map((a) => p.escribir(a.nombre, aBase64(a.bytes))));
    await p.compartir(direcciones, archivos.map((a) => a.nombre).join(', ')).catch((e: unknown) => {
      throw comoCancelacion(e);
    });
  };

/** "Descargar" en el APK: el mismo menú, donde se elige Archivos, Drive, WhatsApp… */
export const guardarEnApp =
  (p: PuertosNativos) =>
  (archivo: Archivo): void => {
    compartirEnApp(p)([archivo]).catch(() => undefined);
  };
