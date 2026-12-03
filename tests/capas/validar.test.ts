import { describe, expect, it } from 'vitest';
import { leerCapas, ERROR_CAPAS } from '../../src/capas/validar.js';

const BUENAS = { version: 1, municipio: 'MONTIJO', generado: '2026-12-02', zonas: [], ctos: [], rutas: [] };

describe('leerCapas', () => {
  it('acepta el archivo generado en el PC', () => {
    expect(leerCapas(JSON.stringify(BUENAS))).toEqual(BUENAS);
  });

  it('rechaza lo que no es un archivo de capas', () => {
    for (const malo of ['no es json', '[]', 'null', JSON.stringify({ ...BUENAS, version: 2 }), JSON.stringify({ ...BUENAS, ctos: {} }), JSON.stringify({ ...BUENAS, municipio: 3 })]) {
      expect(() => leerCapas(malo)).toThrow(ERROR_CAPAS);
    }
  });
});
