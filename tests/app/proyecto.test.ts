import { describe, expect, it } from 'vitest';
import { aplicar } from '../../src/app/acciones.js';
import { nuevoId } from '../../src/app/id.js';
import { din114680 } from '../din/fabricas.js';
import { dinNuevo, plantasHasta, proyectoNuevo, tramoNuevo, verticalNueva, type Proyecto } from '../../src/app/proyecto.js';

const base = (): Proyecto => proyectoNuevo('p1', new Date('2026-10-01T10:00:00'), { proyecto: 'Montijo', brigada: 'CS26' });

describe('nuevoId', () => {
  it('no repite', () => {
    expect(new Set(Array.from({ length: 50 }, nuevoId)).size).toBe(50);
  });
});

describe('proyectoNuevo', () => {
  it('arranca con la semana de hoy y lo que se recuerda del anterior', () => {
    const p = base();
    expect(p.ficha).toMatchObject({ semana: '26W40', proyecto: 'Montijo', brigada: 'CS26', estado: 'Incompleto', pon: '' });
    expect(p.tramos).toEqual([]);
    expect(p.plano).toBeNull();
  });

  it('sin recuerdos deja los campos vacíos', () => {
    expect(proyectoNuevo('p', new Date('2026-10-01T10:00:00')).ficha.brigada).toBe('');
  });
});

describe('fábricas', () => {
  it('un tramo nuevo sale del destino del anterior', () => {
    expect(tramoNuevo([{ ...tramoNuevo([]), destino: '115032' }])).toMatchObject({ origen: '115032', destino: '' });
    expect(tramoNuevo([])).toMatchObject({ origen: '', can: 0, malla: null, embridado: false, bobina: '', tirada: null });
    // La bobina sigue siendo la del tramo anterior hasta que se cambie.
    expect(tramoNuevo([{ ...tramoNuevo([]), bobina: 'B-31661' }]).bobina).toBe('B-31661');
  });

  it('un DIN nuevo toma los datos del PON', () => {
    const din = dinNuevo(base().ficha, { pon: 'MONTIJOA1.2', provincia: 'Badajoz', plantilla: null });
    expect(din).toMatchObject({ tipo: 'riser', pon: 'MONTIJOA1.2', municipio: 'Montijo', provincia: 'Badajoz', plantaCto: 0 });
    expect(din.verticales).toHaveLength(1);
    expect(din.textos).toEqual([]);
  });

  it('una vertical nueva tiene la baja y la primera', () => {
    expect(verticalNueva().plantas).toHaveLength(2);
  });

  it('cambia el número de plantas conservando las que ya hay', () => {
    const plantas = [{ viviendas: 'A', locales: 1 }];
    expect(plantasHasta(plantas, 3)).toEqual([{ viviendas: 'A', locales: 1 }, { viviendas: '', locales: 0 }, { viviendas: '', locales: 0 }]);
    expect(plantasHasta(plantas, 0)).toEqual([{ viviendas: 'A', locales: 1 }]);
  });
});

