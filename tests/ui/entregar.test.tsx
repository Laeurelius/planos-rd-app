// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { PDFDocument } from 'pdf-lib';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PLANTILLAS } from '../../src/asbuilt/plantilla.js';
import type { Archivo } from '../../src/ui/entregar/archivos.js';
import { archivosDeEntrega, avisosEntrega, nombreAsBuilt } from '../../src/ui/entregar/archivos.js';
import { Entregar, type Compartir, type PropsEntregar } from '../../src/ui/entregar/Entregar.js';
import { din114680 } from '../din/fabricas.js';
import { tramo } from '../dominio/fabricas.js';
import { enesimo, enviarFalso, plantillaDeDin, proyecto } from './fabricas.js';

let planoH: Uint8Array = new Uint8Array();

beforeAll(async () => {
  const doc = await PDFDocument.create();
  doc.addPage([PLANTILLAS.H.ancho, PLANTILLAS.H.alto]);
  planoH = await doc.save();
});

afterEach(cleanup);

const conTodo = proyecto({
  ficha: { ...proyecto().ficha, pon: 'MONTIJOA1.2' },
  tramos: [tramo({ id: 'a', fach: 10 })],
  dins: [din114680()],
  plano: { id: 'p', nombre: 'A1.pdf' },
});

const props = (cambios: Partial<PropsEntregar> = {}): PropsEntregar => ({
  proyecto: conTodo,
  enviar: enviarFalso(),
  plano: planoH,
  guardar: vi.fn(),
  compartir: null,
  plantillaDin: plantillaDeDin,
  ...cambios,
});

const nombres = (archivos: readonly Archivo[]): string[] => archivos.map((a) => a.nombre);

describe('archivos de la entrega', () => {
  it('nombra el AS-BUILT con el PON', () => {
    expect(nombreAsBuilt(conTodo)).toBe('ASBUILT MONTIJOA1.2.pdf');
    expect(nombreAsBuilt(proyecto())).toBe('ASBUILT.pdf');
  });

  it('genera el AS-BUILT (si hay plano) y un PDF por DIN', async () => {
    expect(nombres(await archivosDeEntrega(conTodo, planoH, plantillaDeDin))).toEqual(['ASBUILT MONTIJOA1.2.pdf', '114680 (10 y 6).pdf']);
    expect(nombres(await archivosDeEntrega(conTodo, null, plantillaDeDin))).toEqual(['114680 (10 y 6).pdf']);
  });

  it('reúne los avisos de la obra, del plano y de cada DIN', () => {
    expect(avisosEntrega(proyecto({ dins: [din114680({ cto: '' })] }), null)).toEqual([
      'Falta cargar el plano vacío del encargado',
      'DIN DIN (10 y 6).pdf: Falta el código de la CTO',
    ]);
    expect(avisosEntrega(conTodo, planoH)).toEqual([]);
  });
});

describe('Entregar', () => {
  it('descarga el AS-BUILT y cada DIN', async () => {
    const p = props();
    render(<Entregar {...p} />);
    expect(screen.getByText('Todo en orden')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Descargar ASBUILT MONTIJOA1.2.pdf' }));
    await waitFor(() => {
      expect(p.guardar).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Descargar 114680 (10 y 6).pdf' }).hasAttribute('disabled')).toBe(false);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Descargar 114680 (10 y 6).pdf' }));
    await waitFor(() => {
      expect(nombres(vi.mocked(p.guardar).mock.calls.map(([a]) => a))).toEqual(['ASBUILT MONTIJOA1.2.pdf', '114680 (10 y 6).pdf']);
    });
    expect(screen.queryByRole('button', { name: /Compartir/ })).toBeNull();
  });

  it('sin plano no deja descargar el AS-BUILT y avisa', () => {
    render(<Entregar {...props({ plano: null })} />);
    expect(screen.getByRole('button', { name: 'Descargar ASBUILT MONTIJOA1.2.pdf' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('alert').textContent).toContain('Falta cargar el plano');
  });

  it('comparte todos los archivos de una vez', async () => {
    const compartir = vi.fn<Compartir>(() => Promise.resolve());
    render(<Entregar {...props({ compartir })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Compartir todo' }));
    await waitFor(() => {
      expect(compartir).toHaveBeenCalledTimes(1);
    });
    expect(nombres(enesimo(compartir.mock.calls, 0)[0])).toHaveLength(2);
  });

  it('muestra el error si algo falla', async () => {
    render(<Entregar {...props({ plano: new Uint8Array([1, 2, 3]) })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Descargar ASBUILT MONTIJOA1.2.pdf' }));
    expect((await screen.findByText(/No se pudo generar/)).textContent).toContain('No se pudo generar');
  });

  it('cancelar el compartir no es un error', async () => {
    const compartir = vi.fn(() => Promise.reject(new DOMException('cancelado', 'AbortError')));
    render(<Entregar {...props({ compartir })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Compartir todo' }));
    await waitFor(() => {
      expect(compartir).toHaveBeenCalled();
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText(/No se pudo/)).toBeNull();
  });
});
