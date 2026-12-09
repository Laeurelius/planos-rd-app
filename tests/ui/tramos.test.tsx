// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tramos } from '../../src/ui/Tramos.js';
import { tramo } from '../dominio/fabricas.js';
import { enviarFalso, proyecto } from './fabricas.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const llamadas = (enviar: ReturnType<typeof enviarFalso>): unknown[] => enviar.mock.calls.map(([a]) => a);

describe('Tramos', () => {
  it('muestra cada tramo con sus metros, el total y los avisos', () => {
    const p = proyecto({ tramos: [tramo({ id: 'a', fach: 162 }), tramo({ id: 'b' })] });
    render(<Tramos proyecto={p} enviar={enviarFalso()} />);
    expect(screen.getByText('T1 · 162 m')).toBeTruthy();
    expect(screen.getByText('Total: 162 m 12FO')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('No tiene metros');
  });

  it('sin tramos invita a añadir el primero', () => {
    const enviar = enviarFalso();
    render(<Tramos proyecto={proyecto()} enviar={enviar} />);
    fireEvent.click(screen.getByRole('button', { name: 'Añadir tramo' }));
    expect(llamadas(enviar)).toEqual([{ tipo: 'nuevoTramo' }]);
  });

  it('cambia extremos, metros, bobina y embridado', () => {
    const enviar = enviarFalso();
    render(<Tramos proyecto={proyecto({ tramos: [tramo({ id: 'a' })] })} enviar={enviar} />);
    fireEvent.input(screen.getByLabelText('Desde'), { target: { value: '01E2289' } });
    fireEvent.input(screen.getByLabelText('Hasta'), { target: { value: '114994' } });
    for (const campo of ['CAN', 'FACH', 'INT', 'POS']) {
      fireEvent.input(screen.getByLabelText(campo), { target: { value: '5' } });
    }
    fireEvent.input(screen.getByLabelText('Bobina del cable (matrícula)'), { target: { value: 'xk2207' } });
    fireEvent.click(screen.getByLabelText('Embridado (sin taladrar)'));
    expect(llamadas(enviar)).toEqual([
      { tipo: 'tramo', id: 'a', cambios: { origen: '01E2289' } },
      { tipo: 'tramo', id: 'a', cambios: { destino: '114994' } },
      { tipo: 'tramo', id: 'a', cambios: { can: 5 } },
      { tipo: 'tramo', id: 'a', cambios: { fach: 5 } },
      { tipo: 'tramo', id: 'a', cambios: { int: 5 } },
      { tipo: 'tramo', id: 'a', cambios: { pos: 5 } },
      { tipo: 'tramo', id: 'a', cambios: { bobina: 'XK2207' } },
      { tipo: 'tramo', id: 'a', cambios: { embridado: true } },
    ]);
  });

  it('pone y quita la malla, y cambia su código', () => {
    const enviar = enviarFalso();
    const { rerender } = render(<Tramos proyecto={proyecto({ tramos: [tramo({ id: 'a', can: 30 })] })} enviar={enviar} />);
    expect(screen.getByLabelText<HTMLSelectElement>('Código malla').disabled).toBe(true);
    fireEvent.input(screen.getByLabelText('Malla (m)'), { target: { value: '12' } });
    const conMalla = proyecto({ tramos: [tramo({ id: 'a', can: 30, malla: { metros: 12, codigo: 'B' } })] });
    rerender(<Tramos proyecto={conMalla} enviar={enviar} />);
    fireEvent.change(screen.getByLabelText('Código malla'), { target: { value: 'X' } });
    fireEvent.input(screen.getByLabelText('Malla (m)'), { target: { value: '20' } });
    fireEvent.input(screen.getByLabelText('Malla (m)'), { target: { value: '' } });
    expect(llamadas(enviar)).toEqual([
      { tipo: 'tramo', id: 'a', cambios: { malla: { metros: 12, codigo: 'B' } } },
      { tipo: 'tramo', id: 'a', cambios: { malla: { metros: 12, codigo: 'X' } } },
      { tipo: 'tramo', id: 'a', cambios: { malla: { metros: 20, codigo: 'B' } } },
      { tipo: 'tramo', id: 'a', cambios: { malla: null } },
    ]);
  });

  it('el código no hace nada si no hay malla', () => {
    const enviar = enviarFalso();
    render(<Tramos proyecto={proyecto({ tramos: [tramo({ id: 'a' })] })} enviar={enviar} />);
    fireEvent.change(screen.getByLabelText('Código malla'), { target: { value: 'X' } });
    expect(llamadas(enviar)).toEqual([]);
  });

  it('sube, baja y borra (pidiendo confirmación)', () => {
    const enviar = enviarFalso();
    const confirmar = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.stubGlobal('confirm', confirmar);
    render(<Tramos proyecto={proyecto({ tramos: [tramo({ id: 'a' })] })} enviar={enviar} />);
    fireEvent.click(screen.getByRole('button', { name: 'Subir T1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bajar T1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Borrar T1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Borrar T1' }));
    expect(confirmar).toHaveBeenCalledWith('¿Borrar el T1?');
    expect(llamadas(enviar)).toEqual([
      { tipo: 'moverTramo', id: 'a', paso: -1 },
      { tipo: 'moverTramo', id: 'a', paso: 1 },
      { tipo: 'quitarTramo', id: 'a' },
    ]);
  });
});
