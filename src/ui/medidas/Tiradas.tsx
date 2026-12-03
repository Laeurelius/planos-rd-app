import type { JSX } from 'preact';
import type { Accion } from '../../app/acciones.js';
import { nuevoId } from '../../app/id.js';
import type { Tramo } from '../../dominio/tipos.js';
import { aTramo, enTramos } from '../../medidas/aTramos.js';
import { metrosMalla, type Agrupado, type Bobina, type Tirada } from '../../medidas/tiradas.js';
import { Avisos } from '../campos.js';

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
    ['Malla', metrosMalla(t)],
  ];
  const hechas = partes.filter(([, n]) => n > 0).map(([nombre, n]) => `${nombre} ${String(n)}`);
  return [metros(t.can + t.fach + t.int), ...hechas].join(' · ');
};

const pasar = (enviar: Props['enviar'], tiradas: readonly Tirada[]): void => {
  enviar({ tipo: 'anadirTramos', tramos: tiradas.map((t) => aTramo(t, nuevoId())) });
};

const TiradaTarjeta = ({ tirada, hecha, enviar }: { readonly tirada: Tirada; readonly hecha: boolean } & Pick<Props, 'enviar'>): JSX.Element => (
  <article class="tarjeta tirada">
    <h3>{`${tirada.origen} → ${tirada.destino}`}</h3>
    <p>{resumen(tirada)}</p>
    {hecha ? (
      <p class="hecha">✓ En tramos</p>
    ) : (
      <button type="button" onClick={() => { pasar(enviar, [tirada]); }}>
        Pasar a tramos
      </button>
    )}
  </article>
);

const rotuloBobina = ({ bobina, metros: m }: Bobina): string =>
  `${bobina === null ? 'Sin número de bobina' : `Bobina ${bobina}`}: ${metros(m)}`;

/** Lo que sale de los mensajes: tiradas listas para la tabla, metros por bobina y lo que no cuadra. */
export const Tiradas = ({ agrupado, tramos, enviar }: Props): JSX.Element => {
  const faltan = agrupado.tiradas.filter((t) => !enTramos(t, tramos));
  return (
    <section class="tiradas">
      <h2>Tiradas</h2>
      {agrupado.tiradas.map((t, i) => (
        <TiradaTarjeta key={String(i)} tirada={t} hecha={!faltan.includes(t)} enviar={enviar} />
      ))}
      {faltan.length > 1 && (
        <button type="button" class="principal" onClick={() => { pasar(enviar, faltan); }}>
          {`Pasar las ${String(faltan.length)} que faltan a tramos`}
        </button>
      )}
      {agrupado.bobinas.map((b) => (
        <p key={String(b.bobina)} class="bobina">
          {rotuloBobina(b)}
        </p>
      ))}
      <Avisos lista={agrupado.avisos} />
    </section>
  );
};
