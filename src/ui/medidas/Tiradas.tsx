import type { JSX } from 'preact';
import type { Accion } from '../../app/acciones.js';
import { nuevoId } from '../../app/id.js';
import { nombreTramo } from '../../dominio/calculos.js';
import type { Tramo } from '../../dominio/tipos.js';
import { aTramo, alDia, cambiosDeTirada, tramoDe } from '../../medidas/aTramos.js';
import { metrosMalla, type Agrupado, type Bobina, type MallaTirada, type Tirada, type TipoMetros } from '../../medidas/tiradas.js';
import { Avisos, Selector } from '../campos.js';

interface Props {
  readonly agrupado: Agrupado;
  readonly tramos: readonly Tramo[];
  readonly enviar: (a: Accion) => void;
}

const metros = (n: number): string => `${String(n)} m`;

/** "110 m · CAN 50 · INT 60 · Malla 180", sin las partes a cero. */
const resumen = (t: Tirada): string => {
  const partes: readonly (readonly [string, number])[] = [
    ['CAN', t.can],
    ['FACH', t.fach],
    ['INT', t.int],
    ['POS', t.pos],
    ['Malla', metrosMalla(t)],
  ];
  const hechas = partes.filter(([, n]) => n > 0).map(([nombre, n]) => `${nombre} ${String(n)}`);
  return [metros(t.can + t.fach + t.int + t.pos), ...hechas].join(' · ');
};

const pasar = (enviar: Props['enviar'], tiradas: readonly Tirada[]): void => {
  enviar({ tipo: 'anadirTramos', tramos: tiradas.map((t) => aTramo(t, nuevoId())) });
};

/** Lo que la brigada puede decir de los metros de una tirada antes de pasarla a tramos. */
const TIPOS: readonly (readonly [TipoMetros | '', string])[] = [
  ['', 'Según ict / tsf del chat'],
  ['can', 'Todo canalizado'],
  ['fach', 'Todo fachada'],
  ['int', 'Todo interior'],
  ['pos', 'Todo aéreo (poste)'],
];

type PropsTirada = { readonly tirada: Tirada; readonly tramos: readonly Tramo[] } & Pick<Props, 'enviar'>;

/** Ya pasada: dice a qué tramo fue y, si el chat ha cambiado (o el tramo), deja ponerlo al día. */
const EnTramos = ({ tirada, tramo, indice, enviar }: { readonly tramo: Tramo; readonly indice: number } & Omit<PropsTirada, 'tramos'>): JSX.Element => {
  const nombre = nombreTramo(indice);
  if (alDia(tirada, tramo)) return <p class="hecha">{`✓ En tramos (${nombre})`}</p>;
  return (
    <>
      <p class="aviso">{`El ${nombre} tiene otros metros, malla o bobina que el chat`}</p>
      <button type="button" onClick={() => { enviar({ tipo: 'tramo', id: tramo.id, cambios: cambiosDeTirada(tirada, tramo) }); }}>
        {`Actualizar ${nombre} con el chat`}
      </button>
    </>
  );
};

const TiradaTarjeta = ({ tirada, tramos, enviar }: PropsTirada): JSX.Element => {
  const tramo = tramoDe(tirada, tramos);
  return (
    <article class="tarjeta tirada">
      <h3>{`${tirada.origen} → ${tirada.destino}`}</h3>
      <p>{resumen(tirada)}</p>
      {tirada.bobina !== null && <p class="bobina-tirada">{`Bobina ${tirada.bobina}`}</p>}
      <Selector
        etiqueta="Tipo de metros"
        valor={tirada.tipo ?? ''}
        opciones={TIPOS}
        alCambiar={(metros) => { enviar({ tipo: 'tipoTirada', tirada: tirada.clave, metros: metros === '' ? null : metros }); }}
      />
      {tramo === undefined ? (
        <button type="button" onClick={() => { pasar(enviar, [tirada]); }}>
          Pasar a tramos
        </button>
      ) : (
        <EnTramos tirada={tirada} tramo={tramo} indice={tramos.indexOf(tramo)} enviar={enviar} />
      )}
    </article>
  );
};

/** Cada malla del chat y la tirada con la que va; se cambia si la app la puso donde no era. */
const Mallas = ({ mallas, tiradas, enviar }: { readonly mallas: readonly MallaTirada[]; readonly tiradas: readonly Tirada[] } & Pick<Props, 'enviar'>): JSX.Element => {
  const deTiradas = tiradas.map((t) => [t.clave, `${t.origen} → ${t.destino}`] as const);
  const opciones = (m: MallaTirada): readonly (readonly [string, string])[] => (m.tirada === null ? [['', 'Sin tramo'], ...deTiradas] : deTiradas);
  return (
    <section class="mallas">
      <h3>Mallas</h3>
      {mallas.map((m) => (
        <Selector
          key={m.clave}
          etiqueta={`Malla ${m.clave} (${metros(m.metros)}) va con`}
          valor={m.tirada ?? ''}
          opciones={opciones(m)}
          alCambiar={(tirada) => { enviar({ tipo: 'vincularMalla', malla: m.clave, tirada }); }}
        />
      ))}
    </section>
  );
};

const rotuloBobina = ({ bobina, metros: m }: Bobina): string =>
  `${bobina === null ? 'Sin número de bobina' : `Bobina ${bobina}`}: ${metros(m)}`;

/** Lo que sale de los mensajes: tiradas listas para la tabla, metros por bobina y lo que no cuadra. */
export const Tiradas = ({ agrupado, tramos, enviar }: Props): JSX.Element => {
  const faltan = agrupado.tiradas.filter((t) => tramoDe(t, tramos) === undefined);
  return (
    <section class="tiradas">
      <h2>Tiradas</h2>
      {agrupado.tiradas.map((t) => (
        <TiradaTarjeta key={t.clave} tirada={t} tramos={tramos} enviar={enviar} />
      ))}
      {faltan.length > 1 && (
        <button type="button" class="principal" onClick={() => { pasar(enviar, faltan); }}>
          {`Pasar las ${String(faltan.length)} que faltan a tramos`}
        </button>
      )}
      {agrupado.mallas.length > 0 && <Mallas mallas={agrupado.mallas} tiradas={agrupado.tiradas} enviar={enviar} />}
      {agrupado.bobinas.map((b) => (
        <p key={String(b.bobina)} class="bobina">
          {rotuloBobina(b)}
        </p>
      ))}
      <Avisos lista={agrupado.avisos} />
    </section>
  );
};
