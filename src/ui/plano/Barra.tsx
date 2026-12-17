import type { JSX } from 'preact';
import { nombreTramo } from '../../dominio/calculos.js';
import type { Marca, Tramo } from '../../dominio/tipos.js';
import { Selector, Texto } from '../campos.js';
import { elegirHerramienta, type EstadoPlano, type Herramienta } from './herramientas.js';
import { Icono } from './iconos.js';

/** Nombre completo (el que se lee y se anuncia) y el corto que va bajo el icono. */
const NOMBRES: Readonly<Record<Herramienta, readonly [string, string]>> = {
  etiqueta: ['Etiqueta de tramo', 'Etiqueta'],
  nota: ['Nota', 'Nota'],
  flecha: ['Flecha', 'Flecha'],
  recorrido: ['Recorrido nuevo (azul)', 'Recorrido'],
  discontinuo: ['Línea discontinua (azul)', 'Discontinua'],
  embridado: ['Embridado (naranja)', 'Embridado'],
  noViable: ['X roja (anulado)', 'Anulado'],
  salidaLateral: ['Salida lateral (D verde)', 'Salida lat.'],
  mallaOcupado: ['Malla por conducto ocupado (A verde)', 'Malla ocup.'],
  mallaVacante: ['Malla por conducto vacante (B verde)', 'Malla vac.'],
  cajaFachada: ['Caja de fachada Z24 (azul)', 'Z24'],
  cajaEmpalme: ['Caja de empalme (naranja)', 'Empalme'],
  cajaArqueta: ['CTO en arqueta (rosa)', 'CTO arqueta'],
  mover: ['Mover', 'Mover'],
  borrar: ['Borrar', 'Borrar'],
};

const GRUPOS: readonly (readonly [string, readonly Herramienta[]])[] = [
  ['Textos', ['etiqueta', 'nota', 'flecha']],
  ['Líneas', ['recorrido', 'discontinuo', 'embridado']],
  ['Cajas y marcas', ['cajaFachada', 'cajaEmpalme', 'cajaArqueta', 'noViable']],
  ['Salida y mallas', ['salidaLateral', 'mallaOcupado', 'mallaVacante']],
  ['Editar', ['mover', 'borrar']],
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

const pistaCaja = (caja: string) =>
  function PistaCaja(): JSX.Element {
    return <Pista texto={`Toca donde se ha puesto de verdad ${caja}`} />;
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
  discontinuo: () => <Pista texto="Dibuja con el dedo la línea discontinua: la app la deja recta" />,
  noViable: () => <Pista texto="Toca donde va la X de lo anulado" />,
  salidaLateral: () => <Pista texto="Toca donde la fachada conecta con el canalizado" />,
  mallaOcupado: () => <Pista texto="Toca donde va la malla por conducto ocupado" />,
  mallaVacante: () => <Pista texto="Toca donde va la malla por conducto vacante" />,
  cajaFachada: pistaCaja('la caja de fachada Z24'),
  cajaEmpalme: pistaCaja('la caja de empalme'),
  cajaArqueta: pistaCaja('la CTO en arqueta'),
  mover: enDosToques('Toca la marca que quieres mover', 'Ahora toca su nuevo sitio'),
  borrar: () => <Pista texto="Toca la marca que quieres borrar" />,
};

export const Barra = (props: PropsBarra): JSX.Element => {
  const { estado, cambiar } = props;
  const Opciones = OPCIONES[estado.herramienta];
  return (
    <div class="barra">
      <div class="herramientas" role="toolbar" aria-label="Herramientas">
        {GRUPOS.map(([grupo, lista]) => (
          <div key={grupo} class="grupo-herramientas" role="group" aria-label={grupo}>
            {lista.map((h) => (
              <button
                key={h}
                type="button"
                class="herramienta"
                aria-label={NOMBRES[h][0]}
                aria-pressed={estado.herramienta === h}
                onClick={() => {
                  cambiar(elegirHerramienta(estado, h));
                }}
              >
                <Icono herramienta={h} />
                <span>{NOMBRES[h][1]}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div class="opciones-herramienta">
        <h3>{NOMBRES[estado.herramienta][0]}</h3>
        <Opciones {...props} />
      </div>
    </div>
  );
};
