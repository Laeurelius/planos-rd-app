import { describe, expect, it } from 'vitest';
import type { Marca } from '../../src/dominio/tipos.js';
import {
  elegirHerramienta,
  ESTADO_INICIAL,
  marcaEn,
  terminarTrazo,
  tocar,
  trazar,
  tramoSinEtiqueta,
  type Contexto,
  type EstadoPlano,
} from '../../src/ui/plano/herramientas.js';
import { tramo } from '../dominio/fabricas.js';
import { medidorFijo } from '../pdf/medidor.js';

const tramos = [tramo({ id: 'a', fach: 10 }), tramo({ id: 'b', fach: 20 })];
const etiquetaA: Marca = { tipo: 'etiqueta', id: 'et-a', tramoId: 'a', pos: { x: 100, y: 100 }, flecha: null };
const nota: Marca = { tipo: 'nota', id: 'n1', texto: 'Hola', pos: { x: 300, y: 300 }, flecha: { x: 1, y: 1 } };
const equis: Marca = { tipo: 'noViable', id: 'x1', pos: { x: 50, y: 400 } };
const caja: Marca = { tipo: 'cajaFachada', id: 'z1', pos: { x: 200, y: 400 } };
const brida: Marca = { tipo: 'embridado', id: 'e1', puntos: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }] };

const ctx = (marcas: readonly Marca[] = []): Contexto => ({ marcas, tramos, medidor: medidorFijo, nuevoId: () => 'nuevo' });
const idEn = (p: { x: number; y: number }, marcas: readonly Marca[]): string | undefined => marcaEn(p, ctx(marcas))?.id;
const con = (cambios: Partial<EstadoPlano>): EstadoPlano => ({ ...ESTADO_INICIAL, ...cambios });

describe('marcaEn', () => {
  const marcas = [brida, etiquetaA, nota, equis, caja];
  it('encuentra cajas, equis, cajas de fachada y tramos embridados', () => {
    expect(idEn({ x: 205, y: 396 }, marcas)).toBe('z1');
    expect(idEn({ x: 102, y: 105 }, marcas)).toBe('et-a');
    expect(idEn({ x: 98, y: 118 }, marcas)).toBe('et-a');
    expect(idEn({ x: 305, y: 305 }, marcas)).toBe('n1');
    expect(idEn({ x: 55, y: 395 }, marcas)).toBe('x1');
    expect(idEn({ x: 50, y: 4 }, marcas)).toBe('e1');
    expect(idEn({ x: 104, y: 60 }, marcas)).toBe('e1');
  });

  it('no encuentra nada lejos ni etiquetas de tramos borrados', () => {
    expect(marcaEn({ x: 600, y: 600 }, ctx(marcas))).toBeNull();
    expect(marcaEn({ x: 50, y: 20 }, ctx([brida]))).toBeNull();
    expect(marcaEn({ x: 150, y: 50 }, ctx([brida]))).toBeNull();
    const huerfana: Marca = { ...etiquetaA, tramoId: 'zz' };
    expect(marcaEn({ x: 102, y: 105 }, ctx([huerfana]))).toBeNull();
  });

  it('un trazo de un solo punto se encuentra por cercanía', () => {
    const punto: Marca = { tipo: 'embridado', id: 'e2', puntos: [{ x: 10, y: 10 }] };
    expect(idEn({ x: 12, y: 12 }, [punto])).toBe('e2');
  });

  it('elige la de encima si se solapan', () => {
    const otra: Marca = { ...equis, id: 'x2', pos: { x: 102, y: 105 } };
    expect(idEn({ x: 102, y: 105 }, [etiquetaA, otra])).toBe('x2');
  });
});

