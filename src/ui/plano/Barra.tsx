import type { JSX } from 'preact';
import { nombreTramo } from '../../dominio/calculos.js';
import type { Marca, Tramo } from '../../dominio/tipos.js';
import { Selector, Texto } from '../campos.js';
import { elegirHerramienta, type EstadoPlano, type Herramienta } from './herramientas.js';

const HERRAMIENTAS: readonly (readonly [Herramienta, string])[] = [
  ['etiqueta', 'Etiqueta de tramo'],
  ['nota', 'Nota'],
  ['flecha', 'Flecha'],
  ['recorrido', 'Recorrido nuevo (azul)'],
  ['embridado', 'Embridado (naranja)'],
  ['noViable', 'X roja (anulado)'],
  ['mover', 'Mover'],
  ['borrar', 'Borrar'],
];

export interface PropsBarra {
  readonly estado: EstadoPlano;
  readonly cambiar: (estado: EstadoPlano) => void;
  readonly tramos: readonly Tramo[];
  readonly marcas: readonly Marca[];
  readonly terminar: () => void;
}

const Pista = ({ texto }: { readonly texto: string }): JSX.Element => <p class="pista">{texto}</p>;

const enDosToques = (primero: string, segundo: string) =>
  function PistaDosToques({ estado }: PropsBarra): JSX.Element {
    return <Pista texto={estado.seleccion === null ? primero : segundo} />;
  };

const rotuloTramo = (t: Tramo, i: number, marcas: readonly Marca[]): string => {
  const hecha = marcas.some((m) => m.tipo === 'etiqueta' && m.tramoId === t.id);
  return `${nombreTramo(i)} (${t.origen} - ${t.destino})${hecha ? ' ✓' : ''}`;
};

const OpcionesEtiqueta = ({ estado, cambiar, tramos, marcas }: PropsBarra): JSX.Element => (
  <Selector
    etiqueta="Tramo a etiquetar"
    valor={estado.tramoId ?? ''}
    opciones={[['', '—'], ...tramos.map((t, i) => [t.id, rotuloTramo(t, i, marcas)] as const)]}
    alCambiar={(id) => {
      cambiar({ ...estado, tramoId: id === '' ? null : id });
    }}
  />
);

const OpcionesNota = ({ estado, cambiar }: PropsBarra): JSX.Element => (
  <Texto
    etiqueta="Texto de la nota"
    valor={estado.textoNota}
    lineas={2}
    alCambiar={(textoNota) => {
      cambiar({ ...estado, textoNota });
    }}
  />
);

const OpcionesEmbridado = ({ estado, terminar }: PropsBarra): JSX.Element => (
  <>
    <Pista texto={`Toca los puntos del tramo embridado (${String(estado.trazo.length)} puntos)`} />
    <button type="button" onClick={terminar}>
      Terminar tramo naranja
    </button>
  </>
);

const OPCIONES: Readonly<Record<Herramienta, (props: PropsBarra) => JSX.Element>> = {
  etiqueta: OpcionesEtiqueta,
  nota: OpcionesNota,
  flecha: enDosToques('Toca la etiqueta o la nota', 'Ahora toca a dónde apunta la flecha'),
  embridado: OpcionesEmbridado,
  recorrido: () => <Pista texto="Dibuja con el dedo el recorrido nuevo: la app lo deja recto" />,
  noViable: () => <Pista texto="Toca donde va la X de lo anulado" />,
  mover: enDosToques('Toca la marca que quieres mover', 'Ahora toca su nuevo sitio'),
  borrar: () => <Pista texto="Toca la marca que quieres borrar" />,
};

export const Barra = (props: PropsBarra): JSX.Element => {
  const { estado, cambiar } = props;
  const Opciones = OPCIONES[estado.herramienta];
  return (
    <div class="barra">
      <div class="herramientas" role="toolbar" aria-label="Herramientas">
        {HERRAMIENTAS.map(([h, rotulo]) => (
          <button
            key={h}
            type="button"
            aria-pressed={estado.herramienta === h}
            onClick={() => {
              cambiar(elegirHerramienta(estado, h));
            }}
          >
            {rotulo}
          </button>
        ))}
      </div>
      <Opciones {...props} />
    </div>
  );
};
