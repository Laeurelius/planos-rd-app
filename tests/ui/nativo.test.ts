import { describe, expect, it, vi } from 'vitest';
import { aBase64, compartirEnApp, guardarEnApp, type PuertosNativos } from '../../src/ui/nativo.js';

const archivo = (nombre: string, ...bytes: number[]): { nombre: string; bytes: Uint8Array } => ({ nombre, bytes: new Uint8Array(bytes) });

const puertos = (compartir: PuertosNativos['compartir'] = () => Promise.resolve()): PuertosNativos & { escribir: ReturnType<typeof vi.fn> } => ({
  escribir: vi.fn((nombre: string) => Promise.resolve(`file:///cache/${nombre}`)),
  compartir,
});

describe('aBase64', () => {
  it('pasa los bytes del PDF a base64, también los grandes', () => {
    expect(aBase64(new Uint8Array([77, 97, 110]))).toBe('TWFu');
    const grande = new Uint8Array(100_000).fill(65);
    expect(atob(aBase64(grande))).toHaveLength(100_000);
  });
});

describe('compartirEnApp', () => {
  it('guarda los PDF en la app y abre el menú de compartir de Android con todos', async () => {
    const compartir = vi.fn<PuertosNativos['compartir']>(() => Promise.resolve());
    const p = puertos(compartir);
    await compartirEnApp(p)([archivo('A.pdf', 1), archivo('B.pdf', 2)]);
    expect(p.escribir).toHaveBeenCalledWith('A.pdf', 'AQ==');
    expect(compartir).toHaveBeenCalledWith(['file:///cache/A.pdf', 'file:///cache/B.pdf'], 'A.pdf, B.pdf');
  });

  it('si se cierra el menú sin elegir, cuenta como cancelado y no como fallo', async () => {
    const p = puertos(() => Promise.reject(new Error('Share canceled')));
    await expect(compartirEnApp(p)([archivo('A.pdf', 1)])).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('los demás fallos se dejan tal cual', async () => {
    const p = puertos(() => Promise.reject(new Error('sin espacio')));
    await expect(compartirEnApp(p)([archivo('A.pdf', 1)])).rejects.toThrow('sin espacio');
  });
});

describe('guardarEnApp', () => {
  it('abre el menú de Android para guardar el PDF donde se quiera, sin romper si se cancela', async () => {
    const compartir = vi.fn<PuertosNativos['compartir']>(() => Promise.reject(new Error('Share canceled')));
    guardarEnApp(puertos(compartir))(archivo('A.pdf', 1));
    await vi.waitFor(() => {
      expect(compartir).toHaveBeenCalledWith(['file:///cache/A.pdf'], 'A.pdf');
    });
  });
});