describe('tramoSinEtiqueta', () => {
  it('da el primer tramo sin etiqueta o null', () => {
    expect(tramoSinEtiqueta(tramos, [])).toBe('a');
    expect(tramoSinEtiqueta(tramos, [etiquetaA])).toBe('b');
    expect(tramoSinEtiqueta(tramos, [etiquetaA, { ...etiquetaA, id: 'et-b', tramoId: 'b' }])).toBeNull();
  });
});

describe('elegirHerramienta', () => {
  it('olvida la selección y el trazo', () => {
    const e = elegirHerramienta(con({ seleccion: 'n1', trazo: [{ x: 1, y: 1 }] }), 'borrar');
    expect(e).toEqual(con({ herramienta: 'borrar' }));
  });
});

describe('tocar', () => {
  const p = { x: 200, y: 210 };

  it('etiqueta: pone la del tramo elegido (conservando la flecha) y pasa al siguiente', () => {
    const r = tocar(con({ herramienta: 'etiqueta', tramoId: 'a' }), p, ctx([{ ...etiquetaA, flecha: { x: 5, y: 5 } }]));
    expect(r.acciones).toEqual([{ tipo: 'marca', marca: { ...etiquetaA, pos: p, flecha: { x: 5, y: 5 } } }]);
    expect(r.estado.tramoId).toBe('b');
    const nueva = tocar(con({ herramienta: 'etiqueta', tramoId: 'b' }), p, ctx());
    expect(nueva.acciones).toEqual([{ tipo: 'marca', marca: { tipo: 'etiqueta', id: 'et-b', tramoId: 'b', pos: p, flecha: null } }]);
    expect(nueva.estado.tramoId).toBe('a');
  });

  it('etiqueta: sin tramo elegido no hace nada', () => {
    expect(tocar(con({ herramienta: 'etiqueta' }), p, ctx()).acciones).toEqual([]);
  });

  it('nota: pone el texto escrito y lo vacía; sin texto no hace nada', () => {
    const r = tocar(con({ herramienta: 'nota', textoNota: 'Sin permiso' }), p, ctx());
    expect(r.acciones).toEqual([{ tipo: 'marca', marca: { tipo: 'nota', id: 'nuevo', texto: 'Sin permiso', pos: p, flecha: null } }]);
    expect(r.estado.textoNota).toBe('');
    expect(tocar(con({ herramienta: 'nota', textoNota: '  ' }), p, ctx()).acciones).toEqual([]);
  });

  it('noViable: pone una X', () => {
    expect(tocar(con({ herramienta: 'noViable' }), p, ctx()).acciones).toEqual([
      { tipo: 'marca', marca: { tipo: 'noViable', id: 'nuevo', pos: p } },
    ]);
  });

  it('cajaFachada: pone el cuadrado azul donde se toca, y se puede mover y borrar', () => {
    expect(tocar(con({ herramienta: 'cajaFachada' }), p, ctx()).acciones).toEqual([
      { tipo: 'marca', marca: { tipo: 'cajaFachada', id: 'nuevo', pos: p } },
    ]);
    const elegir = tocar(con({ herramienta: 'mover' }), caja.pos, ctx([caja]));
    expect(tocar(elegir.estado, p, ctx([caja])).acciones).toEqual([{ tipo: 'marca', marca: { ...caja, pos: p } }]);
    expect(tocar(con({ herramienta: 'borrar' }), caja.pos, ctx([caja])).acciones).toEqual([{ tipo: 'quitarMarca', id: 'z1' }]);
  });

  it('mallaOcupado y mallaVacante: ponen su letra verde, que se encuentra y se mueve', () => {
    for (const tipo of ['mallaOcupado', 'mallaVacante'] as const) {
      expect(tocar(con({ herramienta: tipo }), p, ctx()).acciones).toEqual([{ tipo: 'marca', marca: { tipo, id: 'nuevo', pos: p } }]);
      const m: Marca = { tipo, id: 'm', pos: { x: 10, y: 10 } };
      expect(tocar(con({ herramienta: 'mover' }), { x: 12, y: 8 }, ctx([m])).estado.seleccion).toBe('m');
    }
  });

  it('salidaLateral: pone la D verde donde se toca, y se encuentra, se mueve y se borra', () => {
    expect(tocar(con({ herramienta: 'salidaLateral' }), p, ctx()).acciones).toEqual([
      { tipo: 'marca', marca: { tipo: 'salidaLateral', id: 'nuevo', pos: p } },
    ]);
    const b: Marca = { tipo: 'salidaLateral', id: 'b1', pos: { x: 10, y: 10 } };
    expect(idEn({ x: 14, y: 6 }, [b])).toBe('b1');
    expect(tocar(con({ herramienta: 'mover' }), { x: 12, y: 8 }, ctx([b])).estado.seleccion).toBe('b1');
  });

  it('cajaEmpalme y cajaArqueta: ponen la caja naranja o la rosa, que también se mueven', () => {
    for (const tipo of ['cajaEmpalme', 'cajaArqueta'] as const) {
      expect(tocar(con({ herramienta: tipo }), p, ctx()).acciones).toEqual([{ tipo: 'marca', marca: { tipo, id: 'nuevo', pos: p } }]);
      const otra: Marca = { tipo, id: 'o', pos: { x: 10, y: 10 } };
      expect(tocar(con({ herramienta: 'mover' }), { x: 12, y: 8 }, ctx([otra])).estado.seleccion).toBe('o');
    }
  });

  it('embridado: va sumando puntos y al terminar crea el tramo naranja', () => {
    const uno = tocar(con({ herramienta: 'embridado' }), { x: 1, y: 1 }, ctx());
    const dos = tocar(uno.estado, { x: 9, y: 9 }, ctx());
    expect(dos.acciones).toEqual([]);
    const fin = terminarTrazo(dos.estado, () => 'b1');
    expect(fin.acciones).toEqual([{ tipo: 'marca', marca: { tipo: 'embridado', id: 'b1', puntos: [{ x: 1, y: 1 }, { x: 9, y: 9 }] } }]);
    expect(fin.estado.trazo).toEqual([]);
    expect(terminarTrazo(uno.estado, () => 'b1').acciones).toEqual([]);
  });

  it('flecha: primero se toca la etiqueta o nota y luego a dónde apunta', () => {
    const elegir = tocar(con({ herramienta: 'flecha' }), { x: 102, y: 105 }, ctx([etiquetaA]));
    expect(elegir).toEqual({ estado: con({ herramienta: 'flecha', seleccion: 'et-a' }), acciones: [] });
    const apuntar = tocar(elegir.estado, p, ctx([etiquetaA]));
    expect(apuntar.acciones).toEqual([{ tipo: 'marca', marca: { ...etiquetaA, flecha: p } }]);
    expect(apuntar.estado.seleccion).toBeNull();
  });

  it('flecha: una X no admite flecha y una selección perdida se olvida', () => {
    expect(tocar(con({ herramienta: 'flecha' }), equis.pos, ctx([equis])).estado.seleccion).toBeNull();
    const perdida = tocar(con({ herramienta: 'flecha', seleccion: 'zz' }), p, ctx());
    expect(perdida).toEqual({ estado: con({ herramienta: 'flecha' }), acciones: [] });
    expect(tocar(con({ herramienta: 'flecha', seleccion: 'x1' }), p, ctx([equis])).acciones).toEqual([]);
  });

  it('mover: toca una marca y luego su nuevo sitio', () => {
    const elegir = tocar(con({ herramienta: 'mover' }), equis.pos, ctx([equis, nota]));
    expect(elegir.estado.seleccion).toBe('x1');
    expect(tocar(elegir.estado, p, ctx([equis])).acciones).toEqual([{ tipo: 'marca', marca: { ...equis, pos: p } }]);
    const conNota = tocar(con({ herramienta: 'mover', seleccion: 'n1' }), p, ctx([nota]));
    expect(conNota.acciones).toEqual([{ tipo: 'marca', marca: { ...nota, pos: p } }]);
  });

  it('mover: los tramos embridados no se mueven (se borran y se repiten)', () => {
    expect(tocar(con({ herramienta: 'mover' }), { x: 50, y: 0 }, ctx([brida])).estado.seleccion).toBeNull();
    expect(tocar(con({ herramienta: 'mover', seleccion: 'e1' }), p, ctx([brida])).acciones).toEqual([]);
  });

  it('borrar: quita la marca tocada; en vacío no hace nada', () => {
    expect(tocar(con({ herramienta: 'borrar' }), equis.pos, ctx([equis])).acciones).toEqual([{ tipo: 'quitarMarca', id: 'x1' }]);
    expect(tocar(con({ herramienta: 'borrar' }), p, ctx([equis])).acciones).toEqual([]);
  });
});

