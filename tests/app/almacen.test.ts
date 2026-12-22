import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { abrirAlmacen } from '../../src/app/almacen.js';
import { proyectoNuevo, type Proyecto } from '../../src/app/proyecto.js';
import type { CapasMunicipio } from '../../src/capas/tipos.js';
import type { Din } from '../../src/din/tipos.js';
import { din114680 } from '../din/fabricas.js';
import { tramo } from '../dominio/fabricas.js';

const abrir = (): ReturnType<typeof abrirAlmacen> => abrirAlmacen(new IDBFactory());

describe('almacén del dispositivo', () => {
  it('guarda y lista los PON, el último tocado primero', async () => {
    const almacen = await abrir();
    await almacen.guardar({ ...proyectoNuevo('a', new Date(1000)), actualizado: 1000 });
    await almacen.guardar({ ...proyectoNuevo('b', new Date(2000)), actualizado: 2000 });
    expect((await almacen.listar()).map((p) => p.id)).toEqual(['b', 'a']);
  });

  it('guarda el plano vacío y lo devuelve igual', async () => {
    const almacen = await abrir();
    await almacen.guardarPlano('pl', new Uint8Array([1, 2, 3]));
    expect(Array.from((await almacen.leerPlano('pl')) ?? [])).toEqual([1, 2, 3]);
    expect(await almacen.leerPlano('nada')).toBeNull();
  });

  it('al borrar un PON borra también su plano', async () => {
    const almacen = await abrir();
    await almacen.guardarPlano('pl', new Uint8Array([1]));
    await almacen.guardar({ ...proyectoNuevo('a', new Date(1000)), plano: { id: 'pl', nombre: 'x.pdf' } });
    await almacen.guardar(proyectoNuevo('b', new Date(1000)));
    await almacen.borrar('a');
    await almacen.borrar('b');
    await almacen.borrar('no-existe');
    expect(await almacen.listar()).toEqual([]);
    expect(await almacen.leerPlano('pl')).toBeNull();
  });

  it('al borrar un PON borra también las plantillas DIN subidas', async () => {
    const almacen = await abrir();
    await almacen.guardarPlano('din', new Uint8Array([1]));
    const dins = [din114680({ plantilla: { id: 'din', nombre: 'x.pdf', relleno: false } }), din114680({ id: 'e' })];
    await almacen.guardar({ ...proyectoNuevo('a', new Date(1000)), dins });
    await almacen.borrar('a');
    expect(await almacen.leerPlano('din')).toBeNull();
  });

  it('falla si el navegador no deja abrir la base de datos', async () => {
    const rota = {
      open: () => {
        const peticion = { error: new Error('sin permiso') } as unknown as IDBOpenDBRequest;
        setTimeout(() => {
          peticion.onerror?.(new Event('error'));
        }, 0);
        return peticion;
      },
    } as unknown as globalThis.IDBFactory;
    await expect(abrirAlmacen(rota)).rejects.toThrow('sin permiso');
  });

  it('da un error claro si la base de datos falla sin decir por qué', async () => {
    const rota = {
      open: () => {
        const peticion = { error: null } as unknown as IDBOpenDBRequest;
        setTimeout(() => {
          peticion.onerror?.(new Event('error'));
        }, 0);
        return peticion;
      },
    } as unknown as globalThis.IDBFactory;
    await expect(abrirAlmacen(rota)).rejects.toThrow('Error de la base de datos');
  });

  it('los PON guardados antes del chat de medidas salen con el chat vacío', async () => {
    const almacen = await abrir();
    const { medidas: _sin, mallas: _tampoco, tiposTirada: _ni, ...viejo } = proyectoNuevo('v', new Date(1000));
    const { bobina: _b, tirada: _t, ...tramoViejo } = tramo({ id: 't' });
    await almacen.guardar({ ...viejo, tramos: [tramoViejo] } as unknown as Proyecto);
    const [leido] = await almacen.listar();
    expect(leido?.medidas).toEqual([]);
    expect(leido?.mallas).toEqual({});
    expect(leido?.tiposTirada).toEqual({});
    expect(leido?.tramos).toEqual([tramo({ id: 't' })]);
  });

  it('los DIN guardados antes de elegir plantilla usan la de 2 verticales, o la de 4 si tienen más Risers', async () => {
    const almacen = await abrir();
    const { modelo: _sin, textos: _tampoco, plantilla: _ni, ...viejo } = din114680();
    const cuatro = { ...viejo, id: 'e', verticales: [...viejo.verticales, ...viejo.verticales] };
    await almacen.guardar({ ...proyectoNuevo('v', new Date(1000)), dins: [viejo, cuatro] as unknown as Din[] });
    expect((await almacen.listar())[0]?.dins.map((d) => d.modelo)).toEqual([2, 4]);
    expect((await almacen.listar())[0]?.dins.map((d) => d.textos)).toEqual([[], []]);
    expect((await almacen.listar())[0]?.dins.map((d) => d.plantilla)).toEqual([null, null]);
  });

  it('guarda el diario de trabajo, lo cambia, lo lista por fecha y lo borra', async () => {
    const almacen = await abrir();
    await almacen.guardarEntrada({ id: 'e1', fecha: '2026-12-08', texto: 'Tendido calle Colón', metros: 250 });
    await almacen.guardarEntrada({ id: 'e2', fecha: '2026-12-09', texto: 'DIN', metros: 0 });
    await almacen.guardarEntrada({ id: 'e1', fecha: '2026-12-08', texto: 'Tendido calle Colón y Greco', metros: 320 });
    expect(await almacen.listarDiario()).toEqual([
      { id: 'e2', fecha: '2026-12-09', texto: 'DIN', metros: 0 },
      { id: 'e1', fecha: '2026-12-08', texto: 'Tendido calle Colón y Greco', metros: 320 },
    ]);
    await almacen.borrarEntrada('e2');
    expect((await almacen.listarDiario()).map((e) => e.id)).toEqual(['e1']);
  });

  it('guarda las capas de cada municipio (las nuevas sustituyen a las viejas)', async () => {
    const almacen = await abrir();
    const capas = (municipio: string, generado: string): CapasMunicipio =>
      ({ version: 1, municipio, generado, zonas: [], ctos: [], rutas: [] });
    await almacen.guardarCapas(capas('MONTIJO', '2026-11-01'));
    await almacen.guardarCapas(capas('MONTIJO', '2026-12-02'));
    await almacen.guardarCapas(capas('MERIDA', '2026-12-01'));
    expect((await almacen.listarCapas()).map((c) => `${c.municipio} ${c.generado}`)).toEqual([
      'MERIDA 2026-12-01',
      'MONTIJO 2026-12-02',
    ]);
  });

  it('una base de datos de la versión anterior se amplía sin perder los PON', async () => {
    const fabrica = new IDBFactory();
    const vieja = fabrica.open('planos-digi', 1);
    await new Promise<void>((listo) => {
      vieja.onupgradeneeded = (): void => {
        vieja.result.createObjectStore('proyectos', { keyPath: 'id' }).put(proyectoNuevo('viejo', new Date(5)));
        vieja.result.createObjectStore('planos');
      };
      vieja.onsuccess = (): void => {
        vieja.result.close();
        listo();
      };
    });
    const almacen = await abrirAlmacen(fabrica);
    expect((await almacen.listar()).map((p) => p.id)).toEqual(['viejo']);
    expect(await almacen.listarCapas()).toEqual([]);
  });

  it('aunque otra ventana tenga abierta la versión anterior, abre sin quedarse esperando', async () => {
    const fabrica = new IDBFactory();
    await new Promise<IDBDatabase>((listo) => {
      const pet = fabrica.open('planos-digi', 1);
      pet.onupgradeneeded = (): void => {
        pet.result.createObjectStore('proyectos', { keyPath: 'id' }).put(proyectoNuevo('viejo', new Date(5)));
        pet.result.createObjectStore('planos');
      };
      pet.onsuccess = (): void => {
        listo(pet.result);
      };
    });
    const bloqueada = vi.fn();
    const almacen = await abrirAlmacen(fabrica, 'planos-digi', { bloqueada, nuevaVersion: vi.fn(), paso: vi.fn() });
    expect((await almacen.listar()).map((p) => p.id)).toEqual(['viejo']);
    await almacen.guardarCapas({ version: 1, municipio: 'MONTIJO', generado: 'hoy', zonas: [], ctos: [], rutas: [] });
    expect((await almacen.listarCapas()).map((c) => c.municipio)).toEqual(['MONTIJO']);
    expect(bloqueada).not.toHaveBeenCalled();
  });

  it('abre también la base ya ampliada por la versión anterior de la app', async () => {
    const fabrica = new IDBFactory();
    await new Promise<void>((listo) => {
      const pet = fabrica.open('planos-digi', 2);
      pet.onupgradeneeded = (): void => {
        pet.result.createObjectStore('proyectos', { keyPath: 'id' }).put(proyectoNuevo('viejo', new Date(5)));
        pet.result.createObjectStore('planos');
        pet.result.createObjectStore('capas', { keyPath: 'municipio' });
      };
      pet.onsuccess = (): void => {
        pet.result.close();
        listo();
      };
    });
    const almacen = await abrirAlmacen(fabrica);
    expect((await almacen.listar()).map((p) => p.id)).toEqual(['viejo']);
    expect(await almacen.listarCapas()).toEqual([]);
  });

  it('cuenta cada paso de la apertura', async () => {
    const paso = vi.fn();
    await abrirAlmacen(new IDBFactory(), 'planos-digi', { bloqueada: vi.fn(), nuevaVersion: vi.fn(), paso });
    expect(paso.mock.calls).toEqual([['abrir la base de los PON'], ['abrir la base de las capas'], ['abrir el diario']]);
  });

  it('cuando una versión nueva de la app necesita la base, la suelta y avisa (no la bloquea)', async () => {
    const fabrica = new IDBFactory();
    const nuevaVersion = vi.fn();
    await abrirAlmacen(fabrica, 'planos-digi', { bloqueada: vi.fn(), nuevaVersion, paso: vi.fn() });
    const bloqueo = vi.fn();
    await new Promise<void>((listo) => {
      const pet = fabrica.open('planos-digi', 3);
      pet.onblocked = bloqueo;
      pet.onsuccess = (): void => {
        pet.result.close();
        listo();
      };
    });
    expect(nuevaVersion).toHaveBeenCalledTimes(1);
    expect(bloqueo).not.toHaveBeenCalled();
  });
});
