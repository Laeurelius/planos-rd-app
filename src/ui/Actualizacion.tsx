import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Novedad } from '../app/actualizar.js';

export interface PropsActualizacion {
  readonly version: string;
  readonly buscar: () => Promise<Novedad | null>;
  /** Instala la versión nueva; devuelve lo que hay que decir al acabar. */
  readonly instalar: (n: Novedad) => Promise<string>;
}

type Estado = { readonly tipo: 'listo' } | { readonly tipo: 'instalando' } | { readonly tipo: 'hecho' | 'error'; readonly texto: string };

const motivo = (e: unknown): string => (e instanceof Error ? e.message : String(e));

interface PropsAviso {
  readonly novedad: Novedad;
  readonly estado: Estado;
  readonly actualizar: () => void;
}

const Aviso = ({ novedad, estado, actualizar }: PropsAviso): JSX.Element => (
  <div class="novedad">
    <strong>{`Hay una versión nueva: la ${novedad.version}`}</strong>
    {estado.tipo === 'instalando' && <p role="status">Descargando la versión nueva…</p>}
    {'texto' in estado && <p role="status">{estado.texto}</p>}
    {(estado.tipo === 'listo' || estado.tipo === 'error') && (
      <button type="button" class="principal" onClick={actualizar}>
        {`Actualizar a la ${novedad.version}`}
      </button>
    )}
  </div>
);

/** Versión instalada y, si hay una más nueva publicada, el botón para actualizar. */
export const Actualizacion = ({ version, buscar, instalar }: PropsActualizacion): JSX.Element => {
  const [novedad, setNovedad] = useState<Novedad | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: 'listo' });
  useEffect(() => {
    void buscar().then(setNovedad);
  }, [buscar]);
  const actualizar = (n: Novedad): void => {
    setEstado({ tipo: 'instalando' });
    instalar(n).then(
      (texto) => {
        setEstado({ tipo: 'hecho', texto });
      },
      (e: unknown) => {
        setEstado({ tipo: 'error', texto: `No se ha podido actualizar: ${motivo(e)}` });
      },
    );
  };
  return (
    <section class="actualizacion" aria-label="Versión de la app">
      {novedad !== null && (
        <Aviso
          novedad={novedad}
          estado={estado}
          actualizar={() => {
            actualizar(novedad);
          }}
        />
      )}
      <p class="pista">{`Versión ${version}`}</p>
    </section>
  );
};
