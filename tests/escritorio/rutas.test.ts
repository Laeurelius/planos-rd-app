import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { archivoPedido, esExterna, navegar, vigilarNavegacion, ORIGEN, peticionDeActualizacion, usarActualizada } from '../../tools/escritorio/rutas.js';

const raiz = join('C:', 'Planos DIGI', 'resources', 'app', 'web');

describe('archivos de la app dentro del programa', () => {
  it('la app se abre desde su propio origen, no desde una web', () => {
    expect(ORIGEN).toBe('app://planos/');
  });

  it('sirve index.html y lo que pida la app, desde su carpeta', () => {
    expect(archivoPedido('app://planos/', raiz)).toBe(join(raiz, 'index.html'));
    expect(archivoPedido('app://planos/index.html?x=1#y', raiz)).toBe(join(raiz, 'index.html'));
    expect(archivoPedido('app://planos/icono-192.png', raiz)).toBe(join(raiz, 'icono-192.png'));
    expect(archivoPedido('app://planos/con%20espacio.png', raiz)).toBe(join(raiz, 'con espacio.png'));
  });

  it('no deja salir de su carpeta ni servir otros orígenes', () => {
    expect(archivoPedido('app://planos/..%2F..%2Fdatos.json', raiz)).toBeNull();
    expect(archivoPedido('app://otro/index.html', raiz)).toBeNull();
    expect(archivoPedido('https://planos/index.html', raiz)).toBeNull();
    expect(archivoPedido('no es una url', raiz)).toBeNull();
  });

  it('usa la app actualizada solo si es más nueva que la que trae el programa', () => {
    expect(usarActualizada('2.1', '2.0.0')).toBe(true);
    expect(usarActualizada('2.0', '2.0.0')).toBe(false);
    expect(usarActualizada(null, '2.0.0')).toBe(false);
  });

  it('entiende la petición de actualizar que hace la app, solo con una versión publicada', () => {
    const url = 'https://github.com/Laeurelius/planos-rd-app/releases/download/v2.1/PlanosDIGI-app-2.1.html';
    const pide = (q: string): ReturnType<typeof peticionDeActualizacion> => peticionDeActualizacion(`app://planos/__actualizar?${q}`);
    expect(pide(`url=${encodeURIComponent(url)}&version=2.1`)).toEqual({ url, version: '2.1' });
    expect(pide(`url=${encodeURIComponent('https://malo.com/x.html')}&version=2.1`)).toBeNull();
    expect(pide(`url=${encodeURIComponent(url)}&version=..%2F..`)).toBeNull();
    expect(pide('version=2.1')).toBeNull();
    expect(pide(`url=${encodeURIComponent(url)}`)).toBeNull();
    expect(peticionDeActualizacion('app://planos/index.html')).toBeNull();
  });

  it('al navegar: lo de la app se queda dentro y lo de internet se abre en el navegador', () => {
    const abrir = vi.fn();
    expect(navegar('app://planos/index.html', abrir)).toBe(true);
    expect(navegar('https://www.digi.es', abrir)).toBe(false);
    expect(navegar('file:///C:/secreto', abrir)).toBe(false);
    expect(abrir.mock.calls).toEqual([['https://www.digi.es']]);
  });

  it('la ventana no sale de la app: lo demás se impide', () => {
    const impedido = vi.fn();
    const vigilar = vigilarNavegacion(vi.fn());
    vigilar({ preventDefault: impedido }, 'app://planos/index.html');
    expect(impedido).not.toHaveBeenCalled();
    vigilar({ preventDefault: impedido }, 'https://www.digi.es');
    expect(impedido).toHaveBeenCalledTimes(1);
  });

  it('los enlaces a internet se abren en el navegador, no dentro del programa', () => {
    expect(esExterna('https://www.digi.es')).toBe(true);
    expect(esExterna('http://ejemplo.com')).toBe(true);
    expect(esExterna('app://planos/index.html')).toBe(false);
    expect(esExterna('blob:app://planos/1234')).toBe(false);
    expect(esExterna('file:///C:/Windows/system32')).toBe(false);
  });
});
