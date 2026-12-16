import type { JSX } from 'preact';
import { nombreVertical } from '../../din/calculos.js';
import type { TipoCaja, Vertical } from '../../din/tipos.js';
import { Numero, Selector, Texto } from '../campos.js';
import { PlantasEditor } from './PlantasEditor.js';

export const OPCIONES_CAJA: readonly (readonly [TipoCaja, string])[] = [
  ['HTTB002', 'HTTB002 (8 puertos)'],
  ['HTTB001', 'HTTB001 (16 puertos)'],
];

const FIBRAS: readonly (readonly ['24' | '48', string])[] = [
  ['24', '24 FO'],
  ['48', '48 FO'],
];

interface Props {
  readonly vertical: Vertical;
  readonly indice: number;
  readonly cambiar: (cambios: Partial<Vertical>) => void;
  readonly quitar: () => void;
}

export const VerticalEditor = ({ vertical: v, indice, cambiar, quitar }: Props): JSX.Element => {
  const nombre = nombreVertical(indice);
  return (
    <article class="tarjeta">
      <header>
        <h3>{`Riser ${nombre}`}</h3>
        <button type="button" class="peligro" aria-label={`Quitar ${nombre}`} onClick={quitar}>
          ✕
        </button>
      </header>
      <div class="rejilla">
        <Texto
          etiqueta="Portal"
          valor={v.portal}
          alCambiar={(portal) => {
            cambiar({ portal });
          }}
        />
        <Numero
          etiqueta="Metros Riser"
          valor={v.metros}
          alCambiar={(metros) => {
            cambiar({ metros });
          }}
        />
        <Selector
          etiqueta="Fibras"
          valor={v.fibras === 48 ? '48' : '24'}
          opciones={FIBRAS}
          alCambiar={(f) => {
            cambiar({ fibras: f === '48' ? 48 : 24 });
          }}
        />
        <Texto
          etiqueta="Módulo"
          valor={v.modulo}
          pista="114469A"
          alCambiar={(modulo) => {
            cambiar({ modulo });
          }}
        />
        <Selector
          etiqueta="Caja de las CD"
          valor={v.caja}
          opciones={OPCIONES_CAJA}
          alCambiar={(caja) => {
            cambiar({ caja });
          }}
        />
      </div>
      <PlantasEditor vertical={v} cambiar={cambiar} />
      {v.cds !== null && (
        <button
          type="button"
          onClick={() => {
            cambiar({ cds: null });
          }}
        >
          Volver a la propuesta
        </button>
      )}
    </article>
  );
};
