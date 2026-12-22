import { semanaIso } from '../dominio/calculos.js';
import type { Cto, Ficha, Marca, Tramo } from '../dominio/tipos.js';
import type { Din, Planta, PlantillaPropia, Vertical } from '../din/tipos.js';
import type { TiposTirada, Vinculos } from '../medidas/tiradas.js';
import { nuevoId } from './id.js';

/** El plano vacío del encargado se guarda aparte (es un PDF); aquí solo su referencia. */
export interface ReferenciaPlano {
  readonly id: string;
  readonly nombre: string;
}

/** Un mensaje del chat de medidas, tal cual lo escribió la brigada. */
export interface Mensaje {
  readonly id: string;
  readonly texto: string;
  readonly hora: number;
}

/** Todo el trabajo de un PON. */
export interface Proyecto {
  readonly id: string;
  readonly actualizado: number;
  readonly ficha: Ficha;
  readonly ctos: readonly Cto[];
  readonly tramos: readonly Tramo[];
  readonly marcas: readonly Marca[];
  readonly dins: readonly Din[];
  readonly plano: ReferenciaPlano | null;
  readonly medidas: readonly Mensaje[];
  /** Mallas del chat vinculadas a mano a otra tirada ("1155-975" → "A>B"). */
  readonly mallas: Vinculos;
  /** Tiradas cuyos metros se han marcado a mano como fachada, canalizado, interior o aéreo. */
  readonly tiposTirada: TiposTirada;
}

/** Lo que se copia del último PON al crear uno nuevo. */
export interface Recuerdos {
  readonly proyecto?: string;
  readonly brigada?: string;
}

export const proyectoNuevo = (id: string, hoy: Date, recuerdos: Recuerdos = {}): Proyecto => ({
  id,
  actualizado: hoy.getTime(),
  ficha: {
    semana: semanaIso(hoy),
    proyecto: recuerdos.proyecto ?? '',
    brigada: recuerdos.brigada ?? '',
    pon: '',
    estado: 'Incompleto',
    modificaciones: '',
  },
  ctos: [],
  tramos: [],
  marcas: [],
  dins: [],
  plano: null,
  medidas: [],
  mallas: {},
  tiposTirada: {},
});

/** Un tramo nuevo empieza donde acabó el anterior. */
export const tramoNuevo = (anteriores: readonly Tramo[]): Tramo => ({
  id: nuevoId(),
  origen: anteriores.at(-1)?.destino ?? '',
  destino: '',
  can: 0,
  fach: 0,
  int: 0,
  pos: 0,
  malla: null,
  embridado: false,
  bobina: anteriores.at(-1)?.bobina ?? '',
  tirada: null,
});

const plantaVacia = (): Planta => ({ viviendas: '', locales: 0 });

/** Ajusta la lista de plantas (la baja es la 0) a un número dado, sin perder lo escrito. */
export const plantasHasta = (plantas: readonly Planta[], numero: number): Planta[] =>
  Array.from({ length: Math.max(1, numero) }, (_, i) => plantas[i] ?? plantaVacia());

export const verticalNueva = (): Vertical => ({
  id: nuevoId(),
  portal: '',
  metros: 0,
  fibras: 24,
  modulo: '',
  caja: 'HTTB002',
  plantas: plantasHasta([], 2),
  cds: null,
});

export interface DatosZona {
  readonly pon: string;
  readonly provincia: string;
  /** La plantilla subida para el DIN anterior: el encargado pasa la misma para todos. */
  readonly plantilla: PlantillaPropia | null;
}

export const dinNuevo = (ficha: Ficha, zona: DatosZona): Din => ({
  id: nuevoId(),
  modelo: 2,
  plantilla: zona.plantilla,
  tipo: 'riser',
  calle: '',
  numeros: '',
  direccion: '',
  provincia: zona.provincia,
  municipio: ficha.proyecto,
  pon: zona.pon,
  centralFtth: '',
  contactoLlaves: '',
  telefono: '',
  ubicacionCto: 'RITI en planta baja',
  plantaCto: 0,
  cto: '',
  cajaDemanda: 'HTTB002',
  metrosDemanda: 0,
  uuiiManual: null,
  verticales: [verticalNueva()],
  textos: [],
});
