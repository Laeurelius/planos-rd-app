import { describe, expect, it } from 'vitest';
import { piezas } from '../../src/medidas/lineas.js';
import { agrupar } from '../../src/medidas/tiradas.js';

const de = (texto: string): ReturnType<typeof agrupar> => agrupar(piezas(texto));

describe('agrupar', () => {
  it('de punta a punta es una tirada, por defecto canalizado', () => {
    const { tiradas, avisos } = de('24648 punta en 01e4990\n24392 punta en 01e4991');
    expect(tiradas).toEqual([
      expect.objectContaining({ origen: '01E4990', destino: '01E4991', can: 256, fach: 0, int: 0, mallas: [] }),
    ]);
    expect(avisos).toEqual([]);
  });

  it('el ict separa el canalizado del interior', () => {
    const [t] = de('24392 punta en nueva 1\n24342ict\n24282punta en 01e4991').tiradas;
    expect(t).toMatchObject({ origen: 'NUEVA 1', destino: '01E4991', can: 50, int: 60, fach: 0 });
  });

  it('el tsf separa la fachada del canalizado', () => {
    const [t] = de('24598 punta en 115343\n24512tsf\n24432 punta en 115342').tiradas;
    expect(t).toMatchObject({ fach: 86, can: 80, int: 0 });
  });

  it('del ict al tsf cuenta como interior', () => {
    const [t] = de('1000 punta en a\n900 ict\n850 tsf\n800 punta en b').tiradas;
    expect(t).toMatchObject({ can: 150, int: 50, fach: 0 });
  });

  it('encadena varios mensajes y lleva la bobina de una tirada a la siguiente', () => {
    const { tiradas, bobinas } = de(
      '24969 (Bobina 31661)punta en 115393\n24777 punta en 115395\n24777 punta en 115395\n24648 punta en 115413',
    );
    expect(tiradas.map((t) => t.bobina)).toEqual(['31661', '31661']);
    expect(bobinas).toEqual([{ bobina: '31661', metros: 321 }]);
  });

  it('una línea "Bobina X" cambia la bobina de las tiradas siguientes', () => {
    const { tiradas } = de('500 punta en a\n400 punta en b\nBobina XK2207\n400 punta en b\n300 punta en c');
    expect(tiradas.map((t) => t.bobina)).toEqual([null, 'XK2207']);
  });

  it('suma por bobina, con las tiradas sin número aparte', () => {
    const { bobinas } = de('500 punta en a\n400 punta en b\n900 (bobina 7) punta en c\n850 punta en d\n850 punta en d\n800 punta en e');
    expect(bobinas).toEqual([
      { bobina: null, metros: 100 },
      { bobina: '7', metros: 100 },
    ]);
  });

  it('la malla va con la tirada anterior, o con la siguiente si aún no hay ninguna', () => {
    const { tiradas } = de('1155-975 malla\n500 punta en a\n400 punta en b\n1256-1156 malla\n400 punta en b\n300 punta en c');
    expect(tiradas.map((t) => t.mallas.map((m) => m.desde))).toEqual([[1155, 1256], []]);
  });

  it('avisa de lo que no cuadra', () => {
    const { tiradas, avisos } = de('24342ict\n500 punta en a\n400 punta en b\n380 punta en c\n370 ict\n1155-975 malla');
    expect(tiradas).toHaveLength(1);
    expect(avisos).toEqual([
      'La lectura 24342 no tiene una punta de inicio',
      'Salto de metraje: la anterior acabó en 400 y esta empieza en 380',
      'Falta la punta final de la tirada que empieza en C',
    ]);
  });

  it('cada tirada tiene su clave por las puntas; si se repiten, lleva el número de vez', () => {
    const { tiradas } = de('500 punta en a\n400 punta en b\n400 punta en b\n300 punta en c\n300 punta en a\n200 punta en b');
    expect(tiradas.map((t) => t.clave)).toEqual(['A>B', 'B>C', 'A>B#2']);
  });

  it('cada malla dice a qué tirada ha ido', () => {
    const { mallas } = de('500 punta en a\n400 punta en b\n1256-1156 malla\n90-80 malla');
    expect(mallas).toEqual([
      { clave: '1256-1156', metros: 100, tirada: 'A>B' },
      { clave: '90-80', metros: 10, tirada: 'A>B' },
    ]);
  });

  it('la malla se puede vincular a mano a otra tirada (y una suelta deja de avisar)', () => {
    const texto = '500 punta en a\n400 punta en b\n400 punta en b\n300 punta en c\n1256-1156 malla\n90-80 malla';
    const { tiradas, mallas } = agrupar(piezas(texto), { '1256-1156': 'A>B', '90-80': 'B>C' });
    expect(tiradas.map((t) => t.mallas.map((m) => m.desde))).toEqual([[1256], [90]]);
    expect(mallas.map((m) => m.tirada)).toEqual(['A>B', 'B>C']);
    const aNinguna = agrupar(piezas('1155-975 malla\n500 punta en a'), { '1155-975': 'X>Y' });
    expect(aNinguna.avisos).toContain('La malla 1155-975 no tiene tirada de cable');
    const suelta = agrupar(piezas('1155-975 malla\n500 punta en a'), {});
    expect(suelta.mallas).toEqual([{ clave: '1155-975', metros: 180, tirada: null }]);
  });

  it('se puede decir de qué tipo son todos los metros de una tirada (fachada, canalizado, interior o aéreo)', () => {
    const texto = '500 punta en a\n460 tsf\n400 punta en b\n400 punta en b\n300 punta en c';
    const auto = agrupar(piezas(texto)).tiradas;
    expect(auto.map((t) => [t.tipo, t.can, t.fach, t.int, t.pos])).toEqual([
      [null, 60, 40, 0, 0],
      [null, 100, 0, 0, 0],
    ]);
    const marcadas = agrupar(piezas(texto), {}, { 'A>B': 'fach', 'B>C': 'pos', 'X>Y': 'int' }).tiradas;
    expect(marcadas.map((t) => [t.tipo, t.can, t.fach, t.int, t.pos])).toEqual([
      ['fach', 0, 100, 0, 0],
      ['pos', 0, 0, 0, 100],
    ]);
    expect(agrupar(piezas(texto), {}, { 'B>C': 'pos' }).bobinas).toEqual([{ bobina: null, metros: 200 }]);
  });

  it('una malla sin ninguna tirada se avisa', () => {
    expect(de('1155-975 malla').avisos).toEqual(['La malla 1155-975 no tiene tirada de cable']);
  });

  it('no cuenta las líneas de Riser ni los comentarios', () => {
    expect(de('Riser 1\nhola').tiradas).toEqual([]);
  });
});
