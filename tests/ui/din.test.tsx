// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CapasMunicipio } from '../../src/capas/tipos.js';
import type { Din } from '../../src/din/tipos.js';
import { Dins } from '../../src/ui/din/Dins.js';
import { din114680, planta, vertical } from '../din/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { enesimo, enviarFalso, plantillaDeDin, proyecto } from './fabricas.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderizar = vi.fn((_b: Uint8Array) => Promise.resolve({ url: 'data:image/png;base64,UExBTlRJTExB', ancho: 1191, alto: 842, iconos: [] }));

const COLON = { cto: '114680', via: 'AVENIDA COLON', numero: '10', uuii: 20, tipo: 'INTERIOR', pon: 'MONTIJOA1.2' };
const CAPAS: CapasMunicipio = { version: 1, municipio: 'BADAJOZ', generado: 'hoy', zonas: [], ctos: [], rutas: [], edificios: [COLON] };

const montar = (dins: readonly Din[], capas: readonly CapasMunicipio[] = []): ReturnType<typeof enviarFalso> => {
  const enviar = enviarFalso();
  render(
    <Dins proyecto={proyecto({ dins })} enviar={enviar} medidor={medidorFijo} renderizar={renderizar} plantillaDin={plantillaDeDin} guardarPlantilla={vi.fn()} capas={capas} />,
  );
  return enviar;
};
const llamadas = (enviar: ReturnType<typeof enviarFalso>): unknown[] => enviar.mock.calls.map(([a]) => a);
const enN = (etiqueta: string, i: number): HTMLElement => enesimo(screen.getAllByLabelText(etiqueta), i);
const escribir = (el: HTMLElement, value: string): void => {
  fireEvent.input(el, { target: { value } });
};
const elegir = (el: HTMLElement, value: string): void => {
  fireEvent.change(el, { target: { value } });
};
const pulsar = (nombre: string): void => {
  fireEvent.click(screen.getByRole('button', { name: nombre }));
};

