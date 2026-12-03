import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { nombreArchivoDin } from '../../din/calculos.js';
import type { BytesPlantilla } from '../../din/plantillas.js';
import { Avisos } from '../campos.js';
import type { PropsPestana } from '../Datos.js';
import { archivosDeEntrega, asBuilt, avisosEntrega, din, nombreAsBuilt, type Archivo } from './archivos.js';

export type Compartir = (archivos: readonly Archivo[]) => Promise<void>;

export interface PropsEntregar extends PropsPestana {
  readonly plano: Uint8Array | null;
  readonly guardar: (archivo: Archivo) => void;
  /** null si el navegador no sabe compartir archivos. */
  readonly compartir: Compartir | null;
  /** Las plantillas DIN originales que se rellenan. */
  readonly plantillaDin: BytesPlantilla;
}

/** El usuario cerró el menú de compartir: no es un fallo. */
const esCancelacion = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';

interface Tarea {
  readonly ocupado: boolean;
  readonly error: string;
  readonly hacer: (tarea: () => Promise<void>) => void;
}

/** Lanza una tarea larga (generar PDF): bloquea los botones mientras dura y guarda el error si falla. */
const useTarea = (): Tarea => {
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const hacer = (tarea: () => Promise<void>): void => {
    setError('');
    setOcupado(true);
    tarea()
      .catch((e: unknown) => {
        if (!esCancelacion(e)) setError(`No se pudo generar: ${String(e)}`);
      })
      .finally(() => {
        setOcupado(false);
      });
  };
  return { ocupado, error, hacer };
};

const Estado = ({ avisos }: { readonly avisos: readonly string[] }): JSX.Element =>
  avisos.length === 0 ? <p class="ok">Todo en orden</p> : <Avisos lista={avisos} />;

export const Entregar = ({ proyecto, plano, guardar, compartir, plantillaDin }: PropsEntregar): JSX.Element => {
  const { ocupado, error, hacer } = useTarea();
  const descargarAsBuilt =
    plano === null
      ? undefined
      : (): void => {
          hacer(async () => {
            guardar(await asBuilt(proyecto, plano));
          });
        };
  return (
    <section class="pestana">
      <h2>Entregar</h2>
      <Estado avisos={avisosEntrega(proyecto, plano)} />
      <div class="botones-entrega">
        <button
          type="button"
          disabled={descargarAsBuilt === undefined || ocupado}
          onClick={descargarAsBuilt}
        >
          {`Descargar ${nombreAsBuilt(proyecto)}`}
        </button>
        {proyecto.dins.map((d) => (
          <button key={d.id} type="button" disabled={ocupado} onClick={() => { hacer(async () => { guardar(await din(d, plantillaDin)); }); }}>
            {`Descargar ${nombreArchivoDin(d)}`}
          </button>
        ))}
        {compartir !== null && (
          <button
            type="button"
            class="principal"
            disabled={ocupado}
            onClick={() => { hacer(async () => { await compartir(await archivosDeEntrega(proyecto, plano, plantillaDin)); }); }}
          >
            Compartir todo
          </button>
        )}
      </div>
      {error !== '' && <p class="error">{error}</p>}
    </section>
  );
};
