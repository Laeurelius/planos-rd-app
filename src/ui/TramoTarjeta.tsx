import type { JSX } from 'preact';
import { metrosTramo, nombreTramo } from '../dominio/calculos.js';
import { CODIGOS_MALLA, type CodigoMalla, type Malla, type Tramo } from '../dominio/tipos.js';
import { Casilla, Numero, Selector, Texto } from './campos.js';
import type { PropsPestana } from './Datos.js';

const OPCIONES_MALLA = CODIGOS_MALLA.map((c) => [c, c] as const);

/** Malla con otros metros: 0 la quita; si no había, empieza con el código B. */
const mallaConMetros = (malla: Malla | null, metros: number): Malla | null =>
  metros === 0 ? null : { metros, codigo: malla?.codigo ?? 'B' };

type Props = { readonly tramo: Tramo; readonly indice: number } & Pick<PropsPestana, 'enviar'>;

const METROS = [
  ['can', 'CAN'],
  ['fach', 'FACH'],
  ['int', 'INT'],
  ['pos', 'POS'],
] as const;

export const TramoTarjeta = ({ tramo, indice, enviar }: Props): JSX.Element => {
  const nombre = nombreTramo(indice);
  const { id, malla } = tramo;
  const cambiar = (cambios: Partial<Tramo>): void => {
    enviar({ tipo: 'tramo', id, cambios });
  };
  const cambiarCodigo = (codigo: CodigoMalla): void => {
    if (malla !== null) cambiar({ malla: { ...malla, codigo } });
  };
  const borrar = (): void => {
    if (confirm(`¿Borrar el ${nombre}?`)) enviar({ tipo: 'quitarTramo', id });
  };
  return (
    <article class="tarjeta">
      <header>
        <h3>{`${nombre} · ${String(metrosTramo(tramo))} m`}</h3>
        <button type="button" aria-label={`Subir ${nombre}`} onClick={() => { enviar({ tipo: 'moverTramo', id, paso: -1 }); }}>
          ▲
        </button>
        <button type="button" aria-label={`Bajar ${nombre}`} onClick={() => { enviar({ tipo: 'moverTramo', id, paso: 1 }); }}>
          ▼
        </button>
        <button type="button" class="peligro" aria-label={`Borrar ${nombre}`} onClick={borrar}>
          ✕
        </button>
      </header>
      <div class="rejilla dos">
        <Texto etiqueta="Desde" valor={tramo.origen} alCambiar={(origen) => { cambiar({ origen }); }} />
        <Texto etiqueta="Hasta" valor={tramo.destino} alCambiar={(destino) => { cambiar({ destino }); }} />
      </div>
      <div class="rejilla metros">
        {METROS.map(([clave, etiqueta]) => (
          <Numero key={clave} etiqueta={etiqueta} valor={tramo[clave]} alCambiar={(v) => { cambiar({ [clave]: v }); }} />
        ))}
      </div>
      <div class="rejilla malla">
        <Numero etiqueta="Malla (m)" valor={malla?.metros ?? 0} alCambiar={(m) => { cambiar({ malla: mallaConMetros(malla, m) }); }} />
        <Selector
          etiqueta="Código malla"
          valor={malla?.codigo ?? 'B'}
          opciones={OPCIONES_MALLA}
          desactivado={malla === null}
          alCambiar={cambiarCodigo}
        />
      </div>
 <Texto etiqueta="Bobina del cable (matrícula)" valor={tramo.bobina} alCambiar={(b) => { cambiar({ bobina: b.toUpperCase() }); }} />
      <Casilla etiqueta="Embridado (sin taladrar)" valor={tramo.embridado} alCambiar={(embridado) => { cambiar({ embridado }); }} />
    </article>
  );
};
