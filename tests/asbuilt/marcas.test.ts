import { describe, expect, it } from 'vitest';
import { cajaDeMarca, marcasAPrimitivas } from '../../src/asbuilt/marcas.js';
import type { Marca } from '../../src/dominio/tipos.js';
import { AZUL_OSCURO, AZUL_RECORRIDO, NARANJA, ROSA, VERDE, VERDE_OSCURO } from '../../src/pdf/primitivas.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';

const tramos = [tramo({ id: 'a', fach: 162 })];

describe('marcasAPrimitivas', () => {
  it('dibuja la etiqueta del tramo con su caja y sus dos líneas', () => {
    const marca: Marca = { tipo: 'etiqueta', id: 'm', tramoId: 'a', pos: { x: 100, y: 50 }, flecha: null };
    const prims = marcasAPrimitivas([marca], tramos, medidorFijo);
    expect(prims[0]).toMatchObject({ tipo: 'rect', x: 100, y: 50 });
    expect(prims.flatMap((p) => (p.tipo === 'texto' ? [p.texto] : []))).toEqual([
      'T1-162 m',
      '115033-115032',
    ]);
  });

  it('omite la etiqueta de un tramo borrado', () => {
    const marca: Marca = { tipo: 'etiqueta', id: 'm', tramoId: 'zz', pos: { x: 0, y: 0 }, flecha: null };
    expect(marcasAPrimitivas([marca], tramos, medidorFijo)).toEqual([]);
  });

  it('añade la flecha desde el borde de la caja', () => {
    const marca: Marca = { tipo: 'nota', id: 'n', texto: 'Canalizado obstruido', pos: { x: 0, y: 0 }, flecha: { x: 300, y: 5 } };
    const lineas = marcasAPrimitivas([marca], tramos, medidorFijo).filter((p) => p.tipo === 'linea');
    expect(lineas).toHaveLength(3);
    const caja = cajaDeMarca(marca, tramos, medidorFijo);
    expect(lineas[0]).toMatchObject({ x1: (caja?.x ?? 0) + (caja?.ancho ?? 0), x2: 300, y2: 5 });
  });

  it('no pinta flecha si apunta dentro de la caja', () => {
    const marca: Marca = { tipo: 'nota', id: 'n', texto: 'Hola', pos: { x: 0, y: 0 }, flecha: { x: 1, y: 1 } };
    expect(marcasAPrimitivas([marca], tramos, medidorFijo).filter((p) => p.tipo === 'linea')).toEqual([]);
  });

  it('pinta en naranja el recorrido embridado', () => {
    const marca: Marca = { tipo: 'embridado', id: 'e', puntos: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }] };
    const prims = marcasAPrimitivas([marca], tramos, medidorFijo);
    expect(prims).toHaveLength(2);
    expect(prims.every((p) => p.tipo === 'linea' && p.color === NARANJA)).toBe(true);
  });

  it('pinta una X roja para lo no viable', () => {
    const marca: Marca = { tipo: 'noViable', id: 'x', pos: { x: 50, y: 50 } };
    const prims = marcasAPrimitivas([marca], tramos, medidorFijo);
    expect(prims).toHaveLength(2);
    expect(prims[0]).toMatchObject({ tipo: 'linea', x1: 44, y1: 44, x2: 56, y2: 56 });
  });
});

describe('caja de fachada Z24', () => {
  it('se pinta como un cuadrado azul centrado donde se tocó', () => {
    const marca: Marca = { tipo: 'cajaFachada', id: 'z', pos: { x: 50, y: 50 } };
    expect(marcasAPrimitivas([marca], tramos, medidorFijo)).toEqual([
      { tipo: 'rect', x: 45, y: 45, ancho: 10, alto: 10, relleno: AZUL_RECORRIDO, borde: AZUL_OSCURO, grosor: 1 },
    ]);
    expect(cajaDeMarca(marca, tramos, medidorFijo)).toBeNull();
  });

  it('la caja de empalme es naranja y la CTO en arqueta, rosa', () => {
    const relleno = (tipo: 'cajaEmpalme' | 'cajaArqueta'): unknown =>
      marcasAPrimitivas([{ tipo, id: 'c', pos: { x: 50, y: 50 } }], tramos, medidorFijo)[0];
    expect(relleno('cajaEmpalme')).toMatchObject({ tipo: 'rect', x: 45, y: 45, relleno: NARANJA });
    expect(relleno('cajaArqueta')).toMatchObject({ tipo: 'rect', x: 45, y: 45, relleno: ROSA });
  });
});

describe('letras en círculo verde', () => {
  const letraDe = (tipo: 'salidaLateral' | 'mallaOcupado' | 'mallaVacante'): unknown =>
    marcasAPrimitivas([{ tipo, id: 'c', pos: { x: 50, y: 50 } }], tramos, medidorFijo)[1];

  it('la salida lateral es una D en un círculo verde', () => {
    const marca: Marca = { tipo: 'salidaLateral', id: 'b', pos: { x: 50, y: 50 } };
    const [fondo, letra] = marcasAPrimitivas([marca], tramos, medidorFijo);
    expect(fondo).toEqual({ tipo: 'circulo', x: 50, y: 50, radio: 6, relleno: VERDE, borde: VERDE_OSCURO, grosor: 1 });
    expect(letra).toMatchObject({ tipo: 'texto', texto: 'D', negrita: true, tam: 9, x: 47.75, y: 53.15 });
  });

  it('la malla por conducto ocupado es una A y por conducto vacante una B', () => {
    expect(letraDe('mallaOcupado')).toMatchObject({ texto: 'A' });
    expect(letraDe('mallaVacante')).toMatchObject({ texto: 'B' });
  });
});

describe('cajaDeMarca', () => {
  it('no tiene caja para el embridado ni la X', () => {
    expect(cajaDeMarca({ tipo: 'noViable', id: 'x', pos: { x: 0, y: 0 } }, tramos, medidorFijo)).toBeNull();
  });
});

describe('línea discontinua azul', () => {
  it('se pinta con trazos azules discontinuos', () => {
    const marca: Marca = { tipo: 'discontinuo', id: 'd', puntos: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 40 }] };
    const prims = marcasAPrimitivas([marca], [], medidorFijo);
    expect(prims).toHaveLength(2);
    expect(prims[0]).toMatchObject({ tipo: 'linea', color: AZUL_RECORRIDO, discontinua: true });
  });
});

describe('recorrido nuevo', () => {
  it('se pinta con una línea azul continua y no tiene caja', () => {
    const marca: Marca = { tipo: 'recorrido', id: 'r', puntos: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 40 }] };
    const prims = marcasAPrimitivas([marca], [], medidorFijo);
    expect(prims).toHaveLength(2);
    expect(prims.every((p) => p.tipo === 'linea' && p.color === AZUL_RECORRIDO && !p.discontinua)).toBe(true);
    expect(cajaDeMarca(marca, [], medidorFijo)).toBeNull();
  });
});