describe('Dins', () => {
  it('sin DIN invita a crear uno (con la provincia del último o Badajoz)', () => {
    const enviar = montar([]);
    pulsar('Añadir DIN');
    expect(llamadas(enviar)).toEqual([{ tipo: 'nuevoDin', provincia: 'Badajoz' }]);
    cleanup();
    const otro = montar([din114680({ provincia: 'Cáceres' })]);
    pulsar('Añadir DIN');
    expect(llamadas(otro)).toEqual([{ tipo: 'nuevoDin', provincia: 'Cáceres' }]);
  });

  it('muestra el DIN elegido, su resumen y la vista previa', () => {
    montar([din114680(), din114680({ id: 'e', cto: '115000', verticales: [] })]);
    expect(screen.getByRole('button', { name: '115000.pdf' }).getAttribute('aria-pressed')).toBe('true');
    pulsar('114680 (10 y 6).pdf');
    expect(screen.getByRole('button', { name: '114680 (10 y 6).pdf' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('UUIIs: 30 · Módulos de 48: 1 · CDs: 5')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Vista previa del DIN' })).toBeTruthy();
  });

  it('cambia los datos del edificio', () => {
    const enviar = montar([din114680()]);
    escribir(screen.getByLabelText('Calle'), 'Calle Goya');
    elegir(screen.getByLabelText('Tipo de edificio'), 'demanda');
    elegir(screen.getByLabelText('Planta de la CTO'), '0');
    elegir(screen.getByLabelText('Planta de la CTO'), '-1');
    escribir(screen.getByLabelText('UUIIs (si no salen de las viviendas)'), '30');
    escribir(screen.getByLabelText('UUIIs (si no salen de las viviendas)'), '');
    expect(llamadas(enviar)).toEqual([
      { tipo: 'din', id: 'd', cambios: { calle: 'Calle Goya' } },
      { tipo: 'din', id: 'd', cambios: { tipo: 'demanda' } },
      { tipo: 'din', id: 'd', cambios: { plantaCto: 0 } },
      { tipo: 'din', id: 'd', cambios: { plantaCto: -1 } },
      { tipo: 'din', id: 'd', cambios: { uuiiManual: 30 } },
      { tipo: 'din', id: 'd', cambios: { uuiiManual: null } },
    ]);
  });

  it('al poner la CTO rellena el DIN con los edificios de las capas', () => {
    const enviar = montar([din114680({ cto: '' })], [CAPAS]);
    escribir(screen.getByLabelText('CTO'), '11468');
    escribir(screen.getByLabelText('CTO'), '114680');
    const [primera, segunda] = llamadas(enviar);
    expect(primera).toEqual({ tipo: 'din', id: 'd', cambios: { cto: '11468' } });
    expect(segunda).toMatchObject({ cambios: { cto: '114680', calle: 'AVENIDA COLON', numeros: '10', uuiiManual: 20, pon: 'MONTIJOA1.2' } });
  });

  it('enseña lo que dicen las capas de la CTO y deja volver a ponerlo tras cambiar algo', () => {
    const enviar = montar([din114680()], [CAPAS]);
    expect(screen.getByText('Según replanteo: AVENIDA COLON 10 (INTERIOR, 20 UUII)')).toBeTruthy();
    pulsar('Volver a poner lo de las capas');
    expect(llamadas(enviar)).toEqual([expect.objectContaining({ cambios: expect.objectContaining({ calle: 'AVENIDA COLON' }) as unknown })]);
    cleanup();
    montar([din114680({ cto: '999999' })], [CAPAS]);
    expect(screen.queryByText(/Según replanteo/)).toBeNull();
  });

  it('elige la plantilla de DIGI: la de 2 o la de 4 verticales', () => {
    const enviar = montar([din114680()]);
    elegir(screen.getByLabelText('Plantilla DIN'), '4');
    expect(llamadas(enviar)).toEqual([{ tipo: 'din', id: 'd', cambios: { modelo: 4 } }]);
  });

  it('la vista previa pone la plantilla original de fondo (y sin ella si no se puede abrir)', async () => {
    const { container } = render(
      <Dins proyecto={proyecto({ dins: [din114680()] })} enviar={enviarFalso()} medidor={medidorFijo} renderizar={renderizar} plantillaDin={plantillaDeDin} guardarPlantilla={vi.fn()} capas={[]} />,
    );
    await waitFor(() => {
      expect(container.querySelector('image')?.getAttribute('href')).toBe('data:image/png;base64,UExBTlRJTExB');
    });
    cleanup();
    const sin = render(
      <Dins proyecto={proyecto({ dins: [din114680()] })} enviar={enviarFalso()} medidor={medidorFijo} renderizar={() => Promise.reject(new Error('x'))} plantillaDin={plantillaDeDin} guardarPlantilla={vi.fn()} capas={[]} />,
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(sin.container.querySelector('image')).toBeNull();
    sin.unmount();
  });

  it('un edificio a demanda pide la caja y los metros de la acometida', () => {
    const enviar = montar([din114680({ tipo: 'demanda', uuiiManual: 4, plantaCto: 0 })]);
    expect(screen.getByRole('alert').textContent).toContain('Faltan los metros de la acometida');
    expect(screen.queryByLabelText('Portal')).toBeNull();
    elegir(screen.getByLabelText('Caja'), 'HTTB001');
    escribir(screen.getByLabelText('Metros acometida 12FO'), '17');
    expect(llamadas(enviar)).toEqual([
      { tipo: 'din', id: 'd', cambios: { cajaDemanda: 'HTTB001' } },
      { tipo: 'din', id: 'd', cambios: { metrosDemanda: 17 } },
    ]);
  });

  it('borra el DIN si se confirma', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true));
    const enviar = montar([din114680()]);
    pulsar('Borrar DIN');
    pulsar('Borrar DIN');
    expect(llamadas(enviar)).toEqual([{ tipo: 'quitarDin', id: 'd' }]);
  });
});

describe('Verticales del DIN', () => {
  const r1 = vertical({ id: 'r1', plantas: [planta('A,B'), planta('A,B,C')], cds: [1] });
  const r2 = vertical({ id: 'r2', plantas: [planta('A'), planta('A'), planta('A')], cds: null });
  const conVerticales = (): Din => din114680({ verticales: [r1, r2] });
  const verticales = (enviar: ReturnType<typeof enviarFalso>, n = 0): unknown => {
    const accion = enesimo(enviar.mock.calls, n)[0];
    return accion.tipo === 'din' ? accion.cambios.verticales : undefined;
  };

  it('cambia los datos de un Riser', () => {
    const enviar = montar([conVerticales()]);
    escribir(enN('Portal', 1), '12');
    elegir(enN('Fibras', 0), '48');
    escribir(enN('Metros Riser', 0), '40');
    escribir(enN('Módulo', 0), '114469B');
    elegir(enN('Caja de las CD', 0), 'HTTB001');
    expect(verticales(enviar, 0)).toEqual([r1, { ...r2, portal: '12' }]);
    expect(verticales(enviar, 1)).toEqual([{ ...r1, fibras: 48 }, r2]);
    expect(verticales(enviar, 2)).toEqual([{ ...r1, metros: 40 }, r2]);
    expect(verticales(enviar, 3)).toEqual([{ ...r1, modulo: '114469B' }, r2]);
    expect(verticales(enviar, 4)).toEqual([{ ...r1, caja: 'HTTB001' }, r2]);
    cleanup();
    const otro = montar([din114680({ verticales: [{ ...r1, fibras: 48 }] })]);
    elegir(enN('Fibras', 0), '24');
    expect(verticales(otro)).toEqual([r1]);
  });

  it('enseña todas las plantas de la plantilla, de la baja a la 10, para rellenarlas', () => {
    const enviar = montar([conVerticales()]);
    expect(screen.getAllByLabelText('PLANTA BAJA')).toHaveLength(2);
    expect(screen.getAllByLabelText('PLANTA 10')).toHaveLength(2);
    expect(screen.queryByLabelText('PLANTA 11')).toBeNull();
    escribir(enN('PLANTA 5', 1), 'A,B');
    escribir(enN('PLANTA BAJA', 0), 'A,B,C');
    escribir(enN('Locales', 1), '2');
    const vacia = planta('');
    expect(verticales(enviar, 0)).toEqual([r1, { ...r2, plantas: [planta('A'), planta('A'), planta('A'), vacia, vacia, planta('A,B')] }]);
    expect(verticales(enviar, 1)).toEqual([{ ...r1, plantas: [planta('A,B,C'), planta('A,B,C')] }, r2]);
    expect(verticales(enviar, 2)).toEqual([{ ...r1, plantas: [planta('A,B'), planta('A,B,C', 2)] }, r2]);
  });

  it('deja añadir plantas por encima de la 10 y quitarlas', () => {
    const enviar = montar([conVerticales()]);
    expect(screen.queryByRole('button', { name: /Quitar PLANTA/ })).toBeNull();
    fireEvent.click(enesimo(screen.getAllByRole('button', { name: 'Añadir planta' }), 0));
    const once = verticales(enviar) as { plantas: unknown[] }[];
    expect(once[0]?.plantas).toHaveLength(12);
    cleanup();
    const alta = vertical({ id: 'r1', plantas: Array.from({ length: 12 }, () => planta('A')), cds: [0, 11] });
    const otro = montar([din114680({ verticales: [alta] })]);
    expect(screen.getByLabelText('PLANTA 11')).toBeTruthy();
    pulsar('Quitar PLANTA 11');
    expect(verticales(otro)).toEqual([{ ...alta, plantas: alta.plantas.slice(0, 11), cds: [0] }]);
  });

  it('elige en qué plantas van las CD y vuelve a la propuesta', () => {
    const enviar = montar([conVerticales()]);
    expect(enN('CD en PLANTA 1', 0).getAttribute('aria-pressed')).toBe('true');
    expect(enN('CD en PLANTA BAJA', 0).getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryAllByRole('button', { name: 'Volver a la propuesta' })).toHaveLength(1);
    fireEvent.click(enN('CD en PLANTA BAJA', 0));
    fireEvent.click(enN('CD en PLANTA 1', 0));
    fireEvent.click(enN('CD en PLANTA 7', 1));
    pulsar('Volver a la propuesta');
    expect(verticales(enviar, 0)).toEqual([{ ...r1, cds: [0, 1] }, r2]);
    expect(verticales(enviar, 1)).toEqual([{ ...r1, cds: [] }, r2]);
    expect((verticales(enviar, 2) as { cds: unknown }[])[1]?.cds).toEqual([0, 7]);
    expect(verticales(enviar, 3)).toEqual([{ ...r1, cds: null }, r2]);
  });

  it('no deja añadir más Risers de los que caben en la plantilla', () => {
    montar([conVerticales()]);
    expect(screen.getByRole('button', { name: 'Añadir Riser' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('La plantilla de 2 verticales está completa: para más Risers elige la de 4.')).toBeTruthy();
  });

  it('añade y quita Risers', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true));
    const enviar = montar([{ ...conVerticales(), modelo: 4 }]);
    pulsar('Añadir Riser');
    pulsar('Quitar R2');
    pulsar('Quitar R2');
    expect(verticales(enviar, 0)).toEqual([r1, r2, expect.objectContaining({ fibras: 24 })]);
    expect(verticales(enviar, 1)).toEqual([r1]);
  });
});
