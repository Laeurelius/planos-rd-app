import type { CapasMunicipio } from '../capas/tipos.js';
import type { Din } from '../din/tipos.js';
import type { Tramo } from '../dominio/tipos.js';
import { ordenDiario, type EntradaDiario } from './diario.js';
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
  /** Diario de trabajo de la brigada (de toda la app, no de un PON). */
  readonly listarDiario: () => Promise<EntradaDiario[]>;
  readonly guardarEntrada: (e: EntradaDiario) => Promise<void>;
  readonly borrarEntrada: (id: string) => Promise<void>;
}

const PROYECTOS = 'proyectos';

/** Los DIN de antes de elegir plantilla: la de 4 verticales si no caben en la de 2. */
const completarDin = (d: Din): Din => {
  const viejo: Partial<Din> = d;
  return { ...d, modelo: viejo.modelo ?? (d.verticales.length > 2 ? 4 : 2), textos: viejo.textos ?? [], plantilla: viejo.plantilla ?? null };
};

/** Los tramos de antes no tenían bobina ni tirada. */
const completarTramo = (t: Tramo): Tramo => ({ ...t, bobina: (t as Partial<Tramo>).bobina ?? '', tirada: (t as Partial<Tramo>).tirada ?? null });

/** Los PON guardados con versiones anteriores de la app no tienen los campos nuevos. */
const completar = (p: Proyecto): Proyecto => {
  const viejo = p as Partial<Proyecto>;
  return {
    ...p,
    medidas: viejo.medidas ?? [],
    mallas: viejo.mallas ?? {},
    tiposTirada: viejo.tiposTirada ?? {},
    tramos: p.tramos.map(completarTramo),
    dins: p.dins.map(completarDin),
  };
};

/** Los PDF guardados aparte de un PON: su plano y las plantillas DIN subidas. */
const pdfsDe = (p: Proyecto): string[] => [p.plano, ...p.dins.map((d) => d.plantilla)].flatMap((pdf) => (pdf === null ? [] : [pdf.id]));

const PLANOS = 'planos';
const CAPAS = 'capas';
const DIARIO = 'diario';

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

/** El diario también va en su propia base: así no hay que ampliar ninguna de las que ya existen. */
const tablasDiario = (base: IDBDatabase): void => {
  base.createObjectStore(DIARIO, { keyPath: 'id' });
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
  avisos.paso('abrir el diario');
  const baseDiario = await abrirBase(fabrica, `${nombre}-diario`, avisos, tablasDiario);
  const bases: Readonly<Record<string, IDBDatabase>> = { [CAPAS]: baseCapas, [DIARIO]: baseDiario };
  const almacen = (tabla: string, modo: IDBTransactionMode = 'readonly'): IDBObjectStore =>
    (bases[tabla] ?? base).transaction(tabla, modo).objectStore(tabla);

  const leerPlano = async (id: string): Promise<Uint8Array | null> => {
    const datos = (await esperar(almacen(PLANOS).get(id))) as ArrayBuffer | undefined;
    return datos === undefined ? null : new Uint8Array(datos);
  };

  const borrar = async (id: string): Promise<void> => {
    const proyecto = (await esperar(almacen(PROYECTOS).get(id))) as Proyecto | undefined;
    for (const pdf of proyecto === undefined ? [] : pdfsDe(completar(proyecto))) {
      await esperar(almacen(PLANOS, 'readwrite').delete(pdf));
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
    listarDiario: async (): Promise<EntradaDiario[]> => ordenDiario((await esperar(almacen(DIARIO).getAll())) as EntradaDiario[]),
    guardarEntrada: async (e): Promise<void> => {
      await esperar(almacen(DIARIO, 'readwrite').put(e));
    },
    borrarEntrada: async (id): Promise<void> => {
      await esperar(almacen(DIARIO, 'readwrite').delete(id));
    },
  };
};
