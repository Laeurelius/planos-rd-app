import type { Medidor, Primitiva } from '../pdf/primitivas.js';
import { dibujarAlzado } from './alzado.js';
import { rellenaDatos } from './calculos.js';
import { rellenarHoja } from './relleno.js';
import type { Din } from './tipos.js';

/** Los datos del edificio que la app escribe sola en la hoja (en una plantilla subida, solo si se pide). */
export const datosEnHoja = (din: Din, medidor: Medidor): Primitiva[] =>
  rellenaDatos(din) ? [...rellenarHoja(din, medidor), ...dibujarAlzado(din, medidor)] : [];