describe('aplicar', () => {
  it('cambia la ficha', () => {
    expect(aplicar(base(), { tipo: 'ficha', cambios: { pon: 'MONTIJOA1.2' } }).ficha.pon).toBe('MONTIJOA1.2');
  });

  it('añade, cambia y quita CTOs', () => {
    let p = aplicar(base(), { tipo: 'nuevaCto' });
    p = aplicar(p, { tipo: 'cto', indice: 0, cambios: { codigo: '115033', uuii: 30 } });
    expect(p.ctos).toEqual([{ codigo: '115033', uuii: 30, instalada: true }]);
    p = aplicar(p, { tipo: 'quitarCto', indice: 0 });
    expect(p.ctos).toEqual([]);
  });

  it('añade, cambia, mueve y quita tramos (y sus etiquetas)', () => {
    let p = aplicar(base(), { tipo: 'nuevoTramo' });
    p = aplicar(p, { tipo: 'nuevoTramo' });
    const [a = '', b = ''] = p.tramos.map((t) => t.id);
    p = aplicar(p, { tipo: 'tramo', id: a, cambios: { can: 10 } });
    expect(p.tramos[0]?.can).toBe(10);
    p = aplicar(p, { tipo: 'moverTramo', id: b, paso: -1 });
    expect(p.tramos.map((t) => t.id)).toEqual([b, a]);
    p = aplicar(p, { tipo: 'moverTramo', id: b, paso: -1 });
    expect(p.tramos.map((t) => t.id)).toEqual([b, a]);
    p = aplicar(p, { tipo: 'marca', marca: { tipo: 'etiqueta', id: 'e', tramoId: a, pos: { x: 0, y: 0 }, flecha: null } });
    p = aplicar(p, { tipo: 'quitarTramo', id: a });
    expect(p.tramos).toHaveLength(1);
    expect(p.marcas).toEqual([]);
  });

  it('añade, mueve y quita marcas', () => {
    let p = aplicar(base(), { tipo: 'marca', marca: { tipo: 'noViable', id: 'x', pos: { x: 1, y: 1 } } });
    p = aplicar(p, { tipo: 'marca', marca: { tipo: 'noViable', id: 'x', pos: { x: 5, y: 5 } } });
    expect(p.marcas).toEqual([{ tipo: 'noViable', id: 'x', pos: { x: 5, y: 5 } }]);
    p = aplicar(p, { tipo: 'quitarMarca', id: 'x' });
    expect(p.marcas).toEqual([]);
  });

  it('añade, cambia y quita DINs', () => {
    let p = aplicar(base(), { tipo: 'nuevoDin', provincia: 'Badajoz' });
    const id = p.dins[0]?.id ?? '';
    p = aplicar(p, { tipo: 'din', id, cambios: { cto: '114680' } });
    expect(p.dins[0]?.cto).toBe('114680');
    p = aplicar(p, { tipo: 'quitarDin', id });
    expect(p.dins).toEqual([]);
  });

  it('el DIN nuevo usa la misma plantilla subida que el anterior', () => {
    const plantilla = { id: 'pl', nombre: 'x.pdf', relleno: false };
    const con = aplicar({ ...base(), dins: [din114680({ plantilla })] }, { tipo: 'nuevoDin', provincia: 'Badajoz' });
    expect(con.dins.at(-1)?.plantilla).toEqual(plantilla);
    expect(aplicar(base(), { tipo: 'nuevoDin', provincia: 'Badajoz' }).dins[0]?.plantilla).toBeNull();
  });

  it('guarda el plano', () => {
    expect(aplicar(base(), { tipo: 'plano', plano: { id: 'pl', nombre: 'A.pdf' } }).plano).toEqual({ id: 'pl', nombre: 'A.pdf' });
  });
});

describe('aplicar sobre listas con varios elementos', () => {
  it('cambia solo la CTO indicada y sustituye solo la marca con el mismo id', () => {
    let p = aplicar(aplicar(base(), { tipo: 'nuevaCto' }), { tipo: 'nuevaCto' });
    p = aplicar(p, { tipo: 'cto', indice: 1, cambios: { codigo: '115033' } });
    expect(p.ctos.map((c) => c.codigo)).toEqual(['', '115033']);
    p = aplicar(p, { tipo: 'marca', marca: { tipo: 'noViable', id: 'x', pos: { x: 1, y: 1 } } });
    p = aplicar(p, { tipo: 'marca', marca: { tipo: 'noViable', id: 'y', pos: { x: 2, y: 2 } } });
    p = aplicar(p, { tipo: 'marca', marca: { tipo: 'noViable', id: 'y', pos: { x: 3, y: 3 } } });
    expect(p.marcas).toEqual([
      { tipo: 'noViable', id: 'x', pos: { x: 1, y: 1 } },
      { tipo: 'noViable', id: 'y', pos: { x: 3, y: 3 } },
    ]);
  });

  it('guarda los mensajes de medidas, los quita y pasa tiradas a tramos', () => {
    let p = aplicar(base(), { tipo: 'mensaje', mensaje: { id: 'm1', texto: '500 punta en a', hora: 1 } });
    p = aplicar(p, { tipo: 'mensaje', mensaje: { id: 'm2', texto: '400 punta en b', hora: 2 } });
    expect(p.medidas.map((m) => m.id)).toEqual(['m1', 'm2']);
    p = aplicar(p, { tipo: 'quitarMensaje', id: 'm1' });
    expect(p.medidas.map((m) => m.id)).toEqual(['m2']);
    const tramo = { ...tramoNuevo([]), id: 't1', origen: 'A', destino: 'B', can: 100 };
    p = aplicar(p, { tipo: 'anadirTramos', tramos: [tramo] });
    expect(p.tramos).toEqual([tramo]);
    p = aplicar(p, { tipo: 'vincularMalla', malla: '1155-975', tirada: 'A>B' });
    p = aplicar(p, { tipo: 'vincularMalla', malla: '90-80', tirada: 'B>C' });
    expect(p.mallas).toEqual({ '1155-975': 'A>B', '90-80': 'B>C' });
    p = aplicar(p, { tipo: 'tipoTirada', tirada: 'A>B', metros: 'pos' });
    p = aplicar(p, { tipo: 'tipoTirada', tirada: 'B>C', metros: 'fach' });
    p = aplicar(p, { tipo: 'tipoTirada', tirada: 'B>C', metros: null });
    expect(p.tiposTirada).toEqual({ 'A>B': 'pos' });
  });
});
