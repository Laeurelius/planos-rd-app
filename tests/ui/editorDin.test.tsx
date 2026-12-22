// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Din } from '../../src/din/tipos.js';
import { textoNuevo, type TextoDin } from '../../src/din/textos.js';
import { Dins } from '../../src/ui/din/Dins.js';
import { din114680 } from '../din/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { enviarFalso, plantillaDeDin, proyecto } from './fabricas.js';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1191, height: 842 } as DOMRect);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderizar = (): Promise<never> => Promise.reject(new Error('sin fondo'));
const hola: TextoDin = { ...textoNuevo('t1', { x: 100, y: 100 }), texto: 'Hola' };

const montar = (din: Din): ReturnType<typeof enviarFalso> => {
  const enviar = enviarFalso();
  render(<Dins proyecto={proyecto({ dins: [din] })} enviar={enviar} medidor={medidorFijo} renderizar={renderizar} plantillaDin={plantillaDeDin} guardarPlantilla={vi.fn()} capas={[]} />);
  return enviar;
};
const hoja = (): HTMLElement => screen.getByRole('img', { name: 'Vista previa del DIN' });
const tocarHoja = (x: number, y: number): void => {
  fireEvent.click(hoja(), { clientX: x, clientY: y });
};
const pulsar = (nombre: string): void => {
  fireEvent.click(screen.getByRole('button', { name: nombre }));
};
const textosEnviados = (enviar: ReturnType<typeof enviarFalso>): unknown[] =>
  enviar.mock.calls.map(([a]) => (a.tipo === 'din' ? a.cambios.textos : undefined));

