import type { JSX } from 'preact';
import { plantasHasta } from '../../app/proyecto.js';
import { cdsDe, nombreVertical } from '../../din/calculos.js';
import { nombrePlanta } from '../../din/plantillas.js';
import type { Planta, TipoCaja, Vertical } from '../../din/tipos.js';
import { Casilla, Numero, Selector, Texto } from '../campos.js';

export const OPCIONES_CAJA: readonly (readonly [TipoCaja, string])[] = [
  ['HTTB002', 'HTTB002 (8 puertos)'],
  ['HTTB001', 'HTTB001 (16 puertos)'],
];

const FIBRAS: readonly (readonly ['24' | '48', string])[] = [
  ['24', '24 FO'],
  ['48', '48 FO'],
];

/** Pone o quita la CD de una planta (partiendo de la propuesta si no se había tocado). */
const alternarCd = (v: Vertical, planta: number): number[] => {
  const actuales = cdsDe(v);
  return actuales.includes(planta) ? actuales.filter((p) => p !== planta) : [...actuales, planta].sort((a, b) => a - b);
};

/** Cambia el número de plantas sin perder lo escrito; las CD de plantas quitadas desaparecen. */
const conPlantas = (v: Vertical, numero: number): Partial<Vertical> => {
  const plantas = plantasHasta(v.plantas, numero);
  return { plantas, cds: v.cds === null ? null : v.cds.filter((p) => p < plantas.length) };
};

interface PropsPlanta {
  readonly planta: Planta;
  readonly indice: number;
  readonly conCd: boolean;
  readonly cambiar: (p: Planta) => void;
  readonly alternar: () => void;
}

const FilaPlanta = ({ planta, indice, conCd, cambiar, alternar }: PropsPlanta): JSX.Element => (
  <div class="fila planta">
    <Texto etiqueta={nombrePlanta(indice)} valor={planta.viviendas} pista="A,B,C" alCambiar={(viviendas) => { cambiar({ ...planta, viviendas }); }} />
    <Numero etiqueta="Locales" valor={planta.locales} alCambiar={(locales) => { cambiar({ ...planta, locales }); }} />
    <Casilla etiqueta="CD" valor={conCd} alCambiar={alternar} />
  </div>
);

interface Props {
  readonly vertical: Vertical;
  readonly indice: number;
  readonly cambiar: (cambios: Partial<Vertical>) => void;
  readonly quitar: () => void;
}

export const VerticalEditor = ({ vertical: v, indice, cambiar, quitar }: Props): JSX.Element => {
  const nombre = nombreVertical(indice);
  const cds = cdsDe(v);
  return (
    <article class="tarjeta">
      <header>
        <h3>{`Riser ${nombre}`}</h3>
        <button type="button" class="peligro" aria-label={`Quitar ${nombre}`} onClick={quitar}>
          ✕
        </button>
      </header>
      <div class="rejilla">
        <Texto etiqueta="Portal" valor={v.portal} alCambiar={(portal) => { cambiar({ portal }); }} />
        <Numero etiqueta="Metros Riser" valor={v.metros} alCambiar={(metros) => { cambiar({ metros }); }} />
        <Selector etiqueta="Fibras" valor={v.fibras === 48 ? '48' : '24'} opciones={FIBRAS} alCambiar={(f) => { cambiar({ fibras: f === '48' ? 48 : 24 }); }} />
        <Texto etiqueta="Módulo" valor={v.modulo} pista="114469A" alCambiar={(modulo) => { cambiar({ modulo }); }} />
        <Selector etiqueta="Caja de las CD" valor={v.caja} opciones={OPCIONES_CAJA} alCambiar={(caja) => { cambiar({ caja }); }} />
        <Numero etiqueta="Plantas (con la baja)" valor={v.plantas.length} alCambiar={(n) => { cambiar(conPlantas(v, n)); }} />
      </div>
      {v.plantas.map((p, i) => (
        <FilaPlanta
          key={i}
          planta={p}
          indice={i}
          conCd={cds.includes(i)}
          cambiar={(nueva) => { cambiar({ plantas: v.plantas.map((x, j) => (j === i ? nueva : x)) }); }}
          alternar={() => { cambiar({ cds: alternarCd(v, i) }); }}
        />
      ))}
      {v.cds !== null && (
        <button type="button" onClick={() => { cambiar({ cds: null }); }}>
          Volver a la propuesta
        </button>
      )}
    </article>
  );
};
