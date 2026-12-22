// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ERROR_PLANTILLA } from '../../src/asbuilt/generar.js';
import type { Marca } from '../../src/dominio/tipos.js';
import type { ImagenPlano } from '../../src/ui/plano/Lienzo.js';
import { ERROR_ABRIR, Plano, type PropsPlano } from '../../src/ui/plano/Plano.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { enviarFalso, proyecto } from './fabricas.js';

const H: ImagenPlano = { url: 'data:image/png;base64,', ancho: 842, alto: 595, iconos: [] };
const BYTES = new Uint8Array([1, 2, 3]);
const etiquetaA: Marca = { tipo: 'etiqueta', id: 'et-a', tramoId: 'a', pos: { x: 100, y: 100 }, flecha: null };

const props = (cambios: Partial<PropsPlano> = {}): PropsPlano => ({
  proyecto: proyecto({ tramos: [tramo({ id: 'a', fach: 10 }), tramo({ id: 'b', fach: 5 })], plano: { id: 'p1', nombre: 'MONTIJOA1.H.pdf' } }),
  enviar: enviarFalso(),
  bytes: BYTES,
  medidor: medidorFijo,
  renderizar: () => Promise.resolve(H),
  alCargarPlano: vi.fn(),
  capas: [],
  ...cambios,
});

/** En la prueba el SVG ocupa 842×595 px a partir de (0,0): un píxel es un punto. */
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 842, height: 595 } as DOMRect);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tocarPlano = (x: number, y: number): void => {
  fireEvent.click(screen.getByRole('img', { name: 'Marcas del plano' }), { clientX: x, clientY: y });
};
const herramienta = (nombre: string): void => {
  fireEvent.click(screen.getByRole('button', { name: nombre }));
};
const abierto = (): Promise<unknown> => screen.findByRole('toolbar');

