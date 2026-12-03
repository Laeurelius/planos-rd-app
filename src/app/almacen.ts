import type { CapasMunicipio } from '../capas/tipos.js';
import type { Din } from '../din/tipos.js';
import type { Proyecto } from './proyecto.js';

/** Los PON y sus planos se guardan en el propio dispositivo (funciona sin cobertura). */
export interface Almacen {
  readonly listar: () => Promise<Proyecto[]>;
  readonly guardar: (p: Proyecto) => Promise<void>;
  readonly borrar: (id: string) => Promise<void>;
  readonly guardarPlano: (id: string, bytes: Uint8Array) => Promise<void>;
  readonly leerPlano: (id: string) => Promise<Uint8Array | null>;
  /** Capas de replanteo de un municipio (generadas en el PC desde QField). */
  readonly guardarCapas: (c: CapasMunicipio) => Promise<void>;
  readonly listarCapas: () => Promise<CapasMunicipio[]>;
}

const PROYECTOS = 'proyectos';

/** Los DIN de antes de elegir plantilla: la de 4 verticales si no caben en la de 2. */
const completarDin = (d: Din): Din => ({ ...d, modelo: (d as Partial<Din>).modelo ?? (d.verticales.length > 2 ? 4 : 2) });

/** Los PON guardados con versiones anteriores de la app no tienen los campos nuevos. */
const completar = (p: Proyecto): Proyecto => ({ ...p, medidas: (p as Partial<Proyecto>).medidas ?? [], dins: p.dins.map(completarDin) });
const PLANOS = 'planos';
const CAPAS = 'capas';

const esperar = <T>(peticion: IDBRequest<T>): Promise<T> =>
  new Promise((resolver, rechazar) => {
    peticion.onsuccess = (): void => {
      resolver(peticion.result);
    };
    peticion.onerror = (): void => {
      rechazar(peticion.error ?? new Error('Error de la base de datos'));
    };
  });

/** Lo que pasa con otras ventanas de la app abiertas con otra versión. */
export interface AvisosAlmacen {
  /** Otra ventana con la versión anterior no deja ampliar la base: hay que cerrarla (se sigue esperando). */
  readonly bloqueada: () => void;
  /** Una versión nueva de la app necesita la base: esta ya la ha soltado y debe recargarse. */
  readonly nuevaVersion: () => void;
  /** Lo que se está haciendo, por si se queda parado ahí. */
  readonly paso: (texto: string) => void;
}

const SIN_AVISOS: AvisosAlmacen = { bloqueada: () => undefined, nuevaVersion: () => undefined, paso: () => undefined };

/**
 * Abre la base tal como esté, sin pedir versión: así nunca hay que ampliarla y una pestaña con
 * una versión vieja de la app no la puede bloquear. Solo una base nueva se crea con sus tablas.
 */
const abrirBase = (fabrica: IDBFactory, nombre: string, avisos: AvisosAlmacen, tablas: (base: IDBDatabase) => void): Promise<IDBDatabase> => {
  const peticion = fabrica.open(nombre);
  peticion.onblocked = avisos.bloqueada;
  peticion.onupgradeneeded = (): void => {
    tablas(peticion.result);
  };
  return esperar(peticion).then((base) => {
    base.onversionchange = (): void => {
      base.close();
      avisos.nuevaVersion();
    };
    return base;
  });
};

const tablasPon = (base: IDBDatabase): void => {
  base.createObjectStore(PROYECTOS, { keyPath: 'id' });
  base.createObjectStore(PLANOS);
};

/** Las capas van en su propia base, para no tener que ampliar la de los PON. */
const tablasCapas = (base: IDBDatabase): void => {
  base.createObjectStore(CAPAS, { keyPath: 'municipio' });
};

export const abrirAlmacen = async (
  fabrica: IDBFactory = indexedDB,
  nombre = 'planos-digi',
  avisos: AvisosAlmacen = SIN_AVISOS,
): Promise<Almacen> => {
  avisos.paso('abrir la base de los PON');
  const base = await abrirBase(fabrica, nombre, avisos, tablasPon);
  avisos.paso('abrir la base de las capas');
  const baseCapas = await abrirBase(fabrica, `${nombre}-capas`, avisos, tablasCapas);
  const almacen = (tabla: string, modo: IDBTransactionMode = 'readonly'): IDBObjectStore =>
    (tabla === CAPAS ? baseCapas : base).transaction(tabla, modo).objectStore(tabla);

  const leerPlano = async (id: string): Promise<Uint8Array | null> => {
    const datos = (await esperar(almacen(PLANOS).get(id))) as ArrayBuffer | undefined;
    return datos === undefined ? null : new Uint8Array(datos);
  };

  const borrar = async (id: string): Promise<void> => {
    const proyecto = (await esperar(almacen(PROYECTOS).get(id))) as Proyecto | undefined;
    if (proyecto?.plano) {
      await esperar(almacen(PLANOS, 'readwrite').delete(proyecto.plano.id));
    }
    await esperar(almacen(PROYECTOS, 'readwrite').delete(id));
  };

  return {
    listar: async (): Promise<Proyecto[]> => {
      const todos = (await esperar(almacen(PROYECTOS).getAll())) as Proyecto[];
      return todos.map(completar).sort((a, b) => b.actualizado - a.actualizado);
    },
    guardar: async (p): Promise<void> => {
      await esperar(almacen(PROYECTOS, 'readwrite').put(p));
    },
    borrar,
    guardarPlano: async (id, bytes): Promise<void> => {
      await esperar(almacen(PLANOS, 'readwrite').put(bytes.slice().buffer, id));
    },
    leerPlano,
    guardarCapas: async (c): Promise<void> => {
      await esperar(almacen(CAPAS, 'readwrite').put(c));
    },
    listarCapas: async (): Promise<CapasMunicipio[]> => (await esperar(almacen(CAPAS).getAll())) as CapasMunicipio[],
  };
};