describe('editor del DIN', () => {
  it('con "Añadir texto" pone un texto donde se toca y lo deja elegido para cambiarlo', () => {
    const enviar = montar(din114680());
    const barra = screen.getByRole('toolbar', { name: 'Editor del DIN' });
    expect(within(barra).getByRole('button', { name: 'Seleccionar' }).getAttribute('aria-pressed')).toBe('true');
    tocarHoja(300, 200);
    expect(enviar).not.toHaveBeenCalled();
    pulsar('Añadir texto');
    tocarHoja(300, 200);
    expect(textosEnviados(enviar)).toEqual([[expect.objectContaining({ texto: 'Texto', pos: { x: 300, y: 200 }, tam: 12 })]]);
  });

  it('al tocar un texto se elige y se cambia: letra, tamaño, negrita y color', () => {
    const enviar = montar(din114680({ textos: [hola] }));
    expect(screen.queryByRole('region', { name: 'Texto elegido' })).toBeNull();
    tocarHoja(105, 105);
    const panel = screen.getByRole('region', { name: 'Texto elegido' });
    expect(hoja().querySelector('rect.seleccion')).not.toBeNull();
    fireEvent.input(within(panel).getByLabelText('Texto'), { target: { value: 'CD1 aquí' } });
    pulsar('Letra más grande');
    pulsar('Letra más pequeña');
    pulsar('Negrita');
    pulsar('Color rojo');
    fireEvent.input(within(panel).getByLabelText('Otro color'), { target: { value: '#123456' } });
    expect(textosEnviados(enviar)).toEqual([
      [{ ...hola, texto: 'CD1 aquí' }],
      [{ ...hola, tam: 14 }],
      [{ ...hola, tam: 10 }],
      [{ ...hola, negrita: true }],
      [{ ...hola, color: '#e60000' }],
      [{ ...hola, color: '#123456' }],
    ]);
    expect(within(panel).getByText('12 pt')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Color negro' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('duplica y borra el texto elegido; tocar fuera lo suelta', () => {
    const enviar = montar(din114680({ textos: [hola] }));
    tocarHoja(105, 105);
    pulsar('Duplicar');
    tocarHoja(105, 105);
    pulsar('Borrar texto');
    expect(textosEnviados(enviar)).toEqual([[hola, expect.objectContaining({ texto: 'Hola', pos: { x: 110, y: 110 } })], []]);
    tocarHoja(105, 105);
    tocarHoja(600, 600);
    expect(screen.queryByRole('region', { name: 'Texto elegido' })).toBeNull();
  });

  it('se arrastra un texto para moverlo', () => {
    const enviar = montar(din114680({ textos: [hola] }));
    fireEvent.pointerDown(hoja(), { clientX: 105, clientY: 105 });
    fireEvent.pointerMove(hoja(), { clientX: 155, clientY: 125 });
    expect(hoja().querySelector('text')).not.toBeNull();
    fireEvent.pointerUp(hoja(), { clientX: 155, clientY: 125 });
    fireEvent.pointerDown(hoja(), { clientX: 600, clientY: 600 });
    fireEvent.pointerMove(hoja(), { clientX: 610, clientY: 600 });
    fireEvent.pointerUp(hoja());
    fireEvent.pointerDown(hoja(), { clientX: 105, clientY: 105 });
    fireEvent.pointerLeave(hoja());
    expect(textosEnviados(enviar)).toEqual([[{ ...hola, pos: { x: 150, y: 120 } }]]);
  });

  it('mientras se arrastra un texto la hoja se queda quieta (el dedo no la desplaza)', () => {
    const enviar = montar(din114680({ textos: [hola] }));
    expect(fireEvent.touchMove(hoja())).toBe(true);
    fireEvent.pointerDown(hoja(), { clientX: 105, clientY: 105 });
    expect(fireEvent.touchMove(hoja())).toBe(false);
    fireEvent.pointerMove(hoja(), { clientX: 125, clientY: 105 });
    fireEvent.pointerCancel(hoja());
    expect(fireEvent.touchMove(hoja())).toBe(true);
    expect(textosEnviados(enviar)).toEqual([[{ ...hola, pos: { x: 120, y: 100 } }]]);
  });

  it('con varios textos solo cambia o mueve el elegido; sin historial, deshacer no hace nada', () => {
    const otro: TextoDin = { ...textoNuevo('t2', { x: 500, y: 500 }), texto: 'Otro' };
    const enviar = montar(din114680({ textos: [hola, otro] }));
    pulsar('Deshacer');
    pulsar('Rehacer');
    tocarHoja(105, 105);
    pulsar('Negrita');
    fireEvent.pointerDown(hoja(), { clientX: 105, clientY: 105 });
    fireEvent.pointerMove(hoja(), { clientX: 115, clientY: 105 });
    fireEvent.pointerUp(hoja());
    expect(textosEnviados(enviar)).toEqual([
      [{ ...hola, negrita: true }, otro],
      [{ ...hola, pos: { x: 110, y: 100 } }, otro],
    ]);
  });

  it('deshace y rehace los cambios', () => {
    const enviar = montar(din114680({ textos: [hola] }));
    expect(screen.getByRole('button', { name: 'Deshacer' })).toHaveProperty('disabled', true);
    tocarHoja(105, 105);
    pulsar('Borrar texto');
    pulsar('Deshacer');
    pulsar('Rehacer');
    expect(textosEnviados(enviar)).toEqual([[], [hola], [hola]]);
    expect(screen.getByRole('button', { name: 'Rehacer' })).toHaveProperty('disabled', true);
  });

  it('con el teclado: Ctrl+Z, Ctrl+Y, Supr y Escape', () => {
    const enviar = montar(din114680({ textos: [hola] }));
    const tecla = (key: string, mas: KeyboardEventInit = {}, donde: Element = document.body): void => {
      fireEvent.keyDown(donde, { key, ...mas });
    };
    tecla('Delete');
    expect(enviar).not.toHaveBeenCalled();
    tocarHoja(105, 105);
    tecla('Escape');
    expect(screen.queryByRole('region', { name: 'Texto elegido' })).toBeNull();
    tocarHoja(105, 105);
    tecla('Delete', {}, screen.getByLabelText('Texto'));
    tecla('z', { ctrlKey: true }, screen.getByLabelText('Texto'));
    tecla('a');
    expect(enviar).not.toHaveBeenCalled();
    tecla('Delete');
    tecla('z', { ctrlKey: true });
    tecla('y', { ctrlKey: true });
    tecla('Z', { ctrlKey: true });
    tecla('Z', { ctrlKey: true, shiftKey: true });
    expect(textosEnviados(enviar)).toEqual([[], [hola], [hola], [hola], [hola]]);
  });

  it('los datos del edificio para el relleno automático van plegados', () => {
    montar(din114680());
    expect(screen.getByText('Datos del edificio (relleno automático)')).toBeTruthy();
  });
});
