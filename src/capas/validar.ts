import type { CapasMunicipio } from './tipos.js';

export const ERROR_CAPAS = 'Ese archivo no es de capas para la app (se genera en el PC con "npm run capas")';

const LISTAS = ['zonas', 'ctos', 'rutas'] as const;

const esCapas = (x: unknown): x is CapasMunicipio => {
  if (typeof x !== 'object' || x === null) return false;
  const c = x as Record<string, unknown>;
  return c['version'] === 1 && typeof c['municipio'] === 'string' && LISTAS.every((k) => Array.isArray(c[k]));
};

const json = (texto: string): unknown => {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
};

/** Comprueba por encima el archivo de capas antes de guardarlo en el móvil. */
export const leerCapas = (texto: string): CapasMunicipio => {
  const datos = json(texto);
  if (!esCapas(datos)) throw new Error(ERROR_CAPAS);
  return datos;
};
