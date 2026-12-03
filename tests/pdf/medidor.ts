import type { Medidor } from '../../src/pdf/primitivas.js';

/** Cada letra mide la mitad del tamaño de letra. */
export const medidorFijo: Medidor = (texto, tam) => texto.length * tam * 0.5;
