/** Lo que se escribe en la cabecera, el recuadro de la CTO y el cajetín de la plantilla DIN. */
import type { Rect } from '../dominio/tipos.js';
import { textoEnCaja, type Medidor, type Primitiva } from '../pdf/primitivas.js';
import { uuiiDin } from './calculos.js';
import { plantillaDe } from './plantillas.js';
import type { Din } from './tipos.js';

type Campo = 'calle' | 'numeros' | 'contactoLlaves' | 'telefono' | 'centralFtth' | 'pon' | 'provincia' | 'municipio' | 'direccion' | 'ubicacionCto';

type Hueco = readonly [campo: Campo | 'uuii', hueco: Rect, tamMax?: number];

const valor = (din: Din, campo: Hueco[0]): string => (campo === 'uuii' ? String(uuiiDin(din)) : din[campo]);

/** Huecos de la plantilla (iguales en las dos), justo detrás de cada rótulo impreso. */
const HUECOS: readonly Hueco[] = [
  ['calle', { x: 470, y: 54.5, ancho: 220, alto: 16 }, 12],
  ['numeros', { x: 697, y: 54.5, ancho: 28, alto: 16 }, 12],
  ['contactoLlaves', { x: 864, y: 676, ancho: 195, alto: 12 }],
  ['telefono', { x: 832, y: 688, ancho: 227, alto: 12 }],
  ['centralFtth', { x: 808, y: 705, ancho: 132, alto: 17 }],
  ['pon', { x: 985, y: 705, ancho: 74, alto: 17 }],
  ['provincia', { x: 792, y: 726, ancho: 50, alto: 17 }],
  ['municipio', { x: 886, y: 726, ancho: 55, alto: 17 }],
  ['direccion', { x: 792, y: 747, ancho: 149, alto: 19 }],
  ['uuii', { x: 972, y: 747, ancho: 87, alto: 19 }],
  ['ubicacionCto', { x: 830, y: 781, ancho: 228, alto: 18 }],
];

const hueco = (valor: string, caja: Rect, medidor: Medidor, tamMax: number): Primitiva[] =>
  valor.trim() === '' ? [] : textoEnCaja(caja, valor, { tamMax, medidor });

const cto = (din: Din, medidor: Medidor): Primitiva[] => {
  const { cajaCto, textoCto } = plantillaDe(din.modelo);
  return hueco(din.cto, { x: textoCto.desde, y: cajaCto.y, ancho: textoCto.hasta - textoCto.desde, alto: cajaCto.alto }, medidor, 9);
};

export const rellenarHoja = (din: Din, medidor: Medidor): Primitiva[] => [
  ...HUECOS.flatMap(([campo, caja, tamMax = 10]) => hueco(valor(din, campo), caja, medidor, tamMax)),
  ...cto(din, medidor),
];
