import { describe, expect, it, vi } from 'vitest';
import {
  buscarNovedad,
  comparar,
  esDescargaDelRepo,
  instalarApk,
  instalarEnEscritorio,
  nombreRecurso,
  novedadDe,
  PETICION_ACTUALIZAR,
  URL_ULTIMA,
} from '../../src/app/actualizar.js';

const DESCARGA = 'https://github.com/Laeurelius/planos-rd-app/releases/download/v2.1';
const release = {
  tag_name: 'v2.1',
  assets: [
    { name: 'PlanosDIGI-2.1.apk', browser_download_url: `${DESCARGA}/PlanosDIGI-2.1.apk` },
    { name: 'PlanosDIGI-app-2.1.html', browser_download_url: `${DESCARGA}/PlanosDIGI-app-2.1.html` },
  ],
};

describe('versiones', () => {
  it('compara números de versión, no texto', () => {
    expect(comparar('2.10', '2.9')).toBeGreaterThan(0);
    expect(comparar('2.0', '2.0.0')).toBe(0);
    expect(comparar('2.0.1', '2.0')).toBeGreaterThan(0);
    expect(comparar('1.9', '2.0')).toBeLessThan(0);
  });

  it('cada plataforma descarga su archivo', () => {
    expect(nombreRecurso('android', '2.1')).toBe('PlanosDIGI-2.1.apk');
    expect(nombreRecurso('escritorio', '2.1')).toBe('PlanosDIGI-app-2.1.html');
  });

  it('solo se descarga de las versiones publicadas en el repositorio de la app', () => {
    expect(esDescargaDelRepo(`${DESCARGA}/PlanosDIGI-app-2.1.html`)).toBe(true);
    expect(esDescargaDelRepo('https://github.com/otro/repo/releases/download/v2/x.html')).toBe(false);
    expect(esDescargaDelRepo('http://github.com/Laeurelius/planos-rd-app/releases/download/v2/x.html')).toBe(false);
  });
});

describe('novedadDe', () => {
  it('avisa si la última publicada es más nueva y trae su archivo', () => {
    expect(novedadDe(release, '2.0', 'android')).toEqual({ version: '2.1', url: `${DESCARGA}/PlanosDIGI-2.1.apk` });
    expect(novedadDe(release, '2.0', 'escritorio')).toEqual({ version: '2.1', url: `${DESCARGA}/PlanosDIGI-app-2.1.html` });
  });

  it('no avisa si ya la tiene, si falta el archivo o si la respuesta no es la esperada', () => {
    expect(novedadDe(release, '2.1', 'android')).toBeNull();
    expect(novedadDe({ ...release, assets: [] }, '2.0', 'android')).toBeNull();
    expect(novedadDe({ tag_name: 'v9', assets: [{ name: 'PlanosDIGI-9.apk', browser_download_url: 'https://malo.com/x.apk' }] }, '2.0', 'android')).toBeNull();
    expect(novedadDe(null, '2.0', 'android')).toBeNull();
    expect(novedadDe({ tag_name: 3 }, '2.0', 'android')).toBeNull();
    expect(novedadDe({ tag_name: 'v3', assets: 'x' }, '2.0', 'android')).toBeNull();
  });
});

describe('instalar', () => {
  const novedad = { version: '2.1', url: `${DESCARGA}/PlanosDIGI-2.1.apk` };

  it('en el móvil abre la descarga del APK en el navegador', async () => {
    const abrir = vi.fn();
    expect(await instalarApk(abrir)(novedad)).toMatch(/navegador/);
    expect(abrir).toHaveBeenCalledWith(novedad.url);
  });

  it('en el ordenador pide al programa que la descargue y recarga la app', async () => {
    const pedir = vi.fn(() => Promise.resolve(new Response('ok')));
    const recargar = vi.fn();
    expect(await instalarEnEscritorio(pedir, recargar)(novedad)).toMatch(/instalada/);
    expect(pedir).toHaveBeenCalledWith(`${PETICION_ACTUALIZAR}?url=${encodeURIComponent(novedad.url)}&version=2.1`, { method: 'POST' });
    expect(recargar).toHaveBeenCalled();
  });

  it('si el programa no puede, dice por qué y no recarga', async () => {
    const recargar = vi.fn();
    const falla = instalarEnEscritorio(() => Promise.resolve(new Response('sin conexión', { status: 502 })), recargar);
    await expect(falla(novedad)).rejects.toThrow('sin conexión');
    expect(recargar).not.toHaveBeenCalled();
  });
});

describe('buscarNovedad', () => {
  it('pregunta a GitHub por la última versión publicada', async () => {
    const pedir = vi.fn(() => Promise.resolve(new Response(JSON.stringify(release))));
    expect(await buscarNovedad(pedir, '2.0', 'android')).toEqual({ version: '2.1', url: `${DESCARGA}/PlanosDIGI-2.1.apk` });
    expect(pedir).toHaveBeenCalledWith(URL_ULTIMA, { headers: { Accept: 'application/vnd.github+json' } });
  });

  it('sin conexión o con un error de GitHub, sigue sin avisar', async () => {
    expect(await buscarNovedad(() => Promise.reject(new Error('sin red')), '2.0', 'android')).toBeNull();
    expect(await buscarNovedad(() => Promise.resolve(new Response('no', { status: 404 })), '2.0', 'android')).toBeNull();
  });
});
