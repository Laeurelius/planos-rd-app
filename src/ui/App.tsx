import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Almacen } from '../app/almacen.js';
import { nuevoId } from '../app/id.js';
import { proyectoNuevo, type Proyecto, type Recuerdos } from '../app/proyecto.js';
import { metrosTramo } from '../dominio/calculos.js';
import type { CapasMunicipio } from '../capas/tipos.js';
import { capasDeArchivo } from '../capas/cargar.js';
import { fechaLocal } from '../app/diario.js';
import type { Medidor } from '../pdf/primitivas.js';
import { Actualizacion, type PropsActualizacion } from './Actualizacion.js';
import { Capas } from './capas/Capas.js';
import { Diario } from './diario/Diario.js';
import { Editor, type Servicios } from './Editor.js';

export interface Arranque {
  readonly almacen: Almacen;
  readonly medidor: Medidor;
}

export interface PropsApp extends Omit<Servicios, 'almacen' | 'medidor' | 'capas'> {
  /** Abre el almacén; `avisar` enseña lo que retrase el arranque (p. ej. otra ventana abierta). */
  readonly cargar: (avisar: (texto: string) => void, paso: (texto: string) => void) => Promise<Arranque>;
  /** En el APK y en el programa de escritorio: la versión y cómo ponerse al día. */
  readonly actualizacion?: PropsActualizacion;
}

/** Del último PON se copian el municipio y la brigada. */
const recuerdosDe = (ultimo: Proyecto | undefined): Recuerdos =>
  ultimo === undefined ? {} : { proyecto: ultimo.ficha.proyecto, brigada: ultimo.ficha.brigada };

const detalle = (p: Proyecto): string =>
  `${p.ficha.semana} · ${String(p.tramos.length)} tramos · ${String(p.tramos.reduce((s, t) => s + metrosTramo(t), 0))} m · ${String(p.dins.length)} DIN`;

interface PropsInicio {
  readonly proyectos: readonly Proyecto[];
  readonly abrir: (p: Proyecto) => void;
  readonly nuevo: () => void;
  readonly borrar: (p: Proyecto) => void;
  readonly capas: readonly CapasMunicipio[];
  readonly cargarCapas: (archivo: File) => Promise<void>;
  readonly abrirDiario: () => void;
  readonly actualizacion?: PropsActualizacion | undefined;
}

const nombre = (p: Proyecto): string => (p.ficha.pon === '' ? 'PON sin nombre' : p.ficha.pon);

export const Inicio = ({ proyectos, abrir, nuevo, borrar, capas, cargarCapas, abrirDiario, actualizacion }: PropsInicio): JSX.Element => (
  <div class="inicio">
    <header class="cabecera">
      <h1>Planos DIGI</h1>
    </header>
    <main>
      <button type="button" class="principal" onClick={nuevo}>
        Nuevo PON
      </button>
      <button type="button" class="diario-boton" onClick={abrirDiario}>
        Diario de trabajo
      </button>
      {proyectos.length === 0 && <p class="pista">Todavía no hay ningún PON. Crea el primero.</p>}
      <ul class="lista-pon">
        {proyectos.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              class="pon"
              onClick={() => {
                abrir(p);
              }}
            >
              <strong>{nombre(p)}</strong>
              <span>{detalle(p)}</span>
            </button>
            <button
              type="button"
              class="peligro"
              aria-label={`Borrar ${nombre(p)}`}
              onClick={() => {
                borrar(p);
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <Capas capas={capas} cargar={cargarCapas} />
      {actualizacion !== undefined && <Actualizacion {...actualizacion} />}
    </main>
  </div>
);

/** Si el arranque pasa de este tiempo, algo lo está frenando: se explica qué hacer. */
const ESPERA_MAX = 8000;
const TARDA =
  'Está tardando más de la cuenta. Cierra la app del todo (en Recientes del móvil, desliza la app fuera) ' +
  'y vuelve a abrirla. Si sigue igual, avisa de en qué paso se queda.';

const tarda = (paso: string): string => `${TARDA} Se ha quedado en: ${paso === '' ? 'arrancar' : paso}.`;

const Cargando = ({ error, aviso }: { readonly error: string; readonly aviso: string }): JSX.Element => {
  if (error !== '') return <p class="error">{error}</p>;
  return aviso === '' ? <p class="pista">Cargando…</p> : <p class="aviso">{aviso}</p>;
};

export const App = ({ cargar, ...resto }: PropsApp): JSX.Element => {
  const [arranque, setArranque] = useState<Arranque | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [paso, setPaso] = useState('');
  const [tarde, setTarde] = useState(false);
  const [proyectos, setProyectos] = useState<readonly Proyecto[]>([]);
  const [abierto, setAbierto] = useState<Proyecto | null>(null);
  const [capas, setCapas] = useState<readonly CapasMunicipio[]>([]);
  const [diario, setDiario] = useState(false);
  const refrescar = async (almacen: Almacen): Promise<void> => {
    setProyectos(await almacen.listar());
    setCapas(await almacen.listarCapas());
  };
  useEffect(() => {
    const reloj = setTimeout(() => {
      setTarde(true);
    }, ESPERA_MAX);
    cargar(setAviso, setPaso).then(
      async (a) => {
        setPaso('leer los PON guardados');
        await refrescar(a.almacen);
        setArranque(a);
      },
      (e: unknown) => {
        setError(`No se pudo abrir el almacén de este dispositivo: ${String(e)}`);
      },
    );
    return (): void => {
      clearTimeout(reloj);
    };
  }, [cargar]);
  if (arranque === null) return <Cargando error={error} aviso={aviso === '' && tarde ? tarda(paso) : aviso} />;
  return pantalla(arranque);
  /** Ya arrancada: el PON abierto, el diario o la lista de PON. */
  function pantalla(a: Arranque): JSX.Element {
    const { almacen } = a;
    if (abierto !== null) {
      return (
        <Editor
          inicial={abierto}
          servicios={{ ...resto, ...a, capas }}
          alVolver={() => {
            setAbierto(null);
            void refrescar(almacen);
          }}
        />
      );
    }
    if (diario) {
      return (
        <Diario
          almacen={almacen}
          proyectos={proyectos}
          hoy={fechaLocal(Date.now())}
          alVolver={() => {
            setDiario(false);
          }}
        />
      );
    }
    return (
      <Inicio
        actualizacion={resto.actualizacion}
        abrirDiario={() => {
          setDiario(true);
        }}
        proyectos={proyectos}
        abrir={setAbierto}
        nuevo={() => {
          setAbierto(proyectoNuevo(nuevoId(), new Date(), recuerdosDe(proyectos[0])));
        }}
        capas={capas}
        cargarCapas={async (archivo) => {
          await almacen.guardarCapas(await capasDeArchivo(archivo, new Date().toISOString().slice(0, 10)));
          await refrescar(almacen);
        }}
        borrar={(p) => {
          if (confirm(`¿Borrar ${nombre(p)} y todo su trabajo?`)) void almacen.borrar(p.id).then(() => refrescar(almacen));
        }}
      />
    );
  }
};
