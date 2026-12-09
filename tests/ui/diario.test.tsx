// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrirAlmacen, type Almacen } from '../../src/app/almacen.js';
import { Diario } from '../../src/ui/diario/Diario.js';
import { proyecto } from './fabricas.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const HOY = '2026-12-09';
const MEDIDAS = proyecto({
  ficha: { ...proyecto().ficha, pon: 'MONTIJOA1.2' },
  medidas: [{ id: 'm', texto: '500 punta en a\n180 punta en b\n450-420 malla', hora: new Date(2026, 11, 9, 10).getTime() }],
});

const montar = async (preparar: (a: Almacen) => Promise<void> = () => Promise.resolve()): Promise<{ almacen: Almacen; volver: () => void }> => {
  const almacen = await abrirAlmacen(new IDBFactory());
  await preparar(almacen);
  const volver = vi.fn();
  render(<Diario almacen={almacen} proyectos={[MEDIDAS]} hoy={HOY} alVolver={volver} />);
  return { almacen, volver };
};

const escribir = (etiqueta: string, value: string): void => {
  fireEvent.input(screen.getByLabelText(etiqueta), { target: { value } });
};
const pulsar = (nombre: string): void => {
  fireEvent.click(screen.getByRole('button', { name: nombre }));
};

describe('Diario', () => {
  it('apunta el trabajo de hoy con los metros que dice el chat de medidas', async () => {
    const { almacen } = await montar();
    expect(await screen.findByText('Todavía no hay nada en el diario.')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Fecha').value).toBe(HOY);
    expect(screen.getByText('Según el chat de medidas: 320 m de cable y 30 m de malla (MONTIJOA1.2)')).toBeTruthy();
    pulsar('Poner esos metros');
    escribir('Trabajo del día', 'Tendido de Colón a Greco');
    pulsar('Guardar en el diario');
    await waitFor(async () => {
      expect(await almacen.listarDiario()).toEqual([{ id: expect.any(String) as unknown, fecha: HOY, texto: 'Tendido de Colón a Greco', metros: 320 }]);
    });
    const dia = await screen.findByRole('article');
    expect(within(dia).getByText('Miércoles, 9 de diciembre de 2026')).toBeTruthy();
    expect(within(dia).getByText('320 m')).toBeTruthy();
    expect(screen.getByLabelText<HTMLTextAreaElement>('Trabajo del día').value).toBe('');
  });

  it('no guarda un día vacío, y en otro día sin medidas no propone metros', async () => {
    const { almacen } = await montar();
    await screen.findByText('Todavía no hay nada en el diario.');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-01' } });
    expect(screen.queryByText(/Según el chat/)).toBeNull();
    pulsar('Guardar en el diario');
    escribir('Metros', '40');
    pulsar('Guardar en el diario');
    await waitFor(async () => {
      expect((await almacen.listarDiario()).map((e) => `${e.fecha} ${String(e.metros)}`)).toEqual(['2026-12-01 40']);
    });
  });

  it('cambia un día ya apuntado (sin crear otro) y lo borra si se confirma', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true));
    const { almacen, volver } = await montar((a) => a.guardarEntrada({ id: 'e1', fecha: '2026-12-08', texto: 'Riser', metros: 60 }));
    await screen.findByText('Riser');
    pulsar('Cambiar el 2026-12-08');
    expect(screen.getByRole('heading', { name: 'Cambiar el día' })).toBeTruthy();
    escribir('Trabajo del día', 'Riser y DIN');
    pulsar('Guardar en el diario');
    await waitFor(async () => {
      expect(await almacen.listarDiario()).toEqual([{ id: 'e1', fecha: '2026-12-08', texto: 'Riser y DIN', metros: 60 }]);
    });
    pulsar('Cambiar el 2026-12-08');
    pulsar('Cancelar');
    expect(screen.getByRole('heading', { name: 'Apuntar un día' })).toBeTruthy();
    pulsar('Borrar el 2026-12-08');
    pulsar('Borrar el 2026-12-08');
    await waitFor(async () => {
      expect(await almacen.listarDiario()).toEqual([]);
    });
    pulsar('← PONs');
    expect(volver).toHaveBeenCalled();
  });
});
