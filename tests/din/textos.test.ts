import { describe, expect, it } from 'vitest';
import { cajaDeTexto, colorDeHex, conTam, textoEn, textoNuevo, textosAPrimitivas, TAM_MAX, TAM_MIN, type TextoDin } from '../../src/din/textos.js';
import { medidorFijo } from '../pdf/medidor.js';

const t = (cambios: Partial<TextoDin> = {}): TextoDin => ({ ...textoNuevo('t1', { x: 100, y: 50 }), ...cambios });

describe('textos libres del DIN', () => {
  it('un texto nuevo sale negro, de 12 puntos y listo para escribir', () => {
    expect(textoNuevo('a', { x: 1, y: 2 })).toEqual({ id: 'a', texto: 'Texto', pos: { x: 1, y: 2 }, tam: 12, color: '#000000', negrita: false });
  });

  it('pasa el color de la paleta (#rrggbb) al del PDF', () => {
    expect(colorDeHex('#ff8000')).toEqual([1, 128 / 255, 0]);
    expect(colorDeHex('roto')).toEqual([0, 0, 0]);
  });

  it('pinta cada línea con su tamaño, color y negrita, desde la esquina de arriba', () => {
    const prims = textosAPrimitivas([t({ texto: 'CD1\nPlanta 2', tam: 10, color: '#ff0000', negrita: true })]);
    expect(prims).toEqual([
      { tipo: 'texto', x: 100, y: 58.5, texto: 'CD1', tam: 10, color: [1, 0, 0], negrita: true },
      { tipo: 'texto', x: 100, y: 70.5, texto: 'Planta 2', tam: 10, color: [1, 0, 0], negrita: true },
    ]);
  });

  it('mide la caja que ocupa (aunque esté vacío, para poder tocarlo)', () => {
    expect(cajaDeTexto(t({ texto: 'CD1\nPlanta 2', tam: 10 }), medidorFijo)).toEqual({ x: 100, y: 50, ancho: 40, alto: 24 });
    expect(cajaDeTexto(t({ texto: '', tam: 10 }), medidorFijo).ancho).toBe(10);
  });

  it('encuentra el texto tocado (el de encima si se pisan)', () => {
    const abajo = t({ id: 'abajo' });
    const arriba = t({ id: 'arriba', texto: 'Otro' });
    expect(textoEn({ x: 102, y: 55 }, [abajo, arriba], medidorFijo)?.id).toBe('arriba');
    expect(textoEn({ x: 400, y: 400 }, [abajo, arriba], medidorFijo)).toBeNull();
  });

  it('el tamaño de letra se queda entre el mínimo y el máximo', () => {
    expect(conTam(t(), 20).tam).toBe(20);
    expect(conTam(t(), 1).tam).toBe(TAM_MIN);
    expect(conTam(t(), 500).tam).toBe(TAM_MAX);
  });
});
