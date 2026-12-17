// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Actualizacion } from '../../src/ui/Actualizacion.js';

afterEach(cleanup);

const NOVEDAD = { version: '2.1', url: 'https://github.com/x' };

describe('Actualizacion', () => {
  it('enseña la versión instalada y no molesta si no hay otra', async () => {
    render(<Actualizacion version="2.0" buscar={() => Promise.resolve(null)} instalar={vi.fn()} />);
    expect(await screen.findByText('Versión 2.0')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('avisa de la versión nueva y la instala al pulsar', async () => {
    const instalar = vi.fn(() => Promise.resolve('Se está descargando en el navegador.'));
    render(<Actualizacion version="2.0" buscar={() => Promise.resolve(NOVEDAD)} instalar={instalar} />);
    expect(await screen.findByText('Hay una versión nueva: la 2.1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar a la 2.1' }));
    expect(screen.getByText('Descargando la versión nueva…')).toBeTruthy();
    expect(await screen.findByText('Se está descargando en el navegador.')).toBeTruthy();
    expect(instalar).toHaveBeenCalledWith(NOVEDAD);
  });

  it('si no se puede actualizar lo dice y deja volver a intentarlo', async () => {
    render(<Actualizacion version="2.0" buscar={() => Promise.resolve(NOVEDAD)} instalar={() => Promise.reject(new Error('sin red'))} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Actualizar a la 2.1' }));
    expect(await screen.findByText('No se ha podido actualizar: sin red')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Actualizar a la 2.1' })).toBeTruthy();
  });

  it('también explica los fallos que no vienen como Error', async () => {
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- así llegan algunos fallos del sistema
    render(<Actualizacion version="2.0" buscar={() => Promise.resolve(NOVEDAD)} instalar={() => Promise.reject('disco lleno')} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Actualizar a la 2.1' }));
    expect(await screen.findByText('No se ha podido actualizar: disco lleno')).toBeTruthy();
  });
});
