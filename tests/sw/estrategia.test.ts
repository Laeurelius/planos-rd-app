import { describe, expect, it, vi } from 'vitest';
import { alMensaje, alPedir, ARCHIVOS_APP, CACHE, esDeLaApp, instalar, liberarOtras, limpiarViejas, responder, type EventoPeticion } from '../../src/sw/estrategia.js';
import { enesimo } from '../ui/fabricas.js';

/** Caché en memoria con lo justo de la API del navegador. */
const cacheFalsa = (inicial: Record<string, string> = {}): Cache => {
  const datos = new Map(Object.entries(inicial));
  const clave = (r: RequestInfo | URL): string => new URL(r instanceof Request ? r.url : String(r)).pathname;
  return {
    match: (r: RequestInfo | URL) => Promise.resolve(datos.has(clave(r)) ? new Response(datos.get(clave(r))) : undefined),
    put: async (r: RequestInfo | URL, resp: Response) => {
      datos.set(clave(r), await resp.text());
    },
    addAll: (lista: readonly string[]) => {
      lista.forEach((r) => datos.set(new URL(r, 'https://x.test/app/').pathname, 'ok'));
      return Promise.resolve();
    },
    keys: () => Promise.resolve([...datos.keys()]),
  } as unknown as Cache;
};

const peticion = (ruta: string, metodo = 'GET'): Request => new Request(`https://x.test${ruta}`, { method: metodo });

describe('esDeLaApp', () => {
  it('solo atiende lecturas de la propia web', () => {
    expect(esDeLaApp(peticion('/app/'), 'https://x.test')).toBe(true);
    expect(esDeLaApp(peticion('/app/', 'POST'), 'https://x.test')).toBe(false);
    expect(esDeLaApp(peticion('/app/'), 'https://otra.test')).toBe(false);
  });
});

describe('instalar y limpiar', () => {
  it('guarda los archivos de la app en su caché', async () => {
    const cache = cacheFalsa();
    const abrir = vi.fn(() => Promise.resolve(cache));
    await instalar({ open: abrir } as unknown as CacheStorage);
    expect(abrir).toHaveBeenCalledWith(CACHE);
    expect(await cache.keys()).toHaveLength(ARCHIVOS_APP.length);
  });

  it('borra las cachés de versiones anteriores', async () => {
    const borrar = vi.fn(() => Promise.resolve(true));
    const caches = { keys: () => Promise.resolve(['vieja', CACHE]), delete: borrar } as unknown as CacheStorage;
    await limpiarViejas(caches);
    expect(borrar.mock.calls).toEqual([['vieja']]);
  });
});

describe('responder', () => {
  it('con la app guardada responde al momento y la actualiza por detrás', async () => {
    const cache = cacheFalsa({ '/app/': 'vieja' });
    const red = vi.fn(() => Promise.resolve(new Response('nueva')));
    const { respuesta, actualizacion } = responder(cache, peticion('/app/'), red);
    expect(await (await respuesta).text()).toBe('vieja');
    await actualizacion;
    expect(await (await cache.match(peticion('/app/')))?.text()).toBe('nueva');
  });

  it('sin cobertura sigue funcionando con lo guardado', async () => {
    const cache = cacheFalsa({ '/app/': 'vieja' });
    const { respuesta, actualizacion } = responder(cache, peticion('/app/'), () => Promise.reject(new TypeError('sin red')));
    expect(await (await respuesta).text()).toBe('vieja');
    await expect(actualizacion).resolves.toBeUndefined();
  });

  it('lo que no está guardado lo pide a la red y lo guarda', async () => {
    const cache = cacheFalsa();
    const { respuesta } = responder(cache, peticion('/app/nuevo.png'), () => Promise.resolve(new Response('png')));
    expect(await (await respuesta).text()).toBe('png');
    expect(await (await cache.match(peticion('/app/nuevo.png')))?.text()).toBe('png');
  });

  it('no guarda respuestas de error', async () => {
    const cache = cacheFalsa();
    const { respuesta } = responder(cache, peticion('/app/x'), () => Promise.resolve(new Response('no', { status: 404 })));
    expect((await respuesta).status).toBe(404);
    expect(await cache.match(peticion('/app/x'))).toBeUndefined();
  });
});

describe('alPedir', () => {
  const evento = (r: Request): EventoPeticion & { respuestas: Promise<Response>[]; esperas: Promise<unknown>[] } => {
    const respuestas: Promise<Response>[] = [];
    const esperas: Promise<unknown>[] = [];
    return {
      request: r,
      respuestas,
      esperas,
      respondWith: (p) => respuestas.push(p),
      waitUntil: (p) => esperas.push(p),
    };
  };

  it('responde a las peticiones de la app desde su caché', async () => {
    const e = evento(peticion('/app/'));
    const caches = { open: () => Promise.resolve(cacheFalsa({ '/app/': 'guardada' })) } as unknown as CacheStorage;
    alPedir(e, 'https://x.test', caches, () => Promise.resolve(new Response('nueva')));
    expect(await (await enesimo(e.respuestas, 0)).text()).toBe('guardada');
    await enesimo(e.esperas, 0);
  });

  it('deja pasar las peticiones de otras webs', () => {
    const e = evento(peticion('/app/'));
    alPedir(e, 'https://otra.test', {} as CacheStorage, fetch);
    expect(e.respuestas).toEqual([]);
  });
});

describe('liberarOtras', () => {
  it('recarga las demás ventanas de la app (también las escondidas) para que suelten la base de datos', async () => {
    const ventana = (id: string, navigate = vi.fn(() => Promise.resolve(null))): { id: string; url: string; navigate: typeof navigate } => ({
      id,
      url: `https://x/${id}`,
      navigate,
    });
    const yo = ventana('yo');
    const vieja = ventana('vieja');
    const rota = ventana('rota', vi.fn(() => Promise.reject(new TypeError('no controlada'))));
    const matchAll = vi.fn(() => Promise.resolve([yo, vieja, rota]));
    await liberarOtras({ matchAll }, 'yo');
    expect(matchAll).toHaveBeenCalledWith({ type: 'window', includeUncontrolled: true });
    expect(yo.navigate).not.toHaveBeenCalled();
    expect(vieja.navigate).toHaveBeenCalledWith('https://x/vieja');
    expect(rota.navigate).toHaveBeenCalled();
  });
});

describe('alMensaje', () => {
  const evento = (
    data: unknown,
    source: { id: string } | null,
  ): { data: unknown; source: { id: string } | null; waitUntil: ReturnType<typeof vi.fn<(tarea: Promise<unknown>) => void>> } => ({
    data,
    source,
    waitUntil: vi.fn<(tarea: Promise<unknown>) => void>(),
  });

  it('solo atiende "liberar", venga de una ventana o no', async () => {
    const matchAll = vi.fn(() => Promise.resolve([]));
    const otro = evento('otra cosa', { id: 'a' });
    alMensaje(otro, { matchAll });
    expect(otro.waitUntil).not.toHaveBeenCalled();
    const conVentana = evento('liberar', { id: 'a' });
    const sinVentana = evento('liberar', null);
    alMensaje(conVentana, { matchAll });
    alMensaje(sinVentana, { matchAll });
    await Promise.all([...conVentana.waitUntil.mock.calls, ...sinVentana.waitUntil.mock.calls].map(([p]) => p));
    expect(matchAll).toHaveBeenCalledTimes(2);
  });
});
