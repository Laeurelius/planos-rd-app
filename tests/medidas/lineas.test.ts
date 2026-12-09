import { describe, expect, it } from 'vitest';
import { piezas } from '../../src/medidas/lineas.js';

const lectura = (metraje: number, punta: string | null, paso = '', bobina: string | null = null): unknown => ({
  tipo: 'lectura',
  metraje,
  punta,
  paso,
  bobina,
});

describe('piezas', () => {
  it('lee una lectura de bobina con su punta', () => {
    expect(piezas('24648 punta en 01e4990')).toEqual([lectura(24648, '01E4990')]);
  });

  it('lee los puntos de paso pegados al número', () => {
    expect(piezas('24342ict\n24512 tsf')).toEqual([lectura(24342, null, 'ict'), lectura(24512, null, 'tsf')]);
  });

  it('guarda otros puntos de paso con su texto', () => {
    expect(piezas('24100 esquina')).toEqual([lectura(24100, null, 'esquina')]);
    expect(piezas('24100')).toEqual([lectura(24100, null)]);
  });

  it('lee el número de bobina', () => {
    expect(piezas('24969 (Bobina 31661)punta en 115393')).toEqual([lectura(24969, '115393', '', '31661')]);
    expect(piezas('(Bobina 31661) 24282 punta en nueva 2 - 24062 ict')).toEqual([
      lectura(24282, 'NUEVA 2', '', '31661'),
      lectura(24062, null, 'ict'),
    ]);
  });

  it('la matrícula de la bobina puede llevar letras, y sola en una línea cambia la bobina en uso', () => {
    expect(piezas('(bobina ab-31661) 500 punta en a')).toEqual([lectura(500, 'A', '', 'AB-31661')]);
    expect(piezas('Bobina XK2207')).toEqual([{ tipo: 'bobina', bobina: 'XK2207' }]);
    expect(piezas('bobina nº 4410')).toEqual([{ tipo: 'bobina', bobina: '4410' }]);
  });

  it('separa varias lecturas en la misma línea', () => {
    expect(piezas('24648m punta en 01E4990- 24392 punta en 01E4991')).toEqual([
      lectura(24648, '01E4990'),
      lectura(24392, '01E4991'),
    ]);
  });

  it('acepta CTO nuevas sin número y erratas en "punta"', () => {
    expect(piezas('24392 punta en nueva 1\n24282 pu ta en 01e4991')).toEqual([
      lectura(24392, 'NUEVA 1'),
      lectura(24282, '01E4991'),
    ]);
  });

  it('"sin malla" ya no hace falta: es una línea más', () => {
    expect(piezas('sin malla')).toEqual([{ tipo: 'otra', texto: 'sin malla' }]);
  });

  it('lee la malla con guion o barra y su nota', () => {
    expect(piezas('1155-975 malla\n975/939 malla arq de la esquina a ict')).toEqual([
      { tipo: 'malla', desde: 1155, hasta: 975, nota: '' },
      { tipo: 'malla', desde: 975, hasta: 939, nota: 'arq de la esquina a ict' },
    ]);
  });

  it('quita la cabecera de WhatsApp y las líneas vacías', () => {
    expect(piezas('[9:21, 25/11/2026] Pepe: 1256-1156 malla\n\n  ')).toEqual([
      { tipo: 'malla', desde: 1256, hasta: 1156, nota: '' },
    ]);
  });

  it('deja aparte lo que no es una lectura de cable (Riser, comentarios)', () => {
    expect(piezas('Riser 1\n23038punta rity\n22945 punta plsnta\n23621 punta modulo')).toEqual([
      { tipo: 'otra', texto: 'riser 1' },
      { tipo: 'otra', texto: '23038punta rity' },
      { tipo: 'otra', texto: '22945 punta plsnta' },
      { tipo: 'otra', texto: '23621 punta modulo' },
    ]);
  });
});
