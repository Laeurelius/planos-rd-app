// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CapasMunicipio } from '../../src/capas/tipos.js';
import { Capas } from '../../src/ui/capas/Capas.js';

afterEach(cleanup);

const MONTIJO: CapasMunicipio = {
  version: 1,
  municipio: 'MONTIJO',
  generado: '2026-12-02',
  zonas: [{ pon: 'MONTIJOA1.2', min: { x: 0, y: 0 }, max: { x: 1, y: 1 } }],
  ctos: [],
  rutas: [],
};

const elegir = (texto: string): void => {
  const entrada = screen.getByLabelText('Cargar capas de QField');
  Object.defineProperty(entrada, 'files', { value: [new File([texto], 'capas-MONTIJO.json')], configurable: true });
  fireEvent.change(entrada);
};

describe('Capas', () => {
  it('sin capas explica para qué sirven', () => {
    render(<Capas capas={[]} cargar={vi.fn()} />);
    expect(screen.getByText(/situar solas las etiquetas/)).toBeTruthy();
  });

  it('enseña las capas cargadas y carga un archivo nuevo, avisando mientras lo lee', async () => {
    let terminar = (): void => undefined;
    const cargar = vi.fn((_a: File) => new Promise<void>((r) => { terminar = r; }));
    render(<Capas capas={[MONTIJO]} cargar={cargar} />);
    expect(screen.getByText('MONTIJO · 1 PON · 0 cajas · del 2026-12-02')).toBeTruthy();
    elegir('{"a":1}');
    expect(await screen.findByText(/Leyendo las capas/)).toBeTruthy();
    expect(cargar.mock.calls[0]?.[0].name).toBe('capas-MONTIJO.json');
    terminar();
    await vi.waitFor(() => {
      expect(screen.queryByText(/Leyendo las capas/)).toBeNull();
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('deja elegir cualquier archivo (.zip, .json…): en algunos móviles el filtro los bloquea', () => {
    render(<Capas capas={[]} cargar={vi.fn()} />);
    expect(screen.getByLabelText('Cargar capas de QField').getAttribute('accept')).toBeNull();
  });

  it('si el archivo no vale lo dice', async () => {
    render(<Capas capas={[]} cargar={() => Promise.reject(new Error('Ese archivo no es de capas'))} />);
    elegir('x');
    expect((await screen.findByRole('alert')).textContent).toBe('Ese archivo no es de capas');
  });
});
