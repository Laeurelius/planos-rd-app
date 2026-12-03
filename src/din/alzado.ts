import { textoEnCaja, type Medidor, type Primitiva } from '../pdf/primitivas.js';
import { unidadesPlanta } from './calculos.js';
import { dibujarDemanda, dibujarRiser } from './instalacion.js';
import { ALTO_FILA, PLANTA_MAX, plantillaDe, yFila, type VerticalPlantilla } from './plantillas.js';
import type { Din, Planta } from './tipos.js';

export const textoPlanta = (p: Planta): string => {
  if (p.locales === 0) return p.viviendas;
  const locales = `${String(p.locales)} ${p.locales === 1 ? 'local' : 'locales'}`;
  return p.viviendas.trim() === '' ? locales : `${p.viviendas} + ${locales}`;
};

/** Viviendas de cada planta en el hueco de su vertical, por debajo del rótulo "PLANTA n" impreso. */
const viviendas = (sitio: VerticalPlantilla, plantas: readonly Planta[], medidor: Medidor): Primitiva[] =>
  plantas.slice(0, PLANTA_MAX + 1).flatMap((p, planta) => {
    if (unidadesPlanta(p) === 0) return [];
    const hueco = {
      x: sitio.viviendas.desde,
      y: yFila(planta) + ALTO_FILA * 0.3,
      ancho: sitio.viviendas.hasta - sitio.viviendas.desde,
      alto: ALTO_FILA * 0.55,
    };
    return textoEnCaja(hueco, textoPlanta(p), { tamMax: 8, medidor, multilinea: true });
  });

/** Lo que se escribe en el alzado de la plantilla: viviendas por planta y la instalación. */
export const dibujarAlzado = (din: Din, medidor: Medidor): Primitiva[] => {
  const { verticales } = plantillaDe(din.modelo);
  const instalacion = din.tipo === 'riser' ? dibujarRiser(din, medidor) : dibujarDemanda(din);
  return [
    // Recorre los sitios de la plantilla: los Risers que no caben no se dibujan (lo avisa avisosDin).
    ...verticales.flatMap((sitio, i) => {
      const v = din.verticales[i];
      return v === undefined ? [] : viviendas(sitio, v.plantas, medidor);
    }),
    ...instalacion,
  ];
};
