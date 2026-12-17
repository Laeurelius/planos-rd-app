/** Lo que contesta el programa de escritorio a la app: sus archivos y la instalación de versiones nuevas. */
import { join } from 'node:path';
import { archivoPedido, peticionDeActualizacion, usarActualizada, type PeticionActualizar } from './rutas.js';

/** Lo que el programa necesita del ordenador (en los tests, de mentira). */
export interface Disco {
  /** Carpeta de la app que trae el programa. */
  readonly web: string;
  /** Carpeta de la versión descargada de GitHub (junto a los datos). */
  readonly actualizada: string;
  readonly versionPrograma: string;
  readonly existe: (ruta: string) => boolean;
  readonly leerTexto: (ruta: string) => string;
  readonly leerArchivo: (ruta: string) => Promise<Response>;
  readonly descargar: (url: string) => Promise<Response>;
  /** Deja la app descargada lista para la próxima vez que se cargue. */
  readonly guardar: (html: string, version: string) => void;
}

const versionGuardada = (d: Disco): string | null => {
  const fichero = join(d.actualizada, 'version.txt');
  return d.existe(fichero) ? d.leerTexto(fichero).trim() : null;
};

/** index.html sale de la versión descargada si es más nueva; el resto (iconos...) del programa. */
const servir = (url: string, d: Disco): Promise<Response> => {
  const archivo = archivoPedido(url, d.web);
  if (archivo === null) return Promise.resolve(new Response('No encontrado', { status: 404 }));
  const nueva = archivo === join(d.web, 'index.html') && usarActualizada(versionGuardada(d), d.versionPrograma);
  return d.leerArchivo(nueva ? join(d.actualizada, 'index.html') : archivo);
};

const instalar = async ({ url, version }: PeticionActualizar, d: Disco): Promise<Response> => {
  const respuesta = await d.descargar(url);
  const html = await respuesta.text();
  if (!respuesta.ok || !html.includes('<html')) return new Response('No se ha podido descargar la versión nueva', { status: 502 });
  d.guardar(html, version);
  return new Response('ok');
};

const motivo = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export const atender =
  (d: Disco) =>
  async (peticion: Request): Promise<Response> => {
    const pide = peticion.method === 'POST' ? peticionDeActualizacion(peticion.url) : null;
    try {
      return await (pide === null ? servir(peticion.url, d) : instalar(pide, d));
    } catch (e) {
      return new Response(motivo(e), { status: 500 });
    }
  };
