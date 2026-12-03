/**
 * Cómo el service worker guarda la app en el móvil para abrirla sin cobertura.
 * Primero responde con lo guardado (rápido aunque el internet sea lento) y, si hay red,
 * se baja la versión nueva por detrás: la siguiente vez que se abra ya sale actualizada.
 */

export const CACHE = 'planos-digi-v1';

export const ARCHIVOS_APP = ['./', './index.html', './manifest.webmanifest', './icono-192.png', './icono-512.png'] as const;

export type Red = (peticion: Request) => Promise<Response>;

export interface Respuesta {
  readonly respuesta: Promise<Response>;
  /** Termina cuando se ha guardado la versión nueva (o no había red). */
  readonly actualizacion: Promise<unknown>;
}

export const esDeLaApp = (peticion: Request, origen: string): boolean =>
  peticion.method === 'GET' && new URL(peticion.url).origin === origen;

export const instalar = async (caches: CacheStorage): Promise<void> => {
  const cache = await caches.open(CACHE);
  await cache.addAll([...ARCHIVOS_APP]);
};

export const limpiarViejas = async (caches: CacheStorage): Promise<void> => {
  const viejas = (await caches.keys()).filter((nombre) => nombre !== CACHE);
  await Promise.all(viejas.map((nombre) => caches.delete(nombre)));
};

const pedirYGuardar = async (cache: Cache, peticion: Request, red: Red): Promise<Response> => {
  const respuesta = await red(peticion);
  if (respuesta.ok) await cache.put(peticion, respuesta.clone());
  return respuesta;
};

export const responder = (cache: Cache, peticion: Request, red: Red): Respuesta => {
  const fresca = pedirYGuardar(cache, peticion, red);
  const guardada = cache.match(peticion, { ignoreSearch: true });
  return {
    respuesta: guardada.then((r) => r ?? fresca),
    actualizacion: fresca.catch(() => undefined),
  };
};

export interface EventoPeticion {
  readonly request: Request;
  respondWith: (respuesta: Promise<Response>) => void;
  waitUntil: (tarea: Promise<unknown>) => void;
}

/** Atiende una petición: solo las de la propia app; el resto las deja pasar al navegador. */
export const alPedir = (e: EventoPeticion, origen: string, caches: CacheStorage, red: Red): void => {
  if (!esDeLaApp(e.request, origen)) return;
  const tarea = caches.open(CACHE).then((cache) => responder(cache, e.request, red));
  e.respondWith(tarea.then((r) => r.respuesta));
  e.waitUntil(tarea.then((r) => r.actualizacion));
};

/** Las ventanas de la app que ve el service worker (lo justo de `clients`). */
export interface Ventanas {
  matchAll: (opciones: { type: 'window'; includeUncontrolled: boolean }) => Promise<
    readonly { readonly id: string; readonly url: string; navigate: (url: string) => Promise<unknown> }[]
  >;
}

/**
 * Recarga las demás ventanas de la app, también las que el móvil tiene escondidas o congeladas:
 * al recargarse sueltan la base de datos y la ventana que lo pide puede abrirla.
 */
export const liberarOtras = async (ventanas: Ventanas, quien: string): Promise<void> => {
  const todas = await ventanas.matchAll({ type: 'window', includeUncontrolled: true });
  await Promise.all(todas.filter((v) => v.id !== quien).map((v) => v.navigate(v.url).catch(() => undefined)));
};

export interface EventoMensaje {
  readonly data: unknown;
  readonly source: { readonly id: string } | null;
  waitUntil: (tarea: Promise<unknown>) => void;
}

/** Mensajes de las ventanas de la app al service worker: "liberar" recarga las demás. */
export const alMensaje = (e: EventoMensaje, ventanas: Ventanas): void => {
  if (e.data === 'liberar') e.waitUntil(liberarOtras(ventanas, e.source?.id ?? ''));
};
