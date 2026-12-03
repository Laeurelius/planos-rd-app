import type { JSX } from 'preact';
import { useContext, useId, useState } from 'preact/hooks';
import { numeroDicho, unirDicho, Voz } from './voz.js';

interface Base<T> {
  readonly etiqueta: string;
  readonly valor: T;
  readonly alCambiar: (valor: T) => void;
  readonly clase?: string;
}

const valorDe = (evento: Event): string => (evento.currentTarget as HTMLInputElement).value;

const esCancelacion = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';
const mensaje = (e: unknown): string => (e instanceof Error ? e.message : String(e));

interface PropsMicrofono {
  readonly etiqueta: string;
  /** Recibe lo dictado; devuelve el fallo que haya que enseñar ('' si todo bien). */
  readonly alOir: (dicho: string) => string;
}

/** Botón de micrófono junto al campo: solo aparece si el móvil sabe dictar. */
const Microfono = ({ etiqueta, alOir }: PropsMicrofono): JSX.Element | null => {
  const dictar = useContext(Voz);
  const [escuchando, setEscuchando] = useState(false);
  const [fallo, setFallo] = useState('');
  if (dictar === null) return null;
  const escuchar = (): void => {
    setEscuchando(true);
    setFallo('');
    dictar()
      .then(
        (dicho) => {
          if (dicho !== '') setFallo(alOir(dicho));
        },
        (e: unknown) => {
          if (!esCancelacion(e)) setFallo(mensaje(e));
        },
      )
      .finally(() => {
        setEscuchando(false);
      });
  };
  return (
    <>
      <button type="button" class="microfono" aria-label={`Dictar ${etiqueta}`} aria-pressed={escuchando} onClick={escuchar}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </svg>
      </button>
      {fallo !== '' && (
        <p class="fallo-voz" role="alert">
          {fallo}
        </p>
      )}
    </>
  );
};

export const Texto = ({
  etiqueta,
  valor,
  alCambiar,
  clase = '',
  lineas = 1,
  pista = '',
}: Base<string> & { readonly lineas?: number; readonly pista?: string }): JSX.Element => {
  const id = useId();
  const cambio = (e: Event): void => {
    alCambiar(valorDe(e));
  };
  return (
    <label class={`campo ${clase}`} for={id}>
      <span>{etiqueta}</span>
      <div class="con-voz">
        {lineas > 1 ? (
          <textarea id={id} rows={lineas} value={valor} placeholder={pista} onInput={cambio} />
        ) : (
          <input id={id} type="text" value={valor} placeholder={pista} onInput={cambio} />
        )}
        <Microfono
          etiqueta={etiqueta}
          alOir={(dicho) => {
            alCambiar(unirDicho(valor, dicho));
            return '';
          }}
        />
      </div>
    </label>
  );
};

/** Lee un número escrito en la tablet: admite coma decimal; lo que no es número cuenta como 0. */
export const leerNumero = (texto: string): number => {
  const n = Number(texto.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

const oirNumero = (dicho: string, alCambiar: (n: number) => void): string => {
  const n = numeroDicho(dicho);
  if (n === null) return 'No se ha entendido ningún número';
  alCambiar(n);
  return '';
};

export const Numero = ({ etiqueta, valor, alCambiar, clase = '' }: Base<number>): JSX.Element => {
  const id = useId();
  return (
    <label class={`campo numero ${clase}`} for={id}>
      <span>{etiqueta}</span>
      <div class="con-voz">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={valor === 0 ? '' : String(valor)}
          onInput={(e) => {
            alCambiar(leerNumero(valorDe(e)));
          }}
        />
        <Microfono etiqueta={etiqueta} alOir={(dicho) => oirNumero(dicho, alCambiar)} />
      </div>
    </label>
  );
};

export const Selector = <T extends string>({
  etiqueta,
  valor,
  alCambiar,
  opciones,
  clase = '',
  desactivado = false,
}: Base<T> & { readonly opciones: readonly (readonly [T, string])[]; readonly desactivado?: boolean }): JSX.Element => {
  const id = useId();
  return (
    <label class={`campo ${clase}`} for={id}>
      <span>{etiqueta}</span>
      <select
        id={id}
        value={valor}
        disabled={desactivado}
        onChange={(e) => {
          alCambiar(valorDe(e) as T);
        }}
      >
        {opciones.map(([v, rotulo]) => (
          <option key={v} value={v}>
            {rotulo}
          </option>
        ))}
      </select>
    </label>
  );
};

export const Casilla = ({ etiqueta, valor, alCambiar, clase = '' }: Base<boolean>): JSX.Element => {
  const id = useId();
  return (
    <label class={`casilla ${clase}`} for={id}>
      <input
        id={id}
        type="checkbox"
        checked={valor}
        onChange={(e) => {
          alCambiar((e.currentTarget).checked);
        }}
      />
      <span>{etiqueta}</span>
    </label>
  );
};

export const Avisos = ({ lista }: { readonly lista: readonly string[] }): JSX.Element | null =>
  lista.length === 0 ? null : (
    <ul class="avisos" role="alert">
      {lista.map((a) => (
        <li key={a}>{a}</li>
      ))}
    </ul>
  );
