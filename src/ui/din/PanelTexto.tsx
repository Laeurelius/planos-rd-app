/** Lo que se puede cambiar del texto elegido: lo escrito, el tamaño, la negrita y el color. */
import type { JSX } from 'preact';
import { conTam, type TextoDin } from '../../din/textos.js';
import { Texto } from '../campos.js';

export const COLORES: readonly (readonly [string, string])[] = [
  ['negro', '#000000'],
  ['rojo', '#e60000'],
  ['azul', '#0050ff'],
  ['verde', '#00a040'],
  ['naranja', '#ff8000'],
  ['rosa', '#ff4fa8'],
];

const PASO_TAM = 2;

interface Props {
  readonly texto: TextoDin;
  readonly cambiar: (t: TextoDin) => void;
  readonly duplicar: () => void;
  readonly borrar: () => void;
}

export const PanelTexto = ({ texto, cambiar, duplicar, borrar }: Props): JSX.Element => (
  <section class="panel-texto" aria-label="Texto elegido">
    <Texto
      etiqueta="Texto"
      valor={texto.texto}
      lineas={2}
      alCambiar={(t) => {
        cambiar({ ...texto, texto: t });
      }}
    />
    <div class="fila-formato">
      <button
        type="button"
        aria-label="Letra más pequeña"
        onClick={() => {
          cambiar(conTam(texto, texto.tam - PASO_TAM));
        }}
      >
        A−
      </button>
      <span class="tam">{`${String(texto.tam)} pt`}</span>
      <button
        type="button"
        aria-label="Letra más grande"
        onClick={() => {
          cambiar(conTam(texto, texto.tam + PASO_TAM));
        }}
      >
        A+
      </button>
      <button
        type="button"
        class="negrita"
        aria-label="Negrita"
        aria-pressed={texto.negrita}
        onClick={() => {
          cambiar({ ...texto, negrita: !texto.negrita });
        }}
      >
        N
      </button>
    </div>
    <div class="paleta" role="group" aria-label="Color de la letra">
      {COLORES.map(([nombre, hex]) => (
        <button
          key={hex}
          type="button"
          class="muestra"
          style={{ background: hex }}
          aria-label={`Color ${nombre}`}
          aria-pressed={texto.color === hex}
          onClick={() => {
            cambiar({ ...texto, color: hex });
          }}
        />
      ))}
      <input
        type="color"
        aria-label="Otro color"
        value={texto.color}
        onInput={(e) => {
          cambiar({ ...texto, color: e.currentTarget.value });
        }}
      />
    </div>
    <div class="fila-formato">
      <button type="button" onClick={duplicar}>
        Duplicar
      </button>
      <button type="button" class="peligro" onClick={borrar}>
        Borrar texto
      </button>
    </div>
  </section>
);
