import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { atender, type Disco } from '../../tools/escritorio/servidor.js';

const WEB = join('C:', 'programa', 'web');
const NUEVA = join('C:', 'datos', 'app-actualizada');
const DESCARGA = 'https://github.com/Laeurelius/planos-rd-app/releases/download/v2.1/PlanosDIGI-app-2.1.html';

const disco = (cambios: Partial<Disco> = {}): Disco => ({
  web: WEB,
  actualizada: NUEVA,
  versionPrograma: '2.0.0',
  existe: () => false,
  leerTexto: () => '',
  leerArchivo: (ruta) => Promise.resolve(new Response(ruta)),
  descargar: () => Promise.resolve(new Response('<!doctype html><html>nueva</html>')),
  guardar: vi.fn(),
  ...cambios,
});

const pedir = async (d: Disco, url: string, method = 'GET'): Promise<[number, string]> => {
  const r = await atender(d)(new Request(url, { method }));
  return [r.status, await r.text()];
};

const ACTUALIZAR = `app://planos/__actualizar?url=${encodeURIComponent(DESCARGA)}&version=2.1`;

describe('lo que sirve el programa de escritorio', () => {
  it('sirve los archivos de la app del programa', async () => {
    expect(await pedir(disco(), 'app://planos/')).toEqual([200, join(WEB, 'index.html')]);
    expect(await pedir(disco(), 'app://planos/icono-192.png')).toEqual([200, join(WEB, 'icono-192.png')]);
    expect((await pedir(disco(), 'app://otro/x'))[0]).toBe(404);
  });

  it('usa la app descargada si es más nueva que la del programa', async () => {
    const con = (version: string): Disco => disco({ existe: () => true, leerTexto: () => `${version}\n` });
    expect(await pedir(con('2.1'), 'app://planos/')).toEqual([200, join(NUEVA, 'index.html')]);
    expect(await pedir(con('2.1'), 'app://planos/icono-192.png')).toEqual([200, join(WEB, 'icono-192.png')]);
    expect(await pedir(con('2.0'), 'app://planos/')).toEqual([200, join(WEB, 'index.html')]);
  });

  it('instala la versión publicada que pide la app', async () => {
    const d = disco();
    expect(await pedir(d, ACTUALIZAR, 'POST')).toEqual([200, 'ok']);
    expect(d.guardar).toHaveBeenCalledWith('<!doctype html><html>nueva</html>', '2.1');
  });

  it('no instala si la descarga falla o no es la app; y lo que no sea una actualización se sirve sin más', async () => {
    const mala = disco({ descargar: () => Promise.resolve(new Response('Not Found', { status: 404 })) });
    expect((await pedir(mala, ACTUALIZAR, 'POST'))[0]).toBe(502);
    const rara = disco({ descargar: () => Promise.resolve(new Response('no es html')) });
    expect((await pedir(rara, ACTUALIZAR, 'POST'))[0]).toBe(502);
    expect(mala.guardar).not.toHaveBeenCalled();
    expect(await pedir(disco(), ACTUALIZAR)).toEqual([200, join(WEB, '__actualizar')]);
  });

  it('si algo revienta, contesta con el motivo', async () => {
    const rota = disco({ descargar: () => Promise.reject(new Error('sin red')) });
    expect(await pedir(rota, ACTUALIZAR, 'POST')).toEqual([500, 'sin red']);
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- así llegan algunos fallos del sistema
    const muyRota = disco({ leerArchivo: () => Promise.reject('disco') });
    expect(await pedir(muyRota, 'app://planos/')).toEqual([500, 'disco']);
  });
});
