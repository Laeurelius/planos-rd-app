/** Cómo el programa de escritorio sirve la app (sin servidor ni conexión): todo sale de su propia carpeta. */
import { isAbsolute, join, normalize, relative } from 'node:path';
import { comparar, esDescargaDelRepo, PETICION_ACTUALIZAR } from '../../src/app/actualizar.js';

export const ESQUEMA = 'app';
const HOST = 'planos';
export const ORIGEN = `${ESQUEMA}://${HOST}/`;

const leer = (url: string): URL | null => {
  try {
    return new URL(url);
  } catch {
    return null;
  }
};

const dentro = (raiz: string, ruta: string): boolean => {
  const r = relative(raiz, ruta);
  return r !== '' && !r.startsWith('..') && !isAbsolute(r);
};

/** La ruta pedida dentro de la app (sin la barra del principio), o null si la dirección no es de la app. */
const rutaDeLaApp = (url: string): string | null => {
  const u = leer(url);
  return u?.protocol === `${ESQUEMA}:` && u.host === HOST ? decodeURIComponent(u.pathname).replace(/^\/+/, '') : null;
};

/** El archivo de la carpeta de la app que pide una dirección app://planos/...; null si no es suyo. */
export const archivoPedido = (url: string, raiz: string): string | null => {
  const pedido = rutaDeLaApp(url);
  if (pedido === null) return null;
  const ruta = normalize(join(raiz, pedido === '' ? 'index.html' : pedido));
  return dentro(raiz, ruta) ? ruta : null;
};

/** La app descargada (de una versión publicada) se usa si es más nueva que la que trae el programa. */
export const usarActualizada = (guardada: string | null, programa: string): boolean => guardada !== null && comparar(guardada, programa) > 0;

export interface PeticionActualizar {
  readonly url: string;
  readonly version: string;
}

const VERSION_VALIDA = /^\d+(\.\d+)*$/;

/** La petición de la app para instalar una versión nueva; null si no lo es o no viene de una versión publicada. */
const datosDe = (u: URL): PeticionActualizar => ({ url: u.searchParams.get('url') ?? '', version: u.searchParams.get('version') ?? '' });

const esPeticion = (u: URL | null): u is URL => u !== null && `${u.protocol}//${u.host}${u.pathname}` === PETICION_ACTUALIZAR;

export const peticionDeActualizacion = (direccion: string): PeticionActualizar | null => {
  const u = leer(direccion);
  if (!esPeticion(u)) return null;
  const p = datosDe(u);
  return esDescargaDelRepo(p.url) && VERSION_VALIDA.test(p.version) ? p : null;
};

/** Enlaces a internet: se abren en el navegador del ordenador. */
export const esExterna = (url: string): boolean => /^https?:\/\//i.test(url);

/** Si la ventana puede ir a esa dirección (solo la app); lo de internet se abre en el navegador. */
export const navegar = (url: string, abrir: (url: string) => void): boolean => {
  if (esExterna(url)) abrir(url);
  return url.startsWith(ORIGEN);
};

/** Para la ventana: si quiere ir fuera de la app, se impide (y lo de internet se abre en el navegador). */
export const vigilarNavegacion =
  (abrir: (url: string) => void) =>
  (evento: { preventDefault: () => void }, url: string): void => {
    if (!navegar(url, abrir)) evento.preventDefault();
  };
