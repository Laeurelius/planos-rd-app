/**
 * Diario de trabajo: una libreta con lo que se hizo cada día y sus metros. Es de toda la app
 * (no de un PON) y propone los metros que salen del chat de medidas de ese día.
 */
import type { JSX } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import type { Almacen } from '../../app/almacen.js';
import { entradaNueva, trabajoDelDia, type EntradaDiario, type TrabajoDelDia } from '../../app/diario.js';
import { nuevoId } from '../../app/id.js';
import type { Proyecto } from '../../app/proyecto.js';
import { Numero, Texto } from '../campos.js';

type AlmacenDiario = Pick<Almacen, 'listarDiario' | 'guardarEntrada' | 'borrarEntrada'>;

interface Props {
  readonly almacen: AlmacenDiario;
  readonly proyectos: readonly Proyecto[];
  readonly hoy: string;
  readonly alVolver: () => void;
}

/** "Miércoles, 9 de diciembre de 2026". */
const fechaLarga = (fecha: string): string => {
  const larga = new Date(`${fecha}T12:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return larga.charAt(0).toUpperCase() + larga.slice(1);
};

const Fecha = ({ valor, alCambiar }: { readonly valor: string; readonly alCambiar: (f: string) => void }): JSX.Element => {
  const id = useId();
  return (
    <label class="campo" for={id}>
      <span>Fecha</span>
      <input id={id} type="date" value={valor} onChange={(e) => { alCambiar((e.currentTarget).value); }} />
    </label>
  );
};

const sugerencia = ({ cable, malla, pons }: TrabajoDelDia): string =>
  `Según el chat de medidas: ${String(cable)} m de cable${malla > 0 ? ` y ${String(malla)} m de malla` : ''} (${pons.join(', ')})`;

interface PropsFormulario {
  readonly entrada: EntradaDiario;
  readonly editando: boolean;
  readonly trabajo: TrabajoDelDia;
  readonly cambiar: (cambios: Partial<EntradaDiario>) => void;
  readonly guardar: () => void;
  readonly cancelar: () => void;
}

const Formulario = ({ entrada, editando, trabajo, cambiar, guardar, cancelar }: PropsFormulario): JSX.Element => (
  <section class="tarjeta diario-dia">
    <h2>{editando ? 'Cambiar el día' : 'Apuntar un día'}</h2>
    <Fecha valor={entrada.fecha} alCambiar={(fecha) => { cambiar({ fecha }); }} />
    <Texto etiqueta="Trabajo del día" valor={entrada.texto} lineas={4} alCambiar={(texto) => { cambiar({ texto }); }} />
    <Numero etiqueta="Metros" valor={entrada.metros} alCambiar={(metros) => { cambiar({ metros }); }} />
    {trabajo.cable > 0 && (
      <div class="sugerencia">
        <p class="pista">{sugerencia(trabajo)}</p>
        <button type="button" onClick={() => { cambiar({ metros: trabajo.cable }); }}>
          Poner esos metros
        </button>
      </div>
    )}
    <button type="button" class="principal" onClick={guardar}>
      Guardar en el diario
    </button>
    {editando && (
      <button type="button" onClick={cancelar}>
        Cancelar
      </button>
    )}
  </section>
);

interface PropsDia {
  readonly entrada: EntradaDiario;
  readonly cambiar: () => void;
  readonly borrar: () => void;
}

const Dia = ({ entrada, cambiar, borrar }: PropsDia): JSX.Element => (
  <article class="tarjeta dia">
    <header>
      <h3>{fechaLarga(entrada.fecha)}</h3>
      <button type="button" aria-label={`Cambiar el ${entrada.fecha}`} onClick={cambiar}>
        ✎
      </button>
      <button type="button" class="peligro" aria-label={`Borrar el ${entrada.fecha}`} onClick={borrar}>
        ✕
      </button>
    </header>
    {entrada.metros > 0 && <p class="metros-dia">{`${String(entrada.metros)} m`}</p>}
    <p class="texto-dia">{entrada.texto}</p>
  </article>
);

const vacia = (e: EntradaDiario): boolean => e.texto.trim() === '' && e.metros === 0;

export const Diario = ({ almacen, proyectos, hoy, alVolver }: Props): JSX.Element => {
  const [dias, setDias] = useState<readonly EntradaDiario[] | null>(null);
  const [entrada, setEntrada] = useState(() => entradaNueva(nuevoId(), hoy));
  const [editando, setEditando] = useState(false);
  const refrescar = async (): Promise<void> => {
    setDias(await almacen.listarDiario());
  };
  useEffect(() => {
    void refrescar();
  }, []);
  const empezar = (): void => {
    setEntrada(entradaNueva(nuevoId(), hoy));
    setEditando(false);
  };
  const guardar = (): void => {
    if (vacia(entrada)) return;
    void almacen.guardarEntrada({ ...entrada, texto: entrada.texto.trim() }).then(refrescar);
    empezar();
  };
  const borrar = (e: EntradaDiario): void => {
    if (confirm(`¿Borrar lo apuntado el ${fechaLarga(e.fecha)}?`)) void almacen.borrarEntrada(e.id).then(refrescar);
  };
  return (
    <div class="diario">
      <header class="cabecera">
        <button type="button" class="volver" onClick={alVolver}>
          ← PONs
        </button>
        <div class="titulo">
          <h1>Diario de trabajo</h1>
        </div>
      </header>
      <main>
        <Formulario
          entrada={entrada}
          editando={editando}
          trabajo={trabajoDelDia(proyectos, entrada.fecha)}
          cambiar={(cambios) => { setEntrada({ ...entrada, ...cambios }); }}
          guardar={guardar}
          cancelar={empezar}
        />
        {dias?.length === 0 && <p class="pista">Todavía no hay nada en el diario.</p>}
        {dias?.map((d) => (
          <Dia
            key={d.id}
            entrada={d}
            cambiar={() => { setEntrada(d); setEditando(true); }}
            borrar={() => { borrar(d); }}
          />
        ))}
      </main>
    </div>
  );
};
