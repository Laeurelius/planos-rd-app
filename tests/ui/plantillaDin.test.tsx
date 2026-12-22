// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { PDFDocument } from 'pdf-lib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrirAlmacen } from '../../src/app/almacen.js';
import type { Din, PlantillaPropia } from '../../src/din/tipos.js';
import { Dins, type PropsDins } from '../../src/ui/din/Dins.js';
import { ERROR_FONDO } from '../../src/ui/din/fondo.js';
import { leerPlantilla } from '../../src/ui/din/plantilla.js';
import { din114680 } from '../din/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { enviarFalso, plantillaDeDin, proyecto } from './fabricas.js';

afterEach(cleanup);

const PROPIA: PlantillaPropia = { id: 'pl', nombre: 'encargado.pdf', relleno: false };
const renderizar: PropsDins['renderizar'] = () => Promise.resolve({ url: 'data:propia', ancho: 600, alto: 400, iconos: [] });

const pdf = async (): Promise<Uint8Array<ArrayBuffer>> => {
  const doc = await PDFDocument.create();
  doc.addPage([600, 400]);
  return new Uint8Array(await doc.save());
};

const montar = (din: Din, cambios: Partial<Omit<PropsDins, 'enviar'>> = {}): Omit<PropsDins, 'enviar'> & { enviar: ReturnType<typeof enviarFalso> } => {
  const p = {
    proyecto: proyecto({ dins: [din] }),
    enviar: enviarFalso(),
    medidor: medidorFijo,
    renderizar,
    plantillaDin: plantillaDeDin,
    guardarPlantilla: vi.fn(() => Promise.resolve()),
    capas: [],
    ...cambios,
  };
  render(<Dins {...p} />);
  return p;
};

const subir = (etiqueta: string, bytes: Uint8Array<ArrayBuffer>): void => {
  const entrada = screen.getByLabelText(etiqueta);
  Object.defineProperty(entrada, 'files', { value: [new File([bytes], 'encargado.pdf')], configurable: true });
  fireEvent.change(entrada);
};

describe('subir la plantilla DIN del encargado', () => {
  it('se guarda el PDF y el DIN pasa a usarlo, sin rellenar datos encima', async () => {
    const p = montar(din114680());
    const bytes = await pdf();
    subir('Subir plantilla vacía (PDF)', bytes);
    await waitFor(() => {
      expect(p.enviar).toHaveBeenCalled();
    });
    const [id, guardados] = vi.mocked(p.guardarPlantilla).mock.calls[0] ?? [];
    expect(guardados).toEqual(bytes);
    expect(p.enviar).toHaveBeenCalledWith({ tipo: 'din', id: 'd', cambios: { plantilla: { id, nombre: 'encargado.pdf', relleno: false } } });
  });

  it('si el archivo no vale o no se puede guardar, lo dice y no cambia nada', async () => {
    const p = montar(din114680(), { guardarPlantilla: () => Promise.reject(new Error('sin sitio')) });
    subir('Subir plantilla vacía (PDF)', new Uint8Array([1]));
    expect(await screen.findByText('Ese archivo no es un PDF que se pueda abrir')).toBeTruthy();
    subir('Subir plantilla vacía (PDF)', await pdf());
    expect(await screen.findByText('No se ha podido guardar la plantilla: sin sitio')).toBeTruthy();
    expect(p.enviar).not.toHaveBeenCalled();
  });

  it('la hoja toma el tamaño del PDF subido y no lleva los datos del edificio', async () => {
    montar(din114680({ plantilla: PROPIA }));
    expect(screen.getByText('encargado.pdf')).toBeTruthy();
    const hoja = screen.getByRole('img', { name: 'Vista previa del DIN' });
    await waitFor(() => {
      expect(hoja.getAttribute('viewBox')).toBe('0 0 600 400');
    });
    expect(hoja.querySelector('image')?.getAttribute('href')).toBe('data:propia');
    expect(hoja.querySelectorAll('text')).toHaveLength(0);
  });

  it('se puede pedir el relleno, cambiar el PDF o volver a la plantilla de la app', () => {
    const p = montar(din114680({ plantilla: PROPIA }));
    expect(screen.getByLabelText('Cambiar plantilla (PDF)')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Escribir encima los datos del edificio'));
    fireEvent.click(screen.getByRole('button', { name: 'Usar la de la app' }));
    expect(p.enviar.mock.calls.map(([a]) => a)).toEqual([
      { tipo: 'din', id: 'd', cambios: { plantilla: { ...PROPIA, relleno: true } } },
      { tipo: 'din', id: 'd', cambios: { plantilla: null } },
    ]);
  });

  it('avisa si la plantilla no se puede enseñar', async () => {
    montar(din114680({ plantilla: PROPIA }), { renderizar: () => Promise.reject(new Error('x')) });
    expect(await screen.findByText(ERROR_FONDO)).toBeTruthy();
  });

  it('lee la subida del almacén y, sin ella, la de la app', async () => {
    const almacen = await abrirAlmacen(new IDBFactory());
    const leer = leerPlantilla(almacen, (modelo) => Promise.resolve(new Uint8Array([modelo])));
    expect(await leer(din114680({ modelo: 4 }))).toEqual(new Uint8Array([4]));
    await expect(leer(din114680({ plantilla: PROPIA }))).rejects.toThrow('No encuentro la plantilla encargado.pdf: vuelve a subirla');
    await almacen.guardarPlano('pl', new Uint8Array([9]));
    expect(await leer(din114680({ plantilla: PROPIA }))).toEqual(new Uint8Array([9]));
  });
});
