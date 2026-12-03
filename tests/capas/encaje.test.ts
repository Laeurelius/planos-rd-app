import { describe, expect, it } from 'vitest';
import { encajar, valoresSingulares } from '../../src/capas/encaje.js';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });

/** Coordenadas UTM de cajas de una zona, como vienen en las capas. */
const GEO = [
  p(505799, 4599920), p(505802, 4599878), p(505816, 4599864), p(505831, 4599843), p(505866, 4599847),
  p(505800, 4599765), p(505906, 4599786), p(505851, 4599902), p(505899, 4599849), p(505892, 4599736),
];

/** Foto de un papel: girada, a escala, con el eje y hacia abajo y algo de perspectiva. */
const foto = (q: { x: number; y: number }): { x: number; y: number } => {
  const dx = q.x - 505850;
  const dy = q.y - 4599830;
  const giro = (15 * Math.PI) / 180;
  const x = 1.4 * (Math.cos(giro) * dx - Math.sin(giro) * dy);
  const y = -1.6 * (Math.sin(giro) * dx + Math.cos(giro) * dy);
  const w = 1 + 0.0004 * x;
  return p(400 + x / w, 300 + y / w);
};

describe('valoresSingulares', () => {
  it('mide cuánto estira una matriz 2×2 en cada sentido', () => {
    expect(valoresSingulares(2, 0, 0, 3)).toEqual([3, 2]);
  });
});

describe('encajar', () => {
  it('encuentra las cajas de la capa en los iconos de la foto aunque falten y sobren iconos', () => {
    const iconos = [...GEO.slice(0, 8).map(foto), p(50, 50), p(700, 520)];
    const encaje = encajar(GEO, iconos, 12);
    if (encaje === null) throw new Error('sin encaje');
    expect(encaje.parejas).toBe(8);
    const fuera = GEO.at(-1) ?? p(0, 0);
    const q = encaje.transformar(fuera);
    const real = foto(fuera);
    expect(Math.hypot(q.x - real.x, q.y - real.y)).toBeLessThan(2);
  });

  it('no se fía de un encaje con menos de cuatro cajas', () => {
    expect(encajar(GEO, GEO.slice(0, 3).map(foto), 12)).toBeNull();
    expect(encajar(GEO.slice(0, 2), [p(1, 1)], 12)).toBeNull();
  });

  it('con tres cajas en línea no hay perspectiva posible y se queda con el encaje afín', () => {
    const geo = [p(0, 0), p(10, 0), p(20, 0), p(0, 10)];
    const e = encajar(geo, geo.map((q) => p(100 + 3 * q.x, 100 - 3 * q.y)), 5);
    const q = e?.transformar(p(5, 5));
    expect(q?.x).toBeCloseTo(115, 6);
    expect(q?.y).toBeCloseTo(85, 6);
  });

  it('con pocas cajas casi en línea no se inventa la perspectiva: lo que queda fuera de la línea no se dispara', () => {
    // Seis cajas de una misma calle y los doce iconos de CTO de la foto del plano.
    const geo = [p(505798.7, 4599920.4), p(505802.5, 4599878.3), p(505816, 4599864), p(505831, 4599843), p(505814, 4599770), p(505800, 4599765)];
    const iconos = [
      p(329.85, 112.77), p(336.56, 189.68), p(348.32, 204.74), p(437.06, 230.55), p(380.79, 255.82), p(493.01, 255.16),
      p(515.51, 299.06), p(498.62, 333.54), p(353.49, 375.26), p(561.4, 392.57), p(479.05, 422.43), p(548.73, 500.97),
    ];
    const e = encajar(geo, iconos, 18.5);
    // Un punto del cable 30 m al este de la calle tiene que caer cerca, no fuera de la página.
    const q = e?.transformar(p(505828.7, 4599900.8)) ?? p(0, 0);
    expect(q.x).toBeGreaterThan(340);
    expect(q.x).toBeLessThan(420);
    expect(q.y).toBeGreaterThan(110);
    expect(q.y).toBeLessThan(200);
  });

  it('si los iconos no se parecen a las cajas no encaja', () => {
    expect(encajar(GEO, [p(1, 1), p(500, 3), p(9, 700), p(300, 300)], 5)).toBeNull();
  });
});
