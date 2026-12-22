/** Editor del DIN como un editor de PDF: textos libres encima de la plantilla, con deshacer y rehacer. */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Accion } from '../../app/acciones.js';
import { nuevoId } from '../../app/id.js';
import { apuntar, deshacer, HISTORIAL_VACIO, rehacer, type Historial } from '../../din/historial.js';
import { textoEn, textoNuevo, type TextoDin } from '../../din/textos.js';
import type { Din } from '../../din/tipos.js';
import type { Punto } from '../../dominio/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import { useAtajos } from './atajos.js';
import type { Fondo } from './fondo.js';
import { HojaDin } from './HojaDin.js';
import { PanelTexto } from './PanelTexto.js';

type Modo = 'seleccionar' | 'texto';
type Textos = readonly TextoDin[];

interface Props {
  readonly din: Din;
  readonly enviar: (accion: Accion) => void;
  readonly medidor: Medidor;
  readonly fondo: Fondo | null;
}

const DESPLAZAMIENTO_COPIA = 10;

const MODOS: readonly (readonly [Modo, string, string])[] = [
  ['seleccionar', 'Seleccionar', '↖'],
  ['texto', 'Añadir texto', 'T'],
];

interface PropsBarra {
  readonly modo: Modo;
  readonly elegir: (m: Modo) => void;
  readonly historial: Historial<Textos>;
  readonly volver: (paso: typeof deshacer) => void;
}

const BarraDin = ({ modo, elegir, historial, volver }: PropsBarra): JSX.Element => (
  <div class="herramientas barra-din" role="toolbar" aria-label="Editor del DIN">
    <div class="grupo-herramientas" role="group" aria-label="Herramientas del DIN">
      {MODOS.map(([m, nombre, icono]) => (
        <button
          key={m}
          type="button"
          class="herramienta"
          aria-pressed={modo === m}
          onClick={() => {
            elegir(m);
          }}
        >
          <b class="icono-letra" aria-hidden="true">
            {icono}
          </b>
          <span>{nombre}</span>
        </button>
      ))}
    </div>
    <div class="grupo-herramientas" role="group" aria-label="Historial">
      <button
        type="button"
        class="herramienta"
        disabled={historial.atras.length === 0}
        onClick={() => {
          volver(deshacer);
        }}
      >
        <b class="icono-letra" aria-hidden="true">
          ↶
        </b>
        <span>Deshacer</span>
      </button>
      <button
        type="button"
        class="herramienta"
        disabled={historial.adelante.length === 0}
        onClick={() => {
          volver(rehacer);
        }}
      >
        <b class="icono-letra" aria-hidden="true">
          ↷
        </b>
        <span>Rehacer</span>
      </button>
    </div>
  </div>
);

export const EditorHoja = ({ din, enviar, medidor, fondo }: Props): JSX.Element => {
  const [modo, setModo] = useState<Modo>('seleccionar');
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [historial, setHistorial] = useState<Historial<Textos>>(HISTORIAL_VACIO);
  const mandar = (textos: Textos): void => {
    enviar({ tipo: 'din', id: din.id, cambios: { textos } });
  };
  const poner = (textos: Textos): void => {
    setHistorial(apuntar(historial, din.textos));
    mandar(textos);
  };
  const cambiar = (t: TextoDin): void => {
    poner(din.textos.map((x) => (x.id === t.id ? t : x)));
  };
  const anadir = (t: TextoDin): void => {
    poner([...din.textos, t]);
    setSeleccion(t.id);
  };
  const tocar = (p: Punto): void => {
    const tocado = textoEn(p, din.textos, medidor);
    if (tocado !== null || modo === 'seleccionar') {
      setSeleccion(tocado?.id ?? null);
      return;
    }
    anadir(textoNuevo(nuevoId(), p));
    setModo('seleccionar');
  };
  const volver = (paso: typeof deshacer): void => {
    const r = paso(historial, din.textos);
    if (r === null) return;
    setHistorial(r.historial);
    mandar(r.valor);
  };
  const elegido = din.textos.find((t) => t.id === seleccion);
  const borrar = (): void => {
    if (elegido === undefined) return;
    poner(din.textos.filter((t) => t.id !== elegido.id));
    setSeleccion(null);
  };
  useAtajos({
    deshacer: () => {
      volver(deshacer);
    },
    rehacer: () => {
      volver(rehacer);
    },
    borrar,
    soltar: () => {
      setSeleccion(null);
    },
  });
  return (
    <div class="editor-hoja">
      <BarraDin modo={modo} elegir={setModo} historial={historial} volver={volver} />
      <p class="pista">{modo === 'texto' ? 'Toca la hoja donde quieres escribir' : 'Toca un texto para cambiarlo, o arrástralo para moverlo'}</p>
      {elegido !== undefined && (
        <PanelTexto
          texto={elegido}
          cambiar={cambiar}
          duplicar={() => {
            anadir({ ...elegido, id: nuevoId(), pos: { x: elegido.pos.x + DESPLAZAMIENTO_COPIA, y: elegido.pos.y + DESPLAZAMIENTO_COPIA } });
          }}
          borrar={borrar}
        />
      )}
      <HojaDin
        din={din}
        medidor={medidor}
        fondo={fondo}
        seleccion={seleccion}
        alTocar={tocar}
        alMover={(id, pos) => {
          poner(din.textos.map((t) => (t.id === id ? { ...t, pos } : t)));
        }}
      />
    </div>
  );
};
