// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mensaje } from '../../src/app/proyecto.js';
import { aTramo } from '../../src/medidas/aTramos.js';
import { piezas } from '../../src/medidas/lineas.js';
import { agrupar } from '../../src/medidas/tiradas.js';
import { Medidas } from '../../src/ui/medidas/Medidas.js';
import { enesimo, enviarFalso, proyecto } from './fabricas.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const mensaje = (id: string, texto: string): Mensaje => ({ id, texto, hora: new Date(2026, 10, 25, 9, 21).getTime() });

const MENSAJES = [
  mensaje('m1', '1155-975 malla'),
  mensaje('m2', '24392 punta en nueva 1\n24342ict\n24282punta en 01e4991'),
  mensaje('m3', '(Bobina 31661) 24282 punta en nueva 2\n24062 ict\n24000 punta en 01e4991'),
];

const llamadas = (enviar: ReturnType<typeof enviarFalso>): unknown[] => enviar.mock.calls.map(([a]) => a);

describe('Medidas', () => {
  it('sin mensajes explica cómo escribirlos', () => {
    render(<Medidas proyecto={proyecto()} enviar={enviarFalso()} />);
    expect(screen.getByText(/Escribe las medidas como en el grupo/)).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Tiradas' })).toBeNull();
  });

  it('muestra los mensajes con su hora', () => {
    render(<Medidas proyecto={proyecto({ medidas: MENSAJES })} enviar={enviarFalso()} />);
    const chat = screen.getByRole('log', { name: 'Mensajes de medidas' });
    expect(within(chat).getAllByRole('article')).toHaveLength(3);
    expect(within(chat).getAllByText('09:21')).toHaveLength(3);
    expect(within(chat).getByText('1155-975 malla')).toBeTruthy();
  });

  it('envía lo escrito como un mensaje nuevo y vacía la caja', () => {
    const enviar = enviarFalso();
    render(<Medidas proyecto={proyecto()} enviar={enviar} />);
    const caja = screen.getByLabelText('Mensaje');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(enviar).not.toHaveBeenCalled();
    fireEvent.input(caja, { target: { value: '  24648 punta en 01e4990 \n' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(llamadas(enviar)).toEqual([
      { tipo: 'mensaje', mensaje: { id: expect.any(String) as unknown, texto: '24648 punta en 01e4990', hora: expect.any(Number) as unknown } },
    ]);
    expect((caja as HTMLTextAreaElement).value).toBe('');
  });

  it('borra un mensaje solo si se confirma', () => {
    const enviar = enviarFalso();
    const confirmar = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.stubGlobal('confirm', confirmar);
    render(<Medidas proyecto={proyecto({ medidas: MENSAJES })} enviar={enviar} />);
    const borrar = enesimo(screen.getAllByRole('button', { name: 'Borrar mensaje' }), 0);
    fireEvent.click(borrar);
    fireEvent.click(borrar);
    expect(llamadas(enviar)).toEqual([{ tipo: 'quitarMensaje', id: 'm1' }]);
  });

  it('agrupa las tiradas con su reparto, la malla y la bobina', () => {
    render(<Medidas proyecto={proyecto({ medidas: MENSAJES })} enviar={enviarFalso()} />);
    expect(screen.getByRole('heading', { name: 'NUEVA 1 → 01E4991' })).toBeTruthy();
    expect(screen.getByText('110 m · CAN 50 · INT 60 · Malla 180')).toBeTruthy();
    expect(screen.getByText('282 m · CAN 220 · INT 62')).toBeTruthy();
    expect(screen.getByText('Sin número de bobina: 110 m')).toBeTruthy();
    expect(screen.getByText('Bobina 31661: 282 m')).toBeTruthy();
  });

  it('pasa una tirada o todas las que faltan a la tabla de tramos', () => {
    const enviar = enviarFalso();
    const [primera] = agrupar(MENSAJES.flatMap((m) => piezas(m.texto))).tiradas;
    const hecho = aTramo(primera ?? ({} as never), 't1');
    const sinPasar = proyecto({ medidas: [...MENSAJES, mensaje('m4', '24000 punta en a\n23900 punta en b')] });
    render(<Medidas proyecto={{ ...sinPasar, tramos: [hecho] }} enviar={enviar} />);
    expect(screen.getByText('✓ En tramos (T1)')).toBeTruthy();
    fireEvent.click(enesimo(screen.getAllByRole('button', { name: 'Pasar a tramos' }), 0));
    fireEvent.click(screen.getByRole('button', { name: 'Pasar las 2 que faltan a tramos' }));
    expect(llamadas(enviar)).toEqual([
      { tipo: 'anadirTramos', tramos: [expect.objectContaining({ origen: 'NUEVA 2', destino: '01E4991', can: 220 })] },
      {
        tipo: 'anadirTramos',
        tramos: [expect.objectContaining({ origen: 'NUEVA 2' }), expect.objectContaining({ origen: 'A', can: 100 })],
      },
    ]);
  });

  it('si el tramo ya pasado no tiene lo del chat, lo actualiza en vez de crear otro', () => {
    const enviar = enviarFalso();
    const [primera] = agrupar(piezas(enesimo(MENSAJES, 1).texto)).tiradas;
    const editado = { ...aTramo(primera ?? ({} as never), 't1'), can: 999, destino: 'OTRA' };
    render(<Medidas proyecto={{ ...proyecto({ medidas: MENSAJES.slice(0, 2) }), tramos: [editado] }} enviar={enviar} />);
    expect(screen.queryByRole('button', { name: 'Pasar a tramos' })).toBeNull();
    expect(screen.getByText('El T1 tiene otros metros, malla o bobina que el chat')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar T1 con el chat' }));
    expect(llamadas(enviar)).toEqual([
      { tipo: 'tramo', id: 't1', cambios: { can: 50, fach: 0, int: 60, pos: 0, malla: { metros: 180, codigo: 'B' }, bobina: '', tirada: 'NUEVA 1>01E4991' } },
    ]);
  });

  it('marca de qué tipo son los metros de cada tirada antes de pasarla', () => {
    const enviar = enviarFalso();
    render(<Medidas proyecto={proyecto({ medidas: MENSAJES, tiposTirada: { 'NUEVA 2>01E4991': 'pos' } })} enviar={enviar} />);
    expect(screen.getByText('282 m · POS 282')).toBeTruthy();
    const tipos = screen.getAllByLabelText<HTMLSelectElement>('Tipo de metros');
    expect(tipos.map((s) => s.value)).toEqual(['', 'pos']);
    fireEvent.change(enesimo(tipos, 0), { target: { value: 'fach' } });
    fireEvent.change(enesimo(tipos, 1), { target: { value: '' } });
    expect(llamadas(enviar)).toEqual([
      { tipo: 'tipoTirada', tirada: 'NUEVA 1>01E4991', metros: 'fach' },
      { tipo: 'tipoTirada', tirada: 'NUEVA 2>01E4991', metros: null },
    ]);
  });

  it('cada malla se puede vincular a otro tramo', () => {
    const enviar = enviarFalso();
    render(<Medidas proyecto={proyecto({ medidas: MENSAJES, mallas: { '1155-975': 'NUEVA 2>01E4991' } })} enviar={enviar} />);
    expect(screen.getByText('282 m · CAN 220 · INT 62 · Malla 180')).toBeTruthy();
    const selector = screen.getByLabelText<HTMLSelectElement>('Malla 1155-975 (180 m) va con');
    expect(selector.value).toBe('NUEVA 2>01E4991');
    fireEvent.change(selector, { target: { value: 'NUEVA 1>01E4991' } });
    expect(llamadas(enviar)).toEqual([{ tipo: 'vincularMalla', malla: '1155-975', tirada: 'NUEVA 1>01E4991' }]);
  });

  it('cambia de bobina con su matrícula, que queda en el chat', () => {
    const enviar = enviarFalso();
    render(<Medidas proyecto={proyecto({ medidas: MENSAJES })} enviar={enviar} />);
    expect(screen.getByText('Bobina 31661')).toBeTruthy();
    const matricula = screen.getByLabelText('Matrícula de la bobina del cable');
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar de bobina' }));
    fireEvent.input(matricula, { target: { value: ' xk2207 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar de bobina' }));
    expect(llamadas(enviar)).toEqual([
      { tipo: 'mensaje', mensaje: { id: expect.any(String) as unknown, texto: 'Bobina XK2207', hora: expect.any(Number) as unknown } },
    ]);
    expect((matricula as HTMLInputElement).value).toBe('');
  });

  it('sin tiradas pendientes no ofrece pasarlas todas, y enseña los avisos', () => {
    const p = proyecto({ medidas: [mensaje('m1', '500 punta en a\n400 ict')] });
    render(<Medidas proyecto={p} enviar={enviarFalso()} />);
    expect(screen.queryByRole('button', { name: /que faltan/ })).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('Falta la punta final');
  });
});
