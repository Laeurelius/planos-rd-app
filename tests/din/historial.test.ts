import { describe, expect, it } from 'vitest';
import { apuntar, deshacer, HISTORIAL_VACIO, LIMITE, rehacer, type Historial } from '../../src/din/historial.js';

describe('deshacer y rehacer', () => {
  const hecho = <T,>(r: { historial: Historial<T>; valor: T } | null): { historial: Historial<T>; valor: T } => {
    if (r === null) throw new Error('No se pudo');
    return r;
  };

  it('vuelve atrás y adelante por los cambios hechos', () => {
    const atras = hecho(deshacer(apuntar(apuntar(HISTORIAL_VACIO, 'a'), 'b'), 'c'));
    expect(atras.valor).toBe('b');
    const otra = hecho(deshacer(atras.historial, 'b'));
    expect(otra.valor).toBe('a');
    const adelante = hecho(rehacer(otra.historial, 'a'));
    expect(adelante.valor).toBe('b');
    expect(hecho(rehacer(adelante.historial, 'b')).valor).toBe('c');
  });

  it('sin nada que deshacer o rehacer no hace nada; un cambio nuevo borra lo que se podía rehacer', () => {
    expect(deshacer(HISTORIAL_VACIO, 'x')).toBeNull();
    expect(rehacer(HISTORIAL_VACIO, 'x')).toBeNull();
    const deshecho = hecho(deshacer(apuntar(HISTORIAL_VACIO, 'a'), 'b'));
    expect(deshecho.historial.adelante).toEqual(['b']);
    expect(apuntar(deshecho.historial, 'a').adelante).toEqual([]);
  });

  it('guarda como mucho los últimos cambios', () => {
    let h: Historial<number> = HISTORIAL_VACIO;
    for (let i = 0; i < LIMITE + 5; i++) h = apuntar(h, i);
    expect(h.atras).toHaveLength(LIMITE);
    expect(h.atras[0]).toBe(5);
  });
});
