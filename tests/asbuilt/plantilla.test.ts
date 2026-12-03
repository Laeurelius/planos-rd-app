import { describe, expect, it } from 'vitest';
import { celdaTabla, detectarPlantilla, PLANTILLAS } from '../../src/asbuilt/plantilla.js';

describe('detectarPlantilla', () => {
  it('reconoce el plano apaisado (H) y el vertical (V)', () => {
    expect(detectarPlantilla(842, 595)).toBe(PLANTILLAS.H);
    expect(detectarPlantilla(604, 847)).toBe(PLANTILLAS.V);
  });

  it('admite unas décimas de diferencia', () => {
    expect(detectarPlantilla(841.4, 595.3)).toBe(PLANTILLAS.H);
  });

  it('no reconoce otros tamaños', () => {
    expect(detectarPlantilla(1191, 842)).toBeNull();
  });
});

describe('celdaTabla', () => {
  it('pasa la casilla de la imagen de la tabla a puntos de la página (H)', () => {
    const celda = celdaTabla(PLANTILLAS.H, { col: [1, 2], fila: [0, 1] });
    // La casilla de SEMANA va de 101.5 a 298.5 px y de 2.5 a 23.5 px en una imagen de 1063x154.
    expect(celda.x).toBeCloseTo(18.8 + (101.5 / 1063) * 818.3, 1);
    expect(celda.y).toBeCloseTo(476 + (2.5 / 154) * 118.6, 1);
    expect(celda.ancho).toBeCloseTo((197 / 1063) * 818.3, 1);
    expect(celda.alto).toBeCloseTo((21 / 154) * 118.6, 1);
  });

  it('cuadra con donde se escribía a mano en los AS-BUILT verticales', () => {
    // En MONTIJOA25.2 el "138" de T1 (FACH) se escribió en x≈227, y≈767.
    const celda = celdaTabla(PLANTILLAS.V, { col: [4, 5], fila: [1, 2] });
    expect(celda.x).toBeLessThan(229);
    expect(celda.x + celda.ancho).toBeGreaterThan(240);
    expect(celda.y).toBeLessThan(770);
    expect(celda.y + celda.alto).toBeGreaterThan(775);
  });
});
