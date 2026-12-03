// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasAUrl, compartirDelNavegador, descargar, ERROR_IMAGEN, pedirLiberar, pedirPersistencia, registrarServicio } from '../../src/ui/navegador.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const archivo = { nombre: '114680 (10 y 6).pdf', bytes: new Uint8Array([1, 2]) };

describe('descargar', () => {
  it('baja el PDF con su nombre y libera la memoria', () => {
    const crear = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    const liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const pulsado = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('114680 (10 y 6).pdf');
      expect(this.href).toBe('blob:x');
    });
    descargar(archivo);
    expect(pulsado).toHaveBeenCalledTimes(1);
    expect(crear.mock.calls[0]?.[0]).toBeInstanceOf(Blob);
    expect(liberar).toHaveBeenCalledWith('blob:x');
  });
});

describe('compartirDelNavegador', () => {
  it('es null si el navegador no sabe compartir archivos', () => {
    vi.stubGlobal('navigator', {});
    expect(compartirDelNavegador()).toBeNull();
    vi.stubGlobal('navigator', { canShare: () => false, share: vi.fn() });
    expect(compartirDelNavegador()).toBeNull();
  });

  it('comparte los PDF como archivos', async () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { canShare: () => true, share });
    await compartirDelNavegador()?.([archivo]);
    expect(share).toHaveBeenCalledWith({
      files: [expect.objectContaining({ name: '114680 (10 y 6).pdf', type: 'application/pdf' })],
      title: '114680 (10 y 6).pdf',
    });
  });
});

describe('pedirPersistencia', () => {
  it('pide guardar los datos de forma persistente', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('navigator', { storage: { persist } });
    await pedirPersistencia();
    expect(persist).toHaveBeenCalled();
  });

  it('no falla en navegadores sin esa opción', async () => {
    vi.stubGlobal('navigator', {});
    await expect(pedirPersistencia()).resolves.toBeUndefined();
  });
});

describe('canvasAUrl', () => {
  const canvas = (blob: Blob | null): HTMLCanvasElement =>
    ({
      toBlob: (hecho: (b: Blob | null) => void) => {
        hecho(blob);
      },
    }) as unknown as HTMLCanvasElement;

  it('da la dirección de la imagen', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:img');
    expect(await canvasAUrl(canvas(new Blob(['x'])))).toBe('blob:img');
  });

  it('falla si el navegador no puede crear la imagen', async () => {
    await expect(canvasAUrl(canvas(null))).rejects.toThrow(ERROR_IMAGEN);
  });
});

describe('registrarServicio', () => {
  it('registra el service worker para que la app funcione sin cobertura', () => {
    const register = vi.fn(() => Promise.resolve());
    registrarServicio({ serviceWorker: { register } } as unknown as Navigator);
    expect(register).toHaveBeenCalledWith('./sw.js');
  });

  it('no hace nada si el navegador no los admite', () => {
    expect(() => {
      registrarServicio({} as Navigator);
    }).not.toThrow();
  });

  it('un fallo al registrar no rompe la app', async () => {
    const register = vi.fn(() => Promise.reject(new Error('no')));
    registrarServicio({ serviceWorker: { register } } as unknown as Navigator);
    await Promise.resolve();
    expect(register).toHaveBeenCalled();
  });
});

describe('pedirLiberar', () => {
  it('pide al service worker que recargue las otras ventanas de la app', () => {
    const postMessage = vi.fn();
    pedirLiberar({ serviceWorker: { controller: { postMessage } } } as unknown as Navigator);
    expect(postMessage).toHaveBeenCalledWith('liberar');
  });

  it('sin service worker no hace nada', () => {
    expect(() => {
      pedirLiberar({ serviceWorker: { controller: null } } as unknown as Navigator);
      pedirLiberar({} as unknown as Navigator);
    }).not.toThrow();
  });
});
