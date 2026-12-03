// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Datos } from '../../src/ui/Datos.js';
import { cto } from '../dominio/fabricas.js';
import { enesimo, enviarFalso, proyecto } from './fabricas.js';

afterEach(cleanup);

describe('Datos', () => {
  it('cambia los campos de la ficha', () => {
    const enviar = enviarFalso();
    render(<Datos proyecto={proyecto()} enviar={enviar} />);
    fireEvent.input(screen.getByLabelText('PON'), { target: { value: 'MONTIJOA1.2' } });
    fireEvent.input(screen.getByLabelText('Semana'), { target: { value: '26W41' } });
    fireEvent.input(screen.getByLabelText('Proyecto (municipio)'), { target: { value: 'Badajoz' } });
    fireEvent.input(screen.getByLabelText('Brigada'), { target: { value: 'CS27' } });
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'Completo' } });
    fireEvent.input(screen.getByLabelText('Modificaciones en la instalación'), { target: { value: 'Nada' } });
    expect(enviar.mock.calls.map(([a]) => a)).toEqual([
      { tipo: 'ficha', cambios: { pon: 'MONTIJOA1.2' } },
      { tipo: 'ficha', cambios: { semana: '26W41' } },
      { tipo: 'ficha', cambios: { proyecto: 'Badajoz' } },
      { tipo: 'ficha', cambios: { brigada: 'CS27' } },
      { tipo: 'ficha', cambios: { estado: 'Completo' } },
      { tipo: 'ficha', cambios: { modificaciones: 'Nada' } },
    ]);
  });

  it('gestiona las CTOs y muestra la suma de UUII', () => {
    const enviar = enviarFalso();
    render(<Datos proyecto={proyecto({ ctos: [cto('115033', 30), cto('115', 4, false)] })} enviar={enviar} />);
    expect(screen.getByText('UUIIs: 30 · CTOS INST.: Todas menos 115')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('"115" no parece');
    fireEvent.input(enesimo(screen.getAllByLabelText('Código CTO'), 0), { target: { value: '115034' } });
    fireEvent.input(enesimo(screen.getAllByLabelText('UUII'), 0), { target: { value: '8' } });
    fireEvent.click(enesimo(screen.getAllByLabelText('Instalada'), 1));
    fireEvent.click(enesimo(screen.getAllByRole('button', { name: 'Quitar CTO' }), 0));
    fireEvent.click(screen.getByRole('button', { name: 'Añadir CTO' }));
    expect(enviar.mock.calls.map(([a]) => a)).toEqual([
      { tipo: 'cto', indice: 0, cambios: { codigo: '115034' } },
      { tipo: 'cto', indice: 0, cambios: { uuii: 8 } },
      { tipo: 'cto', indice: 1, cambios: { instalada: true } },
      { tipo: 'quitarCto', indice: 0 },
      { tipo: 'nuevaCto' },
    ]);
  });

  it('pone el número a las cajas nuevas pendientes cuando lo da el coordinador', () => {
    const enviar = enviarFalso();
    render(<Datos proyecto={proyecto({ ctos: [cto('NUEVA 1', 4), cto('115033', 30)] })} enviar={enviar} />);
    expect(screen.getByRole('heading', { name: 'Cajas pendientes de número' })).toBeTruthy();
    const poner = screen.getByRole('button', { name: 'Poner número a NUEVA 1' });
    fireEvent.click(poner);
    fireEvent.input(screen.getByLabelText('Número de NUEVA 1'), { target: { value: '115999' } });
    fireEvent.click(poner);
    expect(enviar.mock.calls.map(([a]) => a)).toEqual([{ tipo: 'renombrarCto', de: 'NUEVA 1', a: '115999' }]);
  });

  it('sin cajas pendientes no enseña ese apartado', () => {
    render(<Datos proyecto={proyecto({ ctos: [cto('115033', 30)] })} enviar={enviarFalso()} />);
    expect(screen.queryByText('Cajas pendientes de número')).toBeNull();
  });
});
