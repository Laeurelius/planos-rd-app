import type { ModeloDin } from './plantillas.js';
import type { TextoDin } from './textos.js';

/** HTTB002: CD pequeña de 8 puertos. HTTB001: caja grande de 16 puertos. */
export type TipoCaja = 'HTTB002' | 'HTTB001';

export const PUERTOS: Readonly<Record<TipoCaja, number>> = { HTTB002: 8, HTTB001: 16 };

/** Puertos de cada módulo CTO del RITI. */
export const PUERTOS_MODULO = 48;

export interface Planta {
  /** Letras o números de las viviendas: "A,B,C" o "1-2-3". */
  readonly viviendas: string;
  readonly locales: number;
}

/** Una tirada de Riser desde el RITI que sube por un portal. */
export interface Vertical {
  readonly id: string;
  readonly portal: string;
  readonly metros: number;
  readonly fibras: 24 | 48;
  /** Módulo del RITI del que sale (114469A, 114803B...). */
  readonly modulo: string;
  readonly caja: TipoCaja;
  /** plantas[0] es la planta baja. */
  readonly plantas: readonly Planta[];
  /** Plantas con CD elegidas por la brigada; null = la propuesta automática. */
  readonly cds: readonly number[] | null;
}

/** Plantilla vacía en PDF que ha subido la brigada (el PDF se guarda aparte, como los planos). */
export interface PlantillaPropia {
  readonly id: string;
  readonly nombre: string;
  /** Escribir encima los datos del edificio: solo cuadran si la hoja es como las de DIGI que trae la app. */
  readonly relleno: boolean;
}

export interface Din {
  readonly id: string;
  /** Plantilla de DIGI que se rellena: la de 2 o la de 4 verticales. */
  readonly modelo: ModeloDin;
  /** La plantilla subida, o null para usar la de la app. */
  readonly plantilla: PlantillaPropia | null;
  /** riser: módulos en el RITI y CDs por planta. demanda: una HTTB en la planta baja. */
  readonly tipo: 'riser' | 'demanda';
  readonly calle: string;
  readonly numeros: string;
  readonly direccion: string;
  readonly provincia: string;
  readonly municipio: string;
  readonly pon: string;
  readonly centralFtth: string;
  readonly contactoLlaves: string;
  readonly telefono: string;
  readonly ubicacionCto: string;
  /** Planta donde está la CTO o el RITI: 0 baja, -1 garaje. */
  readonly plantaCto: 0 | -1;
  /** Código de la CTO (el módulo al que llega el cable de la calle, o la HTTB). */
  readonly cto: string;
  readonly cajaDemanda: TipoCaja;
  /** Metros de la acometida de 12FO en los edificios a demanda. */
  readonly metrosDemanda: number;
  readonly uuiiManual: number | null;
  readonly verticales: readonly Vertical[];
  /** Textos libres escritos encima de la plantilla con el editor. */
  readonly textos: readonly TextoDin[];
}

export interface CdNumerada {
  readonly planta: number;
  readonly nombre: string;
}
