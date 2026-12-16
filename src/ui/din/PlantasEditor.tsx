/**
 * Plantas de un Riser: siempre se ven las de la plantilla (de la baja a la 10) para rellenarlas,
 * se pueden añadir más por encima, y se elige en qué plantas van las CD.
 */
import type { JSX } from 'preact';
import { plantasHasta } from '../../app/proyecto.js';
import { cdsDe } from '../../din/calculos.js';
import { nombrePlanta, PLANTA_MAX } from '../../din/plantillas.js';
import type { Planta, Vertical } from '../../din/tipos.js';
import { Numero, Texto } from '../campos.js';

const EN_PLANTILLA = PLANTA_MAX + 1;

/** Pone o quita la CD de una planta (partiendo de la propuesta si no se había tocado). */
const alternarCd = (v: Vertical, planta: number): number[] => {
  const actuales = cdsDe(v);
  return actuales.includes(planta) ? actuales.filter((p) => p !== planta) : [...actuales, planta].sort((a, b) => a - b);
};

/** Cambia una planta; si es de las que aún no se habían rellenado, se crean las de debajo. */
const conPlanta = (v: Vertical, i: number, nueva: Planta): Planta[] =>
  plantasHasta(v.plantas, Math.max(v.plantas.length, i + 1)).map((x, j) => (j === i ? nueva : x));

/** Quita la planta de arriba (solo las añadidas por encima de la plantilla), con su CD si la tenía. */
const sinUltima = (v: Vertical): Partial<Vertical> => {
  const plantas = v.plantas.slice(0, -1);
  return { plantas, cds: v.cds === null ? null : v.cds.filter((p) => p < plantas.length) };
};

const corto = (i: number): string => (i === 0 ? 'Baja' : String(i));

interface Props {
  readonly vertical: Vertical;
  readonly cambiar: (cambios: Partial<Vertical>) => void;
}

export const PlantasEditor = ({ vertical: v, cambiar }: Props): JSX.Element => {
  const plantas = plantasHasta(v.plantas, Math.max(v.plantas.length, EN_PLANTILLA));
  const cds = cdsDe(v);
  const ultima = plantas.length - 1;
  return (
    <>
      {plantas.map((p, i) => (
        <div class="fila planta" key={i}>
          <Texto
            etiqueta={nombrePlanta(i)}
            valor={p.viviendas}
            pista="A,B,C"
            alCambiar={(viviendas) => {
              cambiar({ plantas: conPlanta(v, i, { ...p, viviendas }) });
            }}
          />
          <Numero
            etiqueta="Locales"
            valor={p.locales}
            alCambiar={(locales) => {
              cambiar({ plantas: conPlanta(v, i, { ...p, locales }) });
            }}
          />
          {i === ultima && i >= EN_PLANTILLA && (
            <button
              type="button"
              class="peligro"
              aria-label={`Quitar ${nombrePlanta(i)}`}
              onClick={() => {
                cambiar(sinUltima(v));
              }}
            >
              ✕
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          cambiar({ plantas: plantasHasta(v.plantas, plantas.length + 1) });
        }}
      >
        Añadir planta
      </button>
      <fieldset class="plantas-cd">
        <legend>Plantas con CD</legend>
        <p class="pista">La app las propone según las viviendas; toca una planta para poner o quitar su CD.</p>
        {plantas.map((_, i) => (
          <button
            key={i}
            type="button"
            class="chip"
            aria-label={`CD en ${nombrePlanta(i)}`}
            aria-pressed={cds.includes(i)}
            onClick={() => {
              cambiar({ cds: alternarCd(v, i) });
            }}
          >
            {corto(i)}
          </button>
        ))}
      </fieldset>
    </>
  );
};
