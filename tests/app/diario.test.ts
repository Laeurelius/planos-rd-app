import { describe, expect, it } from 'vitest';
import { entradaNueva, fechaLocal, ordenDiario, trabajoDelDia } from '../../src/app/diario.js';
import type { Mensaje } from '../../src/app/proyecto.js';
import { proyecto } from '../ui/fabricas.js';

const a = (dia: number, hora = 9): number => new Date(2026, 11, dia, hora, 30).getTime();
const mensaje = (id: string, texto: string, hora: number): Mensaje => ({ id, texto, hora });

describe('fechaLocal', () => {
  it('da el día en hora del móvil, como AAAA-MM-DD', () => {
    expect(fechaLocal(a(9, 23))).toBe('2026-12-09');
    expect(fechaLocal(new Date(2026, 0, 3, 0, 5).getTime())).toBe('2026-01-03');
  });
});

describe('entradaNueva', () => {
  it('empieza vacía, en el día que se le diga', () => {
    expect(entradaNueva('e1', '2026-12-09')).toEqual({ id: 'e1', fecha: '2026-12-09', texto: '', metros: 0 });
  });
});

describe('trabajoDelDia', () => {
  it('suma los metros de cable y malla de las medidas de ese día en todos los PON', () => {
    const a12 = proyecto({
      id: 'a',
      ficha: { ...proyecto().ficha, pon: 'MONTIJOA1.2' },
      medidas: [
        mensaje('1', '500 punta en a\n400 punta en b\n450-420 malla', a(9)),
        mensaje('2', '400 punta en b\n300 punta en c', a(8)),
      ],
    });
    const a7 = proyecto({ id: 'b', ficha: { ...proyecto().ficha, pon: '' }, medidas: [mensaje('3', '900 punta en x\n850 punta en y', a(9, 18))] });
    const vacio = proyecto({ id: 'c', medidas: [] });
    expect(trabajoDelDia([a12, a7, vacio], '2026-12-09')).toEqual({ cable: 150, malla: 30, pons: ['MONTIJOA1.2', 'PON sin nombre'] });
    expect(trabajoDelDia([a12], '2026-12-01')).toEqual({ cable: 0, malla: 0, pons: [] });
  });
});

describe('ordenDiario', () => {
  it('lo más reciente arriba', () => {
    const lista = [entradaNueva('1', '2026-12-01'), entradaNueva('2', '2026-12-09'), entradaNueva('3', '2026-11-30')];
    expect(ordenDiario(lista).map((e) => e.id)).toEqual(['2', '1', '3']);
  });
});
