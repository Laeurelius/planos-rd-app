// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import type { JSX } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Avisos, Casilla, Numero, Selector, Texto } from '../../src/ui/campos.js';
import { Voz, type Dictar } from '../../src/ui/voz.js';

const conVoz = (dictar: Dictar, campo: JSX.Element): JSX.Element => <Voz.Provider value={dictar}>{campo}</Voz.Provider>;
const microfono = (etiqueta: string): HTMLElement => screen.getByRole('button', { name: `Dictar ${etiqueta}` });

afterEach(cleanup);

describe('campos', () => {
  it('Texto avisa de cada cambio', () => {
    const alCambiar = vi.fn();
    render(<Texto etiqueta="Calle" valor="Goya" alCambiar={alCambiar} />);
    fireEvent.input(screen.getByLabelText('Calle'), { target: { value: 'Greco' } });
    expect(alCambiar).toHaveBeenCalledWith('Greco');
  });

  it('Texto puede ser de varias líneas', () => {
    render(<Texto etiqueta="Notas" valor="a" alCambiar={vi.fn()} lineas={3} />);
    expect(screen.getByLabelText('Notas').tagName).toBe('TEXTAREA');
  });

  it('Numero muestra vacío el cero y acepta coma decimal', () => {
    const alCambiar = vi.fn();
    render(<Numero etiqueta="CAN" valor={0} alCambiar={alCambiar} />);
    const campo = screen.getByLabelText<HTMLInputElement>('CAN');
    expect(campo.value).toBe('');
    fireEvent.input(campo, { target: { value: '12,5' } });
    expect(alCambiar).toHaveBeenLastCalledWith(12.5);
    fireEvent.input(campo, { target: { value: 'abc' } });
    expect(alCambiar).toHaveBeenLastCalledWith(0);
  });

  it('Numero muestra el valor si no es cero', () => {
    render(<Numero etiqueta="FACH" valor={162} alCambiar={vi.fn()} />);
    expect(screen.getByLabelText<HTMLInputElement>('FACH').value).toBe('162');
  });

  it('Selector devuelve el valor elegido', () => {
    const alCambiar = vi.fn();
    render(<Selector etiqueta="Malla" valor="B" opciones={[['B', 'B ocupado'], ['X', 'X subconducto']]} alCambiar={alCambiar} />);
    fireEvent.change(screen.getByLabelText('Malla'), { target: { value: 'X' } });
    expect(alCambiar).toHaveBeenCalledWith('X');
  });

  it('Casilla devuelve si está marcada', () => {
    const alCambiar = vi.fn();
    render(<Casilla etiqueta="Embridado" valor={false} alCambiar={alCambiar} />);
    fireEvent.click(screen.getByLabelText('Embridado'));
    expect(alCambiar).toHaveBeenCalledWith(true);
  });

  it('Avisos no pinta nada si no hay', () => {
    const { container } = render(<Avisos lista={[]} />);
    expect(container.innerHTML).toBe('');
  });

  it('Avisos lista los avisos', () => {
    render(<Avisos lista={['T1: No tiene metros']} />);
    expect(screen.getByRole('alert').textContent).toContain('T1: No tiene metros');
  });

  it('sin dictado en el móvil no hay micrófono', () => {
    render(<Texto etiqueta="Calle" valor="" alCambiar={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Dictar Calle' })).toBeNull();
  });

  it('Texto añade lo dictado a lo escrito y avisa mientras escucha', async () => {
    const alCambiar = vi.fn();
    let decir: (t: string) => void = () => undefined;
    const dictar: Dictar = () => new Promise((r) => { decir = r; });
    render(conVoz(dictar, <Texto etiqueta="Mensaje" valor="fachada 10" alCambiar={alCambiar} lineas={3} />));
    fireEvent.click(microfono('Mensaje'));
    expect(microfono('Mensaje').getAttribute('aria-pressed')).toBe('true');
    decir('canalizado 20');
    await waitFor(() => {
      expect(alCambiar).toHaveBeenCalledWith('fachada 10 canalizado 20');
    });
    expect(microfono('Mensaje').getAttribute('aria-pressed')).toBe('false');
  });

  it('si no se oye nada o se cancela, no cambia nada; si falla, lo dice', async () => {
    const alCambiar = vi.fn();
    const { rerender } = render(conVoz(() => Promise.resolve(''), <Texto etiqueta="Calle" valor="" alCambiar={alCambiar} />));
    fireEvent.click(microfono('Calle'));
    rerender(conVoz(() => Promise.reject(new DOMException('x', 'AbortError')), <Texto etiqueta="Calle" valor="" alCambiar={alCambiar} />));
    fireEvent.click(microfono('Calle'));
    await waitFor(() => {
      expect(microfono('Calle').getAttribute('aria-pressed')).toBe('false');
    });
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(conVoz(() => Promise.reject(new Error('El dictado necesita internet')), <Texto etiqueta="Calle" valor="" alCambiar={alCambiar} />));
    fireEvent.click(microfono('Calle'));
    expect((await screen.findByRole('alert')).textContent).toBe('El dictado necesita internet');
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it('Numero se queda con el número dictado', async () => {
    const alCambiar = vi.fn();
    const { rerender } = render(conVoz(() => Promise.resolve('35 metros'), <Numero etiqueta="FACH" valor={0} alCambiar={alCambiar} />));
    fireEvent.click(microfono('FACH'));
    await waitFor(() => {
      expect(alCambiar).toHaveBeenCalledWith(35);
    });
    rerender(conVoz(() => Promise.resolve('ninguno'), <Numero etiqueta="FACH" valor={0} alCambiar={alCambiar} />));
    fireEvent.click(microfono('FACH'));
    expect((await screen.findByRole('alert')).textContent).toBe('No se ha entendido ningún número');
  });
});
