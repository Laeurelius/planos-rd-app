import type { Accion } from '../../app/acciones.js';
import { cajaDeMarca, esCajaPlano, esCirculoPlano } from '../../asbuilt/marcas.js';
import type { Marca, Punto, TipoCajaPlano, TipoCirculoPlano, Tramo } from '../../dominio/tipos.js';
import { distanciaSegmento, enderezar } from '../../dominio/trazos.js';
import type { Medidor } from '../../pdf/primitivas.js';

export type Herramienta = 'etiqueta' | 'nota' | 'flecha' | 'embridado' | 'recorrido' | 'discontinuo' | 'noViable' | TipoCirculoPlano | TipoCajaPlano | 'mover' | 'borrar';

export interface EstadoPlano {
  readonly herramienta: Herramienta;
  /** Marca elegida con el primer toque (flecha y mover). */
  readonly seleccion: string | null;
  /** Puntos del tramo embridado que se está dibujando. */
  readonly trazo: readonly Punto[];
  /** Tramo cuya etiqueta se pondrá con el próximo toque. */
  readonly tramoId: string | null;
  readonly textoNota: string;
}

export const ESTADO_INICIAL: EstadoPlano = { herramienta: 'etiqueta', seleccion: null, trazo: [], tramoId: null, textoNota: '' };

export interface Contexto {
  readonly marcas: readonly Marca[];
  readonly tramos: readonly Tramo[];
  readonly medidor: Medidor;
  readonly nuevoId: () => string;
}

export interface Resultado {
  readonly estado: EstadoPlano;
  readonly acciones: readonly Accion[];
}

/** Margen (en puntos) para acertar con el dedo. */
const TOLERANCIA = 4;
const RADIO_X = 8;
const RADIO_TRAZO = 6;

const cercaDeTrazo = (p: Punto, puntos: readonly Punto[]): boolean =>
  puntos.some((a, i) => distanciaSegmento(p, a, puntos[i + 1] ?? a) <= RADIO_TRAZO);

const cercaDeCaja = (p: Punto, marca: Marca, ctx: Contexto): boolean => {
  const caja = cajaDeMarca(marca, ctx.tramos, ctx.medidor);
  return (
    caja !== null &&
    p.x >= caja.x - TOLERANCIA &&
    p.x <= caja.x + caja.ancho + TOLERANCIA &&
    p.y >= caja.y - TOLERANCIA &&
    p.y <= caja.y + caja.alto + TOLERANCIA
  );
};

type MarcaTrazo = Extract<Marca, { tipo: 'embridado' | 'recorrido' | 'discontinuo' }>;
type MarcaDePunto = Extract<Marca, { tipo: 'noViable' | TipoCirculoPlano | TipoCajaPlano }>;

/** Las líneas (embridado, recorrido) no se mueven: se borran y se vuelven a dibujar. */
const esTrazo = (m: Marca): m is MarcaTrazo => 'puntos' in m;

/** La X roja, la salida lateral y las cajas son un punto del plano. */
export const deUnPunto = (m: Marca): m is MarcaDePunto => m.tipo === 'noViable' || esCirculoPlano(m) || esCajaPlano(m);

const cerca = (p: Punto, marca: Marca, ctx: Contexto): boolean => {
  if (deUnPunto(marca)) return Math.abs(p.x - marca.pos.x) <= RADIO_X && Math.abs(p.y - marca.pos.y) <= RADIO_X;
  return esTrazo(marca) ? cercaDeTrazo(p, marca.puntos) : cercaDeCaja(p, marca, ctx);
};

/** La marca bajo el dedo (la de encima si se solapan). */
export const marcaEn = (p: Punto, ctx: Contexto): Marca | null =>
  [...ctx.marcas].reverse().find((m) => cerca(p, m, ctx)) ?? null;

export const idEtiqueta = (tramoId: string): string => `et-${tramoId}`;

export const tramoSinEtiqueta = (tramos: readonly Tramo[], marcas: readonly Marca[]): string | null =>
  tramos.find((t) => !marcas.some((m) => m.tipo === 'etiqueta' && m.tramoId === t.id))?.id ?? null;

export const elegirHerramienta = (estado: EstadoPlano, herramienta: Herramienta): EstadoPlano => ({
  ...estado,
  herramienta,
  seleccion: null,
  trazo: [],
});

const nada = (estado: EstadoPlano): Resultado => ({ estado, acciones: [] });
const poner = (estado: EstadoPlano, marca: Marca): Resultado => ({ estado, acciones: [{ tipo: 'marca', marca }] });

const ponerEtiqueta = (estado: EstadoPlano, pos: Punto, ctx: Contexto): Resultado => {
  const { tramoId } = estado;
  if (tramoId === null) return nada(estado);
  const id = idEtiqueta(tramoId);
  const anterior = ctx.marcas.find((m) => m.id === id);
  const flecha = anterior?.tipo === 'etiqueta' ? anterior.flecha : null;
  const marca: Marca = { tipo: 'etiqueta', id, tramoId, pos, flecha };
  const siguiente = tramoSinEtiqueta(ctx.tramos, [...ctx.marcas, marca]);
  return poner({ ...estado, tramoId: siguiente }, marca);
};

