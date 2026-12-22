// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrirAlmacen, type Almacen } from '../../src/app/almacen.js';
import type { PropsActualizacion } from '../../src/ui/Actualizacion.js';
import { App, type PropsApp } from '../../src/ui/App.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { proyecto } from './fabricas.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const H = { url: 'data:image/png;base64,', ancho: 842, alto: 595, iconos: [] };

const montar = async (preparar: (a: Almacen) => Promise<void> = () => Promise.resolve()): Promise<{ almacen: Almacen; props: PropsApp }> => {
  const almacen = await abrirAlmacen(new IDBFactory());
  await preparar(almacen);
  const props: PropsApp = {
    cargar: () => Promise.resolve({ almacen, medidor: medidorFijo }),
    renderizar: vi.fn(() => Promise.resolve(H)),
    plantillaDin: vi.fn(() => Promise.resolve(new Uint8Array())),
    guardar: vi.fn(),
    compartir: null,
  };
  render(<App {...props} />);
  return { almacen, props };
};

const pulsar = (nombre: string | RegExp): void => {
  fireEvent.click(screen.getByRole('button', { name: nombre }));
};

describe('App', () => {
  it('en el inicio dice la versión y avisa si hay otra nueva (si la app sabe actualizarse)', async () => {
    const almacen = await abrirAlmacen(new IDBFactory());
    const actualizacion: PropsActualizacion = { version: '2.0', buscar: () => Promise.resolve({ version: '2.1', url: 'u' }), instalar: vi.fn() };
    render(
      <App
        cargar={() => Promise.resolve({ almacen, medidor: medidorFijo })}
        renderizar={vi.fn()}
        plantillaDin={vi.fn()}
        guardar={vi.fn()}
        compartir={null}
        actualizacion={actualizacion}
      />,
    );
    expect(await screen.findByText('Versión 2.0')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Actualizar a la 2.1' })).toBeTruthy();
  });

  it('avisa si no se puede abrir el almacén', async () => {
    render(<App cargar={() => Promise.reject(new Error('sin permiso'))} renderizar={vi.fn()} plantillaDin={vi.fn()} guardar={vi.fn()} compartir={null} />);
    expect(screen.getByText('Cargando…')).toBeTruthy();
    expect((await screen.findByText(/No se pudo abrir/)).textContent).toContain('sin permiso');
  });

  it('si el arranque tarda demasiado, dice qué hacer', () => {
    vi.useFakeTimers();
    try {
      const cargar: PropsApp['cargar'] = (_avisar, paso) => {
        paso('abrir la base de los PON');
        return new Promise(() => undefined);
      };
      render(<App cargar={cargar} renderizar={vi.fn()} plantillaDin={vi.fn()} guardar={vi.fn()} compartir={null} />);
      void act(() => {
        vi.advanceTimersByTime(7999);
      });
      expect(screen.getByText('Cargando…')).toBeTruthy();
      void act(() => {
        vi.advanceTimersByTime(1);
      });
      const aviso = screen.getByText(/Está tardando más de la cuenta/);
      expect(aviso.className).toBe('aviso');
      expect(aviso.textContent).toContain('Se ha quedado en: abrir la base de los PON.');
    } finally {
      vi.useRealTimers();
    }
  });

  it('mientras carga enseña los avisos del arranque', async () => {
    render(
      <App
        cargar={(avisar) => {
          avisar('Cierra la otra ventana');
          return new Promise(() => undefined);
        }}
        renderizar={vi.fn()} plantillaDin={vi.fn()}
        guardar={vi.fn()}
        compartir={null}
      />,
    );
    expect((await screen.findByText('Cierra la otra ventana')).className).toBe('aviso');
  });

  it('crea un PON, lo guarda solo y vuelve a la lista', async () => {
    const { almacen } = await montar();
    expect(await screen.findByText('Todavía no hay ningún PON. Crea el primero.')).toBeTruthy();
    pulsar('Nuevo PON');
    expect(screen.getByRole('heading', { name: 'PON sin nombre' })).toBeTruthy();
    fireEvent.input(screen.getByLabelText('PON'), { target: { value: 'MONTIJOA1.2' } });
    expect(screen.getByRole('heading', { name: 'MONTIJOA1.2' })).toBeTruthy();
    await waitFor(async () => {
      expect((await almacen.listar())[0]?.ficha.pon).toBe('MONTIJOA1.2');
    });
    pulsar('← PONs');
    expect(await screen.findByText('MONTIJOA1.2')).toBeTruthy();
  });

  it('el PON nuevo recuerda el municipio y la brigada del último', async () => {
    await montar((a) => a.guardar(proyecto({ id: 'viejo', tramos: [tramo({ fach: 20 })] })));
    expect(await screen.findByText(/1 tramos · 20 m · 0 DIN/)).toBeTruthy();
    pulsar('Nuevo PON');
    expect(screen.getByLabelText<HTMLInputElement>('Brigada').value).toBe('CS26');
    expect(screen.getByLabelText<HTMLInputElement>('Proyecto (municipio)').value).toBe('Montijo');
  });

  it('cambia de pestaña y abre el plano guardado', async () => {
    const { props } = await montar(async (a) => {
      await a.guardar(proyecto({ ficha: { ...proyecto().ficha, pon: 'A1' }, plano: { id: 'pl', nombre: 'A1.pdf' } }));
      await a.guardarPlano('pl', new Uint8Array([1]));
    });
    fireEvent.click(await screen.findByRole('button', { name: /^A1/ }));
    const pestanas = within(screen.getByRole('navigation'));
    for (const pestana of ['Medidas', 'Tramos', 'DIN', 'Entregar', 'Plano']) {
      const boton = pestanas.getByRole('button', { name: new RegExp(pestana) });
      fireEvent.click(boton);
      expect(boton.getAttribute('aria-pressed')).toBe('true');
    }
    await waitFor(() => {
      expect(props.renderizar).toHaveBeenCalledWith(new Uint8Array([1]));
    });
  });

  it('carga un plano nuevo en un PON', async () => {
    const { almacen } = await montar();
    await screen.findByText(/Todavía no hay/);
    pulsar('Nuevo PON');
    pulsar(/Plano/);
    const entrada = screen.getByLabelText('Cargar plano vacío');
    Object.defineProperty(entrada, 'files', { value: [new File([new Uint8Array([9])], 'B2.pdf')] });
    fireEvent.change(entrada);
    expect(await screen.findByText('B2.pdf')).toBeTruthy();
    await waitFor(async () => {
      const id = (await almacen.listar())[0]?.plano?.id ?? '';
      expect(await almacen.leerPlano(id)).toEqual(new Uint8Array([9]));
    });
  });

  it('dice si los cambios están guardados en el móvil', async () => {
    const { almacen } = await montar();
    await screen.findByText(/Todavía no hay/);
    pulsar('Nuevo PON');
    const estado = await screen.findByRole('status');
    await waitFor(() => {
      expect(estado.textContent).toBe('✓ Guardado en este dispositivo');
    });
    let terminar = (): void => undefined;
    vi.spyOn(almacen, 'guardar').mockReturnValueOnce(new Promise((r) => { terminar = r; }));
    fireEvent.input(screen.getByLabelText('PON'), { target: { value: 'A7' } });
    expect(screen.getByRole('status').textContent).toBe('Guardando…');
    void act(() => { terminar(); });
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('✓ Guardado en este dispositivo');
    });
  });

  it('avisa si no se ha podido guardar', async () => {
    const { almacen } = await montar();
    await screen.findByText(/Todavía no hay/);
    vi.spyOn(almacen, 'guardar').mockRejectedValue(new Error('lleno'));
    pulsar('Nuevo PON');
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('⚠ No se ha podido guardar: lleno');
    });
  });

  it('abre el diario de trabajo desde el inicio y vuelve', async () => {
    await montar();
    await screen.findByText(/Todavía no hay ningún PON/);
    pulsar('Diario de trabajo');
    expect(await screen.findByText('Todavía no hay nada en el diario.')).toBeTruthy();
    pulsar('← PONs');
    expect(await screen.findByRole('button', { name: 'Nuevo PON' })).toBeTruthy();
  });

  it('borra un PON solo si se confirma', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true));
    const { almacen } = await montar((a) => a.guardar(proyecto({ ficha: { ...proyecto().ficha, pon: 'A1' } })));
    fireEvent.click(await screen.findByRole('button', { name: 'Borrar A1' }));
    pulsar('Borrar A1');
    await waitFor(async () => {
      expect(await almacen.listar()).toEqual([]);
    });
    expect(await screen.findByText(/Todavía no hay/)).toBeTruthy();
  });

  it('carga las capas de QField desde la pantalla de inicio y las guarda', async () => {
    const { almacen } = await montar();
    await screen.findByText(/Todavía no hay/);
    const entrada = screen.getByLabelText('Cargar capas de QField');
    const capas = { version: 1, municipio: 'MONTIJO', generado: '2026-12-02', zonas: [], ctos: [], rutas: [] };
    Object.defineProperty(entrada, 'files', { value: [new File([JSON.stringify(capas)], 'capas.json')], configurable: true });
    fireEvent.change(entrada);
    expect(await screen.findByText('MONTIJO · 0 PON · 0 cajas · del 2026-12-02')).toBeTruthy();
    expect(await almacen.listarCapas()).toEqual([capas]);
  });
});
