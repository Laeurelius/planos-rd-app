import { describe, expect, it } from 'vitest';
import { contenidoTabla } from '../../src/asbuilt/tabla.js';
import type { Ficha } from '../../src/dominio/tipos.js';
import { cto, tramo } from '../dominio/fabricas.js';

const ficha: Ficha = {
  semana: '26W37',
  proyecto: 'Montijo',
  brigada: 'CS26',
  pon: 'MONTIJO_PEDESTALA7.',
  estado: 'Completo',
  modificaciones: 'El tramo 1 se instala con brida metálica',
};

const textoEn = (celdas: ReturnType<typeof contenidoTabla>, col: number, fila: number): string | undefined =>
  celdas.find((c) => c.zona.col[0] === col && c.zona.fila[0] === fila)?.texto;

describe('contenidoTabla', () => {
  const tramos = [
    tramo({ fach: 162 }),
    tramo({ can: 81, fach: 9, malla: { metros: 19, codigo: 'X' } }),
    tramo({ int: 4, pos: 7 }),
    tramo({ can: 1 }),
    tramo({ can: 2 }),
    tramo({ can: 29, malla: { metros: 12, codigo: 'B' } }),
  ];
  const celdas = contenidoTabla({ ficha, tramos, ctos: [cto('115033', 30), cto('115032', 45)] });

  it('rellena la cabecera (el PON ya viene impreso en la plantilla)', () => {
    expect(textoEn(celdas, 1, 0)).toBe('26W37');
    expect(textoEn(celdas, 1, 1)).toBe('Montijo');
    expect(textoEn(celdas, 1, 2)).toBe('CS26');
    expect(textoEn(celdas, 1, 3)).toBeUndefined();
    expect(textoEn(celdas, 1, 4)).toBe('Completo');
    expect(textoEn(celdas, 1, 5)).toBe('75');
    expect(textoEn(celdas, 1, 6)).toBe('Todas');
  });

  it('pone T1-T5 a la izquierda y T6-T10 a la derecha, sin ceros', () => {
    expect(textoEn(celdas, 3, 1)).toBeUndefined();
    expect(textoEn(celdas, 4, 1)).toBe('162');
    expect(textoEn(celdas, 3, 2)).toBe('81');
    expect(textoEn(celdas, 7, 2)).toBe('19X');
    expect(textoEn(celdas, 5, 3)).toBe('4');
    expect(textoEn(celdas, 6, 3)).toBe('7');
    expect(textoEn(celdas, 9, 1)).toBe('29');
    expect(textoEn(celdas, 13, 1)).toBe('12B');
  });

  it('pone el total y las modificaciones', () => {
    expect(textoEn(celdas, 8, 6)).toBe('295 m 12FO - 31 m malla');
    expect(textoEn(celdas, 14, 1)).toBe('El tramo 1 se instala con brida metálica');
  });

  it('pasa a modificaciones los tramos que no caben y avisa del embridado', () => {
    const muchos = Array.from({ length: 11 }, (_, i) => tramo({ can: i + 1, embridado: i === 10, fach: i === 10 ? 5 : 0 }));
    const texto = textoEn(contenidoTabla({ ficha: { ...ficha, modificaciones: '' }, tramos: muchos, ctos: [] }), 14, 1);
    expect(texto).toBe('T11-16 m 115033-115032: 11 CAN, 5 FACH\nTramos marcados en naranja: cable embridado, no permiten taladrar.');
  });
});

describe('contenidoTabla (tramo sobrante con malla)', () => {
  it('el tramo que no cabe lleva también su malla', () => {
    const muchos = Array.from({ length: 11 }, (_, i) => tramo({ can: 20, malla: i === 10 ? { metros: 8, codigo: 'X' } : null }));
    const texto = textoEn(contenidoTabla({ ficha: { ...ficha, modificaciones: '' }, tramos: muchos, ctos: [] }), 14, 1);
    expect(texto).toBe('T11-20 m 115033-115032: 20 CAN, 8X malla');
  });
});