describe('recorrido nuevo', () => {
  const recorrido: Marca = { tipo: 'recorrido', id: 'r1', puntos: [{ x: 0, y: 200 }, { x: 100, y: 200 }] };

  it('endereza el trazo a dedo y lo guarda como recorrido', () => {
    const mano = [{ x: 0, y: 0 }, { x: 40, y: 1 }, { x: 80, y: 2 }, { x: 81, y: 50 }];
    const r = trazar(con({ herramienta: 'recorrido' }), mano, 3, ctx());
    expect(r.acciones).toEqual([
      { tipo: 'marca', marca: { tipo: 'recorrido', id: 'nuevo', puntos: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 50 }] } },
    ]);
  });

  it('con la línea discontinua también se dibuja a dedo, y se puede borrar', () => {
    const mano = [{ x: 0, y: 0 }, { x: 40, y: 1 }, { x: 80, y: 2 }];
    expect(trazar(con({ herramienta: 'discontinuo' }), mano, 3, ctx()).acciones).toEqual([
      { tipo: 'marca', marca: { tipo: 'discontinuo', id: 'nuevo', puntos: [{ x: 0, y: 0 }, { x: 80, y: 0 }] } },
    ]);
    const linea: Marca = { tipo: 'discontinuo', id: 'd1', puntos: [{ x: 0, y: 200 }, { x: 100, y: 200 }] };
    expect(tocar(con({ herramienta: 'discontinuo' }), { x: 1, y: 1 }, ctx()).acciones).toEqual([]);
    expect(tocar(con({ herramienta: 'borrar' }), { x: 50, y: 203 }, ctx([linea])).acciones).toEqual([{ tipo: 'quitarMarca', id: 'd1' }]);
  });

  it('un toque sin arrastrar o con otra herramienta no dibuja nada', () => {
    expect(trazar(con({ herramienta: 'recorrido' }), [{ x: 1, y: 1 }], 3, ctx()).acciones).toEqual([]);
    expect(trazar(con({ herramienta: 'borrar' }), [{ x: 0, y: 0 }, { x: 50, y: 0 }], 3, ctx()).acciones).toEqual([]);
  });

  it('tocar con la herramienta de recorrido no hace nada (se dibuja arrastrando)', () => {
    expect(tocar(con({ herramienta: 'recorrido' }), { x: 1, y: 1 }, ctx()).acciones).toEqual([]);
  });

  it('se puede borrar tocándolo, pero no mover', () => {
    expect(tocar(con({ herramienta: 'borrar' }), { x: 50, y: 203 }, ctx([recorrido])).acciones).toEqual([{ tipo: 'quitarMarca', id: 'r1' }]);
    expect(tocar(con({ herramienta: 'mover' }), { x: 50, y: 203 }, ctx([recorrido])).estado.seleccion).toBeNull();
    expect(tocar(con({ herramienta: 'mover', seleccion: 'r1' }), { x: 9, y: 9 }, ctx([recorrido])).acciones).toEqual([]);
  });
});
