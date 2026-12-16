import type { JSX } from 'preact';
import type { Accion } from '../../app/acciones.js';
import { datosDeCapas, resumenEdificios } from '../../app/dinDeCapas.js';
import { edificiosDeCto } from '../../capas/edificios.js';
import type { CapasMunicipio } from '../../capas/tipos.js';
import { verticalNueva } from '../../app/proyecto.js';
import { avisosDin, nombreVertical } from '../../din/calculos.js';
import { PLANTILLAS, type ModeloDin } from '../../din/plantillas.js';
import type { Din, Vertical } from '../../din/tipos.js';
import { Avisos, Numero, Selector, Texto } from '../campos.js';
import { OPCIONES_CAJA, VerticalEditor } from './VerticalEditor.js';

type CampoTexto =
  'calle' | 'numeros' | 'direccion' | 'municipio' | 'provincia' | 'pon' | 'centralFtth' | 'contactoLlaves' | 'telefono' | 'ubicacionCto';

const CAMPOS: readonly (readonly [CampoTexto, string])[] = [
  ['calle', 'Calle'],
  ['numeros', 'Números (portales)'],
  ['direccion', 'Dirección'],
  ['municipio', 'Municipio'],
  ['provincia', 'Provincia'],
  ['pon', 'PON'],
  ['centralFtth', 'Central FTTH'],
  ['contactoLlaves', 'Contacto llaves'],
  ['telefono', 'Teléfono'],
  ['ubicacionCto', 'Ubicación CTO'],
];

const MODELOS: readonly (readonly ['2' | '4', string])[] = [
  ['2', '2 verticales'],
  ['4', '4 verticales'],
];

const TIPOS: readonly (readonly [Din['tipo'], string])[] = [
  ['riser', 'Con Riser (RITI y CDs)'],
  ['demanda', 'A demanda (HTTB en la baja)'],
];

const PLANTAS_CTO: readonly (readonly ['0' | '-1', string])[] = [
  ['0', 'Planta baja'],
  ['-1', 'Garaje (-1)'],
];

interface Props {
  readonly din: Din;
  readonly enviar: (accion: Accion) => void;
  readonly capas: readonly CapasMunicipio[];
}

type Cambiar = (cambios: Partial<Din>) => void;

interface PropsCto {
  readonly din: Din;
  readonly capas: readonly CapasMunicipio[];
  readonly cambiar: Cambiar;
}

/** La CTO: al ponerla se rellena el DIN con los edificios de las capas (y se puede cambiar todo). */
const Cto = ({ din, capas, cambiar }: PropsCto): JSX.Element => {
  const edificios = edificiosDeCto(capas, din.cto);
  const poner = (cto: string): void => {
    const suyos = edificiosDeCto(capas, cto);
    cambiar({ cto, ...(suyos.length === 0 ? {} : datosDeCapas(din, suyos)) });
  };
  return (
    <>
      <Texto etiqueta="CTO" valor={din.cto} alCambiar={poner} />
      {edificios.length > 0 && (
        <div class="desde-capas">
          <p class="pista">{`Según replanteo: ${resumenEdificios(edificios)}`}</p>
          <p class="pista">Revisa los datos y cambia lo que no cuadre: replanteo a veces se equivoca.</p>
          <button
            type="button"
            onClick={() => {
              cambiar(datosDeCapas(din, edificios));
            }}
          >
            Volver a poner lo de las capas
          </button>
        </div>
      )}
    </>
  );
};

const Demanda = ({ din, cambiar }: { readonly din: Din; readonly cambiar: Cambiar }): JSX.Element => (
  <div class="rejilla">
    <Selector
      etiqueta="Caja"
      valor={din.cajaDemanda}
      opciones={OPCIONES_CAJA}
      alCambiar={(cajaDemanda) => {
        cambiar({ cajaDemanda });
      }}
    />
    <Numero
      etiqueta="Metros acometida 12FO"
      valor={din.metrosDemanda}
      alCambiar={(metrosDemanda) => {
        cambiar({ metrosDemanda });
      }}
    />
  </div>
);

const Risers = ({ din, cambiar }: { readonly din: Din; readonly cambiar: Cambiar }): JSX.Element => {
  const poner = (verticales: readonly Vertical[]): void => {
    cambiar({ verticales });
  };
  const llena = din.verticales.length >= PLANTILLAS[din.modelo].verticales.length;
  return (
    <>
      {din.verticales.map((v, i) => (
        <VerticalEditor
          key={v.id}
          vertical={v}
          indice={i}
          cambiar={(cambios) => {
            poner(din.verticales.map((x) => (x.id === v.id ? { ...x, ...cambios } : x)));
          }}
          quitar={() => {
            if (confirm(`¿Quitar el Riser ${nombreVertical(i)}?`)) poner(din.verticales.filter((x) => x.id !== v.id));
          }}
        />
      ))}
      <button
        type="button"
        disabled={llena}
        onClick={() => {
          poner([...din.verticales, verticalNueva()]);
        }}
      >
        Añadir Riser
      </button>
      {llena && <p class="pista">{`La plantilla de ${String(din.modelo)} verticales está completa: para más Risers elige la de 4.`}</p>}
    </>
  );
};

export const DinEditor = ({ din, enviar, capas }: Props): JSX.Element => {
  const cambiar: Cambiar = (cambios) => {
    enviar({ tipo: 'din', id: din.id, cambios });
  };
  const Detalle = din.tipo === 'demanda' ? Demanda : Risers;
  return (
    <div class="editor-din">
      <Avisos lista={avisosDin(din)} />
      <Selector
        etiqueta="Plantilla DIN"
        valor={din.modelo === 4 ? '4' : '2'}
        opciones={MODELOS}
        alCambiar={(m) => {
          cambiar({ modelo: Number(m) as ModeloDin });
        }}
      />
      <Cto din={din} capas={capas} cambiar={cambiar} />
      <Selector
        etiqueta="Tipo de edificio"
        valor={din.tipo}
        opciones={TIPOS}
        alCambiar={(tipo) => {
          cambiar({ tipo });
        }}
      />
      <div class="rejilla">
        {CAMPOS.map(([clave, etiqueta]) => (
          <Texto
            key={clave}
            etiqueta={etiqueta}
            valor={din[clave]}
            alCambiar={(v) => {
              cambiar({ [clave]: v });
            }}
          />
        ))}
        <Selector
          etiqueta="Planta de la CTO"
          valor={din.plantaCto === -1 ? '-1' : '0'}
          opciones={PLANTAS_CTO}
          alCambiar={(p) => {
            cambiar({ plantaCto: p === '-1' ? -1 : 0 });
          }}
        />
        <Numero
          etiqueta="UUIIs (si no salen de las viviendas)"
          valor={din.uuiiManual ?? 0}
          alCambiar={(n) => {
            cambiar({ uuiiManual: n === 0 ? null : n });
          }}
        />
      </div>
      <Detalle din={din} cambiar={cambiar} />
      <button
        type="button"
        class="peligro"
        onClick={() => {
          if (confirm('¿Borrar este DIN?')) enviar({ tipo: 'quitarDin', id: din.id });
        }}
      >
        Borrar DIN
      </button>
    </div>
  );
};