describe('Plano', () => {
  it('sin plano pide cargarlo y lo lee del archivo elegido', async () => {
    const p = props({ proyecto: proyecto(), bytes: null });
    render(<Plano {...p} />);
    expect(screen.getByText('Carga el plano vacío que te pasa el encargado (PDF).')).toBeTruthy();
    const entrada = screen.getByLabelText('Cargar plano vacío');
    fireEvent.change(entrada);
    Object.defineProperty(entrada, 'files', { value: [new File([new Uint8Array([7, 8])], 'A1.pdf')] });
    fireEvent.change(entrada);
    await waitFor(() => {
      expect(p.alCargarPlano).toHaveBeenCalledWith(new Uint8Array([7, 8]), 'A1.pdf');
    });
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('pone la etiqueta del tramo elegido donde se toca', async () => {
    const p = props();
    render(<Plano {...p} />);
    await abierto();
    expect(screen.getByText('MONTIJOA1.H.pdf')).toBeTruthy();
    expect(screen.getByLabelText<HTMLSelectElement>('Tramo a etiquetar').value).toBe('a');
    fireEvent.change(screen.getByLabelText('Tramo a etiquetar'), { target: { value: 'b' } });
    tocarPlano(200, 150);
    expect(p.enviar).toHaveBeenCalledWith({
      tipo: 'marca',
      marca: { tipo: 'etiqueta', id: 'et-b', tramoId: 'b', pos: { x: 200, y: 150 }, flecha: null },
    });
    fireEvent.change(screen.getByLabelText('Tramo a etiquetar'), { target: { value: '' } });
    expect(screen.getByLabelText<HTMLSelectElement>('Tramo a etiquetar').value).toBe('');
  });

  it('marca con ✓ los tramos que ya tienen etiqueta', async () => {
    render(<Plano {...props({ proyecto: { ...props().proyecto, marcas: [etiquetaA] } })} />);
    await abierto();
    expect(screen.getByRole('option', { name: 'T1 (115033 - 115032) ✓' })).toBeTruthy();
  });

  it('dibuja un tramo embridado punto a punto', async () => {
    const p = props();
    render(<Plano {...p} />);
    await abierto();
    herramienta('Embridado (naranja)');
    tocarPlano(10, 10);
    tocarPlano(50, 10);
    expect(screen.getByText('Toca los puntos del tramo embridado (2 puntos)')).toBeTruthy();
    herramienta('Terminar tramo naranja');
    expect(p.enviar).toHaveBeenCalledWith({
      tipo: 'marca',
      marca: expect.objectContaining({ tipo: 'embridado', puntos: [{ x: 10, y: 10 }, { x: 50, y: 10 }] }) as unknown,
    });
  });

  it('escribe notas y explica cada herramienta', async () => {
    const p = props();
    render(<Plano {...p} />);
    await abierto();
    herramienta('Nota');
    fireEvent.input(screen.getByLabelText('Texto de la nota'), { target: { value: 'Sin permiso' } });
    tocarPlano(30, 40);
    expect(p.enviar).toHaveBeenCalledWith({ tipo: 'marca', marca: expect.objectContaining({ tipo: 'nota', texto: 'Sin permiso' }) as unknown });
    herramienta('Flecha');
    expect(screen.getByText('Toca la etiqueta o la nota')).toBeTruthy();
    herramienta('Mover');
    expect(screen.getByText('Toca la marca que quieres mover')).toBeTruthy();
    herramienta('X roja (anulado)');
    expect(screen.getByText('Toca donde va la X de lo anulado')).toBeTruthy();
    herramienta('Caja de fachada Z24 (azul)');
    expect(screen.getByText('Toca donde se ha puesto de verdad la caja de fachada Z24')).toBeTruthy();
    herramienta('Caja de empalme (naranja)');
    expect(screen.getByText('Toca donde se ha puesto de verdad la caja de empalme')).toBeTruthy();
    herramienta('CTO en arqueta (rosa)');
    expect(screen.getByText('Toca donde se ha puesto de verdad la CTO en arqueta')).toBeTruthy();
    herramienta('Salida lateral (D verde)');
    expect(screen.getByText('Toca donde la fachada conecta con el canalizado')).toBeTruthy();
    herramienta('Malla por conducto ocupado (B verde)');
    expect(screen.getByText('Toca donde va la malla por conducto ocupado')).toBeTruthy();
    herramienta('Malla por conducto vacante (A verde)');
    expect(screen.getByText('Toca donde va la malla por conducto vacante')).toBeTruthy();
    herramienta('Borrar');
    expect(screen.getByText('Toca la marca que quieres borrar')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Borrar' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('la flecha pide un segundo toque', async () => {
    render(<Plano {...props({ proyecto: { ...props().proyecto, marcas: [etiquetaA] } })} />);
    await abierto();
    herramienta('Flecha');
    tocarPlano(105, 105);
    expect(screen.getByText('Ahora toca a dónde apunta la flecha')).toBeTruthy();
  });

  it('acerca y aleja el plano', async () => {
    render(<Plano {...props()} />);
    await abierto();
    herramienta('Acercar');
    expect(screen.getByText('150 %')).toBeTruthy();
    herramienta('Alejar');
    herramienta('Alejar');
    expect(screen.getByText('100 %')).toBeTruthy();
  });

  it('se amplía pellizcando el plano con dos dedos (con uno solo se mueve)', async () => {
    const { container } = render(<Plano {...props()} />);
    await abierto();
    const marco = container.querySelector<HTMLElement>('.marco-plano') ?? container;
    const dedos = (...xs: number[]): { touches: { clientX: number; clientY: number }[] } => ({
      touches: xs.map((clientX) => ({ clientX, clientY: 100 })),
    });
    fireEvent.touchStart(marco, dedos(100));
    fireEvent.touchMove(marco, dedos(300));
    expect(screen.getByText('100 %')).toBeTruthy();
    fireEvent.touchStart(marco, dedos(100, 200));
    fireEvent.touchMove(marco, dedos(50, 250));
    expect(screen.getByText('200 %')).toBeTruthy();
    fireEvent.touchEnd(marco, dedos(50));
    fireEvent.touchMove(marco, dedos(0, 400));
    expect(screen.getByText('200 %')).toBeTruthy();
  });

  it('en el ordenador, Ctrl y la rueda del ratón amplían donde está el cursor; sin Ctrl se desplaza', async () => {
    const { container } = render(<Plano {...props()} />);
    await abierto();
    const marco = container.querySelector('.marco-plano') ?? container;
    /** El navegador simulado no guarda Ctrl ni el cursor en los eventos de rueda: se hace con uno de ratón. */
    const rueda = (deltaY: number, ctrlKey: boolean): boolean =>
      fireEvent(marco, Object.assign(new MouseEvent('wheel', { ctrlKey, clientX: 50, clientY: 50, cancelable: true }), { deltaY }));
    expect(rueda(-100, false)).toBe(true);
    expect(screen.getByText('100 %')).toBeTruthy();
    expect(rueda(-100, true)).toBe(false);
    expect(screen.getByText('125 %')).toBeTruthy();
    rueda(100, true);
    expect(screen.getByText('100 %')).toBeTruthy();
  });

  it('avisa si el PDF no es una plantilla del encargado o no se puede abrir', async () => {
    const { unmount } = render(<Plano {...props({ renderizar: () => Promise.resolve({ ...H, ancho: 500 }) })} />);
    expect((await screen.findByRole('alert')).textContent).toBe(ERROR_PLANTILLA);
    unmount();
    render(<Plano {...props({ renderizar: () => Promise.reject(new Error('roto')) })} />);
    expect((await screen.findByRole('alert')).textContent).toBe(ERROR_ABRIR);
  });

  it('no hace nada si se cierra antes de terminar de abrir el plano', async () => {
    const terminar: ((i: ImagenPlano) => void)[] = [];
    const renderizar = (): Promise<ImagenPlano> =>
      new Promise((r) => {
        terminar.push(r);
      });
    const { unmount } = render(<Plano {...props({ renderizar })} />);
    await waitFor(() => {
      expect(terminar).toHaveLength(1);
    });
    unmount();
    await new Promise((r) => setTimeout(r, 20));
    terminar.forEach((t) => {
      t(H);
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('dibuja a dedo el recorrido nuevo y lo guarda enderezado', async () => {
    const p = props();
    render(<Plano {...p} />);
    await abierto();
    herramienta('Recorrido nuevo (azul)');
    expect(screen.getByText(/Dibuja con el dedo/)).toBeTruthy();
    const svg = screen.getByRole('img', { name: 'Marcas del plano' });
    expect(svg.getAttribute('class')).toBe('dibujando');
    fireEvent.pointerDown(svg, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 60, clientY: 11 });
    fireEvent.pointerMove(svg, { clientX: 110, clientY: 12 });
    expect(svg.querySelector('polyline')).not.toBeNull();
    fireEvent.pointerUp(svg, { clientX: 110, clientY: 12 });
    expect(svg.querySelector('polyline')).toBeNull();
    expect(p.enviar).toHaveBeenCalledWith({
      tipo: 'marca',
      marca: expect.objectContaining({ tipo: 'recorrido', puntos: [{ x: 10, y: 10 }, { x: 110, y: 10 }] }) as unknown,
    });
  });

  it('agrupa las herramientas con su icono y dice cuál está elegida', async () => {
    render(<Plano {...props()} />);
    await abierto();
    const grupos = screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'));
    expect(grupos).toEqual(['Textos', 'Líneas', 'Cajas y marcas', 'Salida y mallas', 'Editar']);
    const lineas = screen.getByRole('group', { name: 'Líneas' });
    expect(within(lineas).getAllByRole('button').map((b) => b.textContent)).toEqual(['Recorrido', 'Discontinua', 'Embridado']);
    expect(lineas.querySelectorAll('svg.icono')).toHaveLength(3);
    herramienta('CTO en arqueta (rosa)');
    expect(screen.getByRole('heading', { name: 'CTO en arqueta (rosa)' })).toBeTruthy();
  });

  it('dibuja a dedo la línea discontinua azul', async () => {
    const p = props();
    render(<Plano {...p} />);
    await abierto();
    herramienta('Línea discontinua (azul)');
    expect(screen.getByText(/Dibuja con el dedo la línea discontinua/)).toBeTruthy();
    const svg = screen.getByRole('img', { name: 'Marcas del plano' });
    fireEvent.pointerDown(svg, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 110, clientY: 12 });
    expect(svg.querySelector('polyline')?.getAttribute('stroke-dasharray')).toBe('6 4');
    fireEvent.pointerUp(svg, { clientX: 110, clientY: 12 });
    expect(p.enviar).toHaveBeenCalledWith({
      tipo: 'marca',
      marca: expect.objectContaining({ tipo: 'discontinuo', puntos: [{ x: 10, y: 10 }, { x: 110, y: 10 }] }) as unknown,
    });
  });

  it('sin la herramienta de recorrido, arrastrar no dibuja', async () => {
    const p = props();
    render(<Plano {...p} />);
    await abierto();
    const svg = screen.getByRole('img', { name: 'Marcas del plano' });
    expect(svg.getAttribute('class')).toBe('');
    fireEvent.pointerDown(svg, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(svg, { clientX: 60, clientY: 11 });
    fireEvent.pointerUp(svg);
    fireEvent.pointerLeave(svg);
    expect(svg.querySelector('polyline')).toBeNull();
  });
});
