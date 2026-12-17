/** Código del manual de replanteo para la malla (X = subconducto o cable a pelo). */
export type CodigoMalla = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'X';

export const CODIGOS_MALLA: readonly CodigoMalla[] = ['A', 'B', 'C', 'D', 'E', 'F', 'X'];

export interface Malla {
  readonly metros: number;
  readonly codigo: CodigoMalla;
}

/** Un tramo de cable de 12FO entre dos CTO o cámaras. Los metros de malla van dentro del canalizado. */
export interface Tramo {
  readonly id: string;
  readonly origen: string;
  readonly destino: string;
  readonly can: number;
  readonly fach: number;
  readonly int: number;
  readonly pos: number;
  readonly malla: Malla | null;
  /** Fachada con bridas metálicas porque no dejan taladrar. */
  readonly embridado: boolean;
  /** Matrícula de la bobina de la que sale el cable (la malla no la lleva). */
  readonly bobina: string;
  /** Tirada del chat de medidas de la que salió ("ORIGEN>DESTINO"); null si se escribió a mano. */
  readonly tirada: string | null;
}

export interface Cto {
  readonly codigo: string;
  readonly uuii: number;
  readonly instalada: boolean;
}

export type Estado = 'Completo' | 'Incompleto';

export interface Ficha {
  readonly semana: string;
  readonly proyecto: string;
  readonly brigada: string;
  readonly pon: string;
  readonly estado: Estado;
  readonly modificaciones: string;
}

/** Punto en una página, en puntos y con el origen arriba a la izquierda. */
export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/**
 * Cajas que la brigada pone donde se han instalado de verdad (replanteo a veces las sitúa mal):
 * fachada Z24 (azul), empalme (naranja) y CTO en arqueta (rosa).
 */
export type TipoCajaPlano = 'cajaFachada' | 'cajaEmpalme' | 'cajaArqueta';

/**
 * Letras en un círculo verde: salida lateral (D, donde la fachada conecta con un canalizado),
 * malla por conducto ocupado (A) y malla por conducto vacante (B).
 */
export type TipoCirculoPlano = 'salidaLateral' | 'mallaOcupado' | 'mallaVacante';

/** Lo que se pinta encima del mapa del plano. */
export type Marca =
  | { readonly tipo: 'etiqueta'; readonly id: string; readonly tramoId: string; readonly pos: Punto; readonly flecha: Punto | null }
  | { readonly tipo: 'nota'; readonly id: string; readonly texto: string; readonly pos: Punto; readonly flecha: Punto | null }
  | { readonly tipo: 'embridado'; readonly id: string; readonly puntos: readonly Punto[] }
  /** Recorrido nuevo dibujado por la brigada cuando el de replanteo no se puede hacer (azul continuo). */
  | { readonly tipo: 'recorrido'; readonly id: string; readonly puntos: readonly Punto[] }
  /** Línea azul discontinua dibujada a dedo. */
  | { readonly tipo: 'discontinuo'; readonly id: string; readonly puntos: readonly Punto[] }
  | { readonly tipo: 'noViable'; readonly id: string; readonly pos: Punto }
  | { readonly tipo: TipoCirculoPlano; readonly id: string; readonly pos: Punto }
  | { readonly tipo: TipoCajaPlano; readonly id: string; readonly pos: Punto };

export interface Totales {
  readonly fibra: number;
  readonly malla: number;
}