const ponerNota = (estado: EstadoPlano, pos: Punto, ctx: Contexto): Resultado =>
  estado.textoNota.trim() === ''
    ? nada(estado)
    : poner({ ...estado, textoNota: '' }, { tipo: 'nota', id: ctx.nuevoId(), texto: estado.textoNota, pos, flecha: null });

const elegir = (p: Punto, ctx: Contexto, admite: (m: Marca) => boolean): string | null => {
  const marca = marcaEn(p, ctx);
  return marca !== null && admite(marca) ? marca.id : null;
};

/** Primer toque: elige una marca que cumpla la condición; segundo toque: le aplica el cambio. */
const enDosToques =
  (admite: (m: Marca) => boolean, cambiar: (m: Marca, p: Punto) => Marca | null) =>
  (estado: EstadoPlano, p: Punto, ctx: Contexto): Resultado => {
    if (estado.seleccion === null) {
      return nada({ ...estado, seleccion: elegir(p, ctx, admite) });
    }
    const elegida = ctx.marcas.find((m) => m.id === estado.seleccion);
    const cambiada = elegida === undefined ? null : cambiar(elegida, p);
    const sinSeleccion = { ...estado, seleccion: null };
    return cambiada === null ? nada(sinSeleccion) : poner(sinSeleccion, cambiada);
  };

const conCaja = (m: Marca): boolean => m.tipo === 'etiqueta' || m.tipo === 'nota';

const ponerFlecha = enDosToques(conCaja, (m, flecha) => (conCaja(m) ? { ...m, flecha } : null));

const mover = enDosToques(
  (m) => !esTrazo(m),
  (m, pos) => (esTrazo(m) ? null : { ...m, pos }),
);

const borrar = (estado: EstadoPlano, p: Punto, ctx: Contexto): Resultado => {
  const marca = marcaEn(p, ctx);
  return marca === null ? nada(estado) : { estado, acciones: [{ tipo: 'quitarMarca', id: marca.id }] };
};

type Manejador = (estado: EstadoPlano, p: Punto, ctx: Contexto) => Resultado;

/** Cajas y letras verdes: se ponen en un punto del plano. */
const ponerCaja =
  (tipo: TipoCajaPlano | TipoCirculoPlano): Manejador =>
  (estado, pos, ctx) =>
    poner(estado, { tipo, id: ctx.nuevoId(), pos });

const MANEJADORES: Readonly<Record<Herramienta, Manejador>> = {
  etiqueta: ponerEtiqueta,
  nota: ponerNota,
  flecha: ponerFlecha,
  embridado: (estado, p) => nada({ ...estado, trazo: [...estado.trazo, p] }),
  recorrido: nada,
  discontinuo: nada,
  noViable: (estado, pos, ctx) => poner(estado, { tipo: 'noViable', id: ctx.nuevoId(), pos }),
  salidaLateral: ponerCaja('salidaLateral'),
  mallaOcupado: ponerCaja('mallaOcupado'),
  mallaVacante: ponerCaja('mallaVacante'),
  cajaFachada: ponerCaja('cajaFachada'),
  cajaEmpalme: ponerCaja('cajaEmpalme'),
  cajaArqueta: ponerCaja('cajaArqueta'),
  mover,
  borrar,
};

/** Qué pasa al tocar el plano en el punto p (en puntos del PDF). */
export const tocar = (estado: EstadoPlano, p: Punto, ctx: Contexto): Resultado =>
  MANEJADORES[estado.herramienta](estado, p, ctx);

/** Cierra el tramo embridado que se está dibujando (necesita al menos dos puntos). */
export const terminarTrazo = (estado: EstadoPlano, nuevoId: () => string): Resultado => {
  const limpio = { ...estado, trazo: [] };
  return estado.trazo.length < 2
    ? nada(limpio)
    : poner(limpio, { tipo: 'embridado', id: nuevoId(), puntos: estado.trazo });
};

/** Herramientas que dibujan a dedo, y si la línea es continua o discontinua. */
export const trazoDe = (h: Herramienta): 'continuo' | 'discontinuo' | null =>
  h === 'recorrido' ? 'continuo' : h === 'discontinuo' ? 'discontinuo' : null;

/** Recorrido nuevo o línea discontinua dibujados a dedo: la app los endereza (tolerancia en puntos del PDF). */
export const trazar = (estado: EstadoPlano, puntos: readonly Punto[], tolerancia: number, ctx: Contexto): Resultado => {
  const h = estado.herramienta;
  const rectas = trazoDe(h) === null ? [] : enderezar(puntos, tolerancia);
  const tipo = h === 'discontinuo' ? 'discontinuo' : 'recorrido';
  return rectas.length === 0 ? nada(estado) : poner(estado, { tipo, id: ctx.nuevoId(), puntos: rectas });
};
