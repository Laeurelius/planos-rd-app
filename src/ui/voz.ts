/**
 * Dictado por voz en los campos. En el navegador usa el reconocimiento de voz de Chrome;
 * en el APK, el de Google de Android (el visor del APK no trae el de Chrome).
 */
import { createContext } from 'preact';

/** Escucha una frase y devuelve lo que se ha dicho (vacío si no se ha oído nada). */
export type Dictar = () => Promise<string>;

/** Lo que haya para dictar en este móvil; sin él no se enseña el micrófono. */
export const Voz = createContext<Dictar | null>(null);

interface ResultadoVoz {
  readonly results: ArrayLike<ArrayLike<{ readonly transcript: string }>>;
}

/** Lo que usamos del SpeechRecognition del navegador. */
export interface Reconocedor {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: ResultadoVoz) => void) | null;
  onerror: ((e: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

export interface VentanaVoz {
  readonly SpeechRecognition?: new () => Reconocedor;
  readonly webkitSpeechRecognition?: new () => Reconocedor;
}

const ERRORES: Readonly<Record<string, string>> = {
  'not-allowed': 'No hay permiso para usar el micrófono: dalo en los ajustes del navegador',
  'no-speech': 'No se ha oído nada: pulsa el micrófono y habla',
  network: 'El dictado necesita internet',
};

const cancelado = (): DOMException => new DOMException('Dictado cancelado', 'AbortError');

const errorVoz = (codigo: string): Error =>
  codigo === 'aborted' ? cancelado() : new Error(ERRORES[codigo] ?? `No se pudo dictar (${codigo})`);

export const dictadoWeb = (v: VentanaVoz): Dictar | null => {
  const Clase = v.SpeechRecognition ?? v.webkitSpeechRecognition;
  if (Clase === undefined) return null;
  return () =>
    new Promise((resolver, rechazar) => {
      const r = new Clase();
      r.lang = 'es-ES';
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.onresult = (e): void => {
        resolver(e.results[0]?.[0]?.transcript ?? '');
      };
      r.onerror = (e): void => {
        rechazar(errorVoz(e.error));
      };
      // Si acaba sin resultado ni error, no se oyó nada (si ya hubo respuesta, esto no cambia nada).
      r.onend = (): void => {
        resolver('');
      };
      r.start();
    });
};

/** El plugin propio del APK (android/…/DictadoPlugin.java). */
export interface PluginDictado {
  readonly escuchar: () => Promise<{ readonly texto: string }>;
}

export const dictadoNativo =
  (p: PluginDictado): Dictar =>
  async () => {
    const r = await p.escuchar().catch((e: unknown) => {
      throw e instanceof Error && e.message === 'cancelado' ? cancelado() : e;
    });
    return r.texto;
  };

/** Lo dictado se añade detrás de lo ya escrito. */
export const unirDicho = (valor: string, dicho: string): string =>
  [valor.trim(), dicho.trim()].filter((s) => s !== '').join(' ');

/** De "35 metros" se queda con 35. */
export const numeroDicho = (dicho: string): number | null => {
  const m = /\d+(?:[.,]\d+)?/.exec(dicho);
  return m === null ? null : Number(m[0].replace(',', '.'));
};
