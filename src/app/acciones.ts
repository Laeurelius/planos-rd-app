import type { Cto, Ficha, Marca, Tramo } from '../dominio/tipos.js';
import type { Din } from '../din/tipos.js';
import type { TipoMetros, TiposTirada } from '../medidas/tiradas.js';
import { renombrar } from './renombrar.js';
import { dinNuevo, tramoNuevo, type Mensaje, type Proyecto, type ReferenciaPlano } from './proyecto.js';

export type Accion =
  | { readonly tipo: 'ficha'; readonly cambios: Partial<Ficha> }
  | { readonly tipo: 'nuevaCto' }
  | { readonly tipo: 'cto'; readonly indice: number; readonly cambios: Partial<Cto> }
  | { readonly tipo: 'quitarCto'; readonly indice: number }
  | { readonly tipo: 'nuevoTramo' }
  | { readonly tipo: 'tramo'; readonly id: string; readonly cambios: Partial<Tramo> }
  | { readonly tipo: 'moverTramo'; readonly id: string; readonly paso: -1 | 1 }
  | { readonly tipo: 'quitarTramo'; readonly id: string }
  | { readonly tipo: 'marca'; readonly marca: Marca }
  | { readonly tipo: 'quitarMarca'; readonly id: string }
  | { readonly tipo: 'nuevoDin'; readonly provincia: string }
  | { readonly tipo: 'din'; readonly id: string; readonly cambios: Partial<Din> }
  | { readonly tipo: 'quitarDin'; readonly id: string }
  | { readonly tipo: 'plano'; readonly plano: ReferenciaPlano }
  | { readonly tipo: 'mensaje'; readonly mensaje: Mensaje }
  | { readonly tipo: 'quitarMensaje'; readonly id: string }
  | { readonly tipo: 'anadirTramos'; readonly tramos: readonly Tramo[] }
  | { readonly tipo: 'vincularMalla'; readonly malla: string; readonly tirada: string }
  | { readonly tipo: 'tipoTirada'; readonly tirada: string; readonly metros: TipoMetros | null }
  | { readonly tipo: 'renombrarCto'; readonly de: string; readonly a: string };

interface ConId {
  readonly id: string;
}

const cambiarPorId = <T extends ConId>(lista: readonly T[], id: string, cambios: Partial<T>): T[] =>
  lista.map((x) => (x.id === id ? { ...x, ...cambios } : x));

/** Sustituye el elemento con el mismo id, o lo añade al final. */
const ponerPorId = <T extends ConId>(lista: readonly T[], nuevo: T): T[] =>
  lista.some((x) => x.id === nuevo.id) ? lista.map((x) => (x.id === nuevo.id ? nuevo : x)) : [...lista, nuevo];

const quitarPorId = <T extends ConId>(lista: readonly T[], id: string): T[] => lista.filter((x) => x.id !== id);

const mover = <T extends ConId>(lista: readonly T[], id: string, paso: number): T[] => {
  const desde = lista.findIndex((x) => x.id === id);
  const hasta = desde + paso;
  const elemento = lista[desde];
  if (elemento === undefined || hasta < 0 || hasta >= lista.length) return [...lista];
  const sin = lista.filter((_, i) => i !== desde);
  return [...sin.slice(0, hasta), elemento, ...sin.slice(hasta)];
};

/** Marca el tipo de una tirada, o lo quita (vuelve a repartirse por ict y tsf). */
const conTipoTirada = (tipos: TiposTirada, tirada: string, metros: TipoMetros | null): TiposTirada =>
  metros === null ? Object.fromEntries(Object.entries(tipos).filter(([clave]) => clave !== tirada)) : { ...tipos, [tirada]: metros };

type Manejador<A extends Accion['tipo']> = (p: Proyecto, a: Extract<Accion, { tipo: A }>) => Proyecto;

const MANEJADORES: { readonly [A in Accion['tipo']]: Manejador<A> } = {
  ficha: (p, a) => ({ ...p, ficha: { ...p.ficha, ...a.cambios } }),
  nuevaCto: (p) => ({ ...p, ctos: [...p.ctos, { codigo: '', uuii: 0, instalada: true }] }),
  cto: (p, a) => ({ ...p, ctos: p.ctos.map((c, i) => (i === a.indice ? { ...c, ...a.cambios } : c)) }),
  quitarCto: (p, a) => ({ ...p, ctos: p.ctos.filter((_, i) => i !== a.indice) }),
  nuevoTramo: (p) => ({ ...p, tramos: [...p.tramos, tramoNuevo(p.tramos)] }),
  tramo: (p, a) => ({ ...p, tramos: cambiarPorId(p.tramos, a.id, a.cambios) }),
  moverTramo: (p, a) => ({ ...p, tramos: mover(p.tramos, a.id, a.paso) }),
  quitarTramo: (p, a) => ({
    ...p,
    tramos: quitarPorId(p.tramos, a.id),
    marcas: p.marcas.filter((m) => m.tipo !== 'etiqueta' || m.tramoId !== a.id),
  }),
  marca: (p, a) => ({ ...p, marcas: ponerPorId(p.marcas, a.marca) }),
  quitarMarca: (p, a) => ({ ...p, marcas: quitarPorId(p.marcas, a.id) }),
  nuevoDin: (p, a) => ({ ...p, dins: [...p.dins, dinNuevo(p.ficha, { pon: p.ficha.pon, provincia: a.provincia, plantilla: p.dins.at(-1)?.plantilla ?? null })] }),
  din: (p, a) => ({ ...p, dins: cambiarPorId(p.dins, a.id, a.cambios) }),
  quitarDin: (p, a) => ({ ...p, dins: quitarPorId(p.dins, a.id) }),
  plano: (p, a) => ({ ...p, plano: a.plano }),
  mensaje: (p, a) => ({ ...p, medidas: [...p.medidas, a.mensaje] }),
  quitarMensaje: (p, a) => ({ ...p, medidas: quitarPorId(p.medidas, a.id) }),
  anadirTramos: (p, a) => ({ ...p, tramos: [...p.tramos, ...a.tramos] }),
  vincularMalla: (p, a) => ({ ...p, mallas: { ...p.mallas, [a.malla]: a.tirada } }),
  tipoTirada: (p, a) => ({ ...p, tiposTirada: conTipoTirada(p.tiposTirada, a.tirada, a.metros) }),
  renombrarCto: (p, a) => renombrar(p, a.de, a.a),
};

/** Aplica un cambio al PON (sin tocar el original). */
export const aplicar = (p: Proyecto, accion: Accion): Proyecto =>
  (MANEJADORES[accion.tipo] as Manejador<typeof accion.tipo>)(p, accion);
