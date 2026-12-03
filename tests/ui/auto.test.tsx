// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor, type RenderResult } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import type { CapasMunicipio } from '../../src/capas/tipos.js';
import { capasDelPon, codigosDelPon, textoCapas } from '../../src/ui/plano/auto.js';
import type { ImagenPlano } from '../../src/ui/plano/Lienzo.js';
import { Plano } from '../../src/ui/plano/Plano.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';
import { enviarFalso, proyecto } from './fabricas.js';

afterEach(cleanup);

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });
const enPlano = (q: { x: number; y: number }): { x: number; y: number } => p(100 + 2 * (q.x - 1000), 500 - 2 * (q.y - 2000));
const CAJAS = [
  ['A', p(1000, 2000)],
  ['B', p(1100, 2000)],
  ['C', p(1100, 2150)],
  ['D', p(1030, 2100)],
  ['E', p(1200, 2050)],
] as const;

const CAPAS: CapasMunicipio = {
  version: 1,
  municipio: 'MONTIJO',
  generado: 'hoy',
  zonas: [{ pon: 'MONTIJOA15.1', min: p(0, 0), max: p(1, 1) }],
  ctos: CAJAS.map(([codigo, q]) => ({ codigo, nivel: 'SN2', p: q })),
  rutas: [],
};

const IMAGEN: ImagenPlano = { url: 'data:,', ancho: 842, alto: 595, iconos: CAJAS.map(([, q]) => enPlano(q)) };

const pon = (codigos: readonly string[]): ReturnType<typeof proyecto> =>
  proyecto({
    ficha: { ...proyecto().ficha, pon: 'montijoA15.1' },
    ctos: codigos.map((codigo) => ({ codigo, uuii: 1, instalada: true })),
    tramos: [tramo({ id: 't1', origen: 'A', destino: 'B' }), tramo({ id: 't2', origen: 'A', destino: '' })],
    plano: { id: 'pl', nombre: 'MONTIJOA15.1.pdf' },
  });

const montar = (p: ReturnType<typeof proyecto>, enviar = enviarFalso()): RenderResult =>
  render(
    <Plano proyecto={p} enviar={enviar} bytes={new Uint8Array([1])} medidor={medidorFijo} renderizar={() => Promise.resolve(IMAGEN)} alCargarPlano={() => undefined} capas={[CAPAS]} />,
  );

describe('capasDelPon', () => {
  const ficha = (pon: string, municipio: string): ReturnType<typeof proyecto>['ficha'] => ({ ...proyecto().ficha, pon, proyecto: municipio });

  it('busca la zona del PON y, si no, el municipio de la ficha', () => {
    expect(capasDelPon([CAPAS], ficha(' montijoa15.1 ', ''))).toBe(CAPAS);
    expect(capasDelPon([CAPAS], ficha('NUEVO', 'Montijo'))).toBe(CAPAS);
    expect(capasDelPon([CAPAS], ficha('NUEVO', 'Mérida'))).toBeNull();
  });
});

describe('codigosDelPon', () => {
  it('junta las CTO de la ficha y las de los tramos', () => {
    expect(codigosDelPon(pon(['C', ' ']))).toEqual(['C', 'A', 'B', 'A']);
  });
});

describe('textoCapas', () => {
  it('explica si no hay capas o si no encaja', () => {
    expect(textoCapas({ tipo: 'sinCapas' })).toContain('a mano');
    expect(textoCapas({ tipo: 'sinEncaje' })).toContain('al menos 4 CTO');
  });
});

describe('etiquetas automáticas en el plano', () => {
  it('encaja el plano y pone sola la etiqueta de cada tramo, una sola vez', async () => {
    const enviar = enviarFalso();
    const p = pon(['C', 'D', 'E']);
    const { rerender } = montar(p, enviar);
    expect(await screen.findByText(/5 CTO localizadas/)).toBeTruthy();
    await waitFor(() => {
      expect(enviar).toHaveBeenCalledTimes(1);
    });
    expect(enviar.mock.calls[0]?.[0]).toMatchObject({ tipo: 'marca', marca: { tipo: 'etiqueta', tramoId: 't1', flecha: { x: 200, y: 500 } } });
    rerender(
      <Plano proyecto={{ ...p }} enviar={enviar} bytes={new Uint8Array([1])} medidor={medidorFijo} renderizar={() => Promise.resolve(IMAGEN)} alCargarPlano={() => undefined} capas={[CAPAS]} />,
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('sin bastantes CTO del PON avisa de que no encaja y no pone nada', async () => {
    const enviar = enviarFalso();
    montar(pon([]), enviar);
    expect(await screen.findByText(/No he podido encajar/)).toBeTruthy();
    expect(enviar).not.toHaveBeenCalled();
  });

  it('sin capas del PON lo dice', async () => {
    render(
      <Plano proyecto={pon([])} enviar={enviarFalso()} bytes={new Uint8Array([1])} medidor={medidorFijo} renderizar={() => Promise.resolve(IMAGEN)} alCargarPlano={() => undefined} capas={[]} />,
    );
    expect(await screen.findByText(/Sin capas de QField/)).toBeTruthy();
  });
});
