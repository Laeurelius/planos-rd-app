import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import type { Accion } from '../../src/app/acciones.js';
import { proyectoNuevo, type Proyecto } from '../../src/app/proyecto.js';
import type { PlantillaDeDin } from '../../src/din/plantillas.js';

export const proyecto = (cambios: Partial<Proyecto> = {}): Proyecto => ({
  ...proyectoNuevo('p1', new Date('2026-10-01T10:00:00'), { proyecto: 'Montijo', brigada: 'CS26' }),
  ...cambios,
});

export const enviarFalso = (): ReturnType<typeof vi.fn<(a: Accion) => void>> => vi.fn<(a: Accion) => void>();

/** Elemento número `i` de una lista; falla el test si no existe. */
export const enesimo = <T,>(lista: readonly T[], i: number): T => {
  const e = lista[i];
  if (e === undefined) throw new Error(`No hay elemento ${String(i)}`);
  return e;
};

/** Las plantillas DIN de verdad, leídas del disco. */
export const plantillaDeDin: PlantillaDeDin = ({ modelo }) =>
  Promise.resolve(new Uint8Array(readFileSync(`src/din/plantillas/din-${String(modelo)}-verticales.pdf`)));
